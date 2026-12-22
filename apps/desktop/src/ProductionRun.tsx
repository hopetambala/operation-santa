import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Folder} from 'lucide-react';
import {type Ctx,Button,Field,errText,runCommand} from './ui';
import {auditSetting,plural,snapshot,uid,paperEntryId,unrouted} from './model';
import {native,open,invoke,toB64} from './native';
import {fileStamp} from './printing';
import {distribution,printJobs} from './distribution';
import {groups,fulfillmentAudit} from './sorting';
import {type ProductionOptions,productionPlan,readDefaults,saveDefaults,runProduction,
 reviewPackingNote,mergeDefaults,configurationErrors,folderNames,optionLabels,handlingNames,pulls,batches} from './production';

const keys=<T extends object>(obj:T)=>Object.keys(obj) as (keyof T)[];
const locationKey='opsanta.production.parent';
function lastFolder(){try{return localStorage.getItem(locationKey)??''}catch{return ''}}
export function ProductionRun({ctx}:{ctx:Ctx}){
 const {s,busy}=ctx;
 const [o,set]=useState(()=>s.production?mergeDefaults(s,s.production):readDefaults(s));
 const [directory,choose]=useState(lastFolder);
 const [progress,report]=useState('');
 const [completed,finish]=useState('');
 const live=useRef<typeof s|null>(s);
 useEffect(()=>{live.current=s;return ()=>{live.current=null}},[s]);
 const p=useMemo(()=>productionPlan(s,o),[s,o]);
 const columns=useMemo(()=>[...new Set(s.families.flatMap(f=>Object.keys(f.raw)))].sort(),[s]);
 const giftChecks=useMemo(()=>fulfillmentAudit(s).outstanding.length,[s]);
 const master=p.files.find(f=>f.kind==='master');
 const checks=p.files.filter(f=>f.kind==='checkin').length;
 const listSummary=master?'1 master and '+plural(checks,'group control list'):'';
 const invalid=configurationErrors(o).length>0;
 const remember=()=>({...o,uploads:false});
 function patch(part:Partial<ProductionOptions>){
  const next={...o,...part};set(next);finish('');
  if(!invalid&&Object.keys(part).length===1&&'uploads' in part)return;
  if(!configurationErrors(next).length)ctx.update(d=>{d.production={...next,uploads:false}});
 }
 function defaults(){
  try{saveDefaults(o);localStorage.setItem(locationKey,directory);ctx.setToast('Production defaults saved on this Mac.')}
  catch{ctx.setError('Could not save defaults on this device.')}
 }
 function planner(){
  ctx.update(d=>{
   d.production=remember();
   auditSetting(d,'fleetMode','fixed');auditSetting(d,'fleet',o.standard+o.short);auditSetting(d,'shortRoutes',o.short);
  });
  ctx.navigate('Route planner');
 }
 async function browse(){
  if(!native){ctx.setToast('Open the desktop app to save a production folder.');return}
  try{const path=await open({directory:true,multiple:false,title:'Choose output folder'});if(path){choose(path);finish('')}}
  catch(e){ctx.setError(errText(e))}
 }
 async function write(){
  if(busy||!directory||p.errors.length)return;
  ctx.setBusy(true);finish('');report('Preparing PDFs…');
  const check=()=>{if(live.current!==s)throw Error('Season changed. Start a new export.')};
  let run='';
  try{
   run=await invoke<string>('begin_production',{directory,name:'Production Run '+fileStamp()+' '+uid().slice(0,6),
     folders:[...new Set(p.files.map(f=>f.folder).filter(Boolean))]});
   const versions=await runProduction(s,o,async(f,bytes,i)=>{
    check();report('Saving PDF '+(i+1)+' of '+p.files.length+' · '+f.name);
    await invoke('production_pdf',{run,folder:f.folder,name:f.name,data:toB64(new Uint8Array(bytes))});
   });
   check();await invoke('finish_production',{run});check();
   ctx.update(d=>{
    d.production=remember();
    for(const {route,version} of versions){
     const r=d.routes.find(r=>r.number===route);
     d.prints.push({id:uid(),route,version,at:new Date().toISOString(),snapshot:r?snapshot(r,p.s):''});
    }
   });
   finish(run);
  }catch(e){ctx.setError(errText(e)+(run?' Do not print the incomplete export.':''))}
  finally{set(remember());ctx.setBusy(false);report('')}
 }
 if(!s.families.length||s.purgedAt)return <section className="panel panel-padding"><h2>Start with the sign-ups</h2><Button primary onClick={()=>ctx.navigate('Families')}>Go to Import</Button></section>;
 const toggle=(k:keyof typeof optionLabels)=><label key={k}><input type="checkbox" checked={o.enabled[k]}
   onChange={e=>patch({enabled:{...o.enabled,[k]:e.target.checked}})}/>{k==='pickup'||k==='special'||k==='standard'?o.folders[k]:optionLabels[k]}</label>;
 const routeCounts=(['standard','short'] as const).map(k=><Field key={k} label={k==='short'?'Short routes':'Standard routes'}>
  <input type="number" min="0" max="150" value={o[k]} onChange={e=>patch({[k]:Number(e.target.value)})}/></Field>);
 const addresses=o.enabled.routes?unrouted(s).needsAddress.length:0;
 const needsRoutes=o.enabled.routes&&p.mixChanged&&s.families.some(f=>f.mode==='home'&&f.status!=='cancelled');
 return <fieldset className="production" aria-label="Production Run" disabled={busy}>
  <section className="panel panel-padding">
   <div className="production-line"><h2>{!!p.errors.length&&'Planned · '}{plural(p.files.length,'PDF')}{listSummary&&' including '+listSummary}</h2>
    <div className="button-row">
     {completed?<><Button onClick={()=>finish('')}>Export again…</Button>
      <Button primary onClick={()=>void invoke('reveal_production',{run:completed}).catch(e=>ctx.setError(errText(e)))}>
       {document.documentElement.classList.contains('mac')?'Show in Finder':'Show in folder'}</Button></>:<>
     {directory&&<Button onClick={browse}>Change folder…</Button>}
     {addresses?<Button primary onClick={()=>ctx.navigate('Address review')}>Confirm {plural(addresses,'address','addresses')}</Button>:
      needsRoutes?<Button primary disabled={invalid} onClick={planner}>Plan {plural(o.standard+o.short,'route')}…</Button>:
      p.errors.length?(/letter review/i.test(p.errors[0])?<Button primary onClick={()=>ctx.navigate('Letter review')}>Review letters…</Button>:
       <Button primary onClick={()=>document.getElementById('run-settings')?.focus()}>Review settings</Button>):
      !directory?<Button primary onClick={browse}>Choose output folder…</Button>:
      <Button primary disabled={!!p.errors.length} onClick={write}>Export {plural(p.files.length,'PDF')}</Button>}</>}
    </div>
   </div>
   {!completed&&<div className="muted">{directory?'New folder in '+directory:'Each export creates a new folder.'}</div>}
   <div role="status">{progress||(completed&&plural(p.files.length,'PDF')+' saved · '+(listSummary?listSummary+' verified · ':'')+completed.split(/[\\/]/).pop())}</div>
   {giftChecks>0&&<div><button type="button" className="text-button" onClick={()=>{runCommand('production-gifts');ctx.navigate('Toy sorting')}}>Review {plural(giftChecks,'gift check')}</button>
    <span className="muted"> · Includes special instructions and unresolved families.</span></div>}
   {!!p.errors.length&&<div className="inline-warning"><strong>Export blocked. </strong>{p.errors[0]}
    {p.errors.length>1&&<details><summary>{plural(p.errors.length-1,'more issue')}</summary>{p.errors.slice(1).map(t=><div key={t}>{t}</div>)}</details>}
    {p.packingReady&&o.enabled.routes&&<Button onClick={()=>patch({enabled:{...o.enabled,routes:false}})}>Export without route packets…</Button>}</div>}
   {!!p.excluded.length&&<details><summary>{plural(p.excluded.length,'family','families')} · {plural(p.excluded.reduce((n,e)=>n+e.family.children.length,0),'child','children')} outside packing</summary>
    <p>Review unresolved families before dispatch. Special pulls are included in packing.</p>
    {p.excluded.map(({family,reason})=><div key={family.id}>#{paperEntryId(family)} · {reason}{reason==='Not ready in Airtable'&&'. Resolve in Airtable, then import again.'}</div>)}</details>}
   {!!p.guidance.length&&<details>
    <summary>Missing toy choices · {plural(p.followUp.length,'child','children')} awaiting guidance</summary>
    <p>Review each family privately. Only the instruction you approve goes on the packing sheet. Leave blank to print “Ask lead”.</p>
    {p.guidance.map(({family,child,index,note})=><form className="production-grid" key={child.id+note} onSubmit={event=>{
     event.preventDefault();
     const value=String(new FormData(event.currentTarget).get('instruction')??'');
     ctx.update(d=>reviewPackingNote(d,family,child,value));finish('');
    }}>
     <Button onClick={()=>ctx.openFamily(s.families.find(f=>f.id===family.id)!)}>Review #{paperEntryId(family)} · Child {index+1}</Button>
     <Field label={'Packing instruction for child '+(index+1)+' of #'+paperEntryId(family)}><input name="instruction" maxLength={90} defaultValue={note} placeholder="Ask lead"/></Field>
     <button className="btn" type="submit">{note?'Update instruction':'Approve instruction'}</button>
    </form>)}
   </details>}
   {master&&<details className="production-folder">
    <summary>{master.name} <span className="muted">· {plural(master.entries!.length,'family','families')} · {s.packingLead?.trim()||'Set Jaycee lead'}</span></summary>
    <p>Saved alongside the folders. One Jaycee tracks packing across all selected lists and follows up on gaps with QA.</p>
    <Field label="Jaycee lead (optional)"><input name="packingLead" maxLength={48} placeholder="Write in on paper" value={s.packingLead??''}
     onChange={e=>{const name=e.target.value;ctx.update(d=>{d.packingLead=name});finish('')}}/></Field>
   </details>}
   {keys(folderNames).map(k=>{
    const files=p.files.filter(f=>f.folder.split('/')[0]===o.folders[k]);
    const rows=k==='routes'||k==='committee'?null:p.batches[k];
    const count=rows&&k!=='committee'&&o.enabled[k]?plural(rows.length,'family','families')+' · '+plural(rows.reduce((n,e)=>n+e.family.children.length,0),'child','children'):
      k==='routes'&&o.enabled.routes?plural(o.standard,'standard route')+' · '+plural(o.short,'short route'):'';
    return <details key={k} className="production-folder">
     <summary><Folder size={16} aria-hidden="true"/> {o.folders[k]||folderNames[k]} <span className="muted">{count&&count+' · '}{files.length?plural(files.length,'PDF'):'Omitted'}{files.some(f=>f.kind==='checkin')&&' · Includes 1 packing control list'}</span></summary>
     {files.map(f=>{
      const {recipient,stock,copies}=distribution(f,o);
      return <div key={f.folder+'/'+f.name}>{f.folder.includes('/')&&f.folder.split('/')[1]+' / '}{f.name}
       <span className="muted"> · {recipient} · {stock}{!!copies&&' · '+plural(copies,'copy','copies')}</span></div>
     })}
    </details>
   })}
  </section>
  <section className="panel panel-padding">
   <div className="production-line"><h2 tabIndex={-1} id="run-settings">Run settings</h2><Button disabled={invalid} onClick={defaults}>Save as defaults</Button></div>
   <details><summary>Documents and packing control lists</summary>
    <p>Each packing group includes its own packing control list. Pickup takes precedence over Day 2 pulls.</p>
    <div className="production-grid">{keys(optionLabels).filter(k=>!['eventLetters','eventRoster','pickupLabels','guide','bagLabels'].includes(k)).map(toggle)}</div>
    {o.enabled.pickupEvent&&<details><summary>Pickup event documents</summary><div className="production-grid">{toggle('eventRoster')}{toggle('eventLetters')}{toggle('pickupLabels')}</div></details>}
    {o.enabled.routes&&toggle('bagLabels')}
    {o.enabled.standard&&<label><input type="checkbox" checked={o.splitPriority} onChange={e=>patch({splitPriority:e.target.checked})}/>Separate PDF per priority</label>}
    {batches.filter(k=>o.enabled[k]).map(k=><details key={k}><summary>{o.folders[k]} extras</summary>
     <div className="production-grid">{(['stickers','qa','letters'] as const).map(doc=><label key={doc}>
      <input type="checkbox" disabled={!o.enabled[doc]} checked={o.enabled[doc]&&o.extras[k][doc]}
       onChange={e=>patch({extras:{...o.extras,[k]:{...o.extras[k],[doc]:e.target.checked}}})}/>{optionLabels[doc]}</label>)}</div></details>)}
    <label><input type="checkbox" checked={o.uploads} onChange={e=>patch({uploads:e.target.checked})}/>I reviewed uploads for privacy. Include them in volunteer packets this time.</label>
   </details>
   <details><summary>Distribution guide and print copies</summary>
    {toggle('guide')}
    <p>These counts tell the print lead how many copies to print. Zero keeps private letters in the export for digital use only.</p>
    <div className="production-grid">{keys(printJobs).map(k=><Field key={k} label={printJobs[k]}>
     <input type="number" min={k==='letters'?0:1} max="99" value={o.printCopies[k]} onChange={e=>patch({printCopies:{...o.printCopies,[k]:Number(e.target.value)}})}/>
    </Field>)}</div>
   </details>
   <details><summary>Routes</summary><div className="production-grid">{routeCounts}
    <Button onClick={planner} disabled={invalid}>Apply in Route planner…</Button></div></details>
   <details><summary>Airtable fields and packing order</summary>
    <p>Choose the checkbox for each special pull. Only use Unused for absent or empty fields. Checked special pulls must stay in their group.</p>
    <div className="production-grid">{pulls.map(k=><Field key={k} label={handlingNames[k]}>
     <select value={o.fields[k]} onChange={e=>patch({fields:{...o.fields,[k]:e.target.value}})}>
      <option value="">Unused</option>
      {[...new Set([o.fields[k],...columns])].filter(Boolean).map(c=><option key={c}>{c}</option>)}
     </select></Field>)}</div>
    <Field label="Priority field"><select value={o.priorityField} onChange={e=>patch({priorityField:e.target.value})}>
     <option value="">Detect Priority or Priority Level</option>{columns.map(c=><option key={c}>{c}</option>)}</select></Field>
    <div className="production-grid">{o.order.map((g,i)=><Field label={'Stack '+(i+1)} key={i}><select value={g} onChange={e=>{
      const order=o.order.slice(),j=order.findIndex(v=>v===e.target.value);
      [order[i],order[j]]=[order[j],order[i]];patch({order});
     }}>{groups.map(v=><option value={v} key={v}>{v==='unassigned'?'Unassigned':'Priority '+v}</option>)}</select></Field>)}</div>
   </details>
   <details><summary>Stickers and packing instructions</summary>
    <div className="production-grid"><Field label="Stickers per family"><input type="number" min="1" max="99" value={o.copies} onChange={e=>patch({copies:Number(e.target.value)})}/></Field>
     <Field label="Label stock"><select value={o.format} onChange={e=>patch({format:e.target.value as ProductionOptions['format']})}><option value="5160">Avery 5160</option><option value="5163">Avery 5163</option></select></Field></div>
    {keys(o.instructions).map(k=><Field key={k} label={k==='pickup'||k==='standard'?optionLabels[k]:handlingNames[k]}><input maxLength={140} value={o.instructions[k]} onChange={e=>patch({instructions:{...o.instructions,[k]:e.target.value}})}/></Field>)}
   </details>
   <details><summary>Folder names</summary><div className="production-grid">{keys(folderNames).map(k=><Field key={k} label={folderNames[k]}>
    <input maxLength={80} value={o.folders[k]} onChange={e=>patch({folders:{...o.folders,[k]:e.target.value}})}/></Field>)}</div></details>
  </section>
 </fieldset>;
}
