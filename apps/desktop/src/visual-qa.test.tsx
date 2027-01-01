import React from 'react';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {routeStats} from './model';
import {demo} from './solver';
import {MapView,poleLabel} from './ui';
// The visual QA audit (Dec 1). Each was measured in the running app first; what can be pinned without a window is here.
const read=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');
const layout=read('./styles.css'),ui=read('./brand/components.css');
// The declarations of the rule whose selector list is exactly this, outside any @media block (those are indented).
const rule=(css:string,sel:string)=>{const at=css.indexOf(`\n${sel} {`);return at<0?'':css.slice(at,css.indexOf('}',at));};

describe('Tokens',()=>{
 it('every token a screen uses exists (an undefined one silently drops the whole declaration)',()=>{
  const defined=new Set(read('./brand/generated/variables.css').match(/--tk-dlite-[\w-]+(?=:)/g));
  const used=new Set([layout,ui,...['main','planner','review','cleanup','mailmerge','more','welcome','ui'].map(f=>read(`./${f}.tsx`))].flatMap(x=>[...x.matchAll(/var\((--tk-dlite-[\w-]+)/g)].map(m=>m[1])));
  expect([...used].filter(x=>!defined.has(x)&&!/route-$/.test(x))).toEqual([]);
 });
});
describe('Planner map',()=>{
 it('keeps one marker per building and leaves the overview uncluttered',()=>{
  const s=demo();const r=s.routes.find(r=>{const st=routeStats(r,s);return st.places>1&&st.places<st.stops.length})!;
  const html=renderToStaticMarkup(React.createElement(MapView,{s,selected:r.number}));
  expect(html).not.toMatch(/<text[^>]*text-anchor="middle"[^>]*>\d+<\/text>/);
  const labels=[...html.matchAll(/data-stop="(\d+)"/g)].map(m=>Number(m[1]));
  expect(labels.sort((a,b)=>a-b)).toEqual(Array.from({length:routeStats(r,s).places},(_,i)=>i+1));
 });
 it('puts the North Pole name on a side with no stop under it',()=>{
  expect(poleLabel([400,250],[],1)).toEqual([418,236]);// right, when free
  expect(poleLabel([400,250],[],1,undefined,[[400,250],[550,250]])[0]).toBeLessThan(400);
  const [x,y]=poleLabel([400,250],[[440,250]],1);expect(x<=440&&440<=x+88&&y<=250&&250<=y+28).toBe(false);
  expect(poleLabel([790,250],[],1)[0]+88).toBeLessThanOrEqual(800);// and inside the drawing
 });
});
describe('States',()=>{
 it('keeps the full focus ring on macOS and uses the feedback label on red fills',()=>{
  const kit=read('./brand/kit.css');
  expect(rule(ui,':focus-visible')).toContain('outline: var(--tk-dlite-semantic-focus-ring-width) solid var(--tk-dlite-semantic-color-focus-ring)');
  expect(rule(kit,'html.mac :focus-visible')).not.toMatch(/outline(?:-color|-width)?:/);
  const label='color: var(--tk-dlite-semantic-color-text-on-feedback)';
  for(const block of [rule(ui,'.btn.danger'),rule(kit,'.mac .btn.danger'),rule(ui,'.nav-pills b')])expect(block).toContain(label);
  expect(ui).toMatch(/\.btn\.danger:hover:not\(:disabled\) \{[^}]*color: var\(--tk-dlite-semantic-color-text-on-feedback\)/);
 });
 it('the check on the current step is dark on white, not white on pale green',()=>{expect(rule(layout,'.step-bar button.active.done .step-number')).toMatch(/color-action-primary/);});
 it('pressed wins over hover, so a click shows',()=>{
  const hover=ui.indexOf('.btn.primary:hover');const press=ui.indexOf('.btn.primary:active',hover);expect(hover).toBeGreaterThan(0);expect(press).toBeGreaterThan(hover);
 });
 it('hovering the selected tab keeps it selected',()=>{expect(ui).toMatch(/\.tabs button\.active:hover/);});
 it('only rows that open something light up under the pointer',()=>{expect(ui).not.toMatch(/tbody tr:hover/);expect(ui).toMatch(/tr\.row-link:hover/);});
 it('focus rings on full-width rows are drawn inside the panel that would clip them',()=>{expect(layout).toMatch(/\.route-card:focus-visible, \.review-row:focus-visible \{[^}]*outline-offset: calc\(-1/);});
});
describe('Layers',()=>{
 it('a dialog is centered in a desktop window; only a phone docks it to the bottom',()=>{
  expect(rule(ui,'.overlay')).toMatch(/align-items:\s*center/);expect(layout).toMatch(/\.overlay \{ align-items: flex-end; \}/);
 });
 it('a dialog’s buttons stay in view while its form scrolls',()=>{expect(rule(ui,'.modal .form-footer')).toMatch(/position:\s*sticky/);});
 it('a toast stays off the title row’s buttons',()=>{const t=rule(ui,'.toast');expect(t).toMatch(/bottom:/);expect(t).not.toMatch(/\btop:/);});
 it('a toast is no wider than the list side of a step, so it never reaches the pinned buttons',()=>{expect(rule(ui,'.toast')).toMatch(/max-width: min\(40vw - /);});
 it('a toast still up when a dialog opens moves off the dialog’s buttons, which are at its bottom',()=>{expect(rule(ui,'.app:has(.overlay) .toast')).toMatch(/bottom:\s*auto/);});
});
describe('Empty states',()=>{
 it('a search that finds nobody says so, instead of asking for an import',()=>{expect(read('./main.tsx')).toContain('No families match');});
});
describe('Cascade',()=>{
 it('the phone width lets the Address review tabs wrap (the override came before the rule it overrides)',()=>{expect(layout.lastIndexOf('.review-head .tabs { min-width: 0')).toBeGreaterThan(layout.indexOf('\n.review-head .tabs {'));});
});
// Spacing roles: the scale says which sizes exist; these say which one a panel, a bar or a gap uses, so a screen lines up.
describe('Spacing',()=>{
 const code=[layout,ui].map(css=>css.replace(/\/\*[\s\S]*?\*\//g,''));
 it('every padding, margin and gap comes from the scale',()=>{
  const bad=code.flatMap(css=>[...css.matchAll(/(?<![\w-])((?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)*)\s*:\s*([^;{}]+)/g)].filter(m=>/\d(px|rem|em|vh)/.test(m[2])&&!/var\(/.test(m[2])).map(m=>m[0].trim()));
  expect(bad.filter(x=>x!=='margin: -1px')).toEqual([]);// the visually-hidden clip
 });
 it('a panel has one side inset, whatever is in it: heading, table, row, toolbar or map key',()=>{
  expect(ui).toMatch(/:root \{[^}]*--inset-panel: var\(--tk-dlite-semantic-spacing-600\)[^}]*--inset-bar: var\(--tk-dlite-semantic-spacing-300\)[^}]*--gap-panels: var\(--tk-dlite-semantic-spacing-500\)[^}]*--gap-bar: var\(--tk-dlite-semantic-spacing-300\)/);
  const uses=(css:string,sel:string)=>expect([sel,rule(css,sel)]).toEqual([sel,expect.stringContaining('var(--inset-panel)')]);
  for(const sel of ['.panel-head','.panel-padding'])uses(ui,sel);
  for(const sel of ['.toolbar','.bulk-bar','.table-foot','.map-key','.route-card','.review-row','.stop','.route-team','.dup-group','.dup-row.padded','.season-banner','.planner-controls','.print-card','.stat-card','.scenario-row','.letter-original','.gift-summary','.attachment'].filter(x=>rule(layout,x)))uses(layout,sel);
  expect(layout).toMatch(/\.panel :is\(th, td\):first-child \{ padding-left: var\(--inset-panel\); \}/);
 });
 it('bars keep the bar inset above and below, and the bar gap to what they control',()=>{
  expect(rule(layout,'.planner-controls')).toMatch(/padding: var\(--inset-bar\) var\(--inset-panel\)/);expect(rule(layout,'.planner-controls')).toContain('var(--gap-bar)');expect(rule(ui,'.tabs')).toContain('margin-bottom: var(--gap-bar)');
 });
});
// Choices from the audit, each built as recommended.
describe('Choices',()=>{
 const main=read('./main.tsx'),planner=read('./planner.tsx');
 it('what can’t be undone, or throws work away, is red and never the green primary',()=>{
  for(const [src,label] of [[main,'Purge now'],[main,'Discard changes'],[planner,"Remove {plural(missing.teams.length,'team')}"]] as const){const at=src.indexOf(label+'</Button>');expect(at,label).toBeGreaterThan(0);const open=src.lastIndexOf('<Button',at);expect(src.slice(open).startsWith('<Button danger '),label).toBe(true);}
  const rm=planner.indexOf('Remove team</Button>');expect(planner.slice(planner.lastIndexOf('<Button',rm)).startsWith('<Button quietDanger ')).toBe(true);
 });
 it('Import is the primary button on Families, and steps back on Address review, where Geocode is',()=>{expect(main).toContain("<Button primary={page==='Families'&&active.length===0} disabled={busy||!saved}");});
 it('an error leaves with its page, unless it is about saving',()=>{expect(main).toMatch(/const go=\(name:string[^)]*\)=>\{[^\n]*if\(!saveFailed\)setError\(''\)/);});
 it('only a frozen plan is marked; a draft needs no chip (UX review)',()=>{expect(planner).toContain('{s.frozen&&<Badge tone="green"><Lock size={13}/>Frozen</Badge>}');expect(planner).not.toContain("'Draft'");});
 it('choices read as they do in the table: Pickup, not pickup',()=>{expect(main).not.toMatch(/<option key=\{x\}>\{x\}<\/option>/);expect(main).not.toMatch(/<option key=\{x\} value=\{x\}>\{x\.replaceAll/);expect(main).toContain('<option key={x} value={x}>{sentence(x)}</option>');});
 it('a pressed secondary button is darker than a hovered one',()=>{const css=read('./brand/generated/variables.css');const v=(n:string)=>css.match(new RegExp(`--tk-dlite-semantic-color-${n}: (#[0-9a-f]{6})`))?.[1];expect(v('action-secondary-active')).not.toBe(v('surface-sunken'));const hover=ui.indexOf('.btn:hover:not(:disabled)');expect(ui.indexOf('color-action-secondary-active',hover)).toBeGreaterThan(hover);});
});
