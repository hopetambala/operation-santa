// Address review after Hope's Routes walkthrough (Dec 3): "I pressed Pin is right and nothing changed", and the same
// families turned up twice. Synthetic families only.
import React from 'react';
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {type Season,type Family,blankFamily,blankChild,emptySeason} from './model';
import {Review} from './review';
import type {Ctx} from './ui';

const nothing=()=>{};
const ctxOf=(s:Season):Ctx=>({s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing,openReview:nothing} as unknown as Ctx);
const fam=(o:Partial<Family>={}):Family=>({...blankFamily(o.id??'260001'),name:'Synthetic',street:'12 Elm St',city:'Pasadena, CA',zip:'91101',lat:34.15,lon:-118.14,geo:'ok',status:'verified',children:[blankChild(`${o.id??'260001'}-1`)],...o});
const html=(s:Season)=>renderToStaticMarkup(<Review ctx={ctxOf(s)} lookup={nothing} progress=""/>);
const season=(...families:Family[])=>{const s=emptySeason();s.families=families;return s;};

describe('A family the map couldn’t place',()=>{
 const s=season(fam({id:'1',geo:'failed',lat:null,lon:null}));
 it('offers no greyed-out "Pin is right": there is no pin to confirm',()=>{expect(html(s)).not.toMatch(/Pin is right/);});
 it('makes Fix the address the main action and says how to get a pin',()=>{
  const h=html(s);expect(h).toMatch(/class="btn primary"[^>]*>Fix the address/);
  expect(h).toMatch(/The map couldn’t place this address/);
 });
});

describe('A family with a pin to check',()=>{
 const s=season(fam({id:'2',geo:'review'}));
 it('keeps Pin is right as the main action',()=>{expect(html(s)).toMatch(/class="btn primary"[^>]*>(<svg[^]*?<\/svg>)?Pin is right/);});
});

describe('A family on both lists',()=>{
 it('says in its Addresses row that it is also a possible duplicate, so the same family showing twice is explained',()=>{
  const s=season(fam({id:'3',geo:'review',street:'5 Oak St'}),fam({id:'4',geo:'review',street:'5 Oak St'}));
  expect(html(s)).toMatch(/possible duplicate: check Duplicates first/);
 });
});

describe('The web preview can open the demo season',()=>{
 it('in a dev build outside the desktop app, #demo loads the synthetic season (never in a release or the desktop app)',()=>{
  const main=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');
  expect(main).toMatch(/const devWeb=import\.meta\.env\.DEV&&!native;/);
  expect(main).toMatch(/if\(devWeb&&location\.hash==='#demo'\)practice\(\);/);
 });
});

// Hope, Dec 3: a coordinator who can't fix some addresses shouldn't be stuck. "Leave off routes for now": they stop
// counting on Import but stay visible as unrouted in Routes and the print check, so nobody is silently dropped.
import {reviewQueue,reviewCounts,unrouted,printCheck,flagList,flagLabel} from './model';
import {stepHints} from './onboarding';
describe('Leave off routes for now',()=>{
 const off=fam({id:'5',geo:'failed',lat:null,lon:null,flags:['leave_off_routes']});
 const s=season(off,fam({id:'6',geo:'failed',lat:null,lon:null}));
 it('is a flag a coordinator can add and remove from the Families table',()=>{expect(flagList).toContain('leave_off_routes');expect(flagLabel('leave_off_routes')).toBe('Off routes');});
 it('leaves Address review and Import’s count',()=>{expect(reviewQueue(s).map(f=>f.id)).toEqual(['6']);expect(reviewCounts(s).addresses).toBe(1);});
 it('stays unrouted, in its own bucket, not "needs an address"',()=>{const u=unrouted(s);expect(u.all.map(f=>f.id)).toContain('5');expect(u.leftOff.map(f=>f.id)).toEqual(['5']);expect(u.needsAddress.map(f=>f.id)).toEqual(['6']);});
 it('Routes and the print check name them',()=>{expect(stepHints(s).Routes).toMatch(/1 left off routes/);const pc=printCheck([],s,{season:true});expect(pc.warnings.join(' ')).toMatch(/1 family was left off routes/);expect(pc.errors.join(' ')).not.toMatch(/left off/);});
 it('isn’t counted as ready on Import or in the planner',()=>{for(const f of ['./main.tsx','./planner.tsx'])expect(readFileSync(new URL(f,import.meta.url),'utf8')).toMatch(/\.leftOff\.length/);});
 it('in Routes, a family left off says so and can be put back in Address review, not sent to a list it isn’t on',()=>{const p=readFileSync(new URL('./planner.tsx',import.meta.url),'utf8');expect(p).toMatch(/u\.leftOff\.includes\(f\)\?<Badge>Left off routes<\/Badge>/);expect(p).toMatch(/>Put back in Address review</);});
 it('Address review offers it for one family and for every address left, behind a confirmation',()=>{
  const h=html(season(fam({id:'7',geo:'failed',lat:null,lon:null}),fam({id:'8',geo:'review'})));
  expect(h).toMatch(/Can’t fix it\? <button type="button" class="text-button">Leave off routes<\/button>/);
  // The pinned row keeps three buttons, so Pin is right stays in view at 1000×600 (window.e2e).
  for(const row of h.match(/<div class="button-row pane-actions">.*?<\/div>/g)??[])expect(row).not.toMatch(/Leave off routes/);expect(h).toMatch(/>Leave 2 families off routes…</);
  expect(readFileSync(new URL('./review.tsx',import.meta.url),'utf8')).toMatch(/Leave \$\{plural\(queue\.length,'family','families'\)\} off routes for now\?/);
 });
});
