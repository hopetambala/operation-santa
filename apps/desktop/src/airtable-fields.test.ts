import Papa from 'papaparse';
import {describe,expect,it} from 'vitest';
import {parseRows,mergeImport,importSummary,importRoutes,fallbackCsv} from './importer';
import {demoSeason,emptySeason,migrate,letterChecks,needsLook,checks,familyChecks,snapshot,TRANSLATION_CONTACT,notReady,notReadyReason,notReadyText,unrouted,reviewCounts,reviewQueue,moveGroup,printCheck,type Family,type Season} from './model';
import {solve,insertNew} from './solver';
// RELEASE-UX-PLAN items 1 (Spanish to English translations) and 9 (families not ready in Airtable; Dec 14: off routes, never blocking one).
const T=(n:number)=>`Child #${n}: Letter to Santa (Spanish to English translation)`;
const row=(extra:Record<string,string>={})=>({'Entry ID':'500','Family Name':'Synthetic','House Number':'100','Street Name':'Maple','Suffix':'Ave','City & State':'Pasadena, CA','Zip Code':'91101','Child #1: Name':'Ana','Child #1: Letter to Santa':'Querido Santa, quiero un libro.','Child #2: Name':'Ben','Child #2: Letter to Santa':'Querido Santa, quiero una pelota.',...extra});
describe('Spanish to English translations',()=>{
 it('imports a child’s translation, and the gate and additional-information translations',()=>{const f=parseRows([row({[T(2)]:'Dear Santa, I want a ball.','Gate Code / Additional Address Info (Spanish to English translation)':'Gate code 1225','Additional Information (Spanish to English translation)':'We have a dog.'})],'t','h').families[0];expect(f.children[0].translation).toBe('');expect(f.children[1].translation).toBe('Dear Santa, I want a ball.');expect(f.accessTranslation).toBe('Gate code 1225');expect(f.additionalTranslation).toBe('We have a dog.');});
 it('imports all 13 child translations and restores later ones on reimport without losing cleaned letters',()=>{
  const fields:Record<string,string>={};
  for(let i=1;i<=13;i++){
   fields['Child #'+i+': Name']='Child '+i;
   fields['Child #'+i+': Letter to Santa']='Libro '+i;
   fields[T(i)]='Book '+i;
  }
  const preview=()=>parseRows([row(fields)],'synthetic.csv','same-hash');
  const previous=emptySeason();
  mergeImport(previous,preview(),'');
  const s=structuredClone(previous);
  const expected=Array.from({length:13},(_,i)=>'Book '+(i+1));
  expect(s.families[0].children.map(c=>c.translation)).toEqual(expected);
  // Older releases retained the raw columns but imported translations only through child six.
  const last=s.families[0].children[12];
  last.translation='';
  last.clean='Mi libro';
  last.state='approved';
  s.routes=[{number:1,label:'Route 1',ids:['500'],kind:'normal',team:'',pinned:[],locked:false}];
  expect(importRoutes(s,preview())).toHaveLength(1);
  expect(importSummary(s,preview()).badges).toContain('1 changed');
  mergeImport(s,preview(),'');
  expect(importRoutes(structuredClone(s),preview())).toHaveLength(0);
  expect(s.families[0].children[12]).toMatchObject({translation:'Book 13',clean:'Mi libro',state:'approved'});
 });
 it('a phone number only in the translation still needs a look, and says to fix it in Airtable',()=>{const c=parseRows([row({[T(1)]:'Dear Santa, call my mom at (626) 555-0101.'})],'t','h').families[0].children[0];expect(letterChecks(c,1500)).toContain(TRANSLATION_CONTACT);expect(letterChecks(c,1500)).not.toContain('contains a phone number, email, or link');expect(needsLook(c,1500)).toBe(true);});
 // Review finding: the translation can't be edited in the app, so "Looks good" can't clear a phone number in it.
 it('an approved letter still blocks printing while its translation has a phone number',()=>{const s=demoSeason(12);s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.length)!;const f=s.families.find(f=>f.id===r.ids[0])!;const c=f.children[0];c.state='approved';c.translation='Dear Santa, call my mom at (626) 555-0101.';expect(needsLook(c,1500)).toBe(true);expect(checks(r,s).errors.join('\n')).toContain('needs a look');c.translation='Dear Santa, a bike please.';expect(needsLook(c,1500)).toBe(false);c.translation='Call (626) 555-0101';c.state='do_not_print';expect(needsLook(c,1500)).toBe(false);});
 it('the three-page warning counts the translation too',()=>{const s=demoSeason(3);const f=s.families.find(f=>f.mode==='home')!;f.children=[{...f.children[0],state:'approved',clean:'a'.repeat(3000),translation:''}];expect(familyChecks(f,s).warnings.join(' ')).not.toContain('3 pages');f.children[0].translation='b'.repeat(3000);expect(familyChecks(f,s).warnings.join(' ')).toContain('3 pages');});
 it('a re-import brings in a translation added later, even after someone looked at the letter',()=>{const s=emptySeason();mergeImport(s,parseRows([row()],'t','h'),'');s.families[0].overrides=['children'];s.families[0].children[1].state='approved';mergeImport(s,parseRows([row({[T(2)]:'Dear Santa, I want a ball.'})],'t','h2'),'');expect(s.families[0].children[1].translation).toBe('Dear Santa, I want a ball.');expect(s.families[0].children[1].state).toBe('approved');});
 it('a new translation makes the printed route stale',()=>{const s=demoSeason(12);s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.length)!;const before=snapshot(r,s);s.families.find(f=>f.id===r.ids[0])!.children[0].translation='Dear Santa…';expect(snapshot(r,s)).not.toBe(before);});
 it('a season saved by 0.3.0, before translations, opens with empty ones',()=>{const old=JSON.parse(JSON.stringify(demoSeason(3))) as Season;for(const f of old.families){for(const k of ['accessTranslation','additionalTranslation','airtableStatus'])delete (f as unknown as Record<string,unknown>)[k];for(const c of f.children)delete (c as unknown as Record<string,unknown>).translation;}const m=migrate(old);expect(m.families[0].children[0].translation).toBe('');expect(m.families[0].accessTranslation).toBe('');expect(m.families[0].airtableStatus).toBe('');});
});
describe('Families not ready in Airtable (Status “Issue, Investigating” or anything in Flags)',()=>{
 // A demo season stands in for an imported one. Rows keep each family's own address, so a re-import keeps its pin.
 const addr=(f:Family)=>({'Entry ID':f.id,'House Number':'','Street Name':f.street,'Suffix':'','City & State':f.city,'Zip Code':f.zip,'Apartment/Unit':f.unit});
 const season=()=>{const s=demoSeason(24);s.demo=false;const homes=s.families.filter(f=>f.mode==='home'&&f.geo==='ok'&&f.status!=='cancelled');return {s,f:homes[0],other:homes[1]};};
 // A new families array afterwards, as the app's update() gives, so byId's cache (keyed on the array) sees the merged records.
 const imp=(s:Season,fs:[Family,Record<string,unknown>][],hash:string,reason='')=>{const out=mergeImport(s,parseRows(fs.map(([f,extra])=>row({...addr(f),...Object.fromEntries(f.children.map((c,i)=>['Child #'+(i+1)+': Name',c.name])),...extra} as Record<string,string>)),'Letters.csv',hash),reason);s.families=[...s.families];return out;};
 const flagged={'Status':'Checked','Flags':'Address problem,Possible duplicate'};
 const clean={'Status':'Checked','Flags':''};
 it('reads Flags from a CSV export and from the Airtable API, and keeps the reason',()=>{
  const csv=parseRows([row({'Flags':'Address problem,Maybe out of area'})],'t','h').families[0];expect(csv.airtableFlags).toBe('Address problem, Maybe out of area');expect(notReady(csv)).toBe(true);
  const api=parseRows([{...row(),'Flags':['Home visit or pick-up?','No longer available'],__recordId:'rec1'}],'t','h',[],{api:true}).families[0];expect(api.airtableFlags).toBe('Home visit or pick-up?, No longer available');expect(notReadyText(api)).toBe('Not ready in Airtable: Home visit or pick-up?, No longer available');
  const held=parseRows([row({'Status':'Issue, Investigating','Flags':'Possible duplicate'})],'t','h').families[0];expect(notReadyReason(held)).toBe('Possible duplicate · Status “Issue, Investigating”');
  for(const ok of [row(),row({'Status':'Checked','Flags':''})])expect(notReady(parseRows([ok],'t','h').families[0])).toBe(false);});
 it('a flagged family is imported and listed with its reason in the preview, on Import and on Families',()=>{
  const {s,f}=season();const p=parseRows([row({...addr(f),...flagged})],'Letters.csv','h');const sum=importSummary(s,p);
  expect(sum.badges).toContain('1 family not ready in Airtable');expect(sum.notReady).toEqual([{id:f.id,name:'Synthetic',reason:'Address problem, Possible duplicate'}]);/* said once, in the badge and the list, not again under What happens next */expect(sum.lines.join(' ')).not.toMatch(/ready in Airtable/);
  mergeImport(s,p,'');const after=s.families.find(x=>x.id===f.id)!;expect(after.airtableFlags).toBe('Address problem, Possible duplicate');expect(reviewCounts(s).notReady).toBe(1);
  // Fixed in Airtable, not here: it waits on its own tab, not in the address queue.
  after.geo='review';expect(reviewQueue(s)).not.toContain(after);});
 it('the planner leaves it off every route, lists it with the reason, and re-planning doesn’t pull it in',()=>{
  const {s,f}=season();imp(s,[[f,flagged]],'h1');s.routes=solve(s).routes;expect(s.routes.some(r=>r.ids.includes(f.id))).toBe(false);
  const u=unrouted(s);expect(u.notReady.map(x=>x.id)).toEqual([f.id]);expect(u.noRoom.map(x=>x.id)).not.toContain(f.id);expect(notReadyText(u.notReady[0])).toBe('Not ready in Airtable: Address problem, Possible duplicate');
  s.routes=solve(s).routes;expect(s.routes.flatMap(r=>r.ids)).not.toContain(f.id);
  s.frozen=true;expect(insertNew(s,'added_late').inserted.map(x=>x.id)).not.toContain(f.id);
  expect(()=>moveGroup(s,f.id,s.routes[0].number,'')).toThrow(/Not ready in Airtable: Address problem/);
  expect(fallbackCsv(s)).not.toContain(`${f.id},`);});
 it('a status-only hold (Issue, Investigating) is left off the same way',()=>{const {s,f}=season();imp(s,[[f,{'Status':'Issue, Investigating'}]],'h1');s.routes=solve(s).routes;expect(s.routes.flatMap(r=>r.ids)).not.toContain(f.id);expect(unrouted(s).notReady.map(x=>x.id)).toEqual([f.id]);});
 it('a family already on a route leaves it when a re-import flags it',()=>{
  const {s,f}=season();imp(s,[[f,clean]],'h1');s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.includes(f.id))!;expect(r).toBeTruthy();s.prints.push({id:'p',route:r.number,version:1,at:'now',snapshot:snapshot(r,s)});
  const p=parseRows([row({...addr(f),...flagged})],'Letters.csv','h2');expect(importRoutes(s,p)).toContain(r.number);expect(()=>mergeImport(s,p,'')).toThrow(/reason/);
  mergeImport(s,p,'Airtable flag');expect(r.ids).not.toContain(f.id);expect(s.changes.find(c=>c.entity===f.id&&c.field==='route')).toMatchObject({before:r.label,after:'Unrouted',reason:'Airtable flag'});});
 it('once Airtable clears it (Checked, no Flags) and the team re-imports, it is routable again and goes on as added late',()=>{
  const {s,f}=season();imp(s,[[f,flagged]],'h1');s.routes=solve(s).routes;s.frozen=true;
  imp(s,[[f,clean]],'h2');const after=s.families.find(x=>x.id===f.id)!;expect(notReady(after)).toBe(false);expect(after.airtableFlags).toBe('');expect(unrouted(s).notReady).toEqual([]);expect(unrouted(s).noRoom.map(x=>x.id)).toContain(f.id);
  const res=insertNew(s,'added_late');expect(res.inserted.map(x=>x.id)).toContain(f.id);expect(s.changes.find(c=>c.entity===f.id&&c.field==='route')).toMatchObject({before:'Unrouted',reason:'added_late'});});
 it('routes print: no route is blocked by a held family, and the season check names every one',()=>{
  const {s,f,other}=season();const pickup=s.families.find(x=>x.mode==='pickup'&&x.status!=='cancelled')!;imp(s,[[f,flagged],[other,{'Status':'Issue, Investigating'}]],'h1');Object.assign(s.families.find(x=>x.id===pickup.id)!,{airtableFlags:'Home visit or pick-up?'});s.routes=solve(s).routes;
  for(const r of s.routes){expect(r.ids).not.toContain(f.id);expect(checks(r,s).errors.join('\n')).not.toMatch(/Airtable|hold/);}
  const all=printCheck(s.routes,s,{season:true});expect(all.errors.join('\n')).not.toMatch(/Airtable|hold/);
  const note=all.warnings.find(w=>/ready in Airtable/.test(w))!;expect(note).toMatch(/^Not ready in Airtable, so not printed: /);expect(note.match(/#\d+ \(/g)).toHaveLength(3);for(const id of [f.id,other.id,pickup.id])expect(note).toContain(`#${id}`);expect(note).toContain('Address problem, Possible duplicate');expect(note).toContain('Fix in Airtable, then import again.');});
 it('a newly held family blocks its stale route until removed or cleared',()=>{
  const {s,f}=season();imp(s,[[f,clean]],'h1');s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.includes(f.id))!;r.locked=true;
  Object.assign(s.families.find(x=>x.id===f.id)!,{airtableStatus:'Issue, Investigating'});const c=checks(r,s);expect(c.errors.join('\n')).toContain(`#${f.id}: Not ready in Airtable: Status “Issue, Investigating”. Take it off this route`);});
});
// The season-size synthetic export in the 2026 Letters table's shape (e2e/support/airtable-export.ts, form '2026').
// Its default 2025 shape is what the season E2E spec imports; both must give the same pickups and Eaton flags.
describe('The 2026 form shape at season size',()=>{
 it('makes the same families pickup from "Pick-Up Event?" as from 2025’s hardship answer, and reads Eaton from "Eaton Fire Impact"',async()=>{
  const {airtableExport}=await import('../../../e2e/support/airtable-export');const x=airtableExport(740);
  const read=(form:'2025'|'2026')=>parseRows(Papa.parse<Record<string,string>>(x.csv({form}).replace(/^﻿/,''),{header:true,skipEmptyLines:true}).data,'Letters-Mail Merge.csv','h');
  const y25=read('2025'),y26=read('2026');const ids=(p:typeof y25,flag:string)=>p.families.filter(f=>f.proposals.includes(flag)).map(f=>f.id);
  const away=x.families.filter(f=>f.away).map(f=>f.id);
  expect(away.length).toBeGreaterThan(0);
  const pickups=(p:typeof y25)=>p.families.filter(f=>f.mode==='pickup').map(f=>f.id);
  expect(pickups(y26)).toEqual(away);
  expect(pickups(y26)).toEqual(pickups(y25));
  expect(ids(y26,'eaton_impacted')).toEqual(x.families.filter(f=>f.eaton).map(f=>f.id));
  expect(y26.warnings.join('\n')).not.toMatch(/pickup question|doesn’t recognize/);
 });
});
