import {StreetLayer} from './StreetLayer';
import {RouteDrawing} from './RouteDrawing';
import {stopMarkers} from './map-markers';
import {roadLine} from './model';
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X,TreePine,Eye,EyeOff,Plus,Minus,Maximize2,Minimize,RotateCcw} from 'lucide-react';
import {type Season,type Family,routeColor,routeStats,family as famOf,building} from './model';
import {assetUrl} from './native';
import {activateTab,dialogTabStop} from './a11y';
const useMapLayout=typeof window==='undefined'?useEffect:useLayoutEffect;
export type Ctx={s:Season;update:(fn:(d:Season)=>void)=>void;withReason:(action:(reason:string)=>void|Promise<void>,required:boolean)=>void;setError:(e:string)=>void;setToast:(t:string)=>void;busy:boolean;setBusy:(b:boolean)=>void;openFamily:(f:Family)=>void;navigate:(p:string)=>void;saved:boolean;backup:()=>Promise<void>;selectedRoute?:number;selectRoute:(n?:number)=>void;setLeaveGuard:(fn:(()=>boolean)|null)=>void;
 // Opens Import ▸ Address review on one tab, with one family selected (S01 B1, C10: links that land on the item itself).
 openReview:(tab:'addresses'|'duplicates'|'area'|'flags',id?:string)=>void};
// The Operation Santa mark (brand system: assets/Logos/opsanta-mark.svg), inline so it needs no file or network.
export function BrandMark({size=40}:{size?:number}){return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" style={{fill:'var(--tk-dlite-semantic-color-action-primary)'}}/><path d="M15 49c7-1 7-11 14-12s9-6 11-10" style={{fill:'none',stroke:'var(--tk-dlite-semantic-color-surface-sunken)'}} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="0.01 6.4"/><circle cx="15" cy="49" r="4" style={{fill:'var(--tk-dlite-semantic-color-surface-sunken)'}}/><path d="M45 7l4.4 10.6L60 22l-10.6 4.4L45 37l-4.4-10.6L30 22l10.6-4.4z" style={{fill:'var(--tk-dlite-semantic-color-brand)'}}/></svg>}
export function BrandLockup({onClick}:{onClick?:()=>void}){
 const brand=<><BrandMark/><span><strong>Operation Santa</strong><small>Pasadena Jaycees</small></span></>;
 return onClick?<button className="brand-lockup" aria-label="Operation Santa overview" onClick={onClick}>{brand}</button>:<div className="brand-lockup">{brand}</div>;
}
export const errText=(e:unknown)=>String(e instanceof Error?e.message:e);
export function Badge({children,tone=''}:{children:React.ReactNode;tone?:string}){return <span className={`badge ${tone}`}>{children}</span>}
// danger: can't be undone, or throws work away. quietDanger: the same, beside another action that is the usual one.
export function Button({children,onClick,primary=false,danger=false,quietDanger=false,disabled=false,title,busy}:{children:React.ReactNode;onClick?:()=>void;primary?:boolean;danger?:boolean;quietDanger?:boolean;disabled?:boolean;title?:string;busy?:boolean}){return <button type={onClick?'button':'submit'} title={title} disabled={disabled} aria-busy={busy||undefined} className={primary?'btn primary':danger?'btn danger':quietDanger?'btn danger-quiet':'btn'} onClick={onClick}>{children}</button>}
export function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
// S01 A1: a masked passphrase with no way to check it made people unsure what they had typed, and it can't be recovered.
export function PassphraseField({label,value,onChange,autoComplete='current-password',autoFocus=false,invalid=false}:{label:string;value:string;onChange:(v:string)=>void;autoComplete?:string;autoFocus?:boolean;invalid?:boolean}){const [shown,setShown]=useState(false);return <Field label={label}><span className="passphrase-input"><input autoFocus={autoFocus} autoComplete={autoComplete} type={shown?'text':'password'} spellCheck={false} autoCapitalize="off" minLength={10} required value={value} onChange={e=>onChange(e.target.value)} aria-invalid={invalid||undefined}/><button type="button" className="icon-btn" aria-label={shown?'Hide passphrase':'Show passphrase'} aria-pressed={shown} title={shown?'Hide passphrase':'Show passphrase'} onClick={()=>setShown(!shown)}>{shown?<EyeOff size={16}/>:<Eye size={16}/>}</button></span></Field>}
export function Empty({title,detail}:{title:string;detail:string}){return <div className="empty"><TreePine size={32}/><h3>{title}</h3><p>{detail}</p></div>}
export function onTabListKey(e:React.KeyboardEvent<HTMLElement>){const target=e.target as HTMLElement|null;activateTab({key:e.key,preventDefault:()=>e.preventDefault(),tabs:[...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])')],hit:target?.closest?.('[role="tab"]') as HTMLButtonElement|null});}
function dialogStops(node:HTMLElement){return [...node.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],summary,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.hasAttribute('disabled')&&x.getAttribute('aria-disabled')!=='true'&&x.tabIndex>=0&&x.getAttribute('aria-hidden')!=='true'&&!x.closest('[hidden]')&&!(x instanceof HTMLInputElement&&x.type==='hidden'));}
// Sheets stack (a "Discard changes?" over the family sheet). Only the top one answers Esc and Tab, so one Esc closes one sheet.
export function modalLayers(){const stack:number[]=[];let next=0;return {open:()=>{const id=++next;stack.push(id);return id},close:(id:number)=>{const i=stack.indexOf(id);if(i>=0)stack.splice(i,1)},isTop:(id:number)=>stack[stack.length-1]===id};}
const layers=modalLayers();
export function Modal({title,onClose,children,wide=false}:{title:string;onClose:()=>void;children:React.ReactNode;wide?:boolean}){const ref=useRef<HTMLDivElement>(null);const titleId=useId();const close=useRef(onClose);close.current=onClose;useEffect(()=>{const layer=layers.open();const previous=document.activeElement as HTMLElement|null;const node=ref.current;node?.focus();function keys(e:KeyboardEvent){if(!layers.isTop(layer))return;if(e.key==='Escape'){e.preventDefault();close.current();return;}if(e.key!=='Tab'||!node)return;const els=dialogStops(node);const active=document.activeElement as HTMLElement|null;const onDialog=active===node;const inside=!!active&&node.contains(active)&&!onDialog;const next=dialogTabStop(e.shiftKey,onDialog,inside,active?els.indexOf(active):-1,els.length);if(next===null)return;e.preventDefault();if(next>=0)els[next]?.focus();}document.addEventListener('keydown',keys);return()=>{layers.close(layer);document.removeEventListener('keydown',keys);if(previous?.isConnected)previous.focus();}},[]);/* No click-outside close: a stray click lost a sheet's edits, and macOS sheets close only from their buttons and Esc. */return <div className="overlay"><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`modal ${wide?'wide':''}`}><div className="modal-head"><h2 id={titleId}>{title}</h2><button type="button" aria-label="Close dialog" className="icon-btn" onClick={onClose}><X size={20}/></button></div>{children}</div></div>}
export function AssetImage({hash,alt}:{hash:string;alt:string}){const [src,setSrc]=useState('');const [err,setErr]=useState('');useEffect(()=>{let live=true;assetUrl(hash).then(u=>{if(live)setSrc(u)}).catch(e=>{if(live)setErr(errText(e))});return()=>{live=false}},[hash]);return err?<div className="inline-warning">{err}</div>:src?<img className="letter-image" src={src} alt={alt}/>:<div className="muted">Loading image…</div>}
// Street tiles sit under the local route geometry. Address review accepts a pin click.
// Keyboard users drop a pin with the latitude and longitude fields, and pick a route from the route list. Stroke widths and font sizes below are viewBox units on the 800×500 plot, not CSS lengths.
// SVG text scales with the drawing (800 units wide), so a size in units shrank to 6px on a narrow map. This is the size in
// units that reads 13px (the brand's minimum) at the width the map has on screen; 0 is before the first measurement.
export const mapText=(width:number)=>width>0?13*800/width:13;
// Where the North Pole's name goes: right of its marker, or the first side with no numbered stop under it (the fewest, when
// every side has one) that stays inside the drawing. The name hid stops next to the North Pole.
export function poleLabel([x,y]:number[],stops:number[][],k:number,bounds:Box=FULL,line:number[][]=[]):[number,number]{
 const w=88*k,h=28*k,r=12*k;
 const spots:[number,number][]=[[x+18*k,y-h/2],[x-18*k-w,y-h/2],[x-w/2,y+18*k],[x-w/2,y-18*k-h]];
 const hits=([a,b]:[number,number])=>{
   const pins=stops.filter(([p,q])=>p>a-r&&p<a+w+r&&q>b-r&&q<b+h+r).length;
   // Among equally clear sides, prefer a label off the road line.
   const crosses=line.some(([p,q],i)=>{
     if(!i)return false;
     const [u,v]=line[i-1];
     return Math.max(p,u)>a&&Math.min(p,u)<a+w&&Math.max(q,v)>b&&Math.min(q,v)<b+h;
   });
   return pins*2+Number(crosses);
 };
 const inside=spots.filter(([a,b])=>a>=bounds.x&&a+w<=bounds.x+bounds.w&&b>=bounds.y&&b+h<=bounds.y+bounds.h);
 return (inside.length?inside:spots).reduce((best,s)=>hits(s)<hits(best)?s:best);
}
// A list beside its detail: how far down the page they start, so the detail can end at the bottom of the window (--pane-top).
export function usePaneTop(){const ref=useRef<HTMLDivElement>(null);useEffect(()=>{const measure=()=>{const el=ref.current;if(el)el.style.setProperty('--pane-top',`${el.getBoundingClientRect().top+window.scrollY}px`)};measure();window.addEventListener('resize',measure);const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);ro?.observe(document.body);return()=>{window.removeEventListener('resize',measure);ro?.disconnect()}});return ref}
// A step's actions sit at the far end of the title row, as in a Mac toolbar, instead of on a row of their own.
// Menu-bar commands a page carries out (Season ▸ Plan Routes). The menu queues the command and opens the page; the page runs it
// when it mounts, or at once if it's already open.
const queuedCommands=new Set<string>();
export function runCommand(id:string){queuedCommands.add(id);window.dispatchEvent(new CustomEvent('opsanta:command',{detail:id}));}
export function useCommand(id:string,fn:()=>void){const ref=useRef(fn);ref.current=fn;useEffect(()=>{const go=()=>{if(queuedCommands.delete(id))ref.current();};go();const on=(e:Event)=>{if((e as CustomEvent).detail===id)go();};window.addEventListener('opsanta:command',on);return ()=>window.removeEventListener('opsanta:command',on);},[id]);}
// Focus an element that the next render puts on screen (Edit ▸ Find Families… opens Families first).
export function focusSoon(selector:string,tries=20){const el=document.querySelector<HTMLElement>(selector);if(el){el.focus();if(el instanceof HTMLInputElement)el.select();}else if(tries>0)requestAnimationFrame(()=>focusSoon(selector,tries-1));}
export function PageActions({children,className=''}:{children:React.ReactNode;className?:string}){const [slot,setSlot]=useState<Element|null>(null);useEffect(()=>setSlot(document.getElementById('page-actions')),[]);return slot?createPortal(<div className={`button-row planner-actions ${className}`}>{children}</div>,slot):null;}
// S01 C6: the overview fitted every family, so one far-off point squeezed a route into a few pixels. The map now fits the
// selected route and can zoom and pan. Boxes are in the drawing's 800×500 units and keep its 8:5 shape.
export type Box={x:number;y:number;w:number;h:number};
const FULL:Box={x:0,y:0,w:800,h:500};const MIN_W=120;
function inside(b:Box):Box{if(b.w>=FULL.w)return {...FULL};return {...b,x:Math.min(Math.max(b.x,0),FULL.w-b.w),y:Math.min(Math.max(b.y,0),FULL.h-b.h)};}
// aspect: the pane's shape, so a wide, short pane is filled by the route instead of showing it small in the middle (Hope's Routes recording).
export function fitBox(points:number[][],pad=40,aspect=1.6,minWidth=MIN_W):Box{if(!points.length)return {...FULL};const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const py=pad*Math.min(1,1.6/aspect);const x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,y0=Math.min(...ys)-py,y1=Math.max(...ys)+py;const w=Math.max(minWidth,x1-x0,(y1-y0)*aspect);const h=w/aspect;return inside({x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w,h});}
// Pad in screen pixels. A fixed fraction of the *season* can dwarf a
// neighbourhood when a distant pin or special route expands the projection.
export function fitRoute(points:number[][],width:number,height:number,least:number){
  const aspect=width/height;
  const content=fitBox(points,0,aspect,least);
  const margin=Math.min(40,Math.min(width,height)/5);
  const scale=Math.min(width,height)/(Math.min(width,height)-2*margin);
  const w=content.w*scale,h=w/aspect;
  return inside({x:content.x+(content.w-w)/2,y:content.y+(content.h-h)/2,w,h});
}
// least: the narrowest view in drawing units. The map passes the width of CLOSEST_M on the ground.
export function zoomBox(b:Box,factor:number,at?:number[],least=MIN_W/2):Box{const [cx,cy]=at??[b.x+b.w/2,b.y+b.h/2];const w=b.w*factor;if(w>=FULL.w)return {...FULL};const nw=Math.max(least,w),f=nw/b.w;return inside({x:cx-(cx-b.x)*f,y:cy-(cy-b.y)*f,w:nw,h:nw*b.h/b.w});}
// Hope's Routes recording: the drawn grid "doesn't look like a real map". The drawing is Web Mercator now, so OpenStreetMap's tiles sit
// under the stops; the drawing still fits the stops (and the North Pole) to the same 800×500 box the pan and zoom work in.
// Hope (Dec 11): zoom must go "Google Maps level". The old floor was a fixed 60 units, about a kilometre across a city-wide
// season. Now the floor is a ground distance: about 80 m across, house level (OpenStreetMap's tiles stop at zoom 19 and
// are enlarged past it).
export const CLOSEST_M=80;
export const leastWidth=(p:Projection,lat:number)=>CLOSEST_M*p.scale/(40075016*Math.cos(lat*Math.PI/180));
// 0.4.6 UX review: zooming on the middle of a route's box could land on empty streets and lose the route. Zoom in now holds
// the route's stop nearest the middle still on screen, so it stays in view at every level.
export function zoomAnchor(view:Box,stops:number[][]):number[]{const c=[view.x+view.w/2,view.y+view.h/2];if(!stops.length)return c;let best=stops[0],d=Infinity;for(const p of stops){const e=(p[0]-c[0])**2+(p[1]-c[1])**2;if(e<d){d=e;best=p}}return best;}
export type Projection={xy:(lat:number,lon:number)=>[number,number];latLon:(x:number,y:number)=>{lat:number;lon:number};scale:number;mx0:number;my0:number;ox:number;oy:number};
const merc=(lat:number,lon:number)=>{const r=Math.max(-85,Math.min(85,lat))*Math.PI/180;return [(lon+180)/360,(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2];};
export function mapProjection(s:Season,pts:{lat:number;lon:number}[]):Projection{const all=[...pts,{lat:s.settings.lat,lon:s.settings.lon}].map(p=>merc(p.lat,p.lon));
 let mx0=Math.min(...all.map(p=>p[0])),mx1=Math.max(...all.map(p=>p[0])),my0=Math.min(...all.map(p=>p[1])),my1=Math.max(...all.map(p=>p[1]));
 // One stop alone (Address review's pin) still gets a neighbourhood around it, about 1.5 km.
 const least=1.5/40075;if(mx1-mx0<least){const c=(mx0+mx1)/2;mx0=c-least/2;mx1=c+least/2;}if(my1-my0<least/1.6){const c=(my0+my1)/2;my0=c-least/3.2;my1=c+least/3.2;}
 const scale=Math.min(700/(mx1-mx0),400/(my1-my0));const ox=50+(700-(mx1-mx0)*scale)/2,oy=50+(400-(my1-my0)*scale)/2;
 return {scale,mx0,my0,ox,oy,xy:(lat,lon)=>{const [x,y]=merc(lat,lon);return [ox+(x-mx0)*scale,oy+(y-my0)*scale];},latLon:(x,y)=>{const nx=mx0+(x-ox)/scale,ny=my0+(y-oy)/scale;return {lon:nx*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*ny)))*180/Math.PI};}};}
// The tiles that cover the view, at the zoom where one tile is closest to 256 screen pixels. width: the drawing's width on screen.
// What the pane really shows: the view box, widened or heightened to the pane's shape (the SVG centres it), so tiles reach every edge.
export function shownArea(v:Box,aspect:number):Box{const a=v.w/v.h;if(aspect>a){const w=v.h*aspect;return {x:v.x-(w-v.w)/2,y:v.y,w,h:v.h};}const h=v.w/aspect;return {x:v.x,y:v.y-(h-v.h)/2,w:v.w,h};}
export function mapTiles(p:Projection,view:Box,width:number){const px=(width||800)/view.w;const z=Math.max(0,Math.min(19,Math.round(Math.log2(p.scale*px/256))));const n=2**z,size=p.scale/n;
 const tx=(x:number)=>(p.mx0+(x-p.ox)/p.scale)*n,ty=(y:number)=>(p.my0+(y-p.oy)/p.scale)*n;const out:{z:number;x:number;y:number;size:number;left:number;top:number}[]=[];
 for(let i=Math.floor(tx(view.x));i<=Math.floor(tx(view.x+view.w));i++)for(let j=Math.max(0,Math.floor(ty(view.y)));j<=Math.min(n-1,Math.floor(ty(view.y+view.h)));j++)out.push({z,x:((i%n)+n)%n,y:j,size,left:p.ox+(i/n-p.mx0)*p.scale,top:p.oy+(j/n-p.my0)*p.scale});
 return out;}
// solo: Address review draws only the pin being checked and the North Pole, not every route (RELEASE-UX-PLAN item 6).
export function MapView({s,selected,large=false,focus,onPick,solo=false,onStop,locate,toggleExpand,expanded}:{s:Season;selected?:number;large?:boolean;focus?:Family|null;onPick?:(lat:number,lon:number)=>void;solo?:boolean;onStop?:(familyId:string)=>void;locate?:{id:string};toggleExpand?:()=>void;expanded?:boolean}){const all=solo?[]:s.families.filter(f=>f.lat!==null&&f.lon!==null&&f.status!=='cancelled');const extra=focus?.suggestion?[focus.suggestion]:[];const own=solo&&focus&&focus.lat!==null&&focus.lon!==null?[{lat:focus.lat,lon:focus.lon}]:[];const pts=[...all.map(f=>({lat:f.lat!,lon:f.lon!})),...extra,...own];const shownRoute=solo?undefined:s.routes.find(r=>r.number===selected);
 const road=shownRoute?roadLine(shownRoute,s):undefined;
 const proj=mapProjection(s,road?pts.concat(road):pts);const xy=proj.xy;const [dx,dy]=xy(s.settings.lat,s.settings.lon);const routed=new Set(s.routes.flatMap(r=>r.ids));const svg=useRef<SVGSVGElement>(null);const [paneW,setWidth]=useState(0);const [paneH,setHeight]=useState(0);
 const aspect=paneW&&paneH?paneW/paneH:1.6;
 // Use the real pane size on the first paint. A delayed observation could
 // otherwise change the fit just as the coordinator started to zoom.
 useMapLayout(()=>{
   const el=svg.current;if(!el)return;
   const measure=()=>{const b=el.getBoundingClientRect();setWidth(b.width);setHeight(b.height)};
   measure();
   if(typeof ResizeObserver==='undefined')return;
   const ro=new ResizeObserver(measure);ro.observe(el);
   return()=>ro.disconnect();
 },[]);
 const stats=shownRoute?routeStats(shownRoute,s):undefined;
 const shownStops=stats?.stops??[];
 const selectedStop=shownStops.find(stop=>stop.f.id===locate?.id);
 const numberedStops=shownStops.filter(({firstAtBuilding,f})=>firstAtBuilding&&f.lat!==null&&f.lon!==null);
 const routePts=numberedStops.map(({f})=>xy(f.lat!,f.lon!));
 const selectedLine=road?.map(p=>xy(p.lat,p.lon));
 const least=leastWidth(proj,s.settings.lat);
 // Fit the entire trip first. Fit stops isolates the delivery neighbourhood.
 const [roundTrip,setRoundTrip]=useState(true);
 const fitPoints=roundTrip||routePts.length===1?[...routePts,...(selectedLine??[]),[dx,dy]]:routePts;
 const auto=routePts.length?fitRoute(fitPoints,paneW||800,paneH||500,least):FULL;
 const [manual,setManual]=useState<Box|null>(null);const view=manual??auto;const viewRef=useRef(view);viewRef.current=view;
 // A new route or a new address to check starts fitted again.
 useEffect(()=>{setManual(null);setRoundTrip(true)},[selected,focus?.id]);
 // Repeated clicks re-centre the same family. Resizing or opening a sheet
 // keeps the existing camera, including a deliberate manual pan.
 useEffect(()=>{
   if(!selectedStop)return;
   const index=numberedStops.findIndex(v=>building(v.f)===building(selectedStop.f));
   if(index<0)return;
   const [x,y]=routePts[index],w=Math.max(least,Math.min(viewRef.current.w,auto.w/2.15,least*7));
   setManual(inside({x:x-w/2,y:y-w/aspect/2,w,h:w/aspect}));
 },[locate]);
 // The screen width the view box's width fills (the SVG fits the box inside the pane), so text and tiles keep their screen size.
 const width=paneW&&paneH?Math.min(paneW,paneH*view.w/view.h):0;const zoom=FULL.w/view.w;const fs=mapText(width)/zoom,k=fs/13;const u=k;
 const leastRef=useRef(least);leastRef.current=least;const zoomBy=(factor:number,at?:number[])=>setManual(zoomBox(viewRef.current,factor,at??[viewRef.current.x+viewRef.current.w/2,viewRef.current.y+viewRef.current.h/2],leastRef.current));
 const toDrawing=(clientX:number,clientY:number)=>{const el=svg.current;const ctm=el?.getScreenCTM();if(!ctm)return null;const p=new DOMPoint(clientX,clientY).matrixTransform(ctm.inverse());return [p.x,p.y];};
 // Pinch (a trackpad sends ctrl+wheel; Safari's engine sends gesture events) zooms where the fingers are. A plain scroll still scrolls the page.
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const at=toDrawing(e.clientX,e.clientY)??undefined;setManual(zoomBox(viewRef.current,Math.exp(e.deltaY*0.01),at,leastRef.current));};
   // WebKit reports cumulative scale. Take both the box and the anchor
   // from the start of the pinch so successive frames cannot drift.
   let base=viewRef.current,anchor:number[]|undefined;
   const gs=(e:Event)=>{
     e.preventDefault();
     base=viewRef.current;
     const {clientX,clientY}=e as MouseEvent;
     anchor=Number.isFinite(clientX)&&Number.isFinite(clientY)?toDrawing(clientX,clientY)??undefined:undefined;
   };
   const gc=(e:Event)=>{
     e.preventDefault();
     const {scale}=e as Event&{scale?:number};
     if(scale)setManual(zoomBox(base,1/scale,anchor,leastRef.current));
   };
   el.addEventListener('wheel',wheel,{passive:false});el.addEventListener('gesturestart',gs);el.addEventListener('gesturechange',gc);return()=>{el.removeEventListener('wheel',wheel);el.removeEventListener('gesturestart',gs);el.removeEventListener('gesturechange',gc);};},[]);
 // Drag to pan. A drag of more than a few pixels isn't a click, so it never drops a pin in Address review.
 const drag=useRef<{x:number;y:number;box:Box;moved:boolean}|null>(null);const dragged=useRef(false);
 // One numbered marker per building, as in the stop list and on the printed cover; one per family stacked them.
 const numbered=new Map(numberedStops.map(x=>[x.f.id,parseInt(x.stopLabel)]));
 // S01 H3: Rudolph Route families get a ring, so the volunteer lead can spot them on the selected route.
 const rudolphAt=new Set(shownStops.filter(x=>x.f.rudolph==='yes').map(x=>building(x.f)));const names=new Map<string,string[]>();for(const x of shownStops){const b=building(x.f);names.set(b,[...(names.get(b)??[]),x.f.name])}
 const area=shownArea(view,aspect);
 const [lx,ly]=poleLabel([dx,dy],routePts,k,area,selectedLine);
 const reserved=[
   {x:dx-17*k,y:dy-17*k,w:34*k,h:34*k},{x:lx,y:ly,w:88*k,h:28*k},
   {x:area.x,y:area.y,w:211*k,h:58*k},
   {x:area.x+area.w-58*k,y:area.y,w:58*k,h:58*k},
   {x:area.x+area.w-58*k,y:area.y+area.h-120*k,w:58*k,h:120*k},
   {x:area.x+area.w-275*k,y:area.y+area.h-24*k,w:275*k,h:24*k}
 ];
 const numberedView=!!manual&&view.w<auto.w*.75;
 const marks=stopMarkers(routePts,(numberedView||rudolphAt.size?15:10)*k,reserved,area);
 const feetPerPixel=k/proj.scale*40075016*Math.cos(s.settings.lat*Math.PI/180)/.3048;
 const scaleFeet=[10,20,50,100,200,500,1000,2000,5000,10000,20000,50000].filter(f=>f/feetPerPixel<84).at(-1);
 const hasRoad=!!selectedLine;
 const stopPositions=new Map(numberedStops.map(({f},i)=>[f.id,marks[i]]));
 const click=(e:React.MouseEvent<SVGSVGElement>)=>{if(dragged.current){dragged.current=false;return;}if(!onPick)return;const p=toDrawing(e.clientX,e.clientY);if(!p)return;const [x,y]=p;const at=proj.latLon(x,y);onPick(+at.lat.toFixed(6),+at.lon.toFixed(6));};
 const fitted=!manual;
 return <div className={`route-map ${large?'large':''}`}>{!solo&&<StreetLayer proj={proj} area={area}/>}<svg ref={svg} data-world={proj.scale} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={`Street map of ${shownRoute?.label??'routes'}. ${hasRoad?'Lines follow mapped roads in delivery order.':shownRoute?'Straight lines join stops in delivery order.':''}${onPick?" Place a pin with the latitude and longitude fields.":""}`} style={{cursor:onPick?'crosshair':zoom>1?'grab':undefined,touchAction:'none'}}
  onPointerDown={e=>{if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,box:viewRef.current,moved:false};dragged.current=false;}}
  onPointerMove={e=>{const d=drag.current;if(!d)return;const mx=e.clientX-d.x,my=e.clientY-d.y;if(!d.moved&&Math.hypot(mx,my)<5)return;if(!d.moved){d.moved=true;e.currentTarget.setPointerCapture?.(e.pointerId);}const rect=e.currentTarget.getBoundingClientRect();const per=d.box.w/Math.max(1,Math.min(rect.width,rect.height*d.box.w/d.box.h));setManual(inside({...d.box,x:d.box.x-mx*per,y:d.box.y-my*per}));}}
  onPointerUp={()=>{dragged.current=!!drag.current?.moved;drag.current=null;}} onPointerCancel={()=>{drag.current=null;dragged.current=true;}} onClick={click} onDoubleClick={e=>{if(onPick)return;const at=toDrawing(e.clientX,e.clientY);if(at)zoomBy(.5,at);}}><defs><filter id="map-dark" colorInterpolationFilters="sRGB"><feComponentTransfer><feFuncR type="table" tableValues="1 0"/><feFuncG type="table" tableValues="1 0"/><feFuncB type="table" tableValues="1 0"/></feComponentTransfer><feColorMatrix type="hueRotate" values="180"/><feComponentTransfer><feFuncR type="linear" slope="0.765" intercept="0.05"/><feFuncG type="linear" slope="0.765" intercept="0.05"/><feFuncB type="linear" slope="0.765" intercept="0.05"/></feComponentTransfer></filter></defs>{solo&&<><rect x="-800" y="-500" width="2400" height="1500" style={{fill:'var(--tk-dlite-semantic-color-map-ground)'}}/><g className="map-tiles">{mapTiles(proj,area,(width||800)*area.w/view.w).map(tile=><image key={`${tile.z}/${tile.x}/${tile.y}/${tile.left}`} href={`https://tile.openstreetmap.org/${tile.z}/${tile.x}/${tile.y}.png`} x={tile.left} y={tile.top} width={tile.size+view.w/(width||800)} height={tile.size+view.w/(width||800)} preserveAspectRatio="none"/>)}</g></>}{!shownRoute&&all.filter(f=>!routed.has(f.id)).map(f=>{const [x,y]=xy(f.lat!,f.lon!);return <circle key={f.id} cx={x} cy={y} r={3.5*u} style={{fill:'var(--tk-dlite-semantic-color-map-pin)'}} opacity={.8}/>})}{!solo&&(shownRoute?[shownRoute]:s.routes).map(r=>{
   const points=r.ids.map(id=>famOf(s,id)).filter((f):f is Family=>!!f&&f.lat!==null&&f.lon!==null);const color=routeColor(s.routes.indexOf(r));const on=r===shownRoute;
   const road=on?selectedLine:roadLine(r,s)?.map(p=>xy(p.lat,p.lon));
   const line=road??[[dx,dy],...(on?routePts:points.map(f=>xy(f.lat!,f.lon!))),[dx,dy]];
   return <g key={r.number}>
    {on?<RouteDrawing line={line} marks={marks} area={area} reserved={reserved} k={k}
       estimate={hasRoad&&stats&&!stats.roadError&&!manual?{minutes:Math.round(stats.driving),miles:stats.miles}:undefined}/>:
    <polyline points={line.map(p=>p.join(',')).join(' ')} stroke={color} strokeWidth={(on?3.5:2.3)*u} strokeLinejoin="round" strokeLinecap="round" fill="none" strokeDasharray={r.kind!=='normal'?`${6*u} ${4*u}`:undefined}/>}
    {on&&marks.map(({anchor,label},i)=>anchor!==label&&<g key={i} pointerEvents="none">
      <line x1={anchor[0]} y1={anchor[1]} x2={label[0]} y2={label[1]} stroke="currentColor" strokeWidth={1.5*k} strokeDasharray={`${3*k} ${3*k}`}/>
      <circle cx={anchor[0]} cy={anchor[1]} r={3.5*k} fill="var(--route-ink)" stroke="var(--tk-dlite-semantic-color-surface-base)" strokeWidth={k}/>
    </g>)}
    {points.filter(f=>!on||numbered.has(f.id)).map(f=>{const [x,y]=(on&&stopPositions.get(f.id)?.label)||xy(f.lat!,f.lon!);const n=numbered.get(f.id);const b=building(f);
      if(!on)return <circle key={f.id} cx={x} cy={y} r={5*u} strokeWidth={1.6*u} stroke="var(--street-road)" fill={color}/>;
      const chosen=selectedStop&&building(selectedStop.f)===b;
      const title=`Stop ${n} · ${(names.get(b)??[f.name]).join(', ')}${rudolphAt.has(b)?' · Rudolph Route':''}`;
      return <g key={f.id} className="route-marker" data-stop={n} transform={`translate(${x} ${y}) scale(${k})`}
        onClick={e=>{e.stopPropagation();if(!dragged.current&&e.detail<2)onStop?.(f.id)}}>
        <title>{title}</title>
        <circle r={14} fill="transparent"/>
        {rudolphAt.has(b)&&<circle r={14} fill="none" stroke="var(--tk-dlite-semantic-color-action-primary)" strokeWidth={2}/>}
        {chosen?<><path d="M0 0 C-3 -9 -14 -15 -14 -25 A14 14 0 1 1 14 -25 C14 -15 3 -9 0 0Z" fill="var(--tk-dlite-semantic-color-marker-selected)" stroke="var(--tk-dlite-semantic-color-marker-paper)" strokeWidth={1.6}/>
         <text y={-21} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--marker-paper)">{n}</text></>:
         <><circle r={numberedView?11:7} fill="var(--marker-paper)" stroke="var(--tk-dlite-semantic-color-marker-ink)" strokeWidth={2}/>
          {numberedView&&<text y={4} fontSize={13} fontWeight={650} fill="var(--tk-dlite-semantic-color-marker-ink)" textAnchor="middle">{n}</text>}</>}
    </g>})}</g>})}{focus&&focus.lat!==null&&focus.lon!==null&&(()=>{const [x,y]=xy(focus.lat!,focus.lon!);return <g><circle cx={x} cy={y} r={11*u} style={{fill:'none',stroke:'var(--tk-dlite-semantic-color-feedback-danger)'}} strokeWidth={3*u}/><circle cx={x} cy={y} r={4*u} style={{fill:'var(--tk-dlite-semantic-color-feedback-danger)'}}/></g>})()}{focus?.suggestion&&(()=>{const [x,y]=xy(focus.suggestion.lat,focus.suggestion.lon);return <g><circle cx={x} cy={y} r={11*u} style={{fill:'none',stroke:'var(--tk-dlite-semantic-color-route-3)'}} strokeWidth={3*u} strokeDasharray={`${3*u} ${2*u}`}/><text x={x+14*u} y={y+4*k} fontSize={fs} style={{fill:'var(--tk-dlite-semantic-color-route-3)'}}>suggestion</text></g>})()}<circle cx={dx} cy={dy} r={14*u} style={{fill:'var(--tk-dlite-semantic-color-action-primary)',stroke:'var(--tk-dlite-semantic-color-surface-base)'}} strokeWidth={3*u}/><path d={`M${dx-5*u} ${dy+5*u}V${dy-1*u}L${dx} ${dy-6*u}L${dx+5*u} ${dy-1*u}V${dy+5*u}Z`} style={{fill:'var(--marker-paper)'}}/><rect x={lx} y={ly} width={88*k} height={28*k} rx={6*u} style={{fill:'var(--tk-dlite-semantic-color-surface-base)'}}/><text x={lx+8*k} y={ly+18.5*k} fontSize={fs} style={{fill:'var(--tk-dlite-semantic-color-feedback-info)',fontWeight:'var(--tk-dlite-primitive-fontWeight-bold)'}}>North Pole</text></svg>
 {shownRoute&&<><div className="map-fit" role="group" aria-label="Map view">
   {routePts.length>1&&<button type="button" aria-pressed={fitted&&!roundTrip} onClick={()=>{setRoundTrip(false);setManual(null)}}>Fit stops</button>}
   <button type="button" title="Fit route including the North Pole" aria-pressed={fitted&&roundTrip} onClick={()=>{setRoundTrip(true);setManual(null)}}><RotateCcw size={15}/>Round trip</button>
 </div>
 {toggleExpand&&<button type="button" className="expand-map" title={expanded?'Restore map (Esc)':'Expand map and stop list'} aria-expanded={expanded} aria-label={expanded?'Restore map':'Expand map'} onClick={toggleExpand}>{expanded?<Minimize size={18}/>:<Maximize2 size={18}/>}</button>}</>}
 <div className="map-zoom" role="group" aria-label="Map zoom"><button type="button" className="icon-btn" aria-label="Zoom in" title="Zoom in" disabled={view.w<=least*1.001} onClick={()=>zoomBy(.5,zoomAnchor(viewRef.current,routePts))}><Plus size={16}/></button><button type="button" className="icon-btn" aria-label="Zoom out" title="Zoom out" disabled={view.w>=FULL.w} onClick={()=>zoomBy(2)}><Minus size={16}/></button>{!solo&&!routePts.length&&<button type="button" className="icon-btn" aria-label="Show all" title="Show all" disabled={fitted} onClick={()=>setManual(null)}><Maximize2 size={15}/></button>}</div>
 <div className="map-footer">
  <p className="map-credit">{shownRoute&&scaleFeet&&<span className="map-scale" style={{width:scaleFeet/feetPerPixel}}>{scaleFeet} ft</span>}© OpenStreetMap contributors · ODbL</p>
  {!shownRoute&&!solo&&<div className="map-key">{s.settings.travelMode==='roads'?'Estimated road times':'Straight-line time estimates'}</div>}
  {shownRoute&&(!hasRoad||rudolphAt.size>0)&&<div className="map-key">
   {!hasRoad&&routePts.length>0&&<span>{s.settings.travelMode==='roads'?'Road path unavailable':'Straight-line time estimates'}</span>}
   {rudolphAt.size>0&&<span>Ringed stops · Rudolph Route</span>}
  </div>}
 </div></div>}
