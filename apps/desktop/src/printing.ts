import {routeMap} from './packet-map';
export {routeMap,routeMapFont} from './packet-map';
import {jsPDF} from 'jspdf';
import QRCode from 'qrcode';
import {paperEntryId,currentRoadRoute,type Season,type Route,type Family,noLetter,routeStats,addressLines,navAddress,clock,duration,checks,pickupErrors,bags,held,letterOf,diffSincePrint,phoneDisplay,printCheck,plural} from './model';
import {assetData,packetFontUrl} from './native';
// US Letter in points, 1" margins (R-MRG-1).
const W=612,H=792,M=72,CW=W-2*M,BOTTOM=H-54;
const GREEN='#214c3e';
// 2025 template gift table, scaled to the 6.5" text width.
const GIFT_COLS=GIFT_TABLE.map(([title,tw])=>({title,w:tw/9300*CW}));
import {pdfText,rudolphLabel,accessText,NO_LETTER,heldNote,GIFT_TABLE,giftRow,familyTags,familyNotes,HELD_FAMILY,UNSUPPORTED_UPLOAD} from './merge';
export {pdfText,rudolphLabel,accessText,NO_LETTER,heldNote};
let font: string | undefined;
async function loadFont() {
  if (font) return font;
  let bytes: Uint8Array;
  if (typeof window !== 'undefined' && typeof process === 'undefined') {
    const response = await fetch(packetFontUrl);
    if (!response.ok) throw Error('Bundled print font missing.');
    bytes = new Uint8Array(await response.arrayBuffer());
  } else {
    const fs = await import(/* @vite-ignore */ 'node:fs');
    // The desktop bundles public/fonts directly. Keep the Node test lookup
    // opaque to Vite so the same font is not copied into assets twice.
    const name = 'OperationSantaPacket.ttf';
    bytes = fs.readFileSync(new URL(/* @vite-ignore */ '../public/fonts/' + name, import.meta.url));
  }
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  }
  font = btoa(chunks.join(''));
  return font;
}
export type Options={duplex?:boolean;includeManifest?:boolean;only?:Set<string>;title?:string;season?:boolean};
class Doc{pdf:jsPDF;y=M;header='';stamps:string[]=[];stamp='';phone='';bare=new Set<number>();images=0;started=false;constructor(fontData:string){this.pdf=new jsPDF({unit:'pt',format:'letter',compress:true});this.pdf.addFileToVFS('OperationSantaPacket.ttf',fontData);this.pdf.addFont('OperationSantaPacket.ttf','OperationSantaPacket','normal');this.pdf.setFont('OperationSantaPacket');this.pdf.setLineHeightFactor(1.3);}
 get pages(){return this.pdf.getNumberOfPages()}
 newPage(header=''){if(this.started)this.pdf.addPage();this.started=true;this.stamps[this.pages]=this.stamp;this.y=M;this.header=header;this.images=0;}
 pad(duplex?:boolean){if(duplex&&this.started&&this.pages%2===1){this.pdf.addPage();this.stamps[this.pages]=this.stamp;}}
 room(h:number){if(this.y+h>BOTTOM){this.newPage(this.header);if(this.header){this.small(`${this.header} (continued)`,10,'#667');this.y+=6;}return true;}return false;}
 small(t:string,size=10,color='#333'){this.pdf.setFontSize(size);this.pdf.setTextColor(color);this.pdf.text(pdfText(t),M,this.y);this.y+=size*1.4;this.pdf.setTextColor('#000');}
 text(t:string,size=11,o:{bold?:boolean;x?:number;width?:number;color?:string;gap?:number}={}){const x=o.x??M,width=o.width??CW;this.pdf.setFontSize(size);this.pdf.setTextColor(o.color||'#111');this.pdf.setLineWidth(size/40);for(const ln of this.pdf.splitTextToSize(pdfText(t),width) as string[]){this.room(size*1.35);this.pdf.text(ln,x,this.y+size*.9,o.bold?{renderingMode:'fillThenStroke'}:undefined);this.y+=size*1.35;}this.y+=o.gap??4;this.pdf.setTextColor('#000');}
 heading(t:string,size=15){this.room(size*2.4);this.y+=4;this.text(t,size,{bold:true,color:GREEN,gap:6});}
 box(t:string,size=12){const lines=this.pdf.setFontSize(size).splitTextToSize(pdfText(t),CW-20) as string[];const h=lines.length*size*1.35+14;this.room(h+6);this.pdf.setLineWidth(2);this.pdf.setDrawColor('#000');this.pdf.rect(M,this.y,CW,h);this.pdf.setLineWidth(size/40);lines.forEach((ln,i)=>this.pdf.text(ln,M+10,this.y+9+size*.9+i*size*1.35,{renderingMode:'fillThenStroke'}));this.y+=h+8;this.pdf.setLineWidth(.5);}
 table(cols:{title:string;w:number}[],rows:string[][],size=10,check=false){const head=()=>{this.pdf.setFontSize(10);const titles=cols.map(c=>this.pdf.splitTextToSize(c.title,c.w-4) as string[]);const hh=Math.max(...titles.map(x=>x.length))*12+6;this.pdf.setFillColor('#e9eee6');this.pdf.rect(M,this.y,CW,hh,'F');this.pdf.setTextColor('#333');let x=M;cols.forEach((c,i)=>{titles[i].forEach((ln,j)=>this.pdf.text(ln,x+3,this.y+12+j*12));x+=c.w;});this.y+=hh+2;this.pdf.setTextColor('#000');};head();for(const row of rows){this.pdf.setFontSize(size);const cells=row.map((v,i)=>this.pdf.splitTextToSize(pdfText(v),cols[i].w-6) as string[]);const h=Math.max(...cells.map(c=>c.length))*size*1.3+8;if(this.room(h))head();let x=M;cells.forEach((c,i)=>{c.forEach((ln,j)=>this.pdf.text(ln,x+3,this.y+size+2+j*size*1.3));x+=cols[i].w;});if(check){this.pdf.setLineWidth(.8);this.pdf.rect(M+CW-13,this.y+3,9,9);}this.pdf.setDrawColor('#ccd3c8');this.pdf.setLineWidth(.4);this.pdf.line(M,this.y+h-2,M+CW,this.y+h-2);this.pdf.setDrawColor('#000');this.y+=h;}this.y+=6;}
 async image(hash:string,whose='A child'){const a=await assetData(hash);if(!a)throw Error(`${whose}’s drawing is missing from this computer. In Mail merge ▸ Letter review ▸ All letters, open their letter and click Download again.`);const url=`data:${a.mime};base64,${a.data}`;const p=this.pdf.getImageProperties(url);const maxH=(H-2*M)*.6;let w=CW,h=p.height*CW/p.width;if(h>maxH){h=maxH;w=p.width*h/p.height;}if(this.images>=2||this.y+h>BOTTOM){this.newPage(this.header);if(this.header){this.small(`${this.header} (continued)`,9,'#667');this.y+=6;}}this.pdf.addImage(url,'JPEG',M+(CW-w)/2,this.y,w,h);this.y+=h+10;this.images++;}
 // Day 2 packets are split among volunteers. Number only the sheets they receive.
 familyPages=new Map<number,string>();
 numberFamily(first:number,entry:string){
   const total=this.pages-first+1;
   for(let i=first;i<=this.pages;i++)this.familyPages.set(i,entry+' · Page '+(i-first+1)+' of '+total);
 }
 finish(){const n=this.pages;for(let i=1;i<=n;i++){this.pdf.setPage(i);this.pdf.setFontSize(this.bare.has(i)?7.5:10);this.pdf.setTextColor('#666');if(this.stamps[i])this.pdf.text(this.stamps[i],M,H-30);if(this.bare.has(i))this.pdf.text(`Page ${i} of ${n} · Confidential family information. Shred after December 26.`,W-M,H-30,{align:'right'});else{this.pdf.text(this.familyPages.get(i)??`Page ${i} of ${n}`,W-M,H-30,{align:'right'});this.pdf.text('Confidential family information. Shred after December 26.',M,H-18);}/* U2: the North Pole number on every page a team carries, on its own line between the content (BOTTOM) and the footer. Not on label sheets: the 5163 grid runs to 756pt. */if(this.phone&&!this.bare.has(i)){this.pdf.setFontSize(10);this.pdf.setTextColor(GREEN);this.pdf.text(`North Pole phone: ${this.phone}`,M,H-42);this.pdf.setTextColor('#666');}}this.pdf.setTextColor('#000');return this.pdf.output('arraybuffer');}
}
export function navigation(r:Route,s:Season){const st=routeStats(r,s);const stops=st.stops.filter(x=>x.firstAtBuilding).map(x=>navAddress(x.f));const size=Math.max(1,Math.min(9,s.settings.legSize));const urls:{url:string;from:number;to:number}[]=[];let origin=s.settings.depot,i=0;while(i<stops.length){const left=stops.length-i;const take=left<=size?left:Math.min(size+1,left-1);const seg=stops.slice(i,i+take);const dest=left<=size?s.settings.depot:seg.pop()!;urls.push({url:`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}${seg.length?`&waypoints=${encodeURIComponent(seg.join('|'))}`:''}&travelmode=driving`,from:i+1,to:i+take});origin=dest;i+=take;}return urls;}
export const navigationText=(r:Route,s:Season)=>[`Operation Santa ${r.label}. Open each link in the Google Maps app.`,...navigation(r,s).map((l,i)=>`Leg ${i+1} (stops ${l.from}–${l.to}${l.to===routeStats(r,s).places?' + back to the North Pole':''}): ${l.url}`)].join('\n');
type PageRange={first:number;last:number};
const rangeText=({first,last}:PageRange)=>first===last?String(first):`${first}-${last}`;

// Reserve two lines on the first page, then fill in absolute PDF page numbers once pagination is final.
function reservePrintGuide(doc:Doc,s:Season,duplex=false){
  const page=doc.pages,y=doc.y;
  doc.y+=39;
  return (stickers:PageRange,paper:PageRange[])=>{
    const pdf=doc.pdf;
    pdf.setPage(page);
    pdf.setFontSize(11);
    pdf.setTextColor('#214c3e');
    pdf.text(`Avery ${s.settings.labelFormat} stickers · ${stickers.first===stickers.last?'page':'pages'} ${rangeText(stickers)} · US Letter · 100% · single-sided`,M,y+10);
    pdf.setFontSize(10);
    pdf.setTextColor('#333');
    pdf.text(`Plain paper · ${paper.map(rangeText).join(', ')} · ${duplex?'two-sided':'single-sided'}`,M,y+25);
    pdf.setPage(doc.pages);
  };
}
async function cover(doc:Doc,r:Route,s:Season,version:number,duplex=false){const st=routeStats(r,s);const team=s.teams.find(t=>t.id===r.team);doc.newPage();const pdf=doc.pdf;pdf.setFillColor(GREEN);pdf.rect(0,0,W,30,'F');doc.y=M-20;doc.text('OPERATION SANTA · PASADENA JAYCEES',10,{color:'#555'});doc.text(r.label,34,{bold:true,color:GREEN,gap:2});doc.text(team?`${team.name} · Lead ${team.lead||'—'} · ${team.phone||'—'}`:'Team ________________   Lead ________________   Phone ______________',14,{gap:8});doc.text(`North Pole: ${s.settings.depot}`,10);if(s.settings.depotPhone)doc.text(`North Pole phone: ${s.settings.depotPhone}`,14,{bold:true,color:GREEN});doc.text(`${st.places} stops (${st.stops.length} families) · ${st.kids} children · ${st.bags} bags · leave ${clock(routeStatsStart(r,s))} · back about ${clock(st.finish)} (${duration(st.total)}, ${st.miles.toFixed(1)} mi est.)`,10,{gap:8});const guide=reservePrintGuide(doc,s,duplex);const map=routeMap(r,s,1200,600);if(map){pdf.addImage(map,'JPEG',M,doc.y,CW,CW*.5);doc.y+=CW*.5+6;doc.text(currentRoadRoute(r,s)?'Road map © OpenStreetMap contributors · NP = North Pole':'Streets © OpenStreetMap contributors · Numbers show stop order · NP = North Pole',10,{color:'#555',gap:8});}const legs=navigation(r,s);doc.text('Phone navigation: scan each code in order and open it in the Google Maps app (mobile browsers only allow 3 stops).',10,{gap:6});let x=M;for(const [i,l] of legs.entries()){if(x+100>W-M){x=M;doc.y+=118;}if(doc.y+118>BOTTOM){doc.newPage();x=M;}const qr=await QRCode.toDataURL(l.url,{width:240,margin:1});pdf.addImage(qr,'PNG',x,doc.y,92,92);pdf.setFontSize(10);pdf.text(`Leg ${i+1}: stops ${l.from}–${l.to}`,x,doc.y+104);pdf.link(x,doc.y,92,92,{url:l.url});x+=112;}doc.y+=124;doc.text(`Version ${version}. Travel times use ${currentRoadRoute(r,s)?'regional roads and typical road-class speeds':s.settings.speed+' mph straight-line estimates'}; confirm before departure. Shred all pages after December 26.`,10,{color:'#555'});return guide;}
const routeStatsStart=(r:Route,s:Season)=>{const [h,m]=(r.start||s.settings.start).split(':').map(Number);return h*60+m;};
function sheet(doc:Doc,r:Route,s:Season){doc.newPage(`${r.label} · Route sheet`);const st=routeStats(r,s);doc.heading(`${r.label} · Route sheet · ${st.places} stops (${st.stops.length} families)`,16);doc.table([{title:'#',w:26},{title:'ETA',w:46},{title:'FAMILY',w:74},{title:'ADDRESS + UNIT',w:100},{title:'GATE / ACCESS',w:74},{title:'PHONE',w:58},{title:'KIDS / BAGS',w:40},{title:'FLAGS',w:36},{title:'',w:14}],st.stops.map(({f,eta,stopLabel})=>[stopLabel,clock(eta),`${f.name}\n#${paperEntryId(f)}`,addressLines(f).join('\n'),accessText(f),phoneDisplay(f.phone),`${f.children.length} / ${bags(f,s.settings)}`,[f.flags.includes('spanish_speaker')?'ES':'',f.flags.includes('extra_toys')?'+T':'',f.flags.includes('adopt_a_family')?'AF':''].filter(Boolean).join(' '),'']),10,true);doc.text('ES = Spanish speaker · +T = extra toys · AF = adopt-a-family. Mark each stop delivered; call the North Pole about any missed stop.',10,{color:'#555'});}
function manifest(doc:Doc,r:Route,s:Season){doc.newPage(`${r.label} · Packing manifest`);doc.heading(`${r.label} · Packing manifest (load last stop first)`,15);const st=routeStats(r,s);const rows:string[][]=[];for(const {f,stopLabel} of [...st.stops].reverse()){const n=bags(f,s.settings);for(let b=0;b<n;b++){const kids=f.children.slice(b*s.settings.kidsPerBag,(b+1)*s.settings.kidsPerBag);rows.push([stopLabel,`#${paperEntryId(f)}`,`${f.name}`,`${b+1} of ${n}`,held(f)?'Held by coordinator: ask the North Pole':kids.map(c=>`${c.name} (${c.age}): ${c.first}`).join('\n'),'']);}}doc.table([{title:'STOP',w:36},{title:'ENTRY',w:52},{title:'FAMILY',w:90},{title:'BAG',w:42},{title:'CHILDREN · 1ST CHOICE',w:232},{title:'',w:16}],rows,10,true);}
async function letter(doc:Doc,f:Family,s:Season,o:{title:string;continued:string;right:string;delivery?:boolean;coordinator?:boolean},duplex?:boolean){doc.pad(duplex);doc.newPage(o.continued);const pdf=doc.pdf;pdf.setFillColor(GREEN);pdf.rect(M-12,doc.y-8,CW+24,44,'F');pdf.setTextColor('#fff');pdf.setFontSize(20);pdf.setLineWidth(.5);pdf.text(pdfText(o.title),M,doc.y+21,{renderingMode:'fillThenStroke'});pdf.setFontSize(10);pdf.text(pdfText(o.right),W-M,doc.y+19,{align:'right'});pdf.setTextColor('#000');doc.y+=48;if(held(f)){doc.text(`Entry ID: ${paperEntryId(f)}`,12);doc.box(HELD_FAMILY,13);return;}
 // Field labels, order and gift-table proportions follow the 2025 Word template (see docs/golden-2025-merge-format.md).
 doc.text(`Rudolph Route: ${rudolphLabel(f.rudolph)}`,10,{gap:2});/* Golden field 2: the 2025 template printed the label even with no answer (Dec 11 real-data run). */doc.text(`Eaton Status: ${f.hardship}`.trim(),10,{gap:2});doc.text(`Family Name: ${f.name||'Family'}`,16,{bold:true,gap:6});doc.text('Address',10,{bold:true,gap:1});for(const ln of addressLines(f))doc.text(ln,12,{gap:0});doc.y+=6;if(f.access||f.accessTranslation){doc.text('Gate Code or Other Notes',10,{bold:true,gap:2});doc.box(accessText(f),12);}const tags=familyTags(f);doc.text([`Phone Number: ${phoneDisplay(f.phone)}`,tags].filter(Boolean).join('   ·   '),11,{gap:8});doc.table(GIFT_COLS,f.children.map(giftRow),10);for(const section of familyNotes(f,o.delivery)){
   doc.room(36);
   doc.text(section.title,11,{bold:true,gap:2});
   for(const n of section.lines)doc.text(n,10);
 }doc.heading('Letters:',13);for(const c of f.children){doc.text(c.name||'Child',12,{bold:true,gap:2});const note=heldNote(c,!!o.coordinator);if(note)doc.text(note,11,{color:'#555'});if(note&&!o.coordinator)continue;if(noLetter(c))doc.text(NO_LETTER,11,{color:'#555'});const t=letterOf(c);if(t.trim())doc.text(t,11.5);if(c.translation?.trim()){doc.text('English translation',10,{bold:true,color:'#555',gap:2});doc.text(c.translation,11.5);}for(const a of c.files){if(a.state==='converted')for(const h of a.renders)await doc.image(h,`#${f.id}: ${c.name||'a child'}`);else if(a.state==='unsupported')doc.text(UNSUPPORTED_UPLOAD,10,{color:'#555'});}doc.y+=6;}}
type BagLabel={title:string;id:string;name:string;bag:number;of:number;kids:string;address:string};
function labels(doc:Doc,items:BagLabel[],s:Season,test=false){
  const fmt=s.settings.labelFormat;
  const compact=fmt==='5160';
  const g=compact?{cols:3,rows:10,w:189,h:72,x:13.5,y:36,dx:198}:{cols:2,rows:5,w:288,h:144,x:11.2,y:36,dx:301.5};
  const per=g.cols*g.rows;
  const cells=test?Array.from({length:per},()=>null):items;
  const pdf=doc.pdf;
  for(const [index,it] of cells.entries()){
    const slot=index%per;
    if(slot===0){
      doc.newPage();
      doc.bare.add(doc.pages);
      pdf.setTextColor('#333');
      pdf.setFontSize(10);
      pdf.text(test?'Plain US Letter · Print at 100%, then hold against a label sheet to check alignment.':`Bag labels · Avery ${fmt} · US Letter · Actual Size (100%) · Single-sided`,W/2,25,{align:'center'});
    }
    const x=g.x+(slot%g.cols)*g.dx,y=g.y+Math.floor(slot/g.cols)*g.h;
    if(!it){
      pdf.setDrawColor('#999');
      pdf.rect(x,y,g.w,g.h);
      pdf.setFontSize(9);
      pdf.text(`Avery ${fmt} · slot ${slot+1}`,x+10,y+20);
      continue;
    }
    pdf.setFontSize(compact?11:18);
    pdf.setLineWidth(.6);
    pdf.text(pdfText(it.title),x+12,y+(compact?18:26),{renderingMode:'fillThenStroke'});
    pdf.setFontSize(compact?7:10);
    const wrap=(text:string)=>pdf.splitTextToSize(pdfText(text),g.w-24) as string[];
    const maxLines=compact?5:8;
    const address=s.settings.labelAddress&&it.address?wrap(`Address: ${it.address}`).slice(0,maxLines-1):[];
    const identity=(compact
      ?wrap(`#${it.id} · ${it.name} · Bag ${it.bag} of ${it.of}`)
      :[`Entry ID: ${it.id} · Bag ${it.bag} of ${it.of}`,`Family Name: ${it.name}`].flatMap(wrap)
    ).slice(0,maxLines-address.length);
    const kids=(compact?wrap(it.kids.split('\n').join('; ')):it.kids.split('\n').flatMap(wrap))
      .slice(0,maxLines-identity.length-address.length);
    const lines=[...identity,...kids,...address];
    lines.forEach((line,i)=>pdf.text(line,x+12,y+(compact?30:46)+i*(compact?8.5:12.5)));
  }
}
const labelItems=(fams:{f:Family;title:string}[],s:Season)=>fams.flatMap(({f,title})=>{const n=bags(f,s.settings);return Array.from({length:n},(_,b)=>({title,id:paperEntryId(f),name:f.name,bag:b+1,of:n,kids:held(f)?'See coordinator':f.children.slice(b*s.settings.kidsPerBag,(b+1)*s.settings.kidsPerBag).map(c=>`${c.name.split(' ')[0]}, ${c.age}: ${c.first}`).join('\n'),address:addressLines(f).join(', ')}))});
export const versionOf=(r:Route,s:Season)=>s.prints.filter(p=>p.route===r.number).reduce((m,p)=>Math.max(m,p.version),0)+1;
async function routeInto(doc:Doc,r:Route,s:Season,o:Options){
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
  labels(doc,labelItems(st.stops.map(({f,stopLabel})=>({f,title:stopTitle(r.number,stopLabel)})),s),s);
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
  guide(stickers,plain);
  return {version,stickers,plain};
}
// printCheck lives in model.ts so the step bar can count blockers without loading jsPDF.
export {printCheck};
export async function packet(r:Route,s:Season,o:Options={}){const c=checks(r,s);if(c.errors.length)throw Error(c.errors.join('\n'));const doc=new Doc(await loadFont());const result=await routeInto(doc,r,s,o);return {bytes:doc.finish(),...result,pages:doc.pages};}
export async function combined(routes:Route[],s:Season,o:Options={}){const {errors}=printCheck(routes,s,{season:o.season});if(errors.length)throw Error(errors.slice(0,12).join('\n')+(errors.length>12?`\n…and ${errors.length-12} more`:''));const doc=new Doc(await loadFont());const versions:Record<number,number>={};const stickers:PageRange[]=[],plain:PageRange[]=[];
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
// R-PRT-5: pickup event check-in sheet, letters and labels, sorted by family name.
// One family that isn't ready (an Airtable hold, a letter to look at) used to stop the whole packet, and the reason showed
// at the top of the page, out of sight of the button (Nov 28 season run). Now the ready families print, and the check-in
// sheet lists the rest with why, so the coordinator can print them once they're sorted out.
export async function pickupPacket(s:Season,o:Options={}){const all=s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled').sort((a,b)=>a.name.localeCompare(b.name));if(!all.length)throw Error('No pickup families yet.');// A family not ready in Airtable stays out the same way routes leave it off, with Airtable's reason on the check-in sheet.
const checked=all.map(f=>({f,errors:pickupErrors(f,s)}));const fams=checked.filter(x=>!x.errors.length).map(x=>x.f);const excluded=checked.filter(x=>x.errors.length).map(x=>({f:x.f,reason:x.errors[0].replace(/^#\d+:\s*/,'')}));if(!fams.length)throw Error(`No pickup family is ready to print. ${checked.slice(0,12).map(x=>x.errors[0]).join(' ')}`);const doc=new Doc(await loadFont());const v=s.prints.filter(p=>p.route===0).length+1;doc.stamp=`Pickup event · v${v} · printed ${new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`;doc.newPage('Pickup check-in');doc.heading('Pickup event · Check-in',18);const guide=reservePrintGuide(doc,s,o.duplex);doc.table([{title:'ENTRY',w:52},{title:'FAMILY',w:120},{title:'RSVP',w:72},{title:'KIDS',w:34},{title:'BAGS',w:36},{title:'SIGNATURE',w:154}],fams.map(f=>[`#${paperEntryId(f)}`,f.name,f.rsvp.replaceAll('_',' '),String(f.children.length),String(bags(f,s.settings)),'\n_________________________']),10,false);if(excluded.length){doc.heading(`Not in this packet (${excluded.length})`,12);doc.table([{title:'ENTRY',w:52},{title:'FAMILY',w:120},{title:'WHY',w:296}],excluded.map(({f,reason})=>[`#${paperEntryId(f)}`,f.name,reason]),10,false);}for(const f of fams)await letter(doc,f,s,{title:`Pickup · ${f.name}`,continued:`Pickup · ${f.name}`,right:`#${paperEntryId(f)}`},o.duplex);doc.pad(o.duplex);const first=doc.pages+1;labels(doc,labelItems(fams.map(f=>({f,title:pickupTitle(f)})),s),s);guide({first,last:doc.pages},[{first:1,last:first-1}]);return {bytes:doc.finish(),version:v,pages:doc.pages,held:excluded.map(({f,reason})=>({id:f.id,name:f.name,reason}))};}
// Cleanup proof / coordinator holds: any set of families, letters only, by Entry ID.
export async function letterProof(fams:Family[],s:Season,title:string){const doc=new Doc(await loadFont());doc.stamp=`${title} · ${new Date().toLocaleString()}`;for(const f of [...fams].sort((a,b)=>a.id.localeCompare(b.id)))await letter(doc,{...f,flags:f.flags.filter(x=>x!=='do_not_share_with_volunteers')},s,{title:`${title} · #${paperEntryId(f)}`,continued:`${title} · #${paperEntryId(f)}`,right:'',coordinator:true});return {bytes:doc.finish(),pages:doc.pages};}
export async function labelTest(s:Season){const doc=new Doc(await loadFont());labels(doc,[],s,true);return doc.pdf.output('arraybuffer');}
export const fileStamp=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`};

import {sortingInformation,dayTwoPacket,sortingPlan,bagMark,stopTitle,pickupTitle,wish,demand,ageBands,type Batch,type Output} from './sorting';

// A separate plain-paper job. Never marks a route or pickup packet printed.
export async function sortingPdf(s:Season,batch:Batch,output:Output){
  const plan=sortingPlan(s);
  const doc=new Doc(await loadFont());
  const stamp=fileStamp();
  if(output==='demand'){
    if(!plan.wishing.length)throw Error('No families need toys yet.');
    const d=demand(plan.wishing);
    doc.stamp='Toy demand · '+stamp;
    doc.newPage('Toy demand');
    doc.heading('Toy demand · children per toy and age',17);
    doc.text(`${plural(d.children,'child','children')} in ${plural(plan.wishing.length,'family','families')}, including families still in Letter review. Same toy and age words as the wish lists.`,11);
    const cols=[{title:'Toy',w:104},...ageBands.map(a=>({title:a,w:48})),{title:'Total',w:48}];
    for(const [name,rows] of [['First choices',d.first],['Second choices',d.second]] as const){
      doc.heading(name+' · children',14);
      doc.table(cols,rows.map(r=>[r.label,...r.cells.map(n=>n?String(n):''),String(r.total)]),10,false);
    }
    doc.y+=10;
    doc.small('A choice that names two toys counts in both rows.'+(d.blankFirst?` ${plural(d.blankFirst,'child','children')} with no first choice.`:''),9,'#555');
    if(plan.uncounted)doc.small(`Not counted: ${plural(plan.uncounted,'family','families')} on hold, not ready, toy tag or special purchase.`,9,'#555');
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
  }else if(output==='volunteers'){
    const day=batch==='pickup'?'DAY 1    /    PICKUP FAMILIES':'DAY 2    /    TOY SORTING';
    doc.stamp=(batch==='pickup'?'Day 1 · Pickup families · ':'Day 2 · Toy sorting · ')+stamp;
    const per=Math.max(1,s.settings.kidsPerBag);
    for(const f of families){
      const bag=plan.bags.get(f.id)!;
      const count=bags(f,s.settings);
      doc.newPage(bag.title);
      const first=doc.pages;
      const packet=batch==='pickup'?null:dayTwoPacket(f);
      doc.small('OPERATION SANTA    /    '+day+(packet?'    /    '+packet.entry:''));
      doc.heading(bag.title,24);
      if(packet){
        doc.text(packet.total,16,{bold:true,gap:2});
        doc.text(packet.instructions,12,{gap:8});
        for(const q of packet.questions)doc.text(q,10,{gap:2});
      }
      const info=sortingInformation(f);
      if(info.length){
        doc.room(52);
        doc.heading('Additional Information',13);
        for(const line of info)doc.text(line,11);
      }
      if(packet){
        doc.room(72);
        doc.heading('Letters',14);
        for(const {child,translation,original} of packet.letters){
          doc.room(38);
          doc.text(child+(translation?' · English translation':''),11,{bold:true,gap:2});
          if(translation)doc.text(translation,11);
          if(translation&&original){
            doc.room(38);
            doc.text('Spanish original',11,{bold:true,gap:2});
          }
          if(original)doc.text(original,11,{gap:8});
        }
        doc.room(218);
        doc.heading('Wish list',14);
      }
      doc.text(`On each bag write "${bagMark(bag,count)}". Check off each child as you pack.`,12);
      if(!packet)doc.text('Use the choices first. Letter mentions are clues. Ask the lead about missing details.',11);
      const cols=[{title:'Child',w:packet?88:40},{title:'Age',w:56},{title:'First choice',w:packet?90:104},{title:'Second choice',w:packet?90:104},{title:'Letter mentions',w:packet?104:124},{title:'Done',w:40}];
      for(let b=0;b<count;b++){
        doc.room(150);
        doc.heading('Bag '+(b+1)+' of '+count,15);
        doc.table(cols,f.children.slice(b*per,(b+1)*per).map((c,i)=>{
          const w=wish(c);
          return [packet?packet.letters[b*per+i].child:String(b*per+i+1),w.age,w.first,w.second,w.mentions,''];
        }),11,true);
        doc.text('QA initials  ________',11,{gap:8});
      }
      if(packet)doc.numberFamily(first,packet.entry);
    }
  }else throw Error('Choose a print format.');
  return {bytes:doc.finish(),pages:doc.pages};
}
