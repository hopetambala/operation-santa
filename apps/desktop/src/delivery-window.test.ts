import {installCosts} from './roads/network';
import {prepareRoadCosts} from './roads/planning';
import {describe,expect,it} from 'vitest';
import {
  overtime, blankFamily, defaults, emptySeason, migrate, mins, nextTrip, routeStats, type Route,
} from './model';
import {solve} from './solver';

function earlySeason() {
  const s=emptySeason();
  Object.assign(s.settings,{fleet:1,start:'16:00',end:'19:30',base:10,target:180,max:195});
  s.families=[{...blankFamily('first'),street:'1 Sample St',city:'Pasadena',zip:'91101',
    lat:s.settings.lat,lon:s.settings.lon,geo:'manual'}];
  return s;
}

describe('2026 delivery window',()=>{
  it('uses the first half hour for driving and parking before starting visits',()=>{
    const s=earlySeason();
    s.families.push({...s.families[0],id:'second',unit:'2'});
    const [route]=solve(s).routes;
    const st=routeStats(route,s);
    expect(st.waiting).toBe(26);
    expect(st.driving).toBe(0);
    expect(st.parking).toBe(4);
    expect(st.stops.map(stop=>stop.eta)).toEqual([mins('16:30'),mins('16:40')+.5]);
    expect(st.total).toBe(50.5);
    s.routes=[{...route,team:'team'}];
    const later={...route,number:3,start:'16:51'};
    expect(nextTrip(s,later,'team')).toBe(mins('16:51'));
    expect(routeStats(later,s).waiting).toBe(0);
    expect(routeStats(later,s).total).toBe(24.5);
  });

  it('counts the wait against capacity, including at the exact cutoff',()=>{
    const s=earlySeason();
    s.settings.max=40;
    expect(solve(s).unserved).toEqual([]);
    s.settings.max=39;
    const planned=solve(s);
    expect(planned.unserved).toEqual([]);
    expect(planned.routes[0].ids).toEqual(['first']);
    expect(overtime(planned.routes[0],s)).toBe(1);
  });

  it('does not double count the outbound leg or impose the opening in other years',()=>{
    const s=earlySeason();
    const r={ids:['first']} as Route;
    s.settings.year=2027;
    expect(routeStats(r,s).total).toBe(14);
    s.settings.year=2026;
    s.families[0].lat!+=.1;
    const st=routeStats(r,s);
    expect(st.waiting).toBe(0);
    expect(st.total).toBe(st.drive+st.work);
  });
});

describe('North Pole default',()=>{
  it('corrects unused legacy pins only, preserving existing routes and custom locations',()=>{
    const previous={lat:34.1478,lon:-118.1445};
    const s=earlySeason();
    Object.assign(s.settings,previous);
    const updated=migrate(structuredClone(s));
    expect(updated.settings.lat).toBe(defaults.lat);
    expect(updated.settings.lon).toBe(defaults.lon);
    expect(updated.settings.lon).not.toBe(previous.lon);
    const custom=structuredClone(s);
    custom.settings.depot='Another depot';
    expect(migrate(custom).settings).toMatchObject(previous);
    const moved=structuredClone(s);
    moved.settings.lat+=.001;
    expect(migrate(moved).settings.lon).toBe(previous.lon);
    s.routes=solve(s).routes;
    expect(migrate(s).settings).toMatchObject(previous);
  });
});

it('keeps a short trip and whole buildings when the standard trips are close to the cutoff',()=>{
  const s=earlySeason();
  Object.assign(s.settings,{fleet:8,shortRoutes:1,travelMode:'roads'});
  let seed=1;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  s.families=[];
  for(let i=0;i<70;i++){
    const f={...blankFamily('f'+i),zip:'91101',street:i+' Test St',
      lat:34.13+random()*.036,lon:-118.16+random()*.046,geo:'manual' as const};
    s.families.push(f);
    if(i%10===0)s.families.push({...f,id:'u'+i,unit:'2'});
  }
  installCosts(prepareRoadCosts(s));
  const {routes,unserved}=solve(s);
  expect(unserved).toEqual([]);
  expect(routes.flatMap(r=>r.ids).sort()).toEqual(s.families.map(f=>f.id).sort());
  expect(routes.map(r=>r.number)).toEqual([2,3,4,5,6,7,8,9]);
  expect(routes.filter(r=>r.short)).toEqual([routes[7]]);
  for(let i=0;i<70;i+=10)expect(routes.find(r=>r.ids.includes('f'+i))?.ids).toContain('u'+i);
  const times=routes.map(r=>routeStats(r,s).total);
  expect(Math.max(...times)).toBeLessThan(190);
  expect(times[7]).toBeLessThan(.75*Math.min(...times.slice(0,7)));
  expect(solve(s).routes.map(r=>r.ids)).toEqual(routes.map(r=>r.ids));
});
