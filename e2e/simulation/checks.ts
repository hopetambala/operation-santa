// Reads a season's printed packets back and checks them against each other, the way a print lead would
// cross-check a route sheet against its letters and bag labels. Pure functions over pdf.js pages.
// season.sim.ts runs them on the PDFs a run prints.
import type {Page} from '../support/pdf';

export type SheetStop={route:number;stop:string;id:string;page:number};
export type LetterStart={route:number;stop:string;id:string;page:number};
export type Label={route:number;stop:string;id:string;bag:number;of:number;kidLines:number;held:boolean;page:number};

// Every packet page carries "Route 07 · v1" in its stamp.
const routeOf=(p:Page)=>Number(p.text.match(/Route (\d+) · v\d+/)?.[1]??NaN);

// Route sheet rows: the stop label sits alone in the first column, the Entry ID ("#26001") on the family cell's
// second line. Both columns run top to bottom in the same order, so they pair by index on each page.
export function sheetStops(pages:Page[]):{stops:SheetStop[];problems:string[]}{
 const stops:SheetStop[]=[],problems:string[]=[];
 for(const p of pages){
  if(!/Route sheet/.test(p.text)||/Packing manifest/.test(p.text))continue;
  const labels=p.lines.filter(l=>/^\d+[a-z]?$/.test(l.str.trim()));
  if(!labels.length)continue;
  const left=Math.min(...labels.map(l=>l.x));
  const col=labels.filter(l=>l.x<left+4).sort((a,b)=>b.y-a.y);
  const ids=p.lines.filter(l=>/^#\d{5,6}$/.test(l.str.trim())).sort((a,b)=>b.y-a.y);
  if(col.length!==ids.length){problems.push(`page ${p.n}: ${col.length} stop numbers but ${ids.length} Entry IDs on the route sheet`);continue;}
  col.forEach((l,i)=>stops.push({route:routeOf(p),stop:l.str.trim(),id:ids[i].str.trim().slice(1),page:p.n}));
 }
 return {stops,problems};
}

// A family's letter starts on a page headed "Route 07 · Stop 3a", with "Team 07 · #26001" at the right; its overflow
// pages say "Route 07 · Stop 3a (continued)".
export function letterStarts(pages:Page[]):LetterStart[]{
 return pages.flatMap(p=>{const m=p.text.match(/Route (\d+) · Stop (\d+[a-z]?)\b(?! \(continued\))/);const id=p.text.match(/· #(\d{5,6})/)?.[1];
  return m&&id&&!/\(continued\)/.test(p.text.slice(0,200))?[{route:Number(m[1]),stop:m[2],id,page:p.n}]:[];});
}

// Avery 5163 label: "Route 7 – Stop 3a" in large type, then "Entry ID: 26001 · Bag 1 of 2" 20 pt lower in the same
// column, then the children ("Ana, 7: Art Supplies") and the address.
export function labels(pages:Page[]):{labels:Label[];problems:string[]}{
 const out:Label[]=[],problems:string[]=[];
 for(const p of pages){
  for(const t of p.lines.filter(l=>/^Route \d+ – Stop \d+[a-z]?$/.test(l.str.trim()))){
   const [,route,stop]=t.str.trim().match(/^Route (\d+) – Stop (\d+[a-z]?)$/)!;
   const block=p.lines.filter(l=>Math.abs(l.x-t.x)<1&&l.y<t.y&&l.y>t.y-130);
   const entry=block.find(l=>/^Entry ID: \d{5,6} · Bag \d+ of \d+$/.test(l.str.trim()));
   if(!entry){problems.push(`page ${p.n}: label "${t.str}" has no Entry ID line`);continue;}
   const [,id,bag,of]=entry.str.trim().match(/^Entry ID: (\d{5,6}) · Bag (\d+) of (\d+)$/)!;
   const kidLines=block.filter(l=>/^[^,:]+, (Infant|\d)[^:]*: /.test(l.str.trim())).length;
   out.push({route:Number(route),stop,id,bag:Number(bag),of:Number(of),kidLines,held:block.some(l=>/See coordinator/.test(l.str)),page:p.n});
  }
 }
 return {labels:out,problems};
}

// Text a volunteer must never see on paper: merge placeholders, raw upload links, and the boxes or mojibake that
// jsPDF prints for characters its font lacks (emoji come out as "Ø=ÜÆ"-style pairs).
export function badText(pages:Page[]){
 const rules:[string,RegExp][]=[
  ['placeholder',/\bNone\b|\bnull\b|\bundefined\b|\bNaN\b|\{\{|\}\}|«|»|MERGEFIELD|\[object Object\]/],
  ['raw link',/https?:\/\/|airtableusercontent|docs\.google\.com|www\./],
  ['emoji or box',/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}�□☐]|Ø[<=>]|Ø=|þ/u],
 ];
 return pages.flatMap(p=>rules.filter(([,re])=>re.test(p.text)).map(([kind,re])=>({page:p.n,kind,sample:p.text.slice(Math.max(0,p.text.search(re)-40),p.text.search(re)+60)})));
}

// The 2025 template's field order (docs/golden-2025-merge-format.md), read across a family's letter pages.
export const GOLDEN=['Rudolph Route:','Eaton Status:','Family Name:','Address','Phone Number:','Child Name','Child Age','Gender','1st Choice','2nd Choice','Letters:'];
export function goldenOrder(text:string){const at=GOLDEN.map(k=>text.indexOf(k));return {missing:GOLDEN.filter((_,i)=>at[i]<0),inOrder:at.every((v,i)=>v>=0&&(i===0||v>at[i-1]))};}
export function letterText(pages:Page[],start:LetterStart){const out=[pages[start.page-1].text];for(const p of pages.slice(start.page)){if(/\(continued\)/.test(p.text)&&!/Stop \d+[a-z]?\b(?! \(continued\))/.test(p.text))out.push(p.text);else break;}return out.join(' ');}

// Groups label page numbers into runs, which is what a print lead types into the printer's page range box.
export function pageRuns(nums:number[]){const s=[...new Set(nums)].sort((a,b)=>a-b);const runs:[number,number][]=[];for(const n of s){const last=runs.at(-1);if(last&&n===last[1]+1)last[1]=n;else runs.push([n,n]);}return runs;}
