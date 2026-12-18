import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {families,OUT_OF_AREA} from '../support/fixture';
import {shot,click,nav,toast,noError,reasonAsked,dialogText,pageText,newestPdf,setInput,button,field,choose,plan,planButton,mergeRoute} from '../support/app';
import {routedSeason,readRoutes,selectRoute} from '../support/season';
import {checkRouteZoom} from '../support/map-zoom';
import {readPdf} from '../support/pdf';
// R-RTE-4 (locked routes), R-CHG-3 (freeze) and R-PRT-5 (pickup event packet).
const cards=async()=>(await $$('.route-card')).length;
describe('Planning tools and the pickup event',()=>{
 before(async()=>{await routedSeason({lookAtLetters:true});await nav('Route planner');});
 it('zooms to a house, retains a numbered stop and restores the fitted route',async()=>{await selectRoute('Route 01');await checkRouteZoom(shot);
   await selectRoute('Route 02');
   await click('Optimize stop order');
   await toast(/no clear time saving/);});
 it('keeps a locked route untouched through a rebalance',async()=>{await selectRoute('Route 01');await click('Lock');await button('Unlock').waitForExist();const before=(await readRoutes())['Route 01'];await setInput($('input[aria-label="Team count"]'),'2');await plan();await toast(/routes planned/);const after=await readRoutes();assert.deepEqual(after['Route 01'],before,'locked route kept its families and order');await selectRoute('Route 01');await click('Unlock');});
 it('freezes the plan: no re-solves, and edits ask no reason while nothing is printed',async()=>{await click('Freeze plan');await $('//*[contains(@class,"badge") and normalize-space()="Frozen"]').waitForExist();assert.equal(await (await planButton()).isExisting(),false,'no rebalance while frozen');assert.ok(await (await button('Insert new families')).isExisting(),'late families go in with Insert while frozen');const sameBuilding=['Birch Test','Cedar Test'];const names=(await readRoutes())['Route 02'];const k=names.findIndex((n,i)=>i>0&&!(sameBuilding.includes(n)&&sameBuilding.includes(names[i-1])));assert.ok(k>0,`Route 02 needs a movable stop: ${names}`);const mover=names[k];await selectRoute('Route 02');await (await $$('.stop .stop-family'))[k].click();await $(`button[aria-label="Move ${mover} earlier"]`).click();await browser.waitUntil(async()=>(await readRoutes())['Route 02'].indexOf(mover)<k,{timeoutMsg:`${mover} did not move earlier`});assert.equal(await reasonAsked(),false,'a frozen plan with nothing printed asks for no reason');await click('Unfreeze plan');await $('//*[contains(@class,"badge") and normalize-space()="Frozen"]').waitForExist({reverse:true});assert.ok(await (await planButton()).isExisting()&&!(await (await button('Insert new families')).isExisting()),'unfrozen: Rebalance is back and Insert is gone');assert.equal(await reasonAsked(),false,'unfreezing with nothing printed asks for no reason');await noError();});
 it('prints the pickup event packet for a family that requests pickup',async()=>{
  const pickup=families.find(f=>f.id===OUT_OF_AREA)!;
  await nav('Families');
  await $(`//tr[.//strong[normalize-space()="${pickup.name}"]]`).click();
  await dialogText(`${pickup.name} · #${pickup.id}`);
  await choose(field('Delivery'),'pickup');
  await choose(field('Pickup RSVP'),'waiting');
  await click('Save family');
  await $('[role="dialog"]').waitForExist({reverse:true});
  await mergeRoute('Pickup event');
  assert.ok((await $('.merge-bar').getText()).includes('#007'));
  await shot('pickup-preview');
  await click('Print pickup packet…');await toast(/Pickup packet saved \(\d+ pages\)/,60000);const pages=await readPdf(newestPdf());const all=pages.map(p=>p.text).join(' ');const checkin=pages[0].text;for(const expected of ['Pickup event · Check-in',pickup.name,`#${pickup.id.slice(2)}`,'waiting','SIGNATURE'])assert.ok(checkin.includes(expected),`check-in sheet missing "${expected}"`);assert.ok(all.includes(`Pickup · ${pickup.name}`)&&all.includes(`Family Name: ${pickup.name}`),'pickup letter page');assert.ok(all.includes(`Pickup – #${pickup.id.slice(2)}`),'pickup bag label');for(const f of families.filter(f=>f.id!==pickup.id))assert.ok(!all.includes(f.name),`${f.name} is a home delivery and must not be in the pickup packet`);});
 it('matches the pickup wish list to the short ID on the label',async()=>{
  await $('//nav[contains(@class,"workspace-sections")]/button[normalize-space(.)="Toy sorting"]').click();
  await choose(field('Batch'),'pickup');
  await $('article[aria-label="Wish list preview"]').waitForExist();
  assert.ok((await $('.merge-bar').getText()).includes('Pickup – #007'));
  await shot('pickup-wishes');
  await click('Save wish lists · 1 family…');
  await toast(/Wish lists saved/);
  const pages=await readPdf(newestPdf());
  assert.equal(pages.length,1);
  assert.match(pages[0].text,/Pickup – #007.*Pickup #007/);
  assert.doesNotMatch(pages[0].text,/26007|Ginkgo/);
 });
});
