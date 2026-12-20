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
 it('zooms to a house, retains a numbered stop and restores the fitted route',async()=>{await selectRoute('Route 02');await checkRouteZoom(shot);
   await selectRoute('Route 03');
   await click('Optimize stop order');
   await toast(/no clear time saving/);});
 it('keeps a locked route untouched through a rebalance',async()=>{await selectRoute('Route 02');await click('Lock');await button('Unlock').waitForExist();const before=(await readRoutes())['Route 02'];await setInput($('input[aria-label="Team count"]'),'2');await plan();await toast(/routes planned/);const after=await readRoutes();assert.deepEqual(after['Route 02'],before,'locked route kept its families and order');await selectRoute('Route 02');await click('Unlock');});
 it('freezes the plan: no re-solves, and edits ask no reason while nothing is printed',async()=>{await click('Freeze plan');await $('//*[contains(@class,"badge") and normalize-space()="Frozen"]').waitForExist();assert.equal(await (await planButton()).isExisting(),false,'no rebalance while frozen');assert.ok(await (await button('Insert new families')).isExisting(),'late families go in with Insert while frozen');const sameBuilding=['Birch Test','Cedar Test'];const names=(await readRoutes())['Route 03'];const k=names.findIndex((n,i)=>i>0&&!(sameBuilding.includes(n)&&sameBuilding.includes(names[i-1])));assert.ok(k>0,`Route 03 needs a movable stop: ${names}`);const mover=names[k];await selectRoute('Route 03');await (await $$('.stop .stop-family'))[k].click();await $(`button[aria-label="Move ${mover} earlier"]`).click();await browser.waitUntil(async()=>(await readRoutes())['Route 03'].indexOf(mover)<k,{timeoutMsg:`${mover} did not move earlier`});assert.equal(await reasonAsked(),false,'a frozen plan with nothing printed asks for no reason');await click('Unfreeze plan');await $('//*[contains(@class,"badge") and normalize-space()="Frozen"]').waitForExist({reverse:true});assert.ok(await (await planButton()).isExisting()&&!(await (await button('Insert new families')).isExisting()),'unfrozen: Rebalance is back and Insert is gone');assert.equal(await reasonAsked(),false,'unfreezing with nothing printed asks for no reason');await noError();});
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
  assert.match(await $('.merge-gifts').getText(),/Nia/);
  await shot('pickup-wishes');
  await click('Save wish lists · 1 family…');
  await toast(/Wish lists saved/);
  const pages=await readPdf(newestPdf());
  assert.equal(pages.length,1);
  assert.match(pages[0].text,/Pickup – #007.*Pickup #007/);
  assert.doesNotMatch(pages[0].text,/26007|Ginkgo|Letter mentions/);
 });
 it('saves Day 2 letters before the wishes and keeps delivery details off every sheet',async()=>{
  await choose(field('Batch'),'assigned');
  const preview=$('article[aria-label="Wish list preview"]');
  await browser.waitUntil(async()=>(await preview.getText()).includes('Entry ID: 001'));
  const save='Save wish lists · 9 families…';
  await shot('day-two-preview');
  const text=await preview.getText();
  assert.match(text,/4 toys · 2 books · 2 stocking stuffers/);
  assert.match(text,/Pack two toys, a book and a stocking stuffer for each child/);
  assert.match(text,/Letters[\s\S]*Ava[\s\S]*Ben[\s\S]*Wish list[\s\S]*Ava[\s\S]*Ben/);
  assert.match(text,/Letters[\s\S]*paint set[\s\S]*Wish list/);
  assert.match(text,/We have a friendly dog/);
  assert.doesNotMatch(text,/Letter mentions|recital|Alder|Garfield|Gate code|555-0001/);
  await click(save);
  await toast(/Wish lists saved/);
  const pages=await readPdf(newestPdf());
  assert.match(pages[0].text,/Letters Ava .* Ben .*Wish list.*Done Ava .* Ben /);
  assert.match(pages[0].text,/Notes from the parent We have a friendly dog/);
  assert.doesNotMatch(pages[0].text,/Letter mentions|recital|Alder|Garfield/);
  assert.match(pages[0].text,/4 toys · 2 books · 2 stocking stuffers.*Pack two toys, a book and a stocking stuffer for each child/);
  assert.equal(pages.filter(p=>p.text.includes('Page 1 of ')).length,9);
  for(const p of pages){
    assert.match(p.text,/Entry ID: \d{3} · Page \d+ of \d+/);
    assert.doesNotMatch(p.text,/Family Name|Phone Number|Garfield|Alder Test|Gate code|Jaycee Notes|Rudolph Route|Eaton Status/);
    assert.equal(p.images,0);
  }
  assert.doesNotMatch(pages.find(p=>p.text.includes('soccer cleats'))!.text,/Soccer ball/);
  assert.match(pages.map(p=>p.text).join(' '),/English translation.*soccer cleats.*Querido Santa.*Wish list/);
 });
});
