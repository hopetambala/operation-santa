import {defaultCopies,printDistributionGuide} from './distribution';
import {notReadyReason,resolutionScope,type Child,notReady,paperEntryId,printCheck,plural,type Family,type Season,type Route,routeStats,clock} from './model';
import {groups,wish,giftException,sortingPlan,priority,fulfillmentAudit,validStickerCopies,packingList,qaRoster,type Group} from './sorting';
import {labelGrid,deliveryLabels,packet,pickupPacket,sortingPdf,stickerSheets} from './printing';
import {Doc,loadFont} from './print-document';
import {printQA,printWishList,packingAgeX} from './sorting-print';
import {openPdf} from './prior-print';

export const batches=['pickup','special','standard'] as const;
export type PackingBatch=typeof batches[number];
export const pulls=['purchase','donor','none'] as const;
type Pull=typeof pulls[number];
type Handling=Pull|'ordinary';
export const handlingNames:Record<Handling,string>={ordinary:'Standard',purchase:'Special Purchase',donor:'Toy Tag',none:'No Toys'};
export const folderNames={committee:'Committee',pickup:'Pickup Packets',special:'Special Packing Packets',standard:'Standard Packing Packets',routes:'Santa Routing Packets'};
export const optionLabels={
 pickup:'Day 1 pickup packing',special:'Day 2 special pulls',standard:'Day 2 standard packing',
 stickers:'Separate ID sticker sheets',pickupEvent:'Pickup event',eventRoster:'Event check-in and signatures',eventLetters:'Pickup Santa letters',pickupLabels:'Pickup bag labels',bagLabels:'Delivery bag labels',guide:'Include Print and Distribution Guide',routes:'Santa route packets',
 qa:'Private QA masters',letters:'Private letters',demand:'Toy demand',categories:'Toy categories',
 coverage:'Coverage and exceptions',
};
export type ProductionOptions={
 folders:typeof folderNames;splitPriority:boolean;printCopies:typeof defaultCopies;
 fields:Record<Pull,string>;
 priorityField:string;
 enabled:Record<keyof typeof optionLabels,boolean>;
 extras:Record<PackingBatch,Record<'qa'|'letters'|'stickers',boolean>>;
 order:Group[];
 format:'5160'|'5163';copies:number;
 instructions:Record<Pull|'pickup'|'standard',string>;
 standard:number;short:number;uploads:boolean;
};
export function productionDefaults(s:Season):ProductionOptions{
 return {splitPriority:true,printCopies:{...defaultCopies},priorityField:'',folders:{...folderNames},fields:{purchase:'Special Purchase',donor:'Toy Tag',none:'No Toys'},
   enabled:{guide:true,eventRoster:true,eventLetters:true,pickupLabels:true,bagLabels:true,pickup:true,special:true,standard:true,routes:true,stickers:true,qa:true,letters:true,demand:true,
    categories:true,coverage:true,pickupEvent:true},
   extras:{pickup:{qa:true,letters:true,stickers:true},special:{qa:true,letters:true,stickers:true},standard:{qa:true,letters:true,stickers:true}},
   order:[...groups],format:s.settings.labelFormat,copies:2,standard:s.settings.fleet-s.settings.shortRoutes,
   short:s.settings.shortRoutes,uploads:false,
   instructions:{pickup:'',standard:'',purchase:'Collect the designated purchase and confirm it with the committee.',
    donor:'Match the donor gifts to this Entry ID. Confirm every child with the lead.',
    none:'Check the No Toys designation with the lead. Confirm any remaining items.'}};
}
const storageKey='opsanta.production.v1';
type StorageApi=Pick<Storage,'getItem'|'setItem'>;
export function mergeDefaults(s:Season,o:ProductionOptions){
 const fallback=productionDefaults(s);
 return {...fallback,...o,enabled:{...fallback.enabled,...o.enabled},printCopies:{...defaultCopies,...o.printCopies},uploads:false};
}
export function readDefaults(s:Season,storage?:StorageApi){
 const fallback=productionDefaults(s);
 try{
  const raw=(storage??localStorage).getItem(storageKey);
  if(raw){
   const o=JSON.parse(raw) as ProductionOptions;
   if(o&&Array.isArray(o.order)&&o.folders&&o.fields&&o.enabled&&o.instructions)
    return mergeDefaults(s,o);
  }
 }catch{/* Storage may be unavailable on a locked profile. */}
 return fallback;
}
export function saveDefaults(o:ProductionOptions,storage?:StorageApi){
 // A privacy review applies only to this export. Never carry it to another roster.
 (storage??localStorage).setItem(storageKey,JSON.stringify({...o,uploads:false}));
}
export type PackingEntry={family:Family;destination:string;handling:Handling};
type Evidence={id:string;destination:string;children:number;handling:string;priority?:string;stage?:string};
type Kind='master'|'guide'|'eventLetters'|'pickupLabels'|'deliveryLabels'|'checkin'|'packets'|'stickers'|'qa'|'letters'|'categories'|'demand'|'coverage'|'exceptions'|'route'|'event';
export type RunFile={folder:string;name:string;kind:Kind;batch?:PackingBatch;entries?:PackingEntry[];route?:Route};
const masterName='Master Packing Control List.pdf';
const stageFor=(entry:PackingEntry)=>entry.family.mode==='pickup'?'Pickup':entry.handling==='ordinary'?'Standard':'Special';
const stickerPriority=(f:Family,batch:PackingBatch)=>{
 const level=priority(f);
 return batch!=='standard'?'':level==='unassigned'?'?':level;
};
const fieldNames={purchase:'Special Purchase',donor:'Toy Tag',none:'No Toys'};
const key=(s:string)=>s.trim().normalize('NFC').toLowerCase();
const byPaper=(a:PackingEntry,b:PackingEntry)=>paperEntryId(a.family).localeCompare(paperEntryId(b.family),'en',{numeric:true});
export function configurationErrors(o:ProductionOptions){
 const errors:string[]=[];
 const folders=Object.values(o.folders);
 for(const k of Object.keys(defaultCopies) as (keyof typeof defaultCopies)[]){
  const n=o.printCopies[k];
  if(!Number.isInteger(n)||n<(k==='letters'?0:1)||n>99)errors.push('Choose 1–99 print copies. Private letters can stay digital with zero copies.');
 }
 if(folders.some(n=>key(n)===key(masterName)||!n||n!==n.trim()||n.length>80||/^[.]|[.]$|[\\/:*?"<>|\x00-\x1f]/.test(n))||
    new Set(folders.map(key)).size!==folders.length)errors.push('Give each folder a different, valid name.');
 if(!validStickerCopies(o.copies)||!['5160','5163'].includes(o.format))errors.push('Choose 1–99 stickers per family and an Avery format.');
 if(![o.standard,o.short].every(n=>Number.isInteger(n)&&n>=0)||o.standard+o.short<1||o.standard+o.short>150)
   errors.push('Choose 1–150 routes in total.');
 if(o.order.length!==4||!groups.every(g=>o.order.includes(g)))errors.push('Use each priority once.');
 const names=Object.values(o.fields).filter(Boolean).map(key);
 if(new Set(names).size!==names.length)errors.push('Choose a different Airtable field for each pull.');
 if(Object.values(o.instructions).some(v=>v.length>140||/[\r\n]/.test(v)))errors.push('Keep each packing note to one line of 140 characters or fewer.');
 return errors;
}
function noteScope(f:Family,c:Child){
 return resolutionScope(f,JSON.stringify([c.id,c.letter,c.translation,c.files.map(a=>a.renders),f.sourceNotes,priority(f)]));
}
export function reviewPackingNote(s:Season,f:Family,c:Child,note:string){
 const value=note.trim();
 if(value.length>90||/[\r\n@]|https?:|www\.|(?:\d[ ().-]*){7}/i.test(value))throw Error('Use one short packing instruction without contact details.');
 const next=(s.packingNotes??[]).filter(n=>n.childId!==c.id);
 if(value)next.push({childId:c.id,scope:noteScope(f,c),note:value,at:new Date().toISOString(),actor:s.settings.actor});
 s.packingNotes=next;
}
function noteFor(s:Season,f:Family,c:Child){
 const match=s.packingNotes?.find(n=>n.childId===c.id);
 return match&&match.scope===noteScope(f,c)?match.note:'';
}
export function productionPlan(source:Season,o:ProductionOptions){
 const errors=configurationErrors(o);
 const columns=new Map<string,string>();
 for(const f of source.families)for(const k in f.raw)columns.set(key(k),k);
 const named=Object.values(o.fields);
 const inferred:string[]=[...columns.keys()].filter(k=>k==='priority'||k==='priority level');
 const priorityKey=o.priorityField?key(o.priorityField):inferred[0];
 if(source.families.length&&(!source.demo||o.priorityField)&&
    (!columns.has(priorityKey)||(!o.priorityField&&inferred.length!==1)))
    errors.push('Select the priority field in Airtable fields and packing order.');
 for(const prop of pulls){
  const column=columns.get(key(fieldNames[prop]));
  if(column&&key(column)!==key(o.fields[prop])&&source.families.some(f=>
     /^(checked|true|yes|1)$/i.test(String(f.raw[column]??'').trim())&&
     !/^(checked|true|yes|1)$/i.test(String(f.raw[columns.get(key(o.fields[prop]))??'']??'').trim())))
    errors.push('Keep the checked '+fieldNames[prop]+' records in their handling group.');
 }
 if(source.families.length&&(!source.demo||named.some(n=>columns.has(key(n)))))for(const name of named){
   if(name&&!columns.has(key(name)))errors.push('Missing Airtable column “'+name+'”. Map it or explicitly choose Unused.');
 }
 for(const name of named.filter(Boolean)){
  const column=columns.get(key(name));
  if(column&&source.families.some(f=>!/^($|checked|unchecked|true|false|yes|no|1|0)$/i.test(String(f.raw[column]??'').trim())))
    errors.push('Choose a checkbox column for “'+name+'”.');
 }
 // Only change the view of the checkbox fields for this run. Keep the original record.
 const families=source.families.map(f=>{
  const raw={...f.raw};
  if(o.priorityField){
   for(const name of Object.keys(raw))if(inferred.includes(key(name)))delete raw[name];
   raw.Priority=f.raw[columns.get(priorityKey)??'']??'';
  }
  for(const name of Object.keys(raw))if(Object.values(fieldNames).some(n=>key(n)===key(name)))delete raw[name];
  for(const prop of pulls)raw[fieldNames[prop]]=f.raw[columns.get(key(o.fields[prop]))??'']??'';
  return {...f,raw};
 });
 const s={...source,families,settings:{...source.settings,labelFormat:o.format}};
 const plan=sortingPlan(s,true),regular=sortingPlan(s);
 errors.push(...fulfillmentAudit(s,regular).errors);
 const sets:Record<PackingBatch,PackingEntry[]>={pickup:[],special:[],standard:[]};
 const excluded:{family:Family;reason:string}[]=[];
 const reasons=new Map(plan.skipped.map(x=>[x.family.id,x.reason]));
 for(const f of families){
  const bag=plan.bags.get(f.id);
  if(!bag){
   const reason=reasons.get(f.id)??(f.status==='cancelled'?'Cancelled':'Unclassified');
   excluded.push({family:f,reason});
   if(/letter review|stop moved|no children listed|missing from latest/i.test(reason)){
    const batch=f.mode==='pickup'?'pickup':giftException(f)?'special':'standard';
    if(o.enabled[batch]||(batch==='pickup'&&o.enabled.pickupEvent))
     errors.push('Resolve '+reason.toLowerCase()+' for #'+paperEntryId(f)+' before packing.');
   }
   if(/conflict|unclassified/i.test(reason))errors.push('Resolve conflicting or missing handling for #'+paperEntryId(f)+'.');
   continue;
  }
  const flag=giftException(f)?.status;
  const handling=flag==='special'?'purchase':flag==='donor'||flag==='none'?flag:'ordinary';
  const batch=f.mode==='pickup'?'pickup':handling==='ordinary'?'standard':'special';
  sets[batch].push({family:f,handling,destination:f.mode==='pickup'?'Pickup':bag.title});
 }
 sets.pickup.sort(byPaper);
 sets.special.sort((a,b)=>pulls.indexOf(a.handling as Pull)-pulls.indexOf(b.handling as Pull)||byPaper(a,b));
 sets.standard.sort((a,b)=>o.order.indexOf(priority(a.family))-o.order.indexOf(priority(b.family))||byPaper(a,b));
 const all=Object.values(sets).flat();
 if(new Set([...all,...excluded].map(x=>x.family.id)).size!==families.length||
    all.length+excluded.length!==families.length)errors.push('Reconcile duplicate or missing packing assignments.');
 const guidance=all.flatMap(({family:f,handling})=>handling!=='ordinary'?[]:
  packingList(f).rows.flatMap((row,i)=>row.choices.includes('Ask lead')?
    [{family:f,child:f.children[i],index:i,note:noteFor(s,f,f.children[i])}]:[]));
 const followUp=guidance.filter(row=>!row.note);
 const files:RunFile[]=[];
 const add=(folder:keyof typeof folderNames,name:string,kind:Kind,batch?:PackingBatch,entries?:PackingEntry[],section='',route?:Route)=>
  files.push({folder:o.folders[folder]+(section?'/'+section:''),name:name+'.pdf',kind,batch,entries,route});
 const enabled=o.enabled;
 const labelSuffix=' – Avery '+o.format;
 if(enabled.coverage&&families.length){
  add('committee','Coverage report','coverage');
  if(excluded.length||followUp.length)add('committee','Exceptions and holds','exceptions');
 }
 if(enabled.demand&&regular.wishing.length)add('committee','Toy demand','demand');
 for(const batch of batches){
  const entries=sets[batch];
  if(!enabled[batch]||!entries.length)continue;
  const prefix=folderNames[batch].replace(' Packets','');
  const section=batch==='pickup'?'Packing':'';
  if(enabled.qa&&o.extras[batch].qa)add('committee',prefix+' QA','qa',batch,entries,'QA');
  if(enabled.letters&&o.extras[batch].letters)add('committee',prefix+' private letters','letters',batch,entries,'Private Letters');
  add(batch,'Packing Control List','checkin',batch,entries,section);
  if(batch==='special'){
   for(const h of pulls){
    const rows=entries.filter(e=>e.handling===h);
    if(rows.length)add(batch,({purchase:'Special purchases',donor:'Toy tags',none:'No toys'})[h],'packets',batch,rows);
   }
  }else if(batch==='standard'&&o.splitPriority){
   for(const level of o.order){
    const rows=entries.filter(e=>priority(e.family)===level);
    if(rows.length)add(batch,level==='unassigned'?'Unassigned priority':'Priority '+level,'packets',batch,rows);
   }
  }else add(batch,'Packing packets','packets',batch,entries,section);
  if(enabled.stickers&&o.extras[batch].stickers)add(batch,'Entry ID Stickers'+labelSuffix,'stickers',batch,[...entries].sort(byPaper),section);
 }
 const master=files.filter(f=>f.kind==='checkin').flatMap(f=>f.entries??[]).sort(byPaper);
 if(master.length)files.push({folder:'',name:masterName,kind:'master',entries:master});
 if(enabled.categories)add('standard','Toy categories','categories');
 if(enabled.pickupEvent&&sets.pickup.length){
  if(enabled.eventRoster)add('pickup','Pickup Event Check-in and Signatures','event',undefined,undefined,'Event');
  if(enabled.eventLetters)add('pickup','Pickup Santa Letters','eventLetters',undefined,undefined,'Event');
  if(enabled.pickupLabels)add('pickup','Pickup Bag Labels'+labelSuffix,'pickupLabels',undefined,undefined,'Event');
 }
 const packingReady=!errors.length&&files.some(f=>f.kind==='packets');
 const normal=s.routes.filter(r=>r.kind==='normal');
 const mixChanged=normal.length!==o.standard+o.short||normal.filter(r=>r.short).length!==o.short;
 if(enabled.routes&&families.some(f=>f.mode==='home'&&f.status!=='cancelled'&&!notReady(f))){
  if(mixChanged)errors.push('Plan the selected route counts before exporting route packets.');
  errors.push(...printCheck(s.routes,s,{season:true}).errors);
  for(const route of s.routes)if(route.ids.length)add('routes','Route '+String(route.number).padStart(2,'0'),'route',undefined,undefined,'Team Packets',route);
  if(enabled.bagLabels&&s.routes.some(r=>r.ids.length))add('routes','Delivery Bag Labels'+labelSuffix,'deliveryLabels',undefined,undefined,'Bag Labels');
 }
 if(!files.length)errors.push('Choose at least one available document.');
 if(files.length&&enabled.guide)files.unshift({folder:o.folders.committee,name:'00 Print and Distribution Guide.pdf',kind:'guide'});
 return {s,plan,regular,guidance,followUp,batches:sets,excluded,files,packingReady,folders:o.folders,errors:[...new Set(errors)],mixChanged};
}
export type ProductionPlan=ReturnType<typeof productionPlan>;

function evidence(entry:PackingEntry):Evidence{
 return {id:paperEntryId(entry.family),destination:entry.destination,handling:entry.handling,children:entry.family.children.length};
}
export function compareEvidence(expected:Evidence[],actual:Evidence[]){
 const remaining=new Map(expected.map(row=>[row.id,row]));
 if(remaining.size!==expected.length)throw Error('Duplicate Entry ID in packing roster.');
 for(const row of actual){
  const match=remaining.get(row.id);
  if(!match||match.children!==row.children||match.destination!==row.destination||match.handling!==row.handling)
   throw Error('Packet and check-in mismatch for Entry ID '+row.id+'. Check for a duplicate, missing child or changed assignment.');
  remaining.delete(row.id);
 }
 if(remaining.size)throw Error('Missing packet or check-in for Entry ID '+remaining.keys().next().value+'.');
}
const handlingFrom=(label:string)=>label==='Standard'||label.startsWith('Wish list')?'ordinary':
 pulls.find(h=>handlingNames[h]===label)??'unknown';

// Parse the actual print stream, using only the fixed fields of the US Letter
// layouts. Never search the free-form notes for numbers or names.
export async function readEvidence(bytes:ArrayBuffer,kind:'master'|'checkin'|'packets'|'stickers'){
 const task=await openPdf(bytes.slice(0));
 const result:Evidence[]=[];
 let current:Evidence|undefined,firstPage=0,lastPage=0;
 try{
  const pdf=await task.promise;
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i);
   const {items}=await page.getTextContent({disableNormalization:true});
   const parts=items.flatMap(t=>'str' in t&&t.str.trim()?[{x:t.transform[4],y:792-t.transform[5],size:t.height,t:t.str.trim()}]:[]);
   const at=(x:number,y:number)=>parts.filter(v=>Math.abs(v.x-x)<.6&&Math.abs(v.y-y)<.6).map(v=>v.t).join('');
   if(kind==='master'||kind==='checkin'){
    for(const {x,y,t} of parts){
     if(Math.abs(x-75)>.5||!t.startsWith('#'))continue;
     result.push({id:t.slice(1),children:Number(at(145,y)),destination:at(197,y),handling:handlingFrom(at(347,y)),...(kind==='master'?{stage:at(447,y)}:{})});
    }
   }else if(kind==='stickers'){
    const g=labelGrid(parts.some(p=>p.t.includes('Avery 5160'))?'5160':'5163');
    for(const item of parts.filter(p=>p.size>18)){
     const left=g.x+Math.floor((item.x-g.x)/g.dx)*g.dx;
     const top=g.y+Math.floor((item.y-g.y)/g.h)*g.h;
     const below=parts.filter(p=>p.x>=left&&p.x<left+g.w&&p.y>item.y&&p.y<top+g.h);
     result.push({id:item.t,children:0,handling:'',destination:below.find(p=>/^(Route |Awaiting route)/.test(p.t))?.t??'',
      priority:below.find(p=>/^[123?]$/.test(p.t))?.t??''});
    }
   }else{
    const id=at(173,147),destination=at(72,105);
    const footer=parts.find(p=>Math.abs(p.y-762)<.5&&p.t.startsWith('Entry ID:'))?.t;
    const match=footer?.match(/^Entry ID: (.+) · Page (\d+) of (\d+)$/);
    if(!match||!id||match[1]!==id)throw Error('Missing or incorrect family page number on page '+i+'.');
    if(+match[2]===1){
     if(i!==lastPage+1)throw Error('Incomplete family packet before page '+i+'.');
     firstPage=i;lastPage=i+Number(match[3])-1;
     const header=parts.find(p=>p.x>300&&Math.abs(p.y-72)<.5)?.t??'';
     current={id,children:0,destination,handling:handlingFrom(header)};
     result.push(current);
    }
    if(!current||current.id!==id||current.destination!==destination||
      i!==firstPage+Number(match[2])-1||lastPage!==firstPage+Number(match[3])-1)
      throw Error('Mixed or out-of-order packet pages for Entry ID '+id+'.');
    // The age column is a fixed single-line field. Ignore free text outside the packing table.
    const ageHeader=parts.find(p=>p.t==='Age'&&Math.abs(p.x-packingAgeX)<.5&&Math.abs(p.size-10)<.5);
    if(ageHeader)current.children+=parts.filter(p=>p.y>ageHeader.y&&Math.abs(p.x-packingAgeX)<.5&&Math.abs(p.size-11)<.5).length;
   }
   page.cleanup();
  }
  if(kind==='packets'&&lastPage!==pdf.numPages)throw Error('Missing final packet page.');
 }finally{await task.destroy()}
 return result;
}

function checkIn(doc:Doc,batch:PackingBatch,entries:PackingEntry[]){
 doc.stamp=folderNames[batch]+' · Packing Control List';
 doc.newPage(doc.stamp);
 doc.heading(folderNames[batch]+' · Packing Control List',18);
 doc.text(plural(entries.length,'family','families')+' · '+plural(entries.reduce((n,e)=>n+e.family.children.length,0),'child','children'),12);
 doc.text('Match the Entry ID and child count to the packet. Initial after packing. QA signs its own roster.',11);
 doc.table([{title:'Entry ID',w:70},{title:'Children',w:52},{title:'Destination',w:150},{title:'Handling',w:120},{title:'Packed by',w:76}],
  [...entries].sort(byPaper).map(({family:f,handling,destination})=>
   ['#'+paperEntryId(f),String(f.children.length),destination,handlingNames[handling],'________']),10);
}
function masterList(doc:Doc,entries:PackingEntry[],lead?:string){
 doc.stamp='Master Packing Control List · Jaycee lead';
 doc.newPage(doc.stamp);
 doc.heading('Master Packing Control List',18);
 doc.text(plural(entries.length,'family','families')+' · '+plural(entries.reduce((n,e)=>n+e.family.children.length,0),'child','children'),12);
 doc.text('Jaycee lead   '+(lead?.trim()||'________________________________'),12);
 doc.text('Copy packed status from each stage list. Resolve gaps with the packing leads. QA records approval separately.',11);
 doc.table([{title:'Entry ID',w:70},{title:'Children',w:52},{title:'Destination',w:150},{title:'Handling',w:100},{title:'Stage',w:54},{title:'Packed',w:42}],
  entries.map(e=>['#'+paperEntryId(e.family),String(e.family.children.length),e.destination,handlingNames[e.handling],stageFor(e),'____']),10);
}
function packing(entry:PackingEntry,o:ProductionOptions,s:Season){
 const list=packingList(entry.family,o.uploads);
 const h=entry.handling;
 if(h==='purchase'){
  return {...list,questions:[],toysPerChild:2,read:'Confirm Special Purchase',
    packing:['Jaycees, start the bag with the special purchase. Ask the lead before adding any other toys.',o.instructions[h]].filter(Boolean).join(' '),
    total:list.summary+' · Special Purchase',columns:['Child','Age','Gender','First choice','Second choice','Done'],
    rows:list.rows.map((row,i)=>{
     const {first,second}=wish(entry.family.children[i]);
     return {...row,choices:[first,second].map(v=>v==='—'?'Ask lead':v)};
    }),
    label:'Confirm at QA',stick:'Match this Entry ID to the packing control list.',
    bring:'Bring all bags and this packet to QA together. Confirm every child with the lead.'};
 }
 if(h!=='ordinary'){
  const action=h==='none'?'Do not pull toys.':'Use the designated gifts. Do not pull standard toys.';
  return {...list,questions:[],toysPerChild:1,
    read:'Confirm '+handlingNames[h],packing:[action,o.instructions[h]].filter(Boolean).join(' '),
    total:list.summary+' · '+handlingNames[h],columns:['Child','Age','Gender','Handling','Done'],
    rows:list.rows.map(row=>({...row,choices:[handlingNames[h]]})),
    label:'Confirm at QA',stick:'Match this Entry ID to the packing control list.',
    bring:'Confirm each child with the lead before marking this family complete.'};
 }
 for(const [i,row] of list.rows.entries()){
  const note=noteFor(s,entry.family,entry.family.children[i]);
  if(note)row.choices=row.choices.map((v,j,choices)=>v!=='Ask lead'?v:j===choices.indexOf('Ask lead')?note:'See instruction');
 }
 const extra=o.instructions[entry.family.mode==='pickup'?'pickup':'standard'];
 return {...list,
  packing:[list.packing,extra].filter(Boolean).join(' '),
  ...(!o.enabled.stickers||!o.extras[entry.family.mode==='pickup'?'pickup':'standard'].stickers?{label:'Label each bag',stick:'Write Entry ID '+list.id+' on each bag.',bring:'Bring all bags and this packet to QA together.'}:{})};
}
async function render(p:ProductionPlan,o:ProductionOptions,file:RunFile):Promise<{bytes:ArrayBuffer;version?:number}>{
 const {s,plan}=p;
 const entries=file.entries??[],families=entries.map(e=>e.family);
 if(file.route)return packet(file.route,s,{duplex:false},true);
 if(file.kind==='deliveryLabels')return deliveryLabels(s);
 if(file.kind==='event'||file.kind==='eventLetters'||file.kind==='pickupLabels'){
  return pickupPacket(s,{duplex:false,part:file.kind==='event'?'signatures':file.kind==='eventLetters'?'letters':'labels'});
 }
 if(file.kind==='demand'||file.kind==='categories')return sortingPdf(s,'assigned',file.kind);
 if(file.kind==='stickers'){
  const details=file.batch==='pickup'?undefined:new Map(entries.map(e=>[paperEntryId(e.family),
    {destination:e.destination,priority:stickerPriority(e.family,file.batch!)}]));
  return stickerSheets(s,families,new Map(families.map(f=>[f.id,o.copies])),details);
 }
 const doc=new Doc(await loadFont());
 doc.stamp=file.batch?folderNames[file.batch]:'Committee · Private';
 switch(file.kind){
 case 'master':masterList(doc,entries,s.packingLead);break;
 case 'guide':printDistributionGuide(doc,p.files,o);break;
 case 'checkin':checkIn(doc,file.batch!,entries);break;
 case 'packets':
  for(const entry of entries)await printWishList(doc,packing(entry,o,s),entry.destination,file.batch==='pickup',
    entry.handling==='ordinary'?undefined:handlingNames[entry.handling],true);
  break;
 case 'letters':{
  const {letter}=await import('./printing');
  doc.stamp='Committee · Private letters';
  for(const f of families){
   const title=plan.bags.get(f.id)!.letter;
   await letter(doc,f,s,{title,continued:title,right:'Coordinator only · #'+paperEntryId(f)});
  }
  break;
 }
 case 'qa':{
  const roster=qaRoster(families,plan);
  if(entries.some(e=>e.handling!=='ordinary')){
   roster.sections[0].items=[
    'Match each Entry ID to its packet. Check every child once.',
    'For Special Purchase and Toy Tag, confirm designated gifts with the lead.',
    'For No Toys, confirm the instruction with the lead. Do not pull toys.',
    'For standard packing, follow the quantity printed on the packet.',
   ];
  }
  const last=roster.sections.at(-1)!.items;
  if(file.batch==='standard'&&o.enabled.stickers&&o.extras.standard.stickers)
   last.unshift('Give the volunteer a sticker for each bag. Verify Entry ID, route and stop. Ask the lead before backfilling Priority 2.');
  last[last.length-1]='After inspecting the bags, initial this master list once per family. Return any incomplete bags to the packing lead.';
  printQA(doc,roster);break;
 }
 case 'coverage':{
  doc.newPage('Committee · Coverage');doc.heading('Packing and route coverage',18);
  doc.text(plural(s.families.length,'family','families')+' · '+plural(s.families.reduce((n,f)=>n+f.children.length,0),'child','children'),12);
  for(const batch of batches){
   const rows=p.batches[batch];
   doc.text(folderNames[batch]+' · '+plural(rows.length,'family','families')+' · '+plural(rows.reduce((n,r)=>n+r.family.children.length,0),'child','children')+
    (o.enabled[batch]?'':' · Not selected'),11);
  }
  doc.text(plural(p.excluded.length,'family','families')+' outside packing. Check exceptions before dispatch.',11);
  doc.text('Confirm separate gifts and any missing choices with the lead. Printed packets do not confirm receipt.',11);
  if(s.routes.length)doc.table([{title:'Route',w:85},{title:'Type',w:80},{title:'Families',w:64},{title:'Children',w:64},{title:'Return',w:85},{title:'Team',w:90}],
    s.routes.map(r=>{const t=routeStats(r,s);return [r.label,r.short?'Short':'Standard',String(r.ids.length),String(t.kids),clock(t.finish),r.team?'Assigned':'Unassigned']}));
  break;
 }
 case 'exceptions':
  doc.newPage('Committee · Exceptions');doc.heading('Exceptions and holds',18);
  if(p.excluded.length)doc.table([{title:'Entry ID',w:72},{title:'Children',w:60},{title:'Reason',w:336}],
   p.excluded.map(({family:f,reason})=>['#'+paperEntryId(f),String(f.children.length),notReady(f)?notReadyReason(f)+'. Resolve in Airtable, then import again.':reason]));
  if(p.followUp.length){
   doc.heading('Missing toy choices',15);
   doc.text('Review the letter and committee notes. Confirm instructions with the packing lead before handoff.',11);
   doc.table([{title:'Entry ID',w:72},{title:'Child',w:65},{title:'Destination',w:166},{title:'Action',w:165}],
    p.followUp.map(({family:f,index})=>['#'+paperEntryId(f),String(index+1),plan.bags.get(f.id)!.title,'Ask lead for guidance']));
  }
  break;
 default:throw Error('Unsupported production document.');
 }
 return {bytes:doc.finish()};
}

export async function runProduction(source:Season,o:ProductionOptions,
 save:(file:RunFile,bytes:ArrayBuffer,index:number)=>Promise<void>){
 const p=productionPlan(source,o);
 if(p.errors.length)throw Error(p.errors[0]);
 const actual={pickup:[] as Evidence[],special:[] as Evidence[],standard:[] as Evidence[]};
 const lists=new Map<PackingBatch,Evidence[]>();
 const versions:{route:number;version:number}[]=[];
 for(const [index,file] of p.files.entries()){
  const {bytes,version}=await render(p,o,file);
  if(file.kind==='master'){
   const rows=await readEvidence(bytes,'master');
   const checked=[...lists.values()].flat();
   compareEvidence(checked,rows);
   const ordered=[...checked].sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
   if(rows.some((r,i)=>r.id!==ordered[i].id||r.stage!==stageFor(file.entries![i])))
    throw Error('Master list order or packing stage does not match the packing control lists.');
  }
  if(file.batch&&file.entries){
   const expected=file.entries.map(evidence);
   if(file.kind==='checkin'||file.kind==='packets'){
    const rows=await readEvidence(bytes,file.kind);
    compareEvidence(expected,rows);
    if(file.kind==='checkin')lists.set(file.batch,rows);
    else actual[file.batch].push(...rows);
   }else if(file.kind==='stickers'){
    const stickers=await readEvidence(bytes,'stickers');
    const wanted=[...p.batches[file.batch]].sort(byPaper);
    if(stickers.length!==wanted.length*o.copies||stickers.some((st,i)=>{
     const e=wanted[Math.floor(i/o.copies)];
     return st.id!==paperEntryId(e.family)||st.destination!==(file.batch==='pickup'?'':e.destination)||
       st.priority!==stickerPriority(e.family,file.batch!);
    }))throw Error('Check sticker count, Entry ID, destination and priority for '+file.batch+'.');
   }
  }
  await save(file,bytes,index);
  if(version!==undefined&&(file.route||!versions.some(v=>v.route===0)))versions.push({route:file.route?.number??0,version});
 }
 for(const batch of batches)if(o.enabled[batch]&&p.batches[batch].length){
  const expected=p.batches[batch].map(evidence);
  compareEvidence(expected,lists.get(batch)??[]);
  compareEvidence(lists.get(batch)??[],actual[batch]);
 }
 return versions;
}
