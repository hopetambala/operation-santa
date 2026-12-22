import {browser,$} from '@wdio/globals';
import {readdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {nav,installMocks,click,RUN_DIR,shot} from '../support/app';

describe('Mail merge production folders',()=>{
 it('previews exceptions, remembers defaults and verifies the exported packing run on disk',async()=>{
  await $('h1').waitForDisplayed({timeout:60000});
  await installMocks();await browser.execute(()=>window.dispatchEvent(new CustomEvent('opsanta:practice',{detail:'production'})));await $('nav.step-bar').waitForDisplayed();await nav('Mail merge');await click('Production Run');
  await $('fieldset.production').waitForDisplayed();
  await $('//summary[contains(.,"outside packing")]').click();
  await shot('production-exceptions');
  await $('//summary[contains(.,"outside packing")]').click();
  await $('//summary[contains(.,"Distribution guide and print copies")]').click();
  await shot('production-guide-settings');
  await $('//summary[contains(.,"Distribution guide and print copies")]').click();
  const master=await $('//summary[contains(.,"Master Packing Control List.pdf")]');
  await master.click();
  await $('input[name="packingLead"]').setValue('Jordan Example');
  await shot('production-master');
  assert.match(await master.getText(),/Jordan Example/);
  await master.click();
  await click('Choose output folder…');
  await click('Save as defaults');
  const exportButton=await $('//button[starts-with(normalize-space(.),"Export ") and contains(.,"PDF")]');
  await exportButton.waitForEnabled();await exportButton.click();
  await browser.waitUntil(async()=> (await $('.production [role="status"]').getText()).includes('verified'),{timeout:140000,timeoutMsg:'Packing export did not finish'});
  const runs=readdirSync(RUN_DIR).filter(n=>n.startsWith('Production Run '));
  assert.equal(runs.length,1);
  const root=path.join(RUN_DIR,runs[0]);
  assert.deepEqual(readdirSync(root).sort(),['Committee','Master Packing Control List.pdf','Pickup Packets','Santa Routing Packets','Special Packing Packets','Standard Packing Packets']);
  const pdf=(name:string)=>assert.equal(readFileSync(path.join(root,name+'.pdf')).subarray(0,5).toString(),'%PDF-');
  pdf('Master Packing Control List');
  pdf('Committee/00 Print and Distribution Guide');
  for(const group of ['Pickup','Special Packing','Standard Packing'])pdf('Committee/QA/'+group+' QA');
  for(const folder of ['Pickup Packets/Packing','Standard Packing Packets','Special Packing Packets']){
   pdf(folder+'/Packing Control List');pdf(folder+'/Entry ID Stickers – Avery 5163');
  }
  pdf('Pickup Packets/Packing/Packing packets');
  for(const name of ['Pickup Bag Labels – Avery 5163','Pickup Santa Letters','Pickup Event Check-in and Signatures'])pdf('Pickup Packets/Event/'+name);
  for(const name of ['Special purchases','Toy tags','No toys'])pdf('Special Packing Packets/'+name);
  for(const level of [1,2,3])pdf('Standard Packing Packets/Priority '+level);
  pdf('Santa Routing Packets/Bag Labels/Delivery Bag Labels – Avery 5163');
  assert.equal(readdirSync(path.join(root,'Santa Routing Packets/Team Packets')).length,4);
  await shot('production-result');
  assert.equal(await $('.production button.primary').getText(),process.platform==='darwin'?'Show in Finder':'Show in folder');
  await click('Review 5 gift checks');
  await $('//details[@open]/summary[contains(.,"Committee follow-up")]').waitForDisplayed();
 });
});
