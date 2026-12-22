import {it,expect} from 'vitest';
import {blankChild,demoSeason,printCheck,routeStats,emptySeason} from './model';
import {parseRows,mergeImport} from './importer';
import {solve,fleetEstimate,applySolve} from './solver';
import {sortingPlan} from './sorting';
import {sortingPdf,pickupPacket} from './printing';
import {fulfillmentAudit,recordResolution} from './sorting';

const roster=(count=3)=>{
 const s=demoSeason(count);
 Object.assign(s.settings,{fleet:1,shortRoutes:0,base:12,parking:4,start:'16:00',target:180,end:'19:30',max:195});
 s.families.forEach((f,i)=>{
  Object.assign(f,{mode:'home',geo:'manual',status:'verified',flags:[],city:'Pasadena',street:(1+i)+' Example St'});
  f.children.forEach(c=>c.state='approved');
 });
 return s;
};
it('imports sparse child slots beyond 13 and accounts for a choice-only child',()=>{
 const row:Record<string,string>={'Entry ID':'26002','Number of Children (#)':'15'};
 for(let i=1;i<=14;i++)row['Child #'+i+': Name']='Child '+i;
 row['Child #28: First Choice']='Books';
 const p=parseRows([row],'test','h');
 expect(p.families[0].children).toHaveLength(15);
 expect(p.families[0].children.at(-1)).toMatchObject({id:'26002-28',first:'Books'});
});
it('stops duplicate child identities across and within families at solve, apply, print and sorting',async()=>{
 for(const other of [0,1]){
  const s=roster(),result=solve(s);
  s.families[other].children.push(structuredClone(s.families[0].children[0]));
  expect(()=>solve(s)).toThrow(/duplicate child/i);
  expect(()=>applySolve(s,result,'')).toThrow(/duplicate child/i);
  expect(printCheck(result.routes,s,{season:true}).errors.join(' ')).toMatch(/duplicate child/i);
  await expect(sortingPdf(s,'assigned','volunteers')).rejects.toThrow(/duplicate child/i);
  s.families[0].mode='pickup';
  await expect(pickupPacket(s)).rejects.toThrow(/duplicate child/i);
 }
});
it('keeps the original roster as a separate baseline through missing slots, repeated imports and cancellations',()=>{
 const s=emptySeason();
 const row={'Entry ID':'7','Child #1: Name':'A','Child #2: Name':'B'};
 mergeImport(s,parseRows([row],'one','h'),'');
 mergeImport(s,parseRows([{...row,'Child #2: Name':''}],'two','g'),'');
 expect(fulfillmentAudit(s).errors.join(' ')).toMatch(/missing child/i);
 expect(()=>solve(s)).toThrow(/missing child/i);
});
it('requires a recorded disposition for cancelled families, review for holds and positive confirmation for separate gifts',()=>{
 const s=roster(5);
 const [cancelled,tag,special,held]=s.families;
 cancelled.status='cancelled';tag.raw['Toy Tag']='checked';special.raw['Special Purchase']='checked';
 held.airtableFlags='Address problem';
 s.routes=solve(s).routes;
 const a=fulfillmentAudit(s);
 expect(a.outstanding.map(r=>r.family.id)).toEqual([cancelled.id,tag.id,special.id,held.id]);
 expect(()=>recordResolution(s,held.id,'approved')).toThrow(/Airtable/);
 expect(()=>recordResolution(s,tag.id,'  ')).toThrow();
 for(const f of [cancelled,tag,special])recordResolution(s,f.id,'Committee confirmed');
 expect(fulfillmentAudit(s).outstanding.map(r=>r.family.id)).toEqual([held.id]);
 tag.children.push(blankChild('added'));
 expect(fulfillmentAudit(s).outstanding.map(r=>r.family.id)).toContain(tag.id);
 expect(sortingPlan(s).batches.assigned).not.toContain(tag);
});
it('detects a missing packing child independently of route assignment',()=>{
 const s=roster();
 s.routes=solve(s).routes;
 const plan=sortingPlan(s);
 plan.batches.assigned.pop();
 expect(fulfillmentAudit(s,plan).errors.join(' ')).toMatch(/missing.*pack/i);
});
it('protects a dedicated standard trip before balancing and estimates travel in both directions',()=>{
 const s=roster(45);
 Object.assign(s.settings,{fleet:5,shortRoutes:1});
 for(const f of s.families.slice(0,12))Object.assign(f,{street:'100 Single Lane',lat:s.settings.lat+.025,lon:s.settings.lon});
 const res=solve(s,{passes:0});
 const big=res.routes.find(r=>r.ids.includes(s.families[0].id))!;
 expect(big.ids).toHaveLength(12);
 expect(big.short).toBeFalsy();
 expect(res.routes.filter(r=>r.short)).toHaveLength(1);
 const e=fleetEstimate(s);
 expect(e.driving).toBeGreaterThan(0);
 expect(e.returnTravel).toBeGreaterThan(0);
 expect(e.total).toBeGreaterThan(e.service+e.parking+e.waiting);
 expect(e.extra).toBeGreaterThan(0);
 const full=solve(s);
 expect(full.routes.find(r=>r.ids.includes(s.families[0].id))!.ids).toHaveLength(12);
 expect(full.routes.flatMap(r=>r.ids)).toHaveLength(45);
});
it('assigns an entire over-window building to one standard route and flags it',()=>{
 const s=roster(38);s.settings.fleet=4;s.settings.shortRoutes=1;
 s.families.slice(0,20).forEach(f=>Object.assign(f,{street:'101 Tower St',lat:s.settings.lat,lon:s.settings.lon}));
 const result=solve(s);s.routes=result.routes;
 const tower=s.routes.find(r=>r.ids.includes(s.families[0].id))!;
 expect(tower.ids).toHaveLength(20);expect(tower.short).toBeFalsy();
 expect(routeStats(tower,s).total).toBeGreaterThan(195);
 expect(fleetEstimate(s).oversized).toBe(1);
 expect(printCheck(s.routes,s,{season:true}).errors).toEqual([]);
});

it('guards selected packets, replacement stickers and delivery letter previews from a lost child',async()=>{
 const s=roster();
 s.routes=solve(s).routes;
 const f=s.families[0];
 s.sourceRoster=[{id:f.id,children:[f.children[0].id,'lost']}];
 const {combined,stickerSheets,deliveryLetters}=await import('./printing');
 for(const print of [()=>combined(s.routes,s),()=>stickerSheets(s,[f],new Map([[f.id,2]])),()=>deliveryLetters(s,async()=>null)]){
  await expect(print()).rejects.toThrow(/missing child/i);
 }
});
it('keeps conflicting gift destinations in review and invalidates a confirmation when the child age changes',()=>{
 const s=roster();
 const [a,b]=s.families;
 a.raw['Special Purchase']='checked';a.raw['Toy Tag']='checked';b.raw['Toy Tag']='checked';
 recordResolution(s,b.id,'Committee confirmed');
 b.children[0].age='Updated';
 const result=fulfillmentAudit(s);
 expect(result.outstanding.find(x=>x.family===a)?.status).toBe('review');
 expect(result.outstanding.some(x=>x.family===b)).toBe(true);
});
it('keeps a dedicated standard trip clear for its building during late insertion',async()=>{
 const {insertNew}=await import('./solver');
 const s=roster(29);
 Object.assign(s.settings,{fleet:2});
 s.families.slice(0,12).forEach(f=>Object.assign(f,{street:'101 Tower St',lat:s.settings.lat,lon:s.settings.lon}));
 const last=s.families.pop()!;
 s.routes=solve(s).routes;
 s.families=[...s.families,last];
 s.frozen=true;
 expect(insertNew(s,'Late arrival').failed).toEqual([]);
 expect(s.routes.find(r=>r.ids.includes(s.families[0].id))!.ids).toHaveLength(12);
 expect(s.routes.flatMap(r=>r.ids)).toHaveLength(29);
});

it('prevents a stale route print after a hold arrives even if a route was locked',async()=>{
 const s=roster();
 s.routes=solve(s).routes;
 const route=s.routes[0];route.locked=true;
 const f=s.families[0];f.airtableStatus='Issue, Investigating';
 const {packet}=await import('./printing');
 await expect(packet(route,s)).rejects.toThrow(/Airtable/);
 expect(printCheck(s.routes,s,{season:true}).errors.join(' ')).toMatch(/Airtable/);
 expect(fulfillmentAudit(s).outstanding.some(row=>row.family.id===f.id)).toBe(true);
});

it('does not let a duplicated printed ID link two families to the same bags',async()=>{
 const s=roster();
 s.routes=solve(s).routes;
 for(const f of s.families)f.raw['Entry ID (No Prefix)']='007';
 const {packet}=await import('./printing');
 await expect(packet(s.routes[0],s)).rejects.toThrow(/share Entry ID/);
 expect(fulfillmentAudit(s).errors.join(' ')).toMatch(/share Entry ID/);
});

it('uses a recorded cancellation reason without asking the coordinator twice',async()=>{
 const {auditFamily}=await import('./model');
 const s=roster();
 const f=s.families[0],previous=structuredClone(f);
 f.status='cancelled';
 auditFamily(s,previous,f,'Confirmed duplicate','status');
 expect(fulfillmentAudit(s).outstanding.map(r=>r.family.id)).not.toContain(f.id);
 expect(s.resolutions?.[0].note).toBe('Confirmed duplicate');
});
it('preserves same-name children on a duplicate merge when their details differ',async()=>{
 const {mergeFamilies}=await import('./workflow');
 const s=roster();
 const [a,b]=s.families;
 a.children=[{...blankChild('a1'),name:'Sam',age:'4',first:'Books'}];
 b.children=[{...blankChild('b1'),name:'Sam',age:'8',first:'Music'},
  {...a.children[0],id:'b2'}];
 mergeFamilies(s,a.id,b.id,'Confirmed same household');
 expect(a.children.map(c=>c.age)).toEqual(['4','8']);
 expect(fulfillmentAudit(s).outstanding.map(r=>r.family.id)).not.toContain(b.id);
 expect(sortingPlan(s).batches.assigned).not.toContain(b);
});

it('reconciles randomized household sizes, apartment clusters and deadlines by child ID',()=>{
 let seed=72815;
 const pick=(limit:number)=>{seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*limit)};
 for(let trial=0;trial<36;trial++){
  const s=roster(25+pick(55));
  const fleet=3+pick(5),shorts=1+pick(fleet-1);
  Object.assign(s.settings,{fleet,shortRoutes:shorts,base:5+pick(22),parking:1+pick(10),max:50+pick(145)});
  const expected:string[]=[],dispatch:string[]=[];
  const places=Array.from({length:fleet+pick(8)},(_,n)=>({
    street:(n+10)+' Example Lane',zip:'91101',lat:34.14+pick(30)/1000,lon:-118.15+pick(30)/1000,
  }));
  s.families.forEach((f,i)=>{
    Object.assign(f,places[i<places.length?i:pick(places.length)],{unit:String(i)});
    f.children=Array.from({length:1+pick(14)},(_,j)=>({
      ...blankChild(f.id+'-'+(j+1)),name:'Test '+j,age:'7',first:pick(3)?'Books':'',state:'approved' as const,
    }));
    const path=i<places.length?0:pick(12);
    if(path===1)f.airtableFlags='Review';
    if(path===2)f.mode='pickup';
    if(path===3)f.raw['Special Purchase']='checked';
    if(path===4)f.status='cancelled';
    if(path===5)f.raw['Toy Tag']='checked';
    if(![1,2,4].includes(path))dispatch.push(f.id);
    if(![1,3,4,5].includes(path))expected.push(...f.children.map(c=>c.id));
  });
  const result=solve(s);
  applySolve(s,result,'');
  const plan=sortingPlan(s);
  expect(s.routes.filter(r=>r.short)).toHaveLength(shorts);
  expect(s.routes).toHaveLength(fleet);
  expect(s.routes.flatMap(r=>r.ids).sort()).toEqual(dispatch.sort());
  for(const p of places){
   const at=new Set(s.families.filter(f=>f.street===p.street).map(f=>f.id));
   expect(s.routes.filter(r=>r.ids.some(id=>at.has(id)))).toHaveLength(1);
  }
  expect([...plan.batches.pickup,...plan.batches.assigned].flatMap(f=>f.children.map(c=>c.id)).sort()).toEqual(expected.sort());
  expect(fulfillmentAudit(s,plan).errors).toEqual([]);
 }
});
