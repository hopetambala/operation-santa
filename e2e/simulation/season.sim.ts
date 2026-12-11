// A first-time coordinator's whole season, from the Airtable CSV to replacement pages after a late change,
// following the volunteer guides (site/) step by step. It records what happened instead of stopping at the
// first surprise: timings, screenshots, the app's own messages, and checks of every printed page.
// Not part of `npm run e2e`. Run it alone (about 30-45 minutes); see e2e/simulation/README.md:
//   npm run e2e:build && npx wdio run e2e/wdio.conf.ts --spec e2e/simulation/season.sim.ts
// By default it uses the synthetic 740-family export (support/airtable-export.ts) with mocked geocoders and downloads.
// OPSANTA_SIM_CSV=<path> runs a real export instead, on this Mac only: the app's real geocoders and drawing downloads,
// and OPSANTA_E2E_ARTIFACTS must point outside the repo. Evidence: <run>/season.json, PDFs, CSVs, screenshots.
import {browser,$,$$} from '@wdio/globals';
import {writeFileSync,readFileSync,existsSync,statSync,copyFileSync,appendFileSync} from 'node:fs';
import path from 'node:path';
import Papa from 'papaparse';
import {airtableExport} from '../support/airtable-export';
import {RUN_DIR,PASSPHRASE,shot,click,fill,field,nav,noError,dialogText,pageText,importCsv,installMocks,setE2e,setInput,newestPdf,choose,lookTab,plan,button,welcomeAction,toast,reasonIfAsked,newPassphrase,openTab,acceptAllFlags,unroutedCount,turnOn,mergeRoute,mergeCard,reviewTab} from '../support/app';
import {readPdf,type Page} from '../support/pdf';
import {inArea,defaults} from '../../apps/desktop/src/model';
import {hardshipKind} from '../../apps/desktop/src/importer';
import {sheetStops,letterStarts,labels,badText,goldenOrder,letterText,pageRuns} from './checks';

const REAL_CSV=process.env.OPSANTA_SIM_CSV;
if(REAL_CSV&&(!process.env.OPSANTA_E2E_ARTIFACTS||path.resolve(process.env.OPSANTA_E2E_ARTIFACTS).startsWith(path.resolve(import.meta.dirname,'..','..'))))throw Error('A real export needs OPSANTA_E2E_ARTIFACTS set to a folder outside the repo.');
const x=airtableExport(740);
const csvText=REAL_CSV?readFileSync(REAL_CSV,'utf8'):x.csv({fresh:true,form:'2026'});
// What the CSV itself says, read the way a coordinator reads the spreadsheet: the checks compare the app against this.
type Fam={id:string;name:string;kids:number;away:boolean;zip:string;pickupAnswer:string;hardship:string};
const rows=Papa.parse<Record<string,string>>(csvText.replace(/^\uFEFF/,''),{header:true,skipEmptyLines:true}).data;
const columns=Object.keys(rows[0]??{});const hardshipColumn=columns.find(k=>/Eaton Fire/i.test(k))??'';const pickupColumn=columns.find(k=>/^Pick.?Up Event/i.test(k))??'';
const fams:Fam[]=rows.map(r=>({id:(r['Entry ID']??'').trim(),name:(r['Family Name']??'').trim(),kids:Array.from({length:13},(_,i)=>(r[`Child #${i+1}: Name`]||r[`Child #${i+1}: Letter to Santa`]||'').trim()).filter(Boolean).length,hardship:(r[hardshipColumn]??'').trim(),away:hardshipKind((pickupColumn?r[pickupColumn]:r[hardshipColumn])??'')==='away',zip:(r['Zip Code']??'').trim(),pickupAnswer:(r[pickupColumn]??'').trim()}));
const N=fams.length;
const byId=Object.fromEntries(fams.map(f=>[f.id,f]));
const away=fams.filter(f=>f.away),outOfArea=fams.filter(f=>!f.away&&inArea(f,defaults)===false);
// Only Entry IDs, counts and field names go into notes: a real run's report must not quote families.
const uploadCount=rows.reduce((n,r)=>n+Object.entries(r).filter(([k,v])=>/Upload Letter to Santa$/.test(k)&&v).reduce((m,[,v])=>m+(v.match(/https?:\/\//g)||[]).length,0),0);
type Note={step:string;kind:'ok'|'problem'|'observation';text:string;evidence?:string;shot?:string};
const notes:Note[]=[],timings:Record<string,number|string>={},messages:Record<string,string>={};
const facts:Record<string,unknown>={};
let deferRouteSettings=false,leftOffRoutes=0;
let t0=0;const start=()=>{t0=Date.now();};const stop=(step:string)=>{timings[step]=Math.round((Date.now()-t0)/100)/10;};
let step='setup';
// Each problem or observation gets a screenshot taken at that moment, named by step, and (with OPSANTA_SIM_FINDINGS set)
// a one-line entry in that file for whoever is collecting findings during the run. Only `text` goes there: it names
// families by Entry ID only, while `evidence` (page text) stays in season.json in the run folder.
const FINDINGS=process.env.OPSANTA_SIM_FINDINGS;let shotsTaken=0;
const note=(kind:Note['kind'],text:string,evidence?:string)=>{const file=kind==='ok'?undefined:`${step.replace(/\W+/g,'-')}-${kind}-${++shotsTaken}`;notes.push({step,kind,text,evidence,shot:file&&`${file}.png`});console.log(`[${kind}] ${step}: ${text}`);
 if(file)browser.saveScreenshot(path.join(RUN_DIR,`${file}.png`)).catch(()=>{});
 if(FINDINGS&&file)appendFileSync(FINDINGS,`- ${new Date().toISOString().slice(11,19)} · ${REAL_CSV?'real':'synthetic'} run · ${step} · ${kind}: ${text.replace(/\s+/g,' ')} · screenshot ${file}.png in ${RUN_DIR}\n`);};
const expect=(ok:boolean,text:string,evidence?:string)=>{if(!ok)note('problem',text,evidence);return ok;};
const snap=async(name:string)=>{await shot(name);return `${name}.png`;};
// Address review hides a tab with nothing on it (PR 36), so a missing tab counts 0.
const count=async(label:string)=>{const b=await $(`//button[contains(.,"(")][starts-with(normalize-space(.),"${label}")]`);return await b.isExisting()?Number((await b.getText()).match(/\((\d+)/)?.[1]??NaN):0;};
const stepBar=async()=>(await $('nav.step-bar').getText()).replace(/\s+/g,' ');
const toastText=async()=>{const t=await $('.toast');return await t.isExisting()?(await t.getText()).replace(/\s+/g,' '):'';};
// Waits for the newest PDF in the run folder to be a new file whose size has stopped changing.
const bannerText=async()=>{const e=await $('.error-banner');return await e.isExisting()?(await e.getText()).replace(/\s+/g,' '):'';};
async function nextPdf(before:string|undefined,timeout=600000){let size=-1;const was=await bannerText();await browser.waitUntil(async()=>{const err=await bannerText();if(err&&err!==was)throw Error(`App error: ${err}`);const p=newestPdf();if(!p||p===before)return false;const s=statSync(p).size;const settled=s>0&&s===size;size=s;return settled;},{timeout,interval:3000,timeoutMsg:'the PDF was not written'});return newestPdf();}
// Route label → stops as the planner lists them (stop number, family name, address).
async function readPlanner(){const routes:Record<string,{stop:string;name:string;address:string}[]>={};for(const card of await $$('.route-card')){await card.click();const label=(await card.$('strong').getText()).trim();const stops=[];for(const s of await $$('.stop'))stops.push({stop:(await s.$('.stop-index').getText()).trim(),name:(await s.$('.stop-family strong').getText()).trim(),address:(await s.$('.stop-family small').getText()).trim()});routes[label]=stops;}return routes;}
const teamSheet=(n:number)=>Papa.unparse(Array.from({length:n},(_,i)=>({Team:`Team ${String(i+1).padStart(2,'0')}`,Lead:`Lead ${i+1}`,Phone:`(626) 555-${String(100+i).padStart(4,'0')}`,Spanish:i%4===0?'Yes':'No',Notes:''})));
async function dismissToast(){const close=await $('.toast button[aria-label="Dismiss"]');if(await close.isExisting()){await close.click();await $('.toast').waitForExist({reverse:true,timeout:5000}).catch(()=>{});}}
// Planning ends with "45 routes planned. …" or, when families are left over, "154 families could not fit within the hard limit. …".
// Each poll also times how long the window takes to answer, since a busy main thread freezes the app for the coordinator.
let slowest=0;
async function planAndWait(expectRoutes?:number){await dismissToast();slowest=0;await plan();await browser.waitUntil(async()=>{const q=Date.now();const t=await toastText();slowest=Math.max(slowest,Date.now()-q);return /routes? planned|could not fit/.test(t)||(await $('.error-banner').isExisting());},{timeout:900000,interval:1000,timeoutMsg:'planning did not finish'});const msg=await toastText();const frozen=slowest;await noError();if(expectRoutes)await browser.waitUntil(async()=>(await $$('.route-card')).length===expectRoutes,{timeout:30000});const t=await pageText();return {msg,routes:Number((await $$('.route-card')).length),unrouted:await unroutedCount(),waitingOnAddress:Number(t.match(/(\d+) addresses? to confirm/)?.[1]??0),longest:msg.match(/Longest (\d+h \d+m|\d+m)/)?.[1],latest:t.match(/LATEST BACK\s*(\S+ \S+)/)?.[1],warning:await $('.inline-warning').isExisting()?(await $('.inline-warning').getText()).replace(/\s+/g,' '):'',slowestResponseMs:frozen};}
// The native Open and Save panels answer with paths in the run folder, as support/app.ts installMocks does, and nothing else is mocked.
async function installDialogMocks(){await browser.execute((d:object)=>{(window as unknown as {__e2e:object}).__e2e=d},{dir:RUN_DIR,sep:path.sep,openQueue:[] as string[]});
 type E={dir:string;sep:string;openQueue:string[]};
 const save=await browser.tauri.mock('plugin:dialog|save');await save.mockImplementation((a:{options:{defaultPath:string}})=>{const e=(window as unknown as {__e2e:E}).__e2e;return `${e.dir}${e.sep}${a.options.defaultPath.replace(/[\\/:]/g,'_')}`});
 const open=await browser.tauri.mock('plugin:dialog|open');await open.mockImplementation((a:{options:{directory?:boolean}})=>{const e=(window as unknown as {__e2e:E}).__e2e;return a.options.directory?e.dir:(e.openQueue.shift()??null)});}
// Every printed route packet, as one run of pages numbered in order (one PDF, or one per route when printed card by card).
async function packetPages(){const out:Page[]=[];for(const f of (facts.routePdfs as string[]|undefined)??[])for(const p of await readPdf(path.join(RUN_DIR,f)))out.push({...p,n:out.length+1});return out;}
// The window, limits and stop times live in Route planner ▸ Route timing (S01 C6), folded until opened.
async function openTiming(){await nav('Route planner');const d=await $('details.route-timing');await d.scrollIntoView();// An open <details> has open="" (falsy), so ask the property.
  if(!(await d.getProperty('open')))await (await d.$('summary')).click();await field('Teams leave at').waitForDisplayed();}
async function saveTiming(values:Record<string,string>){await openTiming();for(const [k,v] of Object.entries(values))await fill(k,v);await click('Save route timing');await toast(/Route timing saved/);}

describe('A coordinator runs the 2026 season from zero to printed packets',function(){this.timeout(90*60_000);
 const csvName='Op Santa Sign-ups-Grid view.csv';
 before(async()=>{
  // Step 1 of the guide: Download CSV in Airtable. A coordinator imports it within a few hours, so its drawing links still work.
  if(REAL_CSV)copyFileSync(REAL_CSV,path.join(RUN_DIR,csvName));else writeFileSync(path.join(RUN_DIR,csvName),csvText);
  await $('h1').waitForDisplayed({timeout:60000});
  // A real run mocks only the native Open and Save panels (WebDriver can't drive them); geocoding and downloads are real.
  if(REAL_CSV)await installDialogMocks();else{await installMocks();await setE2e({census:x.census,freshUrls:x.uploadUrls({fresh:true}),expiredUrls:x.uploadUrls({fresh:false})});}
  facts.export={real:!!REAL_CSV,families:N,columns:columns.length,hardshipColumn,pickupColumn,awayByForm:away.length,pickupAnswers:Object.fromEntries([...new Set(fams.map(f=>f.pickupAnswer))].map(a=>[a||'(blank)',fams.filter(f=>f.pickupAnswer===a).length])),hardshipAnswers:[...new Set(fams.map(f=>f.hardship))].length,outOfArea:outOfArea.length,uploads:uploadCount,children:fams.reduce((n,f)=>n+f.kids,0),geocoderMisses:REAL_CSV?null:x.families.filter(f=>!f.geo).length};
 });

 it('creates the encrypted season from the welcome window',async()=>{step='1 Create season';start();
  for(const a of ['New season…','Open season…','Open the guide'])expect(await welcomeAction(a).isExisting(),`Welcome window has no "${a}" (guide: start-here/season-file)`);
  await snap('welcome');
  await welcomeAction('New season…').click();const d=await dialogText('Start a new season');messages.newSeasonDialog=d;
  const name=await field('Season name').getValue().catch(()=>'');expect(name==='Operation Santa 2026',`Suggested season name is "${name}", guide says "Operation Santa 2026"`);
  await snap('new-season-dialog');await newPassphrase(PASSPHRASE);await click('Choose where to save it');messages.created=await toast(/Encrypted season created/);stop('create season');
  const state=(await $('.save-state').getText()).replace(/\s+/g,' ');messages.saveState=state;expect(/Encrypted · saved on this device/.test(state),`Save state reads "${state}"`);
  messages.afterCreate=await stepBar();await snap('season-created');await noError();
 });

 it('imports the Airtable CSV and lets the drawings download',async()=>{step='2 Import';
  await nav('Families');expect(await button('Import Airtable export (.csv)').isExisting(),'No "Import Airtable export (.csv)" button on Import (guide: sign-ups/import-csv step 2)');
  start();await importCsv(readFileSync(path.join(RUN_DIR,csvName),'utf8'),csvName);const review=await dialogText('Review your import');stop('import preview');messages.importReview=review.replace(/\s+/g,' ');
  // The preview says "80 children’s uploads to download" now (one per upload link).
  for(const k of [`${N} new`,`${uploadCount} ${uploadCount===1?'child’s upload':'children’s uploads'} to download`])expect(review.includes(k),`Review your import lacks "${k}"`,review.slice(0,500));
  if(/doesn’t recognize|no column for|says \d+ children but/.test(review))note('observation','Import review shows warnings',review.replace(/\s+/g,' ').slice(0,800));
  await snap('import-review');
  start();await click('Accept import');await $(`//div[@class="table-foot" and starts-with(normalize-space(),"${N} families")]`).waitForExist({timeout:120000});stop('accept import');
  messages.afterAccept=await toastText();
  start();await nav('Letter review');const dl=()=>$('//div[small[normalize-space()="DOWNLOADING · FAILED · BY HAND"]]/strong').getText();
  if(uploadCount){await browser.waitUntil(async()=>/^0 · /.test(await dl()),{timeout:900000,interval:2000,timeoutMsg:'drawings did not finish downloading'});stop('drawings download');
   messages.uploads=`${await dl()} | ${(await pageText()).slice(0,300)}`;await snap('uploads-done');
   if(!/^0 · 0 · /.test(await dl())){note('observation',`Uploads after the first pass (downloading · failed · by hand): ${await dl()}`);
    if(await button('Retry failed').isExisting()){start();await click('Retry failed');await browser.pause(3000);await browser.waitUntil(async()=>/^0 · /.test(await dl()),{timeout:600000,interval:2000});stop('retry failed uploads');facts.uploadsAfterRetry=await dl();}
    // What's still failed gets the guide's way out: Skip upload (print placeholder).
    const tab=await $('//button[@role="tab" and contains(.,"Uploads to check")]');if(await tab.isExisting()){await tab.click();await snap('uploads-to-check');let skipped=0;start();while(await button('Skip upload (print placeholder)').isExisting()&&skipped<300){await click('Skip upload (print placeholder)');skipped++;await browser.pause(300);}stop('skip failed uploads');facts.uploadsSkipped=skipped;}}}
  await noError();
  await nav('Families');messages.families=(await $('.table-foot').getText()).replace(/\s+/g,' ');messages.stepBarAfterImport=await stepBar();
 });

 it('works through Address review: lookup, duplicates, out of area, flags, and the addresses it could not place',async()=>{step='3 Address review';
  await nav('Address review');start();
  // Lookup runs by itself after the import; it's done when the Geocode button has nothing left to send.
  // "Look up n addresses" counts misses too, so it reaches 0 (and the button goes) only when every address was found.
  // Lookup is done when that count stops changing.
  const waiting=async()=>{const b=await $('//button[starts-with(normalize-space(.),"Look up ")]');return await b.isExisting()?(await b.getText()).trim():'0';};let last='',same=0;
  await browser.waitUntil(async()=>{const w=await waiting();same=w===last?same+1:0;last=w;return same>=5;},{timeout:1800000,interval:2000}).catch(async()=>note('problem',`Geocoding was still changing after 30 minutes; Addresses (${await count('Addresses')})`));stop(`geocode ${N}`);facts.waitingForGeocoding=last;
  if(!REAL_CSV){const misses=x.families.filter(f=>!f.geo).length;expect(await count('Addresses')===misses,`Addresses (${await count('Addresses')}) after lookup; the mocked geocoder missed ${misses}`);}
  facts.tabs={addresses:await count('Addresses'),duplicates:await count('Duplicates'),outOfArea:await count('Out of area')};await snap('address-review');
  // Duplicates: same address and unit. A coordinator compares the names: the same family twice is merged, different households kept.
  start();let dupGroups=0,merged=0,kept=0;if(await count('Duplicates')>0)await openTab('Duplicates');
  for(let guard=0;guard<60&&await count('Duplicates')>0;guard++){const g=await $('.dup-group');const names:string[]=[];for(const e of await g.$$('.dup-row .stop-family strong'))names.push(await e.getText());dupGroups++;
   const same=new Set(names.map(n=>n.replace(/^#\d+ · /,''))).size===1;if(guard===0)await snap('duplicates');
   const before=await count('Duplicates');if(same){await (await g.$('.//button[starts-with(normalize-space(.),"Merge into #")]')).click();merged++;}else{await (await g.$('.//button[normalize-space(.)="Keep both (different families)"]')).click();kept++;}
   await reasonIfAsked('duplicate');await browser.waitUntil(async()=>(await count('Duplicates'))<before,{timeout:15000,timeoutMsg:'duplicate group did not clear'});}
  stop('duplicates');facts.duplicates={groups:dupGroups,merged,kept};
  if(!dupGroups&&!REAL_CSV)note('observation','The synthetic export has no duplicate sign-ups, although its generator comment says "a few sign up twice"; the Duplicates tab was not exercised');
  // Out of area: families outside Settings → ZIP codes served become special deliveries (committee, Nov 14).
  const area=await count('Out of area');expect(area===outOfArea.length,`Out of area shows ${area}; the published ZIP list puts ${outOfArea.length} families outside`);
  if(area){await openTab('Out of area');await snap('out-of-area');start();for(let i=0;i<area;i++)await click('Special delivery');await browser.waitUntil(async()=>await count('Out of area')===0);stop('out of area → special delivery');}
  // Proposed flags: the guide warns to read the list before Accept all, because one "Move to pickup" takes a family off the routes.
  // Proposed flags are off by default (S01 recording, Dec 3): Airtable carries the flags. The tab shows only with Settings ▸ Advanced on.
  if(await reviewTab('Proposed flags').isExisting()){
    const flags=await count('Proposed flags');await openTab('Proposed flags');const list=await pageText();
    const pickups=(list.match(/Move to pickup/g)||[]).length;facts.flags={families:flags,pickupProposals:pickups};
    // Pickup comes from the family's own answer at import, never from a proposal (Hope, Nov 30); Families ▸ pickup is checked below.
    expect(pickups===0,`${pickups} "Move to pickup" proposals are still offered; pickup should come only from the form answer`);
    await snap('proposed-flags');start();await acceptAllFlags();stop('accept proposed flags');
  }else facts.flags={families:0,pickupProposals:0};
  // Addresses the map couldn't place: the guide's way is Google Maps → coordinates → "Pin is right".
  await openTab('Addresses');let left=await count('Addresses');facts.pinned=left;const reasons=new Set<string>();start();
  if(left)await snap('address-to-pin');
  let suggested=0,testPins=0;const pinnedIds:string[]=[];
  while(left>0){const head=await $('.panel-padding h3').getText();const id=head.match(/#(\d+)/)![1];pinnedIds.push(id);reasons.add((await $('.panel-padding').getText()).match(/Map wasn.t sure( \(\d+%\))?|No match found|New since last import|valid ZIP|Needs a ZIP code|delivery area/)?.[0]??'?');
   if(await button('Accept suggestion').isExisting()){await click('Accept suggestion');suggested++;}
   else{// A person would find the door in Google Maps. Unattended, a synthetic family gets a pin in its town, and a real one a test pin
    // near the North Pole, so the run can go on; the report counts these, since their stop times aren't real.
    const at=REAL_CSV?[defaults.lat,defaults.lon]:byId[id]&&rows.find(r=>r['Entry ID']===id)?.['City & State']?.startsWith('Altadena')?[34.19,-118.13]:[34.15,-118.13];
    await fill('Latitude',String(at[0]+Number(id)%50/5000));await fill('Longitude',String(at[1]-Number(id)%37/5000));await click('Pin is right');testPins++;}
   // An address the queue can't clear (no address at all, for example) is recorded, and the run goes on without it.
   const cleared=await browser.waitUntil(async()=>(await count('Addresses'))<left,{timeout:15000}).then(()=>true,()=>false);
   if(!cleared&&await button('Leave off routes').isExisting()){note('observation',`#${id} can't be placed (${(await $('.panel-padding').getText()).match(/no city|no ZIP code|no street/g)?.join(', ')??'see screenshot'}); left off routes, as the screen offers`);await click('Leave off routes');leftOffRoutes++;await reasonIfAsked('address');const ok=await browser.waitUntil(async()=>(await count('Addresses'))<left,{timeout:15000}).then(()=>true,()=>false);if(ok){left=await count('Addresses');continue;}}
   if(!cleared){note('problem',`#${id} stays on the Addresses tab after "${testPins&&!suggested?'Pin is right':'Accept suggestion or Pin is right'}"; ${left} addresses left unplaced`,(await $('.panel-padding').getText()).slice(0,300));break;}
   left=await count('Addresses');}
  stop('pin missed addresses');facts.pinReasons=[...reasons];facts.pins={suggested,testPins,ids:pinnedIds};await snap('addresses-done');
  messages.stepBarAfterReview=await stepBar();
  await nav('Families');await choose($('select[aria-label="Filter families"]'),'pickup');const pk=(await $('.table-foot').getText()).replace(/\s+/g,' ');facts.pickupFamilies=pk;expect(pk.startsWith(`${away.length} families`)||away.length===0&&/^0 families|No families/.test(pk),`Families ▸ pickup shows "${pk}", expected ${away.length} (the families whose form answer says Santa can't visit)`);await choose($('select[aria-label="Filter families"]'),'all');await noError();
 });

 it('checks the committee’s route settings',async()=>{step='4 Settings';
  await nav('Settings');const s:Record<string,string>={};for(const k of ['ZIP codes served','Children per bag'])s[k]=await field(k).getValue();await snap('settings');
  // Before the first plan, Routes is a three-step setup (PR 36): the two times, and "Routes aim for …, never over …".
  // The full Route timing panel, with stop times, appears once routes exist, so those are checked after the first plan.
  await nav('Route planner');if(!(await $('details.route-timing').isExisting())){s['Teams leave at']=await $('#setup-start').getValue();s['Delivery window ends']=await $('#setup-end').getValue();const limit=(await pageText()).match(/never over ([\dh m]+?)\./)?.[1]??'?';s['Hard limit']=limit;facts.settings=s;
   expect(s['Teams leave at']==='16:30'&&s['Delivery window ends']==='20:30'&&limit==='3h 45m',`Window/limit are ${s['Teams leave at']}–${s['Delivery window ends']}, never over ${limit} (committee: 4:30–8:30, 3h 45m)`);deferRouteSettings=true;return;}
  await openTiming();for(const k of ['Teams leave at','Delivery window ends','Target route (minutes)','Hard limit (minutes)'])s[k]=await field(k).getValue();facts.settings=s;
  expect(s['Teams leave at']==='16:30'&&s['Delivery window ends']==='20:30'&&s['Hard limit (minutes)']==='225',`Window/limit are ${s['Teams leave at']}–${s['Delivery window ends']}, max ${s['Hard limit (minutes)']} (committee: 4:30–8:30, 3h 45m)`);
  await checkRouteSettings();
 });
 async function checkRouteSettings(){await openTiming();
  const r:Record<string,string>={};for(const k of ['Minutes at the door','Parking per stop (min)','Per extra child','Apartment','Same-building discount'])r[k]=await field(k).getValue();facts.routeSettings=r;
  expect(r['Minutes at the door']==='12'&&r['Parking per stop (min)']==='4',`Route timing is ${r['Minutes at the door']} min + ${r['Parking per stop (min)']} parking (committee: 12 + 4)`);
 }

 it('adds 45 teams, plans, and handles families that don’t fit the committee’s way',async()=>{step='5 Routes';
  await nav('Teams');writeFileSync(path.join(RUN_DIR,'teams-45.csv'),teamSheet(45));start();await importCsv(teamSheet(45),'teams-45.csv','.planner-actions input[type=file]');await $('//*[contains(text(),"Team 45")]').waitForExist();stop('import 45 teams');messages.teamsImported=await toastText();
  await nav('Route planner');await setInput($('input[aria-label="Team count"]'),'45');start();const p45=await planAndWait(45);stop('plan 45 routes');facts.plan45=p45;await snap('routes-45');
  if(deferRouteSettings)await checkRouteSettings();
  if(p45.unrouted>leftOffRoutes)note('observation',`45 teams leave ${p45.unrouted} home deliveries unrouted. Planner note: ${p45.warning}`);
  // The committee: more teams first. Fewest that fit says how many to recruit.
  await choose(field('How many routes'),'auto');start();const auto=await planAndWait();stop('plan fewest that fit');facts.fewestThatFit=auto;const needed=Number(auto.routes);await snap('routes-fewest');
  // Families left off routes in Address review stay unrouted by choice; only the rest count against Fewest that fit.
  expect(auto.unrouted===leftOffRoutes,`Fewest that fit still leaves ${auto.unrouted} unrouted (${leftOffRoutes} left off routes on purpose)`);
  // What the later window would buy if recruiting falls short: 8:45 PM and a 4h limit, then back.
  await saveTiming({'Delivery window ends':'20:45','Hard limit (minutes)':'240'});start();const late=await planAndWait();stop('plan fewest that fit, 8:45 window');facts.fewestThatFit845=late;
  await saveTiming({'Delivery window ends':'20:30','Hard limit (minutes)':'225'});
  // Recruit to that number: the volunteer sheet grows to `needed` teams, imported again (existing names update).
  await nav('Teams');writeFileSync(path.join(RUN_DIR,`teams-${needed}.csv`),teamSheet(needed));await importCsv(teamSheet(needed),`teams-${needed}.csv`,'.planner-actions input[type=file]');await $(`//*[contains(text(),"Team ${needed}")]`).waitForExist();messages.teamsReimported=await toastText();
  // A smaller sheet than the first one (22 after 45) asks whether to drop the teams it leaves out; the coordinator just
  // recruited to this number, so they go.
  const drop=$('//*[@role="dialog"]//button[starts-with(normalize-space(.),"Remove ")]');if(await drop.isExisting()){messages.teamRemoval=(await $('[role="dialog"]').getText()).replace(/\s+/g,' ').slice(0,300);await snap('remove-teams');await drop.click();await $('[role="dialog"]').waitForExist({reverse:true});}
  await nav('Route planner');await choose(field('How many routes'),'fixed');await setInput($('input[aria-label="Team count"]'),String(needed));start();let fin=await planAndWait(needed);stop(`plan ${needed} routes`);facts.planFinal=fin;
  if(fin.unrouted>leftOffRoutes){note('problem',`Fewest that fit said ${needed} teams, but planning ${needed} fixed teams leaves ${fin.unrouted} unrouted`,fin.warning);await choose(field('How many routes'),'auto');fin=await planAndWait();facts.planFinalAuto=fin;}
  const noTeam=await browser.execute(()=>[...document.querySelectorAll('.route-card')].filter(c=>/No team yet/.test(c.textContent||'')).length);expect(noTeam===0,'A route has no team after recruiting to the number Fewest that fit gave');
  await snap('routes-final');
  const planner=await readPlanner();facts.planner=planner;writeFileSync(path.join(RUN_DIR,'planner.json'),JSON.stringify(planner,null,2));
  // Buildings: every family at one address is on one route, consecutive, labelled 3a/3b/3c.
  let lettered=0;for(const [label,stops] of Object.entries(planner)){const byAddr=new Map<string,string[]>();stops.forEach(s=>{const a=s.address.split(' · ')[0].replace(/,? (Unit|Apt|#)\s*\S+|, \d+[A-Z]?(?=,)/g,'');byAddr.set(a,[...(byAddr.get(a)||[]),s.stop])});
   for(const s of stops)if(/[a-z]$/.test(s.stop))lettered++;}
  facts.letteredStops=lettered;expect(lettered>0,'No building stop labels like 3a/3b appear, though the export has shared buildings');
  start();await click('Freeze plan');await $('//*[contains(@class,"badge") and normalize-space()="Frozen"]').waitForExist();stop('freeze');expect(await button('Insert new families').isExisting(),'Frozen plan shows no "Insert new families"');await snap('frozen');await noError();
 });

 it('looks at the letters the app flags',async()=>{step='6 Letters';
  await nav('Letter review');await lookTab();const tab=await $('//button[@role="tab" and contains(.,"to look at")]').getText();facts.lettersToLook=tab;await snap('letters');
  start();let looked=0,held=0;while(!(await $('//*[contains(text(),"Nothing to look at")]').isExisting())){if(looked===0)messages.firstFlagged=(await pageText()).slice(0,600);const ok=await button('Looks good · next');await ok.waitForExist();
   // A child who sent no letter and no drawing is never in this list (Hope, Nov 30), so every letter here can be marked.
   if(await ok.isEnabled())await ok.click();else{if(!held)await snap('stuck-letter');held++;await click('Don’t print');}
   if(++looked>2500)throw Error('the letters to look at did not drain');}stop('look at flagged letters');facts.lettersLooked=looked;facts.stuckLettersHeld=held;
  expect(!held,`${held} of ${looked} flagged letters can't be marked "Looks good": the button is greyed out`);
  if(looked===0)note('observation','The 740-family export flags no letters, so the "to look at" queue is never exercised at season size (open item 3)');
  await noError();
 });

 it('checks, then prints every packet, the pickup packet, the holds and the fallback CSV',async()=>{step='7 Print';
  // The holds proof, the MyRouteOnline CSV and the alignment page are Settings ▸ Advanced ▸ Extra printouts.
  await turnOn('Extra printouts in Mail merge');
  await nav('Mail merge');const t=await pageText();messages.printCheck=t.slice(0,1500);await snap('print-center');
  expect(t.includes('Ready to print'),'Check before printing does not say "Ready to print"',t.slice(0,800));
  messages.printWarnings=(t.match(/\d+ warnings?/)||[''])[0];
  // What the step bar marks as current (screenshots can show a frozen colour transition), and what blocks printing.
  messages.currentStep=await $('[aria-current="step"]').isExisting()?(await $('[aria-current="step"]').getText()).replace(/\s+/g,' '):'(none)';
  if(await button('Show what’s wrong').isExisting()){await click('Show what’s wrong');messages.printDetails=(await pageText()).slice(0,4000);await snap('print-details');}
  await (await $('//summary[normalize-space()="Print options"]')).click();
  const labelFmt=await field('Bag labels').getValue();const addrOn=await $('//label[contains(@class,"checkbox") and contains(normalize-space(),"Street address on labels")]/input').isSelected();facts.labelSetup={labelFmt,addrOn};
  expect(labelFmt==='5163'&&addrOn,`Labels: ${labelFmt}, street address ${addrOn?'on':'off'} (committee: 5163, street address on)`);
  // Alignment test, as the guide's order of work says.
  let before=newestPdf();start();await click('Alignment test page');const align=await nextPdf(before,60000);stop('alignment test');const ap=await readPdf(align);facts.alignment={file:path.basename(align),pages:ap.length,slots:(ap[0].text.match(/slot \d+/g)||[]).length};
  // The big run.
  // The guide's big run is "Print all routes". It's greyed out while anything blocks printing (a family waiting on an
  // address, one on hold in Airtable); then a coordinator picks each ready route in the list and prints it instead.
  start();if(await button('Print all routes…').isEnabled()){before=newestPdf();await click('Print all routes…');facts.routePdfs=[path.basename(await nextPdf(before))];messages.printAllToast=await toastText();}
  else{note('problem','"Print all routes" is greyed out, so every ready route has to be printed on its own',t.slice(0,800));const files:string[]=[];let blocked=0;const stuck:string[]=[];
   const labels:string[]=[];for(const c of await $$('//nav[@aria-label="Routes in the mail merge"]/button//strong'))labels.push(await c.getText());
   for(const label of labels.filter(l=>l!=='Pickup event')){await mergeRoute(label);const btn=await $('.merge-route-head').$('.//button[contains(.,"Print this route")]');
    // The routes that can't print, in their own words (route, families, what blocks them).
    if(!(await btn.isEnabled())){blocked++;stuck.push((await $('.merge-route-head').getText()).replace(/\s+/g,' ').slice(0,400));continue;}before=newestPdf();await btn.click();files.push(path.basename(await nextPdf(before,180000)));}
   facts.routePdfs=files;facts.routesBlocked=blocked;messages.blockedCards=stuck.join(' || ');note('observation',`Printed ${files.length} routes one by one; ${blocked} routes can't print`);}
  stop('print all routes');await noError();
  // Pickup packet.
  await mergeRoute('Pickup event');facts.pickupButton=(await $('.merge-route-head').getText()).replace(/\s+/g,' ').slice(0,200);const pk=await button('Print pickup packet…');before=newestPdf();start();await pk.click();try{facts.pickupPdf=path.basename(await nextPdf(before,300000));stop('pickup packet');}catch(e){note('problem',`The pickup packet didn't print: ${(e as Error).message.slice(0,600)}`);await snap('pickup-refused');const close=await $('.error-banner button');if(await close.isExisting())await close.click().catch(()=>{});}
  // Coordinator holds, when there are any.
  const holds=await $('//button[starts-with(normalize-space(.),"Coordinator holds (")]');facts.holdsButton=await holds.getText();
  if(await holds.isEnabled()){before=newestPdf();await holds.click();facts.holdsPdf=path.basename(await nextPdf(before,120000));}
  // The MyRouteOnline fallback.
  await click('MyRouteOnline CSV');const mro=path.join(RUN_DIR,'MyRouteOnline.csv');await browser.waitUntil(()=>existsSync(mro),{timeout:15000,timeoutMsg:'MyRouteOnline.csv was not saved'});
  messages.printCenterAfter=(await pageText()).slice(0,1500);await snap('printed');
  // The step bar as the DOM has it: each step's text, whether it's marked done, and which one is current.
  const bar:string[]=[];for(const b of await $$('nav.step-bar button'))bar.push(`${(await b.getText()).replace(/\s+/g,' ')} [${await b.getAttribute('class')}${await b.getAttribute('aria-current')?' aria-current':''}]`);messages.stepBarDomAfterPrint=bar.join(' | ');
 });

 it('makes a late change to a printed route and prints only the replacement pages',async()=>{step='8 Late change';
  const planner=facts.planner as Record<string,{stop:string;name:string;address:string}[]>;
  const printed=new Set(sheetStops(await packetPages()).stops.map(x=>`Route ${String(x.route).padStart(2,'0')}`));const [label,stops]=Object.entries(planner).find(([l,s])=>printed.has(l)&&s.length>=8&&s.some((x,j)=>j>0&&j<s.length-1&&/^\d+$/.test(x.stop)))!;let i=Math.floor(stops.length/2);while(!/^\d+$/.test(stops[i].stop))i=(i+1)%(stops.length-1)||1;
  const sheet=sheetStops(await packetPages()).stops.filter(s=>s.route===Number(label.split(' ')[1]));const target=sheet.find(s=>s.stop===stops[i].stop)!;const fam=byId[target.id];
  facts.lateChange={route:label,stop:target.stop,id:target.id,name:fam.name,stopsBefore:stops.length};
  start();await nav('Families');await setInput($('input[aria-label="Search families"]'),target.id);await $(`//tr[contains(.,"${target.id}")]`).waitForExist();await (await $$('tbody tr'))[0].click();
  await dialogText(`${fam.name} · #${target.id}`);await choose(field('Status'),'cancelled');await click('Save family');const asked=await reasonIfAsked('cancelled_by_family');expect(asked,'Cancelling a family on a printed route did not ask for a reason');stop('cancel a family');
  await mergeRoute(label);const card=mergeCard(label);const cardText=(await card.getText()).replace(/\s+/g,' ');messages.reprintCard=cardText;expect(/Needs reprint/.test(cardText),`${label}'s row doesn't say Needs reprint: ${cardText.slice(0,200)}`);
  const page=await pageText();messages.callList=(page.match(/Call these teams.{0,600}/)||[''])[0];messages.stepBarAfterChange=await stepBar();await snap('needs-reprint');
  const before=newestPdf();start();await (await $('.merge-route-head').$('.//button[contains(.,"Replacement pages")]')).click();const rep=await nextPdf(before,120000);stop('replacement pages');facts.replacementPdf=path.basename(rep);
  expect(/Up to date/.test(await card.getText()),`${label} isn't "Up to date" after the replacement pages`);await snap('reprinted');await noError();
 });

 after(async()=>{
  step='9 Output checks';
  try{await checkOutputs();}catch(e){note('problem',`Output checks crashed: ${(e as Error).stack}`);}
  writeFileSync(path.join(RUN_DIR,'season.json'),JSON.stringify({timings,facts,messages,notes},null,2));
  console.log('\nSeason simulation timings (s):',timings,`\n${notes.filter(n=>n.kind==='problem').length} problems, ${notes.filter(n=>n.kind==='observation').length} observations.\nEvidence: ${RUN_DIR}\n`);
 });
});

// Every printed page against the season and against each other.
async function checkOutputs(){
 if(!(facts.routePdfs as string[]|undefined)?.length)return;
 const pages=await packetPages();const planner=facts.planner as Record<string,{stop:string;name:string}[]>;
 const sheet=sheetStops(pages),letters=letterStarts(pages),lab=labels(pages);
 sheet.problems.forEach(p=>note('problem',p));lab.problems.forEach(p=>note('problem',p));
 const routed=new Set(sheet.stops.map(s=>s.id));
 const out:Record<string,unknown>={pages:pages.length,routes:Object.keys(planner).length,sheetStops:sheet.stops.length,letters:letters.length,labels:lab.labels.length};
 // The season: routed = home deliveries in the area, minus merged duplicates and anything unrouted.
 const pickupIds=new Set([...away.map(f=>f.id),...rows.filter(r=>/pick.?up/i.test(r['Jaycee Notes']??'')).map(r=>(r['Entry ID']??'').trim())]),specialIds=new Set(outOfArea.map(f=>f.id));
 const expected=fams.filter(f=>!pickupIds.has(f.id)&&!specialIds.has(f.id)).map(f=>f.id);
 out.expectedHome=expected.length;out.missingFromRoutes=expected.filter(id=>!routed.has(id));
 expect((out.missingFromRoutes as string[]).length<=((facts.duplicates as {merged:number})?.merged??0)+leftOffRoutes,`${(out.missingFromRoutes as string[]).length} home deliveries are on no route sheet`,(out.missingFromRoutes as string[]).slice(0,20).join(', '));
 // Planner ↔ route sheet: same stops, same order, same names.
 for(const [label,stops] of Object.entries(planner)){const n=Number(label.split(' ')[1]);const rows=sheet.stops.filter(s=>s.route===n);
  expect(rows.map(r=>r.stop).join()===stops.map(s=>s.stop).join(),`${label}: route sheet stops ${rows.map(r=>r.stop).join(' ')} ≠ planner ${stops.map(s=>s.stop).join(' ')}`);
  rows.forEach((r,i)=>expect(byId[r.id]?.name===stops[i]?.name,`${label} stop ${r.stop}: the route sheet's #${r.id} is not the family the planner shows at that stop`));}
 // One letter per routed family, at the same route and stop as the sheet, in route then stop order.
 const letterById=new Map<string,typeof letters>();letters.forEach(l=>letterById.set(l.id,[...(letterById.get(l.id)||[]),l]));
 for(const s of sheet.stops){const ls=letterById.get(s.id)||[];expect(ls.length===1,`#${s.id}: ${ls.length} letters printed`);if(ls[0])expect(ls[0].route===s.route&&ls[0].stop===s.stop,`#${s.id}: letter says Route ${ls[0].route} Stop ${ls[0].stop}, sheet says Route ${s.route} Stop ${s.stop}`);}
 expect(letters.map(l=>`${l.route}/${l.stop}`).join()===sheet.stops.map(s=>`${s.route}/${s.stop}`).join(),'Letters are not in route and stop order');
 for(const l of letters)expect(!pickupIds.has(l.id)&&!specialIds.has(l.id),`#${l.id} (pickup or special) has a letter in the route packets`);
 // Golden template order on every letter.
 let golden=0;for(const l of letters){const lt=letterText(pages,l);
  // A family flagged "do not share with volunteers" gets only "Letter held by coordinator" in the team packet, by design.
  if(/Letter held by coordinator\. Ask the North Pole/.test(lt))continue;const g=goldenOrder(lt);if(!g.inOrder){golden++;if(golden<=5)note('problem',`#${l.id}: letter misses or reorders golden fields: ${g.missing.join(', ')}`);}}out.lettersOffTemplate=golden;
 // Labels: one per bag, at the sheet's route and stop, every child listed once.
 const per=Number((facts.settings as Record<string,string>)['Children per bag']||3);let kidGaps=0;
 for(const s of sheet.stops){const ls=lab.labels.filter(l=>l.id===s.id);const kids=byId[s.id].kids;const bags=Math.max(1,Math.ceil(kids/per));
  expect(ls.length===bags,`#${s.id}: ${ls.length} bag labels for ${kids} children (expected ${bags})`);
  for(const l of ls)expect(l.route===s.route&&l.stop===s.stop&&l.of===bags,`#${s.id}: label "Route ${l.route} – Stop ${l.stop}, Bag ${l.bag} of ${l.of}" ≠ sheet Route ${s.route} Stop ${s.stop}`);
  const listed=ls.reduce((n,l)=>n+l.kidLines,0);if(listed!==kids&&!ls.some(l=>l.held)){kidGaps++;if(kidGaps<=5)note('problem',`#${s.id}: bag labels list ${listed} of ${kids} children`);}}
 out.familiesWithChildrenMissingFromLabels=kidGaps;
 const labelPages=[...new Set(lab.labels.map(l=>l.page))];out.labelPages=labelPages.length;out.labelPageRuns=pageRuns(labelPages).length;
 // A child who sent no letter and no drawing prints the neutral line, once.
 const kidsOf=(r:Record<string,string>)=>Array.from({length:13},(_,i)=>(f:string)=>(r[`Child #${i+1}: ${f}`]??'').trim()).filter(c=>c('Name')&&!c('Letter to Santa')&&!c('Upload Letter to Santa')&&!c('Letter to Santa (Spanish to English translation)')).length;
 const printedIds=new Set(letters.filter(l=>!/Letter held by coordinator\. Ask the North Pole/.test(letterText(pages,l))).map(l=>l.id));const wantEmpty=rows.filter(r=>printedIds.has((r['Entry ID']??'').trim())).reduce((n,r)=>n+kidsOf(r),0);
 const gotEmpty=pages.reduce((n,p)=>n+(p.text.match(/No letter this year\./g)||[]).length,0);out.emptyLetters={expected:wantEmpty,printed:gotEmpty};
 expect(wantEmpty===gotEmpty,`${gotEmpty} "No letter this year." lines printed for ${wantEmpty} children with no letter`);
 // Nothing a volunteer shouldn't see.
 const bad=badText(pages);out.badText=bad.length;out.badTextByKind=Object.fromEntries([...new Set(bad.map(b=>b.kind))].map(k=>[k,bad.filter(b=>b.kind===k).length]));writeFileSync(path.join(RUN_DIR,'bad-text.json'),JSON.stringify(bad,null,2));bad.slice(0,5).forEach(b=>note('problem',`page ${b.page}: ${b.kind}${REAL_CSV?'':`: "${b.sample}"`}`));
 // Pickup families only in the pickup packet.
 if(facts.pickupPdf){const pp=await readPdf(path.join(RUN_DIR,facts.pickupPdf as string));const text=pp.map(p=>p.text).join(' ');const inPacket=new Set([...text.matchAll(/#(\d{5,6})/g)].map(m=>m[1]));
  out.pickupPages=pp.length;out.pickupMissing=away.filter(f=>!inPacket.has(f.id)).map(f=>f.id);out.pickupIntruders=[...inPacket].filter(id=>routed.has(id));
  expect(!(out.pickupMissing as string[]).length,`${(out.pickupMissing as string[]).length} pickup families are missing from the pickup packet`);expect(!(out.pickupIntruders as string[]).length,`Routed families appear in the pickup packet: ${(out.pickupIntruders as string[]).slice(0,10)}`);
  const pkBad=badText(pp);pkBad.slice(0,3).forEach(b=>note('problem',`pickup page ${b.page}: ${b.kind}${REAL_CSV?'':`: "${b.sample}"`}`));
  const allIds=new Set(sheet.stops.map(s=>s.id).concat(letters.map(l=>l.id)));expect(away.every(f=>!allIds.has(f.id)),'A pickup family is in the route packets');}
 // MyRouteOnline fallback.
 const mro=path.join(RUN_DIR,'MyRouteOnline.csv');if(existsSync(mro)){const raw=readFileSync(mro,'utf8');const parsed=Papa.parse<string[]>(raw.replace(/^﻿/,''),{skipEmptyLines:true}).data;out.fallback={header:parsed[0],rows:parsed.length-1};
  expect(parsed[0].join()==='Title,Address,Service Time',`MyRouteOnline.csv header is "${parsed[0].join()}"`);
  const ids=new Set(parsed.slice(1).map(r=>r[0]));out.fallbackNotRouted=[...ids].filter(id=>!routed.has(id)).slice(0,20);out.fallbackMissing=[...routed].filter(id=>!ids.has(id)).slice(0,20);
  expect(!(out.fallbackNotRouted as string[]).length&&!(out.fallbackMissing as string[]).length,'MyRouteOnline.csv and the routes hold different families');
  expect(parsed.slice(1).every(r=>/^\d+$/.test(r[2])),'A Service Time is not whole minutes');}
 // Replacement pages after the late change.
 if(facts.replacementPdf){const lc=facts.lateChange as {route:string;id:string;stop:string;stopsBefore:number};const rp=await readPdf(path.join(RUN_DIR,facts.replacementPdf as string));const rs=sheetStops(rp).stops,rl=letterStarts(rp),rlab=labels(rp).labels;
  out.replacement={pages:rp.length,sheetStops:rs.length,letters:rl.length,labels:rlab.length,stamped:rp.some(p=>/replacement pages/i.test(p.text))};
  expect(!rs.some(s=>s.id===lc.id)&&!rl.some(l=>l.id===lc.id)&&!rlab.some(l=>l.id===lc.id),`Cancelled #${lc.id} still prints in the replacement pages`);
  for(const l of rl){const s=rs.find(r=>r.id===l.id);expect(!!s&&s.stop===l.stop,`Replacement letter #${l.id} Stop ${l.stop} ≠ new sheet ${s?.stop}`);}
  for(const l of rlab){const s=rs.find(r=>r.id===l.id);expect(!!s&&s.stop===l.stop,`Replacement label #${l.id} Stop ${l.stop} ≠ new sheet ${s?.stop}`);}
  // Letters say "Route 3 · Stop 5", so a cancellation reprints only the letters whose stop number moved.
  const before=sheet.stops.filter(x=>`Route ${String(x.route).padStart(2,'0')}`===lc.route);const moved=rs.filter(x=>before.find(b=>b.id===x.id)?.stop!==x.stop).length;out.replacementMoved=moved;
  if(rl.length>moved)note('problem',`One cancellation on ${lc.route} reprinted ${rl.length} letters, but only ${moved} stops moved`);}
 facts.output=out;
}
