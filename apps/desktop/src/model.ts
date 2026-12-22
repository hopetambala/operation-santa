import {rosterErrors} from './roster';
import {coordinateKey,roadCost,roadPath,roadVersion,frontageVersion,legacyRoadVersion,deliveryPoint,type RoadRoute,type Point} from './roads/network';
export type Mode = 'home'|'pickup'|'special';
export type Status = 'new'|'verified'|'routed'|'cancelled';
export const statuses:Status[]=['new','verified','routed','cancelled'];
export type Rsvp = 'none'|'waiting'|'confirmed'|'confirmed_no_kids';
export type Attachment = {id:string;name:string;url:string;airtableId:string;kind:'image'|'pdf'|'docx'|'gdoc'|'other';state:'pending'|'downloaded'|'converted'|'failed'|'unsupported';hash:string;renders:string[];error:string;tries:number};
export type Child = {id:string;name:string;age:string;ageGroup:string;gender:string;first:string;second:string;letter:string;clean:string;translation:string;state:'pending'|'approved'|'flagged'|'do_not_print';files:Attachment[];cleanedBy:string;cleanedAt:string};
export type Family = {id:string;name:string;phone:string;email:string;street:string;unit:string;city:string;zip:string;access:string;accessTranslation:string;additionalTranslation:string;airtableStatus:string;airtableFlags?:string;mode:Mode;status:Status;rsvp:Rsvp;flags:string[];proposals:string[];notes:string;sourceNotes:string;rudolph:string;hardship:string;language:'en'|'es';previous:string;heard:string;additional:string;requests:string;created:string;recordId:string;children:Child[];lat:number|null;lon:number|null;geo:'pending'|'review'|'ok'|'manual'|'failed';geoSource:string;geoConfidence:number;suggestion:{lat:number;lon:number;label:string;confidence:number}|null;missing:boolean;raw:Record<string,string>;overrides:string[];dismissed:string[]};
export type Route = {number:number;label:string;ids:string[];locked:boolean;team:string;kind:'normal'|'special';short?:boolean;pinned:string[];start?:string;road?:RoadRoute};
// backBy: a team that must be home early ("HH:MM", '' for none). S01 H2: some teams can only go out for about two hours.
export type Team = {id:string;name:string;lead:string;phone:string;spanish:boolean;notes:string;backBy:string};
export type Settings = {travelMode?:'roads';year:number;actor:string;depot:string;depotPhone:string;lat:number;lon:number;start:string;end:string;target:number;max:number;fleet:number;shortRoutes:number;fleetMode:'fixed'|'auto';base:number;extra:number;apartment:number;gate:number;toys:number;discount:number;speed:number;circuity:number;parking:number;serviceZips:string;labelFormat:'5163'|'5160';labelAddress:boolean;legSize:number;letterLimit:number;airtableBase:string;airtableTable:string;airtableSync:boolean;helperPackets:boolean;airtableView:string;assignmentSheet:boolean;extraPrints:boolean;proposedFlags:boolean};
export type Change = {id:string;at:string;actor:string;entity:string;field:string;before:string;after:string;reason:string};
export type PrintJob = {id:string;route:number;version:number;at:string;snapshot:string};
export type Batch = {id:string;name:string;hash:string;at:string;added:number;updated:number;missing:number};
export type GeoHit = {lat:number;lon:number;confidence:number;source:string;label:string};
export type Season = {
 packingLead?:string;
 packingNotes?:{childId:string;scope:string;note:string;at:string;actor:string}[];
 production?:import('./production').ProductionOptions;
 sourceRoster?:{id:string;children:string[]}[];
 resolutions?:{id:string;scope:string;note:string;at:string;actor:string}[];
 schema:1;id:string;name:string;demo:boolean;settings:Settings;families:Family[];routes:Route[];teams:Team[];changes:Change[];prints:PrintJob[];imports:Batch[];frozen:boolean;geocache:Record<string,GeoHit>;packet?:{type:'cleanup';path:string;base:Record<string,{clean:string;state:string}>};purgedAt?:string};
// Pasadena Jaycees’ Operation Santa FAQ, “Where is Santa’s delivery range?”
const defaultServiceZips = '91001, 91006, 91007, 91011, 91012, 91020, 91021, 91024, 91025, 91030, 91066, 91077, 91101, 91103, 91104, 91105, 91106, 91107, 91108, 91775, 91776, 91778';
export const defaults:Settings = {year:2026,actor:'Coordinator',depot:'150 N Madison Ave, Pasadena, CA 91101',depotPhone:'',lat:34.148518524641,lon:-118.138339182749,start:'16:30',end:'20:30',target:195,max:225,fleet:8,shortRoutes:0,fleetMode:'fixed',base:12,extra:0,apartment:0,gate:0,toys:0,discount:0,speed:18,circuity:1.35,parking:4,serviceZips:defaultServiceZips,labelFormat:'5163',labelAddress:true,legSize:9,letterLimit:1500,airtableBase:'',airtableTable:'',airtableSync:false,helperPackets:false,airtableView:'Mail Merge Dev',assignmentSheet:false,extraPrints:false,proposedFlags:false};
// Settings ▸ Advanced (Hope, 2026-11-05): features that could be useful but are unproven stay in the app, off by default. With a switch off, its buttons aren't rendered.
// Proposed flags (S01, Dec 3): Airtable carries the corrected flags, so guessing them from notes and asking a person to
// confirm 200+ families is off by default. With it off, proposals are still read at import but never shown or counted.
export const features=(s:Season)=>({airtableSync:!!s.settings.airtableSync,helperPackets:!!s.settings.helperPackets,assignmentSheet:!!s.settings.assignmentSheet,extraPrints:!!s.settings.extraPrints,proposedFlags:!!s.settings.proposedFlags});
export const flagList = ['spanish_speaker','extra_toys','adopt_a_family','do_not_share_with_volunteers','duplicate_address_ok','eaton_impacted','paper_letter','include_out_of_area','leave_off_routes'];
export const reasons = ['cancelled_by_family','no_response','duplicate','moved_to_pickup','address_fix','added_late','rebalanced','other'];
export const uid=()=>crypto.randomUUID();
export function emptySeason():Season{return {schema:1,id:uid(),name:'Operation Santa 2026',demo:false,settings:{...defaults},families:[],routes:[],teams:[],changes:[],prints:[],imports:[],frozen:false,geocache:{}}}
// The family sheet asks before Esc, the X or Cancel throws away an edit (children and letters included).
export const familyChanged=(start:Family,now:Family)=>JSON.stringify(start)!==JSON.stringify(now);
export const blankFamily=(id:string):Family=>({id,name:'',phone:'',email:'',street:'',unit:'',city:'Pasadena, CA',zip:'',access:'',accessTranslation:'',additionalTranslation:'',airtableStatus:'',airtableFlags:'',mode:'home',status:'new',rsvp:'none',flags:[],proposals:[],notes:'',sourceNotes:'',rudolph:'prefer_not',hardship:'',language:'en',previous:'',heard:'',additional:'',requests:'',created:new Date().toISOString(),recordId:'',children:[],lat:null,lon:null,geo:'pending',geoSource:'',geoConfidence:0,suggestion:null,missing:false,raw:{},overrides:[],dismissed:[]});
export const blankChild=(id:string):Child=>({id,name:'',age:'',ageGroup:'',gender:'',first:'',second:'',letter:'',clean:'',translation:'',state:'pending',files:[],cleanedBy:'',cleanedAt:''});
// Fills fields added after a season file was first written, so older files keep opening.
export function migrate(s:Season):Season{const legacy=s as Season&{scenarios?:unknown;dispatch?:unknown;sweep?:unknown;contacts?:unknown;outreach?:unknown};for(const k of ['scenarios','dispatch','sweep','contacts','outreach'] as const)delete legacy[k];const base=emptySeason();for(const k of Object.keys(base) as (keyof Season)[])if(s[k]===undefined&&k!=='packet'&&k!=='purgedAt')(s as unknown as Record<string,unknown>)[k]=base[k];// A season saved before the Advanced switches existed, with an Airtable base already set up, was using Sync: keep it on.
if(s.settings&&s.settings.airtableSync===undefined&&s.settings.airtableBase)s.settings.airtableSync=true;
// Pickup is the family's own form answer now, never a proposal (Nov 30), so a waiting "Move to pickup" can't be accepted by Accept all.
for(const f of s.families??[])if(f.proposals?.includes('mode:pickup'))f.proposals=f.proposals.filter(p=>p!=='mode:pickup');const {kidsPerBag: _kidsPerBag, labelStart: _labelStart, serviceCities: _serviceCities, serviceBuffer: _serviceBuffer, ...saved} =
  (s.settings ?? {}) as Partial<Settings> & {kidsPerBag?:number;labelStart?:number;serviceCities?:string;serviceBuffer?:number};
s.settings={...defaults,...saved};
// Only repair an unused default. Saved itineraries and printed routes must
// keep their original depot until the coordinator chooses to change it.
if(!s.frozen&&!s.routes.length&&!s.prints.length&&s.settings.depot===defaults.depot&&
   saved.lat===34.1478&&saved.lon===-118.1445){
  s.settings.lat=defaults.lat;
  s.settings.lon=defaults.lon;
}
s.teams=s.teams.map(t=>{const {seats:_,...rest}=t as Team&{seats?:number};return {...rest,notes:t.notes??'',backBy:t.backBy??''}});s.routes=s.routes.map(r=>({...r,pinned:r.pinned||[],kind:r.kind==='normal'?'normal':r.kind?'special':'normal'}));s.families=s.families.map(f=>{const legacy=f as Family&{uploads?:string[]};const next={...blankFamily(f.id),...f};next.children=f.children.map(c=>{const old=c as Child&{uploads?:string[]};const child={...blankChild(c.id),...c};if(old.uploads){child.files=old.uploads.map((u,i)=>attachmentFrom(`${c.id}-legacy${i}`,u,u,''));delete (child as Child&{uploads?:string[]}).uploads}return child});delete legacy.uploads;const st=next.status as string;if(st==='delivered'||st==='missed')next.status=s.routes.some(r=>r.ids.includes(next.id))?'routed':'verified';return next});return s;}
// Route swatches. Hex stays for canvas and PDF fills, which cannot resolve a CSS variable.
// Screens use routeColor(), which points at --tk-dlite-semantic-color-route-N. model.test.ts locks the two together.
export const colors=['#1f6b5c','#a64f1d','#3a5aa0','#8f3f6e','#6b6118','#24697a','#6a4a99','#a23a33','#4a6b25','#4d5a66'];
export const routeColor=(i:number)=>`var(--tk-dlite-semantic-color-route-${(i%colors.length)+1})`;
export function clean(v:unknown):string {const s=String(v??'').trim().replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[“”]/g,'"').replace(/[‘’]/g,"'");return /^(none|null|undefined|n\/a|out of area)$/i.test(s)?'':s;}
export const placeholder=/(^|[\s,])(none|null|undefined|n\/a)([\s,]|$)/i;
export function attachmentFrom(id:string,name:string,url:string,airtableId:string):Attachment{return {id,name,url,airtableId,kind:kindOf(name,url),state:'pending',hash:'',renders:[],error:'',tries:0}}
export function kindOf(name:string,url:string):Attachment['kind']{const n=`${name} ${url}`.toLowerCase();if(/docs\.google\.com|drive\.google\.com|\.gdoc\b/.test(n))return 'gdoc';if(/\.(jpe?g|png|heic|heif|webp|gif)\b/.test(n))return 'image';if(/\.pdf\b/.test(n))return 'pdf';if(/\.docx?\b/.test(n))return 'docx';if(!/^https?:/.test(url))return 'other';return /airtableusercontent|airtable\.com/.test(n)?'image':'other';}
export function addressLines(f:Pick<Family,'street'|'unit'|'city'|'zip'>){const unit=clean(f.unit);return [clean(f.street).replace(/\s+/g,' '),unit&&(/^(apt|unit|ste|suite|#|spc|space|bldg)/i.test(unit)?unit:`Unit ${unit}`),[clean(f.city),clean(f.zip)].filter(Boolean).join(' ')].filter(Boolean);}
export const address=(f:Pick<Family,'street'|'unit'|'city'|'zip'>)=>addressLines(f).join(', ');
// Address review's "Open in Google Maps" in the browser preview; the desktop app builds the same URL in Rust (main.rs map_url).
export const mapSearchUrl=(address:string)=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
export const navAddress=(f:Pick<Family,'street'|'city'|'zip'>)=>[clean(f.street),clean(f.city),clean(f.zip)].filter(Boolean).join(', ');
export function zip5(zip:string) {
  return /^(\d{5})(?:-\d{4})?$/.exec(String(zip??'').trim())?.[1];
}
export const building=(f:Pick<Family,'street'|'city'|'zip'>)=>`${f.street} ${f.city.split(',')[0]} ${zip5(f.zip) ?? f.zip}`.toLowerCase().replace(/\b(avenue|ave|street|st|boulevard|blvd|drive|dr|road|rd|place|pl|court|ct|lane|ln)\b/g,m=>m.slice(0,2)).replace(/[^a-z0-9]/g,'');
export const phoneDisplay=(p:string)=>{const d=p.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:clean(p);};
export const letterOf=(c:Child)=>c.state==='approved'?c.clean:c.letter;
export const held=(f:Family)=>f.flags.includes('do_not_share_with_volunteers');
// The team sets Airtable Status to "Issue, Investigating" while it sorts a family out (the same kids on two forms, say). Routing leaves it alone; printing its route waits for a re-import (RELEASE-UX-PLAN item 9).
export const onHold=(f:Pick<Family,'airtableStatus'>)=>/^issue,\s*investigating$/i.test((f.airtableStatus??'').trim());
// Hope (Dec 14 real-data run): one family the team is still sorting out in Airtable blocked its whole route from printing.
// Now a family is "not ready in Airtable" while its Status is "Issue, Investigating" or its Flags field (Address problem,
// Maybe out of area, Possible duplicate, Home visit or pick-up?, No longer available) has anything in it. It comes in and
// stays listed with that reason, but no route or pickup packet takes it until Airtable clears it and the team imports again;
// then it goes on as added late. airtableFlags is optional: seasons saved before it existed have none.
export const airtableFlagList=(f:Pick<Family,'airtableFlags'>)=>(f.airtableFlags??'').split(',').map(x=>x.trim()).filter(Boolean);
export const notReady=(f:Pick<Family,'airtableStatus'|'airtableFlags'>)=>onHold(f)||airtableFlagList(f).length>0;
export const notReadyReason=(f:Pick<Family,'airtableStatus'|'airtableFlags'>)=>[airtableFlagList(f).join(', '),onHold(f)?'Status “Issue, Investigating”':''].filter(Boolean).join(' · ');
export const notReadyText=(f:Pick<Family,'airtableStatus'|'airtableFlags'>)=>`Not ready in Airtable: ${notReadyReason(f)}`;
// A home family the planner may put on a route.
export const routeReady=(f:Family)=>eligible(f)&&!notReady(f);
const index=new WeakMap<Family[],Map<string,Family>>();
export function byId(s:Season){let m=index.get(s.families);if(!m||m.size!==s.families.length){m=new Map(s.families.map(f=>[f.id,f]));index.set(s.families,m)}return m;}
export const family=(s:Season,id:string)=>byId(s).get(id);
export const routeOf=(s:Season,id:string)=>s.routes.find(r=>r.ids.includes(id));
export const eligible=(f:Family)=>f.mode==='home'&&f.status!=='cancelled';
export function distance(a:{lat:number;lon:number},b:{lat:number;lon:number}){const rad=Math.PI/180;const x=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;return 3958.8*2*Math.atan2(Math.sqrt(x),Math.sqrt(Math.max(0,1-x)));}
export function leg(a:{lat:number;lon:number},b:{lat:number;lon:number},s:Settings,park=true){
  if(s.travelMode==='roads'){const cost=roadCost(a,b);return {miles:cost.miles,min:cost.minutes+(park?s.parking:0)};}
  const miles=distance(a,b)*s.circuity;
  return {miles,min:miles/s.speed*60+(park?s.parking:0)};
}
// D2: the planned minutes per family at the door, averaged over home deliveries, so the committee can compare it with 2025's flat 10.
export function averageStop(s:Season){const homes=s.families.filter(eligible);return homes.length?homes.reduce((a,f)=>a+service(f,s.settings),0)/homes.length:0;}
export function service(f:Family,s:Settings,repeat=false){return Math.max(5,Math.min(25,s.base+s.extra*Math.max(0,f.children.length-1)+(f.unit?s.apartment:0)+(f.access?s.gate:0)+(f.flags.includes('extra_toys')?s.toys:0)-(repeat?s.discount:0)));}
export const mins=(t:string)=>{const [h,m]=t.split(':').map(Number);return h*60+m};
export const clock=(m:number)=>new Date(2026,11,24,0,Math.round(m)).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
// Round first: rounding only the minutes turned 179.6 into "2h 60m".
export const duration=(n:number)=>{const m=Math.round(n);return `${Math.floor(m/60)}h ${m%60}m`;};
// Screens use sentence case; nothing in CSS capitalizes words (RELEASE-UX-PLAN item 10).
export const sentence=(t:string)=>t?t[0].toUpperCase()+t.slice(1):t;
export const plural=(n:number,one:string,many=`${one}s`)=>`${n} ${n===1?one:many}`;
// The 2026 delivery window opens at 4:30. Teams can drive and park
// beforehand. A subsequent trip never incurs the same wait again.
export const firstVisitDelay=(st:Settings,start=mins(st.start))=>
  st.year===2026 ? Math.max(0,mins('16:30')-start) : 0;
export const startOf=(r:Route,s:Season)=>r.start||s.settings.start;
// A second trip starts after the last return. Save the proposed time on
// assignment so editing another trip never silently changes printed times.
export function nextTrip(s: Season, r: Route, team: string) {
  const others = s.routes.filter(x => team && x.team === team && x.number !== r.number && x.ids.length);
  if (!others.length) return;
  const last = Math.ceil(Math.max(...others.map(x => routeStats(x, s).finish)));
  if (!Number.isFinite(last) || last >= 24 * 60) return;
  return Math.max(last, mins(s.settings.start));
}
export function assignTeam(s: Season, r: Route, team: string, reason: string) {
  if (needsReason(s, [r.number]) && !reason.trim()) throw Error(reasonRequired);
  const name = (id: string) => s.teams.find(t => t.id === id)?.name || 'none';
  const next = nextTrip(s, r, team);
  if (next !== undefined && next > mins(startOf(r, s))) {
    const time = [Math.floor(next / 60), next % 60].map(n => String(n).padStart(2, '0')).join(':');
    audit(s, r.label, 'start time', startOf(r, s), time, reason);
    r.start = time;
  }
  audit(s, r.label, 'team', name(r.team), name(team), reason);
  r.team = team;
}
function stopSuffix(index:number):string {
  let suffix = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    suffix = String.fromCharCode(97 + (n - 1) % 26) + suffix;
  }
  return suffix;
}

function itinerary(r:Route,s:Season){
  const points:Point[]=[{lat:s.settings.lat,lon:s.settings.lon}];
  let previous='';
  for(const id of r.ids){
    const f=family(s,id);if(!f)continue;
    const key=building(f);if(key===previous)continue;previous=key;
    if(f.lat===null||f.lon===null)throw Error('Review the missing delivery pin before planning.');
    points.push(deliveryPoint(f));
  }
  if(points.length>1)points.push(points[0]);
  return points;
}
function roadKey(points:Point[]){return points.map(coordinateKey).join('>');}
// Keep unchanged routes in saved seasons reproducible until their next replan.
function matchesItinerary(road:RoadRoute,points:Point[]){
  if(road.provider===roadVersion||road.provider===frontageVersion)return road.key===roadKey(points);
  return legacyRoadVersion(road.provider)&&road.key===points.map(p=>[p.lat,p.lon].join(',')).join('>');
}
export function retainRoadRoute(r:Route,s:Season){
  if(s.settings.travelMode!=='roads')return;
  const points=itinerary(r,s);
  if(r.road&&matchesItinerary(r.road,points))return;
  r.road={key:roadKey(points),provider:roadVersion,created:new Date().toISOString(),legs:points.slice(1).map((p,i)=>roadPath(points[i],p))};
}
export function currentRoadRoute(r:Route,s:Season){
  if(!r.road||s.settings.travelMode!=='roads')return;
  try{if(matchesItinerary(r.road,itinerary(r,s)))return r.road;}catch{/* pin awaits review */}
}
// The map connects the saved street geometry to each door. The driveway
// connectors are visual only and do not change the saved driving costs.
export function roadLine(r:Route,s:Season):Point[]|undefined{
  const road=currentRoadRoute(r,s);if(!road)return;
  const points=itinerary(r,s);
  return road.legs.flatMap((l,i)=>[points[i],...l.geometry,points[i+1]]);
}
export function routeStats(r:Route,season:Season) {
  const st = season.settings;
  const families = r.ids.map(id => family(season,id)).filter((f):f is Family => !!f);
  const buildings = new Map<string,{number:number;count:number;visited:number}>();
  for (const f of families) {
    const key = building(f);
    const stop = buildings.get(key);
    if (stop) stop.count++;
    else buildings.set(key,{number:buildings.size+1,count:1,visited:0});
  }

  const retained=currentRoadRoute(r,season);let legIndex=0;
  let roadError='';
  const tripTo=(a:Point,b:Point,park=true)=>{
    const saved=retained?.legs[legIndex++];
    if(saved)return {miles:saved.miles,min:saved.minutes+(park?st.parking:0)};
    try{return leg(a,b,st,park);}catch(e){
      roadError=e instanceof Error?e.message:'Regional driving costs are unavailable.';
      return {miles:Infinity,min:Infinity};
    }
  };
  let prev = {lat:st.lat,lon:st.lon};
  let previousBuilding = '';
  let drive = 0, work = 0, miles = 0, longLeg = 0, parking = 0, betweenDoors = 0;
  const start = mins(startOf(r,season));
  let waiting = 0;
  const stops = families.map(f => {
    const key = building(f);
    const stop = buildings.get(key)!;
    const points = f.lat!==null&&f.lon!==null ? deliveryPoint(f) : {lat:f.lat ?? prev.lat,lon:f.lon ?? prev.lon};
    const trip = previousBuilding===key ? {min:.5,miles:0} : tripTo(prev,points);
    if(previousBuilding===key)betweenDoors+=trip.min;else parking+=st.parking;
    drive += trip.min;
    miles += trip.miles;
    longLeg = Math.max(longLeg,trip.miles);
    if(!previousBuilding)waiting=Math.max(0,firstVisitDelay(st,start)-drive);
    const eta = start+drive+waiting+work;
    const firstAtBuilding = stop.visited===0;
    const svc = service(f,st,!firstAtBuilding);
    const stopLabel = String(stop.number)+(stop.count>1 ? stopSuffix(stop.visited) : '');
    stop.visited++;
    work += svc;
    previousBuilding = key;
    if(firstAtBuilding||st.travelMode!=='roads')prev = points;
    return {f,eta,svc,legMiles:trip.miles,stopLabel,firstAtBuilding};
  });
  if (stops.length) {
    const back = tripTo(prev,st,false);
    drive += back.min;
    miles += back.miles;
  }
  return {
    roadError,stops,places:buildings.size,drive,driving:Math.max(0,drive-parking-betweenDoors),parking,betweenDoors,work,miles,longLeg,waiting,total:drive+waiting+work,finish:start+drive+waiting+work,
    kids:families.reduce((n,f)=>n+f.children.length,0),
  };
}
// Keep the primary ID for matching. Never copy free text from the optional column into a volunteer handout.
export function paperEntryId(f:Pick<Family,'id'|'raw'>){
  const column=Object.keys(f.raw??{}).find(k=>k.trim().toLowerCase()==='entry id (no prefix)');
  const value=column?String(f.raw[column]).trim():'';
  if(/^\d+$/.test(value))return value;
  // Older exports omit the formula column. Preserve leading zeros and already-short IDs.
  return f.id.replace(/^26(\d{3,4})$/,'$1');
}
// CSV, workbook and Airtable imports all preserve this optional column in raw.
export function notesForSanta(f:Family){
  const column=Object.keys(f.raw??{}).find(k=>k.trim().toLowerCase()==='notes for santa');
  return column?String(f.raw[column]??'').trim():'';
}
// Only the fields that appear on paper. A change to any of them makes the route's packet stale.
export function printed(f:Family){const number=paperEntryId(f);return {id:f.id,entryId:number===f.id?undefined:number,name:f.name,phone:f.phone,address:addressLines(f),access:f.access,accessTranslation:f.accessTranslation,additionalTranslation:f.additionalTranslation,flags:f.flags,rudolph:f.rudolph,hardship:f.hardship,additional:f.additional,requests:f.requests,held:held(f),children:f.children.map(c=>({name:c.name,age:c.age,gender:c.gender,first:c.first,second:c.second,held:c.state==='do_not_print',text:letterOf(c),translation:c.translation,renders:c.files.flatMap(a=>a.renders)}))};}
// Every setting that reaches a packet: the stop and travel times behind each ETA, the North Pole on the cover and map, the phone links and the labels. A change to one makes every printed route stale and, after printing, asks for a reason.
export const paperSettings:(keyof Settings)[]=['base','extra','apartment','gate','toys','discount','speed','circuity','parking','depot','depotPhone','lat','lon','legSize','labelFormat','labelAddress'];
function printedStops(r:Route,s:Season) {
  const {stops}=routeStats(r,s);
  // Letters say "Route 3 · Stop 5" (no "of 16"), so a cancellation only touches the letters whose stop number moved.
  // The stop count is on the cover and route sheet, which every replacement reprints anyway.
  return stops.map(({f,stopLabel})=>({...printed(f),notesForSanta:notesForSanta(f)||undefined,stop:stopLabel}));
}
function roadPaper(r:Route,s:Season){
  const road=currentRoadRoute(r,s);if(!road)return;
  return {provider:road.provider,key:road.key,legs:road.legs};
}
export function snapshot(r:Route,s:Season){const t=s.teams.find(t=>t.id===r.team);return JSON.stringify({route:{number:r.number,label:r.label,ids:r.ids,start:startOf(r,s),openingDelay:firstVisitDelay(s.settings,mins(startOf(r,s)))||undefined,road:roadPaper(r,s)},team:t?{name:t.name,lead:t.lead,phone:t.phone}:null,settings:Object.fromEntries(paperSettings.map(k=>[k,s.settings[k]])),families:printedStops(r,s)});}
const oldStops=(snap:string)=>snap.replace(/("stop":"[^"]*?) of \d+"/g,'$1"');
// The stop each family had on the route's last printed packet, so toy sorting can tell when a label's stop number moved.
export function printedStopLabels(r:Route,s:Season){const last=s.prints.filter(p=>p.route===r.number).at(-1);if(!last)return null;try{const old=JSON.parse(oldStops(last.snapshot)) as {families?:{id:string;stop:string}[]};return new Map((old.families??[]).map(f=>[f.id,f.stop]));}catch{return new Map<string,string>();}}
// Ignore the retired capacity setting when comparing historical print jobs.
function comparableSnapshot(snapshot:string){
  const text=oldStops(snapshot);
  if(!text.includes('"kidsPerBag"'))return text;
  try{
    const old=JSON.parse(text);
    if(old.settings)delete old.settings.kidsPerBag;
    return JSON.stringify(old);
  }catch{return text;}
}
export function printState(r:Route,s:Season){const jobs=s.prints.filter(p=>p.route===r.number);const last=jobs.at(-1);return !last?'Not printed':comparableSnapshot(last.snapshot)===snapshot(r,s)?'Up to date':'Needs reprint';}
export type Diff = {added:string[];removed:string[];moved:string[];changed:{id:string;fields:string[]}[];team:boolean;route:boolean};
export function diffSincePrint(r:Route,s:Season):Diff|null{const last=s.prints.filter(p=>p.route===r.number).at(-1);if(!last)return null;let old:{route:{ids:string[]};team:unknown;families:ReturnType<typeof printedStops>};try{old=JSON.parse(oldStops(last.snapshot))}catch{return null}if(!old.route)return {added:r.ids,removed:[],moved:[],changed:[],team:true,route:true};const now=JSON.parse(snapshot(r,s));const before=old.route.ids,after=r.ids;const added=after.filter(id=>!before.includes(id)),removed=before.filter(id=>!after.includes(id));const kept=after.filter(id=>before.includes(id));const oldOrder=before.filter(id=>kept.includes(id));const moved=kept.filter((id,i)=>oldOrder[i]!==id);const changed=now.families.filter((f:ReturnType<typeof printedStops>[number])=>before.includes(f.id)).map((f:ReturnType<typeof printedStops>[number])=>{const o=old.families.find(x=>x.id===f.id);const fields=o?([...new Set([...Object.keys(o),...Object.keys(f)])] as (keyof typeof f)[]).filter(k=>JSON.stringify(f[k])!==JSON.stringify(o[k])):['all'];return {id:f.id,fields}}).filter((x:{fields:string[]})=>x.fields.length);return {added,removed,moved,changed,team:JSON.stringify(now.team)!==JSON.stringify(old.team),route:JSON.stringify(now.route)!==JSON.stringify(old.route)};}
const contact=/(\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})|([\w.+-]+@[\w-]+\.[\w.]+)|(https?:\/\/|www\.)/i;
// The translation prints under the letter, so a phone number in it needs a look too (RELEASE-UX-PLAN item 1). It is
// written in Airtable and can't be cleaned in the app, so the warning says where to fix it.
export const TRANSLATION_CONTACT='English translation contains a phone number, email, or link (fix it in Airtable, then import again)';
// A child who sent no letter and no drawing. Hope, Nov 30: print a neutral line, don't block, and keep the family off
// Coordinator holds. A letter that came in and was emptied in the app is not this: that child did write, so it still needs a look.
export const noLetter=(c:Child)=>!c.letter.trim()&&!c.clean.trim()&&!c.translation?.trim()&&!c.files.length;
// Families with something kept from volunteers: the Coordinator holds PDF.
export const coordinatorHolds=(s:Season)=>s.families.filter(f=>f.status!=='cancelled'&&(held(f)||f.children.some(c=>c.state==='do_not_print'&&!noLetter(c))));
export function letterChecks(c:Child,limit:number){const t=letterOf(c);const out:string[]=[];if(contact.test(t))out.push('contains a phone number, email, or link');if(contact.test(c.translation??''))out.push(TRANSLATION_CONTACT);if(t.length>limit)out.push(`is over ${limit} characters`);if(!t.trim()&&!c.files.length&&!noLetter(c))out.push('is empty');return out;}
// Phase 3 (Hope, 2026-11-05): letters are cleaned outside the app, so the import is trusted. A letter needs a look only when it has a warning, an upload that failed or can't be shown, or someone flagged it, and until someone says it looks good. Every other letter prints as imported.
// What the Letters screen says under "Needs a look" (RELEASE-UX-PLAN item 8).
export function lookReasons(c:Child,limit:number){const out=[...letterChecks(c,limit)];if(c.state==='flagged')out.unshift(c.cleanedBy?`Flagged by ${c.cleanedBy}`:'Flagged');if(c.files.some(a=>a.state==='failed'))out.push('Upload failed');if(c.files.some(a=>a.state==='unsupported'))out.push('Upload can’t be shown');return out;}
// "Looks good" approves the cleaned letter, not the translation, so a contact in the translation keeps blocking until Airtable is fixed.
export function needsLook(c:Child,limit:number){if(c.state==='do_not_print')return false;if(contact.test(c.translation??''))return true;if(c.state==='approved')return !c.clean.trim()&&!c.files.length&&!noLetter(c);return c.state==='flagged'||letterChecks(c,limit).length>0||c.files.some(a=>a.state==='failed'||a.state==='unsupported');}
export type RepairPage='Families'|'Address review'|'Route planner'|'Letter review';
export function familyChecks(f:Family,s:Season){const repairs=new Map<string,RepairPage>();const warnings:string[]=[];if(f.status==='cancelled')repairs.set(`#${f.id}: cancelled family is still routed.`,'Route planner');if(f.mode==='pickup')repairs.set(`#${f.id}: pickup family is still routed.`,'Route planner');if(!zip5(f.zip))repairs.set(`#${f.id}: add a valid ZIP code to the address.`,'Address review');
else if(!addressReady(f))repairs.set(`#${f.id}: review the address.`,'Address review');if([f.name,...addressLines(f),f.access].some(x=>placeholder.test(x)))repairs.set(`#${f.id}: placeholder text in the address or name.`,'Families');if(f.status!=='verified'&&f.status!=='routed')warnings.push(`#${f.id}: family is not verified.`);if(f.missing)warnings.push(`#${f.id}: missing from the latest import.`);if(held(f))return {errors:[...repairs.keys()],warnings,repairs};// One line per family for letters to look at (UI review): "child 1's letter" for one, "2 letters" for more.
  const looks=f.children.map((c,i)=>needsLook(c,s.settings.letterLimit)?i:-1).filter(i=>i>=0);if(looks.length===1)repairs.set(`#${f.id}: child ${looks[0]+1}'s letter needs a look.`,'Letter review');else if(looks.length>1)repairs.set(`#${f.id}: ${looks.length} letters need a look.`,'Letter review');
  f.children.forEach((c,i)=>{const who=`child ${i+1}`;if(c.state==='do_not_print')return;if(!letterOf(c).trim()&&!c.files.length&&!noLetter(c))repairs.set(`#${f.id}: ${who}'s letter is empty and has no upload.`,'Letter review');for(const a of c.files){if(a.state==='pending'||a.state==='downloaded')repairs.set(`#${f.id}: ${who}'s upload is still downloading.`,'Letter review');if(a.state==='failed')repairs.set(`#${f.id}: ${who}'s upload failed to download (${a.error||'retry or skip it in Letter review'}).`,'Letter review');}// A letter still to look at already says so above; warn here only about one someone has looked at.
   if(!needsLook(c,s.settings.letterLimit)&&(contact.test(letterOf(c))||contact.test(c.translation??'')))warnings.push(`#${f.id}: ${who}'s letter contains a phone number, email, or link.`);});const chars=f.children.reduce((n,c)=>n+letterOf(c).length+(c.translation?.length??0),0),images=f.children.reduce((n,c)=>n+c.files.reduce((m,a)=>m+a.renders.length,0),0);if(1+chars/2600+images/2>3)warnings.push(`#${f.id}: letters likely run past 3 pages.`);return {errors:[...repairs.keys()],warnings,repairs};}
// Pickup never requires a delivery address. Preview and print must agree on who is ready.
export function pickupErrors(f:Family,s:Season){
  if(notReady(f))return [`#${f.id}: ${notReadyText(f)}`];
  return familyChecks({...f,mode:'home',geo:'manual',lat:0,lon:0},s).errors.filter(e=>!/address|placeholder/.test(e));
}
export type RouteCheck={errors:string[];warnings:string[];repairs:Map<string,RepairPage>};
// Built once per checkRoutes call. The old per-stop scan walked every other route's families and re-ran building() each time: 255ms to check all routes of a 740-family / 50-route season, and the Print center paid that again on every local re-render (257ms).
function buildingOwners(s:Season){const owners=new Map<string,Set<number>>();for(const r of s.routes)for(const id of r.ids){const f=family(s,id);if(!f)continue;const b=building(f);let set=owners.get(b);if(!set){set=new Set();owners.set(b,set);}set.add(r.number);}return owners;}
export const NO_TEAM='No team yet. The cover prints blank lines to write the team on.';
export function overtime(r:Route,s:Season,stats=routeStats(r,s)){
  return Math.max(0,Math.ceil(Math.max(stats.total-s.settings.max,stats.finish-mins(s.settings.end)+15)-1e-6));
}

// Check the actual proposed routes. A complete saved season cannot stand
// in for an incomplete worker result or a truncated set of print packets.
export function dispatchRosterErrors(s:Season){
  const errors=rosterErrors(s);
  const ids=new Set<string>();
  for(const f of s.families){
    if(f.status==='cancelled'||notReady(f))continue;
    const id=paperEntryId(f);
    if(ids.has(id))errors.push('Two families share Entry ID '+id+'. Correct the duplicate ID before printing.');
    ids.add(id);
  }
  return errors;
}

export function assignmentErrors(s:Season,routes:Route[]){
  const errors:string[]=[];
  errors.push(...dispatchRosterErrors(s));
  const seen=new Set<string>(),numbers=new Set<number>();
  const owners=new Map<string,number>();
  for(const r of routes){
    if(numbers.has(r.number))errors.push('Duplicate route number '+r.number+'.');
    numbers.add(r.number);
    for(const id of r.ids){
      const f=family(s,id);
      if(!f){errors.push('Unknown family #'+id+' on '+r.label+'.');continue;}
      if(seen.has(id))errors.push('Family #'+id+' appears more than once.');
      seen.add(id);
      const key=building(f);
      if(owners.has(key)&&owners.get(key)!==r.number)
        errors.push('Family #'+id+' shares a building split across routes. Unlock the building’s route and plan again.');
      owners.set(key,r.number);
    }
  }
  return errors;
}
function checksWith(r:Route,s:Season,owners:Map<string,Set<number>>,statsOf=(route:Route)=>routeStats(route,s)):RouteCheck{const repairs=new Map<string,RepairPage>();const warnings:string[]=[];const st=s.settings;const stats=statsOf(r);if(stats.roadError)repairs.set(stats.roadError,'Address review');else if(st.travelMode==='roads'&&r.ids.length&&!currentRoadRoute(r,s))repairs.set('Plan routes again to update the driving map before printing.','Route planner');const team=s.teams.find(t=>t.id===r.team);/* Hope (Dec 11): a coordinator can write a team on the packet in marker, so a missing team is a note, not a print blocker. */if(!team&&r.ids.length)warnings.push(NO_TEAM);if(!r.ids.length)repairs.set('Route has no stops.','Route planner');
if(team && r.ids.length) {
  for(const other of s.routes){
    if(other.number===r.number || other.team!==team.id || !other.ids.length)continue;
    if(mins(startOf(r,s)) < statsOf(other).finish && stats.finish > mins(startOf(other,s)))
      repairs.set(`${team.name} also has ${other.label} at this time. Change the start time or choose another team.`,'Route planner');
  }
}
// A shared street access point is plausible for different buildings on
// the same property. Ask the coordinator to check it without blocking print.
if(st.travelMode==='roads'&&!stats.roadError){
  let previous='';
  for(const stop of stats.stops){
    if(!stop.firstAtBuilding)continue;
    const label=stop.stopLabel.replace(/[a-z]+$/i,'');
    if(previous&&stop.legMiles===0)warnings.push(`Stops ${previous} and ${label} share a road access point. Check both pins before dispatch.`);
    previous=label;
  }
}
if(stats.stops.some(({f,firstAtBuilding},i)=>!firstAtBuilding&&building(f)!==building(stats.stops[i-1].f)))repairs.set('Re-sequence the route to keep families at the same building together.','Route planner');const late=overtime(r,s,stats);
if(late)warnings.push(`Route runs ${late} min over the planned limit. Expected back at ${clock(stats.finish)}.`);
if(team?.backBy&&stats.finish>mins(team.backBy))repairs.set(`${team.name} must be back by ${clock(mins(team.backBy))}, but this route gets back at ${clock(stats.finish)}. Choose another team, or move stops off this route.`,'Route planner');else if(!late&&stats.total>st.target)warnings.push(`Route runs ${Math.round(stats.total-st.target)} min over the target.`);if(r.kind==='normal'&&!r.short&&r.ids.length&&r.ids.length<6)warnings.push('Fewer than 6 stops: candidate to merge.');if(stats.longLeg>3)warnings.push(`A ${stats.longLeg.toFixed(1)} mi leg: likely outlier.`);for(const {f} of stats.stops){const c=familyChecks(f,s);for(const [message,page] of c.repairs)repairs.set(message,page);warnings.push(...c.warnings);if(notReady(f))repairs.set(`#${f.id}: ${notReadyText(f)}. Take it off this route, or clear it in Airtable and import again.`,'Route planner');if(r.kind==='normal'&&f.mode==='home'&&outOfArea(f,st))repairs.set(`#${f.id}: outside the service area. Review the ZIP or move the family to a special route.`,'Address review');if(f.flags.includes('spanish_speaker')&&team&&!team.spanish)warnings.push(`#${f.id}: Spanish-speaking family on a team without a Spanish speaker.`);const who=owners.get(building(f));if(who&&who.size>1)repairs.set(`#${f.id}: building is split across routes.`,'Route planner');}return {errors:[...repairs.keys()],warnings:[...new Set(warnings)],repairs};}
export function checkRoutes(s:Season,routes:Route[]){const owners=buildingOwners(s);
  const times=new Map<Route,ReturnType<typeof routeStats>>();
  const statsOf=(r:Route)=>{
    if(!times.has(r))times.set(r,routeStats(r,s));
    return times.get(r)!;
  };
  const out=new Map<number,RouteCheck>();
  for(const r of routes)out.set(r.number,checksWith(r,s,owners,statsOf));
  return out;
}
export function checks(r:Route,s:Season){return checksWith(r,s,buildingOwners(s));}
export const issues=(r:Route,s:Season)=>checks(r,s).errors;
export function seasonWarnings(s:Season){
  const out:string[]=[];
  const trips=s.routes.filter(r=>r.kind==='normal'&&r.ids.length).map(r=>({r,stats:routeStats(r,s)}));
  const totals=trips.filter(({r})=>!r.short).map(({stats})=>stats.total);
  const late=trips.map(({r,stats})=>overtime(r,s,stats)).filter(Boolean);
  if(late.length)out.push(`${plural(late.length,'route')} over the planned limit by up to ${Math.max(...late)} min.`);
  if(!totals.length)return out;
  const avg=totals.reduce((sum,t)=>sum+t,0)/totals.length;
  const longShorts=trips.filter(({r,stats})=>r.short&&stats.total>avg*.65);
  if(longShorts.length)out.push(`${plural(longShorts.length,'short route')} above the half-length goal. Check ${longShorts.map(({r})=>r.label).join(', ')}.`);
  const spread=Math.max(...totals)-Math.min(...totals);
  if(spread>45)out.push(`The longest route takes ${Math.round(spread)} min more than the shortest (aim for 45 or less), so some teams finish much later than others.`);
  return out;
}
export function audit(s:Season,entity:string,field:string,before:unknown,after:unknown,reason=''){s.changes.unshift({id:uid(),at:new Date().toISOString(),actor:s.settings.actor,entity,field,before:typeof before==='string'?before:JSON.stringify(before),after:typeof after==='string'?after:JSON.stringify(after),reason});}
// A confirmation covers only this family's current children and destination.
// Changed children, a new destination or a changed gift invalidate the note.
export function resolutionScope(f:Family,status:string){
  return JSON.stringify([status,f.mode,f.children.map(c=>[c.id,c.name,c.age,c.first,c.second])]);
}
export function saveResolution(s:Season,f:Family,status:string,note:string){
  if(!note.trim())return;
  const scope=resolutionScope(f,status);
  s.resolutions=[...(s.resolutions??[]).filter(r=>r.id!==f.id),
    {id:f.id,scope,note:note.trim(),at:new Date().toISOString(),actor:s.settings.actor}];
  audit(s,f.id,'gift resolution',null,status,note.trim());
}
// One change_log row per changed field, so the log stays readable and small.
export function auditFamily(s:Season,old:Family|null,next:Family,reason:string,what='edit'){
  if(old?.status!==next.status){
    s.resolutions=s.resolutions?.filter(r=>r.id!==next.id);
    if(next.status==='cancelled')saveResolution(s,next,'cancelled',reason);
  }
  if(!old){audit(s,next.id,`${what}: created`,null,{name:next.name,address:address(next),children:next.children.length},reason);return;}for(const k of Object.keys(next) as (keyof Family)[]){if(k==='raw'||k==='overrides')continue;const a=JSON.stringify(old[k]),b=JSON.stringify(next[k]);if(a!==b)audit(s,next.id,`${what}: ${k}`,k==='children'?`${old.children.length} children`:old[k],k==='children'?`${next.children.length} children (letters/choices updated)`:next[k],reason);}}
// R-CHG-2 and Hope's 2026-11-05 decision: ask for a reason only when the change touches a route whose packet has been printed. Freezing alone doesn't ask, and the pickup packet (saved as route 0) is not a route print.
export function needsReason(s:Season,routes:number[]){return routes.some(n=>n>0&&s.prints.some(p=>p.route===n));}
export const routesOf=(s:Season,ids:Iterable<string>)=>[...new Set([...ids].map(id=>routeOf(s,id)?.number).filter((n):n is number=>n!==undefined))];
// Settings reach paper through the packet snapshot (start time, depot, street address on labels): only routes whose snapshot changes are touched.
export function settingsRoutes(s:Season,next:Settings){const after={...s,settings:next};return s.routes.filter(r=>snapshot(r,s)!==snapshot(r,after)).map(r=>r.number);}
// A family that is cancelled or moved off home delivery leaves its route, whichever screen changed it, so a printed route shows
// Needs reprint and its team gets a call (build review B1: only the family dialog did this). A special route keeps special deliveries.
export function leaveRoute(s:Season,f:Family,reason:string){const r=s.routes.find(r=>r.ids.includes(f.id));if(!r)return;if(f.status!=='cancelled'&&!notReady(f)&&(f.mode==='home'||(f.mode==='special'&&r.kind==='special')))return;r.ids=r.ids.filter(id=>id!==f.id);r.pinned=r.pinned.filter(id=>id!==f.id);audit(s,f.id,'route',r.label,'Unrouted',reason);}
// Routes with families that have never printed. The pickup packet is route 0, so it never counts.
export const routesNotPrinted=(s:Season)=>s.routes.filter(r=>r.ids.length&&!s.prints.some(p=>p.route===r.number)).length;
// A setting changed as it is typed (the planner's team count): one change-log line from the first value to the last, however many keystrokes.
export function auditSetting<K extends keyof Settings>(s:Season,key:K,value:Settings[K]){const last=s.changes[0];const text=(v:unknown)=>typeof v==='string'?v:JSON.stringify(v);if(last&&last.entity==='Settings'&&last.field===key&&last.actor===s.settings.actor&&!last.reason&&Date.now()-Date.parse(last.at)<300000){last.after=text(value);last.at=new Date().toISOString();if(last.after===last.before)s.changes.shift();}else if(text(s.settings[key])!==text(value))audit(s,'Settings',key,s.settings[key],value);s.settings[key]=value;}
// A converted drawing whose copy is missing from this computer: queue its link again and forget the copy.
export function downloadAgain(s:Season,familyId:string,childId:string,fileId:string){const a=s.families.find(f=>f.id===familyId)?.children.find(c=>c.id===childId)?.files.find(a=>a.id===fileId);if(!a)return false;a.state='pending';a.renders=[];a.hash='';a.error='';return true;}
export const reasonRequired='This route has been printed, so a reason is required.';
export function serviceZipCodes(st:Settings) {
  return st.serviceZips.trim().split(/[,\s]+/).filter(Boolean);
}
export function inArea(f:Pick<Family,'zip'>,st:Settings):boolean|null {
  const zip = zip5(f.zip);
  return zip ? serviceZipCodes(st).includes(zip) : null;
}
export const addressReady = (f:Family) =>
  (f.geo==='ok'||f.geo==='manual') && f.lat!==null && f.lon!==null && zip5(f.zip)!==undefined;
export const outOfArea=(f:Family,st:Settings)=>inArea(f,st)===false&&!f.flags.includes('include_out_of_area');
export const needsGeocode=(f:Family)=>f.status!=='cancelled'&&f.mode!=='pickup'&&(f.geo==='pending'||f.geo==='failed')&&!!clean(f.street);
// Address review's queue: families whose address a person still has to confirm. Pickup families need none.
// Leave off routes (Hope, Dec 3): an address a coordinator can't fix leaves this queue but stays unrouted (unrouted().leftOff).
// Not ready in Airtable: the team fixes it there (an address problem is one of its flags), so it waits on its own tab instead.
export const reviewQueue=(s:Season)=>s.families.filter(f=>f.status!=='cancelled'&&f.mode!=='pickup'&&!addressReady(f)&&!f.flags.includes('leave_off_routes')&&!notReady(f));
// S01 B5: Import's lists count different things (families, duplicate groups, addresses). One place names each.
export function reviewCounts(s:Season){const queue=reviewQueue(s);const dups=duplicates(s);const away=s.families.filter(f=>f.status!=='cancelled'&&f.mode==='home'&&outOfArea(f,s.settings)&&!notReady(f));const props=features(s).proposedFlags?s.families.filter(f=>f.proposals.length&&f.status!=='cancelled'):[];const ids=new Set([...queue,...away,...props,...dups.flat()].map(f=>f.id));return {addresses:queue.length,dupGroups:dups.length,dupFamilies:dups.reduce((n,g)=>n+g.length,0),outOfArea:away.length,proposals:props.length,families:ids.size,lookup:s.families.filter(needsGeocode).length,notReady:s.families.filter(f=>f.status!=='cancelled'&&notReady(f)).length};}
// LR-4: every eligible home family that is on no route, sorted into exactly one reason. Not ready in Airtable comes first:
// nothing in the app routes it until Airtable clears it.
export function unrouted(s:Season){const on=new Set(s.routes.flatMap(r=>r.ids));const all=s.families.filter(f=>eligible(f)&&!on.has(f.id));const outOfArea_:Family[]=[],needsAddress:Family[]=[],noRoom:Family[]=[],leftOff:Family[]=[],notReady_:Family[]=[];for(const f of all){if(notReady(f))notReady_.push(f);else if(outOfArea(f,s.settings))outOfArea_.push(f);else if(!addressReady(f))(f.flags.includes('leave_off_routes')?leftOff:needsAddress).push(f);else noRoom.push(f);}return {all,noRoom,needsAddress,outOfArea:outOfArea_,leftOff,notReady:notReady_};}
// The step bar's Routes count: families Routes can place now. Those waiting on an address are Import's work (RELEASE-UX-PLAN item 4).
export const routable=(s:Season)=>unrouted(s).all.filter(f=>addressReady(f)&&!notReady(f)).length;
// Short words for the Families table (RELEASE-UX-PLAN item 7).
const flagWords:Record<string,string>={spanish_speaker:'Spanish',extra_toys:'Extra toys',adopt_a_family:'Adopt',do_not_share_with_volunteers:'Held',duplicate_address_ok:'Same address OK',eaton_impacted:'Eaton',paper_letter:'Paper letter',include_out_of_area:'Out of area OK',leave_off_routes:'Off routes'};
export const flagLabel=(flag:string)=>flagWords[flag]??sentence(flag.replaceAll('_',' '));
// S01 rows 4–5: "Check pin" read as a ZIP-code problem. The Families table now says why a person needs to look, in the
// words Address review uses, and a pickup family (never routed) needs no pin at all.
export const geoLabel=(f:Pick<Family,'geo'|'geoConfidence'|'zip'|'mode'>)=>f.mode==='pickup'?'Not needed (pickup)':(f.geo==='ok'||f.geo==='manual')?(zip5(f.zip)?'On the map':'Needs a ZIP code'):f.geo==='pending'?'Not looked up yet':reviewReason(f);
// S01 B6: what an uncertain address is missing, so the person checking it knows what to look for.
export function addressProblems(f:Pick<Family,'street'|'city'|'zip'>){const out:string[]=[];const street=clean(f.street);if(!street)out.push('no street');else if(!/^\d/.test(street))out.push('no house number');if(!clean(f.city))out.push('no city');if(!clean(f.zip))out.push('no ZIP code');else if(!zip5(f.zip))out.push('a ZIP code that isn’t 5 digits');return out;}
// S01 H3: what the volunteer lead looks at when matching a team to a route: where it is, Spanish-speaking families,
// Rudolph Route families and children.
export function routeFacts(r:Route,s:Season){const fams=r.ids.map(id=>family(s,id)).filter((f):f is Family=>!!f);const tally=new Map<string,number>();for(const f of fams){const k=clean(f.city).split(',')[0];if(k)tally.set(k,(tally.get(k)||0)+1);}const cities=[...tally].sort((a,b)=>b[1]-a[1]).map(([c])=>c);const zips=[...new Set(fams.map(f=>zip5(f.zip)).filter(Boolean))].sort();return {area:[cities.slice(0,2).join(' & '),zips.slice(0,3).join(', ')+(zips.length>3?'…':'')].filter(Boolean).join(' · '),spanish:fams.filter(f=>f.flags.includes('spanish_speaker')).length,rudolph:fams.filter(f=>f.rudolph==='yes').length,children:fams.reduce((n,f)=>n+f.children.length,0)};}
// S01 C4: the timing every route is planned with, in one line above the routes.
export const timingSummary=(st:Settings)=>`Teams leave at ${clock(mins(st.start))} and aim to return by ${clock(mins(st.end)-15)}. Allow ${st.base} min per family and ${st.parking} min to park per building.`;
// U3: why an address is in Address review, in words (was "review · demo 95%": the geocoder's state, source and score).
// A good pin on an address with no valid ZIP still blocks the family; the queue used to call it "Pin OK" (Nov 28 run).
export const reviewReason=(f:Pick<Family,'geo'|'geoConfidence'>&{zip?:string})=>(f.geo==='ok'||f.geo==='manual')&&f.zip!==undefined&&!zip5(f.zip)?'Needs a ZIP code':f.geo==='review'?(f.geoConfidence&&f.geoConfidence<0.7?`Map wasn't sure (${Math.round(f.geoConfidence*100)}%)`:"Map wasn't sure"):f.geo==='failed'?'No match found':f.geo==='pending'?'New since last import':'Pin OK';
// U3: one plain label per Airtable column in the import preview. The form has two "Number of Children" columns.
const CHILD_PARTS:Record<string,string>={'Name':'name','Age':'age','Age Grouping':'age group','Gender':'gender','First Choice':'1st choice','Second Choice':'2nd choice','Letter to Santa':'letter','Letter to Santa (Spanish to English translation)':'letter translation','Upload Letter to Santa':'drawing'};
export const fieldLabel=(k:string)=>{if(/^Number of Children/.test(k))return 'Number of children';const c=/^Child #(\d+): (.+)$/.exec(k);if(c)return `Child ${c[1]}: ${CHILD_PARTS[c[2]]??c[2].toLowerCase()}`;return sentence(k.toLowerCase());};
export function duplicates(s:Season){const groups=new Map<string,Family[]>();for(const f of s.families){if(f.status==='cancelled'||!f.street)continue;const k=`${building(f)}|${f.unit.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(apt|unit|ste)/,'')}`;groups.set(k,[...(groups.get(k)||[]),f]);}return [...groups.values()].filter(g=>g.length>1&&!g.every(f=>f.flags.includes('duplicate_address_ok')));}
export function nextManualId(s:Season){let n=90001;const ids=new Set(s.families.map(f=>f.id));while(ids.has(String(n)))n++;return String(n);}
export function moveGroup(s:Season,id:string,to:number,reason:string){
  const f=family(s,id);
  if(!f)throw Error('Family not found.');
  if(notReady(f))throw Error(`#${f.id}: ${notReadyText(f)}. Clear it in Airtable and import again before it goes on a route.`);
  const from=routeOf(s,id),target=s.routes.find(r=>r.number===to);
  if(!target)throw Error('Choose a route.');
  if(from===target)return;
  if(from?.locked||target.locked)throw Error('Unlock both routes before moving stops.');
  const key=building(f);
  const same=(id:string)=>{const other=family(s,id);return !!other&&building(other)===key;};
  const owner=s.routes.find(r=>r!==from&&r!==target&&r.ids.some(same));
  if(owner)throw Error('This building already has a stop on '+owner.label+'. Add the family there.');
  const ids=from?from.ids.filter(same):[id];
  if(from&&ids.some(x=>from.pinned.includes(x)))throw Error('Unpin this building before moving it.');
  if(needsReason(s,[from?.number??-1,to])&&!reason.trim())throw Error(reasonRequired);
  // The first manual assignment after import must pick up the other
  // eligible units, including arrivals at an existing building.
  const routed=new Set(s.routes.flatMap(r=>r.ids));
  for(const other of s.families){
    if(other.id!==id&&!routed.has(other.id)&&routeReady(other)&&addressReady(other)&&
      (target.kind==='special'||!outOfArea(other,s.settings))&&building(other)===key)ids.push(other.id);
  }
  if(from)from.ids=from.ids.filter(x=>!ids.includes(x));
  const last=target.ids.findLastIndex(same);
  target.ids.splice(last<0?target.ids.length:last+1,0,...ids);
  audit(s,ids.join(', '),'route',from?from.label:'Unrouted',target.label,reason);
}
// Moves a whole building block one position earlier (-1) or later (+1) inside its route.
export function shiftStop(s:Season,id:string,dir:-1|1,reason:string){const r=routeOf(s,id);const f=family(s,id);if(!r||!f)throw Error('Stop not found.');if(r.locked)throw Error('Unlock the route before reordering.');if(needsReason(s,[r.number])&&!reason.trim())throw Error(reasonRequired);const blocks:string[][]=[];for(const x of r.ids){const o=family(s,x);const last=blocks.at(-1);if(last&&o&&building(family(s,last[0])!)===building(o))last.push(x);else blocks.push([x]);}const i=blocks.findIndex(b=>b.includes(id));const j=i+dir;if(j<0||j>=blocks.length)return;[blocks[i],blocks[j]]=[blocks[j],blocks[i]];const before=r.ids.join(',');r.ids=blocks.flat();audit(s,r.label,'stop order',before,r.ids.join(','),reason);}
export function removeStop(s:Season,id:string,reason:string){const r=routeOf(s,id);if(!r)return;
const f=family(s,id);
if(f&&routeReady(f)&&addressReady(f)&&!outOfArea(f,s.settings))throw Error('Move this building to another route to keep every eligible family assigned.');
if(r.locked)throw Error('Unlock the route first.');if(needsReason(s,[r.number])&&!reason.trim())throw Error(reasonRequired);r.ids=r.ids.filter(x=>x!==id);r.pinned=r.pinned.filter(x=>x!==id);audit(s,id,'route',r.label,'Unrouted',reason);}
export function demoSeason(count=96):Season{const s=emptySeason();s.demo=true;s.name='Operation Santa 2026';s.settings.depotPhone='(626) 555-0150';const names=['Rivera','Bennett','Santos','Park','Williams','Flores','Morgan','Chen','Reyes','Brooks','Patel','Garcia','Robinson','Torres','Kim','Ellis'];const streets=['Maple','Oak','Cedar','Juniper','Holly','Magnolia','Walnut','Rose'];const kidNames=['Alex','Sam','Taylor','Charlie'];for(let i=0;i<count;i++){const group=Math.floor(i/3);const angle=group*2.39996;const radius=.007+((group*17)%37)/1000;const kids=1+i%4;const f:Family={...blankFamily(String(26001+i)),name:`${names[i%names.length]} ${String.fromCharCode(65+Math.floor(i/names.length))}`,phone:'(626) 555-0100',email:`family${i+1}@example.invalid`,street:`${100+group*12} ${streets[group%8]} Ave`,unit:i%3?String(100+i%3):'',city:i%13===0?'Altadena, CA':'Pasadena, CA',zip:'91101',access:i%5===0?'Demo gate: 1234':'',mode:i%17===0?'pickup':'home',rsvp:i%17===0?'waiting':'none',status:i%11===0?'new':'verified',flags:i%7===0?['spanish_speaker']:i%9===0?['extra_toys']:[],sourceNotes:'Synthetic record. Not a real household.',rudolph:i%3===0?'yes':'no',hardship:i%10===0?'Eaton fire: able to participate':'',lat:defaults.lat+Math.sin(angle)*radius,lon:defaults.lon+Math.cos(angle)*radius*1.2,geo:i%19===0?'review':'ok',geoSource:'demo',geoConfidence:.95,children:Array.from({length:kids},(_,j)=>({...blankChild(`${26001+i}-${j+1}`),name:`${kidNames[j]} ${String.fromCharCode(65+i%26)}.`,age:String(4+(i+j)%10),first:['Books','Art supplies','Science kit','Building blocks'][(i+j)%4],second:'Board game',letter:i%9===0?'Dear Santa, I would love something to create and share with my family. You can call my mom at (626) 555-0100. Thank you!':'Dear Santa, I would love something to create and share with my family. Thank you for visiting us!',clean:'Dear Santa, I would love something to create and share with my family. Thank you for visiting us!',state:i%9===0?'pending':'approved'}))};s.families.push(f);}s.teams=Array.from({length:8},(_,i)=>({id:`team-${i+1}`,name:`Team ${i+1}`,lead:['Jamie','Casey','Drew','Robin','Jess','Avery','Cameron','Riley'][i],phone:'(626) 555-0100',spanish:i%3===0,notes:'',backBy:''}));return s;}
// R-MRG-6: block on errors before rendering anything.
// {season:true} is for printing every route at once: it also refuses while home families are left off every route (LR-4),
// so nobody prints the season's packets with families silently missing. Single routes and replacement pages still print.
// Route sheets tell teams to call the North Pole; with no number set, nothing prints (build review 3).
export const NO_PHONE='No North Pole phone is set, so packets print without the number teams call. Add it in Settings.';
export const leftOffNote=(fs:Family[])=>`${fs.length} ${fs.length===1?'family was':'families were'} left off routes in Address review (${fs.map(f=>`#${f.id}`).join(', ')}). They get no packet. To route them, use Put back in Address review on Routes.`;
// Holds outside the plan are listed separately. A stale route still containing a hold must be corrected.
export const notReadyNote=(fs:Family[])=>`Not ready in Airtable, so not printed: ${fs.map(f=>`#${f.id} (${notReadyReason(f)})`).join('; ')}. Fix in Airtable, then import again.`;
export function printCheck(routes:Route[],s:Season,o:{season?:boolean;audit?:Map<number,RouteCheck>}={}){const errors:string[]=[],warnings:string[]=[];const repairPages=new Set<RepairPage>();if(o.season){
  const invalid=assignmentErrors(s,routes);
  if(invalid.length){errors.push(...invalid);repairPages.add('Route planner');}
  s={...s,routes};
  const u=unrouted(s);/* Dec 11 real-data run: "Leave off routes" is the coordinator's own choice in Address review, so it is said, not
   blocked on; before, it greyed out Print all routes for the rest of the season. */if(u.leftOff.length)warnings.push(leftOffNote(u.leftOff));const waiting=s.families.filter(f=>f.status!=='cancelled'&&notReady(f));if(waiting.length)warnings.push(notReadyNote(waiting));const blocking=u.all.length-u.leftOff.length-u.notReady.length;if(blocking){repairPages.add('Route planner');if(u.needsAddress.length||u.outOfArea.length)repairPages.add('Address review');const n=(k:number,one:string,many:string)=>`${k} ${k===1?one:many}`;errors.push(`${n(blocking,'home delivery has','home deliveries have')} no route: ${[u.noRoom.length&&`${u.noRoom.length} ready to route`,u.needsAddress.length&&n(u.needsAddress.length,'needs an address','need an address'),u.outOfArea.length&&n(u.outOfArea.length,'is out of area','are out of area')].filter(Boolean).join(', ')}. Resolve these deliveries and plan again before printing all routes.`);}}if(routes.length&&!s.settings.depotPhone.trim())warnings.push(NO_PHONE);const audited=o.audit??checkRoutes(s,routes);for(const r of routes){const c=audited.get(r.number)!;for(const page of c.repairs.values())repairPages.add(page);errors.push(...c.errors.map(e=>`${r.label}: ${e}`));warnings.push(...c.warnings.map(w=>`${r.label}: ${w}`));}return {errors,warnings,repairPages};}
