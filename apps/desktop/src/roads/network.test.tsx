import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {blankFamily,emptySeason,clock,checks,navAddress,leg,routeStats,snapshot,retainRoadRoute,currentRoadRoute,roadLine,type Route} from '../model';
import {navigation,routeMap,packet} from '../printing';
import {MapView,mapProjection} from '../ui';
import {demo,solve,applySolve,resequence,insertNew,reversalDelta} from '../solver';
import {prepareRoadCosts} from './planning';
import {installCosts,RegionalRoads,roadPath} from './network';
import {solveRoadJob} from './worker-job';
import {solveInWorker} from '../solver-client';

afterEach(()=>vi.unstubAllGlobals());
const point=(x:number,y:number)=>({lon:x/1e6,lat:y/1e6});
function fixture(){
  const s=emptySeason();s.settings.fleet=2;s.settings.travelMode='roads';
  for(let i=0;i<7;i++){
    const f=blankFamily('f'+i);Object.assign(f,{name:'Demo '+i,street:`${500+i} Test Street`,zip:'91101',
      lat:34.145+i*.001,lon:-118.139-i*.001,geo:'manual',status:'verified'});s.families.push(f);
  }
  s.families[1].street=s.families[0].street;s.families[1].lat=s.families[0].lat;s.families[1].unit='2';
  return s;
}
describe('directed regional driving',()=>{
  it('follows a barrier detour, a faster asymmetric return and rejects an unreachable destination',()=>{
    const graph=new RegionalRoads({version:'fixture',points:[0,0,1,1000,0,1,0,1000,1,1000,1000,1,5000,5000,1],
      arcs:[0,2,1000,600,2,3,1000,600,3,1,1000,600,1,0,1000,600,4,3,1000,600]});
    const a=point(0,0),b=point(1000,0),off=point(5000,5000),matrix=graph.costs([a,b]);
    expect([...matrix.minutes]).toEqual([0,3,1,0]);
    expect(graph.path(a,b).geometry).toEqual([a,point(0,1000),point(1000,1000),b]);
    expect(()=>graph.costs([a,off])).toThrow('no connected');expect(()=>graph.path(a,point(80000,90000))).toThrow('300 metres');
  });
  it('rejects a reversal whose cheaper boundary conceals a costly one-way internal edge',()=>{
    const t=(a:number,b:number)=>a===2&&b===1?40:((a===0&&b===2)||(a===1&&b===3))?1:5;
    expect(reversalDelta([0,1,2,3,0],1,2,t)).toBe(27);
  });
  it('keeps the prior plan when cost preparation fails',async()=>{
    const s=fixture(),old=structuredClone(s);
    class FailedWorker{onerror?:()=>void;postMessage(){queueMicrotask(()=>this.onerror?.());}terminate(){}}
    vi.stubGlobal('Worker',FailedWorker);await expect(solveInWorker(s)).rejects.toThrow('could not start');expect(s).toEqual(old);
    s.families[0].lat=1;expect(()=>prepareRoadCosts(s)).toThrow('300 metres');
  });
  it('uses directed return time and one parking charge per building, retaining offline geometry for screen and print',()=>{
    vi.stubGlobal('fetch',vi.fn(()=>Promise.reject(Error('offline'))));
    const s=fixture();installCosts(prepareRoadCosts(s));const result=solve(s);applySolve(s,result,'');
    const ids=result.routes.flatMap(r=>r.ids);expect(new Set(ids).size).toBe(7);expect(ids).toHaveLength(7);
    const r=s.routes.find(r=>r.ids.includes('f0'))!;expect(r.ids).toContain('f1');const stats=routeStats(r,s);
    const lines=r.road!.legs;expect(lines).toHaveLength(stats.places+1);
    expect(stats.drive).toBeCloseTo(lines.reduce((n,l)=>n+l.minutes,0)+stats.places*s.settings.parking+.5);
    expect(stats.miles).toBeCloseTo(lines.reduce((n,l)=>n+l.miles,0));expect(result.metrics.miles).toBeCloseTo(s.routes.reduce((n,r)=>n+routeStats(r,s).miles,0));
    const last=stats.stops.filter(v=>v.firstAtBuilding).at(-1)!.f;
    expect(lines.at(-1)!.minutes).toBeCloseTo(leg(last as {lat:number;lon:number},s.settings,s.settings,false).min);
    const before=snapshot(r,s),saved=structuredClone(s),reopened=saved.routes.find(v=>v.number===r.number)!;
    expect(snapshot(reopened,saved)).toBe(before);expect(routeStats(reopened,saved)).toEqual(stats);
    expect(navigation(r,s).at(-1)?.url).toContain(encodeURIComponent(s.settings.depot));
    const svg=renderToStaticMarkup(<MapView s={s} selected={r.number}/>);
    expect(svg).toContain('Lines follow mapped roads');
    const projection=mapProjection(s,s.families.map(f=>({lat:f.lat!,lon:f.lon!})));
    const orderedGeometry=roadLine(r,s)!;
    const svgPoints=orderedGeometry.map(p=>projection.xy(p.lat,p.lon).join(',')).join(' ');
    expect(svg).toContain('points="'+svgPoints+'"');
    const draw=vi.fn(),strokes:number[][][]=[];let path:number[][]=[];
    const context=new Proxy({}, {get:(_,method)=>{
      if(method==='measureText')return ()=>({width:110});
      if(method==='beginPath')return ()=>{path=[];};
      if(method==='lineTo'||method==='moveTo')return (x:number,y:number)=>path.push([x,y]);
      if(method==='stroke')return ()=>strokes.push(path);
      return draw;
    },set:()=>true});
    vi.stubGlobal('document',{createElement:()=>({getContext:()=>context,toDataURL:()=> 'rendered'})});
    expect(routeMap(r,s)).toBe('rendered');const printed=strokes.find(path=>path.length===orderedGeometry.length)!;
    expect(printed).toBeDefined();
    const anchor=orderedGeometry[0],other=orderedGeometry.findIndex(p=>p.lon!==anchor.lon&&p.lat!==anchor.lat);
    const sx=(printed[other][0]-printed[0][0])/(orderedGeometry[other].lon-anchor.lon);
    const sy=(printed[other][1]-printed[0][1])/(orderedGeometry[other].lat-anchor.lat);
    orderedGeometry.forEach((p,i)=>{expect(printed[i][0]).toBeCloseTo(printed[0][0]+sx*(p.lon-anchor.lon));
      expect(printed[i][1]).toBeCloseTo(printed[0][1]+sy*(p.lat-anchor.lat));});
    expect(fetch).not.toHaveBeenCalled();
    s.settings.lon+=.001;expect(currentRoadRoute(r,s)).toBeUndefined();retainRoadRoute(r,s);expect(snapshot(r,s)).not.toBe(before);
    const previous=r.road!.key;s.families[0].lat!+=.001;expect(currentRoadRoute(r,s)).toBeUndefined();retainRoadRoute(r,s);expect(r.road!.key).not.toBe(previous);
    r.road!.provider='outdated';expect(currentRoadRoute(r,s)).toBeUndefined();
  });
  it('draws the road line all the way to each stop and back to the North Pole, not just to the street vertex a pin snaps to',()=>{
    // Issue 39 follow-up (Dec 14): at house-level zoom the line ended about 25 m short of a stop, because a saved leg runs
    // between the street vertices the pins snap to. Costs stay vertex to vertex; only the drawn line joins the pins.
    const s=fixture();installCosts(prepareRoadCosts(s));applySolve(s,solve(s),'');
    const r=s.routes.find(r=>r.ids.includes('f0'))!,line=roadLine(r,s)!,depot={lat:s.settings.lat,lon:s.settings.lon};
    const stops=routeStats(r,s).stops.filter(v=>v.firstAtBuilding).map(v=>({lat:v.f.lat!,lon:v.f.lon!}));
    expect(line[0]).toEqual(depot);expect(line.at(-1)).toEqual(depot);
    let at=0;for(const stop of stops){const i=line.findIndex((p,k)=>k>=at&&p.lat===stop.lat&&p.lon===stop.lon);expect(i).toBeGreaterThan(at);at=i;}
    expect(line).toEqual(r.road!.legs.flatMap((l,i)=>[[depot,...stops][i],...l.geometry,[...stops,depot][i]]));
    expect(r.road!.legs.some((l,i)=>JSON.stringify(l.geometry.at(-1))!==JSON.stringify([...stops,depot][i])),'the fixture has a pin off its street vertex').toBe(true);
    delete s.settings.travelMode;expect(roadLine(r,s)).toBeUndefined();
  });
  it('upgrades a saved estimated plan through the worker job and includes the return for every QR leg size',()=>{
    const s=fixture();delete s.settings.travelMode;s.settings.fleet=1;
    s.routes=solve(s).routes;expect(s.routes[0].road).toBeUndefined();
    const matrix=prepareRoadCosts(s),result=solveRoadJob(s,matrix);
    expect(s.settings.travelMode).toBeUndefined();applySolve(s,result,'');expect(s.settings.travelMode).toBe('roads');
    const r=s.routes[0],ordered=routeStats(r,s).stops.filter(x=>x.firstAtBuilding).map(x=>navAddress(x.f));
    for(let size=1;size<=9;size++){
      s.settings.legSize=size;const urls=navigation(r,s).map(v=>new URL(v.url).searchParams);
      const destinations=urls.flatMap(u=>[...(u.get('waypoints')?.split('|')??[]),u.get('destination')!]);
      expect(destinations).toEqual([...ordered,s.settings.depot]);
    }
    const screen=renderToStaticMarkup(<MapView s={s}/>);expect(screen).toContain('Estimated road times');
    expect(checks(r,s).errors.join(' ')).not.toContain('update the driving map');
    r.road!.provider='old';expect(checks(r,s).errors.join(' ')).toContain('update the driving map');
    expect(()=>solveRoadJob(s,{...matrix,version:'old'})).toThrow('outdated');
  });
  it('prints the same regional mileage, return ETA and road profile in a generated packet',async()=>{
    const s=demo(36),result=solveRoadJob(s,prepareRoadCosts(s));applySolve(s,result,'');
    const r=s.routes.find(r=>checks(r,s).errors.length===0)!;expect(r).toBeDefined();
    const stats=routeStats(r,s),{bytes}=await packet(r,s,{duplex:false});
    const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc=await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false}).promise;
    const page=await (await doc.getPage(1)).getTextContent();
    const text=page.items.map(i=>'str' in i?i.str:'').join(' ').replace(/\s+/g,' ');
    expect(text).toContain(stats.miles.toFixed(1)+' mi');expect(text).toContain('regional roads');
    expect(text).toContain('back about '+clock(stats.finish));await doc.destroy();
  },30000);
  it('preserves locked/special routes, pins, teams and building grouping across replan, resequencing and insertion',()=>{
    const s=fixture();const route=(number:number,ids:string[],extra:Partial<Route>):Route=>({number,label:'Route '+number,ids,locked:false,team:'',kind:'normal',pinned:[],...extra});
    s.routes=[route(4,['f2'],{locked:true,team:'snow'}),route(8,['f3'],{kind:'special'}),route(12,['f0','f1'],{pinned:['f0'],team:'bells'})];
    s.settings.fleet=3;installCosts(prepareRoadCosts(s));applySolve(s,solve(s),'');
    expect(s.routes.find(r=>r.number===4)).toMatchObject({ids:['f2'],team:'snow',locked:true});
    expect(s.routes.find(r=>r.number===8)).toMatchObject({ids:['f3'],kind:'special'});
    const pinned=s.routes.find(r=>r.number===12)!;expect(pinned.team).toBe('bells');expect(pinned.ids).toEqual(expect.arrayContaining(['f0','f1']));
    resequence(s,12,'');retainRoadRoute(pinned,s);
    const f={...s.families[0],id:'late',unit:'4'};s.families.push(f);
    expect(insertNew(s,'').inserted).toContainEqual({id:'late',route:12});retainRoadRoute(pinned,s);
    expect(roadPath(s.settings,s.settings).minutes).toBe(0);
  });
});
