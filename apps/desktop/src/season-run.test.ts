import {describe,expect,it} from 'vitest';
import {parseRows,mergeImport} from './importer';
import {emptySeason,snapshot,diffSincePrint,printState,reviewReason,routeStats,issues,type Season} from './model';
import {demo,solve,planMessage,nextRouteNumber} from './solver';
import {packet,pickupPacket} from './printing';
import {teamsNotIn,removeTeams} from './workflow';
import {stepWork,stepsDone} from './onboarding';
// Fixes from the Nov 28 season run on the real 2026 export (docs/SEASON-SIMULATION.md, decided with Hope on Nov 30).
async function pageTexts(bytes:ArrayBuffer){const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false}).promise;const out:string[]=[];for(let n=1;n<=doc.numPages;n++){const c=await (await doc.getPage(n)).getTextContent();out.push(c.items.map(i=>'str' in i?i.str:'').join(' ').replace(/\s+/g,' '));}await doc.destroy();return out;}
const AWAY='We are not able to have Santa visit our home on December 24 because we are experiencing a hardship or a difficult time',HOME='We are able to participate in the traditional visit from Santa to our home on December 24';
const row=(id:string,visit:string,notes='')=>({'Entry ID':id,'Family Name':'Synthetic','Pick-Up Event?':visit,'Eaton Fire Impact':'No','Jaycee Notes':notes,'Street Name':'Maple','House Number':'100','City & State':'Pasadena, CA','Zip Code':'91101','Child #1: Name':'Kid','Child #1: Letter to Santa':'Dear Santa'});
const printAll=(s:Season)=>{for(const r of s.routes)s.prints.push({id:String(r.number),route:r.number,version:1,at:'now',snapshot:snapshot(r,s)});};

describe('Pickup is the family’s own answer, and matters only for Letters and Print',()=>{
 it('a "can’t visit" answer makes the family pickup at import, with nothing to accept',()=>{const p=parseRows([row('1',AWAY),row('2',HOME)],'t','h');expect(p.families.map(f=>f.mode)).toEqual(['pickup','home']);expect(p.families[0].rsvp).toBe('waiting');for(const f of p.families)expect(f.proposals).not.toContain('mode:pickup');});
 it('a note that mentions pickup no longer proposes taking a home family off the routes',()=>{const p=parseRows([row('1',HOME,'Family asked if a relative can pick up')],'t','h');expect(p.families[0].mode).toBe('home');expect(p.families[0].proposals).not.toContain('mode:pickup');});
 it('a re-import follows a changed answer, unless someone set the delivery in the app',()=>{const s=emptySeason();mergeImport(s,parseRows([row('1',HOME),row('2',HOME)],'t','a'),'');s.families[1].mode='special';s.families[1].overrides.push('mode');mergeImport(s,parseRows([row('1',AWAY),row('2',AWAY)],'t','b'),'');expect(s.families.map(f=>f.mode)).toEqual(['pickup','special']);});
 it('a re-import that makes a routed family pickup takes them off their route, as the family dialog does',()=>{const s=emptySeason();mergeImport(s,parseRows([row('1',HOME),row('2',HOME)],'t','a'),'');s.routes=[{number:1,label:'Route 01',ids:['1','2'],locked:false,team:'',kind:'normal',pinned:[]}];mergeImport(s,parseRows([row('1',AWAY),row('2',HOME)],'t','b'),'');expect(s.families[0].mode).toBe('pickup');expect(s.families[0].rsvp).toBe('waiting');expect(s.routes[0].ids).toEqual(['2']);});
 it('the pickup packet prints the families that are ready and names the ones held back',async()=>{const s=demo();const pickups=s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled');expect(pickups.length).toBeGreaterThan(1);const held=pickups[0];held.airtableStatus='Issue, Investigating';
  const out=await pickupPacket(s);expect(out.held.map(h=>h.id)).toContain(held.id);expect(out.held.find(h=>h.id===held.id)!.reason).toBe('Not ready in Airtable: Status “Issue, Investigating”');
  const text=(await pageTexts(out.bytes)).join(' ');expect(text).toContain('Not in this packet');expect(text).not.toContain(`Pickup · ${held.name} `);for(const f of pickups.slice(1).filter(f=>!out.held.some(h=>h.id===f.id)))expect(text).toContain(`#${f.id.slice(2)}`);},30000);
 it('a pickup family with something in Airtable’s Flags stays out of the packet and is listed with the reason',async()=>{const s=demo();const pickups=s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled');const held=pickups[0];held.airtableFlags='Home visit or pick-up?';const out=await pickupPacket(s);expect(out.held).toContainEqual({id:held.id,name:held.name,reason:'Not ready in Airtable: Home visit or pick-up?'});const text=(await pageTexts(out.bytes)).join(' ');expect(text).toContain('Not in this packet');expect(text).toContain('Home visit or pick-up?');},30000);
 it('says why when no pickup family is ready',async()=>{const s=demo();for(const f of s.families.filter(f=>f.mode==='pickup'))f.airtableStatus='Issue, Investigating';await expect(pickupPacket(s)).rejects.toThrow(/No pickup family is ready to print.*Not ready in Airtable/s);});
});

describe('Letters say "Route 3 · Stop 5", so a late change reprints only the stops it moved',()=>{
 it('the letter header has no "of N"',async()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3&&!issues(r,s).length)!;const text=(await pageTexts((await packet(r,s)).bytes)).join(' ');expect(text).toMatch(new RegExp(`${r.label} · Stop 1a? `));expect(text).not.toMatch(new RegExp(`${r.label} · Stop \\d+[a-z]* of \\d+`));},30000);
 it('cancelling a middle stop marks only the later stops as changed',()=>{const s=demo();
  // A single-family stop in the middle, so removing it changes the stop count (a building's second family wouldn't).
  const single=(r:Season['routes'][number])=>routeStats(r,s).stops.findIndex((x,i)=>i>=2&&/^\d+$/.test(x.stopLabel));const r=s.routes.find(r=>r.ids.length>=5&&single(r)>0)!;printAll(s);const mid=routeStats(r,s).stops[single(r)].f.id;r.ids=r.ids.filter(id=>id!==mid);const d=diffSincePrint(r,s)!;expect(d.removed).toEqual([mid]);const changed=d.changed.map(c=>c.id);for(const id of r.ids.slice(0,2))expect(changed).not.toContain(id);expect(changed.length).toBeLessThan(r.ids.length);});
 it('a route printed before this change doesn’t turn stale on its own',()=>{const s=demo();printAll(s);const r=s.routes[0];const p=s.prints.find(p=>p.route===r.number)!;p.snapshot=p.snapshot.replace(/"stop":"([^"]+)"/g,(_,x)=>`"stop":"${x} of ${r.ids.length}"`);expect(printState(r,s)).toBe('Up to date');});
});

describe('Route numbering starts at 02',()=>{
 it('leaves 01 free when adding a special route or filling a gap',()=>{
  expect(nextRouteNumber(new Set())).toBe(2);
  expect(nextRouteNumber(new Set([2,4]))).toBe(3);
 });
 it('plans two routes with the first stop on each still numbered 1',()=>{
  const s=demo(12);s.routes=[];
  const result=solve(s,{fleet:2});
  expect(result.fleet).toBe(2);
  expect(result.routes.map(r=>r.number)).toEqual([2,3]);
  for(const r of result.routes)expect(routeStats(r,s).stops[0].stopLabel).toMatch(/^1[a-z]?$/);
 });
 it.each(['draft','printed','locked','pinned','other locked'])('handles Route 01 in an older %s plan',state=>{
  const s=demo(24);s.routes=solve(s,{fleet:2}).routes;
  const first=s.routes[0];first.number=1;first.label='Route 01';
  if(state==='printed')printAll(s);
  if(state==='locked')first.locked=true;
  if(state==='pinned')first.pinned=[first.ids[0]];
  if(state==='other locked')s.routes[1].locked=true;
  const next=solve(s,{fleet:2}).routes;
  expect(new Set(next.map(r=>r.number)).size).toBe(2);
  expect(next.flatMap(r=>r.ids).sort()).toEqual(s.routes.flatMap(r=>r.ids).sort());
  const legacy=next.find(r=>r.number===1);
  if(state==='draft'||state==='other locked')expect(legacy).toBeUndefined();
  else expect(legacy).toMatchObject({label:'Route 01',team:first.team,ids:first.ids});
 });
 it('a re-plan with fewer teams leaves no gaps in the route numbers',()=>{const s=demo();s.settings.fleetMode='fixed';s.settings.fleet=8;s.routes=solve(s).routes;s.routes.forEach((r,i)=>{r.number=10+i*5;r.label=`Route ${r.number}`;});s.settings.fleet=5;const next=solve(s).routes.filter(r=>r.kind==='normal');expect(next.map(r=>r.number)).toEqual([2,3,4,5,6]);expect(next.map(r=>r.label)).toEqual(['Route 02','Route 03','Route 04','Route 05','Route 06']);});
 it('each team stays with its route when the numbers close up',()=>{const s=demo();s.settings.fleetMode='fixed';s.settings.fleet=6;s.routes=solve(s).routes;s.routes.forEach((r,i)=>{r.number=20+i*3;});const before=new Map(s.routes.map(r=>[r.ids.join(),r.team]));const next=solve(s).routes;for(const r of next)if(before.has(r.ids.join()))expect(r.team).toBe(before.get(r.ids.join()));});
 it('once a route has printed, numbers stay as they were',()=>{const s=demo();s.settings.fleetMode='fixed';s.settings.fleet=6;s.routes=solve(s).routes;s.routes.forEach((r,i)=>{r.number=20+i*3;});printAll(s);const nums=solve(s).routes.map(r=>r.number);expect(nums.some(n=>n>6)).toBe(true);});
});

describe('Re-importing a smaller team sheet offers to remove the teams that aren’t in it',()=>{
 it('finds the teams missing from the sheet, and removing them takes them off their routes',()=>{const s=demo();const extra={id:'t-extra',name:'Team 99',lead:'',phone:'',spanish:false,notes:'',backBy:''};s.teams.push(extra);s.routes[0].team=extra.id;
  const missing=teamsNotIn(s,s.teams.filter(t=>t.id!==extra.id).map(t=>({name:t.name.toUpperCase(),lead:'',phone:'',spanish:false,notes:''})));expect(missing.map(t=>t.id)).toEqual([extra.id]);
  removeTeams(s,missing.map(t=>t.id),'');expect(s.teams.some(t=>t.id===extra.id)).toBe(false);expect(s.routes[0].team).toBe('');expect(s.changes.some(c=>/removed/.test(`${c.field} ${c.after}`))).toBe(true);});
});

describe('Step bar: Mail merge is done only when every route is',()=>{
 const none={families:0,importWork:0,routes:0,unrouted:0,children:0,pendingLetters:0,printed:0,stale:0,printBlockers:0,unprinted:0};
 it('one route never printed is not "All printed"',()=>{const c={...none,families:265,routes:22,children:723,printed:21,unprinted:1};expect(stepWork(c)['Mail merge']).toBe('1 not printed');expect(stepsDone(c)['Mail merge']).toBe(false);expect(stepWork({...c,unprinted:0})['Mail merge']).toBe('All printed');expect(stepsDone({...c,unprinted:0})['Mail merge']).toBe(true);});
 it('an empty season offers toy categories without marking packets ready',()=>{expect(stepWork(none)['Mail merge']).toBe('Toy categories available');expect(stepsDone(none)['Mail merge']).toBe(false);});
});

describe('Small things from the run',()=>{
 it('a good pin on an address with no ZIP reads "Needs a ZIP code", not "Pin OK"',()=>{expect(reviewReason({geo:'manual',geoConfidence:1,zip:''})).toBe('Needs a ZIP code');expect(reviewReason({geo:'manual',geoConfidence:1,zip:'91101'})).toBe('Pin OK');});
 it('the first plan says how many families it routed, not how many "changed route"',()=>{expect(planMessage({routes:22,longest:216,spread:17,unserved:0,outOfArea:0,moved:250,first:true})).toBe('22 routes planned. Longest 3h 36m, shortest 3h 19m. 250 families routed.');expect(planMessage({routes:22,longest:216,spread:17,unserved:0,outOfArea:0,moved:99,first:false})).toMatch(/99 families changed route\.$/);});
});
