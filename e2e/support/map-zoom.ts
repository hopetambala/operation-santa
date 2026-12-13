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
    const stops = [...svg.querySelectorAll('g > title')].filter(title => {
      const marker = title.parentElement!.querySelector('circle')!;
      const x = Number(marker.getAttribute('cx')), y = Number(marker.getAttribute('cy'));
      return x >= box.x && x <= box.x+box.width && y >= box.y && y <= box.y+box.height;
    }).map(title => title.textContent);
    return {box:[box.x,box.y,box.width,box.height], world, stops};
  });
  const initial = await state();
  assert.ok(initial.world && initial.stops.length, 'fitted route has tiles and numbered stops');
  const zoomIn = $('button[aria-label="Zoom in"]');
  for (let clicks=0; clicks<20 && await zoomIn.isEnabled(); clicks++) await zoomIn.click();
  assert.equal(await zoomIn.isEnabled(), false);
  const close = await state();
  // Convert Mercator world units to metres at the synthetic Pasadena depot.
  const metres = close.box[2]/initial.world*40075016*Math.cos(34.15*Math.PI/180);
  assert.ok(metres >= 78 && metres <= 82, `closest view spans ${metres} metres`);
  assert.ok(close.stops.some(stop => initial.stops.includes(stop)), 'a fitted route stop remains visible');
  await capture?.('house-level-stop');
  await $('button[aria-label="Zoom out"]').click();
  assert.ok((await state()).box[2] > close.box[2]);
  await capture?.('zoom-out');
  await $('button[aria-label="Fit route"]').click();
  assert.deepEqual((await state()).box, initial.box);
  await capture?.('fit-route');
}
