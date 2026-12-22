import React,{useState,useRef} from 'react';
import Papa from 'papaparse';
import {Lock,Unlock,RefreshCw,Plus,ArrowUp,ArrowDown,Pin,ArrowDownUp,MoreHorizontal,Upload,Trash2,AlertTriangle,Download,ArrowRight} from 'lucide-react';
import {type Season,type Team,assignTeam,nextTrip,routeStats,duration,clock,mins,audit,auditSetting,moveGroup,shiftStop,removeStop,routeReady,overtime,addressReady,outOfArea,address,uid,needsReason,seasonWarnings,checkRoutes,unrouted as unroutedOf,sentence,plural,eligible,features,geoLabel,addressProblems,routeFacts,notReadyReason} from './model';
import {nextRouteNumber,resequence,insertNew,fleetEstimate,limitOf,applySolve,planMessage} from './solver';
import {solveInWorker} from './solver-client';
import {type Ctx,Badge,Button,Field,Modal,Empty,MapView,PageActions,errText,useCommand,usePaneTop} from './ui';
import {readTable,teamRows,teamsNotIn,removeTeams,assignmentRows} from './workflow';
import {SettingsForm,routeTimingGroups} from './more';
import {dialogTabStop} from './a11y';
import {Setup} from './kit';
import {RouteLengthSheet} from './RouteLengthSheet';
import {saveFile} from './native';
function pendingMix(s:Season){
  const normal=s.routes.filter(r=>r.kind==='normal');
  return s.settings.fleetMode==='fixed'&&
    (normal.length!==s.settings.fleet||normal.filter(r=>r.short).length!==(s.settings.shortRoutes??0));
}
export function nextAfterPlan(s:Season,routesOnly=false):'addresses'|'teams'|'fit'|'letters'{
  const u=unroutedOf(s);
  if(!routesOnly&&u.needsAddress.length)return 'addresses';
  if(u.noRoom.length||pendingMix(s))return 'fit';
  if(s.routes.some(r=>r.kind==='normal'&&r.ids.length&&!s.teams.some(t=>t.id===r.team))&&
    s.teams.some(t=>!s.routes.some(r=>r.team===t.id)))return 'teams';
  return 'letters';
}
export function Planner({ctx}:{ctx:Ctx}){const {s,update,withReason,setError,setToast,busy,setBusy}=ctx;const [modal,setModal]=useState('');const [name,setName]=useState('');const [timingOpen,setTimingOpen]=useState(false);const [fleetText,setFleetText]=useState<string|null>(null);const pane=usePaneTop();const active=s.routes.find(r=>r.number===ctx.selectedRoute)||s.routes[0];const u=unroutedOf(s);const unrouted=u.all;const away=u.outOfArea;const addable=unrouted.filter(f=>!u.needsAddress.includes(f));
 const [shortText,setShortText]=useState<string|null>(null);
 const [bigger,expand]=useState(false);
 const [located,locate]=useState<{route:number;id:string}|null>(null);
 const selectedId=located?.route===active?.number?located?.id:undefined;
 const timingButton=useRef<HTMLButtonElement>(null);
 const doneButton=useRef<HTMLButtonElement>(null);
 // Keep the same map mounted. Reparenting it into a sheet would reset pan and zoom.
 React.useEffect(()=>{
   const grid=pane.current;
   if(!bigger||!grid)return;
   if(!active?.ids.length){expand(false);return}
   const others=[...document.querySelectorAll<HTMLElement>('.sidebar,.skip-link,main#workspace > *')]
    .filter(n=>n!==grid&&!n.contains(grid)&&!n.inert&&!n.querySelector('[role="dialog"]'));
   others.forEach(n=>n.inert=true);
   const exit=(e:KeyboardEvent)=>{
     if(e.defaultPrevented||document.querySelector('[role="dialog"]'))return;
     if(e.key==='Escape'){e.preventDefault();expand(false)}
     if(e.key!=='Tab')return;
     const controls=[...grid.querySelectorAll<HTMLElement>('button:enabled,a[href],input:enabled,select:enabled,summary')].filter(n=>n.getClientRects().length);
     const index=controls.findIndex(n=>n===document.activeElement);
     const next=dialogTabStop(e.shiftKey,false,index>=0,index,controls.length);
     if(next!==null){e.preventDefault();controls[next]?.focus()}
   };
   window.addEventListener('keydown',exit);
   doneButton.current?.focus({preventScroll:true});
   return ()=>{
     others.forEach(n=>n.inert=false);
     window.removeEventListener('keydown',exit);
     grid.querySelector<HTMLElement>('.expand-map')?.focus({preventScroll:true});
   };
 },[bigger,!!active?.ids.length]);
 React.useEffect(()=>{
   const list=pane.current?.querySelector<HTMLElement>('.route-list');
   const row=list?.querySelector<HTMLElement>('.selected');
   if(!list||!row)return;
   const reveal=()=>{
     if(!row.offsetHeight||!list.clientHeight)return;
     const top=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
     if(top<0||top+row.offsetHeight>list.clientHeight)list.scrollTop+=top-(list.clientHeight-row.offsetHeight)/2;
   };
   reveal();
   const observer=new ResizeObserver(reveal);observer.observe(list);
   return ()=>observer.disconnect();
 },[active?.number,bigger]);
 const latest=useRef(s);latest.current=s;
 const run=(routes:number[],fn:(d:typeof s,reason:string)=>void)=>withReason(reason=>update(d=>fn(d,reason)),needsReason(s,routes));
 useCommand('plan_routes',()=>{if(!busy)rebalance();});
 async function rebalance(){if(limitOf(s)<=0){setError('Allow more than 15 minutes between departure and the end of the delivery window.');return;}if(s.frozen){setError('Unfreeze the plan before rebalancing.');return}withReason(async reason=>{setBusy(true);try{await ctx.backup();const result=await solveInWorker(s);if(latest.current!==s)throw Error('The season changed during planning. Plan again with the latest stops.');const first=!s.routes.some(r=>r.ids.length);let moved=0;update(d=>{const c=applySolve(d,result,reason);moved=c.added.length+c.removed.length+c.moved.length});setToast(planMessage({routes:result.routes.length,longest:result.metrics.longest,shortest:result.metrics.shortest,spread:result.metrics.spread,unserved:result.unserved.length,outOfArea:result.outOfArea.length,moved,first,waiting:u.notReady.length||u.leftOff.length?0:u.needsAddress.length}));if(!result.routes.some(r=>r.number===active?.number))ctx.selectRoute(undefined);}catch(e){setError(errText(e))}finally{setBusy(false)}},needsReason(s,s.routes.filter(r=>!r.locked).map(r=>r.number)))}
 const st=active?routeStats(active,s):null;const warn=seasonWarnings(s);const planned=s.routes.some(r=>r.ids.length);const fixed=s.settings.fleetMode==='fixed';const minutes=limitOf(s);
 const limit=duration(Math.max(0,minutes));
 const optimize=()=>run([active.number],(d,reason)=>{
   const changed=resequence(d,active.number,reason);
   if(!changed){setToast(`${active.label} kept its order. The offline map showed no clear time saving.`);return;}
   const after=routeStats(d.routes.find(r=>r.number===active.number)!,d);
   // An older saved trip may use a different road profile. Compare both
   // orders under the current profile before reporting any savings.
   const before=routeStats({...active,road:undefined},s);
   const saved=Math.round((before.total-after.total)*60);
   setToast(saved>0?`${active.label} could save about ${saved<60?plural(saved,'second'):plural(Math.round(saved/60),'minute')} round trip.`:`${active.label} stop order updated.`);
 });
 const showUnrouted=()=>{const el=document.getElementById('unrouted-panel');el?.scrollIntoView({block:'start'});el?.querySelector<HTMLElement>('select,button')?.focus({preventScroll:true})};
 const shorts=s.settings.shortRoutes??0;
 const standard=s.settings.fleet-shorts;
 const setFleet=(v:number)=>{if(v>=1&&v<=150)update(d=>{
   auditSetting(d,'fleet',v);
 })};
 const standardInput=<input id="setup-fleet" aria-label="Standard routes" type="number" min="0" max={150-shorts}
   value={fleetText??standard} disabled={!fixed} onChange={e=>{
     const v=e.target.value;setFleetText(v);
     if(/^\d+$/.test(v))setFleet(Number(v)+shorts);
   }} onBlur={()=>setFleetText(null)}/>;
 const shortInput=<input id="setup-short" aria-label="Short routes" type="number" min="0" max={150-standard}
   value={shortText??shorts} onChange={e=>{
     const v=e.target.value;setShortText(v);
     const total=standard+Number(v);
     if(/^\d+$/.test(v)&&total>=1&&total<=150)update(d=>{
       auditSetting(d,'shortRoutes',Number(v));
       auditSetting(d,'fleet',total);
     });
   }} onBlur={()=>setShortText(null)}/>;
 const totalRoutes=plural(s.settings.fleet,'route');
 const plannedShorts=s.routes.filter(r=>r.short).length;
 const mixed=plannedShorts>0;
 const jumpToShort=()=>{
   const target=s.routes.find(r=>r.short&&!r.team)||s.routes.find(r=>r.short);
   if(!target)return;
   locate(null);
   ctx.selectRoute(target.number);
   requestAnimationFrame(()=>pane.current?.querySelector<HTMLElement>('.route-card.selected')?.focus({preventScroll:true}));
 };
 const countsChanged=pendingMix(s);
 const homes=s.families.filter(eligible).length;const ready=homes-u.needsAddress.length-u.leftOff.length-u.outOfArea.length-u.notReady.length;
 const estimate=React.useMemo(()=>fixed&&minutes>0?fleetEstimate(s):null,[fixed,minutes,s]);
 const forecast=estimate&&(estimate.oversized||estimate.overtime)?
   ['Expect overtime.',estimate.oversized?plural(estimate.oversized,'building')+' over the goal even on a dedicated route.':'',
    estimate.extra?'Allow about '+plural(estimate.extra,'more standard route')+' to meet the goal, including driving, waiting and return travel.':'',
    'The draft keeps every eligible family.'].filter(Boolean).join(' '):'';
 const routeChecks=React.useMemo(()=>checkRoutes(s,s.routes),[s]);
 const c=active?routeChecks.get(active.number):null;
 // S01 C9: name each blocking check and give the button that fixes it, instead of "1 blocking check".
 const fix=(e:string,page?:string)=>{const id=/#(\w+)/.exec(e)?.[1];if(/must be back by/.test(e))return <button type="button" className="text-button" onClick={()=>{expand(false);requestAnimationFrame(()=>document.getElementById('route-team')?.focus())}}>Choose a team</button>;if(e.startsWith('Re-sequence'))return <button type="button" className="text-button" disabled={active.locked} onClick={optimize}>Group stops</button>;if(page==='Address review')return <button type="button" className="text-button" onClick={()=>ctx.openReview('addresses',id)}>Open in Address review</button>;if(page==='Letter review')return <button type="button" className="text-button" onClick={()=>ctx.navigate('Letter review')}>Open in Letter review</button>;if(page==='Families'&&id){const f=s.families.find(f=>f.id===id);if(f)return <button type="button" className="text-button" onClick={()=>ctx.openFamily(f)}>Open the family</button>}return null};
 const focusStop=(id:string)=>locate({route:active.number,id});
 React.useEffect(()=>{
   const row=pane.current?.querySelector<HTMLElement>('.stop.selected'),list=row?.parentElement;
   if(!list||!row)return;
   const reveal=()=>{
     const top=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
     if(top<0||top+row.offsetHeight>list.clientHeight)list.scrollTop+=top-(list.clientHeight-row.offsetHeight)/2;
   };
   reveal();
   const observer=new ResizeObserver(reveal);observer.observe(list);observer.observe(row);
   return ()=>observer.disconnect();
 },[located,bigger,active]);
 const noTeam=s.routes.filter(r=>r.kind==='normal'&&r.ids.length&&!s.teams.some(t=>t.id===r.team));
 const next=nextAfterPlan(s,true);
 // First-time Routes (kit Setup): no route yet. The three things a plan needs, each editable here, then one button that drafts it.
 if(!s.routes.length){const go=ready>0;const time=(key:'start'|'end',label:string)=><><label htmlFor={`setup-${key}`}>{label}</label><input id={`setup-${key}`} type="time" value={s.settings[key]} onChange={e=>{const v=e.target.value;if(v)update(d=>auditSetting(d,key,v))}}/></>;
  return <Setup id="routes-setup-title" title="Plan routes in three steps" lead={<>Routes start and end at the North Pole ({s.settings.depot}). A team can take more than one route.</>}
   steps={[
    {title:'Addresses',detail:<>{ready} of {plural(homes,'home delivery','home deliveries')} are on the map. {u.needsAddress.length>0&&<button type="button" className="text-button" onClick={()=>ctx.openReview('addresses')}>Confirm {plural(u.needsAddress.length,'address','addresses')} in Import</button>}</>},
    {title:'How many routes',detail:<>{fixed?<span className="setup-fields"><label htmlFor="setup-fleet">Standard routes</label>{standardInput}
      <label htmlFor="setup-short">Short routes</label>{shortInput}
    </span>:'As few routes as fit the time limit.'} {fixed?'Short routes aim for half the time.':'The Teams list can wait.'} <button type="button" className="text-button" onClick={()=>ctx.navigate('Teams')}>Open Teams</button></>},
    {title:'When teams leave and get back',detail:<><span className="setup-fields">{time('start','Teams leave at')}{time('end','Delivery window ends')}</span>{minutes>0?`Allow ${limit} per route, including the return trip. Teams need 15 minutes to spare.`:'Allow more than 15 minutes for the delivery window.'}</>},
   ]}
   actions={go?<Button primary disabled={busy||minutes<=0} busy={busy} onClick={rebalance}><RefreshCw size={16} className={busy?'spin':''}/>{busy?<span className="stable-label" data-hold={fixed?`Draft ${plural(s.settings.fleet,'route')}`:'Draft routes'}><span>Planning…</span></span>:<span className="stable-label" data-hold="Planning…"><span>{fixed?`Draft ${plural(s.settings.fleet,'route')}`:'Draft routes'}</span></span>}</Button>:<Button primary onClick={()=>ctx.navigate('Families')}>Go to Import<ArrowRight size={16}/></Button>}
   picture={go?<div className="setup-map"><MapView s={s} large/></div>:undefined}
   tip={go?forecast||`${plural(ready,'family is','families are')} on the map and ready to plan.${u.needsAddress.length?` ${plural(u.needsAddress.length,'family waits','families wait')} for an address in Import; plan again once they’re confirmed.`:''}`:'Routes are built from the families you import in step 1.'}/>;}
 const facts=active?routeFacts(active,s):null;
 const back=clock(mins(s.settings.end)-15);
 const changeRoute=(n:number)=>{if(n!==active?.number){locate(null);ctx.selectRoute(n)}};
 const routes=s.routes.map(r=>{
   const rs=routeStats(r,s),team=s.teams.find(t=>t.id===r.team);
   const repairs=[...routeChecks.get(r.number)!.repairs.values()];
   const issue=rs.roadError?'Check address':team?.backBy&&rs.finish>mins(team.backBy)?'Late return':
     !repairs.length?(overtime(r,s,rs)?`${overtime(r,s,rs)} min over`:''):repairs.every(page=>page==='Letter review')?'Review letters':
     repairs.every(page=>page==='Address review')?'Check addresses':'Print blocked';
   return {r,rs,team,issue}
 });
 const cleared=s.families.filter(f=>routeReady(f)&&addressReady(f)&&!outOfArea(f,s.settings));
 const assigned=new Set(s.routes.flatMap(r=>r.ids));
 const standards=routes.filter(({r})=>r.kind==='normal'&&!r.short&&r.ids.length);
 const half=standards.reduce((n,{rs})=>n+rs.total,0)/(2*standards.length);
 const closeTiming=()=>{setTimingOpen(false);timingButton.current?.focus()};
 // Keep the guarded form mounted so folding it never loses unsaved edits.
 const timingForm=<section hidden={!timingOpen} id="fleet-timing" className="panel route-timing" onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented)closeTiming()}}>
  <div className="timing-intro"><div><h2>Timing for all routes</h2>
  <p>Aim to return 15 minutes before the window ends. Longer routes show a warning and keep every visit.</p></div>
  <button className="icon-btn" aria-label="Close route timing" onClick={closeTiming}>×</button></div>
  <SettingsForm ctx={ctx} groups={routeTimingGroups} done="Route timing saved." guard/>
 </section>;
 const switcher=<span className="route-switch">
  <span className="switch-label"><span aria-hidden="true">{active?.label}</span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
   <select aria-label="Choose route" value={active?.number} onChange={e=>changeRoute(Number(e.target.value))}>{routes.map(({r,rs,team,issue})=><option key={r.number} value={r.number}>{r.label} · {r.short?'Short · ':''}{team?.name||'No team yet'} · {plural(rs.places,'stop','stops')} · {rs.roadError?'Time unavailable':duration(rs.total)}{r.locked?' · Locked':''}{issue?' · '+issue:''}</option>)}</select>
  </span>
  <span className="route-count">{plural(s.routes.length,"route")} total</span>
 </span>;
 const summaryTiming=<div className="timing-picker">
  <button type="button" ref={timingButton} className="text-button" aria-controls="fleet-timing" aria-expanded={timingOpen} onClick={()=>setTimingOpen(v=>!v)}>Route timing<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>
  <span>Aim for <b>{duration(Math.max(0,Math.min(s.settings.target,minutes)))}</b> · Overtime after <b>{limit}</b> · Return goal <b>{back}</b></span>
 </div>;
 return <><div className="planner-controls route-controls">{fixed&&<><Field label="Standard routes">{standardInput}</Field>
 <Field label="Short routes">{shortInput}</Field></>}<Field label="How many routes"><select value={s.settings.fleetMode} onChange={e=>update(d=>auditSetting(d,'fleetMode',e.target.value as 'fixed'|'auto'))}><option value="fixed">Choose counts</option><option value="auto">As few as fit</option></select></Field>

 {countsChanged&&<div className="route-total" aria-live="polite"><strong>Next draft · {totalRoutes}</strong></div>}
 {summaryTiming}</div>
 {planned&&<div className="compact-meta">{cleared.filter(f=>assigned.has(f.id)).length} of {cleared.length} eligible delivery families assigned
  {mixed&&standards.length>0&&<> · Short route goal {duration(half)} · Half the average standard trip. Whole buildings, travel and waiting can add time.</>}
 </div>}
 {timingForm}
 <PageActions>{features(s).assignmentSheet&&planned&&<Button onClick={()=>saveFile(Papa.unparse(assignmentRows(s)),'Route assignment sheet.csv','text/csv').catch(e=>setError(errText(e)))}><Download size={15}/>Assignment sheet (.csv)</Button>}<Button disabled={!s.frozen&&u.noRoom.length>0} onClick={()=>withReason(reason=>update(d=>{audit(d,'Season','frozen',d.frozen,!d.frozen,reason);d.frozen=!d.frozen}),s.frozen&&needsReason(s,s.routes.map(r=>r.number)))}>{s.frozen?<Unlock size={15}/>:<Lock size={15}/>}{s.frozen?'Unfreeze plan':'Freeze plan'}</Button><Button onClick={()=>{setName('');setModal('special')}}><Plus size={16}/>Special route</Button>{/* Phase 4: before the freeze the plan is rebuilt with Rebalance; after it, late families go in with Insert. Never both. */}{s.frozen?<Button primary disabled={!u.noRoom.length} onClick={()=>withReason(reason=>update(d=>{const r=insertNew(d,reason);setToast(`${plural(r.inserted.length,'family','families')} inserted.${r.failed.length?` ${plural(r.failed.length,'family needs','families need')} a route. ${r.suggestion}`:''}`)}),needsReason(s,s.routes.filter(r=>!r.locked).map(r=>r.number)))}><Plus size={16}/>Insert new families</Button>:<><Button primary={s.routes.length>0&&next==='fit'} disabled={busy} busy={busy} onClick={rebalance} title={s.routes.length?'Re-plan unlocked routes: locked routes, special routes and pinned families stay as they are':undefined}><RefreshCw size={16} className={busy?'spin':''}/>{busy?<span className="stable-label" data-hold={countsChanged?'Re-plan '+totalRoutes:'Re-plan'} data-hold-extra={countsChanged?'':' unlocked routes'}><span>Planning…</span></span>:<span className="stable-label" data-hold="Planning…">{s.routes.length?<span>Re-plan{countsChanged?' '+totalRoutes:<span className="label-extra"> unlocked routes</span>}</span>:<span>Plan routes</span>}</span>}</Button>{/* Blocker from the UI review: once routes exist, re-planning isn't the next step; assigning teams is, then Letters. */}{s.routes.length>0&&<>{next==='teams'&&<Button primary onClick={()=>{ctx.selectRoute(noTeam[0].number);requestAnimationFrame(()=>{const card=document.querySelector<HTMLElement>('.route-card.selected');const list=card?.closest<HTMLElement>('.route-list');/* Scroll only the list (0.4.7 re-review: scrollIntoView moved the whole page too). */if(card&&list)list.scrollTop+=card.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-card.clientHeight)/2;document.getElementById('route-team')?.focus()})}}>{noTeam.length===1?`Give ${noTeam[0].label} a team`:`Assign teams to ${noTeam.length} routes`}</Button>}{/* Hope (Dec 11): Mail merge doesn't wait for teams; a coordinator can write a team on the packet. */}<Button primary={next==='letters'} onClick={()=>ctx.navigate('Letter pages')}>Go to Mail merge<ArrowRight size={16}/></Button></>}</>}</PageActions>
 {warn.map(w=><div className="inline-warning flush" key={w}>{w}</div>)}
 {fixed&&countsChanged&&forecast&&<div className="inline-warning flush" role="status">{forecast}</div>}
 {u.noRoom.length>0&&<div className="inline-warning flush" role="status">{plural(u.noRoom.length,'family needs','families need')} a route. {s.frozen?'Insert new families.':'Re-plan before freezing or printing.'}</div>}
 <div ref={pane} role={bigger?'region':undefined} aria-label={bigger?'Expanded route':undefined} className={bigger?'planner-grid big-map':'planner-grid'}><section className="panel route-list"><div className="panel-head"><h2>{plural(s.routes.length,'route','routes')}</h2>{mixed&&plannedShorts<s.routes.length&&<button type="button" className="text-button" onClick={jumpToShort} aria-label="Jump to a short route">{plural(plannedShorts,'short route')}</button>}{s.frozen&&<Badge tone="green"><Lock size={13}/>Frozen</Badge>}</div>{s.routes.length>0&&unrouted.length>0&&<div className={`${u.notReady.length===unrouted.length?'small-note':'inline-warning'} coverage`} role="status" data-unrouted={unrouted.length}>{u.needsAddress.length===unrouted.length?<><span>{plural(u.needsAddress.length,'address','addresses')} to confirm before {u.needsAddress.length===1?'that family goes':'those families go'} on a route.</span><button type="button" className="text-button" onClick={()=>ctx.openReview('addresses',u.needsAddress[0].id)}>Confirm addresses</button></>:<><span>{plural(unrouted.length,'home delivery','home deliveries')} {unrouted.length===1?'isn’t':'aren’t'} on a route: {[u.needsAddress.length&&`${plural(u.needsAddress.length,'address','addresses')} to confirm`,u.leftOff.length&&`${u.leftOff.length} left off routes`,u.notReady.length&&`${u.notReady.length} not ready in Airtable`,u.outOfArea.length&&`${u.outOfArea.length} out of area`,u.noRoom.length&&`${u.noRoom.length} ready to route`].filter(Boolean).join(', ')}.</span><button type="button" className="text-button" onClick={showUnrouted}>Show them</button></>}</div>}
 {routes.map(({r,rs,team,issue})=><button key={r.number} className={"route-card compact-route"+(r.number===active?.number?' selected':'')} aria-current={r.number===active?.number?'true':undefined} onClick={()=>changeRoute(r.number)}>
  <span className="compact-line"><strong>{r.label}</strong>{r.locked&&<Lock aria-label="Locked" size={12}/>}<span>{rs.roadError?'—':duration(rs.total)}</span></span>
  <span className="compact-meta">{r.kind!=='normal'?sentence(r.kind)+' · ':mixed?(r.short?'Short · ':'Standard · '):''}{team?.name||'No team yet'} · {plural(rs.places,'stop','stops')}</span>
  {issue&&<span className="compact-alert"><AlertTriangle size={12}/>{issue}</span>}
 </button>)}
</section>
 <section className="panel planner-detail">{active&&st&&c?<><div className="panel-head"><div><h2 className="route-heading">{!bigger?<><span className="wide-route-name">{active.label}</span>{switcher}</>:active.label}{st.places>0&&!st.roadError&&<span className="total-time">{mixed&&active.kind==='normal'?(active.short?'Short · ':'Standard · '):''}{duration(st.total)} total</span>}</h2>
  {st.places>0&&!st.roadError&&<p>{Math.round(st.driving)} min driving · {+st.parking.toFixed(2)} min parking{st.waiting>0&&` · ${Math.ceil(st.waiting)} min waiting`}{st.betweenDoors>0&&` · ${st.betweenDoors} min between doors`} · {Math.round(st.work)} min at doors · <span style={{whiteSpace:'nowrap'}}>Est. return {clock(st.finish)}</span></p>}
 </div><div className="button-row">
  {bigger?<button className="btn primary return-planner" ref={doneButton} onClick={()=>expand(false)}>Done</button>:<>{active.kind==='normal'&&(active.short?plannedShorts>1:st.places>1)&&<Button disabled={busy||active.locked||!!st.roadError} onClick={()=>setModal('length')}>{active.short?'Combine routes…':'Split route…'}</Button>}{st.places>1&&<Button disabled={active.locked||!!st.roadError} onClick={optimize}><ArrowDownUp size={15}/>Optimize stop order</Button>}<Button onClick={()=>run([active.number],(d,reason)=>{const r=d.routes.find(r=>r.number===active.number)!;audit(d,r.label,'locked',r.locked,!r.locked,reason);r.locked=!r.locked})}>{active.locked?<Unlock size={15}/>:<Lock size={15}/>}{active.locked?'Unlock':'Lock'}</Button>{!active.ids.length&&<Button onClick={()=>run([active.number],(d,reason)=>{audit(d,active.label,'route deleted',active.label,null,reason);d.routes=d.routes.filter(r=>r.number!==active.number)})}><Trash2 size={15}/>Delete</Button>}</>}</div></div>
 {c.errors.length>0&&<ul className="route-checks" aria-label={`${active.label}: what blocks printing`}>{c.errors.map(e=><li key={e}><AlertTriangle size={15} aria-hidden="true"/><span>{e}</span>{fix(e,c.repairs.get(e))}</li>)}</ul>}{c.warnings.length>0&&<details className="route-notes"><summary>{plural(c.warnings.length,'note')} to read</summary><ul>{c.warnings.map(w=><li key={w}>{w}</li>)}</ul></details>}
 {/* S01 C7: the route's own controls come before the map, so they're found without scrolling. */}<div className="route-team"><label>Team <select id="route-team" value={active.team} onChange={e=>{const id=e.target.value;run([active.number],(d,reason)=>{assignTeam(d,d.routes.find(r=>r.number===active.number)!,id,reason)})}}><option value="">No team yet</option>{s.teams.map(t=>{const other=s.routes.filter(r=>r.team===t.id&&r.number!==active.number);
 const next=t.id===active.team?undefined:nextTrip(s,active,t.id);
 const start=Math.max(next??0,mins(active.start||s.settings.start));
 const late=t.backBy&&start+st.total>mins(t.backBy);return <option key={t.id} value={t.id}>{t.name}{t.lead?` · ${t.lead}`:''}{t.spanish?' · ES':''}{t.backBy?` · back by ${clock(mins(t.backBy))}`:''}{other.length?` (also ${other.map(x=>x.label).join(', ')})`:''}{next!==undefined?' · start '+clock(start):''}{late?' (too late for this route)':''}</option>})}</select></label><label>Start <input type="time" value={active.start||s.settings.start} onChange={e=>{const v=e.target.value;run([active.number],(d,reason)=>{const r=d.routes.find(r=>r.number===active.number)!;audit(d,r.label,'start time',r.start||d.settings.start,v,reason);r.start=v===d.settings.start?undefined:v})}}/></label></div>
 <div className="route-split">
 <MapView key={active.number} s={s} selected={active.number} onStop={focusStop} locate={located?.route===active.number?located:undefined} expanded={bigger} toggleExpand={()=>expand(v=>!v)} large/>
 {/* S01 C8: what reorder, pin and move do, at the controls. */}
 <div className="stop-list" key={`stops-${active.number}`}>
 {facts&&st.places>0&&<details className="route-load"><summary>{plural(st.places,'stop','stops')} · {plural(st.stops.length,'family','families')}</summary>
 <div>{plural(st.kids,'child','children')}{!st.roadError&&' · '+st.miles.toFixed(1)+' mi'}</div>
 {facts.spanish>0&&<div>{plural(facts.spanish,'Spanish-speaking family','Spanish-speaking families')}</div>}
 {facts.rudolph>0&&<div>{plural(facts.rudolph,'Rudolph Route family','Rudolph Route families')}</div>}
 </details>}{st.stops.map(({f,eta,stopLabel},i)=>{const pinned=active.pinned.includes(f.id);return <div className={"stop"+(selectedId===f.id?' selected':'')} id={`stop-${f.id}`} key={f.id}><button className="stop-index" aria-label={"Locate stop "+stopLabel} onClick={()=>focusStop(f.id)}>{stopLabel}</button><button className="stop-family" aria-pressed={selectedId===f.id} onClick={()=>focusStop(f.id)}><strong>{f.name}{pinned&&<span className="pinned-tag">Pinned</span>}</strong><small title={address(f)}>{f.street}{f.unit&&' · '+f.unit}{f.access&&` · ${f.access}`}</small></button><span className="stop-time">{Number.isFinite(eta)?clock(eta):'—'}</span><span className="stop-tools"><button className="text-button viewfamily" onClick={()=>ctx.openFamily(f)}>View family</button><button className="icon-btn" aria-label={`Move ${f.name} earlier`} disabled={active.locked||i===0} onClick={()=>run([active.number],(d,reason)=>shiftStop(d,f.id,-1,reason))}><ArrowUp size={14}/></button><button className="icon-btn" aria-label={`Move ${f.name} later`} disabled={active.locked||i===st.stops.length-1} onClick={()=>run([active.number],(d,reason)=>shiftStop(d,f.id,1,reason))}><ArrowDown size={14}/></button><button className={`icon-btn${pinned?' pinned':''}`} aria-pressed={pinned} aria-label={pinned?`Unpin ${f.name}`:`Pin ${f.name} to this route`} title={pinned?'Pinned: stays on this route when you re-plan. Click to unpin.':'Pin: keep on this route when you re-plan'} onClick={()=>update(d=>{const r=d.routes.find(r=>r.number===active.number)!;r.pinned=pinned?r.pinned.filter(x=>x!==f.id):[...r.pinned,f.id];audit(d,f.id,'pinned',pinned,!pinned,'')})}><Pin size={14}/></button></span><label className="move-stop">Move to<select aria-label={`Move ${f.name} to route`} value={active.number} onChange={e=>{const to=Number(e.target.value);run([active.number,to],(d,reason)=>to?moveGroup(d,f.id,to,reason):removeStop(d,f.id,reason))}}>{s.routes.map(r=><option value={r.number} key={r.number}>{r.label}</option>)}{(!routeReady(f)||!addressReady(f)||outOfArea(f,s.settings))&&<option value={0}>Remove from route</option>}</select></label></div>})}{!active.ids.length&&<p className="panel-padding">No stops yet. Add families from the list of home deliveries without a route.</p>}</div></div></>:<MapView s={s} large/>}</section></div>
 {/* Families waiting on an address are the coverage note's job (Confirm addresses); this table holds only the ones you can add by hand. */}{addable.length>0&&<section className="panel scenario-panel" id="unrouted-panel"><div className="panel-head"><div><h2>{plural(addable.length,'home delivery','home deliveries')} without a route</h2></div></div><div className="table-wrap" tabIndex={0} aria-label="Home deliveries without a route"><table><thead><tr><th>Entry</th><th>Family</th><th>Address</th><th>State</th><th>Add to route</th></tr></thead><tbody>{addable.slice(0,200).map(f=>{const missing=addressProblems(f);return <tr key={f.id}><td className="muted">#{f.id}</td><td><strong>{f.name}</strong></td><td>{address(f)}{missing.length>0&&<small className="confirm-first">Missing: {missing.join(', ')}</small>}</td><td>{u.notReady.includes(f)?<Badge tone="amber">Not ready</Badge>:u.leftOff.includes(f)?<Badge>Left off routes</Badge>:outOfArea(f,s.settings)?<Badge tone="amber">Out of area</Badge>:addressReady(f)?<Badge tone="green">Ready</Badge>:<Badge tone="amber">{geoLabel(f)}</Badge>}</td><td>{/* Left off routes in Address review (Hope, Dec 3): the way back in, since Confirm address would land on a list it isn't on. */}{/* Dec 14: not ready in Airtable is fixed there, so there's nothing to add here; the reason says what's open. */}{u.notReady.includes(f)?<small>{notReadyReason(f)}. Fix it in Airtable, then import again.</small>:u.leftOff.includes(f)?<button type="button" className="text-button" onClick={()=>{update(d=>{const x=d.families.find(y=>y.id===f.id)!;audit(d,x.id,'flags',x.flags.join(', '),x.flags.filter(g=>g!=='leave_off_routes').join(', '),'put back in Address review');x.flags=x.flags.filter(g=>g!=='leave_off_routes')});ctx.openReview('addresses',f.id)}}>Put back in Address review</button>:!addressReady(f)&&!outOfArea(f,s.settings)?<button type="button" className="text-button confirm-first" onClick={()=>ctx.openReview('addresses',f.id)}>Confirm address</button>:<select aria-label={`Add ${f.name} to a route`} value="" onChange={e=>{const to=Number(e.target.value);run([to],(d,reason)=>{const r=d.routes.find(x=>x.number===to)!;if(outOfArea(f,d.settings)&&r.kind==='normal')throw Error('Out-of-area families go only on special routes. Mark them “include anyway” in Address review first.');moveGroup(d,f.id,to,reason)})}}><option value="">Choose…</option>{s.routes.filter(r=>!r.locked).map(r=><option key={r.number} value={r.number}>{r.label}</option>)}</select>}</td></tr>})}</tbody></table></div></section>}
 {modal==='length'&&active&&<RouteLengthSheet ctx={ctx} route={active} close={()=>setModal('')}/>}
 {modal==='special'&&<Modal title="New special route" onClose={()=>setModal('')}><p>Use a special route for a site or an out-of-area run that stays together when you re-plan.</p><Field label="Route name"><input placeholder="Marengo Apts" value={name} onChange={e=>setName(e.target.value)}/></Field><div className="form-footer"><Button primary disabled={!name.trim()} onClick={()=>{run([],(d,reason)=>{const n=nextRouteNumber(new Set(d.routes.map(r=>r.number)));d.routes.push({number:n,label:name.trim(),ids:[],locked:false,team:'',kind:'special',pinned:[]});d.routes.sort((a,b)=>a.number-b.number);audit(d,name.trim(),'special route created',null,`Route ${n}`,reason);ctx.selectRoute(n)});setModal('')}}>Create route</Button></div></Modal>}
 </>}
export function Teams({ctx}:{ctx:Ctx}){const {s,update,withReason,setError,setToast}=ctx;const early=s.teams.some(t=>t.backBy&&mins(t.backBy)!==mins(s.settings.end)-15);const [team,setTeam]=useState<Team|null>(null);const [missing,setMissing]=useState<{file:string;teams:Team[]}|null>(null);const input=React.useRef<HTMLInputElement>(null);async function importTeams(file?:File){if(!file)return;try{const rows=await readTable(file);const sheet=teamRows(rows);const left=sheet.length?teamsNotIn(s,sheet):[];if(left.length)setMissing({file:file.name,teams:left});update(d=>{let n=0;for(const row of sheet){const existing=d.teams.find(t=>t.name.toLowerCase()===row.name.toLowerCase());const t:Team={id:existing?.id||uid(),...row,backBy:row.backBy??existing?.backBy??''};if(existing)Object.assign(existing,t);else d.teams.push(t);n++;}audit(d,'Teams','imported',null,`${n} teams from ${file.name}`,'');setToast(`${n} teams imported.`)})}catch(e){setError(errText(e))}finally{if(input.current)input.current.value=''}}
 return <><PageActions><input ref={input} type="file" accept=".csv,.xlsx" hidden onChange={e=>importTeams(e.target.files?.[0])}/><Button onClick={()=>input.current?.click()} title="Columns: Team, Lead, Phone, Spanish, Back by (optional), Notes"><Upload size={15}/>Import teams (.csv)</Button><Button primary onClick={()=>setTeam({id:uid(),name:`Team ${s.teams.length+1}`,lead:'',phone:'',spanish:false,notes:'',backBy:''})}><Plus size={16}/>Add team</Button></PageActions><section className="panel">{s.teams.length?<div className="table-wrap team-table-wrap" tabIndex={0} aria-label="Santa teams"><table className="team-table"><thead><tr><th>Team</th><th>Lead</th><th>Phone</th><th>Spanish speaker</th>{early&&<th>Back by</th>}<th>Route</th><th aria-label="Actions"></th></tr></thead><tbody>{s.teams.map(t=>{const routes=s.routes.filter(r=>r.team===t.id);return <tr key={t.id}><td><strong>{t.name}</strong>{t.notes&&<small>{t.notes}</small>}</td><td>{t.lead||<span className="muted">No lead</span>}</td><td>{t.phone?<a href={`tel:${t.phone}`}>{t.phone}</a>:<span className="muted">—</span>}</td><td>{t.spanish?'Yes':'No'}</td>{early&&<td>{/* Only a team that must be back earlier than everyone else shows a time (UI review); the column shows only when one does. */}{t.backBy&&mins(t.backBy)!==mins(s.settings.end)-15?clock(mins(t.backBy)):''}</td>}<td>{routes.length?routes.map(r=>r.label+(r.short?' · Short':'')).join(', '):<span className="muted">Unassigned</span>}</td><td><button className="icon-btn" aria-label={`Edit ${t.name}`} title="Edit or remove" onClick={()=>setTeam(structuredClone(t))}><MoreHorizontal size={18}/></button></td></tr>})}</tbody></table></div>:<Empty title="Meet your Santa teams" detail="You can plan routes before adding teams. Add each team’s lead and phone when you’re ready to assign routes."/>}</section>
 {missing&&<Modal title="Remove teams that aren’t in this sheet?" onClose={()=>setMissing(null)}><p>{plural(missing.teams.length,'team isn’t','teams aren’t')} in {missing.file}: {missing.teams.slice(0,12).map(t=>t.name).join(', ')}{missing.teams.length>12?`, and ${missing.teams.length-12} more`:''}. Removing them takes them off their routes, and the next plan gives those routes a team from the sheet.</p><div className="button-row"><Button onClick={()=>setMissing(null)}>Keep them</Button><Button danger onClick={()=>{const m=missing;setMissing(null);const ids=new Set(m.teams.map(t=>t.id));withReason(reason=>update(d=>{removeTeams(d,[...ids],reason);setToast(`${plural(ids.size,'team')} removed.`)}),needsReason(s,s.routes.filter(r=>ids.has(r.team)).map(r=>r.number)))}}>Remove {plural(missing.teams.length,'team')}</Button></div></Modal>}
 {team&&<Modal title="Santa team" onClose={()=>setTeam(null)}><form onSubmit={e=>{e.preventDefault();const t=team;setTeam(null);withReason(reason=>update(d=>{const old=d.teams.find(x=>x.id===t.id);if(old)d.teams[d.teams.indexOf(old)]=t;else d.teams.push(t);audit(d,t.name,old?'team edited':'team added',old?`${old.lead} ${old.phone}`:null,`${t.lead} ${t.phone}`,reason)}),needsReason(s,s.routes.filter(r=>r.team===team.id).map(r=>r.number)))}}>{([['name','Team name',true],['lead','Team lead',false],['phone','Lead phone',false]] as const).map(([key,label,req])=><Field key={key} label={label}><input required={req} value={team[key]} onChange={e=>setTeam({...team,[key]:e.target.value})}/></Field>)}<Field label="Notes"><textarea rows={2} value={team.notes} onChange={e=>setTeam({...team,notes:e.target.value})}/></Field><label className="checkbox"><input type="checkbox" checked={team.spanish} onChange={e=>setTeam({...team,spanish:e.target.checked})}/>Spanish-speaking team member</label><Field label="Must be back by (only if earlier than everyone)"><input type="time" value={team.backBy} onChange={e=>setTeam({...team,backBy:e.target.value})}/></Field><p className="small-note">A route that gets back later than this shows a blocking check when this team is on it.</p><div className="form-footer">{s.teams.some(t=>t.id===team.id)&&<Button quietDanger onClick={()=>{const t=team;setTeam(null);withReason(reason=>update(d=>{d.teams=d.teams.filter(x=>x.id!==t.id);d.routes.forEach(r=>{if(r.team===t.id)r.team=''});audit(d,t.name,'team removed',t.name,null,reason)}),needsReason(s,s.routes.filter(r=>r.team===t.id).map(r=>r.number)))}}><Trash2 size={15}/>Remove team</Button>}<Button primary>Save team</Button></div></form></Modal>}</>}
