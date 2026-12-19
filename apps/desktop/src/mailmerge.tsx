import React,{useMemo,useState} from 'react';
import {Printer,Download,AlertTriangle,CheckCircle2,Phone,Copy,FileText,Tag} from 'lucide-react';
import {paperEntryId,type Route,type Season,type Family,NO_TEAM,unrouted,routeColor,checkRoutes,printState,diffSincePrint,snapshot,uid,family,coordinatorHolds,NO_PHONE,routeStats,duration,plural,addressLines,phoneDisplay,held,letterOf,noLetter,features,needsLook,reviewCounts,pickupErrors,type RepairPage} from './model';
import {packet,combined,replacement,pickupPacket,labelTest,letterProof,navigationText,printCheck,fileStamp,versionOf} from './printing';
import {pdfText,rudolphLabel,accessText,NO_LETTER,heldNote,GIFT_TABLE,giftRow,familyTags,familyNotes,HELD_FAMILY,UNSUPPORTED_UPLOAD} from './merge';
import {fallbackCsv} from './importer';
import {native,saveFile,toB64,invoke,open} from './native';
import {type Ctx,Badge,Button,Field,Modal,AssetImage,PageActions,errText} from './ui';
import {changeSetting} from './more';
const pdf='application/pdf';
export function diffText(r:Route,s:Season){const d=diffSincePrint(r,s);if(!d)return 'Never printed.';const name=(id:string)=>`#${id} ${family(s,id)?.name||''}`.trim();return [d.added.length&&`Added: ${d.added.map(name).join(', ')}`,d.removed.length&&`Removed: ${d.removed.map(name).join(', ')}`,d.moved.length&&`Order changed for ${plural(d.moved.length,'stop','stops')}`,...d.changed.map(c=>`${name(c.id)}: ${c.fields.join(', ')} changed`),d.team&&'Team or lead changed',d.route&&!d.added.length&&!d.removed.length&&!d.moved.length&&'Start time or label changed'].filter(Boolean).join('\n')||'Only settings changed (stop or travel times, the North Pole, bags or labels).';}

// One family's letter page, as printing.ts letter() draws it for a team packet: the 2025 template's fields in its order,
// under the Route · Stop bar. Emoji are stripped here too, since the print font has none.
export function MergePage({f,title,right,look=0,delivery=false}:{f:Family;title:string;right:string;look?:number;delivery?:boolean}){
  const T=pdfText;const notes=familyNotes(f,delivery);const tags=familyTags(f);
  // Letters still to look at are said above the paper, not on it: the paper is what prints.
  return <>{look>0&&<p className="inline-warning merge-note"><AlertTriangle size={14}/> {T(f.name||'This family')}: {plural(look,'letter needs','letters need')} a look in Letter review before this page prints.</p>}<article className="merge-page" aria-label={`${title}, ${f.name||'Family'}`}>
    <header className="merge-bar"><strong>{T(title)}</strong><span>{T(right)}</span></header>
    {held(f)?<><p>Entry ID: {paperEntryId(f)}</p><p className="merge-box">{HELD_FAMILY}</p></>:<>
      <p className="merge-small">Rudolph Route: {rudolphLabel(f.rudolph)}</p>
      <p className="merge-small">Eaton Status: {T(f.hardship)}</p>
      <h3 className="merge-name">Family Name: {T(f.name||'Family')}</h3>
      <p className="merge-label">Address</p>
      <p className="merge-address">{addressLines(f).map((l,i)=><span key={i}>{T(l)}</span>)}</p>
      {(f.access||f.accessTranslation)&&<><p className="merge-label">Gate Code or Other Notes</p><p className="merge-box">{T(accessText(f))}</p></>}
      <p>Phone Number: {phoneDisplay(f.phone)}{tags&&<>{'   ·   '}{tags}</>}</p>
      <table className="merge-gifts"><colgroup>{GIFT_TABLE.map(([t,w])=><col key={t} style={{width:`${w/93}%`}}/>)}</colgroup>
        <thead><tr>{GIFT_TABLE.map(([t])=><th key={t} scope="col">{t}</th>)}</tr></thead>
        <tbody>{f.children.map(c=><tr key={c.id}>{giftRow(c).map((v,i)=><td key={i}>{T(v)}</td>)}</tr>)}</tbody></table>
      {notes.map(({title,lines})=><section key={title}>
        <p className="merge-label">{title}</p>
        {lines.map((line,i)=><p key={i} className="merge-text">{line}</p>)}
      </section>)}
      <h4 className="merge-heading">Letters:</h4>
      {f.children.map(c=>{const note=heldNote(c,false);const t=letterOf(c);return <section key={c.id} className="merge-child">
        <p className="merge-label">{T(c.name||'Child')}</p>
        {note?<p className="merge-quiet">{note}</p>:<>
          {noLetter(c)&&<p className="merge-quiet">{NO_LETTER}</p>}
          {t.trim()&&<p className="merge-text">{T(t)}</p>}
          {c.translation?.trim()&&<><p className="merge-label quiet">English translation</p><p className="merge-text">{T(c.translation)}</p></>}
          {c.files.map(a=>a.state==='converted'?a.renders.map(h=><AssetImage key={h} hash={h} alt={`${c.name||'Child'}’s letter or drawing`}/>)
            :a.state==='unsupported'?<p key={a.id} className="merge-quiet">{UNSUPPORTED_UPLOAD}</p>
            :<p key={a.id} className="inline-warning">{a.state==='failed'?'This upload didn’t download. Retry it in Letter review.':'This upload is still downloading.'}</p>)}
        </>}
      </section>})}
    </>}
  </article></>;
}

// Step 3 (Hope, 2026-12-03): the landing page is what the mail merge will look like. Routes are already planned, so each
// family's page shows in its route's stop order; printing happens here. Letter review is the step's second tab.
import {ToySorting} from './ToySorting';
export function MailMerge({ctx,sorting=false}:{ctx:Ctx;sorting?:boolean}){
  return sorting?<ToySorting ctx={ctx}/>:<RoutePackets ctx={ctx}/>;
}
function RoutePackets({ctx}:{ctx:Ctx}){const {s,update,setError,setToast,busy,setBusy}=ctx;const [duplex,setDuplex]=useState(false);const [includeManifest,setIncludeManifest]=useState(false);
 const [batchGuide,setBatchGuide]=useState<{file:string;format:string;stickers:string;plain:string;duplex:boolean}|null>(null);
 const [nav,setNav]=useState<Route|null>(null);const [show,setShow]=useState(false);const [pickupNote,setPickupNote]=useState('');
 // The checks depend only on the season; at 740 families / 50 routes they took 257ms, so a toggle here doesn't re-run them.
 const audit=useMemo(()=>checkRoutes(s,s.routes),[s]);const stale=useMemo(()=>s.routes.filter(r=>printState(r,s)==='Needs reprint'),[s]);const all=useMemo(()=>printCheck(s.routes,s,{season:true,audit}),[s,audit]);
 const pickups=useMemo(()=>s.families.filter(f=>f.mode==='pickup'&&f.status!=='cancelled').sort((a,b)=>a.name.localeCompare(b.name)),[s.families]);
 const [picked,setPicked]=useState<number|'pickup'>(()=>s.routes.some(r=>r.number===ctx.selectedRoute)?ctx.selectedRoute!:s.routes[0]?.number??'pickup');
 const route=picked==='pickup'?undefined:s.routes.find(r=>r.number===picked)??s.routes[0];
 const showPickup=picked==='pickup'||!route;
 const choose=(n:number|'pickup',focusPreview=false)=>{setPicked(n);if(n!=='pickup')ctx.selectRoute(n);requestAnimationFrame(()=>{const el=document.querySelector<HTMLElement>('.merge-preview');if(focusPreview)el?.focus({preventScroll:true});if(el&&(focusPreview||el.getBoundingClientRect().top<0))el.scrollIntoView({block:'start'})})};
 const record=(d:Season,r:Route,version:number)=>d.prints.push({id:uid(),route:r.number,version,at:new Date().toISOString(),snapshot:snapshot(r,d)});
 async function go(fn:()=>Promise<void>){setBusy(true);try{await fn()}catch(e){setError(errText(e))}finally{setBusy(false)}}
 const one=(r:Route)=>go(async()=>{const {bytes,version,pages}=await packet(r,s,{duplex,includeManifest});if(await saveFile(bytes,`${r.label} - v${version} - ${fileStamp()}.pdf`,pdf)){update(d=>record(d,r,version));setToast(`${r.label} v${version} saved (${pages} pages). Print version recorded.`)}});
 const replace=(r:Route)=>go(async()=>{const {bytes,version,pages}=await replacement(r,s,{duplex,includeManifest});if(await saveFile(bytes,`${r.label} - v${version} replacement pages - ${fileStamp()}.pdf`,pdf)){update(d=>record(d,r,version));setToast(`Replacement pages for ${r.label} saved (${pages} pages).`)}});
 const batch=(routes:Route[],label:string,season=false)=>go(async()=>{if(!routes.length)throw Error('Nothing to print.');const {bytes,versions,pages,stickerPages,paperPages}=await combined(routes,s,{duplex,includeManifest,season});const file=`${label} - ${fileStamp()}.pdf`;if(await saveFile(bytes,file,pdf)){setBatchGuide({file,format:s.settings.labelFormat,stickers:stickerPages,plain:paperPages,duplex});update(d=>routes.forEach(r=>record(d,r,versions[r.number])));setToast(`${plural(routes.length,'route packet')} saved in one PDF (${pages} pages).`)}});
 const each=(routes:Route[])=>go(async()=>{if(!routes.length)throw Error('Nothing to print.');const {errors}=printCheck(routes,s,{season:true});if(errors.length)throw Error(errors.slice(0,12).join('\n'));let dir='';if(native){const chosen=await open({directory:true,multiple:false,title:'Choose a folder for the route PDFs'});if(!chosen)return;dir=String(chosen);}const sep=dir.includes('\\')?'\\':'/';const done:{r:Route;v:number}[]=[];for(const r of routes){const {bytes,version}=await packet(r,s,{duplex,includeManifest});const name=`${r.label} - v${version} - ${fileStamp()}.pdf`;if(native)await invoke('write_export',{path:`${dir}${sep}${name}`,data:toB64(new Uint8Array(bytes))});else await saveFile(bytes,name,pdf);done.push({r,v:version});}update(d=>done.forEach(({r,v})=>record(d,r,v)));setToast(`${plural(done.length,'route PDF')} saved${dir?` to ${dir}`:''}.`)});
 async function printPickup(){setPickupNote('');setBusy(true);
  // The answer goes next to the button, not in the error banner at the top of the window.
  try{const {bytes,version,pages,held:waiting}=await pickupPacket(s,{duplex});if(await saveFile(bytes,`Pickup event - v${version}.pdf`,pdf)){update(d=>d.prints.push({id:uid(),route:0,version,at:new Date().toISOString(),snapshot:''}));setToast(`Pickup packet saved (${pages} pages).`);if(waiting.length)setPickupNote(`${plural(waiting.length,'family isn’t','families aren’t')} in this packet yet: ${waiting.slice(0,6).map(h=>`#${paperEntryId(family(s,h.id)!)} ${h.reason}`).join(' ')} They’re listed on the check-in sheet; print the packet again once they’re ready.`)}}catch(e){setPickupNote(errText(e))}finally{setBusy(false)}}
 if(!s.routes.length&&!pickups.length)return null;
 const holds=coordinatorHolds(s);const onRoutes=s.routes.reduce((n,r)=>n+r.ids.length,0);const blocked=all.errors.length>0;
 // What blocks printing, as the jobs that fix it, each named for its count (UI-PRINCIPLES: every count names its unit).
 // The same numbers as the step bar: letters to look at, addresses to confirm.
 const looks=(f:Family)=>f.children.filter(c=>needsLook(c,s.settings.letterLimit)).length;
 const lettersLeft=s.families.filter(f=>f.status!=='cancelled').reduce((n,f)=>n+looks(f),0);const addressesLeft=reviewCounts(s).addresses;
 const jobName=(page:RepairPage,letters=lettersLeft)=>page==='Letter review'?(letters?`Review ${plural(letters,'letter')}`:'Review letters'):page==='Address review'?(addressesLeft?`Confirm ${plural(addressesLeft,'address','addresses')}`:'Review addresses'):page==='Route planner'?'Review routes':'Review families';
 // UX review: the banner names what's left in one line; the toolbar's button and the sidebar go to each fix.
 // 0.4.6 UX review: "route problems" had no count. Routes with something to fix in the planner, and families off routes for
 // lack of room (address ones are in the address count; families left off on purpose are a note, not a blocker).
 const unroutedNow=unrouted(s);const offRoute=unroutedNow.noRoom.length;
 const routesToFix=s.routes.filter(r=>[...(audit.get(r.number)?.repairs.values()??[])].includes('Route planner')).length;
 const blocker=(page:RepairPage)=>page==='Letter review'?(lettersLeft?plural(lettersLeft,'letter'):'letters'):page==='Address review'?(addressesLeft?plural(addressesLeft,'address','addresses'):'addresses'):page==='Route planner'?[routesToFix&&`${plural(routesToFix,'route')} to fix`,offRoute&&`${plural(offRoute,'family','families')} without a route`].filter(Boolean).join(', '):'family problems';
 const fix=(page:RepairPage,routeNumber?:number)=>{if(page==='Route planner'&&routeNumber)ctx.selectRoute(routeNumber);ctx.navigate(page)};
 const jobs=(['Letter review','Address review','Route planner','Families'] as RepairPage[]).filter(page=>all.repairPages.has(page));
 // A pickup family is checked as the pickup packet checks it: everything but the address.
 const pickupRows=pickups.map(f=>({f,problem:pickupErrors(f,s)[0]}));
 const readyPickups=pickupRows.filter(row=>!row.problem).map(row=>row.f);
 const pickupProblems=pickupRows.filter(row=>row.problem).map(({f,problem})=>
   `#${paperEntryId(f)} ${f.name} is excluded. ${problem.replace(/^[^:]+:\s*/,'')}`);
 const pickupOnly=!s.routes.length;
 const printable=readyPickups.length;
 // One primary action, chosen by state: reprint what changed once packets are out, otherwise print every route.
 const reprint=stale.length>0;
 const st=route&&routeStats(route,s);const c=route&&audit.get(route.number);const state=route&&printState(route,s);const team=route&&s.teams.find(t=>t.id===route.team);
 return <>
 <PageActions>{pickupOnly&&printable>0&&<Button primary disabled={busy} onClick={printPickup}><Printer size={15}/>Print pickup packet · {plural(printable,'family','families')}…</Button>}{s.routes.length>0&&<>{reprint?<Button primary disabled={busy} onClick={()=>batch(stale,'NEEDS REPRINT')}><Printer size={15}/>Reprint changed routes ({stale.length})…</Button>:blocked&&jobs.length>0&&<Button primary onClick={()=>fix(jobs[0])}>{jobName(jobs[0])}</Button>}<Button primary={!reprint&&!(blocked&&jobs.length)} disabled={busy||blocked} onClick={()=>batch(s.routes,'ALL ROUTES',true)}><Printer size={15}/>Print all routes…</Button></>}</PageActions>
 <section className="panel first-panel merge-status">{!pickupOnly&&<div className="panel-head"><div><h2>{blocked?<><AlertTriangle size={17}/> {jobs.length?`Before printing: ${jobs.map(page=>blocker(page)).filter(Boolean).join(', ')}`:`${plural(all.errors.length,'problem')} ${all.errors.length===1?'blocks':'block'} printing`}</>:s.routes.length?<><CheckCircle2 size={17}/> Ready to print {plural(s.routes.length,'route')}</>:'Pickup event only'}</h2><p>{[s.routes.length&&`${plural(onRoutes,'family','families')} on ${plural(s.routes.length,'route')}`,pickups.length&&`${pickups.length} at the pickup event`].filter(Boolean).join(' · ')}</p></div>{(all.errors.length>0||all.warnings.length>0)&&<button type="button" className="text-button" aria-expanded={show} onClick={()=>setShow(!show)}>{show?'Hide details':'Details'}</button>}</div>}
   {show&&<div className="panel-padding check-list">{all.errors.map(e=><p key={e} className="error-line"><AlertTriangle size={13}/> {e}</p>)}{/* The route header says "No team yet"; repeating it as a warning made it look like a problem (0.4.6 UX review). */}{all.warnings.filter(w=>!w.endsWith(NO_TEAM)).map(w=><p key={w} className="muted">{w}</p>)}</div>}
   <details className="merge-options"><summary>Print options</summary>
     <div className="packet-options">
       <div className="packet-option-group">
         {s.routes.length>0&&<label className="checkbox"><input type="checkbox" checked={includeManifest} onChange={e=>setIncludeManifest(e.target.checked)}/>Include packing manifest</label>}
         <label className="checkbox"><input type="checkbox" checked={duplex} onChange={e=>setDuplex(e.target.checked)}/>Two-sided on plain paper (each family starts on a new sheet)</label>
       </div>
       <div className="packet-option-group">
         <Field label="Bag labels"><select value={s.settings.labelFormat} onChange={e=>changeSetting(ctx,'labelFormat',e.target.value as '5163'|'5160')}><option value="5163">Avery 5163 · 4×2 in · 10/sheet</option><option value="5160">Avery 5160 · 1×2⅝ in · 30/sheet</option></select></Field>
         <label className="checkbox"><input type="checkbox" checked={s.settings.labelAddress} onChange={e=>changeSetting(ctx,'labelAddress',e.target.checked)}/>Street address on labels</label>
         <p className="small-note">{showPickup?'The pickup check-in page lists its sticker pages.':'Each route cover lists its sticker pages.'} Print those single-sided at Actual Size (100%) on US Letter.</p>
         <Button disabled={busy} onClick={()=>go(async()=>{await saveFile(await labelTest(s),`Label alignment test ${s.settings.labelFormat}.pdf`,pdf)})}><Tag size={15}/>Alignment test page</Button>
       </div>
     </div>
     {s.routes.length>0&&<Button disabled={busy||blocked} onClick={()=>each(s.routes)}><Download size={15}/>One PDF per route…</Button>}
   </details>
   {batchGuide&&<details key={batchGuide.file} open className="merge-options"><summary>Print pages for {batchGuide.file}</summary>
     <p className="small-note">Enter each range in a separate print job. Use US Letter at Actual Size (100%) for the stickers.</p>
     <Field label={`Avery ${batchGuide.format} · single-sided`}><input readOnly value={batchGuide.stickers} onFocus={e=>e.target.select()}/></Field>
     <Field label={`Plain paper · ${batchGuide.duplex?'two-sided':'single-sided'}`}><input readOnly value={batchGuide.plain} onFocus={e=>e.target.select()}/></Field>
   </details>}
 </section>
 {s.routes.length>0&&!s.settings.depotPhone.trim()&&<div className="inline-warning flush" role="status">{NO_PHONE} <Button onClick={()=>ctx.navigate('Settings')}>Open Settings</Button></div>}
 {stale.length>0&&<section className="panel first-panel"><div className="panel-head"><div><h2>Call these teams</h2><p>Use changed pages to update a packet the team already has.</p></div><Button onClick={()=>navigator.clipboard?.writeText(stale.map(r=>{const t=s.teams.find(t=>t.id===r.team);return `${r.label}: ${t?.lead||'no lead'} ${t?.phone||''}\n${diffText(r,s)}`}).join('\n\n')).then(()=>setToast('Call list copied.'))}><Copy size={15}/>Copy call list</Button></div>{stale.map(r=>{
   const t=s.teams.find(t=>t.id===r.team);
   const problems=audit.get(r.number)!.errors.length;
   return <div className="scenario-row" key={r.number} role="group" aria-label={r.label}>
     <span><strong>{r.label} · {t?.lead||'No lead'} <a href={`tel:${t?.phone}`}><Phone size={12}/> {t?.phone||'—'}</a></strong><small className="pre">{diffText(r,s)}</small></span>
     {problems>0?<Button onClick={()=>choose(r.number,true)}>Review {plural(problems,'print problem')}</Button>:<div className="button-row">
       <Button disabled={busy} onClick={()=>one(r)}><Printer size={15}/>Print full route packet…</Button>
       <Button disabled={busy} onClick={()=>replace(r)}>Print changed pages…</Button>
     </div>}
   </div>
 })}</section>}
 <div className={pickupOnly?undefined:"merge-grid"}>
  {!pickupOnly&&<nav className="panel route-list" aria-label="Routes in the mail merge">
   {s.routes.map((r,i)=>{const rc=audit.get(r.number)!;const rs=printState(r,s);return <button type="button" className={`route-card ${!showPickup&&route?.number===r.number?'selected':''}`} aria-current={!showPickup&&route?.number===r.number?'true':undefined} aria-label={[r.label,plural(r.ids.length,'family','families'),rc.errors.length&&plural(rc.errors.length,'problem'),rs!=='Not printed'&&rs].filter(Boolean).join(', ')} key={r.number} onClick={()=>choose(r.number)}><span className="route-card-head"><span className="route-number" style={{background:routeColor(i)}}>{String(r.number).padStart(2,'0')}</span><strong>{r.label}</strong>{rs!=='Not printed'&&<Badge tone={rs==='Needs reprint'?'amber':'green'}>{rs}</Badge>}</span><span className="route-card-line">{plural(r.ids.length,'family','families')}{rc.errors.length>0&&<><span>·</span><AlertTriangle size={12}/> {plural(rc.errors.length,'problem')}</>}</span></button>})}
   {pickups.length>0&&<button type="button" className={`route-card ${showPickup?'selected':''}`} aria-current={showPickup?'true':undefined} aria-label={['Pickup event',plural(pickups.length,'family','families'),pickupProblems.length&&plural(pickupProblems.length,'problem')].filter(Boolean).join(', ')} onClick={()=>choose('pickup')}><span className="route-card-head"><strong>Pickup event</strong></span><span className="route-card-line">{plural(pickups.length,'family','families')}{pickupProblems.length>0&&<><span>·</span><AlertTriangle size={12}/> {plural(pickupProblems.length,'problem')}</>}</span></button>}
  </nav>}
  <section className="merge-preview" tabIndex={-1} aria-label="Mail merge preview">
   {!showPickup&&route&&st&&c?<>
    {/* One toolbar row: the route's number, colour and print state are already on its row in the list. */}
    <div className="panel merge-route-head"><div className="merge-toolbar"><div><h2>{route.label}</h2><p>{team?.name||'No team yet, write it on the cover'} · {plural(st.stops.length,'family','families')} · {plural(st.bags,'bag','bags')} · {duration(st.total)}{state!=='Not printed'?` · v${versionOf(route,s)-1}`:''}</p></div>
     <div className="print-actions">{(['Letter review','Address review','Route planner','Families'] as RepairPage[]).filter(page=>[...c.repairs.values()].includes(page)).map(page=><Button key={page} onClick={()=>fix(page,route.number)}>{jobName(page,st.stops.reduce((n,x)=>n+looks(x.f),0))}</Button>)}<Button onClick={()=>setNav(route)}>QR codes for phones</Button>{state==='Needs reprint'&&<Button disabled={busy||c.errors.length>0} onClick={()=>replace(route)}>Print changed pages…</Button>}<Button disabled={busy||c.errors.length>0} onClick={()=>one(route)}><Printer size={15}/>Print full route packet…</Button></div></div>
     {c.errors.length>0&&<ul className="issue-list">{c.errors.map(e=><li key={e}>{e}</li>)}</ul>}
     {state==='Needs reprint'&&<p className="small-note pre">{diffText(route,s)}</p>}</div>
    {st.stops.length?st.stops.map(({f,stopLabel})=><MergePage delivery key={f.id} f={f} look={looks(f)} title={`${route.label} · Stop ${stopLabel}`} right={team?`${team.name} · #${paperEntryId(f)}`:`#${paperEntryId(f)}`}/>):<p className="small-note">No families on this route yet.</p>}
   </>:<>
    <div className="panel merge-route-head"><div className="merge-toolbar"><div><h2>Pickup event</h2><p>{pickupProblems.length?`${plural(printable,'family','families')} ready to print · ${plural(pickupProblems.length,'family','families')} on hold`:`${plural(printable,'family','families')} · check-in sheet, family letters and bag labels`}</p></div>
     <div className="print-actions">{pickupProblems.some(e=>/letter/.test(e))&&<Button onClick={()=>fix('Letter review')}>Review letters</Button>}{!pickupOnly&&<Button disabled={busy||!printable} onClick={printPickup}><Printer size={15}/>Print pickup packet…</Button>}</div></div>{pickupProblems.length>0&&<ul className="issue-list">{pickupProblems.map(e=><li key={e}>{e}</li>)}</ul>}{pickupNote&&<p className="inline-warning flush" role="status">{pickupNote}</p>}</div>
    {readyPickups.map(f=><MergePage key={f.id} f={f} look={looks(f)} title={`Pickup · ${f.name}`} right={`#${paperEntryId(f)}`}/>)}
   </>}
  </section>
 </div>
 {/* Settings ▸ Advanced ▸ Extra printouts: kept for the coordinator who needs them, out of everyone else's way. */}
 {features(s).extraPrints&&<section className="panel scenario-panel"><div className="panel-head"><div><h2>Extra printouts</h2><p>A proof of the letters held from volunteers and a CSV for MyRouteOnline.</p></div></div><div className="panel-padding button-row start"><Button disabled={busy||!holds.length} onClick={()=>go(async()=>{const {bytes}=await letterProof(holds,s,'Coordinator hold');await saveFile(bytes,`Coordinator holds - ${fileStamp()}.pdf`,pdf)})}><FileText size={15}/>Coordinator holds ({holds.length})</Button><Button onClick={()=>saveFile(fallbackCsv(s),'MyRouteOnline.csv','text/csv')}><Download size={15}/>MyRouteOnline CSV</Button></div></section>}
 {nav&&<Modal title={`${nav.label} · phone links`} wide onClose={()=>setNav(null)}><p>Text this to the team lead. Links carry addresses only, never names. Open them in the Google Maps app.</p><textarea className="mono" rows={10} readOnly value={navigationText(nav,s)}/><div className="form-footer"><Button primary onClick={()=>navigator.clipboard?.writeText(navigationText(nav,s)).then(()=>setToast('Links copied.'))}><Copy size={15}/>Copy</Button></div></Modal>}</>}
