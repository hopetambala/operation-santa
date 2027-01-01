import palette from './brand/generated/print-colors.json';
import {jsPDF} from 'jspdf';
import {pdfText} from './merge';
import {assetData,packetFontUrl} from './native';
// US Letter in points, 1" margins (R-MRG-1).
export const W=612,H=792,M=72,CW=W-2*M,BOTTOM=H-54;
export const GREEN=palette.green;
let font: string | undefined;
export async function loadFont() {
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
export class Doc{pdf:jsPDF;y=M;header='';stamps:string[]=[];stamp='';phone='';bare=new Set<number>();images=0;started=false;constructor(fontData:string,private readAsset=assetData){this.pdf=new jsPDF({unit:'pt',format:'letter',compress:true});this.pdf.addFileToVFS('OperationSantaPacket.ttf',fontData);this.pdf.addFont('OperationSantaPacket.ttf','OperationSantaPacket','normal');this.pdf.setFont('OperationSantaPacket');this.pdf.setLineHeightFactor(1.3);}
 get pages(){return this.pdf.getNumberOfPages()}
 newPage(header=''){if(this.started)this.pdf.addPage();this.started=true;this.stamps[this.pages]=this.stamp;this.y=M;this.header=header;this.images=0;}
 pad(duplex?:boolean){if(duplex&&this.started&&this.pages%2===1){this.pdf.addPage();this.stamps[this.pages]=this.stamp;}}
 room(h:number){if(this.y+h>BOTTOM){this.newPage(this.header);if(this.header){this.small(`${this.header} (continued)`,10,palette.continued);this.y+=6;}return true;}return false;}
 small(t:string,size=10,color=palette.body){this.pdf.setFontSize(size);this.pdf.setTextColor(color);this.pdf.text(pdfText(t),M,this.y);this.y+=size*1.4;this.pdf.setTextColor(palette.black);}
 text(t:string,size=11,o:{bold?:boolean;x?:number;width?:number;color?:string;gap?:number}={}){const x=o.x??M,width=o.width??CW;this.pdf.setFontSize(size);this.pdf.setTextColor(o.color||palette.ink);this.pdf.setLineWidth(size/40);for(const ln of this.pdf.splitTextToSize(pdfText(t),width) as string[]){this.room(size*1.35);this.pdf.text(ln,x,this.y+size*.9,o.bold?{renderingMode:'fillThenStroke'}:undefined);this.y+=size*1.35;}this.y+=o.gap??4;this.pdf.setTextColor(palette.black);}
 heading(t:string,size=15){this.room(size*2.4);this.y+=4;this.text(t,size,{bold:true,color:GREEN,gap:6});}
 box(t:string,size=12){const lines=this.pdf.setFontSize(size).splitTextToSize(pdfText(t),CW-20) as string[];const h=lines.length*size*1.35+14;this.room(h+6);this.pdf.setLineWidth(2);this.pdf.setDrawColor(palette.black);this.pdf.rect(M,this.y,CW,h);this.pdf.setLineWidth(size/40);lines.forEach((ln,i)=>this.pdf.text(ln,M+10,this.y+9+size*.9+i*size*1.35,{renderingMode:'fillThenStroke'}));this.y+=h+8;this.pdf.setLineWidth(.5);}
 table(cols:{title:string;w:number}[],rows:string[][],size=10,check=false){const head=()=>{this.pdf.setFontSize(10);const titles=cols.map(c=>this.pdf.splitTextToSize(c.title,c.w-4) as string[]);const hh=Math.max(...titles.map(x=>x.length))*12+6;this.pdf.setFillColor(palette.tableFill);this.pdf.rect(M,this.y,CW,hh,'F');this.pdf.setTextColor(palette.body);let x=M;cols.forEach((c,i)=>{titles[i].forEach((ln,j)=>this.pdf.text(ln,x+3,this.y+12+j*12));x+=c.w;});this.y+=hh+2;this.pdf.setTextColor(palette.black);};head();for(const row of rows){this.pdf.setFontSize(size);const cells=row.map((v,i)=>this.pdf.splitTextToSize(pdfText(v),cols[i].w-6) as string[]);const h=Math.max(...cells.map(c=>c.length))*size*1.3+8;if(this.room(h))head();let x=M;cells.forEach((c,i)=>{c.forEach((ln,j)=>this.pdf.text(ln,x+3,this.y+size+2+j*size*1.3));x+=cols[i].w;});if(check){this.pdf.setLineWidth(.8);this.pdf.rect(M+CW-13,this.y+3,9,9);}this.pdf.setDrawColor(palette.tableRule);this.pdf.setLineWidth(.4);this.pdf.line(M,this.y+h-2,M+CW,this.y+h-2);this.pdf.setDrawColor(palette.black);this.y+=h;}this.y+=6;}
 async image(hash:string,whose='A child',maxH=(H-2*M)*.6){const a=await this.readAsset(hash);if(!a)throw Error(`${whose}’s drawing is missing from this computer. In Mail merge ▸ Letter review ▸ All letters, open their letter and click Download again.`);const url=`data:${a.mime};base64,${a.data}`;const p=this.pdf.getImageProperties(url);let w=CW,h=p.height*CW/p.width;if(h>maxH){h=maxH;w=p.width*h/p.height;}if(this.images>=2||this.y+h>BOTTOM){this.newPage(this.header);if(this.header){this.small(`${this.header} (continued)`,9,palette.continued);this.y+=6;}}this.pdf.addImage(url,'JPEG',M+(CW-w)/2,this.y,w,h);this.y+=h+10;this.images++;}
 // Sorting packets are split among volunteers. Number only the sheets they receive.
 familyPages=new Map<number,string>();
 numberFamily(first:number,entry:string){
   const total=this.pages-first+1;
   for(let i=first;i<=this.pages;i++)this.familyPages.set(i,entry+' · Page '+(i-first+1)+' of '+total);
 }
 finish(){const n=this.pages;for(let i=1;i<=n;i++){this.pdf.setPage(i);this.pdf.setFontSize(this.bare.has(i)?7.5:10);this.pdf.setTextColor(palette.footer);if(this.stamps[i])this.pdf.text(this.stamps[i],M,H-30);if(this.bare.has(i))this.pdf.text(`Page ${i} of ${n} · Confidential family information. Shred after December 26.`,W-M,H-30,{align:'right'});else{this.pdf.text(this.familyPages.get(i)??`Page ${i} of ${n}`,W-M,H-30,{align:'right'});this.pdf.text('Confidential family information. Shred after December 26.',M,H-18);}/* U2: the North Pole number on every page a team carries, on its own line between the content (BOTTOM) and the footer. Not on label sheets: the 5163 grid runs to 756pt. */if(this.phone&&!this.bare.has(i)){this.pdf.setFontSize(10);this.pdf.setTextColor(GREEN);this.pdf.text(`North Pole phone: ${this.phone}`,M,H-42);this.pdf.setTextColor(palette.footer);}}this.pdf.setTextColor(palette.black);return this.pdf.output('arraybuffer');}
}
