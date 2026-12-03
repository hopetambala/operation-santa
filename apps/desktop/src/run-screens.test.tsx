import React from 'react';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {blankChild,diffSincePrint,migrate,routesNotPrinted,snapshot,type Season} from './model';
import {demo} from './solver';
import {PrintCenter} from './printcenter';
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
describe('Print',()=>{
 it('says when no North Pole phone is set, with a way to Settings',()=>{const s=calm();expect(text(html(PrintCenter as never,s))).not.toContain('No North Pole phone');s.settings.depotPhone='';const page=html(PrintCenter as never,s);expect(text(page)).toContain('No North Pole phone is set');expect(buttonTag(page,'Open Settings')).toBeDefined();});
 it('doesn’t count a child with no letter as a coordinator hold',()=>{const s=calm();const f=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!;f.children[0]={...empty(f.children[0].id),state:'do_not_print'};expect(text(html(PrintCenter as never,s))).toContain('Coordinator holds (0)');f.children[0].letter='Held';expect(text(html(PrintCenter as never,s))).toContain('Coordinator holds (1)');});
 it('counts the routes never printed, ignoring empty ones and the pickup packet',()=>{const s=calm();const full=s.routes.filter(r=>r.ids.length);expect(routesNotPrinted(s)).toBe(full.length);s.prints.push({id:'p',route:0,version:1,at:'now',snapshot:''});expect(routesNotPrinted(s)).toBe(full.length);s.prints.push({id:'q',route:full[0].number,version:1,at:'now',snapshot:snapshot(full[0],s)});expect(routesNotPrinted(s)).toBe(full.length-1);const other=full[1];other.ids=[];expect(routesNotPrinted(s)).toBe(full.length-2);});
 it('the step bar shows that count',()=>{const work=stepWork({families:9,importWork:0,routes:3,unrouted:0,children:9,pendingLetters:0,printed:2,stale:0,printBlockers:0,unprinted:1});expect(text(renderToStaticMarkup(React.createElement(StepBar as never,{page:'Print center',navigate:()=>{},target:(l:string)=>l,done:{},work} as never)))).toContain('1 not printed');});
});
describe('Address review: a family with no ZIP',()=>{
 it('has one edit button, not two',()=>{const s=calm();for(const f of s.families)f.geo='manual';const f=s.families.find(f=>f.status!=='cancelled'&&f.mode==='home')!;f.zip='';const page=html(Review as never,s);expect(text(page)).toContain('Needs a ZIP code');expect(text(page)).toContain('can’t tell whether it’s in your delivery area');expect([...page.matchAll(/>Fix the address</g)].length).toBe(1);expect(buttonTag(page,'Edit family address')).toBeUndefined();});
 it('with a good ZIP, Edit address is there',()=>{const s=calm();for(const f of s.families)f.geo='manual';const f=s.families.find(f=>f.status!=='cancelled'&&f.mode==='home')!;f.geo='review';const page=html(Review as never,s);expect(buttonTag(page,'Fix the address')).toBeDefined();expect(text(page)).not.toContain('delivery area.');});
});
describe('Seasons saved before these fixes',()=>{
 it('drop waiting “Move to pickup” proposals when opened, and keep the others',()=>{const s=demo();s.families[0].proposals=['mode:pickup','extra_toys'];expect(migrate(JSON.parse(JSON.stringify(s))).families[0].proposals).toEqual(['extra_toys']);});
 it('compare a packet printed with “Stop 5 of 10” to today’s without listing every family as changed',()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3)!;s.prints.push({id:'p',route:r.number,version:1,at:'now',snapshot:snapshot(r,s).replace(/"stop":"([^"]+)"/g,(_,x)=>`"stop":"${x} of ${r.ids.length}"`)});expect(diffSincePrint(r,s)!.changed).toEqual([]);});
});
