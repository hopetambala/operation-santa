import React from 'react';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {type Season,type Family,blankFamily,blankChild,geoLabel,addressProblems,routeFacts,checks,timingSummary,seasonWarnings,unrouted,emptySeason,migrate,family} from './model';
import {demo,planMessage} from './solver';
import {stepWork,stepsDone,stepHints,type StepCounts} from './onboarding';
import {proposalSource,proposalEffect,reviewCounts,acceptAllSummary,Review} from './review';
import {parseRows,mergeImport,importSummary,type ImportPreview} from './importer';
import {assignmentRows,teamRows} from './workflow';
import {settingsGroups,routeTimingGroups} from './more';
import {fitBox,zoomBox,zoomAnchor,mapProjection,leastWidth,type Box,PassphraseField,type Ctx} from './ui';
import {ImportStart} from './welcome';
import {Planner,Teams,nextAfterPlan} from './planner';

// Findings from the first watched session (S01, 2026-12-03): op-santa-app-ux-research/2026_12_03. Each block names its finding.
const nothing=()=>{};
const ctxOf=(s:Season):Ctx=>({s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing,openReview:nothing} as unknown as Ctx);
const html=(el:React.ReactElement)=>renderToStaticMarkup(el);
const text=(markup:string)=>markup.replace(/<[^>]+>/g,' ').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/\s+/g,' ');
const fam=(o:Partial<Family>={}):Family=>({...blankFamily(o.id??'260001'),name:'Synthetic',street:'12 Elm St',city:'Pasadena, CA',zip:'91101',lat:34.15,lon:-118.14,geo:'ok',status:'verified',children:[blankChild(`${o.id??'260001'}-1`)],...o});
const row=(o:Record<string,string>={})=>({'Entry ID':'260001','Family Name':'Synthetic','House Number':'12','Street Name':'Elm St','City & State':'Pasadena, CA','Zip Code':'91101','Child #1: Name':'Alex','Child #1: Letter to Santa':'Dear Santa','Jaycee Notes':'',...o});
const counts=(o:Partial<StepCounts>={}):StepCounts=>({families:10,importWork:0,routes:2,unrouted:0,waiting:0,children:20,pendingLetters:0,printed:0,stale:0,printBlockers:0,unprinted:0,...o});

describe('A1 · passphrase can be checked, and says who uses it',()=>{
 it('has a show/hide control that reveals what was typed',()=>{const m=html(<PassphraseField label="Season passphrase" value="secret words" onChange={nothing}/>);expect(m).toContain('type="password"');expect(m).toMatch(/aria-label="Show passphrase"/);expect(m).toContain('aria-pressed="false"');});
 it('is used for every passphrase field: create, unlock and packet',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).not.toMatch(/type="password"/);expect(src.match(/<PassphraseField/g)?.length).toBeGreaterThanOrEqual(4);});
 it('the new-season dialog says everyone shares one passphrase and where the file goes next',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/same passphrase/);expect(src).toMatch(/no separate logins/);expect(src).toMatch(/Choose where to save it/);});
});
describe('A3 · import instructions name the Airtable view and the menu path',()=>{
 it('names the view from Settings and the Download CSV menu',()=>{const t=text(html(<ImportStart view="Mail Merge Dev" disabled={false} onChoose={nothing} onFile={nothing}/>));expect(t).toContain('Mail Merge Dev');expect(t).toMatch(/Download CSV/);expect(t).toMatch(/Letters table/);});
 it('the view is a season setting, with 2026’s view as the default',()=>{expect(emptySeason().settings.airtableView).toBe('Mail Merge Dev');expect(settingsGroups.flatMap(g=>g.fields).some(f=>f.key==='airtableView')).toBe(true);const old=emptySeason();delete (old.settings as Partial<Season['settings']>).airtableView;expect(migrate(old).settings.airtableView).toBe('Mail Merge Dev');});
});
describe('A4 · the import preview says what happens to each kind of record',()=>{
 const s=emptySeason();s.settings.proposedFlags=true;const p:ImportPreview={families:[fam({id:'260001'}),fam({id:'260002',mode:'pickup',rsvp:'waiting',proposals:['spanish_speaker']})],warnings:[],name:'Letters-Mail Merge Dev.csv',hash:'x'};p.families[0].children[0].files=[{id:'f',name:'a.png',url:'https://x',airtableId:'',kind:'image',state:'pending',hash:'',renders:[],error:'',tries:0}];
 const sum=importSummary(s,p);
 it('every count names its unit',()=>{expect(sum.badges).toEqual(expect.arrayContaining(['2 new families','0 changed','0 missing from this export','1 child’s upload to download','1 family with proposed flags','1 pickup family']));});
 it('lists the consequences, including pickup families and in-app edits',()=>{const all=sum.lines.join(' ');expect(all).toMatch(/never deleted/);expect(all).toMatch(/letters and the pickup packet, never routed/);expect(all).toMatch(/edited in this app keep your edit/);expect(all).toMatch(/Nothing is applied until you confirm/);expect(all).toMatch(/Census/);});
 it('with Proposed flags off (the default), the preview never mentions proposals',()=>{const off=importSummary(emptySeason(),p);expect(off.badges.join(' ')).not.toMatch(/proposed/);expect(off.lines.join(' ')).not.toMatch(/proposed|confirm them/);});
});
describe('A5 · import and upload messages say what they count',()=>{
 it('the upload message counts children’s letters and drawings, not people',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./cleanup.tsx',import.meta.url),'utf8');expect(src).toMatch(/Children’s uploads \(letters and drawings\)/);expect(src).not.toMatch(/`Uploads: \$\{r\.converted\} converted/);});
 it('address lookup progress floats instead of pushing the page down',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/className="lookup-status"/);expect(src).not.toMatch(/lookupProgress&&<p className="inline-warning flush"/);});
});
describe('A6 · the families table keeps its column names in view',()=>{
 it('the header is sticky under the top bar',async()=>{const {readFileSync}=await import('node:fs');const css=readFileSync(new URL('./styles.css',import.meta.url),'utf8');expect(css).toMatch(/\.family-table-wrap\s*\{[^}]*overflow-x:\s*clip/);expect(css).toMatch(/\.family-table-wrap thead th\s*\{[^}]*position:\s*sticky[^}]*top:\s*var\(--topbar-height/);const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/className="table-wrap family-table-wrap"/);});
});
describe('B1–B3, row 5 · a family row says what it needs, in words',()=>{
 it('“Check pin” is gone: the row says why a person needs to look',()=>{expect(geoLabel(fam())).toBe('On the map');expect(geoLabel(fam({geo:'review',geoConfidence:.4}))).toBe("Map wasn't sure (40%)");expect(geoLabel(fam({geo:'failed'}))).toBe('No match found');expect(geoLabel(fam({geo:'pending'}))).toBe('Not looked up yet');expect(geoLabel(fam({zip:'9110'}))).toBe('Needs a ZIP code');});
 it('a pickup family needs no pin, so it never reads as an address problem',()=>{expect(geoLabel(fam({mode:'pickup',geo:'pending',lat:null,lon:null}))).toBe('Not needed (pickup)');});
 it('the family dialog explains pickup, the Airtable hold, field sources and that edits stay local',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/never routed/);expect(src).toMatch(/Issue, Investigating/);expect(src).toMatch(/written by a Jaycee in Airtable/);expect(src).toMatch(/family’s answer/);expect(src).toMatch(/don’t go back to Airtable/);expect(src).not.toMatch(/Confirm them in Address review\./);});
 it('proposals in the family dialog can be added or dismissed right there, and link to their review item',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/openReview\('flags'/);expect(src).toMatch(/Add flag/);expect(src).toMatch(/Dismiss/);});
});
describe('B1, B2, B8 · each proposed flag names its source and what accepting it changes',()=>{
 it('names the source',()=>{expect(proposalSource(fam({sourceNotes:'family speaks Spanish only'}),'spanish_speaker')).toMatch(/Jaycee Notes/);expect(proposalSource(fam({sourceNotes:'',language:'es'}),'spanish_speaker')).toMatch(/answered the form in Spanish/);expect(proposalSource(fam({hardship:'Yes'}),'eaton_impacted')).toMatch(/Eaton Fire answer: “Yes”/);expect(proposalSource(fam({sourceNotes:'needs extra toys'}),'extra_toys')).toMatch(/Jaycee Notes: “needs extra toys”/);});
 it('says what accepting does',()=>{expect(proposalEffect('spanish_speaker')).toMatch(/ES on the route sheet/);expect(proposalEffect('do_not_share_with_volunteers')).toMatch(/coordinator/);expect(proposalEffect('eaton_impacted')).toMatch(/not printed/);});
 it('Accept all says how many of each it adds, and what it leaves open',()=>{const s=emptySeason();s.families=[fam({id:'1',proposals:['spanish_speaker','eaton_impacted']}),fam({id:'2',proposals:['spanish_speaker']}),fam({id:'3',geo:'review',airtableStatus:'Issue, Investigating'})];const a=acceptAllSummary(s);expect(a.families).toBe(2);expect(a.byFlag).toEqual([['Spanish speaker',2],['Eaton impacted',1]]);expect(a.stillOpen.join(' ')).toMatch(/1 address to confirm/);expect(a.stillOpen.join(' ')).toMatch(/1 Airtable hold/);});
 it('a dismissed proposal stays dismissed when the same export is imported again',()=>{const s=emptySeason();const p=parseRows([row({'Jaycee Notes':'needs extra toys'})],'a.csv','h1');mergeImport(s,p,'');const f=s.families[0];expect(f.proposals).toEqual(['extra_toys']);f.proposals=[];f.dismissed=['extra_toys'];const again=parseRows([row({'Jaycee Notes':'needs extra toys please','Family Name':'Synthetic B'})],'a.csv','h2');mergeImport(s,again,'');expect(s.families[0].proposals).toEqual([]);});
});
describe('B4 / D1 · flag facts kept in Airtable come in as flags, not proposals',()=>{
 it('reads checkbox columns named after a flag',()=>{const p=parseRows([row({'Spanish Speaker':'checked','Adopt a Family':'','Jaycee Notes':'adopt a family'})],'a.csv','h');const f=p.families[0];expect(f.flags).toContain('spanish_speaker');expect(f.proposals).not.toContain('spanish_speaker');expect(f.proposals).not.toContain('adopt_a_family');expect(p.flagColumns).toEqual(['Spanish speaker','Adopt a family']);});
 it('a re-import follows Airtable for those flags unless they were edited in the app',()=>{const s=emptySeason();mergeImport(s,parseRows([row({'Spanish Speaker':'checked'})],'a.csv','h1'),'');expect(s.families[0].flags).toContain('spanish_speaker');mergeImport(s,parseRows([row({'Spanish Speaker':''})],'a.csv','h2'),'');expect(s.families[0].flags).not.toContain('spanish_speaker');});
 it('without such columns nothing changes: notes still only propose',()=>{const p=parseRows([row({'Jaycee Notes':'spanish'})],'a.csv','h');expect(p.families[0].flags).toEqual([]);expect(p.families[0].proposals).toContain('spanish_speaker');expect(p.flagColumns).toEqual([]);});
});
describe('B5 · review counts say what they count',()=>{
 const s=emptySeason();s.settings.proposedFlags=true;s.families=[fam({id:'1',street:'1 Ash St',geo:'review'}),fam({id:'2',street:'2 Birch St',geo:'failed'}),fam({id:'3',street:'5 Oak St'}),fam({id:'4',street:'5 Oak St'}),fam({id:'5',street:'7 Pine St',proposals:['extra_toys']}),fam({id:'6',street:'9 Cedar St',mode:'pickup',geo:'pending',lat:null,lon:null})];
 it('counts families, groups and addresses separately',()=>{const c=reviewCounts(s);expect(c).toMatchObject({addresses:2,dupGroups:1,dupFamilies:2,outOfArea:0,proposals:1,families:5,lookup:1});});
 it('the Import step names its unit, and its hint breaks the number down',()=>{expect(stepWork(counts({importWork:225})).Import).toBe('225 families to check');expect(stepHints(s).Import).toBe('2 addresses to confirm · 1 possible duplicate group (2 families) · 1 family with proposed flags');expect(stepHints(s).Import).not.toMatch(/\b0 /);});
 it('Address review tabs carry units, and Look up only shows when there is something to look up',async()=>{const {readFileSync}=await import('node:fs');expect(readFileSync(new URL('./review.tsx',import.meta.url),'utf8')).toMatch(/\(pending>0\|\|!!progress\)&&<Button primary/);const t=text(html(<Review ctx={ctxOf(s)} lookup={nothing} progress=""/>));expect(t).toContain('Addresses (2 to confirm)');expect(t).toContain('Duplicates (1 group)');expect(t).toContain('Proposed flags (1 family)');expect(t).not.toMatch(/LEFT TO LOOK UP|NEED A PERSON/);});
 // S01 recording (Dec 3): 219 of "240 families to check" were proposed flags. Airtable carries the flags, so with the
 // switch off (the default) proposals neither count as Import's work nor show a tab.
 it('with Proposed flags off, a family with only a proposal is not Import work and the tab is gone',()=>{const off=structuredClone(s);off.settings.proposedFlags=false;expect(reviewCounts(off)).toMatchObject({proposals:0,families:4});expect(stepHints(off).Import).not.toMatch(/proposed/);const t=text(html(<Review ctx={ctxOf(off)} lookup={nothing} progress=""/>));expect(t).not.toContain('Proposed flags');});
});
describe('B6 · an uncertain address says what is missing and how to check it',()=>{
 it('lists the missing parts',()=>{expect(addressProblems(fam({street:'Elm St'}))).toEqual(['no house number']);expect(addressProblems(fam({street:'',city:'',zip:''}))).toEqual(['no street','no city','no ZIP code']);expect(addressProblems(fam({zip:'9110'}))).toEqual(['a ZIP code that isn’t 5 digits']);expect(addressProblems(fam())).toEqual([]);});
 it('the review pane shows the problem, both addresses side by side, and Google Maps for the suggestion',()=>{const s=emptySeason();s.families=[fam({id:'1',street:'Elm St',geo:'review',geoConfidence:.4,suggestion:{lat:34.1,lon:-118.1,label:'12 ELM ST, PASADENA, CA, 91101',confidence:.4}})];const t=text(html(<Review ctx={ctxOf(s)} lookup={nothing} progress=""/>));expect(t).toMatch(/The address has no house number\./);expect(t).toMatch(/You have/);expect(t).toMatch(/Map found/);expect(t).toMatch(/See the suggestion in Google Maps/);expect(t).toMatch(/Check the pin in Google Maps/);expect(t).not.toMatch(/no streets/);});
});
describe('B7 · duplicates are possible duplicates, with the rule and each action’s effect',()=>{
 it('the duplicates panel copy names the rule and when to keep both',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./review.tsx',import.meta.url),'utf8');expect(src).toMatch(/Possible duplicates/);expect(src).toMatch(/two households share an address/);expect(src).toMatch(/cancels #/);expect(src).toMatch(/stop listing this address/);});
});
describe('B8 · Accept all asks first, and individual actions are words',()=>{
 it('opens a confirmation with the counts instead of applying at once',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./review.tsx',import.meta.url),'utf8');expect(src).toMatch(/Add these flags\?/);expect(src).toMatch(/Add flag/);expect(src).toMatch(/Dismiss/);});
});
describe('B9 · Import says what is ready to plan',()=>{
 it('a status line on Import names what is ready and what is left',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/<ImportStatus/);const w=readFileSync(new URL('./welcome.tsx',import.meta.url),'utf8');expect(w).toMatch(/You can plan routes now/);expect(w).toMatch(/Step 1 is done/);});
});
describe('C1–C3 · planning inputs say what they do',()=>{
 const s=demo();const t=text(html(<Planner ctx={ctxOf(s)}/>));
 it('Fleet and its options are gone, in plain words',()=>{expect(t).not.toMatch(/Fleet|Fixed count|Fewest that fit/);expect(t).toMatch(/One per team/);expect(t).toMatch(/As few as fit/);});
 it('inputs are labelled; the longest route is in the plan message and each route, not a second tile (UX review)',()=>{expect(t).toMatch(/Target · limit/);expect(t).not.toMatch(/Longest route/);expect(t).not.toMatch(/SPREAD|SHORTEST|LATEST BACK/);expect(t).toMatch(/Change timing/);});
 it('the plan message and the season warning use the shortest route, not “spread”',()=>{expect(planMessage({routes:44,longest:151,shortest:140,spread:11,unserved:0,outOfArea:0,moved:322,first:true,waiting:4})).toBe('44 routes planned. Longest 2h 31m, shortest 2h 20m. 322 families routed. 4 home deliveries aren’t routed yet: they’re waiting on an address in Import.');const d=demo();const r=d.routes.filter(r=>r.ids.length);d.settings.base=25;d.routes=[r[0],{...r[1],ids:r[1].ids.slice(0,1)}];expect(seasonWarnings(d).join(' ')).not.toMatch(/spread/);});
 it('no note anywhere still says “Set Fleet”',async()=>{const {readFileSync}=await import('node:fs');for(const f of ['./planner.tsx','./solver.ts','./model.ts'])expect(readFileSync(new URL(f,import.meta.url),'utf8')).not.toMatch(/Set Fleet|Fewest that fit/);});
 it('says when the Teams list and the team count disagree',()=>{const d=demo();d.settings.fleet=3;const m=text(html(<Planner ctx={ctxOf(d)}/>));expect(m).toMatch(/Teams list has 8 teams/);expect(m).toMatch(/Plan for 8/);});
});
describe('C2, row 11 · with no routes, Routes shows the order of work',()=>{
 it('numbers the steps and links Teams and timing',()=>{const s=demo();s.routes=[];s.teams=[];const t=text(html(<Planner ctx={ctxOf(s)}/>));expect(t).toMatch(/1 Addresses/);expect(t).toMatch(/2 Teams going out/);expect(t).toMatch(/3 When teams leave and get back/);expect(t).toMatch(/Draft \d+ routes/);expect(t).toMatch(/Open Teams/);expect(t).toMatch(/can wait/);});
 it('the empty Teams list says the count is enough for a draft',()=>{const s=demo();s.teams=[];const t=text(html(<Teams ctx={ctxOf(s)}/>));expect(t).toMatch(/team count is enough/);expect(t).toMatch(/assign/);});
});
describe('C4, C5, U4 · timing comes before the routes, everyday numbers first, and edits are guarded',()=>{
 it('the window, target and limit live with the route timing, not in a second place',()=>{const keys=routeTimingGroups.flatMap(g=>g.fields.map(f=>f.key));for(const k of ['start','end','target','max','base','parking'])expect(keys).toContain(k);expect(settingsGroups.flatMap(g=>g.fields.map(f=>f.key))).not.toContain('target');});
 it('everyday numbers come first; the rest sit behind Advanced with a line of help each',()=>{const adv=routeTimingGroups.find(g=>g.advanced)!;expect(adv.fields.map(f=>f.key)).toEqual(expect.arrayContaining(['extra','apartment','gate','toys','discount','speed','circuity']));expect(adv.fields.every(f=>f.help&&f.help.length>10)).toBe(true);expect(routeTimingGroups.filter(g=>!g.advanced).flatMap(g=>g.fields.map(f=>f.key))).not.toContain('circuity');});
 // The target and limit, with Change timing, sit above the routes; the folded panel with the one-line summary sits below
 // them, so a 1000×572 window still shows the routes in its top half (e2e/specs/window.e2e.ts).
 it('the planner shows the limits above the routes, a one-line timing summary, and the form is guarded',async()=>{expect(timingSummary(demo().settings)).toBe('Teams leave at 4:30 PM and must be back by 8:15 PM. Each stop counts 12 min at the door plus 4 min parking.');const s=demo();const m=html(<Planner ctx={ctxOf(s)}/>);expect(m.indexOf('Target · limit')).toBeLessThan(m.indexOf('route-list'));expect(m.indexOf('Change timing')).toBeLessThan(m.indexOf('route-list'));expect(m).toContain('Teams leave at 4:30 PM');const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./planner.tsx',import.meta.url),'utf8');expect(src).toMatch(/<SettingsForm[^>]*guard/);});
 it('no copy still sends people to Settings for the window or limit',async()=>{const {readFileSync}=await import('node:fs');for(const f of ['./planner.tsx','./solver.ts','./model.ts'])expect(readFileSync(new URL(f,import.meta.url),'utf8')).not.toMatch(/hard maximum in Settings/);});
});
describe('C6 · the map fits the selected route and can zoom and pan',()=>{
 it('fits a box around the route’s points with room around them, keeping the map’s shape',()=>{const b=fitBox([[100,100],[140,120]],20);expect(b.w/b.h).toBeCloseTo(1.6);expect(b.x).toBeLessThanOrEqual(80);expect(b.x+b.w).toBeGreaterThanOrEqual(160);expect(b.y).toBeLessThanOrEqual(80);expect(b.y+b.h).toBeGreaterThanOrEqual(140);});
 it('never zooms in past a readable minimum, or out past the whole map',()=>{expect(fitBox([[10,10]],0).w).toBeGreaterThanOrEqual(120);const z=zoomBox({x:0,y:0,w:800,h:500},.5,[400,250]);expect(z).toEqual({x:200,y:125,w:400,h:250});expect(zoomBox({x:0,y:0,w:800,h:500},4,[400,250])).toEqual({x:0,y:0,w:800,h:500});});
 it('Zoom in holds the route stop nearest the middle in place, so the route never zooms out of view (0.4.6 UX review)',()=>{const stops=[[100,100],[300,320],[500,90]];const v:Box={x:200,y:150,w:400,h:250};expect(zoomAnchor(v,stops)).toEqual([300,320]);expect(zoomAnchor(v,[])).toEqual([400,275]);let b=v;for(let i=0;i<10;i++){b=zoomBox(b,.5,zoomAnchor(b,stops),2);expect(300>=b.x&&300<=b.x+b.w&&320>=b.y&&320<=b.y+b.h).toBe(true);}});
 it('zooms in to house level, about 80 m across, on a city-wide season (Hope, Dec 11)',()=>{const s=demo();const pts=s.families.filter(f=>f.lat!==null).map(f=>({lat:f.lat!,lon:f.lon!}));const p=mapProjection(s,pts);const lat=s.settings.lat,lon=s.settings.lon;const dLon=80/(111320*Math.cos(lat*Math.PI/180));const w=p.xy(lat,lon+dLon)[0]-p.xy(lat,lon)[0];expect(leastWidth(p,lat)).toBeCloseTo(w,1);let b:Box={x:0,y:0,w:800,h:500};for(let i=0;i<40;i++)b=zoomBox(b,.5,undefined,leastWidth(p,lat));expect(b.w).toBeCloseTo(w,1);expect(b.w).toBeLessThan(800/40);});
 it('has zoom buttons and numbered stops that point at the stop list',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./ui.tsx',import.meta.url),'utf8');expect(src).toMatch(/aria-label="Zoom in"/);expect(src).toMatch(/aria-label="Zoom out"/);expect(src).toMatch(/Fit route/);expect(src).toMatch(/onStop/);});
});
describe('C7–C9 · the selected route’s controls come first and its checks are named',()=>{
 const s=demo();const r=s.routes.find(r=>r.ids.length)!;r.team='';family(s,r.ids[0])!.geo='pending';const m=html(<Planner ctx={{...ctxOf(s),selectedRoute:r.number} as Ctx}/>);const t=text(m);
 it('names each blocking check with its fix, not a count',()=>{expect(t).not.toMatch(/\d+ blocking checks?/);expect(t).toMatch(/review the address/);expect(t).toMatch(/Open in Address review/);});
 it('with no free team, Mail merge is the next step, not Assign teams (0.4.6 UX review)',()=>{const d=demo();const freed=d.routes[0].team;d.routes[0].team='';d.teams=d.teams.filter(t=>t.id!==freed);expect(d.teams.every(t=>d.routes.some(r=>r.team===t.id))).toBe(true);expect(nextAfterPlan(d,true)).not.toBe('teams');d.teams.push({id:'spare',name:'Spare',lead:'',phone:'',spanish:false,notes:'',backBy:''});expect(nextAfterPlan(d,true)).toBe('teams');});
 it('a route without a team is a note, and Mail merge is still one click away (Hope, Dec 11)',async()=>{expect(t).toMatch(/No team yet/);expect(t).not.toMatch(/Assign a team\./);const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./planner.tsx',import.meta.url),'utf8');expect(src).toMatch(/Assign teams to \$\{noTeam\.length\} routes/);expect(src).toMatch(/primary=\{s\.routes\.length>0&&next==='fit'\}/);expect(src).not.toMatch(/next==='teams'\?/);expect(src).toMatch(/Go to Mail merge/);});
 it('the route header comes before the map',()=>{const detail=m.slice(m.indexOf('planner-detail'));expect(detail.indexOf('route-team')).toBeLessThan(detail.indexOf('route-map'));});
 it('explains pin and move on the controls themselves, not in a legend',()=>{expect(m).toMatch(/title="Pin: keep on this route when you re-plan"/);expect(m).toMatch(/aria-label="Move [^"]+ to route"/);});
});
describe('C10 · Routes counts every home delivery without a route',()=>{
 it('the step bar includes families waiting on an address, and says so',()=>{expect(stepWork(counts({unrouted:4,waiting:4,routes:2})).Routes).toBe('2 routes');expect(stepWork(counts({importWork:5,addresses:5})).Import).toBe('5 addresses to confirm');expect(stepWork(counts({importWork:7,addresses:5})).Import).toBe('7 families to check');expect(stepWork(counts({unrouted:6,waiting:4})).Routes).toBe('6 without a route');expect(stepsDone(counts({unrouted:4,waiting:4})).Routes).toBe(false);expect(stepsDone(counts()).Routes).toBe(true);});
 it('the top of Routes shows the deliveries left and links to them',()=>{const s=demo();const f=s.families.find(f=>s.routes.some(r=>r.ids.includes(f.id)))!;for(const r of s.routes)r.ids=r.ids.filter(id=>id!==f.id);f.geo='review';const u=unrouted(s);expect(u.needsAddress.length).toBeGreaterThan(0);const t=text(html(<Planner ctx={ctxOf(s)}/>));const h=html(<Planner ctx={ctxOf(s)}/>);expect(h).toContain(`data-unrouted="${u.all.length}"`);expect(t).toMatch(/\d+ addresses? to confirm before/);expect(t).not.toMatch(/home deliver(y|ies) without a route/);expect(t).toMatch(/Confirm address/);expect(t).not.toMatch(/Address review Choose/);});
});
describe('H2 · a team that must be back early',()=>{
 it('is a blocking check when its route gets back too late',()=>{const s=demo();const r=s.routes.find(r=>r.ids.length)!;const team=s.teams[0];r.team=team.id;team.backBy='16:45';expect(checks(r,s).errors.join(' ')).toMatch(new RegExp(`${team.name} must be back by 4:45 PM`));team.backBy='';expect(checks(r,s).errors.join(' ')).not.toMatch(/must be back by/);});
 it('comes in from the team sheet’s “Back by” column',()=>{const t=teamRows([{Team:'Team 1',Lead:'Jamie',Phone:'(626) 555-0100','Back by':'6:30 PM'}]);expect(t[0].backBy).toBe('18:30');});
});
describe('H3 · route cards carry the facts used to assign teams',()=>{
 it('area, Spanish-speaking families, Rudolph families and bags',()=>{const s=demo();const r=s.routes.find(r=>r.ids.length)!;const fs=r.ids.map(id=>s.families.find(f=>f.id===id)!);fs[0].flags=['spanish_speaker'];fs[0].rudolph='yes';const facts=routeFacts(r,s);expect(facts.area).toMatch(/Pasadena|Altadena/);expect(facts.spanish).toBeGreaterThanOrEqual(1);expect(facts.rudolph).toBeGreaterThanOrEqual(1);expect(facts.bags).toBeGreaterThan(0);const t=text(html(<Planner ctx={ctxOf(s)}/>));expect(t).toMatch(/\d+ Spanish/);expect(t).toMatch(/\d+ Rudolph/);});
});
describe('H1 · an assignment sheet for the volunteer lead (Settings ▸ Advanced)',()=>{
 it('one row per route with the assignment facts and no family details',()=>{const s=demo();const rows=assignmentRows(s);expect(rows.length).toBe(s.routes.filter(r=>r.ids.length).length);expect(Object.keys(rows[0])).toEqual(['Route','Area','Stops','Families','Children','Bags','Spanish-speaking families','Rudolph families','Leaves','Back','Team','Team lead']);const all=JSON.stringify(rows);for(const f of s.families)expect(all).not.toContain(f.street);});
 it('is off by default',()=>{expect(emptySeason().settings.assignmentSheet).toBe(false);});
});
describe('Protocol · the build can be read off the screen',()=>{
 it('the season menu shows the version',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./main.tsx',import.meta.url),'utf8');expect(src).toMatch(/Version \{identity\.version\}/);});
});
