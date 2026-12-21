import {browser,$,$$} from '@wdio/globals';
import assert from 'node:assert/strict';
import {practiceSeason,nav,click,setInput,field,choose,pageText,installMocks,shot} from '../support/app';
// The workspace behaves like a Mac window (Hope, Nov 30): the list stays beside its detail at every size the window allows,
// the toolbar is one compact row, the work fills the window, and nothing is clipped. 1000×600 is the smallest window
// (main.rs WORKSPACE_MIN); it fits a 13-inch Mac set to Larger Text.
const SIZES:[number,number][]=[[1000,600],[1023,700],[1280,800],[1440,900],[1700,900]];
// setWindowSize counts the window's title bar and frame, which are bigger on Windows. The sizes are a Mac's (28 points of
// title bar), so the second call gives every system the same page: 1000×572 at the smallest (main.rs WORKSPACE_MIN).
// False when this computer's screen is too narrow for the size (CI's Windows screen is 1024 wide), so the test is skipped.
const inner=()=>browser.execute(()=>({w:window.innerWidth,h:window.innerHeight}));
const size=async([w,h]:[number,number])=>{
 if(await browser.execute(()=>window.screen.availWidth)<w+16)return false;
 await browser.setWindowSize(w,h);await browser.pause(300);const got=await inner(),page=h-28;if(got.w!==w||got.h!==page)await browser.setWindowSize(w+(w-got.w),h+(page-got.h));
 let last=0;await browser.waitUntil(async()=>(last=(await inner()).w)===w,{timeout:5000}).catch(async()=>{throw Error(`the window is ${last} wide instead of ${w}, on a ${await browser.execute(()=>`${window.screen.availWidth}×${window.screen.availHeight}`)} screen`);});
 await browser.pause(150);return true;
};
const fitting=async()=>{const out:[number,number][]=[];const wide=await browser.execute(()=>window.screen.availWidth);for(const s of SIZES)if(wide>=s[0]+16)out.push(s);return out;};
const box=(sel:string)=>browser.execute((s:string)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom};},sel);
const top=()=>browser.execute(()=>window.scrollTo(0,0));
// The space the app's own chrome takes. The Dev ribbon exists only in Dev builds, so it doesn't count.
const ribbon=async()=>(await box('.dev-ribbon'))?.h??0;
const target=()=>browser.execute(()=>document.documentElement.classList.contains('mac')?28:44);
describe('The workspace behaves like a Mac window',()=>{
 before(async()=>{await $('h1').waitForDisplayed({timeout:60000});await installMocks();await practiceSeason();
  // A Mac with a mouse, or "Show scroll bars: Always", gives 15 points of every scrolling page to its scroll bar.
  await browser.execute(()=>{const s=document.createElement('style');s.textContent='::-webkit-scrollbar{width:15px;height:15px}::-webkit-scrollbar-thumb{background:#999}';document.head.append(s);});});
 after(async()=>{await browser.setWindowSize(1440,940);});
 for(const s of SIZES){
  it(`${s.join('×')}: list and detail stay side by side`,async function(){
   if(!await size(s))return this.skip();
   for(const [page,sel] of [['Route planner','.route-split'],['Address review','.split-view'],['Letter review','.cleanup-grid']] as const){
    await nav(page);const b=await browser.execute((q:string)=>[...document.querySelector(q)!.children].slice(0,2).map(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width};}).sort((a,b)=>a.x-b.x),sel);
    assert.ok(b.length===2&&b[1].x>=b[0].x+b[0].w-1&&Math.abs(b[1].y-b[0].y)<4,`${page}: ${JSON.stringify(b)}`);assert.ok(page==='Route planner'?b[0].w>=200&&b[1].w>=300:b.every(p=>p.w>=300),`${page}: a pane is under 300px: ${JSON.stringify(b)}`);
   }
  });
  it(`${s.join('×')}: no page scrolls sideways, and no control is off the edge`,async function(){
   if(!await size(s))return this.skip();
   for(const page of ['Address review','Families','Route planner','Teams','Letter review','Mail merge','Settings','Change log']){
    await nav(page);const r=await browser.execute(()=>{const w=document.documentElement.clientWidth;const inScroller=(e:Element|null):boolean=>!!e&&(/(auto|scroll)/.test(getComputedStyle(e).overflowX)||inScroller(e.parentElement));return {over:document.documentElement.scrollWidth-w,off:[...document.querySelectorAll('header button,header a,main button,main input,main select')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.right>w+1||b.left<-1)&&!inScroller(e);}).map(e=>e.textContent||e.getAttribute('aria-label')).slice(0,5)};});
    assert.ok(r.over<=0&&!r.off.length,`${page}: ${JSON.stringify(r)}`);
   }
  });
 }
 // The kit's shell (brand/kit.css): the season, its three steps and the season menu down the side; the work's toolbar is one row.
 it('the sidebar holds the steps and the season menu, and the toolbar is one row',async()=>{
  for(const s of await fitting()){await size(s);await nav('Route planner');const bar=(await box('.topbar'))!,side=(await box('.sidebar'))!,step=(await box('.sidebar nav.step-bar'))!,avatar=(await box('.sidebar button.avatar'))!;
   assert.ok(bar.h<=80,`${s.join('×')}: the toolbar is ${bar.h}px`);assert.ok(bar.x>=side.x+side.w-1,`${s.join('×')}: the toolbar sits beside the sidebar: ${JSON.stringify({bar,side})}`);
   assert.ok(avatar.y>step.y+step.h,`${s.join('×')}: the season menu is below the steps`);
   const wraps=await browser.execute(()=>[...document.querySelectorAll('nav.step-bar button')].filter(b=>{const r=b.getBoundingClientRect();return b.scrollWidth>b.clientWidth+1||r.height>72;}).map(b=>b.textContent));assert.deepEqual(wraps,[],`${s.join('×')}: a step is cut off`);}
 });
 it('the work starts in the top half of the window, so opening a step shows the work',async()=>{
  for(const s of await fitting()){await size(s);for(const [page,sel] of [['Route planner','.planner-grid'],['Address review','.split-view'],['Letter review','.cleanup-grid']] as const){await nav(page);await top();const b=(await box(sel))!,h=await browser.execute(()=>window.innerHeight);assert.ok((b.y-await ribbon())/h<=.5,`${s.join('×')} ${page}: the work starts ${Math.round(b.y)}px down a ${h}px window`);}}
 });
 it('the button people press most is in view without scrolling',async()=>{
  for(const s of await fitting()){await size(s);for(const [page,label] of [['Address review','Pin is right'],['Letter review','Looks good · next']] as const){await nav(page);await top();await browser.pause(250);const r=await browser.execute((t:string)=>{const b=[...document.querySelectorAll('main button')].find(x=>x.textContent?.trim()===t);if(!b)return null;const q=b.getBoundingClientRect();return {bottom:Math.round(q.bottom),h:window.innerHeight,seen:b.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2))};},label);assert.ok(r&&r.bottom<=r.h&&r.seen,`${s.join('×')} ${label}: ${JSON.stringify(r)}`);}}
 });
 it('a warning about the letter is never under the pinned buttons',async()=>{
  for(const z of await fitting()){await size(z);await nav('Letter review');await top();await setInput($('.cleanup-grid textarea'),'Dear Santa, call my mom at (626) 555-0101.');await browser.pause(250);const r=await browser.execute(()=>{const w=document.querySelector('.cleanup-grid > :last-child .inline-warning');if(!w)return null;const q=w.getBoundingClientRect();return {bottom:Math.round(q.bottom),h:window.innerHeight,seen:w.contains(document.elementFromPoint(q.left+q.width/2,q.top+4))&&w.contains(document.elementFromPoint(q.left+q.width/2,q.bottom-4))};});assert.ok(r&&r.bottom<=r.h&&r.seen,`${z.join('×')}: ${JSON.stringify(r)}`);}
 });
 it('Address review’s tabs sit above the work at the smallest window',async()=>{
  await size([1000,600]);await nav('Address review');await top();const t=(await box('.review-head .tabs'))!,w=(await box('.split-view'))!;assert.ok(t.y+t.h<=w.y,JSON.stringify({t,w}));
 });
 it('the page title and its tabs share a row',async function(){if(!await size([1280,800]))return this.skip();for(const p of ['Route planner','Address review']){await nav(p);await top();const h=(await box('h1'))!,t=(await box('.workspace-sections'))!;assert.ok(Math.abs((h.y+h.h/2)-(t.y+t.h/2))<16,JSON.stringify({h,t}));}});
 it('work screens use a wide window; forms stay readable',async function(){
  if(!await size([1700,900]))return this.skip();
  // Only the space beside the fixed season sidebar belongs to the work screen.
  const sidebar=(await box('.sidebar'))!;
  const available=(await inner()).w-sidebar.right;
  for(const [page,sel] of [['Route planner','.planner-grid'],['Address review','.split-view'],['Families','.table-wrap'],['Mail merge','.merge-grid']] as const){await nav(page);const b=(await box(sel))!;assert.ok(b.x>=sidebar.right&&b.w>=available-100&&b.right<=sidebar.right+available,
    `${page} uses ${Math.round(b.w)} of ${available} beside the sidebar`);}
  await nav('Settings');assert.ok((await box('main .panel'))!.w<=1440,'Settings keeps a readable width');
  await nav('Letter review');await click('All letters');const p=(await box('.letter-original p'))!;assert.ok(p.w<=760,`the letter's lines are ${Math.round(p.w)}px wide`);
 });
 it('the route list stays in view while the route beside it scrolls',async function(){
  // Since the Routes recording (PR 34) the route pane fits the window and its stops scroll inside it, so the page only scrolls as
  // far as the panels below the planner go. Scroll all the way down: the list and the route beside it must both still be in view.
  if(!await size([1280,800]))return this.skip();await nav('Route planner');await (await $$('.route-card'))[0].click();await browser.pause(400);const scrolled=await browser.execute(()=>{window.scrollTo(0,document.documentElement.scrollHeight);return window.scrollY;});await browser.pause(200);assert.ok(scrolled>0,'the page scrolls past the planner');
  const bar=(await box('.topbar'))!,h=await browser.execute(()=>window.innerHeight);for(const [sel,what] of [['.route-list','route list'],['.planner-detail','route beside it']] as const){const b=(await box(sel))!;const visible=Math.min(b.bottom,h)-Math.max(b.y,bar.bottom);assert.ok(visible>=200,`scrolled ${scrolled}: only ${Math.round(visible)}px of the ${what} is visible`);}
 });
 it('the address map stays in view while the queue beside it scrolls',async function(){
  if(!await size([1280,800]))return this.skip();await nav('Address review');await browser.pause(400);const scrolled=await browser.execute(()=>{(document.querySelector('.split-view') as HTMLElement).style.minHeight='3000px';window.scrollTo(0,1200);return window.scrollY;});await browser.pause(200);assert.ok(scrolled>1000,`scrolled ${scrolled}`);
  const map=(await box('.split-view .route-map'))!,bar=(await box('.topbar'))!,h=await browser.execute(()=>window.innerHeight);assert.ok(Math.min(map.bottom,h)-Math.max(map.y,bar.bottom)>=150,JSON.stringify({map,bar,h}));
 });
});
describe('Readable and clickable at every size',()=>{
 before(async()=>{if(!await size([1280,800]))await size([1000,600]);});
 it('map numbers and labels are at least 13px on screen, however narrow the map',async()=>{
  for(const s of await fitting()){
   await size(s);await nav('Route planner');
   await $('.stop-index').click();
   await browser.waitUntil(()=>browser.execute(()=>!!document.querySelector('.route-marker text')));
   const px=await browser.execute(()=>[...document.querySelectorAll<SVGTextElement>('.route-map svg text')].map(t=>parseFloat(getComputedStyle(t).fontSize)*Math.abs(t.getScreenCTM()!.a)));
   assert.ok(px.length>=2,'the located stop and North Pole are labelled');assert.ok(Math.min(...px)>=12.9,`${s.join('×')}: ${Math.min(...px).toFixed(1)}px`);
  }
 });
 // The Mac skin (brand/kit.css) uses native 28px targets, above WCAG 2.5.8's 24px; elsewhere the brand's 44px.
 it('a family’s checkbox is a comfortable target, and a click beside the box ticks it',async()=>{
  await nav('Families');const min=await target();const b=(await box('tbody tr .row-check'))!;assert.ok(b.w>=min&&b.h>=min,JSON.stringify({b,min}));
  const ticked=()=>browser.execute(()=>(document.querySelector('tbody tr input[type=checkbox]') as HTMLInputElement).checked);assert.equal(await ticked(),false);
  await browser.execute(()=>{const l=document.querySelector('tbody tr .row-check')!,r=l.getBoundingClientRect();(document.elementFromPoint(r.left+3,r.top+3) as HTMLElement).click();});assert.equal(await ticked(),true,'a near miss ticks the box');assert.equal(await $('[role="dialog"]').isExisting(),false,'and doesn’t open the family');
  await browser.execute(()=>(document.querySelector('tbody tr .row-check') as HTMLElement).click());
 });
 it('a team’s edit button is a comfortable target',async()=>{const min=await target();await nav('Teams');if(!(await $('.team-table .icon-btn').isExisting())){await click('Add team');await $('[role="dialog"]').waitForExist();await click('Save team');await $('[role="dialog"]').waitForExist({reverse:true});}const b=(await box('.team-table .icon-btn'))!;assert.ok(b.w>=min&&b.h>=min,JSON.stringify({b,min}));});
 it('placeholder text passes 4.5:1',async()=>{
  // Against the field's own background, not white: in Dark appearance the placeholder is light grey on a dark field.
  await nav('Families');const c=await browser.execute(()=>{const i=document.querySelector('.search input')!;const p=getComputedStyle(i,'::placeholder');let e:Element|null=i,bg='rgb(255, 255, 255)';while(e){const v=getComputedStyle(e).backgroundColor;if(!/rgba\(.*,\s*0\)$|transparent/.test(v)){bg=v;break;}e=e.parentElement;}return {color:p.color,opacity:p.opacity,bg};});
  const lum=(css:string)=>{const [r,g,b]=css.match(/[\d.]+/g)!.map(Number);const lin=(v:number)=>{const x=v/255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4;};return .2126*lin(r)+.7152*lin(g)+.0722*lin(b);};const [a,z]=[lum(c.color),lum(c.bg)].sort((x,y)=>y-x);const ratio=(a+.05)/(z+.05);assert.ok(ratio>=4.5&&c.opacity==='1',`${ratio.toFixed(2)}:1 (${c.color} on ${c.bg}), opacity ${c.opacity}`);
 });
 it('changing the team count and Fleet is one change-log line each, not one per keystroke',async()=>{
  await nav('Route planner');await setInput($('input[aria-label="Standard routes"]'),'1');await setInput($('input[aria-label="Standard routes"]'),'12');await choose(field('How many routes'),'auto');
  await nav('Change log');const t=await pageText();assert.equal((t.match(/fleet: /g)||[]).length,1,t.slice(0,600));assert.match(t,/fleet: 8 → 12/);assert.match(t,/fleetMode/);await shot('change-log');
 });
});

