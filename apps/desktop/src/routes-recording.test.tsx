import React from 'react';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {unrouted,uid,addressReady,type Season} from './model';
import {demo,solve,applySolve} from './solver';
import {Planner,nextAfterPlan} from './planner';
import {MapView,mapProjection,mapTiles,fitRoute} from './ui';
import type {Ctx} from './ui';
// Hope's Routes recording (Dec 3): what the screen got wrong, pinned so undoing a fix fails here.
const read=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');
const layout=read('./styles.css');
const rule=(css:string,sel:string)=>{const at=css.indexOf(`\n${sel} {`);return at<0?'':css.slice(at,css.indexOf('}',at));};
const nothing=()=>{};
const planner=(s:Season,extra:Partial<Ctx>={})=>renderToStaticMarkup(React.createElement(Planner,{ctx:{s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,openReview:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing,...extra} as unknown as Ctx}));
const buttons=(page:string)=>[...page.matchAll(/<button[^>]*>(?:(?!<\/button>).)*<\/button>/gs)].map(m=>m[0]);
const label=(b:string)=>b.replace(/<[^>]+>/g,'').trim();
// Every home delivery has an address the map found, so nothing waits on Import.
const placed=()=>{const s=demo();for(const f of s.families)if(!addressReady(f)){f.mode='pickup';}s.routes=[];return s;};

describe('Planning',()=>{
 it('“As few as fit” leaves the team count the coordinator typed (it said 28 after planning 44)',()=>{
  const s=placed();s.settings.fleetMode='auto';s.settings.fleet=44;const result=solve(s);applySolve(s,result,'');
  expect(s.settings.fleet).toBe(44);expect(s.routes.length).toBeGreaterThan(0);
 });
 it('the Plan button in the steps says it’s planning, so a click is never met with nothing',()=>{
  // The header's buttons render into the toolbar, outside this page; the steps' own button has to say it too.
  const page=planner(placed(),{busy:true});const step=buttons(page).find(b=>label(b)==='Planning…');
  expect(page).toContain('class="setup"');expect(step).toBeDefined();expect(step).toContain('disabled');
 });
 it('“Go to Letters” isn’t the main button while families don’t fit on a route',()=>{
  const s=placed();s.routes=solve(s).routes;s.teams=s.routes.map((r,i)=>({id:uid(),name:`Team ${i+1}`,lead:'',phone:'',spanish:false,notes:'',backBy:''}));s.routes.forEach((r,i)=>{r.team=s.teams[i].id});
  expect(nextAfterPlan(s)).toBe('letters');
  const r=s.routes.find(r=>r.ids.length>1)!;r.ids=r.ids.slice(1);expect(unrouted(s).noRoom.length).toBe(1);
  expect(nextAfterPlan(s)).toBe('fit');
 });
});


describe('The step bar',()=>{
 it('doesn’t move when the season saves: the save status keeps one width for “Saving…” and “saved”',()=>{
  const main=read('./main.tsx');expect(main).toContain('save-labels');
  expect(rule(layout,'.save-labels')).toMatch(/display: grid/);
  expect(rule(layout,'.save-labels > span')).toMatch(/grid-area: 1 \/ 1/);
 });
});

describe('The map',()=>{
 it('draws only the selected route and explains its duration in the detail pane',()=>{
  const s=demo(),selected=s.routes[1];
  const page=planner(s,{selectedRoute:selected.number});
  const map=renderToStaticMarkup(<MapView s={s} selected={selected.number}/>);
  expect(map.match(/<polyline /g)).toHaveLength(1);
  expect(page).toContain('Street map of '+selected.label);
  expect(page).toContain('Optimize stop order');
  expect(page).toContain('min driving');expect(page).toContain('min parking');
  expect(page).toContain('min at doors');
 });
 it('uses the actual window less the return buffer even when the configured maximum is higher',()=>{
  const s=placed();s.settings.end='19:30';
  expect(planner(s)).toContain('2h 45m per route');
  s.routes=solve(s).routes;
  expect(planner(s)).toContain('Aim for <b>2h 45m</b> · Overtime after <b>2h 45m</b>');
  s.settings.end='16:45';
  expect(()=>solve(s)).toThrow('15 minutes');
 });
 it('fits a tight group even when distant families make the season very wide',()=>{
  const view=fitRoute([[400,250],[404,251]],800,250,.2);
  expect(view.w).toBeLessThan(8);
  expect(view.x).toBeLessThan(400);
  expect(view.x+view.w).toBeGreaterThan(404);
  expect(view.y).toBeLessThan(250);
  expect(view.y+view.h).toBeGreaterThan(251);
 });
 it('shows OpenStreetMap streets under the routes, with the credit OpenStreetMap asks for',()=>{
  const s=placed();s.routes=solve(s).routes;const html=renderToStaticMarkup(React.createElement(MapView,{s,selected:s.routes[0].number,large:true}));
  expect(html).toContain('<canvas class="street-layer"');
  expect(html).not.toContain('tile.openstreetmap.org');
  expect(html).toContain('© OpenStreetMap contributors');
 });
 it('uses dark land and road colours offline and keeps the address-review tile filter',()=>{
  const s=placed();s.routes=solve(s).routes;const html=renderToStaticMarkup(React.createElement(MapView,{s,selected:s.routes[0].number,large:true}));
  expect(html).toContain('street-layer');
  expect(read('./planner.css')).toContain('--street-land: var(--tk-dlite-semantic-color-street-land)');
  expect(read('./brand/generated/variables.dark.css')).toContain('--tk-dlite-semantic-color-street-land: #252a31');
  const address=renderToStaticMarkup(<MapView s={s} focus={s.families[0]} solo/>);
  expect(address).toContain('tile.openstreetmap.org');expect(address).toMatch(/<filter id="map-dark"/);
  const dark=layout.slice(layout.indexOf('.map-tiles {',layout.indexOf('prefers-color-scheme: dark) { .map-tiles')));
  expect(dark.slice(0,80)).toMatch(/filter: url\(#map-dark\)/);
 });
 it('places a pin where it was clicked: the drawing turns back into the same latitude and longitude',()=>{
  const s=placed();const p=mapProjection(s,s.families.filter(f=>f.lat!==null).map(f=>({lat:f.lat!,lon:f.lon!})));
  for(const f of s.families.slice(0,20)){if(f.lat===null||f.lon===null)continue;const [x,y]=p.xy(f.lat,f.lon);const back=p.latLon(x,y);expect(back.lat).toBeCloseTo(f.lat,5);expect(back.lon).toBeCloseTo(f.lon,5);}
 });
 it('fits the stops, not a margin around the North Pole: the families fill the drawing',()=>{
  const s=placed();const pts=s.families.filter(f=>f.lat!==null).map(f=>({lat:f.lat!,lon:f.lon!}));const p=mapProjection(s,pts);
  const xs=pts.map(f=>p.xy(f.lat,f.lon)[0]),ys=pts.map(f=>p.xy(f.lat,f.lon)[1]);
  expect(Math.max(Math.max(...xs)-Math.min(...xs),(Math.max(...ys)-Math.min(...ys))*1.75)).toBeGreaterThan(600);
 });
 it('asks for only the tiles in view, at a zoom that keeps them near their own size',()=>{
  const s=placed();const p=mapProjection(s,s.families.filter(f=>f.lat!==null).map(f=>({lat:f.lat!,lon:f.lon!})));
  const all=mapTiles(p,{x:0,y:0,w:800,h:500},800);const close=mapTiles(p,{x:300,y:200,w:100,h:62.5},800);
  expect(all.length).toBeGreaterThan(0);expect(all.length).toBeLessThan(40);expect(close.length).toBeLessThan(40);
  expect(close[0].z).toBe(all[0].z+3);
  // A tile's width on screen: its drawing width times screen pixels per drawing unit.
  for(const t of all){expect(t.size*800/800).toBeGreaterThan(128);expect(t.size*800/800).toBeLessThan(512);}
  for(const t of close){expect(t.size*800/100).toBeGreaterThan(128);expect(t.size*800/100).toBeLessThan(512);}
 });
});

it('prioritizes drafting the requested mix and distinguishes overtime from a team deadline',()=>{
  const s=demo();
  Object.assign(s.settings,{fleet:5,shortRoutes:1,max:90});
  expect(nextAfterPlan(s,true)).toBe('fit');
  expect(planner(s)).toContain('Expect overtime');
  expect(planner(s)).not.toContain('too late for this route');
  s.teams[0].backBy='16:31';
  expect(planner(s)).toContain('too late for this route');
});

it('reports coverage independently of overtime and explains short route timing',()=>{
 const s=demo();
 s.routes[0].short=true;
 const page=planner(s);
 expect(page.includes('eligible delivery families assigned')).toBe(true);
 expect(page.includes('Half the average standard trip')).toBe(true);
});
