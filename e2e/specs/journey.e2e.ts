import {readRoutes as readPlannerRoutes} from '../support/season';
import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {families,homeFamilies,OUT_OF_AREA,GEOCODER_MISS,UPLOAD_URL,GDOC_URL,QUIN_TRANSLATION,csv} from '../support/fixture';
import {RUN_DIR,SEASON_PATH,PASSPHRASE,shot,seasonAction,click,fill,nav,field,choose,toast,noError,reasonIfAsked,reasonAsked,dialogText,pageText,importCsv,newestPdf,installMocks,queueOpen,setInput,lookTab,newPassphrase,plan,lookupDone,openTab,tabCount,unroutedCount,mergeCard,mergeRoute} from '../support/app';
import {readPdf,pagesWith,type Page} from '../support/pdf';
// One season, three features, in the order the committee works: sign-ups → routes, routes + sign-ups → letters and labels, → team packets.
const byName=Object.fromEntries(families.map(f=>[f.name,f]));
const bags=(kids:number)=>Math.max(1,Math.ceil(kids/3));
const routes:Record<string,string[]>={};// route label → family names in stop order, read from the planner
let mocks:Awaited<ReturnType<typeof installMocks>>;
async function readRoutes(){for(const k of Object.keys(routes))delete routes[k];Object.assign(routes,await readPlannerRoutes());}
// A family's letter can run onto continued pages (R-MRG-2); read from its first page up to the next family.
function letterPages(pages:Page[],name:string){
 const start=pages.findIndex(page=>page.lines.some(line=>/^Route \d+ · Stop \d+[a-z]*$/.test(line.str))
   &&page.lines.some(line=>line.str===`Family Name: ${name}`));
 if(start<0)return [];
 const letter=[pages[start]];
 for(const page of pages.slice(start+1)){
   if(!page.lines.some(line=>/^Route \d+ · Stop \d+[a-z]* \(continued\)$/.test(line.str)))break;
   letter.push(page);
 }
 return letter;
}
const familyOf=(name:string)=>{const f=byName[name];assert.ok(f,`Unknown family on a route: ${name}`);return f;};
function stopLabels(names:string[]) {
 const buildings=names.map(name=>{const f=familyOf(name);return [f.house,f.ordinal,f.street,f.suffix,f.zip].join(' ');});
 const visits=[...new Set(buildings)];
 return buildings.map((key,i)=>{
  const shared=buildings.filter(other=>other===key).length>1;
  const earlier=buildings.slice(0,i).filter(other=>other===key).length;
  return String(visits.indexOf(key)+1)+(shared?String.fromCharCode(97+earlier):'');
 });
}

describe('Feature 1: imported sign-ups become delivery routes',()=>{
 before(async()=>{writeFileSync(path.join(RUN_DIR,'signups-2025-shaped.csv'),csv());await $('h1').waitForDisplayed({timeout:60000});mocks=await installMocks();});
 it('creates an encrypted season file',async()=>{await seasonAction('New season…');await dialogText('Start a new season');await newPassphrase(PASSPHRASE);await click('Choose where to save it');await toast(/Encrypted season created/);await noError();assert.match(await $('.save-state').getText(),/Encrypted/);assert.ok(existsSync(SEASON_PATH),`season file missing at ${SEASON_PATH}`);await shot('season-created');});
 it('imports the 2025-shaped export and shows what will change',async()=>{await importCsv(csv());const text=await dialogText('Review your import');for(const expected of ['10 new families','2 children’s uploads to download'])assert.ok(text.includes(expected),`import preview is missing "${expected}": ${text.slice(0,400)}`);assert.ok(!/\b0 changed|\b0 missing/.test(text),'zero badges are left out of the preview');assert.ok(!/proposed flags/.test(text),'proposed flags are off by default, so the preview never mentions them');await shot('import-preview');await click('Accept import');await toast(/Children’s uploads \(letters and drawings\): 1 converted, 1 need a hand.*0 failed/,60000);await noError();await mocks.fetch.update();assert.deepEqual([...new Set(mocks.fetch.mock.calls.map(c=>(c[0] as {url:string}).url))],[UPLOAD_URL],'only the Airtable drawing is downloaded (a retry may fetch it twice); the Google Docs link is never fetched');await nav('Families');const t=await pageText();for(const f of families)assert.ok(t.includes(f.name),`${f.name} missing from Families`);assert.ok(!/\bNone\b/.test(t),'placeholder "None" leaked into the Families grid');await shot('families');});
 it('geocodes, then resolves the miss and the out-of-area family',async()=>{await nav('Address review');await lookupDone();await mocks.census.update();assert.equal(mocks.census.mock.calls.length,1,'one Census batch request');assert.equal((mocks.census.mock.calls[0][0] as {rows:unknown[]}).rows.length,10);const rows=(mocks.census.mock.calls[0][0] as {rows:Record<string,string>[]}).rows;const sent=JSON.stringify(rows);for(const f of families)assert.ok(!sent.includes(f.name)&&!sent.includes(`family${f.id}@`)&&!sent.includes(f.kids[0].name),'only addresses go to the geocoder: no names or emails');assert.deepEqual(Object.keys(rows[0]).sort(),['city','id','state','street','zip'],'geocoder rows carry no unit, phone or name');assert.equal(rows.find(r=>r.id==='26002')!.street,'200 E Colorado Blvd','unit 4B is not part of the geocoded street');
  await openTab('Out of area');assert.ok((await pageText()).includes(`#${OUT_OF_AREA}`));await click('Special delivery');await browser.waitUntil(async()=>await tabCount('Out of area')===0,{timeoutMsg:'the family did not move to special delivery (did a reason dialog appear before anything was printed?)'});assert.equal(await reasonAsked(),false,'nothing is printed yet, so special delivery asks for no reason before printing');
  await openTab('Addresses');assert.ok((await pageText()).includes(`#${GEOCODER_MISS}`));await click('Accept suggestion');await $('//*[contains(text(),"Every address confirmed")]').waitForExist();
  await noError();await shot('address-review-clear');});
 it('adds two Santa teams',async()=>{await nav('Teams');for(const [name,lead,phone,es] of [['Team Rudolph','Robin Lead','(626) 555-0101',false],['Team Comet','Casey Lead','(626) 555-0102',true]] as const){await click('Add team');await dialogText('Santa team');await fill('Team name',name);await fill('Team lead',lead);await fill('Lead phone',phone);if(es)await $('//label[contains(.,"Spanish-speaking team member")]/input').click();await click('Save team');await $('[role="dialog"]').waitForExist({reverse:true});}const t=await pageText();assert.ok(t.includes('Team Rudolph')&&t.includes('Team Comet'));});
 // Phase 3: the import is trusted. Only the letter submitted online (a Google Doc the app can't show) needs a look.
 it('asks only about the letters it flags',async()=>{const flagged=families.flatMap(f=>f.kids.filter(k=>k.upload===GDOC_URL)).length;await nav('Letter review');await lookTab(flagged);let looked=0;while(!(await $('//*[contains(text(),"Nothing to look at")]').isExisting())){await click('Looks good · next');looked++;assert.ok(looked<=25,'the letters to look at did not drain');}assert.equal(looked,flagged,'only the flagged letters needed a look');await lookTab(0);await noError();});
 it('plans two balanced routes with every home family on one',async()=>{await nav('Route planner');await setInput($('input[aria-label="Standard routes"]'),'2');assert.equal(await $('input[aria-label="Standard routes"]').getValue(),'2');await plan();await toast(/2 routes planned/);await noError();const cards=await $$('.route-card');assert.equal(cards.length,2);
  await browser.waitUntil(()=>browser.execute(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('.street-layer');
    if(!canvas||!canvas.width||!canvas.height||document.querySelector('.route-map image'))return false;
    const rgba=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data;
    return new Set(new Uint32Array(rgba.buffer)).size>8;
  }),{timeoutMsg:'the local streets render without any tile download'});await browser.pause(300);
  await readRoutes();assert.deepEqual(Object.keys(routes),['Route 02','Route 03']);const routed=Object.values(routes).flat();assert.deepEqual([...routed].sort(),homeFamilies.map(f=>f.name).sort(),'each home family is routed exactly once');assert.ok(!routed.includes(byName['Ginkgo Test'].name),'the out-of-area family is handled separately');const sameBuilding=Object.values(routes).find(r=>r.includes('Birch Test'));assert.ok(sameBuilding?.includes('Cedar Test'),'the two units at 200 E Colorado Blvd share a route');const planner=await pageText();assert.equal(await unroutedCount(),0,'every home delivery is on a route');for(const card of cards)assert.match(await card.getText(),/Team (Rudolph|Comet)/,'every route has a team');writeFileSync(path.join(RUN_DIR,'routes.json'),JSON.stringify(routes,null,2));await shot('routes');await $('.route-load summary').click();assert.match(await $('.route-load').getText(),/\d+ stops? · \d+ bags?[\s\S]*\d+ famil(y|ies)/,'route details name stops and families separately');});
 it('keeps the routes in the encrypted file across a lock and reopen',async()=>{await $('button.avatar').click();await click('Lock now');await toast(/Season locked/);// read only once locked: Windows file locks block any other reader while the season is open
 const bytes=readFileSync(SEASON_PATH);assert.ok(!bytes.subarray(0,16).toString().startsWith('SQLite format 3'),'season file is not plain SQLite');for(const f of families)assert.equal(bytes.indexOf(Buffer.from(f.name)),-1,`${f.name} appears in plaintext on disk`);await queueOpen(SEASON_PATH);await seasonAction('Open season…');await dialogText('Unlock your season');await newPassphrase(PASSPHRASE);await click('Open season');await toast(/Encrypted season open/);await nav('Route planner');const before=JSON.stringify(routes);await readRoutes();assert.equal(JSON.stringify(routes),before,'routes and stop order survive reopening');});
});
describe('Feature 2: sign-ups merged with routes into letters and labels',()=>{
 let pages:Page[]=[];
 before(async()=>{await nav('Mail merge');const t=await pageText();assert.ok(t.includes('Ready to print'),`Check before printing should pass: ${t.slice(0,600)}`);await click('Print all routes…');await toast(/2 route packets saved in one PDF/,60000);await noError();pages=await readPdf(newestPdf());});
 it('prints one letter for every routed family, in route and stop order',async()=>{const starts=pages.map(p=>({p,m:p.text.match(/Route (\d+) · Stop (\d+[a-z]*)\b(?! \(continued\))/)})).filter(x=>x.m);const printed=starts.map(x=>{const name=x.p.text.match(/Family Name: (.+?) Address/)?.[1];return {route:`Route ${x.m![1]}`,stop:x.m![2],name}});const expected=Object.entries(routes).flatMap(([label,names])=>stopLabels(names).map((stop,i)=>({route:label,stop,name:names[i]})));assert.deepEqual(printed,expected);});
 it('follows the 2025 letter template: fields, order and one gift row per child',async()=>{for(const f of homeFamilies){const pgs=letterPages(pages,f.name);assert.ok(pgs.length,`no letter page for ${f.name}`);assert.ok(pgs.length<=3,`${f.name}: more than 3 pages`);for(const c of pgs.slice(1))assert.match(c.text,/Route \d+ · Stop \d+[a-z]* \(continued\)/,`${f.name}: overflow page lacks the continued header`);const t=pgs.map(p=>p.text).join(' ');const order=['Rudolph Route:','Family Name:','Address','Phone Number:','Child Name','Child Age','Gender','1st Choice','2nd Choice','Letters:'].map(k=>t.indexOf(k));assert.ok(order.every(i=>i>=0),`${f.name}: missing a golden field (${order})`);assert.deepEqual([...order].sort((a,b)=>a-b),order,`${f.name}: golden field order changed`);for(const k of f.kids){assert.ok(t.includes(k.name),`${f.name}: ${k.name} missing from gift table`);assert.equal(t.split(k.name).length-1>=2,true,`${f.name}: ${k.name} needs a gift row and a letter heading`);if(k.letter)assert.ok(t.includes(k.letter.slice(0,40)),`${f.name}: letter text missing for ${k.name}`);}assert.ok(t.includes(`Phone Number: (626) 555-${f.id.slice(-4)}`));if(f.gate)assert.ok(t.includes('Gate Code or Other Notes')&&t.includes(f.gate),`${f.name}: gate code missing`);if(f.unit)assert.ok(t.includes(`Unit ${f.unit}`),`${f.name}: unit missing`);}});
 it('prints the family information and separate Santa note on the route letter',()=>{
   const text=letterPages(pages,'Alder Test').map(p=>p.text).join(' ');
   assert.match(text,/Notes from the parent We have a friendly dog.*Notes for Santa Ask about the recital/);
 });
 // RELEASE-UX-PLAN item 1: the team's English translation prints under the Spanish letter.
 it('prints the English translation under a translated letter',async()=>{const text=letterPages(pages,'Ironwood Test').map(p=>p.text).join(' ').replace(/\s+/g,' ');assert.ok(text.includes('Querido Santa, me llamo Quin'),'the original Spanish letter prints');const at=text.indexOf('English translation');assert.ok(at>text.indexOf('Querido Santa'),`"English translation" follows the original: ${text.slice(0,800)}`);assert.ok(text.includes(QUIN_TRANSLATION),'the translated text prints');assert.ok(!letterPages(pages,'Alder Test').map(p=>p.text).join(' ').includes('English translation'),'a letter with no translation prints no heading');});
 it('places drawings and never prints placeholders, raw links or emoji boxes',async()=>{const alder=letterPages(pages,'Alder Test');assert.ok(alder.reduce((n,p)=>n+p.images,0)>=1,'the downloaded drawing is on the Alder letter page');const hazel=letterPages(pages,'Hazel Test').map(p=>p.text).join(' ');assert.ok(hazel.includes('Letter submitted online — ask the coordinator'),'Google Docs upload prints the placeholder');const all=pages.map(p=>p.text).join(' ');assert.ok(!/\bNone\b|\bnull\b|\bundefined\b/.test(all),'placeholder text printed');assert.ok(!/airtableusercontent|docs\.google\.com/.test(all),'raw upload link printed');assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(all),'emoji should be stripped for the print font');assert.ok(all.includes('Art Supplies'));});
 it('prints a bag label per bag with Route – Stop, Entry ID and Family Name on Avery 5163 geometry',async()=>{const labels=pages.flatMap(p=>p.lines.filter(l=>/^Route \d+ – Stop \d+[a-z]*$/.test(l.str)).map(l=>({...l,page:p})));assert.equal(labels.length,homeFamilies.reduce((n,f)=>n+bags(f.kids.length),0));for(const l of labels){assert.ok([23.2,324.7].some(x=>Math.abs(l.x-x)<0.6),`label column x=${l.x}`);assert.ok([730,586,442,298,154].some(y=>Math.abs(l.y-y)<0.6),`label row y=${l.y}`);}const text=pages.filter(p=>p.lines.some(l=>/^Route \d+ – Stop/.test(l.str))).map(p=>p.text).join(' ');for(const f of homeFamilies)assert.ok(text.includes(`Entry ID: ${f.id.slice(2)}`)&&text.includes(`Family Name: ${f.name}`),`${f.name}: label fields`);assert.ok(text.includes('Bag 2 of 2'),'the four-child family gets two bags');assert.ok(text.includes('200 E Colorado Blvd'),'street address prints on labels by default');
  const pair=Object.entries(routes).find(([,names])=>names.includes('Birch Test'))!;
  const routeNumber=Number(pair[0].split(' ')[1]);
  for(const name of ['Birch Test','Cedar Test']) {
   const stop=stopLabels(pair[1])[pair[1].indexOf(name)];
   assert.ok(labels.some(l=>l.str===`Route ${routeNumber} – Stop ${stop}`));
  }});
});
describe('Feature 3: a team packet a Santa team can use',()=>{
 let pages:Page[]=[];const route='Route 02';
 const card=()=>mergeCard(route);
 before(async()=>{await mergeRoute(route);
   await $('//summary[normalize-space()="Print options"]').click();
   const packing=$('//label[contains(.,"Include packing manifest")]/input');
   assert.equal(await packing.isSelected(),false);
   await packing.click();
   await $('//summary[normalize-space()="Print options"]').click();
   await click('Print full route packet…');await toast(/Route 02 v2 saved/,60000);pages=await readPdf(newestPdf());});
 it('opens with a cover a team lead can act on',async()=>{const c=pages[0].text;const names=routes[route];for(const expected of [route,'Lead','North Pole: 150 N Madison Ave',`stops (${names.length} families)`,'children','bags','Shred'])assert.ok(c.includes(expected),`cover is missing "${expected}"`);assert.ok(pages[0].images>=2,'cover has the route map and at least one QR code');assert.ok(pages[0].links.length>=1);for(const url of pages[0].links){assert.match(url,/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1/);assert.ok((new URL(url).searchParams.get('waypoints')?.split('|').length??0)<=9);for(const n of names)assert.ok(!decodeURIComponent(url).includes(n),'navigation links carry addresses only');}});
 it('runs cover → route sheet → labels → packing manifest → letters, stamped on every page',async()=>{const at=(re:RegExp)=>pages.findIndex(p=>re.test(p.text));const idx=[0,at(/Route 02 · Route sheet/),at(/Route 2 – Stop 1/),at(/Packing manifest/),at(/Route 02 · Stop 1a?\b(?! \(continued\))/)];assert.ok(idx.every(i=>i>=0),`a section is missing: ${idx}`);assert.deepEqual([...idx].sort((a,b)=>a-b),idx,'sections out of order');pages.forEach((p,i)=>{assert.ok(p.text.includes('Route 02 · v2'),`page ${i+1} lacks the version stamp`);assert.ok(p.text.includes(`Page ${i+1} of ${pages.length}`));});});
 it('lists every stop’s address, unit and gate code on the route sheet, and loads the truck last-stop-first',async()=>{const sheet=pagesWith(pages,'Route 02 · Route sheet')[0].text;const names=routes[route];for(const n of names){const f=familyOf(n);assert.ok(sheet.includes(n)&&sheet.includes(`#${f.id.slice(2)}`));assert.ok(sheet.includes(`${f.house} ${f.ordinal?f.ordinal+' ':''}${f.street}`),`${n}: street missing on sheet`);if(f.unit)assert.ok(sheet.includes(`Unit ${f.unit}`));if(f.gate)assert.ok(sheet.includes(f.gate));}const manifest=pagesWith(pages,'Packing manifest')[0].text;const order=names.map(n=>manifest.indexOf(`#${familyOf(n).id.slice(2)}`));assert.deepEqual([...order].sort((a,b)=>b-a),order,'manifest is in reverse stop order');});
 it('flags the packet after a late change and reprints only the changed pages',async()=>{assert.match(await (await card()).getText(),/Up to date/);const first=familyOf(routes[route][0]);await nav('Families');await $(`//tr[.//strong[normalize-space()="${first.name}"]]`).click();await dialogText(`${first.name} · #${first.id}`);await fill('Gate code / access notes','New gate code 4455');await click('Save family');assert.ok(await reasonIfAsked('address_fix'),'a change after printing requires a reason');await nav('Mail merge');assert.match(await (await card()).getText(),/Needs reprint/);const call=await pageText();assert.ok(call.includes('Call these teams')&&call.includes(`#${first.id} ${first.name}: access changed`),'call list names the change');await mergeRoute(route);await (await $('.merge-route-head').$('.//button[contains(.,"Print changed pages")]')).click();await toast(/Replacement pages for Route 02 saved/,60000);const rep=await readPdf(newestPdf());const letters=rep.filter(p=>/Route 02 · Stop \d+[a-z]*\b(?! \(continued\))/.test(p.text));assert.equal(letters.length,1,'only the changed family’s letter is reprinted');assert.ok(letters[0].text.includes(`Family Name: ${first.name}`)&&letters[0].text.includes('New gate code 4455'));assert.ok(rep[0].text.includes('replacement pages')||rep.some(p=>p.text.includes('replacement pages')));assert.match(await (await card()).getText(),/Up to date/);await nav('Change log');assert.ok((await pageText()).includes('address fix'));await shot('packet-reprinted');});
 it('keeps street addresses on compact Avery 5160 labels',async()=>{
 await nav('Mail merge');
 await (await $('//summary[normalize-space()="Print options"]')).click();
 await choose(field('Bag labels'),'5160');
 await dialogText('Leave a note for the next person');
 assert.ok(await reasonIfAsked('other:Use the compact label sheet'));
 await click('Print all routes…');
 await toast(/2 route packets saved in one PDF/,60000);
 const pages=await readPdf(newestPdf());
 const labels=pages.filter(p=>p.lines.some(l=>/^Route \d+ – Stop \d+[a-z]*$/.test(l.str)));
 const text=labels.map(p=>p.text).join(' ');
 assert.match(text,/Address: 200 E Colorado Blvd, Unit 4B/);
 assert.match(text,/Address: 1200 Mission St/);
 for(const l of labels.flatMap(p=>p.lines.filter(l=>l.str.startsWith('Address:'))))assert.ok(l.y>30);
 });
});
after(async()=>{console.log(`\nE2E evidence: ${RUN_DIR}\n`);});
