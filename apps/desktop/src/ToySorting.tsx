import React,{useMemo,useState} from 'react';
import {paperEntryId,plural,type Family} from './model';
import {PARENT_NOTES} from './merge';
import {priority,fulfillmentAudit,recordResolution,defaultStickerCopies,validStickerCopies,maxStickerCopies,packingList,qaRoster,hasUploads,qaColumns,sortingPlan,sortingIdError,demand,ageBands,sortingCategories,groups,type GiftStatus,type Batch,type Bag,type Output} from './sorting';
import {StickerQuantity} from './StickerQuantity';
import {extraStickersPdf,fileStamp,sortingPdf} from './printing';
import {saveFile} from './native';
import {AssetImage,Button,Field,Modal,PageActions,errText,useCommand,type Ctx} from './ui';
import {MergePage} from './mailmerge';

const titles={volunteers:'Wish lists',qa:'QA checklist',letters:'Private letters',demand:'Toy demand',categories:'Toy categories'};
const familyCount=(n:number)=>plural(n,'family','families');
const batchNames:Record<Batch,string>={pickup:'Pickup families · Day 1',assigned:'All delivery priorities','1':'Priority 1','2':'Priority 2','3':'Priority 3',unassigned:'Unassigned'};
const choices:Batch[]=['pickup','assigned',...groups];

const giftLabels:Record<GiftStatus,string>={
  pickup:'Pickup',delivery:'Delivery',waiting:'Awaiting route',donor:'Donor toy tag',
  special:'Committee purchase',none:'No Toys',review:'Needs review',cancelled:'Cancelled',
};

function FollowUp({ctx,plan}:{ctx:Ctx;plan:ReturnType<typeof sortingPlan>}){
  const {s}=ctx;
  const {errors,outstanding}=fulfillmentAudit(s,plan);
  const followUp=React.useRef<HTMLDetailsElement>(null);
  useCommand('production-gifts',()=>{
    const section=followUp.current;
    if(section){section.open=true;section.querySelector('summary')?.focus();section.scrollIntoView({block:'start'})}
  });
  const reasons=new Map(plan.skipped.map(x=>[x.family.id,x.reason]));
  const pending=new Set(outstanding.map(x=>x.family.id));
  const saved=(s.resolutions??[]).filter(x=>!pending.has(x.id)&&plan.accounting.some(row=>
    row.family.id===x.id&&['donor','special','none','cancelled'].includes(row.status)));
  const actions:Partial<Record<GiftStatus,string>>={none:'Confirm No Toys instruction',donor:'Confirm donor gifts',special:'Confirm committee purchase',cancelled:'Cancellation reason'};
  return <>
    {errors.map((error,i)=><p key={i} role="alert" className="inline-warning">{error}</p>)}
    {outstanding.length>0&&<details ref={followUp} className="merge-options">
      <summary>Committee follow-up · {familyCount(outstanding.length)} · {plural(outstanding.reduce((n,r)=>n+r.family.children.length,0),'child','children')}</summary>
      {outstanding.map(({family:f,status})=>{
        const action=actions[status];
        const reason=reasons.get(f.id)??giftLabels[status];
        return <div key={f.id+status}>
          <p><button type="button" className="text-button" onClick={()=>ctx.openFamily(f)}>#{paperEntryId(f)} · {f.name} · {plural(f.children.length,'child','children')}</button> · {reason}{reason==='Not ready in Airtable'&&'. Resolve in Airtable, then import again.'}</p>
          {status==='waiting'&&<button className="text-button" onClick={()=>ctx.navigate('Route planner')}>Open Route planner</button>}
          {/letter review/i.test(reason)&&<button className="text-button" onClick={()=>ctx.navigate('Letter review')}>Open Letter review</button>}
          {action&&<form onSubmit={event=>{
            event.preventDefault();
            const note=String(new FormData(event.currentTarget).get('note')??'').trim();
            if(note)ctx.update(d=>recordResolution(d,f.id,note));
          }}>
            <Field label={action}><input name="note" required pattern=".*\\S.*" placeholder={status==='cancelled'?'Why was this cancelled?':'Who confirmed gifts for every child?'}/></Field>
            <button type="submit" disabled={ctx.busy} className="text-button">Save note for #{paperEntryId(f)}</button>
          </form>}
        </div>;
      })}
    </details>}
    {saved.length>0&&<details className="merge-options"><summary>Recorded decisions · {familyCount(saved.length)}</summary>
      {saved.map(item=><p key={item.id}>#{item.id} · {item.note} · {item.actor}</p>)}
    </details>}
  </>;
}

function GiftSummary({plan}:{plan:ReturnType<typeof sortingPlan>}){
  const reviews=plan.accounting.filter(row=>row.status==='review').length;
  const count=(status?:GiftStatus)=>plan.accounting.reduce((n,row)=>
    n+(!status||row.status===status?row.family.children.length:0),0);
  return <details className="merge-options">
    <summary>Gift status · {plural(count(),'child','children')} on file
      {reviews>0&&` · ${plural(reviews,'family needs','families need')} review`}
    </summary>
    {(Object.keys(giftLabels) as GiftStatus[]).map(status=>{
      const families=plan.accounting.filter(row=>row.status===status).length;
      return families>0&&<p key={status}>{giftLabels[status]} · {familyCount(families)} · {plural(count(status),'child','children')}</p>;
    })}
  </details>;
}

function WishPage({family,bag,copies}:{family:Family;bag:Bag;copies:number}){
  const list=packingList(family);
  const {id,rows,uploads}=list;
  const header=(detail:string)=><header className="merge-bar">
    <div>{family.mode==='pickup'?'Pickup':bag.title}<br/><strong>Entry ID: {id}</strong></div><span>{detail}</span>
  </header>;
  return <>
    <article className="merge-page sorting-page" aria-label="Wish list preview">
      {header([list.priorityLabel,list.summary].filter(Boolean).join(' · '))}
      <h3 className="merge-heading">1. {list.read}</h3>
      {list.info.length>0&&<>
        <p className="merge-label">{PARENT_NOTES}</p>
        {list.info.map((line,i)=><p key={i} className="merge-text">{line}</p>)}
      </>}
      <h4 className="merge-label">Letters to Santa</h4>
      {rows.map((row,i)=>row.letters.map((letter,j)=><section key={i+'-'+j}>
        <strong>{row.name}</strong> · {letter.label}
        <p className="merge-text">{letter.text}</p>
      </section>))}
      {uploads.map((upload,i)=><section key={i} aria-label="Letter attachment">
        <strong>Step 1 · {upload.child} · Upload {i+1} of {uploads.length}</strong>
        {'hash' in upload?<AssetImage key={upload.hash} hash={upload.hash} alt={`Entry ID ${id}, uploaded letter ${i+1}`}/>:<p className="merge-text">{upload.text}</p>}
      </section>)}
      <h3 className="merge-heading">2. Pack the toys</h3>
      <p>{list.packing}</p>
      <section>
        <p><strong>{list.total}</strong></p>
        <table className="merge-gifts"><thead><tr>{list.columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map((row,i)=><tr key={i}>
            <td>{row.name}</td><td>{row.age}</td><td>{row.gender}</td>{row.choices.map((choice,j)=><td key={j}>{choice}</td>)}<td>□</td>
          </tr>)}</tbody>
        </table>
      </section>
      <h3 className="merge-heading">3. {list.label}</h3>
      <p>{list.stick}</p><p>{list.bring}</p>
      {list.questions.map(q=><p className="merge-small" key={q}>{q}</p>)}
      <p className="merge-label">QA initials ____________</p>
    </article>
    {validStickerCopies(copies)&&<details className="merge-page sorting-stickers">
      <summary>{plural(copies,'sticker')} for Entry ID {id}</summary>
      <div>{Array.from({length:copies},(_,i)=><strong key={i}>{id}
        {family.mode==='home'&&bag.route!=='Pending'&&<small>{bag.title} <b>{priority(family)==='unassigned'?'?':priority(family)}</b></small>}
      </strong>)}</div>
    </details>}
  </>;
}

function QAPage({roster}:{roster:ReturnType<typeof qaRoster>}){
  return <>
    <article className="merge-page qa-page" aria-label="QA checklist preview">
      <header className="merge-bar"><strong>QA Team Checklist</strong></header>
      {roster.sections.map(({title,items})=><section key={title}>
        <h3 className="merge-heading">{title}</h3>
        <ul>{items.map(item=><li key={item}>{item}</li>)}</ul>
      </section>)}
    </article>
    <article className="merge-page qa-page" aria-label="QA master list preview">
      <header className="merge-bar"><strong>Master List for QA Info</strong><span>{familyCount(roster.rows.length)}</span></header>
      <table className="merge-gifts">
        <thead><tr>{qaColumns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{roster.rows.map(({id,name,route,stop})=><tr key={id}>
          <td><strong>#{id}</strong></td><td>{name}</td><td>{route}</td><td>{stop}</td><td>________</td>
        </tr>)}</tbody>
      </table>
    </article>
  </>;
}

function DemandPage({families}:{families:Family[]}){
  const d=useMemo(()=>demand(families),[families]);
  return <article className="merge-page" aria-label="Toy demand preview">
    <header className="merge-bar"><strong>Toy demand</strong><span>{plural(d.children,'child','children')} · {familyCount(families.length)}</span></header>
    {([['First choices',d.first],['Second choices',d.second]] as const).map(([name,rows])=><section key={name}>
      <h3 className="merge-heading">{name} · children</h3>
      <table className="merge-gifts demand-counts"><thead><tr>{['Toy',...ageBands,'Total'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.label}><td>{r.label}</td>{r.cells.map((n,i)=><td key={i}>{n||''}</td>)}<td>{r.total}</td></tr>)}</tbody></table>
    </section>)}
  </article>;
}

export function ToySorting({ctx}:{ctx:Ctx}){
  const {s,busy,setBusy,setError,setToast}=ctx;
  const plan=useMemo(()=>sortingPlan(s),[s]);
  const {batches,wishing,uncounted}=plan;
  // Day 1 (no routes yet) opens on toy demand and the pickup batch; Day 2 on the priority stacks.
  const [batch,setBatch]=useState<Batch>(()=>!s.routes.length&&batches.pickup.length?'pickup':(['assigned','pickup'] as Batch[]).find(b=>batches[b].length)??'assigned');
  const [selected,setSelected]=useState<Output>(()=>s.routes.length?'volunteers':'demand');
  const hasFamilies=wishing.length>0||plan.skipped.length>0;
  const format=hasFamilies?selected:'categories';
  const reference=format==='categories';
  const [copies,setCopies]=useState(defaultStickerCopies);
  const [extras,setExtras]=useState(false);
  const [index,setIndex]=useState(0);
  const [guide,setGuide]=useState<{plain:string;stickers:string;format:string}|null>(null);
  const counting=format==='demand';
  const byBatch=!reference&&!counting;
  const qa=format==='qa';
  const volunteer=format==='volunteers';
  const list=byBatch?batches[batch]:counting?wishing:[];
  const pending=byBatch?list.filter(f=>plan.bags.get(f.id)?.route==='Pending').length:0;
  const letters=volunteer&&list.some(hasUploads);
  const saved=volunteer&&!!guide;
  const pos=Math.min(index,list.length-1);
  const f=list[pos];
  const bag=f&&plan.bags.get(f.id);
  const count=reference?'1 page':familyCount(list.length);
  const problem=volunteer&&!validStickerCopies(copies)?`Choose 1 to ${maxStickerCopies} stickers per family.`:
    (qa||volunteer)?sortingIdError(list,plan):undefined;
  const saveLabel={volunteers:'Save wish lists',qa:'Save QA checklist',letters:'Save private letters',demand:'Save toy demand',categories:'Save toy categories'}[format];
  // Toy demand lists only the families it leaves out; the others are counted.
  async function save(){
    setBusy(true);
    try{
      const result=await sortingPdf(s,batch,format,{stickerCopies:copies});
      const {bytes,pages}=result;
      // Volunteer filenames must not disclose the priority group.
      const suffix=format==='letters'||qa?' - '+batchNames[batch]:format==='volunteers'&&batch==='pickup'?' - Pickup families':'';
      if(await saveFile(bytes,titles[format]+suffix+' - '+fileStamp()+'.pdf','application/pdf')){
        if(result.paperPages&&result.stickerPages)setGuide({plain:result.paperPages,stickers:result.stickerPages,format:s.settings.labelFormat});
        setToast(titles[format]+' saved · '+(reference?'':count+' · ')+plural(pages,'page'));
      }
    }catch(e){setError(errText(e))}finally{setBusy(false)}
  }
  const status=reference?`All ${sortingCategories.length} categories on one sheet for the sorting tables.`:
    !wishing.length?'Check gift status for holds and separately packed gifts.':
    counting?`Children per toy and age band, to set up sorting tables and plan the supply run.${uncounted?` Not counted: ${familyCount(uncounted)} on hold, not ready, toy tag or special purchase.`:''}`:
    !list.length?'No families are ready in this batch.':
    qa?'Keep the checklist and master list at the QA table.':
    format==='letters'?'Match each letter by Entry ID and its delivery or pickup label.':
    saved?'Wish lists saved. Print the two ranges separately, then preview the QA checklist.':
    `Wish lists${letters?' and uploaded letters':''} first, then Avery ${s.settings.labelFormat} stickers.`;
  const ranges=guide&&<div className="form-grid sorting-ranges">
    <Field label="Plain paper pages · single-sided"><input readOnly value={guide.plain} onFocus={e=>e.target.select()}/></Field>
    <Field label={`Avery ${guide.format} stickers · 100% · single-sided`}><input readOnly value={guide.stickers} onFocus={e=>e.target.select()}/></Field>
  </div>;
  return <>
    {extras&&<ExtraStickers ctx={ctx} plan={plan} close={()=>setExtras(false)}/>}
    <PageActions>
      {plan.bags.size>0&&<Button disabled={busy} onClick={()=>setExtras(true)}>Print extra stickers…</Button>}
      {(reference||list.length>0)&&(saved?
      <Button primary disabled={busy||!!problem} onClick={()=>{setSelected('qa');setIndex(0)}}>Preview QA checklist · {count}</Button>:
      <Button primary disabled={busy||!!problem} onClick={save}>{saveLabel} · {count}…</Button>)}</PageActions>
    <section className="panel first-panel merge-status">
      <div className="panel-head"><div><p className={problem?'inline-warning':undefined}>{problem||status}</p></div></div>
      {hasFamilies&&<div className="merge-options">
        <div className="form-grid">
          <Field label="Print for"><select value={format} disabled={busy} onChange={e=>{setSelected(e.target.value as Output);setIndex(0)}}>
            <option value="volunteers">Volunteers · Wish lists</option>
            <option value="categories">Sorting tables · Toy categories</option>
            <option value="qa">QA table · Team checklist</option>
            <option value="letters">Coordinator · Private letters</option>
            <option value="demand">Committee · Toy demand counts</option>
          </select></Field>
          {!reference&&<Field label="Batch"><select value={counting?'':batch} disabled={busy||counting} onChange={e=>{setBatch(e.target.value as Batch);setIndex(0);setGuide(null)}}>
            {counting&&<option value="">Every family that needs toys · {familyCount(wishing.length)}</option>}
            {choices.map(b=><option key={b} value={b} disabled={!batches[b].length}>{batchNames[b]} · {familyCount(batches[b].length)}</option>)}
          </select></Field>}
          {volunteer&&<StickerQuantity value={copies} disabled={busy} onChange={n=>{setCopies(n);setGuide(null)}}/>}
        </div>
        {format==='letters'&&<p className="inline-warning">Private letters include names, addresses and original family details. Keep them off sorting tables.</p>}
        {volunteer&&list.length>0&&!saved&&<p className="small-note">
          Check Step 1 for personal details before sharing.
        </p>}
        {saved&&<>
          {ranges}
          <button className="text-button" disabled={busy||!!problem} onClick={save}>Save wish lists again…</button>
        </>}
        {qa&&guide&&<details><summary>Wish list print ranges</summary>{ranges}</details>}
      </div>}
      {pending>0&&<div className="merge-options"><p className="inline-warning">
        {familyCount(pending)} in this batch {pending===1?'awaits':'await'} a route. Keep these bags at QA by Entry ID. <button className="text-button" onClick={()=>ctx.navigate('Route planner')}>Open Route planner</button>
      </p></div>}
      {!reference&&<GiftSummary plan={plan}/>}
      {plan.accounting.length>0&&<FollowUp ctx={ctx} plan={plan}/>}
    </section>
    {reference&&<div className="merge-preview">
      <article className="merge-page category-page" aria-label="Toy categories preview">
        <header className="merge-bar"><strong>Toy categories</strong></header>
        <ol>{sortingCategories.map(name=><li key={name}>{name}</li>)}</ol>
      </article>
    </div>}
    {counting&&wishing.length>0&&<div className="merge-preview"><DemandPage families={wishing}/></div>}
    {qa&&f&&!problem&&<div className="merge-preview"><QAPage roster={qaRoster(list,plan)}/></div>}
    {byBatch&&!qa&&f&&bag&&<div className="merge-preview">
      {list.length>1&&<div className="merge-toolbar"><Button disabled={pos===0} onClick={()=>setIndex(pos-1)}>Previous</Button>
        <span aria-live="polite">Family {pos+1} of {list.length}</span>
        <Button disabled={pos===list.length-1} onClick={()=>setIndex(pos+1)}>Next</Button></div>}
      {format==='volunteers'?<WishPage family={f} bag={bag} copies={copies}/>:
       <MergePage f={f} title={bag.letter} right={'Coordinator only · #'+paperEntryId(f)}/>}
    </div>}
  </>;
}

function ExtraStickers({ctx,plan,close}:{ctx:Ctx;plan:ReturnType<typeof sortingPlan>;close:()=>void}){
  const {s,busy,setBusy,setToast}=ctx;
  const [query,setQuery]=useState('');
  const [counts,setCounts]=useState(new Map<string,number>());
  const [error,setError]=useState('');
  const [format,setFormat]=useState(s.settings.labelFormat);
  const families=useMemo(()=>[...plan.batches.pickup,...plan.batches.assigned].sort((a,b)=>a.name.localeCompare(b.name)),[plan]);
  const selected=families.filter(f=>counts.has(f.id));
  const term=query.trim().replace(/^#/,'').toLowerCase();
  const rows=families.filter(f=>[f.name,f.id,paperEntryId(f)].some(v=>v.toLowerCase().includes(term)));
  const total=[...counts.values()].reduce((sum,n)=>sum+n,0);
  const problem=[...counts.values()].some(n=>!validStickerCopies(n))?`Enter 1 to ${maxStickerCopies} stickers for each selected family.`:
    sortingIdError(selected,plan);
  function update(id:string,n?:number){
    const next=new Map(counts);
    if(n===undefined)next.delete(id);else next.set(id,n);
    setCounts(next);
    setError('');
  }
  async function save(){
    if(busy||!counts.size||problem)return;
    setBusy(true);
    try{
      const {bytes}=await extraStickersPdf({...s,settings:{...s.settings,labelFormat:format}},counts);
      if(await saveFile(bytes,'Extra ID stickers - '+fileStamp()+'.pdf','application/pdf')){
        setToast(`Saved ${plural(total,'sticker')} for ${familyCount(counts.size)}.`);
        close();
      }
    }catch(e){setError(errText(e))}finally{setBusy(false)}
  }
  return <Modal title="Print extra stickers" wide onClose={()=>{if(!busy)close()}}>
    <div className="print-row">
      <Field label="Search families"><input type="search" value={query} placeholder="Name or Entry ID" autoComplete="off"
        disabled={busy} onChange={e=>setQuery(e.target.value)}/></Field>
      <Field label="Label sheets"><select disabled={busy} value={format} onChange={e=>{setFormat(e.target.value as typeof format);setError('')}}>
        <option value="5163">Avery 5163</option><option value="5160">Avery 5160</option>
      </select></Field>
    </div>
    <div className="print-table extra-stickers">
      <table>
        <thead><tr><th>Family</th><th>Entry ID</th><th>Destination</th><th>Stickers</th></tr></thead>
        <tbody>{rows.map(f=>{
          const id=paperEntryId(f);
          return <tr key={f.id}>
            <td><label className="checkbox"><input type="checkbox" disabled={busy} checked={counts.has(f.id)}
              onChange={e=>update(f.id,e.target.checked?1:undefined)}/>{f.name}</label></td>
            <td>{id}</td>
            <td>{f.mode==='pickup'?'Pickup':plan.bags.get(f.id)?.title??'Awaiting route'}</td>
            <td>{counts.has(f.id)&&<StickerQuantity name={`Stickers for ${id}`} disabled={busy}
              value={counts.get(f.id)!} onChange={n=>update(f.id,n)}/>}</td>
          </tr>;
        })}</tbody>
      </table>
      {!rows.length&&<p>No ready families match this search.</p>}
    </div>
    {(problem||error)&&<p role="alert" className="inline-warning">{problem||error}</p>}
    <div className="form-footer">
      {query&&selected.some(f=>!rows.includes(f))&&<button className="text-button" onClick={()=>setQuery('')}>Show all families</button>}
      <span aria-live="polite">{familyCount(counts.size)} selected</span>
      <Button disabled={busy} onClick={close}>Cancel</Button>
      <Button primary disabled={busy||!!problem||!counts.size} onClick={save}>
        {counts.size&&!problem?`Save ${plural(total,'sticker')}…`:'Save stickers…'}
      </Button>
    </div>
  </Modal>;
}
