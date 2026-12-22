import {expect,it} from 'vitest';
import {blankChild,demoSeason,moveGroup,printCheck,removeStop,routeStats,type Season} from './model';
import {applySolve,insertNew,solve,fleetEstimate} from './solver';
import {installCosts} from './roads/network';
import {prepareRoadCosts} from './roads/planning';
import {packingList,sortingPlan,qaRoster} from './sorting';

function fixture(count:number){
  const s=demoSeason(count);
  Object.assign(s.settings,{fleet:1,shortRoutes:0,fleetMode:'fixed',start:'16:00',end:'19:30',target:180,max:195});
  s.families.forEach((f,i)=>{
    const place=i<12?0:1+10*Math.floor((i-12)/11)+Math.min((i-12)%11,9);
    Object.assign(f,{street:(place+1)+' Synthetic Lane',unit:String(i+1),city:'Pasadena',zip:'91101',
      lat:34.135+Math.floor(place/25)*.0016,lon:-118.158+(place%25)*.0014,
      geo:'manual',mode:'home',rsvp:'none',status:'verified',flags:[],raw:{'Priority Level':i<12?'Priority 1':'Priority 3'}});
    f.children.forEach(c=>c.state='approved');
  });
  return s;
}
function exact(s:Season){
  const ids=s.routes.flatMap(r=>r.ids);
  expect(ids.sort()).toEqual(s.families.map(f=>f.id).sort());
  expect(s.routes.some(r=>s.families.slice(0,12).every(f=>r.ids.includes(f.id))&&!r.short)).toBe(true);
}
it('covers 631 households in 55 standard and 5 genuinely shorter road trips under overload',()=>{
  const s=fixture(684);
  // Fully fictional cohort, including pickups, unresolved sign-ups and separate gifts.
  s.families.forEach((f,i)=>{
    f.children=Array.from({length:i<489?3:2},(_,k)=>({
      ...blankChild(f.id+'-'+k),name:'Child '+k,age:'6',first:'Books',state:'approved' as const,
    }));
    if(i>=641)f.mode='pickup';
    if(i>=631&&i<641||i===683)f.airtableFlags='Address problem';
    if(i>=608&&i<620)f.raw['Toy Tag']='checked';
    if(i>=620&&i<631||i===682)f.raw['Special Purchase']='checked';
  });
  Object.assign(s.settings,{fleet:60,shortRoutes:5});
  installCosts(prepareRoadCosts(s));
  s.settings.travelMode='roads';
  const result=solve(s);
  expect(result.unserved).toEqual([]);
  s.routes=result.routes;
  exact({...s,families:s.families.slice(0,631)});
  const times=(short:boolean)=>s.routes.filter(r=>!!r.short===short).map(r=>routeStats(r,s).total);
  const avg=(ts:number[])=>ts.reduce((a,b)=>a+b,0)/ts.length;
  expect(times(false)).toHaveLength(55);
  expect(times(true)).toHaveLength(5);
  for(const time of times(true))expect(time/avg(times(false))).toBeGreaterThan(.35);
  expect(Math.max(...times(true))/avg(times(false))).toBeLessThan(.65);
  expect(printCheck(s.routes,s,{season:true}).errors).toEqual([]);
  const gifts=sortingPlan(s);
  expect(gifts.batches.assigned).toHaveLength(608);
  expect(gifts.batches.pickup).toHaveLength(41);
  expect(gifts.waiting).toEqual([]);
  expect(gifts.accounting.filter(x=>x.status==='review')).toHaveLength(11);
  expect(gifts.accounting.filter(x=>x.status==='special'||x.status==='donor')).toHaveLength(24);
  const children=gifts.accounting.flatMap(row=>row.family.children.map(c=>c.id));
  expect(new Set(children).size).toBe(1857);
  expect(children.sort()).toEqual(s.families.flatMap(f=>f.children.map(c=>c.id)).sort());
},60000);

it('warns before planning and on actual overtime without disqualifying a family or blocking print',()=>{
  const s=fixture(19);
  expect(fleetEstimate(s).extra).toBeGreaterThan(0);
  const result=solve(s);
  s.routes=result.routes;
  exact(s);
  const check=printCheck(s.routes,s,{season:true});
  expect(check.errors).toEqual([]);
  expect(check.warnings.join(' ')).toMatch(/104 min over.*8:59 PM/i);
  s.routes[0].pinned=[s.families[0].id];
  s.routes=solve(s).routes;
  exact(s);
});
it('rejects stale, incomplete and duplicate drafts before replacing the previous routes or printing',()=>{
  const s=fixture(4);
  s.routes=solve(s).routes;
  const before=structuredClone(s.routes);
  for(const ids of [[...before[0].ids.slice(1)],[...before[0].ids,before[0].ids[0]]]){
    const result=solve(s);
    result.routes[0].ids=ids;
    expect(printCheck(result.routes,s,{season:true}).errors.length).toBeGreaterThan(0);
    expect(()=>applySolve(s,result,'')).toThrow();
    expect(s.routes).toEqual(before);
  }
  expect(()=>removeStop(s,before[0].ids[0],'')).toThrow(/move/i);
});
it('adds late families together even to an overtime trip and explains locked conflicts',()=>{
  const s=fixture(23);
  const late=s.families.splice(12);
  s.routes=solve(s).routes;
  s.families=[...s.families,...late];
  s.routes[0].locked=true;
  expect(()=>solve(s)).toThrow(/unlock/i);
  expect(insertNew(s,'').suggestion).toMatch(/unlock/i);
  s.routes[0].locked=false;
  expect(insertNew(s,'').failed).toEqual([]);
  exact(s);
});
it('accounts for every child once, including holds, separate gifts and a family awaiting a route',()=>{
  const s=fixture(6);
  const [waiting,pickup,tag,special,hold,cancelled]=s.families;
  waiting.children[0].first='';
  pickup.mode='pickup';
  tag.raw['Toy Tag']='checked';
  special.raw['Special Purchase']='true';
  hold.children[0].state='do_not_print';
  cancelled.status='cancelled';
  const plan=sortingPlan(s);
  expect(plan.batches.assigned).toEqual([waiting]);
  expect(plan.batches.pickup).toEqual([pickup]);
  expect(plan.bags.get(waiting.id)?.title).toBe('Awaiting route');
  expect(qaRoster([waiting],plan).rows[0].route).toBe('Pending');
  expect(packingList(waiting).rows[0].choices[0]).toMatch(/ask.*lead/i);
  expect(plan.accounting.map(row=>row.status)).toEqual(['waiting','pickup','donor','special','review','cancelled']);
  expect(plan.accounting.flatMap(row=>row.family.children.map(c=>c.id)).sort()).toEqual(s.families.flatMap(f=>f.children.map(c=>c.id)).sort());
});

it('covers every eligible home across varied workloads, repeated buildings, pins and replans',()=>{
  let seed=4;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let iteration=0;iteration<18;iteration++){
    const s=fixture(35+iteration);
    Object.assign(s.settings,{fleet:4+iteration%4,shortRoutes:1,max:60+iteration*6,base:8+iteration%8});
    for(const f of s.families.slice(12)){
      f.lat!+=random()*.01;
      f.lon!+=random()*.01;
    }
    const [pickup,cancelled,review,hold,away]=s.families.slice(-5);
    pickup.mode='pickup';
    cancelled.status='cancelled';
    review.geo='review';
    hold.airtableFlags='Address problem';
    away.zip='90013';
    const expected=s.families.slice(0,-5).map(f=>f.id).sort();
    for(let run=0;run<2;run++){
      const result=solve(s);
      expect(result.routes.flatMap(r=>r.ids).sort()).toEqual(expected);
      expect(result.routes).toHaveLength(s.settings.fleet);
      expect(result.routes.filter(r=>r.short)).toHaveLength(1);
      expect(result.routes.find(r=>r.ids.includes(expected[0]))?.short).toBeFalsy();
      expect(result.outOfArea).toEqual([away.id]);
      s.routes=result.routes;
      s.routes[0].pinned=[s.routes[0].ids[0]];
    }
  }
});

it('detects an invalid assignment even when the count is right and keeps the previous plan',()=>{
  const s=fixture(24);
  Object.assign(s.settings,{fleet:3,shortRoutes:1});
  s.routes=solve(s).routes;
  const before=structuredClone(s.routes);
  const result=solve(s);
  result.routes.find(r=>r.short)!.short=false;
  expect(()=>applySolve(s,result,'')).toThrow(/short/);
  expect(s.routes).toEqual(before);
});

it('never splits a pinned or locked building to place a late unit',()=>{
  const s=fixture(24);
  s.settings.fleet=3;
  const late=s.families.splice(0,1);
  s.routes=solve(s).routes;
  const locked=s.routes.find(r=>r.ids.includes(s.families[0].id))!;
  locked.locked=true;
  const before=structuredClone(locked);
  s.families=[...s.families,...late];
  expect(()=>solve(s)).toThrow(/unlock/i);
  expect(insertNew(s,'').failed).toEqual([late[0].id]);
  expect(locked).toEqual(before);
  locked.locked=false;
  expect(insertNew(s,'').inserted).toEqual([{id:late[0].id,route:locked.number}]);
  expect(locked.ids).toContain(late[0].id);
});

it('does not use the short routes to hide overtime just below fleet capacity',()=>{
  const s=fixture(565);
  Object.assign(s.settings,{fleet:60,shortRoutes:5});
  installCosts(prepareRoadCosts(s));
  s.settings.travelMode='roads';
  s.routes=solve(s).routes;
  exact(s);
  const standard=s.routes.filter(r=>!r.short).map(r=>routeStats(r,s).total);
  const short=s.routes.filter(r=>r.short).map(r=>routeStats(r,s).total);
  expect(standard).toHaveLength(55);
  expect(short).toHaveLength(5);
  const average=standard.reduce((sum,m)=>sum+m,0)/standard.length;
  expect(Math.max(...short)/average).toBeLessThan(.65);
  expect(Math.min(...short)/average).toBeGreaterThan(.35);
},60000);

it('adds all waiting units on a manual assignment and refuses a split across routes',()=>{
  const s=fixture(26);
  const removed=s.families.splice(0,12);
  s.settings.fleet=2;
  s.routes=solve(s).routes;
  removed[2].airtableFlags='Possible duplicate';
  s.families=[...removed,...s.families];
  const [first,second]=s.routes;
  moveGroup(s,removed[0].id,first.number,'');
  expect(first.ids).toEqual(expect.arrayContaining(removed.filter((_,i)=>i!==2).map(f=>f.id)));
  expect(first.ids).not.toContain(removed[2].id);
  removed[2].airtableFlags='';
  expect(()=>moveGroup(s,removed[2].id,second.number,'')).toThrow(/building/i);
  moveGroup(s,removed[2].id,first.number,'');
  exact(s);
  expect(printCheck(s.routes,s,{season:true}).errors).toEqual([]);
});

it('refuses a stale result when Airtable has put a planned family on hold',()=>{
  const s=fixture(12);
  const result=solve(s);
  s.families[0].airtableFlags='Address problem';
  expect(()=>applySolve(s,result,'')).toThrow(/Airtable/);
  expect(s.routes).toEqual([]);
});
