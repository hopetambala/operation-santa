import {additionalInformation,NO_LETTER,pdfText,rudolphLabel,UNSUPPORTED_UPLOAD} from './merge';
import {dispatchRosterErrors,resolutionScope,saveResolution,plural,paperEntryId,type Child,type Family,type Route,type Season,held,notReady,needsLook,letterOf,routeStats,printedStopLabels} from './model';

// CSV, workbook and Airtable sync all preserve the source columns in raw.
// Older seasons can use a Priority field even if it predates this feature.
export const groups=['1','2','3','unassigned'] as const;
export type Group=typeof groups[number];
// Schedule (Hope, 2026-12-15): pickup families are packed on Day 1 (Dec 20) for the Dec 21 pickup event;
// deliveries are packed on Day 2 (Dec 23), after routes are set when letters close at 5pm on Dec 20.
export type Batch='pickup'|Group|'assigned';
export type Output='volunteers'|'letters'|'demand'|'qa'|'categories';

export function priority(f:Family):Group {
  const keys=Object.keys(f.raw).filter(k=>/^priority(?:\s+level)?$/i.test(k.trim()));
  if(keys.length>1)return 'unassigned';
  const value=keys.length?String(f.raw[keys[0]]??'').trim():'';
  // Airtable omits empty fields on sync. A missing column and a blank cell both mean Priority 3.
  if(!value)return '3';
  // Airtable single-select labels can include the word "Priority".
  const level=value.replace(/^priority\s+/i,'');
  return level==='1'||level==='2'||level==='3'?level:'unassigned';
}

// Route packets and the pickup packet print their labels from these same two functions.
export const stopTitle=(route:number,stop:string)=>`Route ${route} – Stop ${stop}`;
export const pickupTitle=(f:Family)=>`Pickup – #${paperEntryId(f)}`;
// title: the label heading the bag is matched to. letter: the heading of the same family's packet letter page,
// used on the coordinator's private letters so each matches its packet page.
export type Bag={title:string;route:string;stop:string;letter:string};

// Airtable checkboxes the Letters table uses for toy sorting (2026 base field notes): a donor took the family's toy tag,
// or the committee is buying a specific gift. Both come out of the volunteer stacks so no one fills them twice.
// CSV exports write "checked"; sync sends true.
const checked=(f:Family,name:string)=>Object.entries(f.raw).some(([k,v])=>k.trim().toLowerCase()===name&&['true','checked','yes','1'].includes(String(v).trim().toLowerCase()));

// Keep the destination separate from the wording on screen. A hold
// always wins over a checked donor or committee box.
export function giftException(f:Family):{status:'donor'|'special'|'none'|'review';reason:string}|undefined{
  if(held(f)||f.children.some(c=>c.state==='do_not_print'))return {status:'review',reason:'Coordinator hold'};
  if(notReady(f))return {status:'review',reason:'Not ready in Airtable'};
  if(f.missing)return {status:'review',reason:'Missing from latest import'};
  if(!f.children.length)return {status:'review',reason:'No children listed'};
  if(['toy tag','special purchase','no toys'].filter(key=>checked(f,key)).length>1)
    return {status:'review',reason:'Conflicting gift arrangements. Confirm one in Airtable and import again.'};
  if(checked(f,'no toys'))return {status:'none',reason:'No Toys marked in Airtable. Pull separately.'};
  if(checked(f,'toy tag'))return {status:'donor',reason:'Toy tag: a donor is covering these gifts'};
  if(checked(f,'special purchase'))return {status:'special',reason:'Special purchase: the committee packs this family'};
}
export const noToys=(f:Family)=>giftException(f)?.reason??'';
// Letter review doesn't change a child's choices or age, so these families still count toward demand.
function notYet(f:Family,s:Season){
  if(f.children.some(c=>needsLook(c,s.settings.letterLimit)))return 'Needs letter review';
  if(f.children.some(c=>c.files.some(a=>['failed','pending','downloaded'].includes(a.state))))return 'Check uploads in Letter review';
  return '';
}

export type GiftStatus='pickup'|'delivery'|'waiting'|'donor'|'special'|'none'|'review'|'cancelled';
export function sortingPlan(s:Season,includePulls=false){
  const ready:Record<Group|'pickup',Family[]>={pickup:[],'1':[],'2':[],'3':[],unassigned:[]};
  const skipped:{family:Family;reason:string;counted:boolean}[]=[];
  // Every family that needs toys from the shelves, routed or not. The toy demand counts use these.
  const wishing:Family[]=[];
  let uncounted=0;
  // Deliveries that pass every check but are on no route yet. Said once, not listed as problems.
  const waiting:Family[]=[];
  const bags=new Map<string,Bag>();
  const stops=new Map<string,{route:Route;stop:string}>();
  for(const route of s.routes){
    const printed=printedStopLabels(route,s);
    for(const {f,stopLabel} of routeStats(route,s).stops)stops.set(f.id,{route,stop:stopLabel});
    if(printed)for(const id of route.ids){const now=stops.get(id);if(now&&printed.get(id)!==now.stop)stops.set(id,{...now,stop:''});}
  }
  // Classify each family once, including the children who must stay off
  // volunteer pages. Waiting deliveries still receive a sorting packet.
  function classify(family:Family):GiftStatus{
    if(family.status==='cancelled')return 'cancelled';
    const exception=giftException(family);
    if(exception&&(!includePulls||exception.status==='review')){
      skipped.push({family,reason:exception.reason,counted:false});
      uncounted++;
      return exception.status;
    }
    wishing.push(family);
    const at=family.mode==='pickup'?undefined:stops.get(family.id);
    const later=notYet(family,s)||(at&&!at.stop?`Stop moved since ${at.route.label} printed. Reprint it so the labels match.`:'');
    if(later){
      skipped.push({family,reason:later,counted:true});
      return 'review';
    }
    if(family.mode==='pickup'){
      bags.set(family.id,{title:pickupTitle(family),route:'Pickup',stop:'—',letter:`Pickup · ${family.name}`});
      ready.pickup.push(family);
      return 'pickup';
    }
    ready[priority(family)].push(family);
    if(!at){
      waiting.push(family);
      bags.set(family.id,{title:'Awaiting route',route:'Pending',stop:'—',letter:'Awaiting route'});
      return 'waiting';
    }
    bags.set(family.id,{title:stopTitle(at.route.number,at.stop),route:String(at.route.number),stop:at.stop,letter:`${at.route.label} · Stop ${at.stop}`});
    return 'delivery';
  }
  const accounting=s.packet||s.purgedAt?[]:s.families.map(family=>({family,status:classify(family)}));
  const byId=(a:Family,b:Family)=>a.id.localeCompare(b.id,'en',{numeric:true})||a.id.localeCompare(b.id);
  for(const group of groups)ready[group].sort(byId);
  // Same order as the pickup packet's check-in sheet.
  ready.pickup.sort((a,b)=>a.name.localeCompare(b.name)||byId(a,b));
  // The default batch ends with unassigned families so no routed family is left without a bag.
  const assigned=[...ready[1],...ready[2],...ready[3],...ready.unassigned];
  return {accounting,batches:{...ready,assigned},skipped,waiting,wishing,uncounted,bags};
}

// Match the first name on the bag label. Also accept “Last, First” imports.
function childName(c:Child){
  const [left,right]=pdfText(c.name).split(',',2);
  const [first,...rest]=(right?.trim()||left).trim().split(/\s+/);
  return {first,surnames:right?.trim()?[left,...rest]:rest};
}

export const sortingName=(c:Child,index:number)=>childName(c).first||'Child '+(index+1);

// Mask known contact details in text. Scanned uploads print as submitted.
function sortingText(f:Family){
  const words=(s:string)=>(s??'').match(/[\p{L}\p{N}]+/gu)??[];
  const privateValues=[f.street,f.name,f.email,f.phone,f.zip,f.access,f.accessTranslation,...words(f.name).filter(w=>w.length>1),
    ...f.children.flatMap(c=>childName(c).surnames.filter(w=>w.length>1))];
  const patterns=privateValues.map(v=>words(v).join('[^\\p{L}\\p{N}]*')).filter(Boolean);
  const known=patterns.length?new RegExp('(?<![\\p{L}\\p{N}])(?:'+patterns.join('|')+')(?![\\p{L}\\p{N}])','giu'):null;
  return (value:string,keepSymbols=false)=>{
    const text=(keepSymbols?value.replace(/[^\S\n]+/g,' ').trim():pdfText(value))
      .replace(/(?:\+?1[ .-]?)?(?:\(?\d{3}\)?[ .-]*)?\d{3}[ .-]*\d{4}\b|\S+@\S+|(?:https?:\/\/|www\.)\S+/gi,'[removed]')
      .replace(/\b\d{1,6}\s+(?:[\p{L}.'-]+\s+){1,5}(?:st|street|ave|avenue|rd|road|blvd|boulevard|drive|dr|lane|ln|way|place|pl|court|ct)\b\.?/giu,'[removed]');
    return known?text.replace(known,'[removed]'):text;
  };
}

// Entry ID stickers must be unambiguous even when priority groups print separately.
export function sortingIdError(families:Family[],plan:ReturnType<typeof sortingPlan>){
  const seen=new Set<string>();
  const selected=new Set(families.map(f=>paperEntryId(f)));
  for(const family of [...plan.batches.pickup,...plan.batches.assigned]){
    const id=paperEntryId(family);
    if(!selected.has(id))continue;
    if(!id||pdfText(id)!==id||id.includes('\n'))return `Check the printable Entry ID for ${family.id} before printing.`;
    if(seen.has(id))return `Two families share Entry ID ${id}. Correct the duplicate ID before printing.`;
    seen.add(id);
  }
}

export const qaColumns=['Entry ID','Family Name','Route #','Stop #','Initials'];
export function qaRoster(families:Family[],plan:ReturnType<typeof sortingPlan>){
  const rows=families.map(f=>{
    const {route,stop}=plan.bags.get(f.id)!;
    return {id:paperEntryId(f),name:pdfText(f.name).replace(/\s+/g,' ')||'—',route,stop};
  }).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true})||a.id.localeCompare(b.id));
  const pickup=families[0]?.mode==='pickup';
  const sections=[
    {title:'Toy Selection',items:[
      'Every child received the right # of toys, books, and stocking stuffer (as indicated on the volunteer packet)',
      'If a child wrote a letter, then toy selections should be chosen primarily based on that letter where possible',
      'The toy selected is age-appropriate (no small parts for kids under 3)',
      'All kids in one family are receiving roughly the same quality of toys (meaning, one kid’s toys are not “better” than the other kids)',
    ]},
    {title:'Toy Packaging',items:[
      'Every toy is labeled with the kid’s name',
      'There are no additional labels with another child’s name on the toy',
      'All toys that require batteries are packaged with batteries',
    ]},
    {title:'Once everything is good to go…',items:[
      ...(pickup||!rows.some(row=>row.route!=='Pending')?[]:['For bags with a route number, tag each bag and send it to its route station.']),
      ...(rows.some(row=>row.route==='Pending')?['Keep pending bags at QA by Entry ID. Check the updated roster before sending them to a route.']:[]),
      'QA Volunteer checks off that family’s entry ID from the master list and initials the volunteers letter',
    ]},
  ];
  return {rows,sections};
}

type Upload={hash:string}|{text:string};
// Word uploads are stored as extracted paragraphs alongside the typed signup response.
// Only use the converted portion retained in the reviewed copy.
function childUploads(c:Child):Upload[]{
  const uploads:Upload[]=[];
  if(!c.files.length||c.state==='do_not_print')return uploads;
  const docs=letterOf(c).split('[from uploaded document]').slice(1);
  for(const file of c.files){
    if(file.state!=='converted')continue;
    for(const hash of file.renders)uploads.push({hash});
    if(file.kind==='docx'&&!file.renders.length){
      const text=docs.shift()?.trim();
      if(text)uploads.push({text});
    }
  }
  return uploads;
}
export const hasUploads=(f:Family)=>f.children.some(c=>childUploads(c).length>0);

export const defaultStickerCopies=2;
export const maxStickerCopies=99;
export const validStickerCopies=(n:number)=>Number.isInteger(n)&&n>=1&&n<=maxStickerCopies;

export function packingList(f:Family,includeUploads=true){
  const id=paperEntryId(f);
  const group=f.mode==='pickup'?null:priority(f);
  const priorityLabel=group===null?'':group==='unassigned'?'Unassigned':`Priority ${group}`;
  const toysPerChild=group===null||group==='1'?2:1;
  const packing=group===null?'Pack toy(s), stocking stuffer, and an age-appropriate book.':
    `Pack ${plural(toysPerChild,'toy')}, a stocking stuffer, and an age-appropriate book per child.`;
  const columns=['Child','Age','Gender','First choice',...(toysPerChild===2?['Second choice']:[]),'Done'];
  const redact=sortingText(f);
  const uploads:(Upload & {child:string;label:string})[]=[];
  const rows=f.children.map((child,i)=>{
    const {age,first,second}=wish(child);
    const name=sortingName(child,i),gender=redact(child.gender).replace(/\s+/g,' ')||'—';
    const label=(gender==='—'?'':gender+' · ')+(age==='Infant'?age:'Age '+age);
    const withheld=held(f)||child.state==='do_not_print';
    const pages=includeUploads&&!withheld?childUploads(child):[];
    for(const page of pages){
      uploads.push({child:name,label,...('text' in page?{text:redact(page.text,true)}:page)});
    }
    // Word conversions are appended to the reviewed text. Never leak them through the typed-letter path.
    const original=withheld?'':redact(letterOf(child).split('[from uploaded document]')[0],true);
    const translation=withheld?'':redact(child.translation??'',true);
    const letters:{label:string;text:string}[]=[];
    if(translation)letters.push({label:label+' / English translation',text:translation});
    if(original)letters.push({label:label+(translation?' / Original':''),text:original});
    if(!letters.length){
      const text=withheld?'Letter held by coordinator.':pages.length?'See the uploaded pages in this packet.':
        child.files.length||letterOf(child).trim()||child.translation?.trim()?UNSUPPORTED_UPLOAD:NO_LETTER;
      letters.push({label,text});
    }
    return {name,age,gender,letters,choices:(toysPerChild===2?[first,second]:[first]).map(choice=>choice==='—'?'Ask lead':choice)};
  });
  const n=rows.length;
  return {
    id,rows,uploads,priorityLabel,packing,columns,toysPerChild,
    total:[plural(toysPerChild*n,'toy'),plural(n,'book'),plural(n,'stocking stuffer')].join(' · '),
    summary:plural(n,'child','children'),
    read:'Review the wish list',
    label:group===null?'Label each bag':'Get your sticker at QA',
    stick:group===null?`Use an Entry ID ${id} sticker on each bag. Ask for extra stickers as needed.`:
      `Use an Entry ID ${id} sticker from QA on each bag.`,
    bring:group===null?'Bring all bags for this family and the wish list to the QA table together.':
      'Bring every bag and this packet to QA together. Check the route and stop before leaving.',
    info:additionalInformation(f,redact),
    questions:f.mode==='pickup'?[]:[
      'Is your household below the Los Angeles County low income limit? '+rudolphLabel(f.rudolph),
      'Was your household impacted by the Eaton Fire? '+(redact(f.hardship)||'No answer'),
    ],
  };
}

// Full Airtable option names are shared by the reference sheet, wish lists and demand.
// Spanish options map to the same sorting table. A null translation marks a legacy-only
// rule, never a current form option. Never put unrecognized free text on volunteer sheets.
const toys:[name:string,spanish:string|null,legacy:RegExp][]=[
  ['Blocks or Construction Toys','Bloques o Juguetes de Construcción',/\b(legos?|building (blocks|sets?)|blocks|bloques|construccion)\b/],
  ['Art Supplies','Materiales de Arte',/\b(arts?|arte|crafts?|drawing|crayons?|markers?|paint(s|ing)?|coloring|dibujo|pinturas?|colorear|manualidades)\b/],
  ['Books','Libros',/\b(books?|libros?|cuentos?|lectura|reading)\b/],
  ['Science','Ciencia',/\b(science|stem|ciencia|experiments?)\b/],
  ['Games or Puzzles','Juegos o Rompecabezas',/\b(board games?|games?|puzzles?|juegos?|rompecabezas)\b/],
  ['Play-Doh or Slime','Play-Doh o Slime',/\b(play-?doh|slime|plastilina)\b/],
  ['Dolls or Barbies','Muñecas o Barbies',/\b(dolls?|barbies?|munecas?)\b/],
  ['Plushes or Stuffed Animals','Peluches o Animales de Peluche',/\b(plush(ies|ie)?|stuffed animals?|teddy bears?|peluches?)\b/],
  ['Cars or Vehicle Toys','Autos o Juguetes de Vehículos',/\b(cars?|trucks?|vehicles?|hot wheels|autos?|vehiculos?|carritos?|carros?|camiones?|coches?)\b/],
  ['Action Figures','Figuras de Acción',/\b(action figures?|superheroes?|figuras de accion)\b/],
  ['Soccer ball',null,/\b(soccer|futbol)\b/],
  ['Basketball',null,/\b(basketballs?|baloncesto)\b/],
  ['Balls or Sports Equipment','Pelotas o Equipo Deportivo',/\b(sports?|balls?|baseball|football|pelotas?|deportes?|balon)\b/],
  ['Bike',null,/\b(bikes?|bicycles?|bicicletas?)\b/],
  ['Scooter',null,/\b(scooters?|patinetes?)\b/],
  ['Music','Música',/\b(music|musical|guitars?|pianos?|musica|guitarras?)\b/],
  ['Food or Kitchen Toys','Comida o Juguetes de Cocina',/\b(kitchen|cocina|cocinita|play food)\b/],
  ['Dress Up','Disfraces',/\b(pretend|dress up|disfraz|disfraces)\b/],
  ['Baby toys',null,/\b(baby toys?|rattles?|sonajas?)\b/],
  ['Electronics',null,/\b(electronics?|video games?|electronicos?|videojuegos?)\b/],
  ['Backpack','Mochila',/\b(backpacks?|mochilas?)\b/],
];
export const toyCategories=toys.filter(([,spanish])=>spanish!==null).map(([name])=>name).sort();
export const sortingCategories=[...toyCategories,'Infant','Teen'];
const normalizeChoice=(text:string)=>pdfText(text).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const formChoices=new Map<string,string>();
for(const [name,spanish] of toys){
  if(spanish===null)continue;
  formChoices.set(normalizeChoice(name),name);
  formChoices.set(normalizeChoice(spanish),name);
}

export function categories(text:string){
  const normalized=normalizeChoice(text);
  const choice=formChoices.get(normalized);
  if(choice)return [choice];
  // Older seasons also accepted free text and more than one toy per field.
  return toys.filter(([,,pattern])=>pattern.test(normalized)).map(([label])=>label);
}
export function ageBand(c:Child){
  const age=c.age.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  // The 2026 form's own choices: "1"…"13", "14+" and "Infant (Infante or 婴儿)".
  if(/^(infant|infante|bebe)\b/.test(age))return 'Under 3';
  const plus=age.match(/^(\d{1,2})\s*\+$/);
  if(plus&&+plus[1]<=18)return +plus[1]<13?'9–12':'13–18';
  const years=age.match(/^(\d{1,2})(?:\s*(?:years?(?: old)?|yrs?|anos?|años?))?$/);
  if(years&&+years[1]<=18){
    const n=+years[1];
    return n<3?'Under 3':n<6?'3–5':n<9?'6–8':n<13?'9–12':'13–18';
  }
  if(/^(infant|baby|bebe|bebé|(?:\d|[12]\d|3[0-5])\s*(?:months?|mos?|meses))$/.test(age))return 'Under 3';
  return 'Ask lead';
}
export function wish(c:Child){
  const first=categories(c.first),second=categories(c.second);
  const choice=(raw:string,labels:string[])=>labels.slice(0,2).join(', ')||(raw.trim()?'Ask lead':'—');
  // Keep inventory bands out of the checklist and never copy arbitrary raw age text.
  const raw=c.age.trim();
  const months=raw.match(/^(\d|[12]\d|3[0-5])\s*(?:months?|mos?|meses)$/i);
  const years=raw.match(/^(\d|1[0-8])\s*(\+|years?(?: old)?|yrs?|anos?|años?)?$/i);
  const age=months?plural(+months[1],'month'):years?years[1]+(years[2]==='+'?'+':''):
    /^(infant|infante|baby|bebe|bebé)\b/i.test(raw)?'Infant':'Ask lead';
  return {age,first:choice(c.first,first),second:choice(c.second,second)};
}

export const ageBands=['Under 3','3–5','6–8','9–12','13–18','Ask lead'] as const;
export const toyLabels=[...toyCategories,...toys.filter(([,es])=>es===null).map(([name])=>name),'Ask lead'];
type Counts=Map<string,Map<string,number>>;
// Day 1 inventory and the Dec 23 supply run: children per toy category and age band.
// A choice that names two toys counts in both rows; a missing required choice needs the lead.
export function demand(families:Family[]){
  const first:Counts=new Map(),second:Counts=new Map();
  let children=0,blankFirst=0;
  const add=(m:Counts,label:string,age:string)=>{const row=m.get(label)??new Map<string,number>();row.set(age,(row.get(age)??0)+1);m.set(label,row);};
  for(const f of families)for(const c of f.children){
    children++;
    const age=ageBand(c);
    for(const [m,raw] of [[first,c.first],[second,c.second]] as const){
      if(!raw.trim()){
        if(m===first)blankFirst++;
        if(m===first||f.mode==='pickup'||priority(f)==='1')add(m,'Ask lead',age);
        continue;
      }
      const labels=categories(raw).slice(0,2);
      for(const label of labels.length?labels:['Ask lead'])add(m,label,age);
    }
  }
  const rows=(m:Counts)=>toyLabels.filter(label=>m.has(label)).map(label=>{
    const row=m.get(label)!;
    const cells=ageBands.map(age=>row.get(age)??0);
    return {label,cells,total:cells.reduce((a,b)=>a+b,0)};
  });
  return {children,blankFirst,first:rows(first),second:rows(second)};
}

export function recordResolution(s:Season,id:string,note:string){
  const row=sortingPlan(s).accounting.find(row=>row.family.id===id);
  if(!row||!['donor','special','none','cancelled'].includes(row.status))
    throw Error('Clear the source issue in Airtable, Letter review or Routes first.');
  if(!note.trim())throw Error('Enter the reason or who confirmed the gifts.');
  saveResolution(s,row.family,row.status,note);

}

export function fulfillmentAudit(s:Season,plan=sortingPlan(s)){
  const errors=dispatchRosterErrors(s);
  const packed=new Map<string,string>(),classified=new Map<string,GiftStatus>();
  const outstanding:typeof plan.accounting=[];
  if(s.purgedAt||s.packet)return {errors,outstanding,children:0};
  for(const row of plan.accounting){
    const {family:f,status}=row;
    if(classified.has(f.id))errors.push('Duplicate gift status for #'+f.id);
    classified.set(f.id,status);
    if(status==='waiting'||status==='review'||(['donor','special','none','cancelled'].includes(status)&&
      !s.resolutions?.some(r=>r.id===f.id&&r.scope===resolutionScope(f,status)&&r.note.trim())))outstanding.push(row);
  }
  for(const group of ['pickup','assigned'] as const)for(const f of plan.batches[group]){
    if(!plan.bags.has(f.id)||!classified.has(f.id)||(group==='pickup')!==(f.mode==='pickup'))
      errors.push('Incorrect packing destination for #'+f.id);
    for(const c of f.children){
      if(packed.has(c.id))errors.push('Duplicate child in packing for #'+f.id);
      packed.set(c.id,f.id);
    }
  }
  let children=0;
  for(const f of s.families){
    const status=classified.get(f.id);
    if(!status)errors.push('No gift status for #'+f.id);
    const expected=f.status!=='cancelled'&&!giftException(f)&&!notYet(f,s)&&
      !plan.skipped.some(skip=>skip.family.id===f.id&&skip.reason.startsWith('Stop moved'));
    for(const c of f.children){
      children++;
      if(expected&&packed.get(c.id)!==f.id)errors.push('Missing child on packing list for #'+f.id);
      if(!expected&&packed.has(c.id))errors.push('Unexpected packing assignment for #'+f.id);
      packed.delete(c.id);
    }
  }
  if(packed.size)errors.push('Packing includes children outside the roster.');
  return {errors,outstanding,children};
}
