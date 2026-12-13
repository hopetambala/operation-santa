import {addressReady,building,eligible,outOfArea,type Season} from '../model';
import {coordinateKey,roads,type Point} from './network';

export function prepareRoadCosts(s:Season){
  const points=new Map<string,Point>();
  const add=(p:Point)=>points.set(coordinateKey(p),{lat:p.lat,lon:p.lon});
  add(s.settings);
  const fixed=new Set(s.routes.filter(r=>r.locked||r.kind!=='normal').flatMap(r=>r.ids));
  const groups=new Map<string,typeof s.families>();
  for(const f of s.families){
    if(!addressReady(f))continue;
    if(fixed.has(f.id)){add(f as Point);continue;}
    if(!eligible(f)||outOfArea(f,s.settings))continue;
    const key=building(f),group=groups.get(key);if(group)group.push(f);else groups.set(key,[f]);
  }
  for(const group of groups.values()){
    group.sort((a,b)=>a.unit.localeCompare(b.unit,undefined,{numeric:true})||a.id.localeCompare(b.id));
    add(group[0] as Point);
  }
  return roads().costs([...points.values()]);
}
