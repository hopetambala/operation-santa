import {deliveryPoint,roads,type Point} from './roads/network';
import {clearDrivingGain,exactStopLimit,fastestRoundTrip,reliableOrder} from './stop-order';
import {retainRoadRoute,type Season,type Route,type Family,building,service,leg,mins,firstVisitDelay,routeReady,addressReady,outOfArea,routeStats,family,audit,needsReason,reasonRequired,demoSeason,duration,plural} from './model';
// Deterministic VRP heuristic (§10.4): neighbourhood (cluster) build, then relocate / swap / 2-opt / or-opt on building-group
// nodes with a duration-balance objective, then eject anything still over the hard limit as unserved.
// Operation Santa reserves Route 01. Team counts and stop numbers still start at one.
const firstRouteNumber=2;
export const routeLabel=(number:number)=>`Route ${String(number).padStart(2,'0')}`;
export function nextRouteNumber(used:ReadonlySet<number>){
 let number=firstRouteNumber;
 while(used.has(number))number++;
 return number;
}

type Node=Point & {ids:string[];svc:number;pin:number|null};
type Slot={seq:number[];fixed:number|null;short?:boolean};
export type Metrics={longest:number;shortest:number;spread:number;over:number;miles:number;finish:number};
export type SolveResult={routes:Route[];unserved:string[];outOfArea:string[];metrics:Metrics;feasible:boolean;fleet:number};
export const limitOf=(s:Season)=>Math.min(s.settings.max,mins(s.settings.end)-mins(s.settings.start)-15);
function nodesFor(families:Family[],s:Season,pins:Map<string,number>):Node[]{const groups=new Map<string,Family[]>();for(const f of families){const k=building(f);groups.set(k,[...(groups.get(k)||[]),f]);}return [...groups.values()].map(g=>{g.sort((a,b)=>a.unit.localeCompare(b.unit,undefined,{numeric:true})||a.id.localeCompare(b.id));const svc=g.reduce((n,f,i)=>n+service(f,s.settings,i>0)+(i>0?.5:0),0);const pin=g.map(f=>pins.get(f.id)).find(x=>x!==undefined)??null;return {ids:g.map(f=>f.id),...deliveryPoint(g[0]),svc,pin}});}
// Boundary edges alone give the wrong answer on one-way streets.
export function reversalDelta(path:number[],i:number,j:number,time:(a:number,b:number)=>number){
  let delta=time(path[i-1],path[j])+time(path[i],path[j+1])-time(path[i-1],path[i])-time(path[j],path[j+1]);
  for(let k=i;k<j;k++)delta+=time(path[k+1],path[k])-time(path[k],path[k+1]);
  return delta;
}
class Plan{T:Float64Array;n:number;svc:Float64Array;near:number[][];constructor(public nodes:Node[],public s:Season,public limit:number){this.opening=firstVisitDelay(s.settings);const pts=[{lat:s.settings.lat,lon:s.settings.lon},...nodes];const n=this.n=pts.length;this.T=new Float64Array(n*n);for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j)this.T[i*n+j]=leg(pts[i],pts[j],s.settings,j!==0).min;this.svc=Float64Array.from([0,...nodes.map(x=>x.svc)]);const k=Math.min(12,n-2);this.near=Array.from({length:n},(_,i)=>i===0?[]:Array.from({length:n-1},(_,j)=>j+1).filter(j=>j!==i).sort((a,b)=>this.t(i,a)-this.t(i,b)||a-b).slice(0,k));}
 // Keep geographical distances separate from elapsed time. Only leaving
 // the depot incurs a wait, once, after the first drive and parking.
 opening:number;
 travel(a:number,b:number){return this.T[a*this.n+b]}
 t(a:number,b:number){
   const minutes=this.travel(a,b);
   return a===0&&b!==0?Math.max(this.opening,minutes):minutes;
 }
 drive(seq:number[]){if(!seq.length)return 0;let d=this.t(0,seq[0]);for(let i=1;i<seq.length;i++)d+=this.t(seq[i-1],seq[i]);return d+this.t(seq.at(-1)!,0);}
 work(seq:number[]){let w=0;for(const x of seq)w+=this.svc[x];return w;}
 dur(seq:number[]){return this.drive(seq)+this.work(seq)}
 // Once membership settles, compare the entire round trip. Larger routes
 // also get a pass starting from the current (possibly hand-edited) order.
 finishOrder(seq:number[]){
   if(seq.length<=exactStopLimit)return fastestRoundTrip(seq,(a,b)=>this.t(a,b));
   const existing=this.polish(seq),fresh=this.sequence(seq);
   return this.drive(fresh)<this.drive(existing)-1e-9?fresh:existing;
 }
 // A previous order is meaningful only when the same team still has
 // exactly the same buildings. Never let stability cause a missed deadline.
 settleOrder(current:number[],candidate:number[],route:Route){
   const st=this.s.settings;
   if(st.travelMode!=='roads'||current.length<2)return candidate;
   const start=mins(route.start||st.start);
   const backBy=this.s.teams.find(t=>t.id===route.team)?.backBy;
   const deadline=Math.min(this.limit,st.target,mins(st.end)-15-start,backBy?mins(backBy)-start:Infinity);
   const before=this.dur(current),after=this.dur(candidate);
   if(after>=before-1e-9)return current;
   if(before>deadline)return candidate;
   const minutes=(a:number,b:number)=>this.t(a,b)-(b?st.parking:0);
   const points=[st,...current.map(x=>this.nodes[x-1])];
   const nearest=roads().nearestCosts(points);
   if(!nearest)return clearDrivingGain(current,candidate,minutes)?candidate:current;
   // Replanning uses fleet-wide node IDs. This matrix contains just this team.
   const index=new Map([0,...current].map((x,i)=>[x,i]));
   const alternate=(a:number,b:number)=>{
     const raw=nearest.minutes[index.get(a)!*points.length+index.get(b)!];
     return a===0&&b!==0?Math.max(raw,this.opening-st.parking):raw;
   };
   return reliableOrder(current,candidate,minutes,alternate);
 }
 // Nearest neighbour from the depot, then 2-opt and or-opt until no gain.
 sequence(seq:number[]){if(seq.length<3)return seq.length===2&&this.drive([seq[1],seq[0]])<this.drive(seq)?[seq[1],seq[0]]:seq;const left=new Set(seq);const out:number[]=[];let at=0;while(left.size){let best=-1;for(const x of left)if(best<0||this.t(at,x)<this.t(at,best)||(this.t(at,x)===this.t(at,best)&&x<best))best=x;out.push(best);left.delete(best);at=best;}return this.polish(out);}
 polish(seq:number[]){let r=[...seq];for(let guard=0,improved=true;improved&&guard<50;guard++){improved=false;const p=[0,...r,0];for(let i=1;i<p.length-2;i++)for(let j=i+1;j<p.length-1;j++){const d=reversalDelta(p,i,j,(a,b)=>this.t(a,b));if(d<-1e-9){p.splice(i,j-i+1,...p.slice(i,j+1).reverse());improved=true;}}r=p.slice(1,-1);for(let len=1;len<=3;len++)for(let i=0;i+len<=r.length;i++){const seg=r.slice(i,i+len);const rest=[...r.slice(0,i),...r.slice(i+len)];const base=this.drive(r);let best=-1,bestD=base-1e-9;for(let k=0;k<=rest.length;k++){if(k===i)continue;const trial=[...rest.slice(0,k),...seg,...rest.slice(k)];const d=this.drive(trial);if(d<bestD){bestD=d;best=k;}}if(best>=0){r=[...rest.slice(0,best),...seg,...rest.slice(best)];improved=true;}}}return r;}
}
// Hope (Dec 11): MyRouteOnline's routes made more sense; ours "seem random". The old build cut pie slices around the North
// Pole, and the balance term below then traded long drives for minutes of evenness, so routes threaded through each other.
// Now each route starts as one compact neighbourhood (capacity-limited k-means on miles, seeded from the farthest stops),
// and balance counts for less. On 265 and 740 synthetic families: 7–17% fewer miles, fewer unrouted families, about a
// third as many stops sitting inside another route's area, longest-to-shortest gap still under 35 min.
function build(plan:Plan,n:number):Slot[]{const {s}=plan;const c0=Math.cos(s.settings.lat*Math.PI/180);const P=plan.nodes.map(x=>[(x.lon-s.settings.lon)*c0*69.17,(x.lat-s.settings.lat)*69.17]);const m=P.length;const slots:Slot[]=Array.from({length:n},()=>({seq:[],fixed:null}));if(!m)return slots;
 // A stop's share of a route: its door time plus its share of the drive out and back, so far neighbourhoods get fewer stops.
 const L=P.map((_,i)=>plan.svc[i+1]+s.settings.parking+(plan.t(0,i+1)-s.settings.parking+plan.t(i+1,0))/Math.max(1,m/n));const cap=L.reduce((a,b)=>a+b,0)/n*1.08;
 const own=new Int32Array(m);
 if(s.settings.travelMode==='roads'){
   // Road medoids keep clusters on the same side of a barrier. Each candidate
   // centre is an actual stop and proximity accounts for both travel directions.
   const proximity=(a:number,b:number)=>plan.t(a+1,b+1)+plan.t(b+1,a+1);
   const centres:number[]=[];
   let nearest=P.map((_,i)=>plan.travel(0,i+1)+plan.t(i+1,0));
   while(centres.length<Math.min(n,m)){
     let best=-1;for(let i=0;i<m;i++)if(!centres.includes(i)&&(best<0||nearest[i]>nearest[best]))best=i;
     centres.push(best);nearest=nearest.map((v,i)=>centres.length===1?proximity(i,best):Math.min(v,proximity(i,best)));
   }
   for(let round=0;round<12;round++){
     const used=centres.map(()=>0);
     const order=P.map((_,i)=>{
       const ranks=centres.map((c,k)=>({k,d:proximity(i,c)})).sort((a,b)=>a.d-b.d||a.k-b.k);
       return {i,ranks,regret:(ranks[1]?.d??ranks[0].d)-ranks[0].d};
     }).sort((a,b)=>b.regret-a.regret||a.i-b.i);
     for(const {i,ranks} of order){const k=(ranks.find(c=>used[c.k]+L[i]<=cap)??ranks[0]).k;own[i]=k;used[k]+=L[i];}
     let changed=false;
     for(let k=0;k<centres.length;k++){
       const group=P.map((_,i)=>i).filter(i=>own[i]===k);if(!group.length)continue;
       let best=centres[k],cost=Infinity;for(const i of group){const sum=group.reduce((v,j)=>v+proximity(i,j),0);if(sum<cost){cost=sum;best=i;}}
       changed ||= best!==centres[k];centres[k]=best;
     }
     if(!changed)break;
   }
 }else{
 const d2=(a:number[],b:number[])=>(a[0]-b[0])**2+(a[1]-b[1])**2;let first=0;for(let i=1;i<m;i++)if(d2(P[i],[0,0])>d2(P[first],[0,0]))first=i;const C:number[][]=[P[first]];const near=P.map(p=>d2(p,P[first]));while(C.length<Math.min(n,m)){let b=0;for(let i=1;i<m;i++)if(near[i]>near[b])b=i;C.push(P[b]);for(let i=0;i<m;i++)near[i]=Math.min(near[i],d2(P[i],P[b]));}
 // Stops with the clearest choice go first; a full neighbourhood sends the rest to the next closest. Centres then move to their stops.
 for(let it=0;it<12;it++){const used=new Float64Array(C.length);const order=P.map((p,i)=>{const ds=C.map(c=>d2(p,c)).sort((a,b)=>a-b);return {i,reg:(ds[1]??ds[0])-ds[0]}}).sort((a,b)=>b.reg-a.reg||a.i-b.i);for(const {i} of order){let best=-1,bd=Infinity,fb=0,fd=Infinity;for(let k=0;k<C.length;k++){const d=d2(P[i],C[k]);if(d<fd){fd=d;fb=k}if(used[k]+L[i]<=cap&&d<bd){bd=d;best=k}}const k=best>=0?best:fb;own[i]=k;used[k]+=L[i];}
  for(let k=0;k<C.length;k++){let x=0,y=0,c=0;for(let i=0;i<m;i++)if(own[i]===k){x+=P[i][0];y+=P[i][1];c++}if(c)C[k]=[x/c,y/c];}}
 }
 for(let i=0;i<m;i++)slots[own[i]].seq.push(i+1);for(const sl of slots)sl.seq=plan.sequence(sl.seq);return slots;}
// Prefer the same neighbourhood on a re-plan, then the shortest trips. A pin
// or an indivisible building may put a trip over its preferred duration.
function chooseShortRoutes(slots:Slot[],plan:Plan,count:number){
  if(!count)return;
  const previous=new Set(plan.s.routes.filter(r=>r.short&&!r.locked).flatMap(r=>r.ids));
  const ranked=slots.filter(sl=>sl.seq.length).map(sl=>({
    sl,minutes:plan.dur(sl.seq),
    overlap:sl.seq.flatMap(x=>plan.nodes[x-1].ids).filter(id=>previous.has(id)).length,
  })).sort((a,b)=>b.overlap-a.overlap||a.minutes-b.minutes);
  for(const {sl} of ranked.slice(0,count))sl.short=true;
}
// Once the standard share reaches the target, rigidly pricing every
// minute over target can turn short trips into full trips. Give high
// priority to the last few minutes before the cutoff instead.
function workload(plan:Plan,slots:Slot[],times:number[]){
  const shares=slots.reduce((n,sl)=>n+(!sl.seq.length?0:sl.short ? .5 : 1),0)||1;
  const mean=times.reduce((a,b)=>a+b,0)/shares;
  const target=plan.s.settings.target;
  // Reserve at most half of the target-to-limit margin (up to 7 min)
  // for uncertainty in the offline road estimates. This is a soft cost.
  const buffer=Math.min(7,Math.max(0,(plan.limit-target)/2));
  const tight=slots.some(sl=>sl.short)&&mean>target-buffer;
  function cost(slot:Slot,u:number){
    if(!u)return 0;
    const balance=u-(slot.short?mean/2:mean);
    const excess=Math.max(0,u-target);
    const risk=Math.max(0,u-plan.limit+buffer);
    const weight=tight&&slot.short ? .14 : .05;
    return 1e4*Math.max(0,u-plan.limit)+weight*balance**2+
      (tight ? .35*excess**2+8*risk**2 : 50*excess**2)+u;
  }
  return {tight,cost};
}
function improve(plan:Plan,slots:Slot[],passes:number){const preserveCount=slots.some(sl=>sl.short);const pinned=(x:number)=>plan.nodes[x-1].pin!==null;let drives=slots.map(sl=>plan.drive(sl.seq)),works=slots.map(sl=>plan.work(sl.seq));const where=new Int32Array(plan.n).fill(-1);slots.forEach((sl,r)=>sl.seq.forEach(x=>where[x]=r));for(let pass=0;pass<passes;pass++){
 const objective=workload(plan,slots,drives.map((d,i)=>d+works[i]));
 const cost=(index:number,d:number,w:number)=>objective.cost(slots[index],d+w);
 let moved=0;for(let v=1;v<plan.n;v++){const A=where[v];if(A<0||pinned(v))continue;const sa=slots[A].seq;const p=sa.indexOf(v);const a=p?sa[p-1]:0,b=p<sa.length-1?sa[p+1]:0;const remA=drives[A]-plan.t(a,v)-plan.t(v,b)+plan.t(a,b);const wA=works[A]-plan.svc[v];const baseA=cost(A,drives[A],works[A]),newA=cost(A,remA,wA);let best:{B:number;pos:number;gain:number;swap?:number}|null=null;const consider=(B:number,pos:number)=>{if(B===A||sa.length===1&&preserveCount)return;const sb=slots[B].seq;const x=pos?sb[pos-1]:0,y=pos<sb.length?sb[pos]:0;const dB=drives[B]+plan.t(x,v)+plan.t(v,y)-plan.t(x,y);const gain=baseA+cost(B,drives[B],works[B])-newA-cost(B,dB,works[B]+plan.svc[v]);if(gain>1e-6&&(!best||gain>best.gain))best={B,pos,gain};};for(const u of plan.near[v]){const B=where[u];if(B<0||B===A)continue;const q=slots[B].seq.indexOf(u);consider(B,q);consider(B,q+1);if(!pinned(u)){const sb=slots[B].seq;const x=q?sb[q-1]:0,y=q<sb.length-1?sb[q+1]:0;if(x===v||y===v)continue;const nA=drives[A]-plan.t(a,v)-plan.t(v,b)+plan.t(a,u)+plan.t(u,b),nB=drives[B]-plan.t(x,u)-plan.t(u,y)+plan.t(x,v)+plan.t(v,y);const gain=baseA+cost(B,drives[B],works[B])-cost(A,nA,works[A]-plan.svc[v]+plan.svc[u])-cost(B,nB,works[B]-plan.svc[u]+plan.svc[v]);if(gain>1e-6&&(!best||gain>best.gain))best={B,pos:q,gain,swap:u};}}const empty=slots.findIndex(sl=>!sl.seq.length);if(empty>=0)consider(empty,0);if(!best)continue;const m:{B:number;pos:number;swap?:number}=best;const sb=slots[m.B].seq;if(m.swap!==undefined){sa[p]=m.swap;sb[m.pos]=v;where[m.swap]=A;}else{sa.splice(p,1);sb.splice(m.pos,0,v);}where[v]=m.B;for(const R of [A,m.B]){slots[R].seq=plan.polish(slots[R].seq);slots[R].seq.forEach(x=>where[x]=R);drives[R]=plan.drive(slots[R].seq);works[R]=plan.work(slots[R].seq);}moved++;}if(!moved)break;}return slots;}
// A one-for-one swap at the original list positions misses nearby buildings
// that belong together, especially when the other team drives the opposite
// way. Exchange short runs and price each insertion at its cheapest position.
function exchangeBuildings(plan:Plan,slots:Slot[],mode:'balance'|'shorten'){
  const balance=mode==='balance';
  const active=slots.filter(sl=>sl.seq.length);
  if(active.length<2)return;
  const times=active.map(sl=>plan.dur(sl.seq));
  const objective=workload(plan,active,times);
  if(balance&&!objective.tight)return;
  const score=(sl:Slot,u:number)=>balance?objective.cost(sl,u):u;
  const longest=Math.max(...times);
  // Preserve the first draft’s duration range, including its shortest
  // route. Saving drive time must not leave one team with a token run.
  const floor=Math.min(...times);
  const cuts=(seq:number[])=>{
    const options=[{rest:seq,part:[] as number[]}];
    for(let i=0;i<seq.length;i++){
      for(let size=1;size<=(balance?3:2)&&i+size<=seq.length;size++){
        if(plan.nodes[seq[i+size-1]-1].pin!==null)break;
        options.push({rest:[...seq.slice(0,i),...seq.slice(i+size)],part:seq.slice(i,i+size)});
      }
    }
    return options;
  };
  function insert(rest:number[],part:number[]){
    if(!part.length)return rest;
    let best=Infinity,pos=0,reverse=false;
    const backwards=balance&&part.length>1?[...part].reverse():null;
    const internal=(run:number[])=>{
      let sum=0;
      for(let i=1;i<run.length;i++)sum+=plan.t(run[i-1],run[i]);
      return sum;
    };
    const extra=backwards?internal(backwards)-internal(part):0;
    for(let i=0;i<=rest.length;i++){
      const a=i?rest[i-1]:0,b=rest[i]??0;
      const delta=plan.t(a,part[0])+plan.t(part.at(-1)!,b)-plan.t(a,b);
      if(delta<best){best=delta;pos=i;reverse=false;}
      if(backwards){
        const other=plan.t(a,backwards[0])+plan.t(backwards.at(-1)!,b)-plan.t(a,b)+extra;
        if(other<best){best=other;pos=i;reverse=true;}
      }
    }
    return [...rest.slice(0,pos),...(reverse?backwards!:part),...rest.slice(pos)];
  }
  for(let pass=0;pass<(balance?8:3);pass++){
    let changed=false;
    const owner=new Map<number,Slot>();
    for(const sl of active)for(const x of sl.seq)owner.set(x,sl);
    const seen=new Set<Slot>();
    for(const a of active){
      seen.add(a);
      const neighbors=new Set(a.seq.flatMap(x=>plan.near[x].map(y=>owner.get(y))));
      for(const b of neighbors){
        if(!b||seen.has(b))continue;
        const ta=plan.dur(a.seq),tb=plan.dur(b.seq);
        const ceiling=balance?Math.max(plan.limit,ta,tb):Math.min(longest,Math.max(plan.s.settings.target,ta,tb));
        const before=score(a,ta)+score(b,tb);
        const choices=cuts(b.seq);
        let gain=1e-6,best:number[][]|undefined;
        for(const ac of cuts(a.seq))for(const bc of choices){
          if(!ac.part.length&&!bc.part.length)continue;
          const left=insert(ac.rest,bc.part);
          const da=plan.dur(left);
          if(!left.length||da>ceiling||(!balance&&da<floor))continue;
          const right=insert(bc.rest,ac.part);
          const db=plan.dur(right);
          if(!right.length||db>ceiling||(!balance&&db<floor))continue;
          const saving=before-score(a,da)-score(b,db);
          if(saving<=gain)continue;
          if(!balance&&Number(da>plan.s.settings.target)+Number(db>plan.s.settings.target)>
             Number(ta>plan.s.settings.target)+Number(tb>plan.s.settings.target))continue;
          best=[left,right];gain=saving;
        }
        if(!best)continue;
        if(balance){
          a.seq=plan.polish(best[0]);b.seq=plan.polish(best[1]);changed=true;
          continue;
        }
        const left=plan.finishOrder(best[0]),right=plan.finishOrder(best[1]);
        if(Math.min(plan.dur(left),plan.dur(right))<floor)continue;
        a.seq=left;b.seq=right;changed=true;
      }
    }
    if(!changed)break;
  }
}
function eject(plan:Plan,slots:Slot[]){
  const out:number[]=[];
  for(const sl of slots){
    while(sl.seq.length){
      // Don't give up a building if a better order fits the same team.
      // When service and parking alone exceed the limit, no order can fit.
      if(plan.work(sl.seq)+sl.seq.length*plan.s.settings.parking<=plan.limit){
        sl.seq=plan.finishOrder(sl.seq);
        if(plan.dur(sl.seq)<=plan.limit+1e-9)break;
      }
      let best=-1,gain=-Infinity;
      sl.seq.forEach((x,i)=>{
        if(plan.nodes[x-1].pin!==null)return;
        const a=i?sl.seq[i-1]:0,b=i<sl.seq.length-1?sl.seq[i+1]:0;
        const g=plan.t(a,x)+plan.t(x,b)-plan.t(a,b)+plan.svc[x];
        if(g>gain){gain=g;best=i;}
      });
      if(best<0)throw Error('Pinned stops exceed the route limit. Adjust the limit or unpin a building before replanning.');
      out.push(...sl.seq.splice(best,1));
    }
  }
  const left:number[]=[],changed=new Set<Slot>();
  for(const v of out){
    let best:{sl:Slot;pos:number;d:number}|null=null;
    for(const sl of slots){
      const before=plan.dur(sl.seq);
      for(let pos=0;pos<=sl.seq.length;pos++){
        const trial=[...sl.seq.slice(0,pos),v,...sl.seq.slice(pos)];
        const d=plan.dur(trial);
        if(d<=plan.limit&&(!best||d-before<best.d))best={sl,pos,d:d-before};
      }
    }
    if(best){best.sl.seq.splice(best.pos,0,v);changed.add(best.sl);}
    else left.push(v);
  }
  for(const sl of changed)sl.seq=plan.finishOrder(sl.seq);
  return left;
}
export function metrics(routes:Route[],s:Season):Metrics{const stats=routes.map(r=>({r,st:routeStats(r,s)}));const normal=stats.filter(x=>x.r.kind==='normal'&&x.r.ids.length).map(x=>x.st.total);const longest=Math.max(0,...normal),shortest=normal.length?Math.min(...normal):0;return {longest,shortest,spread:longest-shortest,over:stats.filter(x=>x.st.total>s.settings.target).length,miles:stats.reduce((a,x)=>a+x.st.miles,0),finish:Math.max(0,...stats.map(x=>x.st.finish))};}
export function solve(s:Season,opts:{fleet?:number;passes?:number}={}):SolveResult{if(s.frozen)throw Error('Unfreeze the season before solving.');if(!(limitOf(s)>0))throw Error('Allow more than 15 minutes for the delivery window.');const fixed:Route[]=s.routes.filter(r=>r.locked||r.kind!=='normal').map(r=>structuredClone(r));const taken=new Set(fixed.flatMap(r=>r.ids));const pins=new Map<string,number>();for(const r of s.routes)if(!r.locked&&r.kind==='normal')for(const id of r.pinned)pins.set(id,r.number);const all=s.families.filter(f=>routeReady(f)&&addressReady(f)&&!taken.has(f.id));const away=all.filter(f=>outOfArea(f,s.settings));const pool=all.filter(f=>!outOfArea(f,s.settings));const nodes=nodesFor(pool,s,pins);const plan=new Plan(nodes,s,limitOf(s));const fixedNormal=fixed.filter(r=>r.kind==='normal').length;
 const auto=!opts.fleet&&s.settings.fleetMode==='auto';
 const lockedShort=fixed.filter(r=>r.kind==='normal'&&r.short).length;
 const requested=auto?lockedShort:(s.settings.shortRoutes??0);
 const remaining=requested-lockedShort;
 if(!Number.isInteger(requested)||remaining<0||(!auto&&requested>0&&remaining>(opts.fleet??s.settings.fleet)-fixedNormal))
   throw Error('Check the route counts. Leave room for all locked standard and short routes.');
 const run=(n:number)=>{const slots=build(plan,n);const pinNums=[...new Set(nodes.map(x=>x.pin).filter((x):x is number=>x!==null))].sort((a,b)=>a-b);for(const P of pinNums){const prev=s.routes.find(r=>r.number===P);let best:Slot|undefined,score=-1;for(const sl of slots){if(sl.fixed!==null)continue;const sc=sl.seq.reduce((a,x)=>a+(plan.nodes[x-1].pin===P?100:0)+plan.nodes[x-1].ids.filter(id=>prev?.ids.includes(id)).length,0);if(sc>score){score=sc;best=sl;}}if(!best){best={seq:[],fixed:null};slots.push(best);}best.fixed=P;}for(const sl of slots)for(const x of [...sl.seq]){const P=plan.nodes[x-1].pin;if(P!==null&&sl.fixed!==P){sl.seq.splice(sl.seq.indexOf(x),1);const to=slots.find(t=>t.fixed===P)!;to.seq.push(x);}}for(const sl of slots)sl.seq=plan.sequence(sl.seq);
 chooseShortRoutes(slots,plan,remaining);
 improve(plan,slots,opts.passes??60);
 // Trade neighbouring runs before ejecting stops. Never discard a whole
 // building when a two-for-one exchange can free up the necessary time.
 if(remaining&&s.settings.travelMode==='roads'&&opts.passes!==0){
   exchangeBuildings(plan,slots,'balance');
 }
 const left=eject(plan,slots);verify(plan,slots,left);return {slots,left};};const lower=Math.max(1,Math.ceil(nodes.reduce((a,x)=>a+x.svc,0)/plan.limit));let n=auto?lower:Math.max(1,(opts.fleet??s.settings.fleet)-fixedNormal);let out=run(n);if(auto){while(out.left.length&&n<150){n++;out=run(n);}}
 // Only after coverage is settled. Fixed routes are outside these slots.
 if(s.settings.travelMode==='roads'&&!out.left.length&&opts.passes!==0)exchangeBuildings(plan,out.slots.filter(sl=>!sl.short),'shorten');
 // Give a fresh plan consecutive standard routes followed by the short ones.
 if(remaining&&!s.routes.length)out.slots.sort((a,b)=>Number(!!a.short)-Number(!!b.short));
 // Stable numbers (R-RTE-7): keep each route's number when it keeps most of its families.
 const prevRoutes=s.routes.filter(r=>!r.locked&&r.kind==='normal');const used=new Set(fixed.map(r=>r.number));out.slots.forEach(sl=>{if(sl.fixed!==null)used.add(sl.fixed)});const fresh=out.slots.filter(sl=>sl.seq.length);const pairs:{sl:Slot;num:number;ov:number}[]=[];for(const sl of fresh){if(sl.fixed!==null)continue;const ids=new Set(sl.seq.flatMap(x=>plan.nodes[x-1].ids));for(const r of prevRoutes){const ov=r.ids.filter(id=>ids.has(id)).length;if(ov)pairs.push({sl,num:r.number,ov});}}pairs.sort((a,b)=>b.ov-a.ov||a.num-b.num);const numbered=new Map<Slot,number>();for(const p of pairs){if(numbered.has(p.sl)||used.has(p.num))continue;numbered.set(p.sl,p.num);used.add(p.num);}for(const sl of fresh){if(sl.fixed!==null){numbered.set(sl,sl.fixed);continue;}if(numbered.has(sl))continue;const num=nextRouteNumber(used);numbered.set(sl,num);used.add(num);}const teamsUsed=new Set(fixed.map(r=>r.team).filter(Boolean));const routes:Route[]=[...fixed];for(const sl of fresh){const num=numbered.get(sl)!;const old=s.routes.find(r=>r.number===num&&!r.locked&&r.kind==='normal');routes.push({number:num,label:routeLabel(num),...(sl.short?{short:true}:{}),ids:sl.seq.flatMap(x=>plan.nodes[x-1].ids),locked:false,team:old?.team??'',...(old?.start?{start:old.start}:{}),kind:'normal',pinned:(old?.pinned||[]).filter(id=>sl.seq.some(x=>plan.nodes[x-1].ids.includes(id)))});if(old?.team)teamsUsed.add(old.team);}
 // Leave new mixed assignments open. Coordinators may give a team several
 // trips, or only one short trip. Existing assignments survive either mode.
 if(!requested){
   for(const r of routes){
     if(r.team||r.kind!=='normal')continue;
     const team=s.teams.find(t=>!teamsUsed.has(t.id));
     if(team){r.team=team.id;teamsUsed.add(team.id);}
   }
 }
 routes.sort((a,b)=>a.number-b.number);
 // Preserve a sound stop order across a full replan as well as a manual
 // optimization. New assignments have no comparable previous itinerary.
 if(s.settings.travelMode==='roads'&&prevRoutes.length){
   const byFamily=new Map<string,number>();
   plan.nodes.forEach((node,i)=>node.ids.forEach(id=>byFamily.set(id,i+1)));
   for(const sl of fresh){
     const r=routes.find(r=>r.number===numbered.get(sl))!;
     const prior=prevRoutes.find(old=>old.number===r.number);
     if(!prior||prior.ids.length!==r.ids.length)continue;
     const members=new Set(r.ids);
     if(!prior.ids.every(id=>members.has(id)))continue;
     const current=[...new Set(prior.ids.map(id=>byFamily.get(id)!))];
     if(current.length!==sl.seq.length)continue;
     // Break equal-time ties from the same starting sequence as Optimize
     // stop order. The clustering pass may have arrived from either end.
     plan.opening=firstVisitDelay(s.settings,mins(r.start||s.settings.start));
     const proposal=current.length<=exactStopLimit?plan.finishOrder(current):sl.seq;
     const order=plan.settleOrder(current,proposal,r);
     r.ids=order.flatMap(x=>plan.nodes[x-1].ids);
   }
 }
 // Until a route prints, close the gaps: a 22-route plan made from a 45-route draft would otherwise keep numbers up to 41
 // (Nov 28 season run). Teams and pins live on the route, so they move with it. After a print, numbers stay, because the
 // packets say them.
 if(!fixed.length&&!pins.size&&!s.prints.some(p=>p.route>0)){
   routes.forEach((r,i)=>{r.number=firstRouteNumber+i;r.label=routeLabel(r.number);});
 }else{
   // An older draft may still have Route 01. Keep it only if that number is protected.
   const legacy=routes.find(r=>r.number===1);
   if(legacy&&legacy.kind==='normal'&&!legacy.locked&&!legacy.pinned.length&&!s.prints.some(p=>p.route===1)){
     legacy.number=nextRouteNumber(used);
     legacy.label=routeLabel(legacy.number);
     routes.sort((a,b)=>a.number-b.number);
   }
 }
 if(requested&&!auto&&(routes.filter(r=>r.short).length!==requested ||
    routes.filter(r=>r.kind==='normal').length!==(opts.fleet??s.settings.fleet)))
   throw Error('Could not fill every standard and short route. Check the number of buildings, route counts and pins.');
 for(const r of routes)retainRoadRoute(r,s);const unserved=out.left.flatMap(x=>plan.nodes[x-1].ids);return {routes,unserved,outOfArea:away.map(f=>f.id),metrics:metrics(routes,s),feasible:!unserved.length,fleet:n+fixedNormal};}
// The plan times a building as one point, but routeStats (and the print check) follow each family's own pin.
// When units of one building are pinned apart, re-check with routeStats and shed the building that saves most.
function verify(plan:Plan,slots:Slot[],left:number[]){const {s}=plan;const total=(seq:number[])=>routeStats({ids:seq.flatMap(x=>plan.nodes[x-1].ids)} as Route,s).total;for(const sl of slots){while(sl.seq.length&&total(sl.seq)>plan.limit+1e-6){let best=-1,bestT=Infinity;sl.seq.forEach((x,i)=>{if(plan.nodes[x-1].pin!==null)return;const t=total(sl.seq.filter((__,j)=>j!==i));if(t<bestT){bestT=t;best=i;}});if(best<0)throw Error('Pinned stops exceed the route limit.');left.push(sl.seq.splice(best,1)[0]);}}}
function familyPlan(s:Season,ids:string[]){const fams=ids.map(id=>family(s,id)).filter((f):f is Family=>!!f&&addressReady(f));return new Plan(nodesFor(fams,s,new Map()),s,limitOf(s));}
// R-RTE-6: re-optimize the order within one route only.
export function resequence(s:Season,number:number,reason:string){const r=s.routes.find(r=>r.number===number);if(!r)throw Error('Route not found.');if(r.locked)throw Error('Unlock the route first.');if(needsReason(s,[number])&&!reason.trim())throw Error(reasonRequired);const plan=familyPlan(s,r.ids);const missing=r.ids.filter(id=>!plan.nodes.some(x=>x.ids.includes(id)));const current=plan.nodes.map((_,i)=>i+1);
 plan.opening=firstVisitDelay(s.settings,mins(r.start||s.settings.start));
 const seq=plan.settleOrder(current,plan.finishOrder(current),r);
 const ids=[...seq.flatMap(x=>plan.nodes[x-1].ids),...missing];
 if(ids.every((id,i)=>id===r.ids[i]))return false;
 const before=r.ids.join(',');
 r.ids=ids;
 retainRoadRoute(r,s);
 audit(s,`Route ${number}`,'re-sequenced',before,r.ids.join(','),reason);
 return true;
}
// R-RTE-8: cheapest feasible insertion into unlocked normal routes; never touches locked routes.
export function insertNew(s:Season,reason:string){const routed=new Set(s.routes.flatMap(r=>r.ids));const todo=s.families.filter(f=>routeReady(f)&&addressReady(f)&&!routed.has(f.id)&&!outOfArea(f,s.settings));const limit=limitOf(s);const inserted:{id:string;route:number}[]=[],failed:string[]=[];const groups=new Map<string,Family[]>();for(const f of todo)groups.set(building(f),[...(groups.get(building(f))||[]),f]);for(const g of groups.values()){const ids=g.map(f=>f.id);const home=s.routes.find(r=>r.ids.some(id=>{const o=family(s,id);return o&&building(o)===building(g[0])}));const candidates=home?[home]:s.routes.filter(r=>!r.locked&&!r.short&&r.kind==='normal');let best:{r:Route;pos:number;cost:number}|null=null;for(const r of candidates){if(r.locked)continue;const before=routeStats(home?r:{...r,road:undefined},s).total;const positions=home?[r.ids.findLastIndex(id=>building(family(s,id)!)===building(g[0]))+1]:Array.from({length:r.ids.length+1},(_,i)=>i).filter(i=>!(i>0&&i<r.ids.length&&building(family(s,r.ids[i-1])!)===building(family(s,r.ids[i])!)));for(const pos of positions){const trial={...r,ids:[...r.ids.slice(0,pos),...ids,...r.ids.slice(pos)]};const t=routeStats(trial,s).total;if(t>limit)continue;const cost=t-before+Math.max(0,t-s.settings.target)*4;if(!best||cost<best.cost)best={r,pos,cost};}}if(best){if(needsReason(s,[best.r.number])&&!reason.trim())throw Error(reasonRequired);best.r.ids.splice(best.pos,0,...ids);ids.forEach(id=>{inserted.push({id,route:best!.r.number});audit(s,id,'route','Unrouted',best!.r.label,reason||'added_late');});}else failed.push(...ids);}let suggestion='';if(failed.length){const f=family(s,failed[0])!;const near=s.routes.filter(r=>!r.locked&&r.kind==='normal').map(r=>({r,st:routeStats(r,s)})).sort((a,b)=>Math.min(...a.st.stops.map(x=>Math.hypot(x.f.lat!-f.lat!,x.f.lon!-f.lon!)))-Math.min(...b.st.stops.map(x=>Math.hypot(x.f.lat!-f.lat!,x.f.lon!-f.lon!))))[0];suggestion=near?`No route has room; the closest, ${near.r.label}, already runs ${duration(near.st.total)}. Add a route and re-plan.`:'No route has room. Add a route and re-plan.';}return {inserted,failed,suggestion};}
export function demo(count=96){const s=demoSeason(count);s.routes=solve(s).routes;return s;}
// D5 / LR-6: what a solve changed, so the change log explains a rerun without storing whole plans.
export function planChanges(before:Route[],after:Route[]){const was=new Map<string,number>(),now=new Map<string,number>();for(const r of before)for(const id of r.ids)was.set(id,r.number);for(const r of after)for(const id of r.ids)now.set(id,r.number);const added=[...now.keys()].filter(id=>!was.has(id)),removed=[...was.keys()].filter(id=>!now.has(id)),moved=[...now.keys()].filter(id=>was.has(id)&&was.get(id)!==now.get(id));return {added,removed,moved};}
// Applies a solve to the season and writes one change-log row: what moved, and under which settings.
// The planner's message after a plan. On the first plan nobody had a route, so it says how many families were routed.
// S01 C3, C10: "spread" wasn't understood, so the message names the shortest route; and it says how many home deliveries
// are still waiting on an address, which the old "322 families routed" left out.
export function planMessage(o:{routes:number;longest:number;shortest?:number;spread:number;unserved:number;outOfArea:number;moved:number;first:boolean;waiting?:number}){const w=o.waiting??0;return [o.unserved?`${plural(o.unserved,'family','families')} could not fit within the hard limit. Add routes first. If needed, extend the delivery window and hard limit in Route timing, up to 8:45 PM.`:`${plural(o.routes,'route','routes')} planned. Longest ${duration(o.longest)}, shortest ${duration(o.shortest??Math.max(0,o.longest-o.spread))}. ${o.first?`${plural(o.moved,'family','families')} routed.`:`${o.moved} ${o.moved===1?'family':'families'} changed route.`}`,w?`${w===1?'1 home delivery isn’t routed yet: it’s':`${w} home deliveries aren’t routed yet: they’re`} waiting on an address in Import.`:'',o.outOfArea?`${o.outOfArea} out-of-area families were left for special delivery or a special route.`:''].filter(Boolean).join(' ');}
export function applySolve(d:Season,result:SolveResult,reason:string){const c=planChanges(d.routes,result.routes);d.routes=result.routes;if(result.routes.some(r=>r.road))d.settings.travelMode='roads';/* Hope's Routes recording: “As few as fit” used to write the draft's team count over the one typed (44 became 28). The route list says what the draft needs. */const routedIds=new Set(d.routes.flatMap(r=>r.ids));d.families.forEach(f=>{if(routedIds.has(f.id)&&['new','verified'].includes(f.status))f.status='routed'});const n=c.added.length+c.removed.length+c.moved.length;const st=d.settings;const count=d.routes.filter(r=>r.kind==='normal').length;const what=n?`${c.added.length} added, ${c.removed.length} removed, ${c.moved.length} moved to another route`:'0 families changed route';audit(d,'Season','route solve',null,`${what} · ${count} routes · ${d.routes.filter(r=>r.short).length} short · limit ${duration(limitOf(d))} · base ${st.base} · parking ${st.parking} · longest ${duration(result.metrics.longest)} · spread ${Math.round(result.metrics.spread)} min`,reason);return c;}
