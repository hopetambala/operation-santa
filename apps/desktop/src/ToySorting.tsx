import React,{useMemo,useState} from 'react';
import {paperEntryId,plural,type Family} from './model';
import {sortingInformation,dayTwoPacket,sortingPlan,bagMark,wish,demand,ageBands,groups,type Batch,type Bag,type Output} from './sorting';
import {fileStamp,sortingPdf} from './printing';
import {saveFile} from './native';
import {Button,Field,PageActions,errText,type Ctx} from './ui';
import {MergePage} from './mailmerge';

const titles={volunteers:'Wish lists',letters:'Private letters',demand:'Toy demand'};
const familyCount=(n:number)=>plural(n,'family','families');
const batchNames:Record<Batch,string>={pickup:'Pickup families · Day 1',assigned:'Priority 1 → 2 → 3, then unassigned','1':'Priority 1','2':'Priority 2','3':'Priority 3',unassigned:'Unassigned'};
const choices:Batch[]=['pickup','assigned',...groups];

function WishPage({family,bag,per,pickup}:{family:Family;bag:Bag;per:number;pickup:boolean}){
  const count=Math.ceil(family.children.length/per);
  const info=sortingInformation(family);
  const packet=pickup?null:dayTwoPacket(family);
  return <article className="merge-page" aria-label="Wish list preview">
    <header className="merge-bar"><strong>{bag.title}</strong><span>{packet?packet.entry:'Day 1 · Pickup families'}</span></header>
    {packet&&<>
      <p><strong>{packet.total}</strong></p>
      <p>{packet.instructions}</p>
      {packet.questions.map(q=><p className="merge-small" key={q}>{q}</p>)}
    </>}
    {info.length>0&&<>
      <h3 className="merge-heading">Additional Information</h3>
      {info.map((line,i)=><p key={i} className="merge-text">{line}</p>)}
    </>}
    {packet&&<>
      <h3 className="merge-heading">Letters</h3>
      {packet.letters.map(({child,translation,original},i)=><section className="merge-child" key={i}>
        <p className="merge-label">{child}{translation&&' · English translation'}</p>
        {translation&&<p className="merge-text">{translation}</p>}
        {translation&&original&&<p className="merge-label">Spanish original</p>}
        {original&&<p className="merge-text">{original}</p>}
      </section>)}
      <h3 className="merge-heading">Wish list</h3>
    </>}
    <p>On each bag write “{bagMark(bag,count)}”. Check off each child as you pack.</p>
    {pickup&&<p>Use the choices first. Letter mentions are clues. Ask the lead about missing details.</p>}
    {Array.from({length:count},(_,b)=><section key={b}>
      <h3 className="merge-heading">Bag {b+1} of {count}</h3>
      <table className="merge-gifts"><thead><tr>{['Child','Age','First choice','Second choice','Letter mentions','Done'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{family.children.slice(b*per,(b+1)*per).map((c,i)=>{
          const w=wish(c);
          return <tr key={i}><td>{packet?packet.letters[b*per+i].child:b*per+i+1}</td><td>{w.age}</td><td>{w.first}</td><td>{w.second}</td><td>{w.mentions}</td><td>□</td></tr>;
        })}</tbody></table>
      <p>QA initials ________</p>
    </section>)}
  </article>;
}

function DemandPage({families}:{families:Family[]}){
  const d=useMemo(()=>demand(families),[families]);
  return <article className="merge-page" aria-label="Toy demand preview">
    <header className="merge-bar"><strong>Toy demand</strong><span>{plural(d.children,'child','children')} · {familyCount(families.length)}</span></header>
    {([['First choices',d.first],['Second choices',d.second]] as const).map(([name,rows])=><section key={name}>
      <h3 className="merge-heading">{name} · children</h3>
      <table className="merge-gifts"><thead><tr>{['Toy',...ageBands,'Total'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.label}><td style={{whiteSpace:'nowrap'}}>{r.label}</td>{r.cells.map((n,i)=><td key={i}>{n||''}</td>)}<td>{r.total}</td></tr>)}</tbody></table>
    </section>)}
  </article>;
}

export function ToySorting({ctx}:{ctx:Ctx}){
  const {s,busy,setBusy,setError,setToast}=ctx;
  const plan=useMemo(()=>sortingPlan(s),[s]);
  const {batches,waiting,wishing,uncounted}=plan;
  // Day 1 (no routes yet) opens on toy demand and the pickup batch; Day 2 on the priority stacks.
  const [batch,setBatch]=useState<Batch>(()=>!s.routes.length&&batches.pickup.length?'pickup':(['assigned','pickup'] as Batch[]).find(b=>batches[b].length)??'assigned');
  const [format,setFormat]=useState<Output>(()=>s.routes.length?'volunteers':'demand');
  const [index,setIndex]=useState(0);
  const counting=format==='demand';
  const list=counting?wishing:batches[batch];
  const pos=Math.min(index,list.length-1);
  const f=list[pos];
  const bag=f&&plan.bags.get(f.id);
  const count=familyCount(list.length);
  // Toy demand lists only the families it leaves out; the others are counted.
  const skipped=counting?plan.skipped.filter(x=>!x.counted):plan.skipped;
  const reasons=new Set(skipped.map(x=>x.reason));
  const review=skipped.some(x=>/letter review/i.test(x.reason));
  async function save(){
    setBusy(true);
    try{
      const {bytes,pages}=await sortingPdf(s,batch,format);
      // Volunteer filenames must not disclose the priority group.
      const suffix=format==='letters'?' - '+batchNames[batch]:format==='volunteers'&&batch==='pickup'?' - Pickup families':'';
      if(await saveFile(bytes,titles[format]+suffix+' - '+fileStamp()+'.pdf','application/pdf')){
        setToast(titles[format]+' saved · '+count+' · '+plural(pages,'page'));
      }
    }catch(e){setError(errText(e))}finally{setBusy(false)}
  }
  const status=!wishing.length?'No families need toys yet.':
    counting?`Children per toy and age band, to set up sorting tables and plan the supply run.${uncounted?` Not counted: ${familyCount(uncounted)} on hold, not ready, toy tag or special purchase.`:''}`:
    batch==='pickup'?'Each bag is named like its label in the pickup packet.':
    !s.routes.length?'Delivery wish lists open once routes are planned, after letters close.':
    format==='letters'?'Each letter matches its delivery label.':
    !list.length?'No families are ready in this batch.':
    'Day 2 · Keep each family’s pages together by Entry ID.';
  return <>
    <PageActions>{list.length>0&&<Button primary disabled={busy} onClick={save}>{format==='volunteers'?'Save wish lists':format==='letters'?'Save private letters':'Save toy demand'} · {count}…</Button>}</PageActions>
    <section className="panel first-panel merge-status">
      <div className="panel-head"><div><p>{status}</p></div></div>
      {wishing.length>0&&<div className="merge-options">
        <div className="form-grid">
          <Field label="Print for"><select value={format} disabled={busy} onChange={e=>{setFormat(e.target.value as Output);setIndex(0)}}>
            <option value="volunteers">Volunteers · Wish lists</option>
            <option value="letters">Coordinator · Private letters</option>
            <option value="demand">Committee · Toy demand counts</option>
          </select></Field>
          <Field label="Batch"><select value={counting?'':batch} disabled={busy||counting} onChange={e=>{setBatch(e.target.value as Batch);setIndex(0)}}>
            {counting&&<option value="">Every family that needs toys · {familyCount(wishing.length)}</option>}
            {choices.map(b=><option key={b} value={b} disabled={!batches[b].length}>{batchNames[b]} · {familyCount(batches[b].length)}</option>)}
          </select></Field>
        </div>
        {format==='letters'&&<p className="inline-warning">Private letters include names, addresses and original family details. Keep them off sorting tables.</p>}
        {format==='volunteers'&&<p className="small-note">Check for personal details before sharing with volunteers.</p>}
      </div>}
      {waiting.length>0&&s.routes.length>0&&!counting&&batch!=='pickup'&&<div className="merge-options"><p className="small-note">{familyCount(waiting.length)} aren’t on a route yet · <button className="text-button" onClick={()=>ctx.navigate('Route planner')}>Open Route planner</button></p></div>}
      {skipped.length>0&&<details className="merge-options"><summary>{reasons.size===1?`${familyCount(skipped.length)} · ${[...reasons][0]}`:`${familyCount(skipped.length)} can’t print yet`}</summary>
        {review&&<button className="text-button" onClick={()=>ctx.navigate('Letter review')}>Open Letter review</button>}
        {skipped.map(({family:x,reason})=><p key={x.id}><button className="text-button" onClick={()=>ctx.openFamily(x)}>#{x.id} · {x.name}</button>{reasons.size>1&&<> · {reason}</>}</p>)}
      </details>}
    </section>
    {counting&&wishing.length>0&&<div className="merge-preview"><DemandPage families={wishing}/></div>}
    {!counting&&f&&bag&&<div className="merge-preview">
      {list.length>1&&<div className="merge-toolbar"><Button disabled={pos===0} onClick={()=>setIndex(pos-1)}>Previous</Button>
        <span aria-live="polite">Family {pos+1} of {list.length}</span>
        <Button disabled={pos===list.length-1} onClick={()=>setIndex(pos+1)}>Next</Button></div>}
      {format==='volunteers'?<WishPage family={f} bag={bag} pickup={f.mode==='pickup'} per={Math.max(1,s.settings.kidsPerBag)}/>:
       <MergePage f={f} title={bag.letter} right={'Coordinator only · #'+paperEntryId(f)}/>}
    </div>}
  </>;
}
