// Loaded only in E2E builds (VITE_E2E=1, see `npm run e2e:build`). Never part of a release bundle.
import '@wdio/tauri-plugin';
// Each spec file gets a fresh app, and it should start like a fresh install: WebKit keeps localStorage (recent seasons,
// "four steps seen") per bundle ID across runs, outside OPSANTA_DATA_DIR, so a test app empties it before first render.
try{localStorage.clear();}catch{/* storage blocked: nothing to clear */}
// The plugin cannot patch invoke on Tauri 2.12 (frozen globals); native.ts answers mocked commands from window.__wdio_mocks__.

import {demoSeason} from './model';
import {roads} from './roads/network';

// A fresh, unplanned synthetic season. Rehearse the real worker and UI,
// including a shared building. No sign-up, export or saved itinerary input.
export function plannerSeason(){
  const s=demoSeason(329);
  s.settings.fleet=41;
  s.teams=Array.from({length:41},(_,i)=>({...s.teams[i%s.teams.length],id:'team-'+i,name:'Team '+(i+1),spanish:true}));
  const pins=new Map<string,{lat:number;lon:number;street:string}>();
  roads().drawStreets(34.12,34.19,-118.18,-118.075,(a,b,name,speed)=>{
    if(!name||speed>13)return;
    const key=Math.floor(a.lat*350)+','+Math.floor(a.lon*350);
    if(!pins.has(key))pins.set(key,{...a,street:name});
  });
  const points=[...pins.values()];
  s.families.forEach((f,i)=>{
    const stop=i===328?0:i;
    const pin=points[Math.floor(stop*points.length/328)];
    Object.assign(f,pin,{street:(100+stop)+' '+pin.street,city:'Pasadena, CA',unit:i===328?'B':'',mode:'home',geo:'manual',status:'verified',rudolph:'no',flags:[],access:''});
  });
  return s;
}

// Exercise all three packing batches, one overlap and an Airtable hold.
export function packingSeason(){
 const s=demoSeason(36);
 s.settings.fleet=4;s.settings.shortRoutes=1;
 s.families.forEach((f,i)=>{
  f.status='verified';f.geo='manual';
  f.raw={Priority:String(i%3+1),'Toy Tag':i===1?'checked':'','No Toys':i===2?'checked':'','Special Purchase':i===0||i===3?'checked':''};
  for(const c of f.children)c.state='approved';
 });
 s.families[10].airtableFlags='Possible duplicate';
 return s;
}
