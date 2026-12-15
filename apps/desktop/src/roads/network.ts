// The only input asset is public road topology. Family pins and shortest-path
// caches stay in process memory. Selected legs are saved in the encrypted season.
import * as bundled from './pasadena';
export {version as roadVersion} from './pasadena';

export type Point = {lat:number;lon:number};
export type RoadLeg = {minutes:number;miles:number;geometry:Point[]};
export type RoadRoute = {provider:string;created:string;key:string;legs:RoadLeg[]};
export interface DirectedRoadProvider {
  version:string;
  costs(points:Point[]):RoadMatrix;
  path(a:Point,b:Point):RoadLeg;
}
export type RoadMatrix = {version:string;keys:string[];minutes:Float64Array;miles:Float64Array};
export const coordinateKey=(p:Point)=>[p.lat,p.lon].join(',');
type Data={version:string;points:number[];arcs:number[]};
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
  private snaps=new Map<string,number>();
  private trees=new Map<number,Tree>();
  constructor(data:Data){
    this.version=data.version;this.points=Int32Array.from(data.points);
    this.arcs=Int32Array.from(data.arcs);this.first=new Int32Array(this.points.length/3).fill(-1);
    this.next=new Int32Array(this.arcs.length/4);
    for(let i=0;i<this.next.length;i++){const from=this.arcs[i*4];this.next[i]=this.first[from];this.first[from]=i;}
    for(let i=0;i<this.first.length;i++){if(!this.points[i*3+2]||this.first[i]<0)continue;
      const cell=this.cell(this.point(i)),key=cell.join(',');
      const bucket=this.cells.get(key);if(bucket)bucket.push(i);else this.cells.set(key,[i]);}
  }
  private point(i:number){return {lat:this.points[i*3+1]/1e6,lon:this.points[i*3]/1e6};}
  private cell(p:Point){return [Math.floor(p.lat*200),Math.floor(p.lon*200)];}
  private snap(p:Point){
    const key=coordinateKey(p),known=this.snaps.get(key);if(known!==undefined)return known;
    const [x,y]=this.cell(p);let best=-1,distance=300;
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const id of this.cells.get([i,j].join(','))??[]){
      const q=this.point(id),d=Math.hypot((p.lat-q.lat)*111200,(p.lon-q.lon)*92100);
      if(d<distance){best=id;distance=d;}}
    if(best<0)throw Error('A delivery pin is more than 300 metres from a mapped public road. Review its location before planning.');
    this.snaps.set(key,best);return best;
  }
  // Stream visible public roads into the print canvas without materializing a second graph.
  drawStreets(south:number,north:number,west:number,east:number,draw:(from:Point,to:Point)=>void) {
    const minX=west*1e6,maxX=east*1e6,minY=south*1e6,maxY=north*1e6;
    let count=0;
    for(let i=0;i<this.arcs.length;i+=4){
      const a=this.arcs[i]*3,b=this.arcs[i+1]*3;
      const x=this.points[a],y=this.points[a+1],u=this.points[b],v=this.points[b+1];
      if((x<minX&&u<minX)||(x>maxX&&u>maxX)||(y<minY&&v<minY)||(y>maxY&&v>maxY)||(x===u&&y===v))continue;
      draw(this.point(this.arcs[i]),this.point(this.arcs[i+1]));
      count++;
    }
    return count;
  }
  private tree(start:number,targets?:Set<number>):Tree{
    const cached=this.trees.get(start);if(cached)return cached;
    const times=new Float64Array(this.first.length).fill(Infinity),metres=new Float64Array(times.length);
    const parent=new Int32Array(times.length).fill(-1),done=new Uint8Array(times.length),heap=new Heap();
    times[start]=0;heap.add(start,0);
    while(heap.nodes.length){const at=heap.pop();if(done[at])continue;done[at]=1;
      if(targets?.delete(at)&&!targets.size)break;
      for(let i=this.first[at];i>=0;i=this.next[i]){const k=i*4,to=this.arcs[k+1],cost=times[at]+this.arcs[k+3];
        if(cost>=times[to])continue;times[to]=cost;metres[to]=metres[at]+this.arcs[k+2];parent[to]=at;heap.add(to,cost);}
    }
    const tree={times,metres,parent};
    if(!targets){if(this.trees.size>=4)this.trees.delete(this.trees.keys().next().value!);this.trees.set(start,tree);}
    return tree;
  }
  private check(t:Tree,to:number){
    if(!Number.isFinite(t.times[to]))throw Error('Two delivery pins have no connected driving route in the regional road data. Review the pins before planning.');
  }
  costs(points:Point[]):RoadMatrix{
    const nodes=points.map(p=>this.snap(p)),n=nodes.length;
    const minutes=new Float64Array(n*n),miles=new Float64Array(n*n);
    nodes.forEach((from,i)=>{const t=this.tree(from,new Set(nodes));
      nodes.forEach((to,j)=>{this.check(t,to);minutes[i*n+j]=t.times[to]/600;miles[i*n+j]=t.metres[to]/16093.44;});});
    return {version:this.version,keys:points.map(coordinateKey),minutes,miles};
  }
  path(a:Point,b:Point):RoadLeg{
    const from=this.snap(a),to=this.snap(b),t=this.tree(from,new Set([to]));this.check(t,to);
    const geometry:Point[]=[];for(let i=to;i>=0;i=t.parent[i])geometry.push(this.point(i));
    return {minutes:t.times[to]/600,miles:t.metres[to]/16093.44,geometry:geometry.reverse()};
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
export const roads=()=>graph??=new RegionalRoads({version:bundled.version,points:unpack(bundled.points,3),arcs:unpack(bundled.arcs,4)});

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
