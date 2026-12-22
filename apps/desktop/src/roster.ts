import type {Family,Season} from './model';

// Source slot identities survive row reordering and are kept independently of
// editable child objects. Never turn a missing column into a smaller roster.
export function sourceSlots(row:Record<string,unknown>){
  const slots=new Set<number>();
  for(const [key,value] of Object.entries(row)){
    const match=/^Child #([1-9]\d*): (?:Name|Age|Age Grouping|Gender|First Choice|Second Choice|Letter to Santa(?: \(Spanish to English translation\))?|Upload Letter to Santa)$/.exec(key);
    if(!match||value==null||!String(value).trim())continue;
    const n=Number(match[1]);
    if(!Number.isSafeInteger(n))throw Error('Invalid child column number. Check the export.');
    slots.add(n);
  }
  return [...slots].sort((a,b)=>a-b);
}

export function rememberRoster(s:Season,incoming:Family[]){
  const saved=new Map((s.sourceRoster??[]).map(row=>[row.id,new Set(row.children)]));
  for(const f of [...s.families,...incoming]){
    const ids=saved.get(f.id)??new Set<string>();
    for(const n of sourceSlots(f.raw))ids.add(f.id+'-'+n);
    for(const c of f.children)ids.add(c.id);
    saved.set(f.id,ids);
  }
  s.sourceRoster=Array.from(saved,([id,children])=>({id,children:[...children]}));
}

export function rosterErrors(s:Season){
  if(s.packet||s.purgedAt)return [];
  const errors:string[]=[],owners=new Set<string>(),families=new Map<string,Set<string>>();
  for(const f of s.families){
    if(!f.id.trim()||families.has(f.id))errors.push('Missing or duplicate family ID #'+f.id+'. Check the import.');
    const ids=new Set<string>();
    families.set(f.id,ids);
    for(const child of f.children){
      if(!child.id.trim()||owners.has(child.id))errors.push('Missing or duplicate child ID in family #'+f.id+'. Check the roster.');
      owners.add(child.id);
      ids.add(child.id);
    }
    const declared=Number(f.raw['Number of Children (#)']||f.raw['Number of Children']);
    if(declared>ids.size)errors.push('Missing child details in family #'+f.id+'. Check the declared count.');
    if(!s.sourceRoster)for(const n of sourceSlots(f.raw)){
      if(!ids.has(f.id+'-'+n))errors.push('Missing child #'+n+' in family #'+f.id+'. Check the source columns.');
    }
  }
  for(const row of s.sourceRoster??[]){
    const ids=families.get(row.id);
    if(!ids)errors.push('Missing family #'+row.id+' from the source roster.');
    else for(const id of row.children)if(!ids.has(id))errors.push('Missing child '+id+' from family #'+row.id+'. Restore the record before proceeding.');
  }
  return errors;
}
