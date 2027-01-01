import palette from './brand/generated/print-colors.json';
import type {ProductionOptions,RunFile} from './production';
import {type Doc,GREEN} from './print-document';
import {pdfText} from './merge';

// A copy count is a print instruction. Never duplicate an assignment or a label inside a PDF.
export const printJobs={
 coverage:'Coverage and exceptions',demand:'Toy demand',qa:'QA checklist and master',letters:'Private letters',
 master:'Master packing control list',checkin:'Packing control lists',packets:'Packing packets',stickers:'Entry ID stickers',categories:'Toy categories',
 event:'Pickup signatures',eventLetters:'Pickup Santa letters',pickupLabels:'Pickup bag labels',
 route:'Team packets',deliveryLabels:'Delivery bag labels',
};
export type PrintJobKind=keyof typeof printJobs;
export const defaultCopies:Record<PrintJobKind,number>={
 master:1,coverage:1,demand:1,qa:1,letters:0,checkin:1,packets:1,stickers:1,categories:1,
 event:1,eventLetters:1,pickupLabels:1,route:1,deliveryLabels:1,
};
export function distribution(file:RunFile,o:ProductionOptions){
 const crew=file.batch==='pickup'?'Pickup packing':file.batch==='special'?'Special pulls':'Standard packing';
 const recipient={
  coverage:'Operations lead',exceptions:'Committee',demand:'Procurement',qa:'QA lead',letters:'Committee',
  master:'Jaycee lead',checkin:'Packing lead',packets:crew,stickers:file.batch==='standard'?'QA lead':crew,categories:'Sorting tables',event:'Pickup desk',
  eventLetters:'Pickup Santa',pickupLabels:'Pickup staging',route:'Team captain',deliveryLabels:'Route staging',guide:'Print lead',
 }[file.kind];
 const copies=file.kind==='guide'?1:o.printCopies[file.kind==='exceptions'?'coverage':file.kind];
 const labels=['stickers','pickupLabels','deliveryLabels'].includes(file.kind);
 const restricted=['master','guide','coverage','exceptions','qa','letters','demand','event','eventLetters','pickupLabels','route','deliveryLabels'].includes(file.kind);
 return {recipient,copies,restricted,stock:copies===0?'Digital':labels?'Avery '+o.format:'Plain'};
}
export function guideRows(files:RunFile[],o:ProductionOptions){
 const rows:{folder:string;title:string;recipient:string;copies:number;stock:string;restricted:boolean}[]=[];
 const routes=files.filter(f=>f.kind==='route');
 for(const folder of ["",...Object.values(o.folders)]){
  for(const file of files){
   if(file.folder.split('/')[0]!==folder||file.kind==='guide'||file.kind==='route'&&file!==routes[0])continue;
   const title=file.kind==='route'?'Team packets ('+routes.length+' PDFs)':file.name.replace(/ – Avery \d+\.pdf$|\.pdf$/,'');
   rows.push({folder:folder||'Run folder',title,...distribution(file,o)});
  }
 }
 return rows;
}
export function printDistributionGuide(doc:Doc,files:RunFile[],o:ProductionOptions){
 const rows=guideRows(files,o);
 const {pdf}=doc;
 doc.newPage();doc.bare.add(1);
 const line=(text:string,x:number,y:number,width:number,size=10,color=palette.distributionInk)=>{
  pdf.setTextColor(color).setFontSize(size);
  const value=pdfText(text);
  pdf.setFontSize(Math.min(size,size*width/Math.max(1,pdf.getTextWidth(value))));
  pdf.text(value,x,y);
 };
 const band=(y:number,fill:string)=>pdf.setFillColor(fill).rect(34,y-12,544,17,'F');
 line('OPERATION SANTA     /     PRINT LEAD',38,39,520,10,GREEN);
 line('Print and Distribution Guide',38,66,520,22,GREEN);
 line('US Letter · Single-sided · Print labels at 100% · Copies apply to each PDF.',38,87,530,11);
 line('Private = hand directly to the named role. Keep digital files with the committee.',38,104,535,10);
 band(130,GREEN);
 for(const [title,x,width] of [['Document',39,174],['Stock',233,61],['Copies',300,38],['Give to',346,94],['Access',445,43],['Printed',493,35],['Delivered',531,46]] as const)
  line(title,x,130,width,9,palette.paper);
 const step=Math.min(23,592/(rows.length+new Set(rows.map(r=>r.folder)).size));
 let y=130,group='';
 for(const row of rows){
  if(group!==row.folder){
   group=row.folder;y+=step;band(y,palette.distributionBand);line(group,39,y,530,11,GREEN);
  }
  y+=step;
  line(row.title,39,y,189);
  line(row.stock,233,y,62);
  line(row.copies?String(row.copies):'—',311,y,26);
  line(row.recipient,346,y,95);
  line(row.restricted?'Private':'Crew',445,y,44,9);
  if(row.copies)for(const x of [503,548])pdf.setDrawColor(palette.distributionCheckbox).setLineWidth(.7).rect(x,y-8,9,9);
  pdf.setDrawColor(palette.distributionRule).setLineWidth(.35).line(34,y+5,578,y+5);
 }
 line('Check every stack before handoff. Keep one team packet together for each route.',38,743,536,10,GREEN);
}
