import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import Papa from 'papaparse';
import {csv,families} from '../support/fixture';
import {click,nav,toast,noError,dialogText,clickIn,pageText,newestPdf,setInput,importCsv,installMocks,fill,choose,reasonIfAsked,plan,button,shot,setE2e,mergeRoute,turnOn} from '../support/app';
import {createSeason,lookAtFlagged,readRoutes} from '../support/season';
import {readPdf} from '../support/pdf';
// The bugs the Nov 28 real-data run found, as a coordinator meets them. Synthetic sign-ups shaped like the 2026 form:
// a child with no letter (26004), no ZIP (26010), the same sign-up twice (26002 and 26011), and two families who asked for
// the pickup event, one of them not ready in Airtable (26012, 26013).
const AWAY='We are not able to have Santa visit our home on December 24 because we are experiencing a hardship or a difficult time';
const HOME='We are able to participate in the traditional visit from Santa to our home on December 24';
function signUps(){
 const rows=Papa.parse<Record<string,string>>(csv().replace(/^﻿/,''),{header:true,skipEmptyLines:true}).data.filter(r=>!['26006','26007'].includes(r['Entry ID']));
 const by=(id:string)=>rows.find(r=>r['Entry ID']===id)!;
 const copy=(id:string,as:string,over:Record<string,string>)=>rows.push({...by(id),'Entry ID':as,'Contact Email':`family${as}@example.invalid`,...over});
 by('26004')['Child #1: Letter to Santa']='';by('26010')['Zip Code']='';
 copy('26002','26011',{});
 // As in the real export, families who can't take a visit left the address blank.
 const blank={'Full Address':'','House Number':'','Ordinal':'','Street Name':'','Suffix':'','Apartment/Unit':'','Zip Code':''};
 copy('26009','26012',{...blank,'Family Name':'Willow Test','Pick-Up Event?':AWAY,'Status':'Issue, Investigating'});
 copy('26009','26013',{...blank,'Family Name':'Yew Test','Pick-Up Event?':AWAY,'Status':'Checked'});
 const fields=[...Object.keys(rows[0]),'Pick-Up Event?'];
 return '﻿'+Papa.unparse({fields,data:rows.map(r=>fields.map(f=>f==='Pick-Up Event?'?r[f]??HOME:r[f]??''))});
}
const sheet=(n:number)=>Papa.unparse(Array.from({length:n},(_,i)=>({Team:`Team ${i+1}`,Lead:`Lead ${i+1}`,Phone:`(626) 555-010${i}`,Spanish:i?'No':'Yes'})));
const TEAM_FILE='.planner-actions input[type=file]';
const printStep=async()=>(await $('//nav[@aria-label="Season workflow"]//button[.//strong[normalize-space(.)="Mail merge"]]').getText()).replace(/\s+/g,' ');
const reviewRow=(id:string)=>$(`//button[contains(@class,"review-row")][contains(.,"#${id}")]`);
async function printRoute(route:string){
 await mergeRoute(route);
 const b=await $('.merge-route-head').$('.//button[normalize-space(.)="Print full route packet…"]');
 await b.waitForEnabled({timeout:10000,timeoutMsg:`${route} can't print: ${await $('.merge-route-head').getText()}`});
 await b.click();await toast(new RegExp(`${route} v\\d+ saved`),60000);
 return (await readPdf(newestPdf())).map(p=>p.text).join(' ').replace(/\s+/g,' ');
}
describe('What the real-data run found (Nov 28)',()=>{
 let mocks:Awaited<ReturnType<typeof installMocks>>;
 before(async()=>{
  await $('h1').waitForDisplayed({timeout:60000});mocks=await installMocks();
  // The second sign-up has the first one's address, so the map finds it too.
  const census=Object.fromEntries(families.filter(f=>f.geo.census).map(f=>[f.id,f.geo.census!]));await setE2e({census:{...census,'26011':census['26002']}});await createSeason();
  await importCsv(signUps());await dialogText('Review your import');await click('Accept import');await toast(/Children’s uploads \(letters and drawings\): 1 converted/,60000);await noError();
 });
 it('prints the ready pickups before route planning, excluding held families and home deliveries',async()=>{
  await nav('Mail merge');
  const print=await button('Print pickup packet · 1 family…');
  await print.waitForDisplayed();
  assert.equal(await (await button('Print all routes…')).isExisting(),false);
  const preview=await $$('.merge-preview .merge-page');
  assert.equal(preview.length,1);
  assert.match(await preview[0].getText(),/#013/);
  assert.match(await $('.merge-route-head').getText(),/#012 Willow Test is excluded/);
  await shot('pickup-before-routes');
  await print.click();
  await toast(/Pickup packet saved/);
  const pages=await readPdf(newestPdf());
  assert.match(pages[0].text,/Pickup event · Check-in/);
  assert.match(pages[0].text,/Not in this packet/);
  assert.match(pages.at(-1)!.text,/Pickup – #013/);
  assert.doesNotMatch(pages.map(p=>p.text).join(' '),/Pickup – #012|Alder Test|26013/);
 });
 it('a family with no ZIP: Pin is right says what is still missing, and there is one edit button',async()=>{
  await nav('Address review');await reviewRow('26010').waitForExist({timeout:30000});await reviewRow('26010').click();
  assert.equal((await $$('//button[normalize-space()="Fix the address" or normalize-space()="Edit address" or normalize-space()="Edit family address"]')).length,1);
  await fill('Latitude','34.19');await fill('Longitude','-118.12');await click('Pin is right');await toast(/still needs a ZIP code/,8000);
  assert.match(await reviewRow('26010').getText(),/Needs a ZIP code/);
 });
 it('families who asked for pickup are pickup from the start, and never wait in Address review',async()=>{
  await nav('Address review');const t=await pageText();assert.ok(!t.includes('#26012')&&!t.includes('#26013'),t.slice(0,400));
  await nav('Families');await choose($('select[aria-label="Filter families"]'),'pickup');assert.match(await $('.table-foot').getText(),/^2 families/);await choose($('select[aria-label="Filter families"]'),'all');
 });
 it('a smaller team sheet asks whether to remove the teams it leaves out',async()=>{
  await nav('Teams');await importCsv(sheet(3),'teams-3.csv',TEAM_FILE);await $('//*[contains(text(),"Team 3")]').waitForExist();
  await importCsv(sheet(2),'teams-2.csv',TEAM_FILE);
  const text=await dialogText('Remove teams that aren’t in this sheet?');assert.match(text,/1 team isn’t in teams-2\.csv: Team 3/);
  await clickIn('Remove teams that aren’t in this sheet?','Remove 1 team');await toast(/1 team removed/);
  assert.equal(await $('//*[contains(text(),"Team 3")]').isExisting(),false);
 });
 it('the first plan says how many families were routed, not how many changed route',async()=>{
  await nav('Route planner');await setInput($('input[aria-label="Standard routes"]'),'2');await plan();await toast(/2 routes planned\..* \d+ families routed\./);await noError();
 });
 it('a child with no letter isn’t in the list to look at, and has a tab',async()=>{
  await lookAtFlagged();await click('No letter (1)');
  assert.match(await $('.cleanup-grid').getText(),/This child sent no letter or drawing/);assert.match(await $('.look-status').getText(),/No letter/);
 });
 it('says when no North Pole phone is set',async()=>{
  await nav('Mail merge');assert.match(await pageText(),/No North Pole phone is set/);assert.doesNotMatch(await pageText(),/Coordinator holds/,'the extra printouts wait behind Settings ▸ Advanced');
 });
 it('the missing ZIP keeps the family visible before and after printing each route',async()=>{
  const pdf=await printRoute('Route 02');assert.match(pdf,/Road map (?:© )?OpenStreetMap contributors · NP = North Pole/,'the map’s caption is text below it, where no stop can cover it');const t=await printStep();assert.match(t,/1 family without a route/);assert.ok(!t.includes('All printed'),t);
 });
 it('the empty letter prints the neutral line, and nothing says the coordinator is holding it',async()=>{
  const first=(await readPdf(newestPdf())).map(p=>p.text).join(' ');const all=`${first} ${await printRoute('Route 03')}`.replace(/\s+/g,' ');
  assert.ok(all.includes('No letter this year.'),'the neutral line prints');assert.ok(!all.includes('Letter held by coordinator'));
  assert.match(await printStep(),/1 family without a route/);
 });
 it('cancelling a printed family from Duplicates takes them off the route and asks for a reprint',async()=>{
  await nav('Route planner');assert.equal(Object.values(await readRoutes()).flat().filter(n=>n==='Birch Test').length,2,'both sign-ups are on a route');
  await nav('Address review');await click('Duplicates (1 group)');
  await (await $('//div[contains(@class,"dup-row")][contains(.,"#26011")]//button[normalize-space(.)="Cancel this one"]')).click();
  await reasonIfAsked('duplicate');await $('//button[contains(.,"Duplicates (0 groups)")]').waitForExist();
  assert.match(await printStep(),/1 family without a route/);
  await nav('Mail merge');const t=await pageText();assert.match(t,/Call these teams/);assert.match(t,/Removed: #26011/);
  const row=await $('.scenario-row[role="group"]');
  const label=await row.getAttribute('aria-label');
  await row.$('.//button[normalize-space(.)="Print full route packet…"]').click();
  await toast(new RegExp(label+' v[0-9]+ saved'),60000);
  const pages=await readPdf(newestPdf());
  assert.ok(pages.every(p=>p.text.includes(label+' · v')));
  assert.ok(pages.some(p=>p.text.includes('Family Name:')));
  assert.ok(pages.every(p=>!p.text.includes('replacement pages')));
  assert.match(await printStep(),/1 family without a route/);
 });
 it('the pickup packet prints the ready family and says, next to the button, who was left out and why',async()=>{
  await mergeRoute('Pickup event');assert.match(await $('.merge-route-head').getText(),/1 family ready to print · 1 family on hold/);const before=newestPdf();await click('Print pickup packet…');
  await browser.waitUntil(()=>newestPdf()!==before,{timeout:30000,timeoutMsg:'the pickup packet was not written'});
  const note=await $('p.inline-warning[role="status"]');await note.waitForExist();assert.match(await note.getText(),/1 family isn’t in this packet yet: #012 Not ready in Airtable: Status “Issue, Investigating”/);
  const pdf=(await readPdf(newestPdf())).map(p=>p.text).join(' ');assert.ok(pdf.includes('Yew Test'));assert.match(pdf,/Not in this packet \(1\)/);
 });
 it('an error from a button far down the page is on screen, below the top bar',async()=>{
  await nav('Mail merge');await mocks.save.mockImplementation(()=>{throw new Error('Synthetic: the disk is full')});
  await browser.execute(()=>{document.querySelector('main')!.style.minHeight='4000px';});
  await $('//summary[normalize-space()="Print options"]').click();
  await (await button('Alignment test page')).click();
  const banner=await $('.error-banner');await banner.waitForExist();assert.match(await banner.getText(),/disk is full/);
  const at=await browser.execute(()=>{window.scrollTo(0,1800);const b=document.querySelector('.error-banner')!.getBoundingClientRect(),bar=document.querySelector('.topbar')!.getBoundingClientRect();return {scrolled:window.scrollY,top:b.top,bottom:b.bottom,bar:bar.bottom,height:window.innerHeight,shown:!!document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest('.error-banner')};});
  await shot('error-banner');
  assert.ok(at.scrolled>500,`the page scrolled: ${JSON.stringify(at)}`);assert.ok(at.top>=at.bar-1&&at.bottom<=at.height&&at.shown,`the banner is on screen: ${JSON.stringify(at)}`);
 });
});
