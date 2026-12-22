import assert from 'node:assert/strict';
import {readPdf} from '../support/pdf';
import {checkRouteZoom} from '../support/map-zoom';
import {browser,$} from '@wdio/globals';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {RUN_DIR,click,nav,toast,dialogText,button,fill,mergeRoute,importCsv,noError,shot,newestPdf,turnOn,installMocks} from '../support/app';
import Papa from 'papaparse';
import {csv} from '../support/fixture';

// Exercise multilingual names, form values, and punctuation through native
// import and printing. All other columns come from the standard synthetic tour.
function walkthroughCsv(){
 const rows=Papa.parse<Record<string,string>>(csv().replace(/^\uFEFF/,''),{header:true,skipEmptyLines:true}).data;
 const example=rows.find(row=>row['Entry ID']==='26001')!;
 Object.assign(example,{'Family Name':'Alder López 林','Child #1: Name':'小雪',
   'Child #1: Age':'Infant (婴儿)','Child #1: Gender':'女',
   'Child #1: Letter to Santa':'谢谢，圣诞老人（雪）。 Gracias, José.'});
 return Papa.unparse(rows);
}
let exampleRoute='';
import {createSeason,resolveAddresses,addTeams,planRoutes,lookAtFlagged,lockSeason,openSeason} from '../support/season';

// Full feature tour for the screen recording (walkthroughs/FEATURE-CHECKLIST.md).
// NOT part of `npm run e2e`: run it through scripts/record-walkthrough.mjs, which
// turns this spec's screenshots (or, with --capture screen, an ffmpeg screen
// capture) into a video while the spec drives the Dev E2E build at a human pace. Every cue() lands in cues.json with its offset from tour start, so
// walkthroughs/CUE-SHEET.md can be regenerated with real times after a run.
// Synthetic data only: installMocks (in the helpers) keeps Census, Nominatim,
// Airtable, the keychain and every native dialog inside RUN_DIR.
const t0=Date.now();
const cueFile=path.join(RUN_DIR,'cues.json');
export const cue=(n:number,feature:string)=>{appendFileSync(cueFile,JSON.stringify({n,feature,at:(Date.now()-t0)/1000})+'\n');};
const pace=async(ms=3500)=>browser.pause(ms);
// The workspace window's screen geometry, for the recorder's crop pass.
async function geo(){const g=await browser.execute(async()=>{const w=(window as unknown as {__TAURI__:{window:{getCurrentWindow:()=>{outerPosition:()=>Promise<{x:number;y:number}>;outerSize:()=>Promise<{width:number;height:number}>;scaleFactor:()=>Promise<number>}}}}).__TAURI__.window.getCurrentWindow();const p=await w.outerPosition();const s=await w.outerSize();return {x:p.x,y:p.y,w:s.width,h:s.height,f:await w.scaleFactor()};}).catch(()=>null);if(g)appendFileSync(path.join(RUN_DIR,'window.json'),JSON.stringify(g));}
// Background mode (default): the E2E build stays unfocused/always-on-bottom
// (main.rs stay_behind) and the recorder assembles WebDriver screenshots into
// the video, so the person at this Mac can keep working on Desktop 1.
// OPSANTA_WALKTHROUGH_FRONT=1 opts back into the old fronted full-screen mode.
async function front(){if(process.env.OPSANTA_WALKTHROUGH_FRONT!=='1')return;await browser.execute(async()=>{const w=(window as unknown as {__TAURI__?:{window:{getCurrentWindow:()=>{setAlwaysOnTop:(b:boolean)=>Promise<void>;setFocus:()=>Promise<void>;show:()=>Promise<void>}}}}).__TAURI__?.window.getCurrentWindow();if(w){await w.show();await w.setAlwaysOnTop(true);await w.setFocus();}}).catch(()=>{});}

describe('Walkthrough: every user-facing feature',()=>{
 before(async()=>{await $('h1').waitForDisplayed({timeout:60000});await installMocks();await front();});
 it('1–3 · welcome, new season, passphrases',async()=>{cue(1,'Welcome window + menu/shortcut tour');await shot('welcome');await pace(2500);cue(3,'Start a new season (passphrase eye, mismatch, remember)');await createSeason();await shot('new-season');if(await button('Got it').isDisplayed())await click('Got it');await pace();});
 it('4–6 · import, families, family editor',async()=>{cue(4,'ImportStart (Airtable view, Download CSV)');await importCsv(process.env.OPSANTA_WALKTHROUGH_VARIANT==='old'?csv():walkthroughCsv());await dialogText('Review your import');cue(5,'Review your import modal');await shot('review-import');await click('Accept import');await toast(/Children’s uploads.*1 converted/,60000);await noError();await pace();cue(6,'Families table, filters, bulk bar, family editor tabs');await nav('Families');await geo();await shot('families');await pace(5000);await shot('walkthrough-families');});
 it('7 · address review, all four tabs',async()=>{cue(7,'Address review: Addresses/Duplicates/Out of area/Proposed flags');await nav('Address review');await shot('address-review');await resolveAddresses();await shot('addresses-resolved');await pace();});
 it('8–11 · teams, timing, planning, route detail',async()=>{cue(9,'Teams + Santa team modal');await nav('Teams');await shot('teams');await addTeams();cue(10,'Route timing + Plan routes');const routes=await planRoutes(2);if(!Object.keys(routes).length)throw Error('no routes planned');exampleRoute=Object.keys(routes).find(label=>routes[label].includes('Alder López 林'))??'';cue(11,'Regional road routes, house-level zoom and Fit route');
 if(process.env.OPSANTA_WALKTHROUGH_VARIANT!=='old'){
   assert.match(await $('.map-key').getText(), /Estimated road times/);
   const roadVertices=await browser.execute(()=>Math.max(...Array.from(document.querySelectorAll<SVGPolylineElement>('.route-map polyline'),line=>line.points.numberOfItems)));
   assert.ok(roadVertices>20,'map shows street geometry between the synthetic stops');
 }
 await shot('route-planner');await pace(5000);await shot('walkthrough-routes');if(process.env.OPSANTA_WALKTHROUGH_VARIANT!=='old')await checkRouteZoom(async name=>{await pace(1500);await shot(name);});});
 it('12–13 · letter cleanup and packets',async()=>{cue(12,'Letter cleanup: flagged letters, cleaned text, Flag/Don’t print');await nav('Letter review');await shot('letter-cleanup');await lookAtFlagged();cue(13,'Cleanup packet export/import modals (Advanced on)');await turnOn('Send letters to helpers');await nav('Letter review');await click('Cleanup packet');await dialogText('Export a cleanup packet');await shot('cleanup-packet');await pace(4000);await browser.keys('Escape');});
 it('14 · mail merge',async()=>{cue(14,'Mail merge: each family’s page in stop order, QR codes, labels, Print full route packet');if(process.env.OPSANTA_WALKTHROUGH_VARIANT!=='old'){
   await nav('Settings');await fill('North Pole phone (printed on packets)','(626) 555-0100');await click('Save settings');await toast(/Settings saved/);
 }
 await nav('Mail merge');if(exampleRoute)await mergeRoute(exampleRoute);await shot('print-center');await pace(5000);await click(process.env.OPSANTA_WALKTHROUGH_VARIANT==='old'?'Print this route…':'Print full route packet…');await browser.waitUntil(()=>Boolean(newestPdf()),{timeout:60000});const pages=await readPdf(newestPdf());assert.ok(pages.length>1 && pages.some(p=>p.text.includes('Family Name:')), 'route packet contains family letter pages');if(process.env.OPSANTA_WALKTHROUGH_VARIANT!=='old'){
   assert.ok(exampleRoute,'route with the multilingual synthetic family was printed');
   assert.ok(pages.some(p=>p.text.includes('谢谢，圣诞老人（雪）。')&&p.text.includes('José')), 'CJK/fullwidth and Latin letter text survives');
   assert.ok(pages.some(p=>p.text.includes('Bag labels · Avery')&&p.text.includes('婴儿')), 'the bag label retains CJK age text');
 }
 await shot('printed');
 const frame=readdirSync(RUN_DIR).find(f=>f.endsWith('-printed.png'))!;
 execFileSync('pdftoppm',['-f','1','-l','1','-singlefile','-png','-scale-to','1150',newestPdf(),path.join(RUN_DIR,frame.replace('-printed.png','-route-cover'))]);
 await shot('walkthrough-print');});
 it('16 · change log and settings',async()=>{cue(16,'Change log; Settings groups + Advanced switches');await nav('Change log');await shot('change-log');await pace(4000);await nav('Settings');await shot('settings');await pace(5000);});
 it('17 · lock, reopen, shutdown',async()=>{cue(17,'Lock now → welcome; reopen from recents; quit');await lockSeason();await shot('locked-welcome');await pace();await openSeason();await pace();await lockSeason();});
});
