import React from 'react';
import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {demoSeason,blankChild,paperEntryId,attachmentFrom} from './model';
import {solve} from './solver';
import {sortingPlan} from './sorting';
import {productionPlan,productionDefaults,runProduction,readEvidence,compareEvidence,saveDefaults,readDefaults} from './production';
import {ProductionRun} from './ProductionRun';
import type {Ctx} from './ui';

function fixture(){
 const s=demoSeason(9);
 Object.assign(s.settings,{fleet:2,shortRoutes:0});
 s.families.forEach((f,i)=>{
  Object.assign(f,{mode:i<2?'pickup':'home',status:'verified',street:(100+i)+' Test St',zip:'91101',geo:'manual',
    flags:[],raw:{'Toy Tag':'','Special Purchase':'','No Toys':'','Priority Level':'Priority '+(i===6?'1':'3')},
    children:[{...blankChild(f.id+'-1'),name:'Robin Example',age:'8',first:'Books',second:'Music',letter:'Hello Santa',clean:'Hello Santa',state:'approved'}]});
 });
 const [a,,b,c,d,e,,h,k]=s.families;
 a.raw['Special Purchase']='checked';b.raw['Toy Tag']='checked';c.raw['No Toys']='checked';d.raw['Special Purchase']='checked';
 e.children[0].first='';h.airtableFlags='Possible duplicate';k.status='cancelled';
 s.routes=solve(s).routes;
 return s;
}
it('orders three disjoint check-ins, preserving special pickup and distinguishing missing choices',()=>{
 const s=fixture(),p=productionPlan(s,productionDefaults(s));
 expect(p.errors).toEqual([]);
 expect(p.batches.pickup.map(x=>x.handling).sort()).toEqual(['ordinary','purchase']);
 expect(p.batches.special.map(x=>x.handling).sort()).toEqual(['donor','none','purchase']);
 expect(p.batches.standard.map(x=>x.family.id)).toEqual([s.families[6].id,s.families[5].id]);
 expect(p.excluded).toHaveLength(2);
 expect(Object.values(p.folders)).toEqual(['Committee','Pickup Packets','Special Packing Packets','Standard Packing Packets','Santa Routing Packets']);
 expect(p.files.filter(f=>f.kind==='checkin')).toHaveLength(3);
 expect(p.files.filter(f=>f.kind==='route')).toHaveLength(2);
 expect(sortingPlan(s).wishing).not.toContain(s.families[3]);
});
it('applies field mapping, priority order, subsets, formats and persistent defaults without changing other seasons',()=>{
 const s=fixture(),o=productionDefaults(s);
 o.fields.none='Skip toys';s.families[3].raw['Skip toys']='yes';
 o.order=['3','2','1','unassigned'];o.enabled.routes=false;o.enabled.stickers=false;
 o.folders.special='Pull first';o.format='5160';o.copies=4;
 const p=productionPlan(s,o);
 expect(p.errors).toEqual([]);
 expect(p.batches.standard[0].family.id).toBe(s.families[5].id);
 expect(p.files.some(f=>f.kind==='route'||f.kind==='stickers')).toBe(false);
 expect(p.files.some(f=>f.folder==='Pull first')).toBe(true);
 const m=new Map<string,string>();
 const storage={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}};
 saveDefaults(o,storage);expect(readDefaults(s,storage)).toEqual(o);
 expect(JSON.stringify([...m.values()])).not.toContain('Robin');
});
it('blocks collisions, unsafe paths, missing configured columns, conflicting pulls and stale route mixes',()=>{
 for(const mutate of [(o:ReturnType<typeof productionDefaults>)=>{o.folders.pickup='committee'},
   (o:ReturnType<typeof productionDefaults>)=>{o.folders.routes='../Elsewhere'},
   (o:ReturnType<typeof productionDefaults>)=>{o.fields.none='Typo'},
   (o:ReturnType<typeof productionDefaults>)=>{o.short=5}]){
   const s=fixture(),o=productionDefaults(s);mutate(o);expect(productionPlan(s,o).errors.length).toBeGreaterThan(0);
 }
 const s=fixture();s.families[2].raw['No Toys']='checked';
 expect(productionPlan(s,productionDefaults(s)).errors.join(' ')).toMatch(/conflict/i);
});
it('rejects duplicate, missing, wrong-stop and wrong-child-count evidence with equal totals',()=>{
 const a={id:'01',destination:'Pickup',children:2,handling:'purchase'},b={...a,id:'02'};
 for(const bad of [[a,a],[b],[a,{...b,destination:'Route 1 Stop 2'}],[a,{...b,children:1}],[a,{...b,handling:'ordinary'}]]){
   expect(()=>compareEvidence([a,b],bad)).toThrow();
 }
});
it('reads the final packet and check-in PDFs and reconciles every entry, including special handling',async()=>{
 const s=fixture(),o=productionDefaults(s);
 o.enabled.routes=false;o.enabled.pickupEvent=false;
 o.instructions.none='Confirm with the lead';
 const p=productionPlan(s,o),printed=new Map<string,ArrayBuffer>();
 await runProduction(s,o,async(file,bytes)=>{printed.set(file.name+file.folder,bytes)});
 expect(p.files.filter(f=>f.kind==='packets')).toHaveLength(6);expect(printed.size).toBe(p.files.length);
 for(const batch of ['pickup','special','standard'] as const){
   const expected=p.batches[batch].map(x=>paperEntryId(x.family)).sort();
   for(const kind of ['checkin','packets'] as const){
    const ids:string[]=[];
    for(const f of p.files.filter(f=>f.batch===batch&&f.kind===kind)){
     const bytes=printed.get(f.name+f.folder)!;
     const evidence=await readEvidence(bytes,kind);
     ids.push(...evidence.map(x=>x.id));
    }
    expect(ids.sort()).toEqual(expected);
   }
 }
},30000);
it('presents one production action and the five-folder preview in Mail merge',()=>{
 const s=fixture();
 const page=renderToStaticMarkup(<ProductionRun ctx={{s} as Ctx}/>);
 expect(page).toContain('Choose output folder');
 for(const folder of Object.values(productionDefaults(s).folders))expect(page).toContain(folder);
 expect(page).toContain('Save as defaults');
 expect(page).toContain('1 master and 3 group control lists');
 expect(page).toContain('Set Jaycee lead');
});
it('makes blocked routes actionable and shows both family and child exceptions',()=>{
 const s=fixture();s.routes=[];const f=s.families[3];f.geo='pending';f.lat=null;f.lon=null;
 const html=renderToStaticMarkup(<ProductionRun ctx={{s} as Ctx}/>);
 for(const text of ['Confirm 1 address','Planned','2 families · 2 children outside packing','Export without route packets','Includes 1 packing control list'])expect(html.includes(text),text).toBe(true);
});
it('offers independent packet extras per stage and rejects non-checkbox mappings',()=>{
 const s=fixture(),o=productionDefaults(s);
 o.extras.special.stickers=false;o.extras.pickup.letters=false;
 const p=productionPlan(s,o);
 expect(p.files.filter(f=>f.kind==='stickers').map(f=>f.batch)).toEqual(['pickup','standard']);
 expect(p.files.filter(f=>f.kind==='letters').map(f=>f.batch)).toEqual(['special','standard']);
 s.families[3].raw['No Toys']='unknown';
 expect(productionPlan(s,o).errors.join(' ')).toMatch(/checkbox/);
});
it('requires a deliberate partial run when an otherwise eligible family is still awaiting review',()=>{
 const s=fixture(),o=productionDefaults(s);
 s.families[0].children[0].state='flagged';
 expect(productionPlan(s,o).errors.join(' ')).toMatch(/before packing/);
 o.enabled.pickup=false;o.enabled.pickupEvent=false;
 expect(productionPlan(s,o).errors).toEqual([]);
});
it('prevents a saved unused mapping from silently dropping a checked special designation',()=>{
 const s=fixture(),o=productionDefaults(s);
 o.fields.none='';
 expect(productionPlan(s,o).errors.join(' ')).toMatch(/No Toys/);
});
it('maps a priority source and blocks a partial export with no configured priority field',()=>{
 const s=fixture(),o=productionDefaults(s);
 for(const f of s.families){f.raw.Tier=f.raw['Priority Level'];delete f.raw['Priority Level']}
 o.priorityField='Missing';
 expect(productionPlan(s,o).errors.join(' ')).toMatch(/priority/i);
 o.priorityField='Tier';
 expect(productionPlan(s,o).batches.standard[0].family.id).toEqual(s.families[6].id);
});
it('names a single short route correctly and gives held families a next step',()=>{
 const s=fixture();s.settings.shortRoutes=1;s.routes[0].short=true;
 const html=renderToStaticMarkup(<ProductionRun ctx={{s} as Ctx}/>);
 expect(html.includes('1 standard route · 1 short route ·')).toBe(true);
 expect(html.includes('Resolve in Airtable, then import again.')).toBe(true);
});
import {openPdf} from './prior-print';
async function content(bytes:ArrayBuffer){
 const task=await openPdf(bytes.slice(0));
 try{
  const pdf=await task.promise,rows:string[]=[];
  for(let n=1;n<=pdf.numPages;n++){
   const page=await pdf.getPage(n);
   rows.push((await page.getTextContent()).items.map(t=>'str' in t?t.str:'').join(' ').replace(/\s+/g,' '));
  }
  return rows;
 }finally{await task.destroy()}
}
it('separates every stock, job and sign-off, including the pickup event and route packets',async()=>{
 const s=fixture(),o=productionDefaults(s);
 o.format='5163';
 const files=new Map<string,string[]>(),versions=await runProduction(s,o,async(f,b)=>{files.set(f.folder+'/'+f.name,await content(b))});
 const get=(k:string)=>{expect(files.has(k),k).toBe(true);return files.get(k)!};
 const guide=get('Committee/00 Print and Distribution Guide.pdf');
 expect(guide).toHaveLength(1);
 expect(guide[0]).toMatch(/Printed.*Delivered/);
 expect(guide[0]).toContain('Digital');
 expect(guide[0]).not.toContain('Robin');
 expect(get('Pickup Packets/Event/Pickup Event Check-in and Signatures.pdf').join(' ')).toContain('SIGNATURE');
 expect(get('Pickup Packets/Event/Pickup Santa Letters.pdf').join(' ')).toContain('Letters:');
 expect(get('Pickup Packets/Event/Pickup Bag Labels – Avery 5163.pdf').join(' ')).toContain('Bag labels');
 expect(get('Pickup Packets/Packing/Packing Control List.pdf').join(' ')).toContain('Packed');
 expect(get('Committee/QA/Pickup QA.pdf').join(' ')).toMatch(/QA Team Checklist.*INITIALS/);
 expect(get('Standard Packing Packets/Priority 1.pdf').join(' ')).toContain('Priority 1');
 expect(get('Standard Packing Packets/Priority 3.pdf').join(' ')).toContain('Priority 3');
 expect(get('Santa Routing Packets/Bag Labels/Delivery Bag Labels – Avery 5163.pdf').join(' ').match(/Entry ID:/g)).toHaveLength(5);
 for(const [path,pages] of files){
  if(path.includes('Avery'))expect(pages.every(v=>v.includes('Avery 5163'))).toBe(true);
  else if(!path.includes('Guide'))expect(pages.join(' ')).not.toMatch(/Avery|QA initials|initials the volunteers letter/);
 }
 expect(versions.map(x=>x.route).sort()).toEqual([0,2,3]);
},30000);
it('respects combined priority stacks, configurable guide, pickup parts and print copies',()=>{
 const s=fixture(),o=productionDefaults(s);
 o.splitPriority=false;o.enabled.guide=false;o.enabled.eventLetters=false;o.enabled.bagLabels=false;o.enabled.pickupLabels=false;
 const p=productionPlan(s,o);
 expect(p.files.filter(f=>f.batch==='standard'&&f.kind==='packets')).toHaveLength(1);
 expect(p.files.some(f=>/Guide|Bag Labels|Santa Letters/.test(f.name))).toBe(false);
 expect(p.files.some(f=>/Signatures/.test(f.name))).toBe(true);
 o.printCopies.qa=0;
 expect(productionPlan(s,o).errors.join(' ')).toMatch(/copies/);
});
it('keeps reviewed child guidance specific to the matched child and out of reusable defaults',async()=>{
 const s=fixture(),o=productionDefaults(s),f=s.families[5],child=f.children[0];
 const {reviewPackingNote}=await import('./production');
 f.sourceNotes='Private information';
 reviewPackingNote(s,f,child,'Choose an age-appropriate book');
 const p=productionPlan(s,o);
 expect(p.followUp).toHaveLength(0);
 let body='';
 await runProduction(s,o,async(file,b)=>{if(file.name==='Priority 3.pdf')body=(await content(b)).join(' ')});
 expect(body).toContain('Choose an age-appropriate book');
 expect(body).not.toContain('Private information');
 expect(JSON.stringify(o)).not.toContain('age-appropriate book');
 child.name='Another child';
 expect(productionPlan(s,o).followUp).toHaveLength(1);
},30000);
it('explains that copy counts instruct the print lead and private letters stay in the export',()=>{
 const s=fixture(),html=renderToStaticMarkup(<ProductionRun ctx={{s} as Ctx}/>);
 expect(html.includes('Include Print and Distribution Guide')).toBe(true);
 expect(html.includes('Zero keeps private letters in the export for digital use only.')).toBe(true);
});
it('renders the guide from the selected files and copies even after renaming the committee folder',async()=>{
 const s=fixture(),o=productionDefaults(s);
 o.folders.committee='Operations';o.printCopies.qa=3;o.format='5160';
 o.enabled.routes=false;o.enabled.pickupEvent=false;o.enabled.letters=false;
 const p=productionPlan(s,o);
 const {guideRows}=await import('./distribution');
 const rows=guideRows(p.files,o);
 expect(rows.length).toBe(p.files.length-1);
 expect(rows.filter(r=>r.folder==='Operations'&&r.copies===3)).toHaveLength(3);
 expect(rows.filter(r=>r.stock==='Avery 5160')).toHaveLength(3);
 expect(rows.some(r=>r.stock==='Digital'||r.recipient==='Team captain'||r.recipient==='Pickup desk')).toBe(false);
});
it('exports a numerically ordered root master from exactly the selected packing lists, including special pickup once',async()=>{
 const s=fixture(),o=productionDefaults(s);
 s.packingLead='Jordan Example';
 const p=productionPlan(s,o),master=p.files.find(f=>f.kind==='master');
 expect(master?.folder).toBe('');
 expect(master?.name).toBe('Master Packing Control List.pdf');
 const want=Object.values(p.batches).flat().map(r=>paperEntryId(r.family)).sort((a,b)=>Number(a)-Number(b));
 expect(master?.entries?.map(e=>paperEntryId(e.family))).toEqual(want);
 const {distribution}=await import('./distribution');
 expect(distribution(master!,o).recipient).toMatch(/Jaycee/);
 o.enabled.standard=false;
 const subset=productionPlan(s,o);
 expect(subset.files.find(f=>f.kind==='master')?.entries).toHaveLength(5);
 expect(JSON.stringify(o)).not.toContain('Jordan');
 o.enabled.pickup=false;o.enabled.special=false;
 expect(productionPlan(s,o).files.some(f=>f.kind==='master')).toBe(false);
});
it.each(['5160','5163'] as const)('packs purchases first and prints ordered destination stickers with standard priorities on Avery %s',async format=>{
 const s=fixture(),o=productionDefaults(s);o.format=format;
 o.uploads=format==='5163';
 for(const f of s.families){
  f.additional='Loves painting.';
  f.sourceNotes='Committee only secret';
  f.access='Side entrance code 4591';
  Object.assign(f.children[0],{
   age:'35 months',gender:'Girl',letter:'Private draft',translation:'I like art.',
   clean:'Me gusta pintar. Side entrance code 4591\n[from uploaded document]\nWatercolors please.',
   files:[{...attachmentFrom('word','upload.docx','https://example.invalid/upload.docx',''),state:'converted'}],
  });
 }
 s.packingLead='Jordan Example';s.families[5].raw['Priority Level']='Priority 2';
 const p=productionPlan(s,o);
 const sheets=new Map<string,string>(),stickers=new Map<string,Awaited<ReturnType<typeof readEvidence>>>();
 await runProduction(s,o,async(file,bytes)=>{
  if(file.kind==='stickers')stickers.set(file.batch! ,await readEvidence(bytes,'stickers'));
  if(['packets','master','categories','route','guide'].includes(file.kind))sheets.set(file.name,(await content(bytes)).join(' '));
 });
 const special=sheets.get('Special purchases.pdf')!;
 for(const name of ['Priority 1.pdf','Priority 2.pdf','Special purchases.pdf','Toy tags.pdf','No toys.pdf']){
  const sheet=sheets.get(name)!;
  expect(sheet).toMatch(/Notes from the parent.*Loves painting.*Letters to Santa.*English translation.*I like art.*Original.*Me gusta pintar.*(Pack the toys|Check every child).*Age Gender.*Done Robin 35 months Girl/);
  expect(sheet).not.toMatch(/Private draft|Committee only secret|Side entrance|4591|uploaded document|example.invalid/);
  if(o.uploads)expect(sheet).toMatch(/Step 1 · Letters to Santa.*Watercolors please.*(Pack the toys|Check every child)/);
  else expect(sheet).not.toMatch(/Watercolors please|Uploads follow/);
 }
 expect(special).toMatch(/Pack the toys.*special purchase.*Child.*Age.*First choice.*Second choice.*Books.*Music/i);
 expect(special).not.toContain('Check every child');
 expect(sheets.get('Toy tags.pdf')).not.toContain('First choice');
 expect(sheets.get('No toys.pdf')).not.toContain('Pack the toys');
 expect(sheets.get('Priority 2.pdf')).toContain('Get your sticker at QA');
 for(const batch of ['special','standard'] as const){
  const rows=[...p.batches[batch]].sort((a,b)=>Number(paperEntryId(a.family))-Number(paperEntryId(b.family)));
  const actual=stickers.get(batch)!;
  expect(actual.map(r=>r.id)).toEqual(rows.flatMap(e=>Array(2).fill(paperEntryId(e.family))));
  expect(actual.map(r=>r.destination)).toEqual(rows.flatMap(e=>Array(2).fill(e.destination)));
  expect(actual.map(r=>r.priority)).toEqual(batch==='standard'?['2','2','1','1']:Array(6).fill(''));
 }
 expect(sheets.get('Master Packing Control List.pdf')).toMatch(/Jaycee.*Jordan Example.*Stage.*Pickup.*Special.*Standard/);
 expect(sheets.get('00 Print and Distribution Guide.pdf')).toMatch(/Master Packing Control List.*Jaycee/);
 expect(sheets.get('Toy categories.pdf')).toMatch(/Infant.*Teen/);
 expect(sheets.get('Route 02.pdf')).toMatch(/ETA ENTRY ID FAMILY/);
 expect(sheets.get('Route 02.pdf')).not.toMatch(/FLAGS|ES = Spanish/);
},30000);
