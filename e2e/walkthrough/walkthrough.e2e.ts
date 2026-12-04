import {browser,$} from '@wdio/globals';
import {appendFileSync} from 'node:fs';
import path from 'node:path';
import {RUN_DIR,click,nav,toast,dialogText,shot,turnOn,installMocks} from '../support/app';
import {createSeason,importFixture,resolveAddresses,addTeams,planRoutes,lookAtFlagged,lockSeason,openSeason} from '../support/season';

// Full feature tour for the screen recording (walkthroughs/FEATURE-CHECKLIST.md).
// NOT part of `npm run e2e`: run it through scripts/record-walkthrough.mjs, which
// captures the screen with ffmpeg while this spec drives the Dev E2E build at a
// human pace. Every cue() lands in cues.json with its offset from tour start, so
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
 it('1–3 · welcome, new season, passphrases',async()=>{cue(1,'Welcome window + menu/shortcut tour');await shot('welcome');await pace(2500);cue(3,'Start a new season (passphrase eye, mismatch, remember)');await createSeason();await shot('new-season');await pace();});
 it('4–6 · import, families, family editor',async()=>{cue(4,'ImportStart (Airtable view, Download CSV)');await importFixture();cue(5,'Review your import modal');await pace();cue(6,'Families table, filters, bulk bar, family editor tabs');await nav('Families');await geo();await shot('families');await pace(5000);await shot('walkthrough-families');});
 it('7 · address review, all four tabs',async()=>{cue(7,'Address review: Addresses/Duplicates/Out of area/Proposed flags');await nav('Address review');await shot('address-review');await resolveAddresses();await shot('addresses-resolved');await pace();});
 it('8–11 · teams, timing, planning, route detail',async()=>{cue(9,'Teams + Santa team modal');await nav('Teams');await shot('teams');await addTeams();cue(10,'Route timing + Plan routes');const routes=await planRoutes(2);if(!Object.keys(routes).length)throw Error('no routes planned');cue(11,'Route detail: map zoom, pin/move, lock, special route, freeze');await shot('route-planner');await pace(5000);await shot('walkthrough-routes');});
 it('12–13 · letter cleanup and packets',async()=>{cue(12,'Letter cleanup: flagged letters, cleaned text, Flag/Don’t print');await nav('Letter cleanup');await shot('letter-cleanup');await lookAtFlagged();cue(13,'Cleanup packet export/import modals (Advanced on)');await turnOn('Send letters to helpers');await nav('Letter cleanup');await click('Cleanup packet');await dialogText('Export a cleanup packet');await shot('cleanup-packet');await pace(4000);await $('[role="dialog"] button[aria-label="Close dialog"]').click();});
 it('14–15 · print center and the late-change reason',async()=>{cue(14,'Print center: check, QR codes, labels, Export PDF');await nav('Print center');await shot('print-center');await pace(5000);await click('Export PDF');await toast(/PDF/,60000).catch(()=>{});cue(15,'Replacement pages after a printed-route change (reason modal in journey.e2e.ts)');await shot('printed');await shot('walkthrough-print');});
 it('16 · change log, settings, purge (cancelled)',async()=>{cue(16,'Change log search/export; Settings groups + Advanced switches; Purge opened and cancelled');await nav('Change log');await shot('change-log');await pace(4000);await nav('Settings');await shot('settings');await pace(5000);});
 it('17 · lock, reopen, shutdown',async()=>{cue(17,'Lock now → welcome; reopen from recents; quit');await lockSeason();await shot('locked-welcome');await pace();await openSeason();await pace();await lockSeason();});
});
