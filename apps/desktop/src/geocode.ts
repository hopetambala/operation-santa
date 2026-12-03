import {type Season,type Family,type GeoHit,byId,clean,zip5} from './model';
import {native,invoke} from './native';
// §10.1: cache first, then the Census batch geocoder, then Nominatim for misses. Only street, city, state and ZIP leave the machine.
type CensusHit={id:string;matched:boolean;exact:boolean;lat:number|null;lon:number|null;matchedAddress:string};
type NomHit={lat:number;lon:number;houseLevel:boolean;displayName:string};
export const queryOf=(f:Family)=>{const [city,state]=splitCity(f.city);return [clean(f.street),city,state,clean(f.zip)].filter(Boolean).join(', ').toLowerCase().replace(/\s+/g,' ');};
export function splitCity(v:string){const i=v.lastIndexOf(',');return i<0?[v.trim(),'CA']:[v.slice(0,i).trim(),v.slice(i+1).trim()||'CA'];}
// LR-10: the only family fields a Census batch row carries. A test fails if anything else is added.
export function censusRow(f:Family){const [city,state]=splitCity(f.city);return {id:f.id,street:clean(f.street),city,state,zip:clean(f.zip)};}
// Lives in model.ts so the review counts can use it. Pickup families are never routed, so their addresses aren't sent.
import {needsGeocode} from './model';
export {needsGeocode};
// Coordinates and delivery coverage are checked separately. A confident hit still needs a valid ZIP.
export function applyHit(f:Family,hit:GeoHit|null){if(f.geo==='manual')return;if(!hit){f.geo='failed';f.suggestion=null;return;}f.geoSource=hit.source;f.geoConfidence=hit.confidence;if(hit.confidence>=.7){f.lat=hit.lat;f.lon=hit.lon;f.suggestion=null;f.geo=zip5(f.zip)?'ok':'review';}else{f.geo='review';f.suggestion={lat:hit.lat,lon:hit.lon,label:hit.label,confidence:hit.confidence};}}
export async function geocodeAll(s:Season,apply:(hits:Record<string,GeoHit|null>)=>void,progress:(msg:string)=>void,signal?:AbortSignal){const todo=s.families.filter(needsGeocode);const result:Record<string,GeoHit|null>={};const misses:Family[]=[];for(const f of todo){const hit=s.geocache[queryOf(f)];if(hit)result[f.id]=hit;else misses.push(f);}if(Object.keys(result).length)apply({...result});if(!misses.length)return {total:todo.length,cached:todo.length,census:0,nominatim:0,failed:0};if(!native)throw Error('Geocoding runs in the desktop app. In this preview, set coordinates by hand.');progress(`Sending ${misses.length} addresses to the US Census geocoder…`);const rows=misses.map(censusRow);const census=await invoke<CensusHit[]>('geocode_census',{rows});const batch:Record<string,GeoHit|null>={};const second:Family[]=[];let found=0;const byCensus=new Map(census.map(h=>[h.id,h]));signal?.throwIfAborted();for(const f of misses){const h=byCensus.get(f.id);if(h?.matched&&h.lat!==null&&h.lon!==null){batch[f.id]={lat:h.lat,lon:h.lon,confidence:h.exact?.95:.75,source:'census',label:h.matchedAddress};found++;}else second.push(f);}apply(batch);let nom=0,failed=0;for(const [i,f] of second.entries()){signal?.throwIfAborted();progress(`Census missed ${second.length}. Trying OpenStreetMap ${i+1} of ${second.length}…`);let hit:GeoHit|null=null;try{const h=await invoke<NomHit|null>('geocode_nominatim',{query:queryOf(f)});if(h){hit={lat:h.lat,lon:h.lon,confidence:h.houseLevel?.7:.4,source:'nominatim',label:h.displayName};nom++;}else failed++;}catch{failed++;}signal?.throwIfAborted();apply({[f.id]:hit});}return {total:todo.length,cached:todo.length-misses.length,census:found,nominatim:nom,failed};}
// The family may have moved, been cancelled or received a manual pin while the provider was working.
export function storeLookupResults(season:Season,queries:Map<string,string>,hits:Record<string,GeoHit|null>){
 const index=byId(season);
 for(const [id,hit] of Object.entries(hits)){
   const family=index.get(id);
   if(!family||!needsGeocode(family))continue;
   const query=queryOf(family);
   if(queries.get(id)!==query)continue;
   if(hit)season.geocache[query]=hit;
   applyHit(family,hit);
 }
}
