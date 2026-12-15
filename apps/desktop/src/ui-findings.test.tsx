import React from 'react';
import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {auditSetting,downloadAgain,issues,type Attachment,type Season} from './model';
import {demo} from './solver';
import {packet,routeMapFont} from './printing';
import {Cleanup} from './cleanup';
import {mapText} from './ui';
import type {Ctx} from './ui';
// The build review's findings Hope asked to have fixed (Nov 30). What needs a real window is in e2e/specs/window.e2e.ts.
const html=(s:Season)=>{const nothing=()=>{};const ctx={s,update:nothing,withReason:nothing,setError:nothing,setToast:nothing,busy:false,setBusy:nothing,openFamily:nothing,navigate:nothing,saved:true,backup:async()=>{},selectRoute:nothing,setLeaveGuard:nothing} as unknown as Ctx;return renderToStaticMarkup(React.createElement(Cleanup as never,{ctx} as never));};
const file=(o:Partial<Attachment>={}):Attachment=>({id:'a1',name:'drawing.png',url:'https://v5.airtableusercontent.com/x.png',airtableId:'att1',kind:'image',state:'converted',hash:'h',renders:['h1'],error:'',tries:1,...o});
async function sizes(bytes:ArrayBuffer){const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false}).promise;const out:{page:number;size:number;str:string}[]=[];for(let n=1;n<=doc.numPages;n++){const c=await (await doc.getPage(n)).getTextContent();for(const i of c.items)if('str' in i&&i.str.trim())out.push({page:n,size:Math.abs(i.transform[3]),str:i.str});}await doc.destroy();return out;}

describe('Map text',()=>{
 it('is sized in the drawing’s units so it reads 13px on screen at any width',()=>{expect(mapText(800)).toBe(13);expect(mapText(400)).toBe(26);expect(mapText(1600)).toBe(6.5);});
 it('falls back to a readable size before the map has been measured',()=>{expect(mapText(0)).toBe(13);});
});
describe('Printed type',()=>{
 it('every word in a team packet is at least 10 pt, so it reads in a car at night; bag labels keep the Avery sizes',async()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3&&!issues(r,s).length)!;const items=await sizes((await packet(r,s)).bytes);const labelPages=new Set(items.filter(i=>/^Route \d+ – Stop/.test(i.str)).map(i=>i.page));const small=items.filter(i=>!labelPages.has(i.page)&&i.size<9.9);expect([...new Set(small.map(i=>`${i.size.toFixed(1)}pt ${i.str.slice(0,40)}`))]).toEqual([]);},30000);
 it('the map’s caption and stop numbers are at least 10 pt once the picture is on the page',()=>{expect(routeMapFont(1200)*468/1200).toBeGreaterThanOrEqual(10);});
 it('no word runs past its column into the next one',async()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3&&!issues(r,s).length)!;for(const id of r.ids){const f=s.families.find(f=>f.id===id)!;f.phone='(626) 555-0100';f.access='Gate code #12345678, buzz Montgomery-Featherstone';}
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array((await packet(r,s,{includeManifest:true})).bytes),isEvalSupported:false,useSystemFonts:false}).promise;const hits:string[]=[];for(let n=1;n<=doc.numPages;n++){const c=await (await doc.getPage(n)).getTextContent();const it=c.items.flatMap(i=>'str' in i&&i.str.trim()?[{s:i.str,x:i.transform[4],y:i.transform[5],w:i.width}]:[]);if(!it.some(i=>/Route sheet ·|Packing manifest \(/.test(i.s)))continue;for(const a of it)for(const b of it)if(a!==b&&Math.abs(a.y-b.y)<2&&b.x>a.x+1&&a.x+a.w>b.x+.5)hits.push(`${a.s} | ${b.s}`);for(const a of it)if(a.x+a.w>540.5+.5&&!/Confidential|Page/.test(a.s))hits.push(`off the edge: ${a.s}`);}await doc.destroy();expect([...new Set(hits)].slice(0,5)).toEqual([]);},30000);
});
describe('A converted drawing that went missing',()=>{
 const season=(state:Attachment['state'])=>{const s=demo();for(const f of s.families)for(const c of f.children){c.state='pending';c.letter='Dear Santa';c.clean=c.letter;c.files=[];c.translation='';}const c=s.families.find(f=>f.status!=='cancelled'&&f.children.length)!.children[0];c.files=[file({state})];c.state='flagged';return {s,c,f:s.families.find(f=>f.children.includes(c))!};};
 it('can be downloaded again from its letter',()=>{expect(html(season('converted').s)).toContain('Download again');});
 it('downloading again queues it and forgets the missing copy, keeping its link',()=>{const {s,c,f}=season('converted');expect(downloadAgain(s,f.id,c.id,'a1')).toBe(true);expect(c.files[0]).toMatchObject({state:'pending',renders:[],hash:'',error:'',url:'https://v5.airtableusercontent.com/x.png'});expect(downloadAgain(s,f.id,c.id,'nope')).toBe(false);});
 it('Retry and Download again start the download, instead of waiting for the season to be reopened',async()=>{const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('./cleanup.tsx',import.meta.url),'utf8');expect(src.match(/fetchAgain\(a\.id\)/g)?.length).toBe(2);expect(src).toMatch(/fetchAgain=[^\n]*downloadAgain\([^\n]*downloadAttachments\(/);});
 it('the print error names the child and the button that fixes it',async()=>{const s=demo();const r=s.routes.find(r=>r.ids.length>3&&!issues(r,s).length)!;const f=s.families.find(f=>f.id===r.ids[0])!;f.children[0].files=[file({renders:['gone']})];f.children[0].state='approved';f.children[0].clean='Dear Santa';const why=await packet(r,s).then(()=>'',e=>String(e.message));expect(why).toContain(`#${f.id}`);expect(why).toContain('Download again');expect(why).not.toContain('Re-run downloads');},30000);
});
describe('Team count and Fleet in the change log',()=>{
 it('writes one line with the first value and the last, however many keystrokes',()=>{const s=demo();s.changes=[];s.settings.fleet=8;auditSetting(s,'fleet',1);auditSetting(s,'fleet',12);expect(s.settings.fleet).toBe(12);expect(s.changes.map(c=>[c.entity,c.field,c.before,c.after])).toEqual([['Settings','fleet','8','12']]);});
 it('starts a new line after something else changed, and none when the value ends where it began',()=>{const s=demo();s.changes=[];s.settings.fleet=8;auditSetting(s,'fleet',9);auditSetting(s,'fleetMode','auto');auditSetting(s,'fleet',10);expect(s.changes.map(c=>c.field)).toEqual(['fleet','fleetMode','fleet']);s.changes=[];auditSetting(s,'fleet',11);auditSetting(s,'fleet',10);expect(s.changes).toEqual([]);});
});
