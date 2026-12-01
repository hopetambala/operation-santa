import Papa from 'papaparse';
import {describe,expect,it} from 'vitest';
import {parseRows,mergeImport} from './importer';
import {demoSeason,emptySeason,migrate,letterChecks,needsLook,checks,familyChecks,snapshot,TRANSLATION_CONTACT,type Season} from './model';
import {solve} from './solver';
// RELEASE-UX-PLAN items 1 (Spanish to English translations) and 9 (families on hold in Airtable).
const T=(n:number)=>`Child #${n}: Letter to Santa (Spanish to English translation)`;
const row=(extra:Record<string,string>={})=>({'Entry ID':'500','Family Name':'Synthetic','House Number':'100','Street Name':'Maple','Suffix':'Ave','City & State':'Pasadena, CA','Zip Code':'91101','Child #1: Name':'Ana','Child #1: Letter to Santa':'Querido Santa, quiero un libro.','Child #2: Name':'Ben','Child #2: Letter to Santa':'Querido Santa, quiero una pelota.',...extra});
describe('Spanish to English translations',()=>{
 it('imports a child’s translation, and the gate and additional-information translations',()=>{const f=parseRows([row({[T(2)]:'Dear Santa, I want a ball.','Gate Code / Additional Address Info (Spanish to English translation)':'Gate code 1225','Additional Information (Spanish to English translation)':'We have a dog.'})],'t','h').families[0];expect(f.children[0].translation).toBe('');expect(f.children[1].translation).toBe('Dear Santa, I want a ball.');expect(f.accessTranslation).toBe('Gate code 1225');expect(f.additionalTranslation).toBe('We have a dog.');});
 it('a phone number only in the translation still needs a look, and says to fix it in Airtable',()=>{const c=parseRows([row({[T(1)]:'Dear Santa, call my mom at (626) 555-0101.'})],'t','h').families[0].children[0];expect(letterChecks(c,1500)).toContain(TRANSLATION_CONTACT);expect(letterChecks(c,1500)).not.toContain('contains a phone number, email, or link');expect(needsLook(c,1500)).toBe(true);});
 // Review finding: the translation can't be edited in the app, so "Looks good" can't clear a phone number in it.
 it('an approved letter still blocks printing while its translation has a phone number',()=>{const s=demoSeason(12);s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.length)!;const f=s.families.find(f=>f.id===r.ids[0])!;const c=f.children[0];c.state='approved';c.translation='Dear Santa, call my mom at (626) 555-0101.';expect(needsLook(c,1500)).toBe(true);expect(checks(r,s).errors.join('\n')).toContain('needs a look');c.translation='Dear Santa, a bike please.';expect(needsLook(c,1500)).toBe(false);c.translation='Call (626) 555-0101';c.state='do_not_print';expect(needsLook(c,1500)).toBe(false);});
 it('the three-page warning counts the translation too',()=>{const s=demoSeason(3);const f=s.families.find(f=>f.mode==='home')!;f.children=[{...f.children[0],state:'approved',clean:'a'.repeat(3000),translation:''}];expect(familyChecks(f,s).warnings.join(' ')).not.toContain('3 pages');f.children[0].translation='b'.repeat(3000);expect(familyChecks(f,s).warnings.join(' ')).toContain('3 pages');});
 it('a re-import brings in a translation added later, even after someone looked at the letter',()=>{const s=emptySeason();mergeImport(s,parseRows([row()],'t','h'),'');s.families[0].overrides=['children'];s.families[0].children[1].state='approved';mergeImport(s,parseRows([row({[T(2)]:'Dear Santa, I want a ball.'})],'t','h2'),'');expect(s.families[0].children[1].translation).toBe('Dear Santa, I want a ball.');expect(s.families[0].children[1].state).toBe('approved');});
 it('a new translation makes the printed route stale',()=>{const s=demoSeason(12);s.routes=solve(s).routes;const r=s.routes.find(r=>r.ids.length)!;const before=snapshot(r,s);s.families.find(f=>f.id===r.ids[0])!.children[0].translation='Dear Santa…';expect(snapshot(r,s)).not.toBe(before);});
 it('a season saved by 0.3.0, before translations, opens with empty ones',()=>{const old=JSON.parse(JSON.stringify(demoSeason(3))) as Season;for(const f of old.families){for(const k of ['accessTranslation','additionalTranslation','airtableStatus'])delete (f as unknown as Record<string,unknown>)[k];for(const c of f.children)delete (c as unknown as Record<string,unknown>).translation;}const m=migrate(old);expect(m.families[0].children[0].translation).toBe('');expect(m.families[0].accessTranslation).toBe('');expect(m.families[0].airtableStatus).toBe('');});
});
describe('Families on hold in Airtable',()=>{
 // A demo season stands in for an imported one; its first home family is the one put on hold.
 const held=()=>{const s=demoSeason(12);s.demo=false;const f=s.families.find(f=>f.mode==='home'&&f.geo==='ok')!;const p=parseRows([row({'Entry ID':f.id,'Status':'Issue, Investigating'})],'t','h');expect(p.families[0].airtableStatus).toBe('Issue, Investigating');Object.assign(f,{airtableStatus:p.families[0].airtableStatus,raw:p.families[0].raw});s.routes=solve(s).routes;return {s,f};};
 it('importing “Issue, Investigating” blocks printing that family’s route, but leaves routing alone',()=>{const {s,f}=held();const r=s.routes.find(r=>r.ids.includes(f.id));expect(r,'the family is still routed').toBeTruthy();expect(familyChecks(f,s).errors).toContain(`#${f.id}: on hold in Airtable (Issue, Investigating). Resolve it there, then re-import.`);expect(checks(r!,s).errors.join('\n')).toContain('on hold in Airtable');});
 it('re-importing with Checked clears the block',()=>{const {s,f}=held();mergeImport(s,parseRows([row({'Entry ID':f.id,'Status':'Checked'})],'t','h2'),'');const after=s.families.find(x=>x.id===f.id)!;expect(after.airtableStatus).toBe('Checked');expect(familyChecks(after,s).errors.join('\n')).not.toContain('on hold in Airtable');});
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
