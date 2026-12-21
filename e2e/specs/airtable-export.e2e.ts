import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {writeFileSync,statSync} from 'node:fs';
import path from 'node:path';
import Papa from 'papaparse';
import {airtableExport} from '../support/airtable-export';
import {RUN_DIR,field,shot,click,fill,nav,noError,dialogText,pageText,importCsv,installMocks,setE2e,setInput,newestPdf,choose,lookTab,plan,reviewTab,openTab,tabCount,unroutedCount} from '../support/app';
import {createSeason} from '../support/season';
import {readPdf} from '../support/pdf';
import {inArea,defaults} from '../../apps/desktop/src/model';
import {WINDOW} from '../../apps/desktop/src/windowed';
// The usability test's success criterion: a coordinator takes the season's Airtable export, as downloaded,
// and gets from a fresh install to a printed route packet. A season-sized synthetic export (740 families,
// the 2025 form's columns and answers) stands in for the real one, which never leaves the club's machines.
const x=airtableExport(740);
const timings:Record<string,number>={};
let t0=0;const start=()=>{t0=Date.now();};const stop=(step:string)=>{timings[step]=Math.round((Date.now()-t0)/100)/10;};
const count=async(label:RegExp)=>Number((await $(`//button[contains(.,"(")][starts-with(normalize-space(.),"${label.source}")]`).getText()).match(/\((\d+)/)?.[1]??NaN);
// The service area comes from the ZIP codes listed in the Operation Santa FAQ.
const away=x.families.filter(f=>f.away),outOfArea=x.families.filter(f=>!f.away&&inArea(f,defaults)===false);
// A season-sized run: WDIO fixes each test's limit before it starts, so the limit is set here, for the whole suite.
describe('A coordinator’s season from an Airtable export',function(){this.timeout(25*60_000);
 before(async()=>{writeFileSync(path.join(RUN_DIR,'airtable-export-740.csv'),x.csv());await $('h1').waitForDisplayed({timeout:60000});await installMocks();
  // Uploads in yesterday's export have expired (HTTP 410); a fresh export's links download.
  await setE2e({census:x.census,expiredUrls:x.uploadUrls({fresh:false}),freshUrls:x.uploadUrls({fresh:true})});await createSeason();});
 it('previews the export: every family, the real pickups, and no guessed ones',async()=>{start();await importCsv(x.csv(),'Op Santa Sign-ups-Grid view.csv');const text=await dialogText('Review your import');stop('import preview');
  assert.ok(text.includes('740 new'),text.slice(0,300));{const n=x.uploadUrls({fresh:false}).length;assert.ok(text.includes(`${n} ${n===1?'child’s':'children’s'} uploads to download`),text.slice(0,400));}assert.ok(!/doesn’t recognize|no column for/.test(text),`unexpected import warning: ${text.slice(0,600)}`);await shot('export-preview');
  start();await click('Accept import');await nav('Families');
  // Accepting backs the season up first, so the families arrive a moment after the click.
  await $('//div[@class="table-foot" and starts-with(normalize-space(),"740 families")]').waitForExist({timeout:60000});await nav('Letter review');await browser.waitUntil(async()=>new RegExp(`^0 · ${x.uploadUrls({fresh:false}).length} · `).test(await $('//div[small[normalize-space()="DOWNLOADING · FAILED · BY HAND"]]/strong').getText()),{timeout:180000,timeoutMsg:'expired upload links did not all fail'});stop('accept + upload attempts');await noError();
  await nav('Families');const t=await pageText();assert.match(t,/740 families · 2\d{3} children/);await shot('families');});
 // The families table mounts a window of rows. It used to stop at the first 400; every family must still be reachable,
 // and Tab at the edge of the mounted rows must reach the next family rather than leave the list.
 // This WebDriver sends keys as synthetic keydown events: no native focus move and no shiftKey. So the test sends the
 // keydown itself at the window's edges, which is the path the app handles; Tab between mounted rows is the browser's.
 it('reaches every family in the table while mounting only a window of rows',async()=>{await nav('Families');const rows=async()=>(await $$('tbody tr')).length;
  const indexes=async()=>Promise.all(await $$('tbody tr').map(async r=>Number(await r.getAttribute('data-window-index'))));
  const rowOfFocus=()=>browser.execute(()=>document.activeElement?.closest('tr')?.getAttribute('data-window-index')??null);
  const tabFrom=(i:number,shift:boolean)=>browser.execute((i:number,shift:boolean)=>{const box=document.querySelector(`tbody tr[data-window-index="${i}"] input[type=checkbox]`) as HTMLElement;box.focus({preventScroll:true});box.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',code:'Tab',shiftKey:shift,bubbles:true,cancelable:true}));},i,shift);
  // Tab, then End before the page draws again: the scroll lands before the window's next update. Only a slow CI runner
  // used to hit that order, and the window stayed on the Tab's row with the bottom of the list blank.
  const tabThenEnd=(i:number)=>browser.execute(async(i:number)=>{const box=document.querySelector(`tbody tr[data-window-index="${i}"] input[type=checkbox]`) as HTMLElement;box.focus({preventScroll:true});box.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',code:'Tab',bubbles:true,cancelable:true}));
   // React moves focus in a microtask after the keydown; wait for it without giving the page a frame.
   for(let n=0;n<20&&document.activeElement?.closest('tr')?.getAttribute('data-window-index')!==String(i+1);n++)await Promise.resolve();
   const reached=document.activeElement?.closest('tr')?.getAttribute('data-window-index')??null;window.scrollTo(0,document.documentElement.scrollHeight);return reached;},i);
  assert.ok(await rows()>0&&await rows()<=WINDOW,`${await rows()} rows mounted at the top`);
  const last=Math.max(...await indexes());assert.equal(await tabThenEnd(last),String(last+1),`Tab from row ${last}, the last one mounted, did not reach row ${last+1}`);await $('tbody tr[aria-rowindex="741"]').waitForExist({timeout:5000,timeoutMsg:'the 740th family never appeared at the bottom of the list'});assert.ok(await rows()<=WINDOW,`${await rows()} rows mounted at the bottom`);
  const first=Math.min(...await indexes());assert.ok(first>0,'the bottom of the list does not mount the first family');await tabFrom(first,true);
  await browser.waitUntil(async()=>await rowOfFocus()===String(first-1),{timeout:5000,timeoutMsg:`Shift+Tab from row ${first}, the first one mounted, did not reach row ${first-1}`});
  await browser.execute(()=>window.scrollTo(0,0));await noError();});
 it('explains the expired upload links, and a fresh export downloads them',async()=>{await nav('Letter review');const t=await pageText();assert.ok(/0\/\d+ ready/.test(t),t.slice(0,300));await shot('uploads-expired');
  start();await importCsv(x.csv({fresh:true}),'Op Santa Sign-ups-Grid view (1).csv');const text=await dialogText('Review your import');assert.ok(text.includes('0 new'),text.slice(0,300));await click('Accept import');await nav('Letter review');await browser.waitUntil(async()=>/^0 · 0 · /.test(await $('//div[small[normalize-space()="DOWNLOADING · FAILED · BY HAND"]]/strong').getText()),{timeout:300000,timeoutMsg:'uploads did not finish downloading'});stop('re-import fresh export + downloads');await noError();});
 it('geocodes the whole season in one go and leaves only the real problems for review',async()=>{await nav('Address review');const misses=x.families.filter(f=>!f.geo).length;// Misses stay retryable, so "Look up N addresses" stays up for them: lookup is done when the Addresses tab holds exactly the misses.
  start();await browser.waitUntil(async()=>await count(/Addresses/)===misses,{timeout:180000}).catch(async()=>{await shot('geocode-timeout');throw Error(`geocoding did not finish: Addresses (${await count(/Addresses/)}), expected ${misses} still waiting. ${(await pageText()).slice(0,1200)}`);});stop('geocode 740');await noError();await shot('address-review');
  // Proposed flags are off by default (S01 recording, Dec 3): Airtable carries the flags, so there is no tab to work through.
  assert.equal(await reviewTab('Proposed flags').isExisting(),false,'no Proposed flags tab with its Advanced switch off');
  const area=await count(/Out of area/);assert.equal(area,outOfArea.length,'families outside the published ZIP codes are out of area');if(area){await openTab('Out of area');start();for(let i=0;i<area;i++){await click('Special delivery');}await browser.waitUntil(async()=>await tabCount('Out of area')===0);stop('out of area → special delivery');}
  await nav('Families');await choose($('select[aria-label="Filter families"]'),'pickup');assert.match(await pageText(),new RegExp(`${away.length} families`),'pickup contains the families identified from their form answers');await choose($('select[aria-label="Filter families"]'),'all');});
 it('lets a person pin the addresses the geocoder missed',async()=>{await nav('Address review');let left=await count(/Addresses/);timings['addresses a person pins']=left;start();while(left>0){const id=(await $('.panel-padding h3').getText()).match(/#(\d+)/)![1];const f=x.families.find(z=>z.id===id)!;const at=f.city.startsWith('Altadena')?[34.19,-118.13]:[34.15,-118.13];await fill('Latitude',String(at[0]+Number(id)%50/5000));await fill('Longitude',String(at[1]-Number(id)%37/5000));await click('Pin is right');await browser.waitUntil(async()=>(await count(/Addresses/))<left,{timeout:15000});left=await count(/Addresses/);}stop('pin missed addresses');await shot('addresses-done');});
 it('plans with 2025’s 45 teams, keeps saying when they don’t fit, and finds how many teams it takes',async()=>{const sheet=(n:number)=>Papa.unparse(Array.from({length:n},(_,i)=>({Team:`Team ${String(i+1).padStart(2,'0')}`,Lead:`Lead ${i+1}`,Phone:`(626) 555-${String(100+i).padStart(4,'0')}`,Spanish:i%4===0?'Yes':'No'})));writeFileSync(path.join(RUN_DIR,'teams-45.csv'),sheet(45));
  await nav('Teams');await importCsv(sheet(45),'teams-45.csv','.planner-actions input[type=file]');await $('//*[contains(text(),"Team 45")]').waitForExist();
  await nav('Route planner');await setInput($('input[aria-label="Standard routes"]'),'45');start();await plan();await browser.waitUntil(async()=>(await $$('.route-card')).length===45,{timeout:120000,timeoutMsg:'45 routes were not planned'});stop('plan 45 routes');await noError();
  // 2025's flat 10 minutes a stop put 13 routes past 3h30 (P10). With real stop times 45 teams may not be enough,
  // and the planner has to say so after the toast is gone.
  const short=await unroutedCount();timings['unrouted with 45 teams']=short;if(short>0){await browser.pause(7000);assert.match(await pageText(),/don’t fit on 45 routes within the 3h 45m limit\. Choose “As few as fit”/,'the note outlives the toast');await nav('Mail merge');await click('Details');assert.match(await pageText(),/home deliveries have no route: \d+ don’t fit/,'Check names the unrouted families before anyone prints every route');await click('Review routes');assert.equal(await $('h1').getText(),'Routes');}await shot('routes-45');
  await choose(field('How many routes'),'auto');start();await plan();await browser.waitUntil(async()=>await unroutedCount()===0,{timeout:180000,timeoutMsg:'fewest that fit left families unrouted'});stop('plan fewest that fit');const needed=(await $$('.route-card')).length;timings['teams needed']=needed;
  await nav('Teams');await importCsv(sheet(needed),`teams-${needed}.csv`,'.planner-actions input[type=file]');await $(`//*[contains(text(),"Team ${needed}")]`).waitForExist();
  await nav('Route planner');await plan();
  // The plan already shows 0 unrouted before this rebalance, so wait for what it does: every route gets a team.
  // 0.4.7: "No team yet" is also the Team dropdown's empty choice, so look at the route cards, not the whole page.
  const cardsWithoutTeam=async()=>await browser.execute(()=>[...document.querySelectorAll('.route-card')].filter(c=>/No team yet/.test(c.textContent||'')).length);
  await browser.waitUntil(async()=>await unroutedCount()===0&&await cardsWithoutTeam()===0,{timeout:180000,timeoutMsg:'the rebalance left a route without a team'});const t=await pageText();assert.ok(!/don’t fit/.test(t),t.slice(0,600));await noError();await shot(`routes-${needed}`);});
 // About 2,000 letters at season size. Phase 3: the import is trusted, so only letters with a warning, a problem upload
 // or a flag need a look; the rest print as imported. After the fresh re-import this export flags none.
 it('asks only about the letters it flags, then clears them',async()=>{await nav('Letter review');await lookTab();start();let looked=0;while(!(await $('//*[contains(text(),"Nothing to look at")]').isExisting())){await click('Looks good · next');if(++looked>2100)throw Error('the letters to look at did not drain');}stop('look at the flagged letters');timings['letters to look at']=looked;console.log(`[letters] ${looked} of the export's letters needed a look`);await lookTab(0);await noError();});
 it('passes Check and prints every route packet in one PDF',async()=>{const n=timings['teams needed'];await nav('Mail merge');const t=await pageText();assert.ok(t.includes('Ready to print'),`Check should pass: ${t.slice(0,900)}`);// A season-sized PDF takes minutes, longer than the 6 s toast stays up, so wait for the file and its size to settle.
  const before=newestPdf();start();await click('Print all routes…');let size=-1;await browser.waitUntil(async()=>{const p=newestPdf();if(!p||p===before)return false;const s=statSync(p).size;const settled=s>0&&s===size;size=s;return settled;},{timeout:540000,interval:3000,timeoutMsg:'the season PDF was not written'});stop('print every route');await noError();const pages=await readPdf(newestPdf());timings['pages printed']=pages.length;assert.equal(pages.filter(p=>/Route \d+ · Stop 1a?\b(?! \(continued\))/.test(p.text)).length,n);await shot('printed');});
});
after(()=>{writeFileSync(path.join(RUN_DIR,'airtable-export-timings.json'),JSON.stringify(timings,null,2));console.log('\nAirtable export timings (s):',timings,`\nEvidence: ${RUN_DIR}\n`);});
