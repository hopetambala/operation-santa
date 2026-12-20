import {describe,expect,it,vi,afterEach} from 'vitest';
import {stopMarkers} from './map-markers';
import {demo} from './solver';
import {routeMap,routeMapFont} from './printing';
import {routeStats} from './model';

afterEach(()=>vi.unstubAllGlobals());
describe('readable stop markers',()=>{
  it('keeps nearby and coincident stop badges apart and retains their true pin and depot positions',()=>{
    const anchors=[[100,100],[100,100],[102,100],[102,105],[190,190]];
    const marks=stopMarkers(anchors,10,[{x:88,y:88,w:24,h:24},{x:112,y:87,w:80,h:26}],{x:0,y:0,w:240,h:240});
    expect(marks.map(m=>m.anchor)).toEqual(anchors);expect(marks[4].label).toEqual(anchors[4]);
    marks.forEach(({label:[x,y]},i)=>{
      expect(Math.abs(x-100)>=22||Math.abs(y-100)>=22).toBe(true);
      for(const m of marks.slice(0,i))expect(Math.abs(m.label[0]-x)>=20||Math.abs(m.label[1]-y)>=20).toBe(true);
    });
  });
  it('draws a separate numbered label and leader per coincident building on the packet cover',()=>{
    const s=demo(18),r=s.routes[0];s.families.forEach(f=>{f.lat=s.settings.lat;f.lon=s.settings.lon;});
    const text=vi.fn(),move=vi.fn(),line=vi.fn(),other=vi.fn();
    const ctx=new Proxy({}, {get:(_,method)=>method==='measureText'?()=>({width:130}):method==='fillText'?text:method==='moveTo'?move:method==='lineTo'?line:other,set:()=>true});
    vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx,toDataURL:()=> 'map'})});
    expect(routeMap(r,s)).toBe('map');
    expect(text.mock.calls.some(([name])=>name!=='NP'&&!/^\d+$/.test(name))).toBe(true);
    const printed=text.mock.calls.filter(([name])=>name==='NP'||/^\d+$/.test(name)),stops=routeStats(r,s).places,radius=routeMapFont(1200);
    expect(printed.map(c=>c[0])).toEqual([...Array.from({length:stops},(_,i)=>String(i+1)),'NP']);
    for(let i=0;i<printed.length;i++)for(const previous of printed.slice(0,i)){
      const x=printed[i][1],y=printed[i][2];
      expect(Math.abs(x-previous[1])>=2*radius||Math.abs(y-previous[2])>=2*radius).toBe(true);
    }
    expect(move.mock.calls.filter(([x,y])=>Math.abs(x-600)<.01&&Math.abs(y-375)<.01).length).toBeGreaterThanOrEqual(stops);
  });
});

it('keeps the badge offset constant on screen even at house zoom',()=>{
  for(const unit of [1,.001]){
    const centre=[200*unit,200*unit];
    const marks=stopMarkers([centre,centre],16*unit,[],{x:0,y:0,w:400*unit,h:400*unit});
    const [x,y]=marks[1].label;
    const pixels=Math.hypot(x-centre[0],y-centre[1])/unit;
    expect(pixels).toBeGreaterThanOrEqual(32);
    expect(pixels).toBeLessThan(34);
  }
});
