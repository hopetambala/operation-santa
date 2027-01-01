import React from 'react';
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {type Season,emptySeason,demoSeason} from './model';
import {type Ctx} from './ui';
import {Setup,ToolbarItem,PacketPages} from './kit';
import {ImportStart,MailMergeSetup} from './welcome';
import {Planner,nextAfterPlan} from './planner';
import {StepBar} from './brand/StepBar';
import {solve} from './solver';

// The native Mac kit (brand/kit.css, kit.tsx). Mockup and decisions: Hope's review, 2026-12-04.
const nothing=()=>{};
const ctxOf=(s:Season):Ctx=>({s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing,openReview:nothing} as unknown as Ctx);
const html=(el:React.ReactElement)=>renderToStaticMarkup(el);
const text=(m:string)=>m.replace(/<[^>]+>/g,' ').replace(/&#x27;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ');
const read=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');

describe('The kit',()=>{
 it('the Mac skin follows the platform, and the window is a sidebar beside the work',()=>{
  const main=read('./main.tsx'),css=read('./brand/kit.css');
  expect(main).toMatch(/navigator\.platform\)\)document\.documentElement\.classList\.add\('mac'\)/);
  expect(main).toContain("import './brand/kit.css';");
  expect(main).toMatch(/<aside className="sidebar" aria-label="Season">/);
  expect(main).toMatch(/<header ref=\{topbar\} className="topbar page-head">/);
  // 1rem is the Mac's 13px body size, and targets stay at least 24px (WCAG 2.5.8).
  const mac=read('./brand/generated/macos.css');
  expect(read('./brand/tokens.css')).toContain('@import "./generated/macos.css"');
  expect(mac).toMatch(/html\.mac \{[^}]*font-size: 81\.25%/);
  expect(mac).toMatch(/--tk-dlite-semantic-sizing-target-comfortable: 28px/);
  expect(css).toMatch(/\.mac \.btn, \.mac \.cta \{[^}]*min-height: var\(--tk-dlite-semantic-sizing-target-min\)/);
 });
 it('each step is an icon, its name and what is left; a done step shows a check, and its number stays in its name',()=>{
  const m=html(<StepBar page="Route planner" navigate={nothing} work={{Import:'Done','Routes':'8 routes','Mail merge':'26 letters to look at'}} done={{Import:true,Routes:false,'Mail merge':false}}/>);
  expect(m).toContain('aria-label="Step 1, done"');expect(m).toContain('aria-label="Step 2"');
  expect(m).toMatch(/class="active" aria-current="step"[^>]*>.*<strong>Routes<\/strong><small>8 routes<\/small>/);
 });
 it('a toolbar item always shows its label beside the icon',()=>{
  expect(text(html(<ToolbarItem icon={<svg/>} label="Special route" onClick={nothing}/>))).toContain('Special route');
 });
 it('a setup screen has numbered steps, one button and an optional picture and tip',()=>{
  const m=html(<Setup id="t" title="Do the thing" steps={[{title:'One',detail:'a'},{title:'Two',detail:'b'},{title:'Three',detail:'c'}]} actions={<button>Go</button>} tip="A tip"/>);
  expect(m).toMatch(/aria-labelledby="t"/);expect((m.match(/<li>/g)??[]).length).toBe(3);expect(text(m)).toContain('A tip');
  expect(text(html(<PacketPages/>))).toMatch(/Cover Route sheet Bag labels Letters/);
 });
});

describe('First-time setup on every step',()=>{
 it('Import: three steps, the Airtable view by name, and a drop zone',()=>{
  const t=text(html(<ImportStart view="Mail Merge Dev" disabled={false} onChoose={nothing} onFile={nothing}/>));
  expect(t).toMatch(/Export from Airtable.*Mail Merge Dev.*Download CSV.*Import the file.*Confirm addresses/);
  expect(t).toContain('Drop the Airtable export here');expect(t).toContain('Choose the Airtable export…');
 });
 it('Routes: before any route, the three things a plan needs and a button that drafts it',()=>{
  const s=demoSeason();s.routes=[];
  const t=text(html(<Planner ctx={ctxOf(s)}/>));
  expect(t).toMatch(/Plan routes in three steps.*150 N Madison Ave.*Addresses.*How many routes.*Short routes aim for half the time.*When teams leave and get back/);
  expect(t).toContain(`Draft ${s.settings.fleet} routes`);expect(t).not.toContain('Freeze plan');
 });
 it('Routes: with no families yet, the button goes to Import',()=>{
  const s=emptySeason();
  const t=text(html(<Planner ctx={ctxOf(s)}/>));
  expect(t).toContain('Go to Import');expect(t).not.toMatch(/Draft \d+ routes/);
 });
 it('Mail merge: says what it prints, and goes to the step that comes first',()=>{
  expect(text(html(<MailMergeSetup families={0} onImport={nothing} onRoutes={nothing}/>))).toContain('Go to Import');
  const t=text(html(<MailMergeSetup families={90} onImport={nothing} onRoutes={nothing}/>));
  expect(t).toMatch(/Print a packet for each team.*Go to Routes/);
 });
 it('Routes never offers address confirming as its main button; the route list links to Import instead',()=>{
  const s=demoSeason();s.routes=solve(s).routes;
  expect(nextAfterPlan(s)).toBe('addresses');expect(nextAfterPlan(s,true)).not.toBe('addresses');
  const m=html(<Planner ctx={ctxOf(s)}/>);
  expect(m).not.toMatch(/class="btn primary"[^>]*>Confirm \d+ address/);
 });
});
