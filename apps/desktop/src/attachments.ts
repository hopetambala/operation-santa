import palette from './brand/generated/print-colors.json';
import type {Season,Attachment,Family} from './model';
import {native,fetchAttachment,airtableGet,assetPut,fromB64} from './native';
// §11.3: download every upload right after import (links expire within hours) and convert once to print-ready JPEGs.
export type Patch={familyId:string;childId:string;attId:string;patch:Partial<Attachment>;appendText?:string};
export type Progress={done:number;total:number;converted:number;failed:number;unsupported:number};
const sniff=(b:Uint8Array,fallback:string)=>b[0]===0xff&&b[1]===0xd8?'image/jpeg':b[0]===0x89&&b[1]===0x50?'image/png':b[0]===0x25&&b[1]===0x50&&b[2]===0x44&&b[3]===0x46?'application/pdf':b[0]===0x50&&b[1]===0x4b?'application/zip':String.fromCharCode(...b.subarray(8,12))==='WEBP'?'image/webp':/^ftyp(heic|heix|mif1|msf1|hevc)/.test(String.fromCharCode(...b.subarray(4,12)))?'image/heic':String.fromCharCode(...b.subarray(0,3))==='GIF'?'image/gif':fallback;
// Print JPEGs are capped at this long edge below. Phone photos were decoded at full
// resolution first; createImageBitmap can scale during decode instead. WKWebView decode time was not measured.
const MAX_EDGE=2000;
export function imageSize(bytes:Uint8Array):{w:number;h:number}|null{
 if(bytes.length>=24&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);return {w:v.getUint32(16),h:v.getUint32(20)};}
 if(bytes.length>=10&&bytes[0]===0x47&&bytes[1]===0x49&&bytes[2]===0x46)return {w:bytes[6]|(bytes[7]<<8),h:bytes[8]|(bytes[9]<<8)};
 if(bytes.length<4||bytes[0]!==0xff||bytes[1]!==0xd8)return null;
 let i=2;while(i+8<bytes.length){if(bytes[i]!==0xff){i++;continue;}const marker=bytes[i+1];if(marker===0xff){i++;continue;}if(marker===0x00||marker===0x01||(marker>=0xd0&&marker<=0xd9)){i+=2;continue;}const len=(bytes[i+2]<<8)|bytes[i+3];const sof=marker>=0xc0&&marker<=0xcf&&marker!==0xc4&&marker!==0xc8&&marker!==0xcc;if(sof){const h=(bytes[i+5]<<8)|bytes[i+6],w=(bytes[i+7]<<8)|bytes[i+8];return w&&h?{w,h}:null;}if(len<2)return null;i+=2+len;}
 return null;
}
async function decode(blob:Blob):Promise<CanvasImageSource&{width:number;height:number}>{
 const opts:ImageBitmapOptions={imageOrientation:'from-image',resizeQuality:'high'};
 // 256KB reaches a JPEG size marker that sits after a large EXIF. Past that, skip the hint and decode as before.
 try{const dim=imageSize(new Uint8Array(await blob.slice(0,262144).arrayBuffer()));if(dim&&Math.max(dim.w,dim.h)>MAX_EDGE){if(dim.w>=dim.h)opts.resizeWidth=MAX_EDGE;else opts.resizeHeight=MAX_EDGE;}return await createImageBitmap(blob,opts);}
 catch{const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();return img}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}}
async function canvasJpeg(c:HTMLCanvasElement):Promise<Uint8Array<ArrayBuffer>>{const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/jpeg',.85));if(!b)throw Error('Could not encode the image.');return new Uint8Array(await b.arrayBuffer());}
export async function imageToJpeg(blob:Blob){const img=await decode(blob);const scale=Math.min(1,MAX_EDGE/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));const ctx=c.getContext('2d')!;ctx.fillStyle=palette.paper;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return canvasJpeg(c);}
// Store each page as it is rendered. A multi-page letter must never silently lose its last pages.
async function pdfToJpegs(bytes:Uint8Array<ArrayBuffer>,put:typeof assetPut){
 const pdfjs=await import('pdfjs-dist');
 const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
 pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false});
 try{
  const doc=await task.promise;
  const renders:string[]=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i);
   const base=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:Math.min(150/72,MAX_EDGE/Math.max(base.width,base.height))});
   const canvas=document.createElement('canvas');
   try{
    canvas.width=Math.round(viewport.width);
    canvas.height=Math.round(viewport.height);
    await page.render({canvasContext:canvas.getContext('2d')!,viewport}).promise;
    renders.push(await put(await canvasJpeg(canvas),'image/jpeg'));
   }finally{
    canvas.width=canvas.height=0;
    page.cleanup();
   }
  }
  return renders;
 }finally{await task.destroy()}
}
export async function docxText(bytes:Uint8Array<ArrayBuffer>){const JSZip=(await import('jszip')).default;const zip=await JSZip.loadAsync(bytes);const xml=await zip.file('word/document.xml')?.async('string');if(!xml)throw Error('Not a Word document.');const unescape=(t:string)=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&amp;/g,'&');return (xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g)||[]).map(p=>(p.match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g)||[]).map(t=>unescape(t.replace(/<[^>]+>/g,''))).join('')).filter(x=>x.trim()).join('\n');}
export async function convert(bytes:Uint8Array<ArrayBuffer>,mime:string,put=assetPut):Promise<{renders:string[];text?:string;unsupported?:string}>{const kind=sniff(bytes,mime);if(kind.startsWith('image/')){try{return {renders:[await put(await imageToJpeg(new Blob([bytes],{type:kind})),'image/jpeg')]}}catch{return {renders:[],unsupported:kind==='image/heic'?'HEIC photo could not be decoded here. Ask the family for a JPEG.':'Image could not be decoded.'}}}if(kind==='application/pdf'){return {renders:await pdfToJpegs(bytes,put)};}if(kind==='application/zip'){try{return {renders:[],text:await docxText(bytes)}}catch{return {renders:[],unsupported:'Zip file is not a Word document.'}}}return {renders:[],unsupported:`Unsupported file type (${kind||'unknown'}).`};}
// Only with Settings ▸ Advanced ▸ Airtable Sync on. Otherwise a fresh CSV export replaces expired links.
async function freshUrl(s:Season,f:Family,childIdx:number,a:Attachment){const {airtableBase:base,airtableTable:table,airtableSync}=s.settings;if(!airtableSync||!base||!table)return null;let fields:Record<string,unknown>|undefined;if(f.recordId)fields=(await airtableGet<{fields:Record<string,unknown>}>(`${base}/${encodeURIComponent(table)}/${f.recordId}`)).fields;else{const res=await airtableGet<{records:{fields:Record<string,unknown>}[]}>(`${base}/${encodeURIComponent(table)}?maxRecords=1&filterByFormula=${encodeURIComponent(`{Entry ID}='${f.id.replace(/'/g,'')}'`)}`);fields=res.records[0]?.fields;}const list=fields?.[`Child #${childIdx}: Upload Letter to Santa`] as {id:string;url:string;filename:string}[]|undefined;const hit=list?.find(x=>x.id===a.airtableId)||list?.find(x=>x.filename===a.name);return hit?{url:hit.url,airtableId:hit.id}:null;}
type TemporaryAssets={put:typeof assetPut;signal:AbortSignal};
async function fetchWithRetry(url:string,signal?:AbortSignal){let last:unknown;for(let i=0;i<3;i++){signal?.throwIfAborted();try{const r=await fetchAttachment(url);signal?.throwIfAborted();if(r.status>=500||r.status===429){last=Error(`HTTP ${r.status}`);await new Promise(x=>setTimeout(x,800*2**i));continue;}return r;}catch(e){signal?.throwIfAborted();last=e;await new Promise(x=>setTimeout(x,800*2**i));}}throw last;}
export async function processOne(s:Season,f:Family,childIdx:number,a:Attachment,temporary?:TemporaryAssets):Promise<{patch:Partial<Attachment>;appendText?:string}>{if(a.kind==='gdoc'||a.kind==='other')return {patch:{state:'unsupported',error:'Letter submitted online. Paste the text into the cleaned letter.'}};if(!native)return {patch:{state:'failed',error:'Downloads run in the desktop app.',tries:a.tries+1}};let url=a.url,airtableId=a.airtableId;let r=await fetchWithRetry(url,temporary?.signal);if([401,403,410].includes(r.status)){let fresh=null;try{if(!temporary)fresh=await freshUrl(s,f,childIdx,a)}catch(e){return {patch:{state:'failed',error:`Link expired and Airtable refresh failed: ${e instanceof Error?e.message:e}`,tries:a.tries+1}}}if(!fresh)return {patch:{state:'failed',error:temporary?'Link expired. Start again with a fresh Airtable export.':'Link expired. Download a fresh CSV from Airtable and import it again; drawings download right after.',tries:a.tries+1}};url=fresh.url;airtableId=fresh.airtableId;r=await fetchWithRetry(url);}if(r.status!==200)return {patch:{state:'failed',error:`Download failed (HTTP ${r.status}).`,tries:a.tries+1,url,airtableId}};const bytes=fromB64(r.data);const original=temporary?'':await assetPut(bytes,r.contentType||'application/octet-stream');const out=await convert(bytes,r.contentType,temporary?.put);if(out.unsupported)return {patch:{state:'unsupported',hash:original,error:out.unsupported,url,airtableId}};return {patch:{state:'converted',hash:original,renders:out.renders,error:'',url,airtableId},appendText:out.text?`[from uploaded document]\n${out.text}`:undefined};}
export function pendingAttachments(s:Season,retryFailed=false){return s.families.flatMap(f=>f.children.flatMap((c,i)=>c.files.filter(a=>a.state==='pending'||a.state==='downloaded'||(retryFailed&&a.state==='failed')).map(a=>({f,c,childIdx:Number(c.id.split('-').pop())||i+1,a}))));}
// Four parallel downloads; each result is applied as soon as it lands so a crash loses at most four.
export async function processAll(s:Season,apply:(p:Patch)=>void,progress:(p:Progress)=>void,retryFailed=false,temporary?:TemporaryAssets){const todo=pendingAttachments(s,retryFailed);const p:Progress={done:0,total:todo.length,converted:0,failed:0,unsupported:0};progress({...p});let next=0;const worker=async()=>{while(!temporary?.signal.aborted&&next<todo.length){const t=todo[next++];let res:{patch:Partial<Attachment>;appendText?:string};try{res=await processOne(s,t.f,t.childIdx,t.a,temporary)}catch(e){res={patch:{state:'failed',error:String(e instanceof Error?e.message:e),tries:t.a.tries+1}}}apply({familyId:t.f.id,childId:t.c.id,attId:t.a.id,...res});p.done++;if(res.patch.state==='converted')p.converted++;else if(res.patch.state==='unsupported')p.unsupported++;else p.failed++;progress({...p});}};await Promise.all([worker(),worker(),worker(),worker()]);return p;}
export function applyPatch(d:Season,p:Patch){const f=d.families.find(x=>x.id===p.familyId);const c=f?.children.find(x=>x.id===p.childId);const a=c?.files.find(x=>x.id===p.attId);if(!f||!c||!a)return;Object.assign(a,p.patch);if(p.appendText&&!c.letter.includes(p.appendText)){c.letter=[c.letter,p.appendText].filter(Boolean).join('\n\n');if(c.state!=='approved')c.clean=c.letter;}}
