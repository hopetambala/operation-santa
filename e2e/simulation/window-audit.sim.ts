import {browser,$,$$} from '@wdio/globals';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {RUN_DIR,practiceSeason,nav,shot} from '../support/app';
// Measures every screen of the practice season at Mac window sizes. Records only; asserts nothing.
const SIZES:[number,number][]=[[1000,600],[1023,768],[1100,760],[1280,800],[1440,940],[1728,1080],[2200,1200]];
const PAGES=['Address review','Families','Route planner','Teams','Letter cleanup','Print center','Settings','Change log'];
const measure=()=>browser.execute(()=>{
 const vis=(e:Element)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
 const name=(e:Element)=>`${e.tagName.toLowerCase()}${e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):''} "${(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,30)}"`;
 const all=[...document.querySelectorAll('header *, main *')].filter(vis);
 const w=document.documentElement.clientWidth;
 const cols=(s:string)=>{const e=document.querySelector(s);return e?getComputedStyle(e).gridTemplateColumns.split(' ').map(x=>Math.round(parseFloat(x))).join('/'):null;};
 const scrolls=(e:Element|null):boolean=>!!e&&(/(auto|scroll)/.test(getComputedStyle(e).overflowX)||scrolls(e.parentElement));
 const app=document.querySelector('.app')!.getBoundingClientRect(),bar=document.querySelector('.topbar')!.getBoundingClientRect();
 return {inner:[window.innerWidth,window.innerHeight],pageOverflowX:document.documentElement.scrollWidth-w,appWidth:Math.round(app.width),topbar:Math.round(bar.height),scrollHeight:document.documentElement.scrollHeight,
  split:cols('.split-view'),planner:cols('.planner-grid'),cleanup:cols('.cleanup-grid'),printGrid:cols('.print-grid'),
  offRight:all.filter(e=>e.getBoundingClientRect().right>w+1&&!scrolls(e)).slice(0,6).map(name),
  innerScroll:all.filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowX)&&e.scrollWidth>e.clientWidth+1).slice(0,5).map(e=>`${name(e)} +${e.scrollWidth-e.clientWidth}`),
  clipped:all.filter(e=>{const s=getComputedStyle(e);return s.overflowX==='hidden'&&e.scrollWidth>e.clientWidth+2;}).slice(0,6).map(e=>`${name(e)} +${e.scrollWidth-e.clientWidth}`),
  wrappedButtons:all.filter(e=>e.matches('button.btn')&&e.getBoundingClientRect().height>60).slice(0,6).map(name),
  smallTargets:[...new Set(all.filter(e=>e.matches('button,input:not([type=hidden]),select,a[href]')&&(e.getBoundingClientRect().height<28)).map(e=>`${e.tagName.toLowerCase()}.${(e as HTMLElement).className||(e as HTMLInputElement).type} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`))].slice(0,8),
  tinyText:[...new Set([...document.querySelectorAll('svg text')].filter(vis).map(e=>`${Math.round(e.getBoundingClientRect().height)}px "${e.textContent}"`))].slice(0,4)};
});
describe('Window audit',function(){this.timeout(15*60_000);
 it('measures',async()=>{
  await $('h1').waitForDisplayed({timeout:60000});await practiceSeason();const out:Record<string,unknown>={};
  for(const [w,h] of SIZES){await browser.setWindowSize(w,h);await browser.pause(500);
   for(const p of PAGES){await nav(p);await browser.pause(150);
    if(p==='Route planner'){const c=(await $$('.route-card'))[0];if(c&&await c.isExisting())await c.click();}
    if(p==='Letter cleanup'){const t=await $('//button[@role="tab" and normalize-space()="All letters"]');if(await t.isExisting())await t.click();}
    await browser.execute(()=>window.scrollTo(0,0));const m=await measure();out[`${w}x${h} ${p}`]=m;await shot(`${w}x${h}-${p.replace(/ /g,'-')}`);}}
  writeFileSync(path.join(RUN_DIR,'window-audit.json'),JSON.stringify(out,null,1));console.log(`AUDIT ${RUN_DIR}`);
 });
});
