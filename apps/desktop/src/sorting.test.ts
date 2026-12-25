import {expect,it} from 'vitest';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {paperEntryId,diffSincePrint,demoSeason,emptySeason,blankChild,snapshot,attachmentFrom,routeStats,issues} from './model';
import {parseRows,parseImport,mergeImport} from './importer';
import {priority,sortingPlan,packingList,wish,demand,stopTitle,toyCategories} from './sorting';
import {extraStickersPdf,sortingPdf,combined,pickupPacket,packet,replacement} from './printing';
import {demo} from './solver';
import {assetPreload} from './native';
import {purge} from './workflow';

async function read(bytes:ArrayBuffer){
  const pdf=await getDocument({data:new Uint8Array(bytes),useSystemFonts:false}).promise;
  try{
    const pages:string[]=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      const content=await page.getTextContent();
      pages.push(content.items.map(x=>'str' in x?x.str:'').join(' ').replace(/\s+/g,' '));
    }
    return pages;
  }finally{await pdf.destroy()}
}
const approve=(s:ReturnType<typeof demoSeason>)=>{for(const f of s.families)for(const c of f.children)c.state='approved';};

it('uses the Airtable number on paper and the full ID for lookups and reprints',async()=>{
  const s=emptySeason();
  const row={'Entry ID':'260042','Entry ID (No Prefix)':42,'Family Name':'Example','Child #1: Name':'Sample','Child #1: First Choice':'Books'};
  mergeImport(s,parseRows([row],'Sync','h',[],{api:true}),'');
  s.families=[...s.families]; // Refresh the family index after the in-place import.
  const f=s.families[0];
  expect(f.id).toBe('260042');
  expect(paperEntryId(f)).toBe('42');
  expect(paperEntryId({id:'260042',raw:{}})).toBe('0042');
  expect(paperEntryId({id:'260042',raw:{'entry id (no prefix)':'Private note'}})).toBe('0042');
  for(const id of ['26','2601','250042','90001','A260042'])expect(paperEntryId({id,raw:{}})).toBe(id);
  f.mode='pickup';
  for(const format of ['5160','5163'] as const){
    s.settings.labelFormat=format;
    const pages=await read((await pickupPacket(s)).bytes);
    for(const page of pages){
      expect(page).toContain('#42');
      expect(page).not.toContain('260042');
    }
  }
  const [page]=await read((await sortingPdf(s,'pickup','volunteers')).bytes);
  expect(page).toContain('Pickup Entry ID 42');
  expect(page).toContain('Use an Entry ID 42 sticker');
  expect(page).not.toContain('260042');
  f.mode='home';
  const route={number:1,label:'Route 1',ids:[f.id],kind:'normal' as const,team:'',pinned:[],locked:false};
  s.prints.push({id:'p',route:1,version:1,at:'now',snapshot:snapshot(route,s)});
  f.raw['Entry ID (No Prefix)']='0042';
  expect(diffSincePrint(route,s)?.changed).toEqual([{id:'260042',fields:['entryId']}]);
});

it('imports optional Priority from CSV and sync, then follows edits and clears without guessing from need',async()=>{
  const s=emptySeason();
  const csv='Entry ID,Family Name,Child #1: Name,Priority\n10,Example,Sample, 3 \n2,Second,Sample,1\n4,Third,Sample,1\n7,Fourth,Sample,2';
  mergeImport(s,await parseImport(new File([csv],'test.csv')),'');
  // Imports mutate in place; a new array refreshes the family index, as the app's state updates do.
  s.families=[...s.families];
  s.routes=[{number:1,label:'Route 1',ids:s.families.map(f=>f.id),kind:'normal',team:'',pinned:[],locked:false}];
  expect(sortingPlan(s).batches.assigned.map(f=>f.id)).toEqual(['2','4','7','10']);
  const row={'Entry ID':'10','Family Name':'Example','Child #1: Name':'Sample'};
  mergeImport(s,parseRows([{...row,Priority:1}],'Sync','h',[],{api:true}),'');
  expect(priority(s.families[0])).toBe('1');
  mergeImport(s,parseRows([row],'Sync','h2',[],{api:true}),'');
  expect(priority(s.families[0])).toBe('3');
  for(const value of ['','  '])expect(priority({...s.families[0],raw:{Priority:value}})).toBe('3');
  expect(priority({...s.families[0],raw:{Priority:'1',priority:'2'}})).toBe('unassigned');
  for(const value of ['0','11','1, 2','3rd','4','yes','01']){
    expect(priority({...s.families[0],raw:{Priority:value},rudolph:'yes'})).toBe('unassigned');
  }
});

it('recognizes Airtable Priority Level labels in the sorting order and packing instructions',async()=>{
  const s=emptySeason();
  const csv='Entry ID,Family Name,Child #1: Name,Priority Level\n1,Example,Sample,Priority 3\n2,Second,Sample,Priority 2\n3,Third,Sample,Priority 1';
  mergeImport(s,await parseImport(new File([csv],'example.csv')),'');
  s.families=[...s.families];
  s.routes=[{number:2,label:'Route 2',ids:s.families.map(f=>f.id),kind:'normal',team:'',pinned:[],locked:false}];
  const {assigned}=sortingPlan(s).batches;
  expect(assigned.map(f=>f.id)).toEqual(['3','2','1']);
  expect(assigned.map(f=>packingList(f).toysPerChild)).toEqual([2,1,1]);
  const f=assigned[0];
  expect(priority({...f,raw:{' priority LEVEL ':'2'}})).toBe('2');
  expect(priority({...f,raw:{Priority:' Priority 1 '}})).toBe('1');
  expect(priority({...f,raw:{'Priority Level':''}})).toBe('3');
  expect(priority({...f,raw:{Priority:'1','Priority Level':'Priority 2'}})).toBe('unassigned');
  for(const value of ['Priority 01','Priority 4','Priority 1, Priority 2','Priority']){
    expect(priority({...f,raw:{'Priority Level':value}})).toBe('unassigned');
  }
});

it('packs pickup families as their own Day 1 batch and labels pending deliveries before routing',async()=>{
  const s=demoSeason(10);
  approve(s);
  const [pickup,held,childHold,flag,missing,cancelled,review,upload,none,plain]=s.families;
  expect(pickup.mode).toBe('pickup');
  pickup.raw.Priority='1';
  held.flags=['do_not_share_with_volunteers'];
  childHold.children[1].state='do_not_print';
  flag.airtableFlags='Issue';
  missing.missing=true;
  cancelled.status='cancelled';
  review.children[0].state='flagged';
  upload.children[0].files=[attachmentFrom('a','bad.pdf','fake','')];
  none.children=[];
  let plan=sortingPlan(s);
  expect(plan.batches.pickup).toEqual([pickup]);
  expect(plan.batches.assigned).toEqual([plain]);
  const [pending,labels]=await read((await sortingPdf(s,'assigned','volunteers')).bytes);
  expect(pending).toContain('Awaiting route');
  expect(labels).toContain('010');
  const [instructions,roster]=await read((await sortingPdf(s,'assigned','qa')).bytes);
  expect(instructions).toContain('pending bags');
  expect(instructions).not.toContain('drop it off at the route station');
  expect(roster).toContain('#010 '+plain.name+' Pending');
  const letters=await read((await sortingPdf(s,'assigned','letters')).bytes);
  expect(letters.join(' ')).toContain('Awaiting route');
  expect(plan.batches.unassigned).toEqual([]);
  expect(plan.waiting).toEqual([plain]);
  // Families still in Letter review keep their toy choices, so they count toward demand.
  expect(plan.wishing).toEqual([pickup,review,upload,plain]);
  expect(plan.uncounted).toBe(5);
  expect(plan.skipped).toHaveLength(7);
  expect(plan.bags.get(pickup.id)).toEqual({title:`Pickup – #001`,route:'Pickup',stop:'—',letter:`Pickup · ${pickup.name}`});
  s.routes=[{number:4,label:'Route 4',ids:[plain.id,pickup.id],kind:'normal',team:'',pinned:[],locked:false}];
  plan=sortingPlan(s);
  // A pickup family stays a pickup even if it slipped onto a route.
  expect(plan.batches.pickup).toEqual([pickup]);
  expect(plan.batches['3']).toEqual([plain]);
  expect(plan.batches.assigned).toEqual([plain]);
  expect(plan.bags.get(plain.id)).toMatchObject({route:'4',stop:'1'});
  const [guide,master]=await read((await sortingPdf(s,'pickup','qa')).bytes);
  expect(guide).toContain('QA Team Checklist');
  expect(guide).not.toContain('route station');
  expect(master).toContain(`#001 ${pickup.name} Pickup —`);
  expect(master).not.toContain(plain.name);
  await expect(sortingPdf(s,'2','letters')).rejects.toThrow('No families');
  purge(s);
  expect(sortingPlan(s).wishing).toHaveLength(0);
});

it('matches family labels to wish lists without predicting packaging',async()=>{
  const s=demo();
  approve(s as never);
  const r=s.routes.find(r=>!issues(r,s).length&&r.ids.some(id=>s.families.find(f=>f.id===id)!.children.length>2))!;
  expect(r).toBeTruthy();
  for(const f of s.families)f.raw.Priority='1';
  const labels=(await read((await combined([r],s)).bytes)).filter(p=>p.includes('Bag labels'));
  const wishes=await read((await sortingPdf(s,'1','volunteers')).bytes);
  const plan=sortingPlan(s);
  for(const {f,stopLabel} of routeStats(r,s).stops){
    const title=stopTitle(r.number,stopLabel);
    expect(plan.bags.get(f.id)?.title).toBe(title);
    expect(labels.join(' ')).toContain(`${title} Entry ID: ${f.id.slice(2)}`);
    expect(wishes.find(p=>p.includes(title+' '))).toContain(`Entry ID ${paperEntryId(f)}`);
  }
  expect([...wishes,...labels].join(' ')).not.toMatch(/Bag \d+|\d+ bags?\b/i);
  const pickups=s.families.filter(f=>f.mode==='pickup'&&plan.batches.pickup.includes(f));
  expect(pickups.length).toBeGreaterThan(0);
  {
    const packet=(await read((await pickupPacket(s)).bytes)).join(' ');
    for(const f of pickups)expect(packet).toContain(`${plan.bags.get(f.id)!.title} Entry ID: ${f.id.slice(2)}`);
  }
},30000);

it('holds a family whose stop moved after its route printed until the route is reprinted',()=>{
  const s=demo();
  approve(s as never);
  const r=s.routes.find(r=>r.ids.length>2)!;
  s.prints.push({id:'p',route:r.number,version:1,at:'now',snapshot:snapshot(r,s)});
  const [first,...rest]=r.ids;
  expect(sortingPlan(s).skipped.some(x=>r.ids.includes(x.family.id))).toBe(false);
  r.ids=[...rest,first];
  const moved=sortingPlan(s).skipped.filter(x=>r.ids.includes(x.family.id));
  expect(moved.length).toBeGreaterThan(0);
  expect(moved[0].reason).toBe(`Stop moved since ${r.label} printed. Reprint it so the labels match.`);
  s.prints.push({id:'p2',route:r.number,version:2,at:'now',snapshot:snapshot(r,s)});
  expect(sortingPlan(s).skipped.some(x=>r.ids.includes(x.family.id))).toBe(false);
});

it('uses constant categories, including Spanish, and never copies unrecognized free text',()=>{
  const child={...blankChild('id'),age:'12 months',first:'Muñeca para Ana',second:'private',letter:'Quiero una bicicleta y un libro'};
  expect(wish(child)).toEqual({age:'12 months',first:'Dolls or Barbies',second:'Ask lead'});
  expect(wish({...child,age:'555-0133',state:'approved',clean:'Juegos de mesa'})).toMatchObject({age:'Ask lead'});
});

it('recognizes every 2026 form toy choice and age choice',()=>{
  // The Toys table's 15 choices, English and Spanish, and the form's age options.
  const choices=[['🫟 Play-Doh or Slime','Play-Doh o Slime'],['💃 Dolls or Barbies','Muñecas o Barbies'],['🍏 Food or Kitchen Toys','Comida o Juguetes de Cocina'],
    ['🎩 Dress Up','Disfraces'],['📘 Books','Libros'],['⚽ Balls or Sports Equipment','Pelotas o Equipo Deportivo'],['🎒 Backpack','Mochila'],
    ['🧩 Games or Puzzles','Juegos o Rompecabezas'],['🚧 Blocks or Construction Toys','Bloques o Juguetes de Construcción'],['🎵 Music','Música'],
    ['🔬 Science','Ciencia'],['🧸 Plushes or Stuffed Animals','Peluches o Animales de Peluche'],['🚗 Cars or Vehicle Toys',' Autos o Juguetes de Vehículos'],
    ['🦸 Action Figures','Figuras de Acción'],['🎨 Art Supplies','Materiales de Arte']];
  expect(toyCategories).toEqual(choices.map(([en])=>en.slice(en.indexOf(' ')+1)).sort());
  for(const [en,es] of choices){
    const label=en.slice(en.indexOf(' ')+1);
    expect(wish({...blankChild('x'),first:en}).first).toBe(label);
    expect(wish({...blankChild('x'),first:es}).first).toBe(label);
  }
  const age=(a:string)=>wish({...blankChild('x'),age:a}).age;
  expect(age('Infant (Infante or 婴儿)')).toBe('Infant');
  expect(age('2')).toBe('2');
  expect(age('13')).toBe('13');
  expect(age('14+')).toBe('14+');
  expect(age('Teen')).toBe('Ask lead');
});

it('prints numbered form categories plus Infant and Teen on one page, before import or with private data',async()=>{
  const expected=['OPERATION SANTA Toy categories',...[...toyCategories,"Infant","Teen"].map((name,i)=>String(i+1).padStart(2,'0')+' '+name)].join(' ');
  for(const season of [emptySeason(),demoSeason(4)]){
    const result=await sortingPdf(season,'pickup','categories');
    expect(result.pages).toBe(1);
    expect((await read(result.bytes)).map(page=>page.trim())).toEqual([expected]);
  }
});

it('keeps the full Airtable names in both choice columns and both demand tables',async()=>{
  const s=demoSeason(1);
  const f=s.families[0];
  f.children=toyCategories.map((name,i)=>({
    ...blankChild(String(i)),name:'Sample',age:'8',state:'approved',
    first:name,second:toyCategories.at(-1-i)!,
  }));
  const totals=demand([f]);
  for(const rows of [totals.first,totals.second]){
    expect(rows.map(r=>r.label)).toEqual(toyCategories);
    expect(rows.every(r=>r.total===1)).toBe(true);
  }
  for(const output of ['volunteers','demand'] as const){
    const pdf=(await read((await sortingPdf(s,'pickup',output)).bytes)).join(' ');
    for(const name of toyCategories)expect(pdf.split(name).length-1,name).toBe(2);
  }
});

it('pulls donor toy tags and special purchases out of the volunteer stacks',()=>{
  const s=demoSeason(3);
  approve(s);
  s.routes=[{number:1,label:'Route 1',ids:s.families.filter(f=>f.mode!=='pickup').map(f=>f.id),kind:'normal',team:'',pinned:[],locked:false}];
  const [,tag,special]=s.families;
  tag.raw['Toy Tag']='checked';
  special.raw['Special Purchase']=true as never;
  const plan=sortingPlan(s);
  expect(plan.skipped.map(x=>[x.family.id,x.reason])).toEqual([[tag.id,'Toy tag: a donor is covering these gifts'],[special.id,'Special purchase: the committee packs this family']]);
  expect(plan.wishing).not.toContain(tag);
  tag.raw['Toy Tag']='';
  expect(sortingPlan(s).skipped.map(x=>x.family.id)).toEqual([special.id]);
});

it('counts children per toy and age band for Day 1 inventory and the supply run',async()=>{
  const s=demoSeason(1);
  const f=s.families[0];
  f.children=[
    {...blankChild('a'),age:'4',first:'Muñeca',second:'Legos y libros'},
    {...blankChild('b'),age:'5 años',first:'una muñeca',second:''},
    {...blankChild('c'),age:'11',first:'something private',second:'Bicicleta'},
    {...blankChild('d'),age:'',first:'',second:'bike'},
  ];
  const d=demand([f]);
  expect(d.children).toBe(4);
  expect(d.blankFirst).toBe(1);
  expect(d.first).toEqual([
    {label:'Dolls or Barbies',cells:[0,2,0,0,0,0],total:2},
    {label:'Ask lead',cells:[0,0,0,1,0,1],total:2},
  ]);
  expect(d.second).toEqual([
    {label:'Blocks or Construction Toys',cells:[0,1,0,0,0,0],total:1},
    {label:'Books',cells:[0,1,0,0,0,0],total:1},
    {label:'Bike',cells:[0,0,0,1,0,1],total:2},
    {label:'Ask lead',cells:[0,1,0,0,0,0],total:1},
  ]);
  for(const c of f.children)c.state='approved';
  const pdf=(await read((await sortingPdf(s,'assigned','demand')).bytes)).join(' ');
  expect(pdf).toContain('4 children in 1 family');
  expect(pdf).toContain('Dolls or Barbies');
  expect(pdf).not.toContain('private');
  expect(pdf).not.toContain(f.name);
});

it('keeps Day 2 checklists in priority order with redacted letters in Step 1',async()=>{
  const s=demoSeason(4);
  approve(s);
  const [,a,b,c]=s.families;
  a.raw.Priority='3';b.raw.Priority='1';c.raw.Priority='2';
  s.routes=[{number:1,label:'HiddenRoute',ids:[c.id,b.id,a.id],kind:'normal',team:'',pinned:[],locked:false}];
  b.name='PrivateSurname';b.street='HiddenStreet';b.access='SecretGate';b.additional='Extra context';b.notes='HiddenNote';
  Object.assign(b.children[0],{name:'María-José PrivateSurname',clean:'Quiero un patinete. PrivateSurname, HiddenStreet, 6265550100',translation:'I want a scooter. PrivateSurname, HiddenStreet',first:'Books for HiddenChild',second:'HiddenWish 626-555-0101',age:'HiddenAge'});
  b.rudolph='yes';b.hardship='No';b.raw['Entry ID (No Prefix)']='42';
  const before=snapshot(s.routes[0],s);
  const plan=sortingPlan(s);
  const volunteers=await read((await sortingPdf(s,'assigned','volunteers')).bytes);
  const letters=await read((await sortingPdf(s,'assigned','letters')).bytes);
  expect(letters.join(' ')).toContain('PrivateSurname');
  const order=[b,c,a].map(f=>plan.bags.get(f.id)!.title);
  // Priority 1, then 2, then 3, whatever the stop order.
  const starts=volunteers.filter(p=>p.includes('Page 1 of '));
  expect(starts).toHaveLength(3);
  order.forEach((title,i)=>expect(starts[i]).toContain(`Wish list · Priority ${i+1} ${title} `));
  for(const [i,f] of [c,a].entries()){
    const sheet=volunteers.filter(p=>p.includes('Entry ID: '+paperEntryId(f)+' ·')).join(' ');
    expect(sheet).toContain('First choice Done');
    expect(sheet).not.toMatch(/Second choice|Games or Puzzles/);
    const n=[c,a][i].children.length;
    expect(sheet).toContain(`${n} toys · ${n} books · ${n} stocking stuffers`);
  }
  for(const f of [a,b,c]){
    expect(volunteers.join(' ')).not.toContain('#'+f.id);
    // Private letters carry the packet letter's heading, so each matches its packet page.
    expect(plan.bags.get(f.id)!.letter).toMatch(/^HiddenRoute · Stop \d+$/);
    expect(letters.find(x=>x.includes(plan.bags.get(f.id)!.letter+' '))).toContain(f.name);
  }
  const firstPacket=volunteers.filter(p=>p.includes('Entry ID: 42 ·')).join(' ');
  expect(firstPacket).toContain('Entry ID: 42');
  expect(firstPacket).toMatch(/Wish list.*Done María-José Ask lead/);
  expect(firstPacket).toContain('Is your household below the Los Angeles County low income limit? Yes');
  expect(firstPacket).toContain('Was your household impacted by the Eaton Fire? No');
  expect(firstPacket).toMatch(/Notes from the parent.*Extra context.*Letters to Santa.*English translation.*I want a scooter.*Original.*Quiero un patinete.*Pack the toys.*Age Gender/);
  expect(letters.join(' ')).toContain('I want a scooter');
  expect(volunteers.join(' ')).not.toContain('Letter mentions');
  expect(volunteers.join(' ')).toContain('QA initials');
  expect(volunteers.join(' ')).not.toContain('On each bag write');
  expect(firstPacket).toContain('Use an Entry ID 42 sticker');
  expect(volunteers.join(' ')).not.toMatch(/Hidden|PrivateSurname|SecretGate|555.?01|Rudolph|Eaton Status|Maple|example.invalid/i);
  b.raw.Priority='3';
  expect(snapshot(s.routes[0],s)).toEqual(before);
  expect(s.prints).toHaveLength(0);
},20000);

it('numbers each Day 2 family separately through wish list page breaks, including the next single sheet',async()=>{
  const s=demoSeason(3);
  approve(s);
  const [,a,b]=s.families;
  a.raw['Entry ID (No Prefix)']='77';
  a.children=Array.from({length:15},(_,i)=>({...blankChild('c'+i),state:'approved',clean:'Please send a puzzle. '.repeat(45)+'End'+i}));
  b.children=[blankChild('only')];
  s.routes=[{number:1,label:'Route 1',ids:[a.id,b.id],kind:'normal',team:'',pinned:[],locked:false}];
  const result=await sortingPdf(s,'assigned','volunteers');
  const all=await read(result.bytes);
  const pages=all.filter(p=>!p.includes('ID stickers'));
  const last=pages.pop()!;
  expect(pages.length).toBeGreaterThan(1);
  expect(result.stickerPages).toBe(String(pages.length+2));
  expect(all.at(-1)!.match(/\b77\b/g)).toHaveLength(2);
  expect(all.at(-1)).toContain('003');
  for(const [i,page] of pages.entries()){
    expect(page).toContain('Entry ID: 77');
    expect(page.match(/Page \d+ of \d+/g)).toEqual([`Page ${i+1} of ${pages.length}`]);
    expect(page).not.toContain('26002');
  }
  for(const page of pages)expect(page).toContain('Wish list · Priority 3');
  expect(pages.join(' ')).toMatch(/Wish list.*15 toys · 15 books · 15 stocking stuffers/);
  expect(pages.join(' ').match(/QA initials/g)).toHaveLength(1);
  expect(pages.join(' ')).toMatch(/Step 1 · Letters to Santa .*End9.*End14.*Pack the toys.*Get your sticker at QA/);
  expect(last).toContain('Entry ID: 003');
  expect(last).toContain('Page 1 of 1');
  expect(last).toContain('Review the wish list');
  expect(last).not.toContain('Read the letter');
  expect(last).not.toContain('Entry ID: 77');
});

it('packs both choices only for Priority 1 on Day 2, with a book and stocking stuffer per child',async()=>{
  const s=demoSeason(3);
  const [,a,b]=s.families;
  a.raw.Priority='1';
  b.flags=['extra_toys'];
  b.raw.Priority='';
  b.children=[blankChild('noChoices')];
  s.routes=[{number:1,label:'Route 1',ids:[a.id,b.id],kind:'normal',team:'',pinned:[],locked:false}];
  const [first,second]=await read((await sortingPdf(s,'assigned','volunteers')).bytes);
  expect(first).toMatch(/Priority 1.*Pack 2 toys, a stocking stuffer, and an age-appropriate book per child.*4 toys · 2 books · 2 stocking stuffers/);
  expect(first).toMatch(/First choice Second choice Done.*Games or Puzzles/);
  expect(second).toMatch(/Priority 3.*Pack 1 toy, a stocking stuffer, and an age-appropriate book per child.*1 toy · 1 book · 1 stocking stuffer/);
  expect(second).not.toContain('Second choice');
  expect(second).toContain('Ask lead');
});

it('distinguishes pickup letters from the explicit choices in the table',async()=>{
  const s=demoSeason(1);
  approve(s);
  const f=s.families[0];
  const child={...blankChild('x'),name:'PrivateSurname, Luz',age:'6',gender:'Girl',first:'Books',second:'Art',letter:'Bike, scooter, dolls, piano, soccer cleats, basketball',translation:'Soccer ball'};
  f.children=[child];
  expect(wish(child)).toEqual({age:'6',first:'Books',second:'Art Supplies'});
  const pages=(await read((await sortingPdf(s,'pickup','volunteers')).bytes)).join(' ');
  expect(pages).toMatch(/Letters to Santa.*Soccer ball.*Bike, scooter.*Pack the toys.*Age Gender.*Done Luz 6 Girl Books Art Supplies/);
  expect(pages).toContain('2 toys · 1 book · 1 stocking stuffer');
  expect(pages).not.toContain('Priority');
  expect(pages).not.toMatch(/PrivateSurname|Letter mentions/i);
  expect(pages.split('Pack the toys')[1]).not.toMatch(/Bike|Soccer|Dolls|Basketball/i);
});

it('prints Additional Information across family packets and Notes for Santa only on delivery letters',async()=>{
  const s=demoSeason(2);
  approve(s);
  const [pickup,f]=s.families;
  const row={'Entry ID':f.id,'Additional Information':'Le gusta dibujar.','Additional Information (Spanish to English translation)':'Enjoys drawing.','Notes for Santa':'Ask about the recital.','Jaycee Notes':'Private committee memo'};
  const imported=parseRows([row],'Sync','h',[],{api:true}).families[0];
  for(const family of [pickup,f]){
    Object.assign(family,{additional:imported.additional,additionalTranslation:imported.additionalTranslation,raw:{...imported.raw},sourceNotes:imported.sourceNotes,notes:'Local memo'});
  }
  const route=s.routes[0]={number:1,label:'Route 1',ids:[f.id],kind:'normal',team:'',pinned:[],locked:false};
  const text=async(task:Promise<{bytes:ArrayBuffer}>)=>(await read((await task).bytes)).join(' ');
  for(const job of [()=>sortingPdf(s,'assigned','volunteers'),()=>sortingPdf(s,'pickup','volunteers'),()=>sortingPdf(s,'assigned','letters'),()=>sortingPdf(s,'pickup','letters'),()=>pickupPacket(s)]){
    const pages=await text(job());
    expect(pages).toMatch(/Notes from the parent.*Enjoys drawing.*Le gusta dibujar/);
    expect(pages).not.toMatch(/recital|Notes for Santa|Private committee memo|Local memo/);
  }
  const team=await text(packet(route,s));
  expect(team).toMatch(/Notes from the parent.*Enjoys drawing.*Le gusta dibujar/);
  expect(team).toContain('Notes for Santa');
  expect(team).toContain('Ask about the recital.');
  expect(team).not.toMatch(/Private committee memo|Local memo/);
  s.prints.push({id:'p',route:1,version:1,at:'now',snapshot:snapshot(route,s)});
  f.raw['Notes for Santa']='Ask about the play.';
  expect(diffSincePrint(route,s)?.changed.map(c=>c.id)).toEqual([f.id]);
  expect(await text(replacement(route,s))).toContain('Ask about the play.');
  delete f.raw['Notes for Santa'];
  expect(diffSincePrint(route,s)?.changed.map(c=>c.id)).toEqual([f.id]);
  expect(await text(replacement(route,s))).toContain('Family Name:');
  f.additional='Enjoys painting. '+f.name+' '+f.street+' '+f.phone;
  const volunteer=await text(sortingPdf(s,'assigned','volunteers'));
  expect(volunteer).toContain('Enjoys painting.');
  for(const secret of [f.name,f.street,f.phone])expect(volunteer).not.toContain(secret);
},15000);

it('prints each page of a converted upload before the checklist, even when only an upload was entered',async()=>{
  const preview=await parseImport(new File(['Entry ID,Family Name,Child #1: Upload Letter to Santa\n26019,Example,note.pdf (https://example.invalid/note.pdf)'],'example.csv'));
  const s=emptySeason();
  s.families=preview.families;
  const [f]=s.families;
  f.mode='pickup';
  const [upload]=f.children[0].files;
  expect(upload.kind).toBe('pdf');
  Object.assign(upload,{state:'converted',renders:['sample-1','sample-2']});
  await expect(sortingPdf(s,'pickup','volunteers')).rejects.toThrow(/019.*Letter review/);
  for(const hash of upload.renders)assetPreload(hash,'image/png','iVBORw0KGgoAAAANSUhEUgAAAAoAAAAPCAIAAABSnclZAAAAF0lEQVR4nGP8z4APMOGVZRiVxgoGMlgA608BHS8bq4AAAAAASUVORK5CYII=');
  const result=await sortingPdf(s,'pickup','volunteers');
  expect(result).toMatchObject({pages:5,paperPages:'1-4',stickerPages:'5'});
  const [list,first,second,pack,label]=await read(result.bytes);
  expect(list).toMatch(/Review the wish list.*Child 1.*See the uploaded pages.*Entry ID: 019 · Page 1 of 4/);
  expect(first).toMatch(/Entry ID 019.*Step 1 · Letters to Santa.*Upload 1 of 2.*Child 1.*Page 2 of 4/);
  expect(second).toMatch(/Entry ID 019.*Step 1 · Letters to Santa.*Upload 2 of 2.*Page 3 of 4/);
  expect(pack).toMatch(/Pack the toys.*Gender.*QA initials.*Page 4 of 4/);
  expect(label).toMatch(/Avery 5163.*019/);
  expect([list,first,second,pack,label].join(' ')).not.toMatch(/Example|note.pdf|26019|example.invalid/);
});

it('paginates the QA master list by printed ID, once per ready family even with multiple children',async()=>{
  const s=demoSeason(32);
  approve(s);
  s.settings.labelFormat='5160';
  s.routes=[{number:30,label:'Route 30',ids:s.families.map(f=>f.id),kind:'normal',team:'',pinned:[],locked:false}];
  for(const f of s.families)f.raw.Priority='1';
  s.families[1].raw.Priority='2';
  s.families[2].flags=['do_not_share_with_volunteers'];
  s.families[3].children[0].state='do_not_print';
  s.families[4].raw['Entry ID (No Prefix)']='000';
  const ready=sortingPlan(s).batches[1];
  const n=ready.length;
  const qa=await read((await sortingPdf(s,'1','qa')).bytes);
  expect(qa).toHaveLength(3);
  expect(qa[0]).toMatch(/QA Team Checklist.*Toy Selection.*Every child received the right # of toys, books, and stocking stuffer.*Toy Packaging.*Once everything is good to go….*route station.*initials the volunteers letter/);
  expect(qa[0]).not.toContain('Master List');
  for(const page of qa)expect(page).toContain('QA table only');
  for(const page of qa.slice(1))expect(page).toMatch(/Master List for QA Info.*Sorted by Entry ID ENTRY ID FAMILY NAME ROUTE # STOP # INITIALS/);
  expect(qa[1]).toContain('Families 1–20 of '+ready.length);
  expect(qa[1]).toContain('INITIALS #000 Williams A 30');
  expect(qa[2]).toContain(`Families 21–${ready.length} of ${ready.length}`);
  const master=qa.slice(1).join(' ');
  expect([...master.matchAll(/#(\d+)/g)].map(m=>m[1])).toEqual(ready.map(paperEntryId).sort());
  for(const {f,stopLabel} of routeStats(s.routes[0],s).stops){
    if(ready.includes(f))expect(master).toContain(`#${paperEntryId(f)} ${f.name} 30 ${stopLabel}`);
  }
  expect(qa.join(' ')).not.toMatch(/Dear Santa|Maple Ave|555-|Bag labels|Alder|Bags in|Notes|QA complete|one box/);
  const result=await sortingPdf(s,'1','volunteers');
  const pages=await read(result.bytes);
  const labels=pages.filter(p=>p.includes('ID stickers'));
  expect(labels).toHaveLength(Math.ceil(2*n/30));
  expect(labels.every(p=>p.includes('Avery 5160'))).toBe(true);
  expect(labels.join(' ')).not.toMatch(/Bag 1|Address|Family Name|Alex|Art Supplies|#|Entry ID/);
  expect(labels.join(' ')).toContain('Route 30');
  const printed=labels.flatMap(p=>p.split('Single-sided')[1].split('Day 2')[0].trim().split(/\s+Route \d+ – Stop \w+ [123?]\s*/).filter(Boolean));
  expect(printed).toEqual(ready.flatMap(f=>[paperEntryId(f),paperEntryId(f)]));
  for(const f of s.families){
    expect(qa.join(' ').includes(f.name)).toBe(ready.includes(f));
    expect(pages.join(' ')).not.toContain(f.name);
  }
  expect(s.prints).toEqual([]);
});

it('keeps wrapped names together and orders the combined QA list by numeric paper ID across priorities',async()=>{
  const s=demoSeason(21);
  approve(s);
  for(const [i,f] of s.families.entries()){
    f.mode='home';
    f.raw.Priority=i%2?'1':'2';
    f.raw['Entry ID (No Prefix)']=String(i+1);
  }
  s.routes=[{number:12,label:'Route 12',ids:s.families.map(f=>f.id).reverse(),kind:'normal',team:'',pinned:[],locked:false}];
  s.families[19].name='Example Family With A Long Second Surname';
  const [guide,first,last]=await read((await sortingPdf(s,'assigned','qa')).bytes);
  expect(guide).not.toContain('Surname');
  expect(first).toContain('Families 1–19 of 21');
  expect(first).not.toContain('Example Family');
  expect(last).toContain('Families 20–21 of 21');
  expect(last).toContain('Second Surname');
  expect([first,last].join(' ').match(/#\d+/g)).toEqual(s.families.map(f=>'#'+paperEntryId(f)));
});

it('catches duplicate short IDs across priority stacks before saving stickers or a QA checklist',async()=>{
  const s=demoSeason(3);
  approve(s);
  const [,a,b]=s.families;
  a.raw.Priority='1';b.raw.Priority='2';
  b.raw['Entry ID (No Prefix)']=paperEntryId(a);
  s.routes=[{number:1,label:'Route 1',ids:[a.id,b.id],kind:'normal',team:'',pinned:[],locked:false}];
  expect(()=>extraStickersPdf(s,new Map([[a.id,1]]))).toThrow(/share Entry ID 002/);
  await expect(sortingPdf(s,'1','volunteers')).rejects.toThrow(/share Entry ID 002/);
  await expect(sortingPdf(s,'assigned','qa')).rejects.toThrow(/share Entry ID 002/);
});

it('keeps only reviewed Word attachment text and numbers its continuation sheets with the family',async()=>{
  const s=demoSeason(1);
  const f=s.families[0],c=f.children[0];
  c.files=[{...attachmentFrom('doc','sample.docx','https://example.invalid/sample.docx',''),state:'converted'}];
  c.state='approved';
  c.letter='Unreviewed text';
  c.clean='Typed response\n[from uploaded document]\n'+('A blue car please. '.repeat(200))+' Last line.';
  const result=await sortingPdf(s,'pickup','volunteers');
  const [checklist,...pages]=await read(result.bytes);
  pages.pop(); // ID stickers
  expect(pages.length).toBeGreaterThan(1);
  const total=pages.length+1;
  expect(checklist).toContain('Typed response');
  expect(pages.pop()).toMatch(/Pack the toys.*Label each bag/);
  expect(checklist).toContain(`Page 1 of ${total}`);
  pages.forEach((page,i)=>{
    expect(page).toMatch(/Entry ID 001.*Step 1 · Letters to Santa.*Upload 1 of 1/);
    expect(page).toContain(`Entry ID: 001 · Page ${i+2} of ${total}`);
  });
  expect(pages.at(-1)).toContain('Last line.');
  expect(pages.join(' ')).not.toMatch(/Unreviewed|Typed response|uploaded document|example.invalid/);
});

it('groups extra stickers by family across sheets without printing any family details or recording a packet',async()=>{
  const s=demoSeason(4);
  approve(s);
  const [pickup,a,b,c]=s.families;
  s.routes=[{number:1,label:'Route 1',ids:[a.id,b.id,c.id],kind:'normal',team:'',pinned:[],locked:false}];
  const before=JSON.stringify(s);
  const counts=new Map([[pickup.id,3],[a.id,8],[c.id,1]]);
  const pdf=await extraStickersPdf(s,counts);
  const sheets=await read(pdf.bytes.slice(0));
  expect(sheets).toHaveLength(2);
  expect(sheets.every(p=>p.includes('ID stickers · Avery 5163'))).toBe(true);
  expect(sheets.join(' ')).not.toMatch(/Rivera|Bennett|Maple|Phone|Priority|Wish list|Check-in|bag/i);
  const rows=await (await import('./production')).readEvidence(pdf.bytes,'stickers');
  expect(rows[3].destination).toBe('Route 1 – Stop 1a');
  const ids=rows.map(r=>r.id);
  expect(ids).toEqual([...Array(3).fill('001'),...Array(8).fill('002'),'004']);
  expect(JSON.stringify(s)).toBe(before);
  s.settings.labelFormat='5160';
  expect((await extraStickersPdf(s,counts)).pages).toBe(1);
  c.flags=['do_not_share_with_volunteers'];
  await expect(extraStickersPdf(s,counts)).rejects.toThrow(/selection|selected/);
  await expect(extraStickersPdf(s,new Map())).rejects.toThrow(/Choose a family/);
});
it('changes only the sticker range for a custom wish list quantity and rejects invalid quantities',async()=>{
  const s=demoSeason(1);
  approve(s);
  const result=await sortingPdf(s,'pickup','volunteers',{stickerCopies:11});
  expect(result).toMatchObject({paperPages:'1',stickerPages:'2-3',pages:3});
  const [wish,...sheets]=await read(result.bytes);
  expect(wish).toContain('Wish list');
  expect(sheets.join(' ').match(/\b001\b/g)).toHaveLength(11);
  for(const n of [NaN,0,-1,1.5,100]){
    await expect(sortingPdf(s,'pickup','volunteers',{stickerCopies:n})).rejects.toThrow(/stickers per family/);
    await expect(extraStickersPdf(s,new Map([[s.families[0].id,n]]))).rejects.toThrow(/stickers per family/);
  }
});
