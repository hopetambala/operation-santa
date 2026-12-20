import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {blankFamily,emptySeason,clock,checks,navAddress,leg,routeStats,snapshot,retainRoadRoute,currentRoadRoute,roadLine,type Route} from '../model';
import {navigation,routeMap,packet} from '../printing';
import {MapView,mapProjection} from '../ui';
import {demo,solve,applySolve,resequence,insertNew,reversalDelta} from '../solver';
import {clearDrivingGain,reliableOrder} from '../stop-order';
import {prepareRoadCosts} from './planning';
import {coordinateKey,deliveryPoint,installCosts,RegionalRoads,roadPath,previousRoadVersion,frontageVersion,roadVersion,streetHint} from './network';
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
  it('uses the public end of a private spur without driving through a barrier',()=>{
    // A public U wraps around a private spur. Its tip stops just short
    // of North St. The only entrance is on the south side of the block.
    const graph=new RegionalRoads({version:'entrance',
      points:[0,0,1,1000,0,1,1000,1500,1,0,1500,1],
      arcs:[0,1,1000,600,1,0,1000,600,1,2,1500,900,2,1,1500,900,2,3,1000,600,3,2,1000,600],
      streetNames:['','North Street'],streetRuns:[0,0,4,1],
      entrances:[0,0,0,1400,0]});
    const start=point(0,1500),entry=point(0,0);
    const f={...point(50,1350),street:'21 North St',geo:'ok'};
    const near=deliveryPoint(f),other=deliveryPoint({...f,...point(60,700)});
    const pin=deliveryPoint({...f,geo:'manual'});
    const path=graph.path(start,near);
    expect(path.geometry).toEqual([start,point(1000,1500),point(1000,0),entry]);
    expect(path.minutes).toBeCloseTo(3.5);
    expect(graph.path(near,other).minutes).toBe(0);
    expect(graph.path(start,pin).minutes).toBeLessThan(.1);
    expect(graph.nearestCosts([start,near,other])).toBeUndefined();
    const matrix=graph.costs([start,near,other]);
    expect(matrix.minutes[1]).toBeCloseTo(path.minutes);
    expect(matrix.minutes[5]).toBe(0);
    // Both automatic and manual pins stay on the public street if closer.
    expect(graph.path(start,{...near,...point(50,1490)}).minutes).toBeLessThan(.1);
    // A remote spur is insufficient evidence even if no street is close.
    expect(graph.path(start,{...near,...point(300,1100)}).minutes).toBeCloseTo(.3);
  });
  it('keeps the nearest street when two private approaches are equally close',()=>{
    const graph=new RegionalRoads({version:'ambiguous',points:[0,0,1,1000,0,1],
      arcs:[0,1,1000,600,1,0,1000,600],
      entrances:[400,200,400,900,0,600,200,600,900,1]});
    const p={...point(500,800),streetHint:'test'};
    expect(graph.path(point(0,0),p).minutes).toBeCloseTo(.5);
  });
  it('routes a rooftop to its addressed street while respecting a manually chosen entrance',()=>{
    // A one-way loop with Oak Street on the south edge and Oak Avenue
    // on the north. The pin lies nearer Oak Avenue.
    const graph=new RegionalRoads({version:'frontage',
      points:[0,0,1,1000,0,1,1000,500,1,0,500,1],
      arcs:[0,1,1000,600,1,2,500,300,2,3,1000,600,3,0,500,300],
      streetNames:['','West Oak Street','West Oak Avenue'],streetRuns:[0,1,1,0,2,2,3,0]});
    const family={...point(400,300),street:'120 W. Oak St. Apt 3',geo:'ok'};
    const front=deliveryPoint(family),back=deliveryPoint({...family,geo:'manual'});
    const other=deliveryPoint({...family,street:'120 Oak Ave'});
    expect(coordinateKey(front)).not.toBe(coordinateKey(other));
    expect(coordinateKey(back)).toBe(coordinateKey(point(400,300)));
    const start=point(0,0),matrix=graph.costs([start,front,back,other]);
    expect(graph.path(start,front).geometry.at(-1)!.lat).toBe(0);
    expect(graph.path(start,back).geometry.at(-1)!.lat).toBe(.0005);
    expect(matrix.minutes[1]).toBeCloseTo(.4);
    expect(matrix.minutes[2]).toBeCloseTo(2.1);
    expect(matrix.minutes[3]).toBeCloseTo(matrix.minutes[2]);
    expect(matrix.minutes[4]).toBeCloseTo(2.6);
    expect(graph.path(front,start).minutes).toBeCloseTo(matrix.minutes[4]);
    expect(graph.nearestCosts([start,front])!.minutes[1]).toBeCloseTo(matrix.minutes[2]);
    expect(graph.nearestCosts([start,back,other])).toBeUndefined();
    const far=deliveryPoint({...family,...point(400,490)});
    expect(graph.path(start,far).geometry.at(-1)!.lat).toBe(.0005);
    const missing=deliveryPoint({...family,street:'700 Maple Place'});
    expect(graph.path(start,missing).minutes).toBeCloseTo(matrix.minutes[2]);
  });
  it('matches equivalent street forms without conflating a numbered road or a different suffix',()=>{
    expect(streetHint('312 1/2 N. 4th Ave #10')).toBe(streetHint('North 4th Avenue'));
    expect(streetHint('90 W 4th St')).not.toBe(streetHint('90 W 4th Ave'));
    expect(streetHint('90 W 4th St')).not.toBe(streetHint('90 W 5th St'));
    expect(streetHint('12 Main Rd, Unit 3')).toBe(streetHint('Main Road'));
  });
  it('follows a barrier detour, a faster asymmetric return and rejects an unreachable destination',()=>{
    const graph=new RegionalRoads({version:'fixture',points:[0,0,1,1000,0,1,0,1000,1,1000,1000,1,5000,5000,1],
      arcs:[0,2,1000,600,2,3,1000,600,3,1,1000,600,1,0,1000,600,4,3,1000,600]});
    const a=point(0,0),b=point(1000,0),off=point(5000,5000),matrix=graph.costs([a,b]);
    expect([...matrix.minutes]).toEqual([0,3,1,0]);
    expect(graph.path(a,b).geometry).toEqual([a,point(0,1000),point(1000,1000),b]);
    expect(()=>graph.costs([a,off])).toThrow('no connected');expect(()=>graph.path(a,point(80000,90000))).toThrow('300 metres');
  });
  it('drives only the portion of a block between doors and respects one-way detours',()=>{
    const graph=new RegionalRoads({version:'loop',points:[0,0,1,1000,0,1,1000,1000,1,0,1000,1],
      arcs:[0,1,1000,600,1,2,1000,600,2,3,1000,600,3,0,1000,600]});
    const a=point(100,20),b=point(300,10),start=point(0,0),end=point(1000,0);
    const pts=[start,a,b,end],matrix=graph.costs(pts);
    const forward=graph.path(a,b),back=graph.path(b,a);
    expect(forward.minutes).toBeCloseTo(.2);
    expect(forward.miles*1609.344).toBeCloseTo(20);
    expect(forward.geometry).toHaveLength(2);
    expect(forward.geometry[0].lon).toBeCloseTo(a.lon,8);
    expect(forward.geometry[1].lon).toBeCloseTo(b.lon,8);
    expect(back.minutes).toBeCloseTo(3.8);
    expect(back.geometry.slice(1,-1)).toEqual([end,point(1000,1000),point(0,1000),start]);
    expect(graph.path(start,a).minutes).toBeCloseTo(.1);
    expect(graph.path(b,end).minutes).toBeCloseTo(.7);
    pts.forEach((from,i)=>pts.forEach((to,j)=>{
      const path=graph.path(from,to);
      expect(path.minutes).toBeCloseTo(matrix.minutes[i*4+j]);
      expect(path.miles).toBeCloseTo(matrix.miles[i*4+j]);
    }));
  });
  it('allows for intersections and a single slowdown per moving leg, including short blocks',()=>{
    const graph=new RegionalRoads({version:'city',points:[0,0,1,1000,0,1,2000,0,1],
      arcs:[0,1,1000,100,1,0,1000,100,1,2,1000,50,2,1,1000,50]},true);
    const a=point(0,0),b=point(2000,0);
    expect(graph.path(a,b).minutes*60).toBeCloseTo(12.5+5.5+30);
    expect(graph.path(point(300,0),point(100,0)).minutes*60).toBeCloseTo(2.5+20/3);
    expect(graph.path(a,a).minutes).toBe(0);
  });
  it('flags shared road access between buildings without flagging extra units',()=>{
    const s=fixture();
    const [first,,third]=s.families;
    third.lat=first.lat;third.lon=first.lon;
    const r={number:1,ids:['f0','f1','f2'],pinned:[],kind:'normal',team:'',label:'Route 01',locked:false} as Route;
    s.routes=[r];retainRoadRoute(r,s);
    const result=checks(r,s);
    expect(result.warnings.filter(w=>w.includes('road access'))).toEqual([
      'Stops 1 and 2 share a road access point. Check both pins before dispatch.'
    ]);
    expect(result.errors.join(' ')).not.toContain('road access');
  });
  it('keeps the prior road profile for an unchanged saved route until replanning',()=>{
    const s=fixture();installCosts(prepareRoadCosts(s));applySolve(s,solve(s),'');
    const route=s.routes[0],old=route.road!;
    old.provider=previousRoadVersion;
    old.legs[0].minutes+=1;
    const before=routeStats(route,s);
    retainRoadRoute(route,s);
    expect(currentRoadRoute(route,s)).toBe(old);
    expect(routeStats(route,s)).toEqual(before);
    expect(solve(s).routes.every(r=>r.road?.provider===roadVersion)).toBe(true);
    s.settings.lat+=.001;
    expect(currentRoadRoute(route,s)).toBeUndefined();
    retainRoadRoute(route,s);
    expect(route.road?.provider).toBe(roadVersion);
  });
  it('separates building approaches at one pin in the matrix, saved legs and route checks',()=>{
    const s=fixture();
    const [a,,b]=s.families;
    Object.assign(a,{geo:'ok',street:'1 Oak Avenue'});
    Object.assign(b,{geo:'ok',street:'3 Birch St',lat:a.lat,lon:a.lon});
    s.families=[a,b];
    const matrix=prepareRoadCosts(s);
    expect(new Set(matrix.keys).size).toBe(3);
    installCosts(matrix);
    const r=solve(s,{fleet:1}).routes[0];
    expect(currentRoadRoute(r,s)?.key).toContain('@oakave');
    const previous=r.road!;
    previous.provider=frontageVersion;
    a.street='1 Oak Ave.';
    retainRoadRoute(r,s);
    expect(currentRoadRoute(r,s)).toBe(previous);
    a.street='1 Elm Ave';
    expect(currentRoadRoute(r,s)).toBeUndefined();
    retainRoadRoute(r,s);
    expect(r.road?.provider).toBe(roadVersion);
    expect(r.road?.key).toContain('@elmave');
    // Older printed packets stored only coordinates in the key.
    const saved=r.road!;
    saved.provider=previousRoadVersion;
    saved.key=saved.key.replace(/@[a-z0-9]+/g,'');
    retainRoadRoute(r,s);
    expect(currentRoadRoute(r,s)).toBe(saved);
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
    expect(stats.driving).toBeCloseTo(lines.reduce((n,l)=>n+l.minutes,0));
    expect(stats.betweenDoors).toBe(.5);expect(stats.parking).toBe(stats.places*s.settings.parking);
    expect(stats.drive).toBeCloseTo(lines.reduce((n,l)=>n+l.minutes,0)+stats.places*s.settings.parking+.5);
    expect(stats.miles).toBeCloseTo(lines.reduce((n,l)=>n+l.miles,0));expect(result.metrics.miles).toBeCloseTo(s.routes.reduce((n,r)=>n+routeStats(r,s).miles,0));
    const last=stats.stops.filter(v=>v.firstAtBuilding).at(-1)!.f;
    expect(lines.at(-1)!.minutes).toBeCloseTo(leg(last as {lat:number;lon:number},s.settings,s.settings,false).min);
    const before=snapshot(r,s),saved=structuredClone(s),reopened=saved.routes.find(v=>v.number===r.number)!;
    expect(snapshot(reopened,saved)).toBe(before);expect(routeStats(reopened,saved)).toEqual(stats);
    expect(navigation(r,s).at(-1)?.url).toContain(encodeURIComponent(s.settings.depot));
    const svg=renderToStaticMarkup(<MapView s={s} selected={r.number}/>);
    expect(svg).toContain('Lines follow mapped roads');
    const orderedGeometry=roadLine(r,s)!;
    const projection=mapProjection(s,[...s.families.map(f=>({lat:f.lat!,lon:f.lon!})),...orderedGeometry]);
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
    // between the street vertices the pins snap to. Only the drawn line joins the pins.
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

describe('round-trip stop order',()=>{
  it('keeps the current trip if an apparent shortcut relies on a particular entrance',()=>{
    const street=(a:number,b:number)=>a===2&&b===1?1:3;
    const alley=(a:number,b:number)=>a===2&&b===1?6:3;
    expect(reliableOrder([1,2],[2,1],street,alley)).toEqual([1,2]);
    expect(reliableOrder([1,2],[2,1],street,street)).toEqual([2,1]);
  });
  it('can select a third order that improves both approaches',()=>{
    // The individual optima take 9/15 or 14/10 minutes. The compromise
    // takes 10/13, a minute quicker in both cases than the 11/14 original.
    const cost=(times:number[][])=>(from:number,to:number)=>times[from][to];
    const street=cost([[0,3,2,6],[4,0,1,2],[3,3,0,4],[3,4,1,0]]);
    const nearest=cost([[0,4,6,1],[5,0,2,2],[5,1,0,4],[4,2,4,0]]);
    expect(reliableOrder([1,2,3],[1,3,2],street,nearest)).toEqual([2,1,3]);
  });
  it('compares only changed driving legs, including the trip home',()=>{
    const from=[1,2,3],to=[1,3,2];
    const travel=(gain:number)=>(a:number,b:number)=>a===0?45:a===3&&b===0?2+gain:2;
    expect(clearDrivingGain(from,to,travel(.15))).toBe(false);
    expect(clearDrivingGain(from,to,travel(.30))).toBe(false);
    expect(clearDrivingGain(from,to,travel(.50))).toBe(true);
    expect(clearDrivingGain(from,from,travel(20))).toBe(false);
  });
  it('keeps a workable order on a near tie but uses the faster direction to meet a deadline',()=>{
    // Four synthetic pins on public approaches, away from gated spurs.
    const s=emptySeason();
    Object.assign(s.settings,{fleet:1,travelMode:'roads'});
    const pins=[[34.143112,-118.113855],[34.154288,-118.14185],
      [34.150704,-118.112315],[34.157104,-118.134505]];
    s.families=pins.map(([lat,lon],i)=>({...blankFamily(String(i)),lat,lon,
      street:i+' Test St',zip:'91101',geo:'manual',status:'verified'}));
    installCosts(prepareRoadCosts(s));
    const r=solve(s).routes[0],fastest=[...r.ids];
    const optimal=routeStats(r,s).total;
    r.ids.reverse();retainRoadRoute(r,s);s.routes=[r];
    const reverse=routeStats(r,s).total;
    expect(reverse-optimal).toBeGreaterThan(0);
    expect(reverse-optimal).toBeLessThan(.25);
    const original=structuredClone(s);
    expect(resequence(s,r.number,'')).toBe(false);
    expect(s).toEqual(original);
    expect(solve(s).routes[0].ids).toEqual(r.ids);
    s.settings.max=(optimal+reverse)/2;
    expect(solve(s).routes[0].ids).toEqual(fastest);
    expect(resequence(s,r.number,'')).toBe(true);
    expect(r.ids).toEqual(fastest);
  });
  it('finds the best of all 720 orders before dropping a building, and on Optimize stop order',()=>{
    // Synthetic pins where nearest neighbour + 2-opt + or-opt gets stuck.
    const points=[
      [34.160448,-118.15263],[34.16828,-118.156754],[34.16564,-118.14416],
      [34.135148,-118.145865],[34.134928,-118.11787],[34.1729,-118.12964],
    ];
    const s=emptySeason();
    Object.assign(s.settings,{fleet:1,travelMode:'roads'});
    s.families=points.map(([lat,lon],i)=>({...blankFamily(String(i+1)),lat,lon,street:`${i+1} Test St`,
      zip:'91101',geo:'manual',status:'verified'}));
    const matrix=prepareRoadCosts(s);
    installCosts(matrix);
    let best=Infinity,checked=0;
    const visit=(from:number,remaining:number[],minutes:number)=>{
      if(!remaining.length){
        best=Math.min(best,minutes+matrix.minutes[from*7]);
        checked++;
      }
      for(const to of remaining)visit(to,remaining.filter(x=>x!==to),minutes+matrix.minutes[from*7+to]);
    };
    visit(0,[1,2,3,4,5,6],0);
    expect(checked).toBe(720);
    const initial=routeStats({ids:['5','4','1','2','6','3']} as Route,s);
    const limit=Math.ceil(best+initial.work+6*s.settings.parking);
    s.settings.max=s.settings.target=limit;
    const result=solve(s);
    expect(result.unserved).toEqual([]);
    const r=result.routes[0];
    const drive=()=>r.road!.legs.reduce((sum,leg)=>sum+leg.minutes,0);
    expect(drive()).toBeCloseTo(best);
    expect(routeStats(r,s).total).toBeLessThanOrEqual(limit);

    s.routes=[r];
    r.ids=['5','4','1','2','6','3'];
    retainRoadRoute(r,s);
    expect(routeStats(r,s).total).toBeGreaterThan(limit);
    expect(resequence(s,r.number,'')).toBe(true);
    expect(drive()).toBeCloseTo(best);
    expect(currentRoadRoute(r,s)).toBeDefined();
    const previous=structuredClone(s);
    expect(resequence(s,r.number,'')).toBe(false);
    expect(s).toEqual(previous);
  });

  it('trims driving across teams without increasing the duration spread or dropping stops',()=>{
    const s=emptySeason();
    Object.assign(s.settings,{fleet:4,travelMode:'roads'});
    let seed=12;
    const rnd=()=>((seed=seed*16807%2147483647)%1000)/1000;
    for(let i=0;i<35;i++)s.families.push({...blankFamily(String(i)),lat:34.13+rnd()*.044,lon:-118.16+rnd()*.055,
      street:i+' Test St',zip:'91101',geo:'manual',status:'verified'});
    installCosts(prepareRoadCosts(s));
    // These groups are the earlier neighbourhood draft for this synthetic fixture.
    const draft=[[27,32,21,34,0,31,17,3,9],[23,25,1,6,26,16,30,24],
      [12,14,28,18,2,22,20,10,13],[5,15,7,33,19,4,11,29,8]];
    const before=draft.map(ids=>routeStats({ids:ids.map(String)} as Route,s));
    const result=solve(s);
    expect(result.routes).toHaveLength(4);
    expect(result.routes.flatMap(r=>r.ids).sort()).toEqual(s.families.map(f=>f.id).sort());
    expect(result.metrics.longest).toBeLessThanOrEqual(Math.max(...before.map(r=>r.total)));
    expect(result.metrics.shortest).toBeGreaterThanOrEqual(Math.min(...before.map(r=>r.total)));
    const drive=result.routes.reduce((sum,r)=>sum+routeStats(r,s).drive,0);
    expect(drive).toBeLessThan(before.reduce((sum,r)=>sum+r.drive,0)-3);

    const large={...result.routes[0],ids:s.families.slice(0,16).map(f=>f.id)};
    s.routes=[large];
    const initial=routeStats(large,s).total;
    resequence(s,large.number,'');
    expect(routeStats(large,s).total).toBeLessThanOrEqual(initial);
    expect(large.ids.slice().sort()).toEqual(s.families.slice(0,16).map(f=>f.id).sort());
  });
});
