import {expect,it,vi} from 'vitest';
import {jsPDF} from 'jspdf';
import {convert} from './attachments';

// Run PDF.js against actual PDF bytes with its Node canvas in place of a browser canvas.
vi.mock('pdfjs-dist',async()=>{
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 return {getDocument,GlobalWorkerOptions:{}};
});

it('retains the fifth uploaded PDF page and stores each converted page in order',async()=>{
 const doc=new jsPDF({unit:'pt',format:[108,144]});
 for(let i=1;i<=5;i++){
  if(i>1)doc.addPage();
  doc.setFillColor(i*35,0,0).rect(0,0,108,144,'F');
 }
 const {createCanvas}=await import('@napi-rs/canvas');
 vi.stubGlobal('document',{createElement:()=>{
  const canvas=createCanvas(1,1);
  return Object.assign(canvas,{toBlob:(done:(blob:Blob)=>void)=>done(new Blob([new Uint8Array(canvas.toBuffer('image/jpeg'))]))});
 }});
 try{
  const images:string[]=[];
  const result=await convert(new Uint8Array(doc.output('arraybuffer')),'application/pdf',async bytes=>{
   images.push(Buffer.from(bytes).toString('base64'));
   return 'render-'+images.length;
  });
  expect(result.renders).toEqual(['render-1','render-2','render-3','render-4','render-5']);
  expect(new Set(images).size).toBe(5);
 }finally{vi.unstubAllGlobals()}
});

it('keeps a symbol-only wish and mixed text in Step 1 without printing the placeholder',async()=>{
 const {demoSeason}=await import('./model');
 const {sortingPdf}=await import('./printing');
 const {getDocument,OPS}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const {createCanvas}=await import('@napi-rs/canvas');
 const s=demoSeason(1);
 const f=s.families[0];
 const c=f.children[0];
 Object.assign(c,{letter:'🧸',clean:'🧸',state:'approved'});
 f.children.push({...c,id:'second',name:'Taylor',clean:'Please 🎨 paint'});
 vi.stubGlobal('document',{createElement:()=>createCanvas(72,72)});
 try{
  const {bytes}=await sortingPdf(s,'pickup','volunteers');
  const pdf=await getDocument({data:new Uint8Array(bytes)}).promise;
  try{
   const page=await pdf.getPage(1);
   const text=(await page.getTextContent()).items.map(t=>'str' in t?t.str:'').join(' ');
   expect(text).toMatch(/Letters to Santa.*Please.*paint.*Pack the toys/);
   expect(text).not.toMatch(/一|No letter this year|submitted online/);
   expect((await page.getOperatorList()).fnArray.filter(op=>op===OPS.paintImageXObject)).toHaveLength(2);
  }finally{await pdf.destroy()}
 }finally{vi.unstubAllGlobals()}
});
