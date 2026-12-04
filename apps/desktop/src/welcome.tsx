import React,{useState,useRef,useEffect} from 'react';
import {Plus,FolderOpen,BookOpen,X,Upload,ArrowRight,Clock} from 'lucide-react';
import {Button,BrandMark} from './ui';
import {type Recent,STEP_GUIDE,fileName,folderOf} from './onboarding';
import {plural} from './model';

// The welcome window (ONBOARDING-AND-ENVIRONMENTS-PLAN.md §4): what Xcode and Obsidian show when nothing is open. Left,
// the app and its three actions; right, the seasons opened on this computer. The window itself shrinks to fit (main.rs
// window_mode), and comes back whenever the season is locked or closed.
export function Welcome({version,recents,onNew,onOpen,onOpenRecent,onForget,onGuide,desktop}:{
  version:string;recents:Recent[];onNew:()=>void;onOpen:()=>void;onOpenRecent:(r:Recent)=>void;onForget:(r:Recent)=>void;onGuide:()=>void;desktop:boolean;
}){
  return <section className="welcome" aria-labelledby="page-title">
    <div className="welcome-main">
      <span className="welcome-icon"><BrandMark size={88}/></span>
      <h1 id="page-title" tabIndex={-1}>Operation Santa</h1>
      <p className="welcome-version">{version?`Version ${version}`:'Pasadena Jaycees'}</p>
      <div className="welcome-actions">
        <button type="button" className="welcome-action" onClick={onNew}><Plus size={18}/><span><strong>New season…</strong><small>Start this year’s encrypted season file</small></span></button>
        <button type="button" className="welcome-action" onClick={onOpen}><FolderOpen size={18}/><span><strong>Open season…</strong><small>Pick a season file on this computer</small></span></button>
        <button type="button" className="welcome-action" onClick={onGuide}><BookOpen size={18}/><span><strong>Open the guide</strong><small>Step-by-step help for every role</small></span></button>
      </div>
      {!desktop&&<p className="welcome-note">This browser preview uses fictional families only. Real seasons open in the desktop app.</p>}
    </div>
    <div className="welcome-recents">
      <h2>Recent seasons</h2>
      {recents.length?<ul>{recents.map(r=><li key={r.path}>
        <button type="button" className="recent" onClick={()=>onOpenRecent(r)} title={r.path}>
          <Clock size={16}/><span><strong>{fileName(r.path).replace(/\.opsanta$/i,'')}</strong><small>{folderOf(r.path)}</small></span>
        </button>
        <button type="button" className="icon-btn recent-forget" aria-label={`Remove ${fileName(r.path)} from recent seasons`} onClick={()=>onForget(r)}><X size={14}/></button>
      </li>)}</ul>:<p className="welcome-empty">Seasons you open on this computer show up here.</p>}
    </div>
  </section>;
}

// "How the four steps work": once on a first visit to Step 1, and again from Help ▸ How the Four Steps Work. It floats in
// the bottom right like a popover (S01 recording: built into the page, it didn't read as something to put away).
export function FourSteps({onDone}:{onDone:()=>void}){
  const done=useRef<HTMLButtonElement>(null);useEffect(()=>{done.current?.focus()},[]);
  return <section className="four-steps" role="dialog" aria-modal="false" aria-labelledby="four-steps-title" onKeyDown={e=>{if(e.key==='Escape')onDone()}}>
    <div className="four-steps-head"><h2 id="four-steps-title">How the four steps work</h2></div>
    <ol>{STEP_GUIDE.map((s,i)=><li key={s.label}><span className="step-number">{i+1}</span><span><strong>{s.label}</strong><small>{s.line}</small></span></li>)}</ol>
    <div className="four-steps-foot"><small>The bar at the top shows what’s left in each step. Find this again under Help.</small><button ref={done} type="button" className="btn" onClick={onDone}>Got it</button></div>
  </section>;
}

// Step 1 before anything is imported: one obvious action. Drop the Airtable export here or choose it.
// S01 A3: the participant needed help finding the right Airtable view and the Download CSV menu. The view is a season setting.
export function ImportStart({onChoose,onFile,disabled,view}:{onChoose:()=>void;onFile:(f:File)=>void;disabled:boolean;view:string}){
  const [over,setOver]=useState(false);
  const drop=(e:React.DragEvent)=>{e.preventDefault();setOver(false);const f=e.dataTransfer.files?.[0];if(f&&!disabled)onFile(f);};
  return <section className={`import-start${over?' over':''}`} onDragOver={e=>{e.preventDefault();if(!disabled)setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={drop} aria-labelledby="import-start-title">
    <Upload size={32}/>
    <h2 id="import-start-title">Bring in this year’s sign-ups</h2>
    <ol className="import-how">
      <li>In Airtable, open the <strong>Letters</strong> table and switch to the <strong>{view||'view that shows every field'}</strong> view. Other views hide fields the app reads.</li>
      <li>Click the view’s name (or its ⋯ menu) and choose <strong>Download CSV</strong>.</li>
      <li>Drop the file here, or choose it. Import it soon: its links to children’s drawings stop working after a few hours.</li>
    </ol>
    <Button primary disabled={disabled} onClick={onChoose}><Upload size={16}/>Choose the Airtable export…</Button>
    <small>CSV or Excel. Importing the same export again updates families instead of adding them twice.</small>
  </section>;
}

// The next step can't start until an earlier one has something in it.
export function StepFirst({title,detail,action,onAction}:{title:string;detail:string;action:string;onAction:()=>void}){
  return <section className="step-first"><div><h2>{title}</h2><p>{detail}</p></div><Button primary onClick={onAction}>{action}<ArrowRight size={16}/></Button></section>;
}

// S01 B9: the participant looked for a "done" state for step 1 and found none. This says what can be planned now and what
// still needs a person before every home delivery can be routed.
// S01 recording (Dec 3): "Review 240 families" was unclear and was the wrong main action. Going on to Routes is the main
// action once anything can be planned; the check is secondary and named for its first job, with a count and its unit.
export function importJob({addresses,dupGroups,outOfArea}:{addresses:number;dupGroups:number;outOfArea:number}){
  const parts=[addresses&&plural(addresses,'address','addresses'),dupGroups&&plural(dupGroups,'possible duplicate'),outOfArea&&`${plural(outOfArea,'family','families')} out of area`].filter((x):x is string=>!!x);
  const button=addresses?`Confirm ${plural(addresses,'address','addresses')}`:dupGroups?`Check ${plural(dupGroups,'possible duplicate')}`:outOfArea?`Check ${plural(outOfArea,'out-of-area family','out-of-area families')}`:'';
  return {left:parts.length>1?`Still to check: ${parts.join(', ')}.`:'',button};
}
export function ImportStatus({work,homes,ready,planned=false,onRoutes,onReview}:{work:{addresses:number;dupGroups:number;outOfArea:number};homes:number;ready:number;planned?:boolean;onRoutes:()=>void;onReview:()=>void}){
  const job=importJob(work);
  if(!homes&&!job.button)return null;
  // Before any route is planned, Go to Routes leads (Hope). After, what's left on Import blocks those families, so the check leads.
  const routesFirst=!job.button||(ready>0&&!planned);
  return <div className={`import-status${job.button?'':' done'}`} role="status">
    {job.button?<span>{ready} of {homes} home deliveries are on the map.{ready>0&&!planned?' You can plan routes now.':''} {job.left}</span>
      :<span><strong>Step 1 is done.</strong> Every home delivery is on the map.</span>}
    <span className="button-row">{job.button&&<Button primary={!routesFirst} onClick={onReview}>{job.button}</Button>}<Button primary={routesFirst} onClick={onRoutes}>Go to Routes<ArrowRight size={16}/></Button></span>
  </div>;
}
