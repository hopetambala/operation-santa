import palette from './brand/generated/print-colors.json';
import {routeMap} from './packet-map';
export {routeMap,routeMapFont} from './packet-map';
import QRCode from 'qrcode';
import {dispatchRosterErrors,assignmentErrors,paperEntryId,currentRoadRoute,type Season,type Route,type Family,noLetter,routeStats,addressLines,navAddress,clock,duration,checks,pickupErrors,held,letterOf,diffSincePrint,phoneDisplay,printCheck,plural} from './model';
import type {assetData} from './native';
import {Doc,loadFont,W,H,M,CW,BOTTOM,GREEN} from './print-document';
import {printWishList,printQA,printToyCategories} from './sorting-print';
// 2025 template gift table, scaled to the 6.5" text width.
const GIFT_COLS=GIFT_TABLE.map(([title,tw])=>({title,w:tw/9300*CW}));
import {pdfText,rudolphLabel,accessText,NO_LETTER,heldNote,GIFT_TABLE,giftRow,familyTags,familyNotes,HELD_FAMILY,UNSUPPORTED_UPLOAD} from './merge';
export {pdfText,rudolphLabel,accessText,NO_LETTER,heldNote};
export type Options={duplex?:boolean;includeManifest?:boolean;only?:Set<string>;title?:string;season?:boolean};
export function navigation(r:Route,s:Season){const st=routeStats(r,s);const stops=st.stops.filter(x=>x.firstAtBuilding).map(x=>navAddress(x.f));const size=Math.max(1,Math.min(9,s.settings.legSize));const urls:{url:string;from:number;to:number}[]=[];let origin=s.settings.depot,i=0;while(i<stops.length){const left=stops.length-i;const take=left<=size?left:Math.min(size+1,left-1);const seg=stops.slice(i,i+take);const dest=left<=size?s.settings.depot:seg.pop()!;urls.push({url:`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}${seg.length?`&waypoints=${encodeURIComponent(seg.join('|'))}`:''}&travelmode=driving`,from:i+1,to:i+take});origin=dest;i+=take;}return urls;}
export const navigationText=(r:Route,s:Season)=>[`Operation Santa ${r.label}. Open each link in the Google Maps app.`,...navigation(r,s).map((l,i)=>`Leg ${i+1} (stops ${l.from}–${l.to}${l.to===routeStats(r,s).places?' + back to the North Pole':''}): ${l.url}`)].join('\n');
type PageRange={first:number;last:number};
const rangeText=({first,last}:PageRange)=>first===last?String(first):`${first}-${last}`;

// Reserve two lines on the first page, then fill in absolute PDF page numbers once pagination is final.
function reservePrintGuide(doc:Doc,s:Season,duplex=false){
  const page=doc.pages,y=doc.y;
  doc.y+=39;
  return (stickers:PageRange|null,paper:PageRange[])=>{
    const pdf=doc.pdf;
    pdf.setPage(page);
    pdf.setFontSize(11);
    pdf.setTextColor(GREEN);
    if(stickers)pdf.text(`Avery ${s.settings.labelFormat} stickers · ${stickers.first===stickers.last?'page':'pages'} ${rangeText(stickers)} · US Letter · 100% · single-sided`,M,y+10);
    pdf.setFontSize(10);
    pdf.setTextColor(palette.body);
    pdf.text(`Plain paper · ${paper.map(rangeText).join(', ')} · ${duplex?'two-sided':'single-sided'}`,M,y+25);
    pdf.setPage(doc.pages);
  };
}
async function cover(doc:Doc,r:Route,s:Season,version:number,duplex=false){const st=routeStats(r,s);const team=s.teams.find(t=>t.id===r.team);doc.newPage();const pdf=doc.pdf;pdf.setFillColor(GREEN);pdf.rect(0,0,W,30,'F');doc.y=M-20;doc.text('OPERATION SANTA · PASADENA JAYCEES',10,{color:palette.note});doc.text(r.label,34,{bold:true,color:GREEN,gap:2});doc.text(team?`${team.name} · Lead ${team.lead||'—'} · ${team.phone||'—'}`:'Team ________________   Lead ________________   Phone ______________',14,{gap:8});doc.text(`North Pole: ${s.settings.depot}`,10);if(s.settings.depotPhone)doc.text(`North Pole phone: ${s.settings.depotPhone}`,14,{bold:true,color:GREEN});doc.text(`${st.places} stops (${st.stops.length} families) · ${st.kids} children · leave ${clock(routeStatsStart(r,s))} · back about ${clock(st.finish)} (${duration(st.total)}, ${st.miles.toFixed(1)} mi est.)`,10,{gap:8});const guide=reservePrintGuide(doc,s,duplex);const map=routeMap(r,s,1200,600);if(map){pdf.addImage(map,'JPEG',M,doc.y,CW,CW*.5);doc.y+=CW*.5+6;doc.text(currentRoadRoute(r,s)?'Road map © OpenStreetMap contributors · NP = North Pole':'Streets © OpenStreetMap contributors · Numbers show stop order · NP = North Pole',10,{color:palette.note,gap:8});}const legs=navigation(r,s);doc.text('Phone navigation: scan each code in order and open it in the Google Maps app (mobile browsers only allow 3 stops).',10,{gap:6});let x=M;for(const [i,l] of legs.entries()){if(x+100>W-M){x=M;doc.y+=118;}if(doc.y+118>BOTTOM){doc.newPage();x=M;}const qr=await QRCode.toDataURL(l.url,{width:240,margin:1});pdf.addImage(qr,'PNG',x,doc.y,92,92);pdf.setFontSize(10);pdf.text(`Leg ${i+1}: stops ${l.from}–${l.to}`,x,doc.y+104);pdf.link(x,doc.y,92,92,{url:l.url});x+=112;}doc.y+=124;doc.text(`Version ${version}. Travel times use ${currentRoadRoute(r,s)?'regional roads and typical road-class speeds':s.settings.speed+' mph straight-line estimates'}; confirm before departure. Shred all pages after December 26.`,10,{color:palette.note});return guide;}
const routeStatsStart=(r:Route,s:Season)=>{const [h,m]=(r.start||s.settings.start).split(':').map(Number);return h*60+m;};
function sheet(doc:Doc,r:Route,s:Season){
  doc.newPage(`${r.label} · Route sheet`);
  const st=routeStats(r,s);
  doc.heading(`${r.label} · Route sheet · ${st.places} stops (${st.stops.length} families)`,16);
  doc.table([{title:'#',w:26},{title:'ETA',w:46},{title:'ENTRY ID',w:48},{title:'FAMILY',w:62},
    {title:'ADDRESS + UNIT',w:100},{title:'GATE / ACCESS',w:74},{title:'PHONE',w:58},{title:'KIDS',w:40},{title:'',w:14}],
    st.stops.map(({f,eta,stopLabel})=>[stopLabel,clock(eta),'#'+paperEntryId(f),f.name,
      addressLines(f).join('\n'),accessText(f),phoneDisplay(f.phone),String(f.children.length),'']),10,true);
  doc.text('Mark each stop delivered. Call the North Pole about any missed stop.',10,{color:palette.note});
}
function manifest(doc:Doc,r:Route,s:Season){
  doc.newPage(`${r.label} · Packing manifest`);
  doc.heading(`${r.label} · Packing manifest (load last stop first)`,15);
  const rows=routeStats(r,s).stops.slice().reverse().map(({f,stopLabel})=>[
    stopLabel,`#${paperEntryId(f)}`,f.name,
    held(f)?'Held by coordinator: ask the North Pole':f.children.map(c=>`${c.name} (${c.age}): ${c.first}`).join('\n'),''
  ]);
  doc.table([{title:'STOP',w:36},{title:'ENTRY',w:52},{title:'FAMILY',w:100},{title:'CHILDREN · 1ST CHOICE',w:264},{title:'',w:16}],rows,10,true);
}
export async function letter(doc:Doc,f:Family,s:Season,o:{title:string;continued:string;right:string;delivery?:boolean;coordinator?:boolean},duplex?:boolean){doc.pad(duplex);doc.newPage(o.continued);const pdf=doc.pdf;pdf.setFillColor(GREEN);pdf.rect(M-12,doc.y-8,CW+24,44,'F');pdf.setTextColor(palette.paper);pdf.setFontSize(20);pdf.setLineWidth(.5);pdf.text(pdfText(o.title),M,doc.y+21,{renderingMode:'fillThenStroke'});pdf.setFontSize(10);pdf.text(pdfText(o.right),W-M,doc.y+19,{align:'right'});pdf.setTextColor(palette.black);doc.y+=48;if(held(f)){doc.text(`Entry ID: ${paperEntryId(f)}`,12);doc.box(HELD_FAMILY,13);return;}
 // Field labels, order and gift-table proportions follow the 2025 Word template (see docs/golden-2025-merge-format.md).
 doc.text(`Rudolph Route: ${rudolphLabel(f.rudolph)}`,10,{gap:2});/* Golden field 2: the 2025 template printed the label even with no answer (Dec 11 real-data run). */doc.text(`Eaton Status: ${f.hardship}`.trim(),10,{gap:2});doc.text(`Family Name: ${f.name||'Family'}`,16,{bold:true,gap:6});doc.text('Address',10,{bold:true,gap:1});for(const ln of addressLines(f))doc.text(ln,12,{gap:0});doc.y+=6;if(f.access||f.accessTranslation){doc.text('Gate Code or Other Notes',10,{bold:true,gap:2});doc.box(accessText(f),12);}const tags=familyTags(f);doc.text([`Phone Number: ${phoneDisplay(f.phone)}`,tags].filter(Boolean).join('   ·   '),11,{gap:8});doc.table(GIFT_COLS,f.children.map(giftRow),10);for(const section of familyNotes(f,o.delivery)){
   doc.room(36);
   doc.text(section.title,11,{bold:true,gap:2});
   for(const n of section.lines)doc.text(n,10);
 }doc.heading('Letters:',13);for(const c of f.children){doc.text(c.name||'Child',12,{bold:true,gap:2});const note=heldNote(c,!!o.coordinator);if(note)doc.text(note,11,{color:palette.note});if(note&&!o.coordinator)continue;if(noLetter(c))doc.text(NO_LETTER,11,{color:palette.note});const t=letterOf(c);if(t.trim())doc.text(t,11.5);if(c.translation?.trim()){doc.text('English translation',10,{bold:true,color:palette.note,gap:2});doc.text(c.translation,11.5);}for(const a of c.files){if(a.state==='converted')for(const h of a.renders)await doc.image(h,`#${f.id}: ${c.name||'a child'}`);else if(a.state==='unsupported')doc.text(UNSUPPORTED_UPLOAD,10,{color:palette.note});}doc.y+=6;}}
type BagLabel={title:string;id:string;name:string;kids:string;address:string};
type StickerDetails=ReadonlyMap<string,{destination:string;priority:string}>;
export const labelGrid=(fmt:string)=>fmt==='5160'?{cols:3,rows:10,w:189,h:72,x:13.5,y:36,dx:198}:{cols:2,rows:5,w:288,h:144,x:11.2,y:36,dx:301.5};
function labels(doc:Doc,items:(BagLabel|string)[],s:Season,test=false,detailsById?:StickerDetails){
  const fmt=s.settings.labelFormat;
  const compact=fmt==='5160';
  const g=labelGrid(fmt);
  const per=g.cols*g.rows;
  const cells=test?Array.from({length:per},()=>null):items;
  const pdf=doc.pdf;
  for(const [index,it] of cells.entries()){
    const slot=index%per;
    if(slot===0){
      doc.newPage();
      doc.bare.add(doc.pages);
      pdf.setTextColor(palette.body);
      pdf.setFontSize(10);
      pdf.text(test?'Plain US Letter · Print at 100%, then hold against a label sheet to check alignment.':`${typeof it==='string'?'ID stickers':'Bag labels'} · Avery ${fmt} · US Letter · Actual Size (100%) · Single-sided`,W/2,25,{align:'center'});
    }
    const x=g.x+(slot%g.cols)*g.dx,y=g.y+Math.floor(slot/g.cols)*g.h;
    if(!it){
      pdf.setDrawColor(palette.guide);
      pdf.rect(x,y,g.w,g.h);
      pdf.setFontSize(9);
      pdf.text(`Avery ${fmt} · slot ${slot+1}`,x+10,y+20);
      continue;
    }
    if(typeof it==='string'){
      const detail=detailsById?.get(it);
      const size=detail?(compact?40:82):(compact?46:96);
      pdf.setFontSize(size);
      const fit=Math.min(size,size*(g.w-26)/pdf.getTextWidth(it));
      if(fit<10)throw Error(`Entry ID ${it} is too long for Avery ${fmt} stickers.`);
      pdf.setFontSize(fit).setLineWidth(fit*.03).setDrawColor(palette.ink).setTextColor(palette.ink);
      pdf.text(it,x+g.w/2,y+g.h/2+fit*.36-(detail?(compact?9:17):0),{align:'center',renderingMode:'fillThenStroke'});
      if(detail){
        const radius=compact?9:14,cx=x+g.w-(compact?16:25),cy=y+g.h-(compact?15:24);
        const font=compact?11:16;
        pdf.setFontSize(font).setDrawColor(GREEN).setTextColor(GREEN);
        const width=g.w-(compact?62:94);
        pdf.setFontSize(Math.min(font,font*width/pdf.getTextWidth(detail.destination))).setLineWidth(.35);
        pdf.text(detail.destination,x+g.w/2,cy+font*.33,{align:'center',renderingMode:'fillThenStroke'});
        if(detail.priority){
          pdf.setLineWidth(1.3).circle(cx,cy,radius).setFontSize(font);
          pdf.text(detail.priority,cx,cy+font*.33,{align:'center'});
        }
      }
      continue;
    }
    pdf.setFontSize(compact?11:18);
    pdf.setLineWidth(.6);
    pdf.text(pdfText(it.title),x+12,y+(compact?18:26),{renderingMode:'fillThenStroke'});
    pdf.setFontSize(compact?7:10);
    const wrap=(text:string)=>pdf.splitTextToSize(pdfText(text),g.w-24) as string[];
    const maxLines=compact?5:8;
    const identity=compact?wrap(`#${it.id} · ${it.name}`):[`Entry ID: ${it.id}`,`Family Name: ${it.name}`].flatMap(wrap);
    // Never imply that a partial list of children is the entire family.
    if(identity.length>=maxLines)throw Error(`Entry ID ${it.id} and family name are too long for Avery ${fmt}.`);
    const address=s.settings.labelAddress&&it.address?wrap(`Address: ${it.address}`).slice(0,maxLines-identity.length-1):[];
    const details=compact?wrap(it.kids.split('\n').join('; ')):it.kids.split('\n').flatMap(wrap);
    const kids=details.length<=maxLines-identity.length-address.length?details:['See family letter for all children'];
    const lines=[...identity,...kids,...address];
    lines.forEach((line,i)=>pdf.text(line,x+12,y+(compact?30:46)+i*(compact?8.5:12.5)));
  }
}
const labelItems=(fams:{f:Family;title:string}[]):BagLabel[]=>fams.map(({f,title})=>({
  title,id:paperEntryId(f),name:f.name,
  kids:held(f)?'See coordinator':f.children.map(c=>{
    const child=[c.name.trim().split(/\s+/)[0],c.age].filter(Boolean).join(', ');
    return [child,c.first].filter(Boolean).join(': ');
  }).join('\n'),
  address:addressLines(f).join(', ')
}));
export const versionOf=(r:Route,s:Season)=>s.prints.filter(p=>p.route===r.number).reduce((m,p)=>Math.max(m,p.version),0)+1;
async function routeInto(doc:Doc,r:Route,s:Season,o:Options,paperOnly=false){
  const st=routeStats(r,s),version=versionOf(r,s);
  doc.phone=s.settings.depotPhone;
  doc.stamp=`${r.label} · v${version} · printed ${new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}${o.only?' · replacement pages':''}`;
  doc.pad(o.duplex);
  const coverPage=doc.started?doc.pages+1:1;
  const guide=await cover(doc,r,s,version,o.duplex);
  doc.pad(o.duplex);
  sheet(doc,r,s);
  doc.pad(o.duplex);
  const first=doc.pages+1;
  if(!paperOnly)labels(doc,labelItems(st.stops.map(({f,stopLabel})=>({f,title:stopTitle(r.number,stopLabel)}))),s);
  const stickers={first,last:doc.pages};
  doc.pad(o.duplex);
  const afterLabels=doc.pages+1;
  if(o.includeManifest)manifest(doc,r,s);
  const team=s.teams.find(t=>t.id===r.team);
  for(const {f,stopLabel} of st.stops){
    if(o.only&&!o.only.has(f.id))continue;
    const title=`${r.label} · Stop ${stopLabel}`;
    await letter(doc,f,s,{title,continued:title,delivery:true,right:team?`${team.name} · #${paperEntryId(f)}`:`#${paperEntryId(f)}`},o.duplex);
  }
  doc.pad(o.duplex);
  const plain=[{first:coverPage,last:first-1}];
  if(afterLabels<=doc.pages)plain.push({first:afterLabels,last:doc.pages});
  if(paperOnly)guide(null,[{first:coverPage,last:doc.pages}]);
  else guide(stickers,plain);
  return {version,stickers,plain};
}
// printCheck lives in model.ts so the step bar can count blockers without loading jsPDF.
export {printCheck};
export async function packet(r:Route,s:Season,o:Options={},paperOnly=false){const problem=assignmentErrors(s,[r])[0];if(problem)throw Error(problem);const c=checks(r,s);if(c.errors.length)throw Error(c.errors.join('\n'));const doc=new Doc(await loadFont());const result=await routeInto(doc,r,s,o,paperOnly);return {bytes:doc.finish(),...result,pages:doc.pages};}
export async function combined(routes:Route[],s:Season,o:Options={}){const problem=assignmentErrors(s,routes)[0];if(problem)throw Error(problem);const {errors}=printCheck(routes,s,{season:o.season});if(errors.length)throw Error(errors.slice(0,12).join('\n')+(errors.length>12?`\n…and ${errors.length-12} more`:''));const doc=new Doc(await loadFont());const versions:Record<number,number>={};const stickers:PageRange[]=[],plain:PageRange[]=[];
  for(const r of routes){
    doc.pad(true);
    const result=await routeInto(doc,r,s,o);
    versions[r.number]=result.version;
    stickers.push(result.stickers);
    plain.push(...result.plain);
  }
  return {bytes:doc.finish(),versions,pages:doc.pages,stickerPages:stickers.map(rangeText).join(', '),paperPages:plain.map(rangeText).join(', ')};
}
// R-MRG-7: updated sheet, manifest and labels plus letters only for changed or added families.
export async function replacement(r:Route,s:Season,o:Options={}){const d=diffSincePrint(r,s);const only=new Set([...(d?.added||r.ids),...(d?.changed||[]).map(x=>x.id)]);return packet(r,s,{...o,only});}
// Load bags by route. Each route starts on its own sheet.
export async function deliveryLabels(s:Season){
 const doc=new Doc(await loadFont());
 for(const r of s.routes.filter(r=>r.ids.length).sort((a,b)=>a.number-b.number)){
  doc.stamp=r.label+' · Bag staging · v'+versionOf(r,s);
  labels(doc,labelItems(routeStats(r,s).stops.map(({f,stopLabel})=>({f,title:stopTitle(r.number,stopLabel)}))),s);
 }
 return {bytes:doc.finish()};
}
// R-PRT-5: pickup event check-in sheet, letters and labels, sorted by family name.
// One family that isn't ready (an Airtable hold, a letter to look at) used to stop the whole packet, and the reason showed
// at the top of the page, out of sight of the button (Nov 28 season run). Now the ready families print, and the check-in
// sheet lists the rest with why, so the coordinator can print them once they're sorted out.
export async function pickupPacket(s:Season,o:Options & {part?:'letters'|'labels'|'signatures';readAsset?:typeof assetData}={}){const problem=dispatchRosterErrors(s)[0];if(problem)throw Error(problem);const all=s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled').sort((a,b)=>a.name.localeCompare(b.name));if(!all.length)throw Error('No pickup families yet.');// A family not ready in Airtable stays out the same way routes leave it off, with Airtable's reason on the check-in sheet.
const checked=all.map(f=>({f,errors:pickupErrors(f,s)}));const fams=checked.filter(x=>!x.errors.length).map(x=>x.f);const excluded=checked.filter(x=>x.errors.length).map(x=>({f:x.f,reason:x.errors[0].replace(/^#\d+:\s*/,'')}));if(!fams.length)throw Error(`No pickup family is ready to print. ${checked.slice(0,12).map(x=>x.errors[0]).join(' ')}`);const doc=new Doc(await loadFont(),o.readAsset);const v=s.prints.filter(p=>p.route===0).length+1;doc.stamp=`Pickup event · v${v} · printed ${new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`;
const checkIn=()=>{doc.newPage('Pickup check-in');doc.heading(o.part==='signatures'?'Pickup Event Check-in and Signatures':'Pickup event · Check-in',18);const guide=o.part?undefined:reservePrintGuide(doc,s,o.duplex);doc.table([{title:'ENTRY',w:52},{title:'FAMILY',w:120},{title:'RSVP',w:72},{title:'KIDS',w:34},{title:'SIGNATURE',w:190}],fams.map(f=>[`#${paperEntryId(f)}`,f.name,f.rsvp.replaceAll('_',' '),String(f.children.length),'\n______________________________']),10,false);if(excluded.length){doc.heading(`Not in this packet (${excluded.length})`,12);doc.table([{title:'ENTRY',w:52},{title:'FAMILY',w:120},{title:'WHY',w:296}],excluded.map(({f,reason})=>[`#${paperEntryId(f)}`,f.name,reason]),10,false);}
return guide;};
const guide=!o.part||o.part==='signatures'?checkIn():undefined;
if(!o.part||o.part==='letters')for(const f of fams)await letter(doc,f,s,{title:`Pickup · ${f.name}`,continued:`Pickup · ${f.name}`,right:`#${paperEntryId(f)}`},o.duplex);
if(!o.part||o.part==='labels'){
doc.pad(o.duplex);const first=doc.pages+1;labels(doc,labelItems(fams.map(f=>({f,title:pickupTitle(f)}))),s);guide?.({first,last:doc.pages},[{first:1,last:first-1}]);}
return {bytes:doc.finish(),version:v,pages:doc.pages,held:excluded.map(({f,reason})=>({id:f.id,name:f.name,reason}))};}
// Cleanup proof / coordinator holds: any set of families, letters only, by Entry ID.
export async function letterProof(fams:Family[],s:Season,title:string){const doc=new Doc(await loadFont());doc.stamp=`${title} · ${new Date().toLocaleString()}`;for(const f of [...fams].sort((a,b)=>a.id.localeCompare(b.id)))await letter(doc,{...f,flags:f.flags.filter(x=>x!=='do_not_share_with_volunteers')},s,{title:`${title} · #${paperEntryId(f)}`,continued:`${title} · #${paperEntryId(f)}`,right:'',coordinator:true});return {bytes:doc.finish(),pages:doc.pages};}
export async function labelTest(s:Season){const doc=new Doc(await loadFont());labels(doc,[],s,true);return doc.pdf.output('arraybuffer');}
export const fileStamp=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`};

import {priority,defaultStickerCopies,maxStickerCopies,validStickerCopies,fulfillmentAudit,sortingPlan,sortingIdError,qaRoster,packingList,stopTitle,pickupTitle,demand,ageBands,type Batch,type Output} from './sorting';

// Copies are a print choice. They never change the family, route or print history.
function stickerIds(families:Family[],copies:number|ReadonlyMap<string,number>){
  if(!families.length)throw Error('Choose a family for stickers.');
  if(typeof copies!=='number'&&copies.size!==families.length)throw Error('Check the selected families before printing stickers.');
  return families.flatMap(f=>{
    const n=typeof copies==='number'?copies:copies.get(f.id);
    if(n===undefined||!validStickerCopies(n))throw Error(`Choose 1 to ${maxStickerCopies} stickers per family.`);
    return Array<string>(n).fill(paperEntryId(f));
  });
}

function routedStickers(families:Family[],plan:ReturnType<typeof sortingPlan>){
  const details=new Map<string,{destination:string;priority:string}>();
  for(const f of families){
    const bag=plan.bags.get(f.id);
    if(f.mode!=='home'||!bag||bag.route==='Pending')continue;
    const level=priority(f);
    details.set(paperEntryId(f),{destination:bag.title,priority:level==='unassigned'?'?':level});
  }
  return details;
}
const numericIds=(families:Family[])=>[...families].sort((a,b)=>paperEntryId(a).localeCompare(paperEntryId(b),'en',{numeric:true}));
// Both callers validate eligibility against their full roster before passing the selection.
export async function stickerSheets(s:Season,families:Family[],copies:ReadonlyMap<string,number>,details?:StickerDetails){
  const problem=dispatchRosterErrors(s)[0];if(problem)throw Error(problem);
  const ids=stickerIds(families,copies);
  const doc=new Doc(await loadFont());
  doc.stamp='ID stickers · '+fileStamp();
  labels(doc,ids,s,false,details);
  return {bytes:doc.finish(),pages:doc.pages};
}

export function extraStickersPdf(s:Season,copies:ReadonlyMap<string,number>){
  const plan=sortingPlan(s);
  const families=[...plan.batches.pickup,...plan.batches.assigned].filter(f=>copies.has(f.id));
  const error=sortingIdError(families,plan);
  if(error)throw Error(error);
  return stickerSheets(s,numericIds(families),copies,routedStickers(families,plan));
}

// A separate sorting job. Never marks a route or pickup packet printed.
export async function sortingPdf(s:Season,batch:Batch,output:Output,options:{readAsset?:typeof assetData;stickerCopies?:number}={}){
  const doc=new Doc(await loadFont(),options.readAsset);
  if(output==='categories')return {bytes:printToyCategories(doc),pages:doc.pages};
  const plan=sortingPlan(s);
  const problem=fulfillmentAudit(s,plan).errors[0];
  if(problem)throw Error(problem);
  const stamp=fileStamp();
  if(output==='demand'){
    if(!plan.wishing.length)throw Error('No families need toys yet.');
    const d=demand(plan.wishing);
    doc.stamp='Toy demand · '+stamp;
    doc.newPage('Toy demand');
    doc.heading('Toy demand · children per toy and age',17);
    doc.text(`${plural(d.children,'child','children')} in ${plural(plan.wishing.length,'family','families')}, including families still in Letter review. Grouped by age band for inventory.`,11);
    const cols=[{title:'Toy',w:CW-(ageBands.length+1)*45},...ageBands.map(a=>({title:a,w:45})),{title:'Total',w:45}];
    for(const [name,rows] of [['First choices',d.first],['Second choices',d.second]] as const){
      doc.heading(name+' · children',14);
      doc.table(cols,rows.map(r=>[r.label,...r.cells.map(n=>n?String(n):''),String(r.total)]),10,false);
    }
    doc.y+=10;
    doc.small('A choice that names two toys counts in both rows.'+(d.blankFirst?` ${plural(d.blankFirst,'child','children')} with no first choice.`:''),9,palette.note);
    if(plan.uncounted)doc.small(`Not counted: ${plural(plan.uncounted,'family','families')} on hold, not ready, toy tag or special purchase.`,9,palette.note);
    return {bytes:doc.finish(),pages:doc.pages};
  }
  const families=plan.batches[batch];
  if(!families.length)throw Error('No families are ready in this batch.');
  if(output==='letters'){
    doc.stamp='Private · Coordinator letters · '+stamp;
    for(const f of families){
      const title=plan.bags.get(f.id)!.letter;
      await letter(doc,f,s,{title,continued:title,right:'Coordinator only · #'+paperEntryId(f)});
    }
  }else{
    const error=sortingIdError(families,plan);
    if(error)throw Error(error);
    const pickup=batch==='pickup';
    const day=pickup?'Day 1 · Pickup families':'Day 2 · Toy sorting';
    if(output==='qa'){
      doc.stamp=day+' · QA table';
      printQA(doc,qaRoster(families,plan));
    }else{
      doc.stamp=day+' · '+stamp;
      const stickers=stickerIds(numericIds(families),options.stickerCopies??defaultStickerCopies);
      for(const f of families){
        const list=packingList(f);
        await printWishList(doc,list,pickup?'Pickup':plan.bags.get(f.id)!.title,pickup);
      }
      const paperPages=rangeText({first:1,last:doc.pages});
      const first=doc.pages+1;
      labels(doc,stickers,s,false,routedStickers(families,plan));
      return {bytes:doc.finish(),pages:doc.pages,paperPages,stickerPages:rangeText({first,last:doc.pages})};
    }
  }
  return {bytes:doc.finish(),pages:doc.pages};
}

// For a coordinator reviewing deliveries before routing. Never invent a route
// number or strip the volunteer guards as the private holds proof does.
export async function deliveryLetters(s:Season,readAsset:typeof assetData){
  const problem=dispatchRosterErrors(s)[0];if(problem)throw Error(problem);
  const doc=new Doc(await loadFont(),readAsset);
  doc.stamp='Private · Coordinator letters · '+fileStamp();
  for(const f of s.families){
    const title='Delivery · '+f.name;
    await letter(doc,f,s,{title,continued:title,right:'Coordinator only · #'+paperEntryId(f)});
  }
  return {bytes:doc.finish(),pages:doc.pages};
}
