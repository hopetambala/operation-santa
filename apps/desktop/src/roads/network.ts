// The only input asset is public road topology. Family pins and shortest-path
// caches stay in process memory. Selected legs are saved in the encrypted season.
import * as bundled from './pasadena';
export const previousRoadVersion=bundled.version+'-street-v2';
export const frontageVersion=bundled.version+'-frontage-v3';
export const roadVersion=bundled.version+'-entrances-v4';
export const legacyRoadVersion=(v:string)=>v===bundled.version||v===previousRoadVersion;

export type Point = {lat:number;lon:number;streetHint?:string};
export type RoadLeg = {minutes:number;miles:number;geometry:Point[]};
export type RoadRoute = {provider:string;created:string;key:string;legs:RoadLeg[]};
export interface DirectedRoadProvider {
  version:string;
  costs(points:Point[]):RoadMatrix;
  path(a:Point,b:Point):RoadLeg;
}
export type RoadMatrix = {version:string;keys:string[];minutes:Float64Array;miles:Float64Array};
export const coordinateKey=(p:Point)=>[p.lat,p.lon].join(',')+(p.streetHint?'@'+p.streetHint:'');
type Data={version:string;points:number[];arcs:number[];streetNames?:string[];streetRuns?:number[];entrances?:number[]};

const suffixes:Record<string,string>={
  avenue:'ave',av:'ave',boulevard:'blvd',street:'st',drive:'dr',road:'rd',place:'pl',
  court:'ct',lane:'ln',circle:'cir',terrace:'ter',parkway:'pkwy',highway:'hwy',square:'sq',
  canyon:'cyn',heights:'hts',trail:'trl',crescent:'cres',plaza:'plz'
};
// Compare the street itself. Keep suffixes distinct (Oak St and Oak Ave)
// and use the location to distinguish different sections of the same road.
export function streetHint(street:string){
  const words=street.toLowerCase().replace(/[.']/g,'')
    .replace(/^\s*\d+[a-z]?\s+(?:1\/2\s+)?/,'')
    .replace(/(?:#|,|\b(?:apt|apartment|unit|suite|ste)\b).*$/,'')
    .trim().replace(/^(?:n|s|e|w|north|south|east|west)\s+/,'').split(/\s+/);
  const last=words.length-1;
  if(Object.hasOwn(suffixes,words[last]))words[last]=suffixes[words[last]];
  return words.join('').replace(/[^a-z0-9]/g,'');
}
export function deliveryPoint(f:{lat:number|null;lon:number|null;street:string;geo:string}):Point{
  // A coordinator's manually placed entrance takes precedence over a name.
  const hint=f.geo==='manual'?'':streetHint(f.street);
  return {lat:f.lat!,lon:f.lon!,...(hint?{streetHint:hint}:{})};
}
// Graph distances are decimetres and time is in deciseconds.
type Access={node:number;ds:number;dm:number};
type Snap={point:Point;entrance?:boolean;start:number;end:number;offset:number;depart:Access[];arrive:Access[]};
type Tree={times:Float64Array;metres:Float64Array;parent:Int32Array};

class Heap {
  nodes:number[]=[];
  values:number[]=[];
  add(node:number,value:number){
    let i=this.nodes.length;
    while(i){const p=(i-1)>>1;if(this.values[p]<=value)break;
      this.nodes[i]=this.nodes[p];this.values[i]=this.values[p];i=p;}
    this.nodes[i]=node;this.values[i]=value;
  }
  pop(){
    const first=this.nodes[0],node=this.nodes.pop()!,value=this.values.pop()!;
    if(this.nodes.length){let i=0;
      while(i*2+1<this.nodes.length){let c=i*2+1;
        if(c+1<this.nodes.length&&this.values[c+1]<this.values[c])c++;
        if(value<=this.values[c])break;
        this.nodes[i]=this.nodes[c];this.values[i]=this.values[c];i=c;}
      this.nodes[i]=node;this.values[i]=value;}
    return first;
  }
}
export class RegionalRoads implements DirectedRoadProvider{
  readonly version:string;
  private points:Int32Array;
  private first:Int32Array;
  private arcs:Int32Array;
  private next:Int32Array;
  private cells=new Map<string,number[]>();
  private entrances:Int32Array;
  private entranceCells=new Map<string,number[]>();
  private snaps=new Map<string,Snap>();
  private names:string[];
  private streetNames:string[];
  private streetIds:Uint32Array;
  constructor(data:Data,private readonly cityDriving=false){
    this.version=data.version;this.points=Int32Array.from(data.points);
    this.arcs=Int32Array.from(data.arcs);this.first=new Int32Array(this.points.length/3).fill(-1);
    this.next=new Int32Array(this.arcs.length/4);
    // Non-drivable geometry has its own index and never enters the
    // shortest-path graph. Each row ends with its public entry node.
    this.entrances=Int32Array.from(data.entrances??[]);
    for(let i=0;i<this.entrances.length;i+=5){
      const e=this.entrances;
      const x=Math.floor(e[i+1]/5000),y=Math.floor(e[i]/5000);
      const u=Math.floor(e[i+3]/5000),v=Math.floor(e[i+2]/5000);
      for(let a=Math.min(x,u);a<=Math.max(x,u);a++)
        for(let b=Math.min(y,v);b<=Math.max(y,v);b++)this.index(a,b,i,this.entranceCells);
    }
    this.streetNames=data.streetNames??[];
    this.names=this.streetNames.map(streetHint);
    this.streetIds=new Uint32Array(this.next.length);
    const runs=data.streetRuns??[];
    for(let i=0;i<runs.length;i+=2)this.streetIds.fill(runs[i+1],runs[i],runs[i+2]??this.next.length);
    for(let i=0;i<this.next.length;i++){
      const k=i*4,from=this.arcs[k],to=this.arcs[k+1];
      this.next[i]=this.first[from];this.first[from]=i;
      if(cityDriving){
        // The packed speeds are cruising speeds. Allow for urban signals
        // and junctions on surface streets, with less delay on freeways.
        const dm=this.arcs[k+2],ds=this.arcs[k+3];
        this.arcs[k+3]=Math.round(ds*(dm>ds*35*.44704?1.1:1.25));
      }
      // Index every cell a block crosses. Both ends must be eligible for
      // snapping: never create a shortcut through a restricted junction.
      if(!this.points[from*3+2]||!this.points[to*3+2]||!this.arcs[k+2])continue;
      const [x,y]=this.cell(this.point(from)),[u,v]=this.cell(this.point(to));
      for(let a=Math.min(x,u);a<=Math.max(x,u);a++)
        for(let b=Math.min(y,v);b<=Math.max(y,v);b++)this.index(a,b,i);
    }
    // An eligible vertex can border only restricted segments. Keep those
    // vertices available too. Negative entries distinguish them from arcs.
    for(let i=0;i<this.first.length;i++){
      if(!this.points[i*3+2]||this.first[i]<0)continue;
      const [x,y]=this.cell(this.point(i));this.index(x,y,~i);
    }
  }
  private index(x:number,y:number,entry:number,cells=this.cells){
    const key=x+','+y,bucket=cells.get(key);
    if(bucket)bucket.push(entry);else cells.set(key,[entry]);
  }
  private point(i:number){return {lat:this.points[i*3+1]/1e6,lon:this.points[i*3]/1e6};}
  private cell(p:Point){return [Math.floor(p.lat*200),Math.floor(p.lon*200)];}
  // A pin beside a private spur can be closer to the street behind a
  // fence than to its entrance. Require a close match to the spur itself,
  // closer than any public road, with one public entrance in range.
  private entrance(p:Point,nearest:number){
    const [x,y]=this.cell(p),e=this.entrances;
    let best=-1,limit=Math.min(20,nearest);
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
      for(const k of this.entranceCells.get(i+','+j)??[]){
        const px=(p.lon*1e6-e[k])*.0921,py=(p.lat*1e6-e[k+1])*.1112;
        const dx=(e[k+2]-e[k])*.0921,dy=(e[k+3]-e[k+1])*.1112;
        const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
        const d=Math.hypot(px-t*dx,py-t*dy);
        if(d<limit){limit=d;best=e[k+4];}
        else if(d===limit&&e[k+4]!==best)best=-1;
      }
    }
    if(best<0||!this.points[3*best+2])return -1;
    const q=this.point(best);
    return Math.hypot((p.lon-q.lon)*92100,(p.lat-q.lat)*111200)<300?best:-1;
  }
  private snap(p:Point):Snap{
    const key=coordinateKey(p),known=this.snaps.get(key);if(known)return known;
    const [x,y]=this.cell(p);
    let start=-1,end=-1,offset=0,nearest=300;
    // A building pin may be closer to a rear alley or cross street. Prefer
    // the addressed street only within a short walk of the closest road.
    let named:{start:number;end:number;offset:number;distance:number}|undefined;
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
      for(const entry of this.cells.get(i+','+j)??[]){
        const a=entry<0?~entry:this.arcs[4*entry],b=entry<0?a:this.arcs[4*entry+1];
        const u=this.point(a),v=this.point(b);
        const px=(p.lon-u.lon)*92100,py=(p.lat-u.lat)*111200;
        const dx=(v.lon-u.lon)*92100,dy=(v.lat-u.lat)*111200;
        const lengthSquared=dx*dx+dy*dy;
        const t=lengthSquared===0?0:Math.max(0,Math.min(1,(px*dx+py*dy)/lengthSquared));
        const d=Math.hypot(px-t*dx,py-t*dy);
        const match=p.streetHint&&entry>=0&&this.names[this.streetIds[entry]]===p.streetHint;
        if(d>=nearest&&(!match||d>=(named?.distance??75)))continue;
        const first=t===0?a:t===1?b:Math.min(a,b);
        const last=t===0?a:t===1?b:Math.max(a,b);
        const fraction=first===last?0:a===first?t:1-t;
        if(d<nearest){start=first;end=last;offset=fraction;nearest=d;}
        if(match&&d<(named?.distance??75))named={start:first,end:last,offset:fraction,distance:d};
      }
    }
    if(start<0)throw Error('A delivery pin is more than 300 metres from a mapped public road. Review its location before planning.');
    const entry=p.streetHint?this.entrance(p,nearest):-1;
    if(entry>=0){
      start=end=entry;offset=0;
    }else if(named&&named.distance<=nearest+40){
      start=named.start;end=named.end;offset=named.offset;
    }
    const u=this.point(start),v=this.point(end);
    const snap:Snap={
      point:{lat:u.lat+(v.lat-u.lat)*offset,lon:u.lon+(v.lon-u.lon)*offset},
      start,end,offset,entrance:entry>=0,depart:[],arrive:[]
    };
    if(start===end){
      snap.depart.push({node:start,ds:0,dm:0});snap.arrive=snap.depart;
    }else{
      // Between intersections the two directions are independent. Leave
      // toward the head of an arc and arrive from its tail, paying only
      // the fraction of that block actually travelled.
      for(const from of [start,end]){
        const to=from===start?end:start,t=from===start?offset:1-offset;
        for(let i=this.first[from];i>=0;i=this.next[i]){
          if(this.arcs[4*i+1]!==to)continue;
          const dm=this.arcs[4*i+2],ds=this.arcs[4*i+3];
          snap.depart.push({node:to,dm:dm*(1-t),ds:ds*(1-t)});
          snap.arrive.push({node:from,dm:dm*t,ds:ds*t});
        }
      }
    }
    this.snaps.set(key,snap);return snap;
  }
  // Stream visible public roads into the screen and print canvases without materializing a second graph.
  drawStreets(south:number,north:number,west:number,east:number,draw:(from:Point,to:Point,name:string,metresPerSecond:number)=>void) {
    const minX=west*1e6,maxX=east*1e6,minY=south*1e6,maxY=north*1e6;
    let count=0;
    for(let i=0;i<this.arcs.length;i+=4){
      const a=this.arcs[i]*3,b=this.arcs[i+1]*3;
      const x=this.points[a],y=this.points[a+1],u=this.points[b],v=this.points[b+1];
      if((x<minX&&u<minX)||(x>maxX&&u>maxX)||(y<minY&&v<minY)||(y>maxY&&v>maxY)||(x===u&&y===v))continue;
      draw(this.point(this.arcs[i]),this.point(this.arcs[i+1]),
        this.streetNames[this.streetIds[i/4]]??'',this.arcs[i+2]/Math.max(1,this.arcs[i+3]));
      count++;
    }
    return count;
  }
  private tree(start:Snap,targets:Set<number>):Tree{
    const times=new Float64Array(this.first.length).fill(Infinity),metres=new Float64Array(times.length);
    const parent=new Int32Array(times.length).fill(-1),done=new Uint8Array(times.length),heap=new Heap();
    for(const {node,ds,dm} of start.depart){
      if(ds>=times[node])continue;
      times[node]=ds;metres[node]=dm;heap.add(node,ds);
    }
    while(heap.nodes.length){const at=heap.pop();if(done[at])continue;done[at]=1;
      if(targets.delete(at)&&!targets.size)break;
      for(let i=this.first[at];i>=0;i=this.next[i]){const k=i*4,to=this.arcs[k+1],cost=times[at]+this.arcs[k+3];
        if(cost>=times[to])continue;times[to]=cost;metres[to]=metres[at]+this.arcs[k+2];parent[to]=at;heap.add(to,cost);}
    }
    return {times,metres,parent};
  }
  private finish(t:Tree,from:Snap,to:Snap){
    let ds=Infinity,dm=0,last=-1;
    // Two pins on the same directed segment can connect directly, without
    // first driving to a junction. Against a one-way, use the graph instead.
    if(from.start===to.start&&from.end===to.end){
      const delta=to.offset-from.offset;
      if(!delta)ds=0;
      else for(const exit of from.depart){
        if(exit.node!==(delta>0?from.end:from.start))continue;
        const fraction=delta>0?delta/(1-from.offset):-delta/from.offset;
        if(exit.ds*fraction<ds){ds=exit.ds*fraction;dm=exit.dm*fraction;}
      }
    }
    for(const entry of to.arrive){
      const cost=t.times[entry.node]+entry.ds;
      if(cost<ds){ds=cost;dm=t.metres[entry.node]+entry.dm;last=entry.node;}
    }
    if(!Number.isFinite(ds))throw Error('Two delivery pins have no connected driving route in the regional road data. Review the pins before planning.');
    // Allow time to pull out, turn and approach the next stop. Charge
    // this once per trip leg, tapering below 90 m. Parking is separate.
    const seconds=ds/10+(this.cityDriving?Math.min(30,dm/30):0);
    return {minutes:seconds/60,miles:dm/16093.44,last};
  }
  costs(points:Point[]):RoadMatrix{
    const nodes=points.map(p=>this.snap(p)),n=nodes.length;
    const minutes=new Float64Array(n*n),miles=new Float64Array(n*n);
    const targets=new Set(nodes.flatMap(s=>s.arrive.map(a=>a.node)));
    nodes.forEach((from,i)=>{const t=this.tree(from,new Set(targets));
      nodes.forEach((to,j)=>{
        const leg=this.finish(t,from,to);
        minutes[i*n+j]=leg.minutes;miles[i*n+j]=leg.miles;
      });
    });
    return {version:this.version,keys:points.map(coordinateKey),minutes,miles};
  }
  // A rooftop and the address street can suggest different entrances.
  // Only build the second matrix for a team with conflicting approaches.
  nearestCosts(points:Point[]){
    // Both estimates respect the same single entrance. Vary only the
    // choice between a street-name match and the closest public street.
    const pins=points.map(p=>this.snap(p).entrance?p:{lat:p.lat,lon:p.lon});
    if(!points.some((p,i)=>{
      if(!p.streetHint)return false;
      const named=this.snap(p),nearest=this.snap(pins[i]);
      return named.start!==nearest.start||named.end!==nearest.end||named.offset!==nearest.offset;
    }))return;
    return this.costs(pins);
  }
  path(a:Point,b:Point):RoadLeg{
    const from=this.snap(a),to=this.snap(b);
    const t=this.tree(from,new Set(to.arrive.map(a=>a.node)));
    const {last,minutes,miles}=this.finish(t,from,to);
    const geometry:Point[]=[];
    for(let i=last;i>=0;i=t.parent[i])geometry.push(this.point(i));
    geometry.reverse();
    if(!geometry.length||from.start!==from.end)geometry.unshift(from.point);
    if(last<0||to.start!==to.end)geometry.push(to.point);
    return {minutes,miles,geometry};
  }
}
let graph:RegionalRoads|undefined;
function unpack(encoded:string,width:number){
  const bytes=atob(encoded),values:number[]=[],previous=new Int32Array(width);
  for(let i=0;i<bytes.length;){
    let raw=0,shift=0,c=0;
    do{c=bytes.charCodeAt(i++);raw+=(c&127)*2**shift;shift+=7;}while(c&128);
    const column=values.length%width;previous[column]+=(raw&1)?-(raw+1)/2:raw/2;
    values.push(previous[column]);
  }
  return values;
}
export const roads=()=>graph??=new RegionalRoads({
  version:roadVersion,points:unpack(bundled.points,3),arcs:unpack(bundled.arcs,4),
  streetNames:bundled.streetNames,streetRuns:unpack(bundled.streetRuns,2),entrances:unpack(bundled.entrances,5)
},true);

// The solver worker installs one validated matrix per job. Manual edits use
// the same graph and profile, caching only a bounded number of directed legs.
let active:{matrix:RoadMatrix;index:Map<string,number>}|undefined;
export function installCosts(matrix:RoadMatrix){
  const n=matrix.keys.length;
  if(matrix.version!==roads().version||matrix.minutes.length!==n*n||matrix.miles.length!==n*n||
     !matrix.minutes.every(v=>Number.isFinite(v)&&v>=0)||!matrix.miles.every(v=>Number.isFinite(v)&&v>=0))
    throw Error('Regional driving costs are incomplete or outdated. Plan again.');
  active={matrix,index:new Map(matrix.keys.map((k,i)=>[k,i]))};
}
const legs=new Map<string,RoadLeg>();
export function roadPath(a:Point,b:Point){
  const key=coordinateKey(a)+'>'+coordinateKey(b),known=legs.get(key);if(known)return known;
  const path=roads().path(a,b);if(legs.size>=4096)legs.delete(legs.keys().next().value!);
  legs.set(key,path);return path;
}
export function roadCost(a:Point,b:Point){
  const i=active?.index.get(coordinateKey(a)),j=active?.index.get(coordinateKey(b));
  if(active&&i!==undefined&&j!==undefined){const {matrix}=active,k=i*matrix.keys.length+j;
    return {minutes:matrix.minutes[k],miles:matrix.miles[k]};}
  return roadPath(a,b);
}

export function clearRoadCache(){active=undefined;legs.clear();graph=undefined;}
