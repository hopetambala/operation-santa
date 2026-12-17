import assert from 'node:assert/strict';
import {browser, $} from '@wdio/globals';

export async function checkRouteZoom(capture?: (name: string) => Promise<unknown>) {
  const state = () => browser.execute(() => {
    const svg = document.querySelector<SVGSVGElement>('.route-map > svg')!;
    const box = svg.viewBox.baseVal;
    const tiles = [...svg.querySelectorAll('image')].map(tile => {
      const [,z,x,y] = tile.href.baseVal.match(/\/(\d+)\/(\d+)\/(\d+)\.png$/)!;
      return {z:+z, x:+x, y:+y, left:tile.x.baseVal.value, top:tile.y.baseVal.value};
    });
    const first = tiles[0];
    const next = tiles.find(t => t.x === first.x + 1 && t.y === first.y)
      ?? tiles.find(t => t.y === first.y + 1 && t.x === first.x);
    const world = next && Math.max(next.left-first.left, next.top-first.top)*2**first.z;
    // A short pane shows extra map on either side of the SVG viewBox.
    // Measure the rendered marker against the actual clip rectangle.
    const pane = svg.getBoundingClientRect();
    const stops = [...svg.querySelectorAll('g > title')].filter(title => {
      const marker = title.parentElement!.querySelector('circle')!.getBoundingClientRect();
      const x = marker.left + marker.width/2, y = marker.top + marker.height/2;
      return marker.width > 0 && x >= pane.left && x <= pane.right && y >= pane.top && y <= pane.bottom;
    }).map(title => title.textContent);
    return {markers:svg.querySelectorAll('g > title').length,box:[box.x,box.y,box.width,box.height], world, stops,
      route:document.querySelector('.planner-detail h2')?.textContent,
      lines:svg.querySelectorAll('polyline').length};
  });
  const initial = await state();
  assert.ok(initial.world && initial.stops.length, 'fitted route has tiles and numbered stops');
  assert.equal(initial.stops.length,initial.markers,'every numbered stop is visible after fitting');
  assert.equal(initial.lines,1,'only the active route can receive map clicks');
  // A double-click fires clicks on the line before the zoom event.
  await browser.execute(()=>{
    const line=document.querySelector('.route-map polyline')!;
    const rect=line.getBoundingClientRect();
    for(const type of ['click','click','dblclick']){
      line.dispatchEvent(new MouseEvent(type,{bubbles:true,clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2}));
    }
  });
  const doubled=await state();
  assert.equal(doubled.route,initial.route);
  assert.ok(doubled.box[2]<initial.box[2],'double click zooms the map');
  // Distinguish page movement by the driver from the map command itself.
  const scroll=await browser.execute(()=>{
    const y=window.scrollY;
    const fit=[...document.querySelectorAll<HTMLButtonElement>('.map-fit button')].find(b=>b.textContent==='Fit stops')!;
    fit.click();
    return y;
  });
  assert.deepEqual((await state()).box,initial.box);
  assert.equal(await browser.execute(()=>window.scrollY),scroll);
  await browser.execute(()=>{
    const svg=document.querySelector<SVGSVGElement>('.route-map > svg')!;
    const rect=svg.getBoundingClientRect();
    const point={clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2,bubbles:true};
    svg.dispatchEvent(new WheelEvent('wheel',{...point,ctrlKey:true,deltaY:-60,cancelable:true}));
  });
  const pinched=await state();
  assert.ok(pinched.box[2]<initial.box[2]);
  await browser.execute(()=>{
    const svg=document.querySelector<SVGSVGElement>('.route-map > svg')!;
    const rect=svg.getBoundingClientRect();
    const point={clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2,bubbles:true};
    svg.dispatchEvent(new PointerEvent('pointerdown',{...point,pointerId:1}));
    svg.dispatchEvent(new PointerEvent('pointermove',{...point,pointerId:1,clientX:point.clientX+30}));
    svg.dispatchEvent(new PointerEvent('pointerup',{...point,pointerId:1,clientX:point.clientX+30}));
  });
  const panned=await state();
  assert.equal(panned.route,initial.route);
  assert.notEqual(panned.box[0],pinched.box[0]);
  await $('button=Fit stops').click();
  const zoomIn = $('button[aria-label="Zoom in"]');
  for (let clicks=0; clicks<20 && await zoomIn.isEnabled(); clicks++) await zoomIn.click();
  assert.equal(await zoomIn.isEnabled(), false);
  const close = await state();
  assert.equal(close.route,initial.route);
  // Convert Mercator world units to metres at the synthetic Pasadena depot.
  const metres = close.box[2]/initial.world*40075016*Math.cos(34.15*Math.PI/180);
  assert.ok(metres >= 78 && metres <= 82, `closest view spans ${metres} metres`);
  assert.ok(close.stops.some(stop => initial.stops.includes(stop)), 'a fitted route stop remains visible');
  await capture?.('house-level-stop');
  await $('button[aria-label="Zoom out"]').click();
  assert.ok((await state()).box[2] > close.box[2]);
  await capture?.('zoom-out');
  await $('button=Fit stops').click();
  assert.deepEqual((await state()).box, initial.box);
  await capture?.('fit-stops');
  await $('button=Fit round trip').click();
  const roundTrip=await state();
  assert.equal(roundTrip.route,initial.route);
  assert.ok(roundTrip.box[2]>=initial.box[2]);
  await capture?.('fit-route');
}
