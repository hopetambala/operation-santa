// The Import page after the S01 screen recording (Dec 3, Hope): what the recording called out, one test each.
import React from 'react';
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {ImportStatus,FourSteps,importJob} from './welcome';

const src=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');
const nothing=()=>{};
const html=(el:React.ReactElement)=>renderToStaticMarkup(el);
const none={addresses:0,dupGroups:0,outOfArea:0};

describe('Import status: Go to Routes leads, the check names its job',()=>{
 it('once anything can be planned, Go to Routes is the primary button and the check is secondary',()=>{
  const h=html(<ImportStatus work={{...none,addresses:5}} homes={342} ready={337} onRoutes={nothing} onReview={nothing}/>);
  expect(h).toMatch(/class="btn primary"[^>]*>Go to Routes/);
  expect(h).toMatch(/class="btn"[^>]*>Confirm 5 addresses/);
  expect(h).not.toMatch(/Review \d+ famil/);
 });
 it('once routes are planned, families still waiting on Import are the next job, so the check leads (UX review)',()=>{
  const h=html(<ImportStatus work={{...none,addresses:5}} homes={90} ready={85} planned onRoutes={nothing} onReview={nothing}/>);
  expect(h).toMatch(/class="btn primary"[^>]*>Confirm 5 addresses/);expect(h).toMatch(/class="btn"[^>]*>Go to Routes/);
 });
 it('says the count once: with one kind of work the button names it and the line doesn’t repeat it',()=>{
  expect(importJob({addresses:5,dupGroups:0,outOfArea:0}).left).toBe('');
 });
 it('with nothing on the map yet, the check is the primary button',()=>{
  const h=html(<ImportStatus work={{...none,addresses:3}} homes={3} ready={0} onRoutes={nothing} onReview={nothing}/>);
  expect(h).toMatch(/class="btn primary"[^>]*>Confirm 3 addresses/);
 });
 it('names the first job and lists what is left, each count with its unit',()=>{
  expect(importJob({addresses:5,dupGroups:7,outOfArea:0})).toEqual({button:'Confirm 5 addresses',left:'Still to check: 5 addresses, 7 possible duplicates.'});
  expect(importJob({addresses:0,dupGroups:1,outOfArea:0}).button).toBe('Check 1 possible duplicate');
  expect(importJob({addresses:0,dupGroups:0,outOfArea:2}).button).toBe('Check 2 out-of-area families');
 });
 it('with nothing left, says step 1 is done and offers only Go to Routes',()=>{
  const h=html(<ImportStatus work={none} homes={342} ready={342} onRoutes={nothing} onReview={nothing}/>);
  expect(h).toMatch(/Step 1 is done/);expect(h.match(/class="btn/g)).toHaveLength(1);
 });
});

describe('How the four steps work floats instead of sitting in the page',()=>{
 it('is a labelled side panel, not a dialog, with one quiet Got it, so the page keeps one primary action',()=>{
  const h=html(<FourSteps onDone={nothing}/>);
  // E2E (and VoiceOver) treat role="dialog" as a sheet: a floating help panel isn't one.
  expect(h).toMatch(/^<aside class="four-steps" aria-labelledby="four-steps-title"/);expect(h).not.toMatch(/role="dialog"/);
  expect(h).toMatch(/class="btn"[^>]*>Got it/);expect(h).not.toMatch(/btn primary/);
 });
 it('comes last in the window and only over Families, so Tab order matches the screen and it never covers Address review’s buttons',()=>{
  const main=src('./main.tsx');const at=main.indexOf('<FourSteps');
  expect(at).toBeGreaterThan(main.indexOf('</main>'));expect(main.slice(at-120,at)).toMatch(/page==='Families'/);
  expect(src('./welcome.tsx')).toMatch(/done\.current\?\.focus\(\)/);
 });
 it('is fixed to the bottom right, not a card in the layout',()=>{
  const css=src('./styles.css');const rule=css.match(/\.four-steps \{ position: fixed;[^}]*\}/)?.[0]??'';
  expect(rule).toMatch(/right:/);expect(rule).toMatch(/bottom:/);
  expect(css).not.toMatch(/\.four-steps, \.import-start/);
 });
});

describe('Family sheet: simpler, and nothing cut off',()=>{
 const main=src('./main.tsx');
 it('has no flag checkboxes: flags come from Airtable',()=>{
  const sheet=main.slice(main.indexOf('function FamilyModal'));
  expect(sheet).not.toMatch(/flag-grid|More flags|flagList\.(filter|map)/);
 });
 it('folds the family’s own form answers under a disclosure',()=>{
  expect(main).toMatch(/<details className="family-answers"><summary>Family’s sign-up answers<\/summary>/);
 });
 it('gives each child field room: gender and the gift choices get half the card, and the full value shows on hover',()=>{
  expect(main).toMatch(/<div className="child-fields">/);expect(main).toMatch(/title=\{c\[k\]\|\|undefined\}/);
  const css=src('./styles.css');
  expect(css).toMatch(/\.child-fields > :nth-child\(3\), \.child-fields > :nth-child\(4\), \.child-fields > :nth-child\(5\) \{ grid-column: span 3; \}/);
 });
});

describe('Families table and tabs',()=>{
 it('the panel around the table clips without being a scroll container, so the header sticks to the window and leaves the first row alone',()=>{
  const css=src('./styles.css');expect(css).toMatch(/\.panel:has\(> \.family-table-wrap\) \{ overflow: clip; \}/);
  expect(css).toMatch(/\.family-table-wrap td \{ vertical-align: middle; \}/);
 });
 it('tabs are a segmented control: the selected segment is raised, with primary text',()=>{
  const css=src('./brand/components.css');
  expect(css).toMatch(/\.tabs button\.active, \.tabs button\.active:hover \{ background: var\(--tk-dlite-semantic-color-surface-base\); color: var\(--tk-dlite-semantic-color-text-primary\);/);
 });
});
