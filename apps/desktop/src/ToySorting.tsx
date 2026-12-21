import React,{useMemo,useState} from 'react';
import {paperEntryId,plural,type Family} from './model';
import {PARENT_NOTES} from './merge';
import {packingList,qaRoster,hasUploads,qaColumns,sortingPlan,sortingIdError,demand,ageBands,toyCategories,groups,type Batch,type Bag,type Output} from './sorting';
import {fileStamp,sortingPdf} from './printing';
import {saveFile} from './native';
import {AssetImage,Button,Field,PageActions,errText,type Ctx} from './ui';
import {MergePage} from './mailmerge';

const titles={volunteers:'Wish lists',qa:'QA checklist',letters:'Private letters',demand:'Toy demand',categories:'Toy categories'};
const familyCount=(n:number)=>plural(n,'family','families');
const batchNames:Record<Batch,string>={pickup:'Pickup families · Day 1',assigned:'Priority 1 → 2 → 3, then unassigned','1':'Priority 1','2':'Priority 2','3':'Priority 3',unassigned:'Unassigned'};
const choices:Batch[]=['pickup','assigned',...groups];

function WishPage({family,bag,per}:{family:Family;bag:Bag;per:number}){
  const list=packingList(family,per);
  const {id,sections,uploads}=list;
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
      <h3 className="merge-heading">2. Pack the toys</h3>
      <p>{list.packing}</p>
      {sections.map(({title,total,rows})=><section key={title}>
        <p><strong>{title}</strong> · {total}</p>
        <table className="merge-gifts"><thead><tr>{list.columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map((row,i)=><tr key={i}>
            <td>{row.name}</td><td>{row.age}</td>{row.choices.map((choice,j)=><td key={j}>{choice}</td>)}<td>□</td>
          </tr>)}</tbody>
        </table>
      </section>)}
      <h3 className="merge-heading">3. {list.label}</h3>
      <p>{list.stick}</p><p>{list.bring}</p>
      {list.questions.map(q=><p className="merge-small" key={q}>{q}</p>)}
      <p className="merge-label">QA initials {sections.map((_,i)=><span key={i}> · Bag {i+1} ________</span>)}</p>
    </article>
    {uploads.map((upload,i)=><article className="merge-page sorting-page" key={i} aria-label="Letter attachment">
      {header(`Letter ${i+1} of ${uploads.length}`)}
      {'hash' in upload?<AssetImage key={upload.hash} hash={upload.hash} alt={`Entry ID ${id}, uploaded letter ${i+1}`}/>:<p className="merge-text">{upload.text}</p>}
    </article>)}
    <details className="merge-page sorting-stickers">
      <summary>{plural(sections.length,'bag sticker')} for Entry ID {id}</summary>
      <div>{sections.map((_,i)=><strong key={i}>{id}</strong>)}</div>
    </details>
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
  const {batches,waiting,wishing,uncounted}=plan;
  // Day 1 (no routes yet) opens on toy demand and the pickup batch; Day 2 on the priority stacks.
  const [batch,setBatch]=useState<Batch>(()=>!s.routes.length&&batches.pickup.length?'pickup':(['assigned','pickup'] as Batch[]).find(b=>batches[b].length)??'assigned');
  const [selected,setSelected]=useState<Output>(()=>s.routes.length?'volunteers':'demand');
  const hasFamilies=wishing.length>0||plan.skipped.length>0;
  const format=hasFamilies?selected:'categories';
  const reference=format==='categories';
  const [index,setIndex]=useState(0);
  const [guide,setGuide]=useState<{plain:string;stickers:string;format:string}|null>(null);
  const counting=format==='demand';
  const byBatch=!reference&&!counting;
  const qa=format==='qa';
  const volunteer=format==='volunteers';
  const list=byBatch?batches[batch]:counting?wishing:[];
  const letters=volunteer&&list.some(hasUploads);
  const notes=volunteer&&list.some(f=>f.additional||f.additionalTranslation);
  const saved=volunteer&&!!guide;
  const pos=Math.min(index,list.length-1);
  const f=list[pos];
  const bag=f&&plan.bags.get(f.id);
  const count=reference?'1 page':familyCount(list.length);
  const problem=(qa||volunteer)?sortingIdError(list,plan):undefined;
  const saveLabel={volunteers:'Save wish lists',qa:'Save QA checklist',letters:'Save private letters',demand:'Save toy demand',categories:'Save toy categories'}[format];
  // Toy demand lists only the families it leaves out; the others are counted.
  const skipped=reference?[]:counting?plan.skipped.filter(x=>!x.counted):plan.skipped;
  const reasons=new Set(skipped.map(x=>x.reason));
  const review=skipped.some(x=>/letter review/i.test(x.reason));
  async function save(){
    setBusy(true);
    try{
      const result=await sortingPdf(s,batch,format);
      const {bytes,pages}=result;
      // Volunteer filenames must not disclose the priority group.
      const suffix=format==='letters'||qa?' - '+batchNames[batch]:format==='volunteers'&&batch==='pickup'?' - Pickup families':'';
      if(await saveFile(bytes,titles[format]+suffix+' - '+fileStamp()+'.pdf','application/pdf')){
        if(result.paperPages&&result.stickerPages)setGuide({plain:result.paperPages,stickers:result.stickerPages,format:s.settings.labelFormat});
        setToast(titles[format]+' saved · '+(reference?'':count+' · ')+plural(pages,'page'));
      }
    }catch(e){setError(errText(e))}finally{setBusy(false)}
  }
  const status=reference?`All ${toyCategories.length} sign-up categories on one sheet for the sorting tables.`:
    !wishing.length?'No families need toys yet.':
    counting?`Children per toy and age band, to set up sorting tables and plan the supply run.${uncounted?` Not counted: ${familyCount(uncounted)} on hold, not ready, toy tag or special purchase.`:''}`:
    batch!=='pickup'&&!s.routes.length?'Delivery wish lists open once routes are planned, after letters close.':
    !list.length?'No families are ready in this batch.':
    qa?'Keep the checklist and master list at the QA table.':
    format==='letters'?'Each letter matches its delivery or pickup label.':
    saved?'Wish lists saved. Print the two ranges separately, then preview the QA checklist.':
    `Wish lists${letters?' and uploaded letters':''} first, then Avery ${s.settings.labelFormat} stickers.`;
  const ranges=guide&&<div className="form-grid sorting-ranges">
    <Field label="Plain paper pages · single-sided"><input readOnly value={guide.plain} onFocus={e=>e.target.select()}/></Field>
    <Field label={`Avery ${guide.format} stickers · 100% · single-sided`}><input readOnly value={guide.stickers} onFocus={e=>e.target.select()}/></Field>
  </div>;
  return <>
    <PageActions>{(reference||list.length>0)&&(saved?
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
        </div>
        {format==='letters'&&<p className="inline-warning">Private letters include names, addresses and original family details. Keep them off sorting tables.</p>}
        {(letters||notes)&&!saved&&<p className="small-note">
          Check {notes&&letters?'parent notes and uploaded pages':letters?'uploaded pages':'parent notes'} for personal details before sharing.
        </p>}
        {saved&&<>
          {ranges}
          <button className="text-button" disabled={busy||!!problem} onClick={save}>Save wish lists again…</button>
        </>}
        {qa&&guide&&<details><summary>Wish list print ranges</summary>{ranges}</details>}
      </div>}
      {byBatch&&waiting.length>0&&s.routes.length>0&&batch!=='pickup'&&<div className="merge-options"><p className="small-note">{familyCount(waiting.length)} aren’t on a route yet · <button className="text-button" onClick={()=>ctx.navigate('Route planner')}>Open Route planner</button></p></div>}
      {skipped.length>0&&<details className="merge-options"><summary>{reasons.size===1?`${familyCount(skipped.length)} · ${[...reasons][0]}`:`${familyCount(skipped.length)} can’t print yet`}</summary>
        {review&&<button className="text-button" onClick={()=>ctx.navigate('Letter review')}>Open Letter review</button>}
        {skipped.map(({family:x,reason})=><p key={x.id}><button className="text-button" onClick={()=>ctx.openFamily(x)}>#{x.id} · {x.name}</button>{reasons.size>1&&<> · {reason}</>}</p>)}
      </details>}
    </section>
    {reference&&<div className="merge-preview">
      <article className="merge-page category-page" aria-label="Toy categories preview">
        <header className="merge-bar"><strong>Toy categories</strong></header>
        <ol>{toyCategories.map(name=><li key={name}>{name}</li>)}</ol>
      </article>
    </div>}
    {counting&&wishing.length>0&&<div className="merge-preview"><DemandPage families={wishing}/></div>}
    {qa&&f&&!problem&&<div className="merge-preview"><QAPage roster={qaRoster(list,plan)}/></div>}
    {byBatch&&!qa&&f&&bag&&<div className="merge-preview">
      {list.length>1&&<div className="merge-toolbar"><Button disabled={pos===0} onClick={()=>setIndex(pos-1)}>Previous</Button>
        <span aria-live="polite">Family {pos+1} of {list.length}</span>
        <Button disabled={pos===list.length-1} onClick={()=>setIndex(pos+1)}>Next</Button></div>}
      {format==='volunteers'?<WishPage family={f} bag={bag} per={Math.max(1,s.settings.kidsPerBag)}/>:
       <MergePage f={f} title={bag.letter} right={'Coordinator only · #'+paperEntryId(f)}/>}
    </div>}
  </>;
}
