import {describe,expect,it} from 'vitest';
import {blankChild,blankFamily,coordinatorHolds,familyChecks,leaveRoute,letterChecks,lookReasons,needsLook,noLetter,printState,snapshot,type Attachment,type Child,type Season} from './model';
import {demo} from './solver';
import {heldNote,letterProof,NO_LETTER,packet,printCheck} from './printing';
import {letterStatus} from './cleanup';
import {purge} from './workflow';
import {issues} from './model';
// Empty letters (Hope, Nov 30): children who sent no letter and no drawing print a neutral
// line, never block, and don't put their family on Coordinator holds. The rest are the build review's findings (Nov 28).
async function pageTexts(bytes:ArrayBuffer){const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false}).promise;const out:string[]=[];for(let n=1;n<=doc.numPages;n++){const c=await (await doc.getPage(n)).getTextContent();out.push(c.items.map(i=>'str' in i?i.str:'').join(' ').replace(/\s+/g,' '));}await doc.destroy();return out;}
const none=(o:Partial<Child>={}):Child=>({...blankChild('1-1'),name:'Ava',letter:'',clean:'',...o});
const file:Attachment={id:'a',name:'d.png',url:'',airtableId:'',kind:'image',state:'converted',hash:'',renders:[],error:'',tries:1};
const ready=(s:Season)=>s.routes.find(r=>r.ids.length>3&&!issues(r,s).length)!;
const firstOf=(s:Season,r=ready(s))=>s.families.find(f=>f.id===r.ids[0])!;
const printIt=(s:Season,r:Season['routes'][number])=>s.prints.push({id:'p',route:r.number,version:1,at:'now',snapshot:snapshot(r,s)});

describe('A child who sent no letter and no drawing',()=>{
 it('is one with no letter, no cleaned text, no translation and no upload',()=>{expect(NO_LETTER).toBe('No letter this year.');expect(noLetter(none())).toBe(true);expect(noLetter(none({letter:'  \n'}))).toBe(true);for(const o of [{letter:'Hi'},{clean:'Typed in by a volunteer'},{translation:'Hello'},{files:[file]}])expect(noLetter(none(o))).toBe(false);});
 it('needs no look and blocks nothing',()=>{expect(needsLook(none(),1500)).toBe(false);expect(letterChecks(none(),1500)).toEqual([]);expect(lookReasons(none(),1500)).toEqual([]);const s=demo();const f=firstOf(s);f.children[0]={...f.children[0],letter:'',clean:'',translation:'',files:[],state:'pending'};expect(familyChecks(f,s).errors.join(' ')).not.toMatch(/letter/);});
 it('says so in Letters, and a flag still brings it up',()=>{expect(letterStatus(none(),1500)).toBe('No letter');expect(needsLook(none({state:'flagged'}),1500)).toBe(true);});
 it('a letter someone emptied still needs a look and still blocks: that child did write',()=>{const c=none({letter:'Dear Santa, a bike.',clean:'',state:'approved'});expect(needsLook(c,1500),'it blocks printing, so it has to be in the list to fix').toBe(true);expect(letterChecks(c,1500)).toContain('is empty');const s=demo();const f=firstOf(s);f.children[0]={...f.children[0],letter:'Dear Santa, a bike.',clean:'',translation:'',files:[],state:'approved'};expect(familyChecks(f,s).errors.join(' ')).toContain('letter is empty');});
 it('is not a coordinator hold, even where someone already clicked Don’t print',()=>{const s=demo();for(const f of s.families){f.flags=f.flags.filter(x=>x!=='do_not_share_with_volunteers');for(const c of f.children)c.state='pending';}const f=firstOf(s);f.children[0]={...f.children[0],letter:'',clean:'',translation:'',files:[],state:'do_not_print'};expect(coordinatorHolds(s)).toEqual([]);expect(heldNote(f.children[0],false)).toBe('');f.children[0].letter='A real letter, held';expect(coordinatorHolds(s)).toEqual([f]);expect(heldNote(f.children[0],false)).toBe('Letter held by coordinator.');f.status='cancelled';expect(coordinatorHolds(s)).toEqual([]);});
 it('prints the neutral line in the team packet, and the holds proof keeps it apart from held letters',async()=>{const s=demo();const r=ready(s);const f=firstOf(s,r);f.children[0]={...f.children[0],letter:'',clean:'',translation:'',files:[],state:'pending'};const text=(await pageTexts((await packet(r,s)).bytes)).join(' ');expect(text).toContain(NO_LETTER);expect(text).not.toContain('Letter held by coordinator.');const proof=(await pageTexts((await letterProof([f],s,'Coordinator hold')).bytes)).join(' ');expect(proof).toContain(NO_LETTER);},30000);
});

describe('A family that stops being a delivery leaves its route (build review B1)',()=>{
 const cases:[string,(f:Season['families'][number])=>void][]=[['cancelled',f=>{f.status='cancelled'}],['moved to pickup',f=>{f.mode='pickup'}],['moved to special delivery',f=>{f.mode='special'}]];
 for(const [what,change] of cases)it(`${what}: the printed route needs a reprint and the change log says why`,()=>{const s=demo();const r=ready(s);printIt(s,r);expect(printState(r,s)).toBe('Up to date');const f=firstOf(s,r);change(f);leaveRoute(s,f,'family called');expect(r.ids).not.toContain(f.id);expect(printState(r,s)).toBe('Needs reprint');expect(s.changes[0]).toMatchObject({entity:f.id,field:'route',before:r.label,after:'Unrouted',reason:'family called'});});
 it('a pinned stop is unpinned too, and a family still delivered to stays',()=>{const s=demo();const r=ready(s);const f=firstOf(s,r);r.pinned=[f.id];leaveRoute(s,f,'');expect(r.ids).toContain(f.id);f.status='cancelled';leaveRoute(s,f,'');expect(r.ids).not.toContain(f.id);expect(r.pinned).not.toContain(f.id);});
 it('a special route keeps its special families and drops a cancelled or pickup one',()=>{const s=demo();const r=ready(s);r.kind='special';const [a,b,c]=r.ids.slice(0,3).map(id=>s.families.find(f=>f.id===id)!);a.mode='special';b.status='cancelled';c.mode='pickup';for(const f of [a,b,c])leaveRoute(s,f,'');expect(r.ids).toContain(a.id);expect(r.ids).not.toContain(b.id);expect(r.ids).not.toContain(c.id);});
 it('every screen that changes status or delivery takes the family off its route',async()=>{const {readFileSync}=await import('node:fs');const read=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');const review=read('./review.tsx'),main=read('./main.tsx'),importer=read('./importer.ts');
  expect(review).toMatch(/const edit=[^\n]*leaveRoute\(d,f,reason\)/);expect(review).toMatch(/applyProposal\(f,p\);[^\n]{0,80}leaveRoute\(d,f,reason\)/);expect(main).toMatch(/const bulk=[^\n]*leaveRoute\(d,f,reason\)/);expect(main).toMatch(/leaveRoute\(d,next,reason\)/);expect(importer).toContain('leaveRoute(s,merged,reason)');});
});

describe('The purge leaves no personal text behind (build review B3)',()=>{
 // Sets every text field, so the next field someone adds fails here until the purge clears it or it's listed as not personal.
 it('clears every text field of a family and its children, except the ones that say nothing personal',()=>{const keep=new Set(['id','mode','status','rsvp','geo','language','rudolph']);const s=demo();const f=s.families.find(f=>f.children.length)!;
  for(const k of Object.keys(blankFamily('x')) as (keyof typeof f)[])if(typeof f[k]==='string'&&!keep.has(k))(f as unknown as Record<string,unknown>)[k]=`SECRET-${k}`;
  const childKeep=new Set(['id','age','ageGroup','state']);const c=f.children[0];for(const k of Object.keys(blankChild('x')) as (keyof Child)[])if(typeof c[k]==='string'&&!childKeep.has(k))(c as unknown as Record<string,unknown>)[k]=`SECRET-child-${k}`;
  f.raw={'Gate Code':'SECRET-raw'};f.proposals=['SECRET-proposal'];purge(s);expect(JSON.stringify(s).match(/SECRET-[\w-]+/g)).toBeNull();});
});

describe('An empty North Pole phone (build review 3)',()=>{
 it('is a warning before printing, not a block',()=>{const s=demo();const r=ready(s);const has=()=>printCheck([r],s).warnings.some(w=>/North Pole phone/.test(w));expect(has()).toBe(false);s.settings.depotPhone='  ';expect(has()).toBe(true);expect(printCheck([r],s).errors).toEqual([]);});
});

describe('Error messages (build review 2b)',()=>{
 it('stay on screen when the button that failed is far down the page',async()=>{const {readFileSync}=await import('node:fs');const css=readFileSync(new URL('./brand/components.css',import.meta.url),'utf8');const rule=css.match(/\.error-banner \{[^}]*\}/)![0];expect(rule).toContain('position: sticky');expect(rule).toContain('top: var(--topbar-height');expect(rule).toContain('max-height');});
});
