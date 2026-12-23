import React from 'react';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {blankChild,diffSincePrint,migrate,routesNotPrinted,snapshot,type Season} from './model';
import {demo} from './solver';
import {MailMerge as PrintCenter} from './mailmerge';
import {ToySorting} from './ToySorting';
import {sortingPlan} from './sorting';
import {Cleanup} from './cleanup';
import {Review} from './review';
import {StepBar} from './brand/StepBar';
import {stepWork} from './onboarding';
import type {Ctx} from './ui';
// What the screens show for the bugs the real-data run found (Nov 28). Rendered, not read from the source: undoing a screen's
// change has to fail here. Clicks and dialogs are in e2e/specs/season-run.e2e.ts.
const html=(Screen:(p:{ctx:Ctx})=>React.ReactNode,s:Season)=>{const nothing=()=>{};const ctx={s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing} as unknown as Ctx;return renderToStaticMarkup(React.createElement(Screen,{ctx}));};
const buttonTag=(page:string,label:string)=>[...page.matchAll(/<button[^>]*>(?:(?!<\/button>).)*<\/button>/gs)].map(m=>m[0]).find(b=>b.replace(/<[^>]+>/g,'').trim()===label);
const text=(page:string)=>page.replace(/<[^>]+>/g,' ').replace(/&#x27;/g,"'").replace(/\s+/g,' ');
const empty=(id:string)=>({...blankChild(id),name:'Ava'});
// No letter needs a look and nothing is held, so each test adds only its own case.
const calm=()=>{const s=demo();for(const f of s.families){f.flags=f.flags.filter(x=>x!=='do_not_share_with_volunteers');for(const c of f.children){c.state='pending';c.letter='Dear Santa, a kite please.';c.clean=c.letter;c.translation='';c.files=[];}}return s;};

describe('Letters: a child who sent nothing',()=>{
 it('has its own tab with a count, so someone can glance at them (Hope chose this with the neutral line)',()=>{const s=calm();expect(text(html(Cleanup as never,s))).not.toContain('No letter (');const f=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!;f.children[0]=empty(f.children[0].id);const page=text(html(Cleanup as never,s));expect(page).toContain('No letter (1)');expect(page).toContain('0 to look at');});
 it('can be marked Looks good when someone flagged it, and says what prints',()=>{const s=calm();const f=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!;f.children[0]={...empty(f.children[0].id),state:'flagged'};const page=html(Cleanup as never,s);expect(buttonTag(page,'Looks good · next')).toBeDefined();expect(buttonTag(page,'Looks good · next')).not.toContain('disabled');expect(text(page)).toContain('This child sent no letter or drawing');});
 it('a letter someone emptied still can’t be marked Looks good',()=>{const s=calm();const f=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!;f.children[0]={...f.children[0],state:'flagged',clean:''};expect(buttonTag(html(Cleanup as never,s),'Looks good · next')).toContain('disabled');});
});
describe('Mail merge',()=>{
 it('opens on the first route’s letter pages in stop order, with the 2025 template’s fields (Hope, 2026-12-03)',()=>{const s=calm();const r=s.routes.find(r=>r.ids.length)!;const page=text(html(PrintCenter as never,s));expect(page).toContain(`${r.label} · Stop 1`);for(const field of ['Rudolph Route:','Family Name:','Address','Phone Number:','Child Name','Child Age','Gender','1st Choice','2nd Choice','Letters:'])expect(page).toContain(field);expect(page).toContain('Dear Santa, a kite please.');expect(page.indexOf(`${r.label} · Stop 1`)).toBeLessThan(page.indexOf(`${r.label} · Stop 2`));});
 it('shows what prints for a child with no letter and for a held child, not the held letter',()=>{const s=calm();const r=s.routes.find(r=>r.ids.length>1)!;const [a,b]=r.ids.map(id=>s.families.find(f=>f.id===id)!);a.children[0]=empty(a.children[0].id);b.children[0]={...b.children[0],state:'do_not_print',letter:'Secret wish',clean:'Secret wish'};s.routes=[r,...s.routes.filter(x=>x!==r)];const page=text(html(PrintCenter as never,s));expect(page).toContain('No letter this year.');expect(page).toContain('Letter held by coordinator.');expect(page).not.toContain('Secret wish');});
 it('strips emoji from the preview, as the print font does',()=>{const s=calm();const f=s.families.find(f=>f.id===s.routes.find(r=>r.ids.length)!.ids[0])!;f.children[0].first='🎵 Music';expect(text(html(PrintCenter as never,s))).toContain(' Music ');expect(text(html(PrintCenter as never,s))).not.toContain('🎵');});
 it('names the job that blocks printing, with its count, and sends the route’s fix to Letter review (UX review)',()=>{const s=calm();const r=s.routes.find(r=>r.ids.length)!;const f=s.families.find(f=>f.id===r.ids[0])!;f.children[0].state='flagged';s.routes=[r,...s.routes.filter(x=>x!==r)];const page=html(PrintCenter as never,s);expect(text(page)).toContain('Before printing: 1 letter');expect(buttonTag(page,'Review 1 letter')).toBeDefined();expect(buttonTag(page,'Open in Route planner')).toBeUndefined();expect(text(page)).toContain('1 letter needs a look in Letter review before this page prints');});
 it('puts both packet choices on the changed route’s own row',()=>{
  const s=calm();
  const route=s.routes[1];
  s.prints.push({id:'p',route:route.number,version:1,at:'now',snapshot:snapshot(route,s)});
  route.label='Updated route';
  const page=html(PrintCenter as never,s);
  const row=page.split('role="group" aria-label="Updated route">')[1]?.split('</div></div>')[0];
  expect(row).toBeDefined();
  expect(buttonTag(row!,'Print full route packet…')).toBeDefined();
  expect(buttonTag(row!,'Print changed pages…')).toBeDefined();
 });
 it('badges a route only once its print state says something',()=>{const s=calm();expect(text(html(PrintCenter as never,s))).not.toContain('Not printed');});
 it('says when no North Pole phone is set, with a way to Settings',()=>{const s=calm();expect(text(html(PrintCenter as never,s))).not.toContain('No North Pole phone');s.settings.depotPhone='';const page=html(PrintCenter as never,s);expect(text(page)).toContain('No North Pole phone is set');expect(buttonTag(page,'Open Settings')).toBeDefined();});
 it('keeps the extra printouts behind Settings ▸ Advanced (Hope, 2026-12-03)',()=>{const s=calm();const page=text(html(PrintCenter as never,s));for(const gone of ['Coordinator holds','MyRouteOnline CSV','Other printouts and exports'])expect(page).not.toContain(gone);expect(page).toContain('Alignment test page');s.settings.extraPrints=true;const on=text(html(PrintCenter as never,s));for(const b of ['Coordinator holds (0)','MyRouteOnline CSV','Alignment test page'])expect(on).toContain(b);});
 it('keeps the pickup event in view when there are pickup families',()=>{const s=calm();const pickups=s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled').length;expect(pickups).toBeGreaterThan(0);expect(text(html(PrintCenter as never,s))).toContain('Pickup event');});
 it('doesn’t count a child with no letter as a coordinator hold',()=>{const s=calm();s.settings.extraPrints=true;const f=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!;f.children[0]={...empty(f.children[0].id),state:'do_not_print'};expect(text(html(PrintCenter as never,s))).toContain('Coordinator holds (0)');f.children[0].letter='Held';expect(text(html(PrintCenter as never,s))).toContain('Coordinator holds (1)');});
 it('counts the routes never printed, ignoring empty ones and the pickup packet',()=>{const s=calm();const full=s.routes.filter(r=>r.ids.length);expect(routesNotPrinted(s)).toBe(full.length);s.prints.push({id:'p',route:0,version:1,at:'now',snapshot:''});expect(routesNotPrinted(s)).toBe(full.length);s.prints.push({id:'q',route:full[0].number,version:1,at:'now',snapshot:snapshot(full[0],s)});expect(routesNotPrinted(s)).toBe(full.length-1);const other=full[1];other.ids=[];expect(routesNotPrinted(s)).toBe(full.length-2);});
 it('the step bar shows that count',()=>{const work=stepWork({families:9,importWork:0,routes:3,unrouted:0,children:9,pendingLetters:0,printed:2,stale:0,printBlockers:0,unprinted:1});expect(text(renderToStaticMarkup(React.createElement(StepBar as never,{page:'Letter pages',navigate:()=>{},target:(l:string)=>l,done:{},work} as never)))).toContain('1 not printed');});
});
describe('Address review: a family with no ZIP',()=>{
 it('has one edit button, not two',()=>{const s=calm();for(const f of s.families)f.geo='manual';const f=s.families.find(f=>f.status!=='cancelled'&&f.mode==='home')!;f.zip='';const page=html(Review as never,s);expect(text(page)).toContain('Needs a ZIP code');expect(text(page)).toContain('can’t tell whether it’s in your delivery area');expect([...page.matchAll(/>Fix the address</g)].length).toBe(1);expect(buttonTag(page,'Edit family address')).toBeUndefined();});
 it('with a good ZIP, Edit address is there',()=>{const s=calm();for(const f of s.families)f.geo='manual';const f=s.families.find(f=>f.status!=='cancelled'&&f.mode==='home')!;f.geo='review';const page=html(Review as never,s);expect(buttonTag(page,'Fix the address')).toBeDefined();expect(text(page)).not.toContain('delivery area.');});
});
describe('Seasons saved before these fixes',()=>{
 it('drop waiting “Move to pickup” proposals when opened, and keep the others',()=>{const s=demo();s.families[0].proposals=['mode:pickup','extra_toys'];expect(migrate(JSON.parse(JSON.stringify(s))).families[0].proposals).toEqual(['extra_toys']);});
 it('compare a packet printed with “Stop 5 of 10” to today’s without listing every family as changed',()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3)!;s.prints.push({id:'p',route:r.number,version:1,at:'now',snapshot:snapshot(r,s).replace(/"stop":"([^"]+)"/g,(_,x)=>`"stop":"${x} of ${r.ids.length}"`)});expect(diffSincePrint(r,s)!.changed).toEqual([]);});
});

it('previews the Day 2 volunteer text in print order with delivery details removed',()=>{
 const s=calm(),f=sortingPlan(s).batches.assigned[0];
 Object.assign(f,{name:'PrivateSurname',street:'123 Maple Ave',phone:'(626) 555-0100',hardship:'Yes',rudolph:'no'});
 f.raw['Entry ID (No Prefix)']='89';
 Object.assign(f.children[0],{name:'Luz PrivateSurname',gender:'Girl',state:'approved',letter:'Discarded draft',clean:'Quiero un tren. PrivateSurname (626) 555-0100',translation:'I want a train. 123 Maple Ave'});
 const preview=text(html(ToySorting as never,s).split('<article').pop()!);
 expect(preview).toContain('Entry ID: 89');
 expect(preview).toContain('2 stickers for Entry ID 89');
 expect(preview).toMatch(/Review the wish list.*Pack the toys.*Done Luz .*Get your sticker at QA/);
 expect(preview).toContain('Priority 3');
 expect(preview).toContain('Pack 1 toy, a stocking stuffer, and an age-appropriate book per child.');
 expect(preview).not.toContain('Second choice');
 f.raw.Priority='1';
 const two=text(html(ToySorting as never,s).split('<article').pop()!);
 expect(two).toContain('Priority 1');
 expect(two).toContain((2*f.children.length)+' toys');
 expect(two).toContain('Second choice');
 expect(preview).toContain('Is your household below the Los Angeles County low income limit? No');
 expect(preview).toContain('Was your household impacted by the Eaton Fire? Yes');
 expect(preview).toMatch(/Letters to Santa.*Luz.*Girl.*English translation.*I want a train.*Original.*Quiero un tren.*Pack the toys.*Age Gender.*Done Luz .*Girl/);
 expect(preview).toContain('Use an Entry ID 89 sticker');
 expect(preview).not.toMatch(/Letter mentions|Discarded draft|PrivateSurname|Maple|555-0100/);
});

it('shows Additional Information in both previews and Notes for Santa on the route only',()=>{
 const s=calm(),f=sortingPlan(s).batches.assigned[0];
 s.routes=s.routes.filter(r=>r.ids.includes(f.id));
 f.additional='Loves music.';
 f.raw['Notes for Santa']='Ask about the choir.';
 const volunteer=text(html(ToySorting as never,s));
 expect(volunteer).toMatch(/Notes from the parent.*Loves music/);
 expect(volunteer).not.toContain('choir');
 const route=text(html(PrintCenter as never,s));
 expect(route).toMatch(/Notes from the parent.*Loves music.*Notes for Santa.*Ask about the choir/);
});

it('distinguishes unresolved gift reviews from separately covered gifts',()=>{
  const s=calm();
  s.families[0].airtableFlags='Address problem';
  s.families[1].raw['Toy Tag']='checked';
  const page=text(html(ToySorting as never,s));
  expect(page).toContain('Gift status · 240 children on file');
  expect(page).toContain('1 family needs review');
  expect(page).toContain('Donor toy tag · 1 family · 2 children');
});

it('keeps the review count visible when all gifts are on hold',()=>{
  const s=calm();
  for(const f of s.families)f.airtableFlags='Address problem';
  const page=text(html(ToySorting as never,s));
  expect(page).not.toContain('No families need toys');
  expect(page).toContain('96 families need review');
});

it('provides an actionable committee queue even for cancelled and separately covered families',()=>{
 const s=calm();
 const [a,b,c,d]=s.families;
 a.status='cancelled';b.raw['Toy Tag']='checked';c.raw['Special Purchase']='checked';d.airtableStatus='Issue, Investigating';
 const view=html(ToySorting as never,s);
 for(const expected of ['Committee follow-up','Cancellation reason','Confirm donor gifts','Confirm committee purchase','Resolve in Airtable, then import again']){
  expect(view.includes(expected),expected).toBe(true);
 }
});
