import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {practiceSeason,nav,pageText,button,click,welcomeAction,choose,field,setInput,dialog,clickIn,planButton,unroutedCount} from '../support/app';
// The app's agreed scope (docs/feature-grounding-audit.md): features cut on 2026-10-30 must not come back,
// and the grounded ones they were weighed against must stay. Runs on the built-in demo season, so no setup.
const absent=async(text:string)=>assert.equal(await (await button(text)).isExisting(),false,`"${text}" should be gone`);
const present=async(text:string)=>assert.ok(await (await button(text)).isExisting(),`"${text}" should still be there`);
const hasField=async(label:string)=>$(`//label[contains(@class,"field")]/span[normalize-space()="${label}"]`).isExisting();
// Esc closes a sheet; on the Mac a sheet with Cancel has no close box (brand/kit.css).
const closeDialog=async()=>{await browser.keys('Escape');await $('[role="dialog"]').waitForExist({reverse:true});};
describe('Scope: only features grounded in the 2025 problems',()=>{
 before(async()=>{await $('h1').waitForDisplayed({timeout:60000});});
 it('starts on the welcome window with no practice families or workflow buttons',async()=>{
  assert.equal(await $('h1').getText(),'Operation Santa');
  for(const a of ['New season…','Open season…','Open the guide'])assert.ok(await welcomeAction(a).isExisting(),`welcome window has "${a}"`);
  assert.ok(await $('//h2[normalize-space()="Recent seasons"]').isExisting(),'welcome window lists recent seasons');
  assert.equal(await $('nav.step-bar').isExisting(),false);
  // The welcome window is small and fixed (main.rs window_mode); a season grows it into the workspace.
  const welcome=await browser.execute(()=>({w:window.innerWidth,h:window.innerHeight}));
  assert.ok(welcome.w<=800&&welcome.h<=560,`welcome window is ${welcome.w}×${welcome.h}`);
 });
 it('shows precisely three numbered workflow steps in a season',async()=>{
  await practiceSeason();
  await browser.waitUntil(async()=>(await browser.execute(()=>window.innerWidth))>=1000,{timeoutMsg:'the window did not grow into the workspace'});
  assert.deepEqual(await $$('.step-bar strong').map(el=>el.getText()),['Import','Routes','Mail merge']);
  // A step that had work and has none left shows a check mark instead of its icon; its number is in its name (here Routes: the demo's families waiting on an address are Import's work, RELEASE-UX-PLAN item 4).
  const numbers=await $$('.step-bar .step-number').map(async el=>(await el.getText())||await el.getAttribute('aria-label'));
  assert.equal(numbers.length,3);numbers.forEach((n,i)=>assert.ok(n===`Step ${i+1}`||n===`Step ${i+1}, done`,`step ${i+1} shows "${n}"`));
 });
 // RELEASE-UX-PLAN items 12 and 16: Overview repeated the step bar, Routes and Print, so it's gone; the header names only the season.
 it('has no Overview, and the header names only the season',async()=>{assert.ok(!/days to Christmas Eve/.test(await pageText()));await $('button.avatar').click();await $('[role="dialog"]').waitForExist();await absent('Overview');await closeDialog();assert.equal(await $('.eyebrow').getText(),'Operation Santa 2026');assert.equal(await $('.stats-grid').isExisting(),false);});
 it('Route planner: no team-count sweep, scenarios or split; rebalance stays',async()=>{await nav('Route planner');const t=await pageText();assert.ok(!t.includes('How many teams do we need?'),'team-count sweep section is gone');for(const b of ['Run sweep','Save scenario','Split'])await absent(b);assert.ok(await (await planButton()).isExisting(),'the plan button is there');});
 it('Mail merge: QR phone links stay, the MyRouteOnline fallback waits behind Extra printouts, the Circuit export is gone',async()=>{await nav('Mail merge');await absent('Circuit / RoadWarrior CSV');await absent('MyRouteOnline CSV');assert.ok((await $$('//button[normalize-space()="QR codes for phones"]')).length>0,'QR codes for phones stay');});
 it('Settings: no next-season or post-season report',async()=>{await nav('Settings');for(const b of ['Start next season from this one','Post-season report (.md)'])await absent(b);await absent('Purge sensitive records');});
 it('Families keeps manual "Add family"',async()=>{await nav('Families');await present('Add family');});
 // Phase 3: the import is trusted; the queue holds only flagged letters, with "Looks good · next" and "Don't print".
 it('Letter review asks only about flagged letters',async()=>{await nav('Letter review');for(const b of ['Approve','Hold from print'])await absent(b);for(const b of ['Looks good · next','Don’t print'])await present(b);assert.ok(await $('//button[@role="tab" and contains(.,"to look at")]').isExisting(),'the first tab counts the letters to look at');});
 // Phase 4: duplicates and dead weight are gone; each control has one home.
 it('Settings has one home for each control, and no duplicate season, packet or backup buttons',async()=>{await nav('Settings');for(const b of ['New encrypted season','Open season file','Create encrypted backup','Open a cleanup packet'])await absent(b);for(const f of ['Number of teams','Team count','Labels','Label start slot','Minutes at the door','Parking per stop (min)','Teams leave at','Departure time','Overtime after (minutes)','Hard maximum (minutes)'])assert.equal(await hasField(f),false,`Settings should not repeat "${f}"`);for(const f of ['North Pole latitude','Stops per Google Maps link (max 9)','Flag letters longer than (characters)'])assert.ok(await $(`//fieldset[legend[normalize-space()="Advanced"]]//label[contains(@class,"field")]/span[normalize-space()="${f}"]`).isExisting(),`"${f}" sits under Advanced`);});
 it('Route planner keeps the window, limits and stop times in Route timing, and shows Rebalance or Insert, not both',async()=>{await nav('Route planner');for(const f of ['Teams leave at','Delivery window ends','Target route (minutes)','Overtime after (minutes)','Minutes at the door','Parking per stop (min)','Per extra child','Apartment','Gate code','Extra toys','Same-building discount','Estimated speed (mph)','Road distance multiplier'])assert.ok(await hasField(f),`Route timing shows "${f}"`);await absent('Save route timing');assert.ok(await $('[aria-controls="fleet-timing"]').isExisting());assert.ok(await (await planButton()).isExisting(),'the plan button is there');await absent('Insert new families');});
 it('the four extra buttons are gone',async()=>{await nav('Families');await absent('Fallback CSV');await (await $('tbody tr')).click();await $('[role="dialog"]').waitForExist();for(const f of ['Latitude','Longitude'])assert.equal(await hasField(f),false,`family editor has no "${f}"`);assert.ok(!(await pageText()).includes('I verified this address'),'no "I verified" box');assert.equal(await $('//*[@role="dialog"]//select[option[normalize-space()="Not on a route"]]').isExisting(),false,'no Route menu in the family editor');await closeDialog();await nav('Address review');await absent('Copy coordinates');await nav('Letter review');await absent('Download uploads');await nav('Teams');await absent('Export CSV');await click('Add team');await $('[role="dialog"]').waitForExist();assert.equal(await hasField('Seats in the car'),false,'no team seats');await closeDialog();});
 it('Mail merge has no "Start at slot", and the avatar menu no "Save this demo"',async()=>{await nav('Mail merge');assert.equal(await hasField('Start at slot'),false);await $('button.avatar').click();await $('[role="dialog"]').waitForExist();await absent('Save this demo as a season');await absent('Open a cleanup packet');await closeDialog();});
 // Settings ▸ Advanced (simplification phase 2): unproven features stay in the code but aren't rendered until their switch is on.
 it('Airtable Sync and cleanup packets are hidden until switched on',async()=>{await nav('Families');await absent('Sync Airtable');await nav('Letter review');for(const b of ['Cleanup packet','Import returned packet'])await absent(b);await nav('Settings');assert.equal(await $('//h2[normalize-space()="Airtable connection"]').isExisting(),false,'the Airtable token panel is hidden');assert.equal(await $('//label[normalize-space()="Base ID (app…)"]').isExisting(),false,'Airtable base and table are hidden');for(const label of ['Airtable Sync','Send letters to helpers','Proposed flags from Jaycee Notes'])assert.equal(await $(`//label[contains(@class,"checkbox") and normalize-space()="${label}"]/input`).isSelected(),false,`${label} starts off`);});
 // RELEASE-UX-PLAN item 7: step 1 opens the work, and the Families table speaks in words.
 it('step 1 opens Address review while Import has work; flags are words, not a footnote key',async()=>{await $('//nav[@aria-label="Season workflow"]//button[.//strong[normalize-space(.)="Import"]]').click();await $('//nav[contains(@class,"workspace-sections")]/button[normalize-space(.)="Address review" and @aria-current="page"]').waitForExist({timeoutMsg:'step 1 did not open Address review'});await nav('Families');const flags=await $$('td.flags span').map(el=>el.getText());assert.ok(flags.includes('Spanish'),`flags read as words: ${flags.slice(0,5)}`);for(const f of flags)assert.ok(!/^(SS|ET|AAF|DNSWV)$/.test(f),`flag "${f}" is an abbreviation`);const t=await pageText();assert.ok(!t.includes('DNSWV')&&!t.includes('Flags: SS'),'no footnote key');assert.ok(!t.includes('On the map'),'the map column flags only problems; a family on the map has a blank cell');});
 it('keeps a confirmed family assigned while other addresses await review',async()=>{
  await nav('Route planner');
  assert.match(await $('.coverage').getText(),/\d+ addresses? to confirm/);
  assert.equal(await $('button.confirm-first').isExisting(),false);
  const stop=await $('select[aria-label^="Move "][aria-label$=" to route"]');
  assert.equal(await stop.$('option[value="0"]').isExisting(),false);
  assert.ok((await stop.$$('option')).length>1,'the building can move directly to another route');
 });
 // RELEASE-UX-PLAN item 14: one export, next to the log.
 it('the change log exports from its own page, not the season menu',async()=>{await $('button.avatar').click();await $('[role="dialog"]').waitForExist();await absent('Export change log');await closeDialog();await $('button.avatar').click();await $('[role="dialog"]').waitForExist();await click('Change log');await present('Export change log (.csv)');});
 // RELEASE-UX-PLAN items 13 and 8: no empty uploads panel, and a flagged letter says why.
 it('Letters hides the uploads panel and tab with no uploads, and says why a letter needs a look',async()=>{await nav('Letter review');const t=await pageText();assert.ok(!t.includes('DOWNLOADING · FAILED · BY HAND')&&!/UPLOADS \d/.test(t),'no uploads panel');await absent('Retry failed');assert.equal(await $('//button[@role="tab" and normalize-space()="Uploads to check"]').isExisting(),false,'no empty uploads tab');assert.ok(t.includes('Contains a phone number, email, or link'),'the reason shows under the badge');});
 // RELEASE-UX-PLAN item 6: Address review checks one pin at a time.
 it('Address review shows only the pin being checked, with a Google Maps link',async()=>{await nav('Address review');await present('Open in Google Maps');const routes=await $$('.route-map > svg polyline').length;assert.equal(routes,0,'no route lines on the review map');});
 // RELEASE-UX-PLAN item 11: Settings says what it saves and doesn't lose edits.
 it('Settings uses the app’s words and asks before leaving unsaved changes',async()=>{await nav('Settings');const t=await pageText();for(const w of ['SQLCipher','Depot','Letter cleanup'])assert.ok(!t.includes(w),`Settings still says "${w}"`);const name=await field('Your display name');await setInput(name,'Robin Test');await $('.unsaved-bar').waitForExist({timeoutMsg:'no Unsaved changes bar'});await $('//nav[@aria-label="Season workflow"]//button[.//strong[normalize-space(.)="Routes"]]').click();await dialog('Leave without saving?').waitForExist({timeoutMsg:'leaving with unsaved changes did not ask'});await clickIn('Leave without saving?','Keep editing');assert.equal(await $('h1').getText(),'Settings');await click('Discard');await $('.unsaved-bar').waitForExist({reverse:true});});
 // RELEASE-UX-PLAN item 15: teams are one table, no icon cards.
 it('Teams is one table with no truck icons',async()=>{await nav('Teams');assert.equal(await $('.team-grid').isExisting(),false);assert.deepEqual(await $$('.team-table th').map(el=>el.getText()),['Team','Lead','Phone','Spanish speaker','Route','']);await present('Import teams (.csv)');await present('Add team');});
 // UX-HEURISTIC-REVIEW U3: the wording Hope approved on 2026-11-21. The old words must not come back.
 it('U3 wording: plain planner, review and print labels',async()=>{
  const stepPrint=await $('//nav[@aria-label="Season workflow"]//button[.//strong[normalize-space(.)="Mail merge"]]').getText();assert.match(stepPrint,/After steps 1–2|\d+ letters? to look at/,'Mail merge counts its own letters or waits on steps 1–2 instead of re-counting their work');
  await nav('Route planner');await absent('Rebalance unlocked');await present('Re-plan unlocked routes');let t=await pageText();
  assert.ok(!t.includes('Estimated travel'),'no amber "Estimated travel" chip');assert.ok(/Estimated road times|Straight-line time estimates/.test(t),'the estimate is plain text');
  const stepRoutes=await $('//nav[@aria-label="Season workflow"]//button[.//strong[normalize-space(.)="Routes"]]').getText();const without=/Routes\s*(\d+) without a route/.exec(stepRoutes);const u=await unroutedCount();if(without)assert.equal(u,Number(without[1]),'the planner and the step bar give the same count');else assert.ok(u===0||/addresses? to confirm/.test(t),'only families waiting on Import are left off the step bar');
  await nav('Address review');t=await pageText();assert.ok(!/ · review · /.test(t)&&!/demo \d+%/.test(t),'no geocoder state or source on review rows');assert.ok(t.includes('Map wasn’t sure')||t.includes("Map wasn't sure"),'review rows say why');
  await nav('Mail merge');await absent('Phone links');assert.ok((await $$('//button[normalize-space()="QR codes for phones"]')).length>0,'QR codes for phones');});
});
