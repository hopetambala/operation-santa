// First-run and returning-user helpers (ONBOARDING-AND-ENVIRONMENTS-PLAN.md §4). Pure, so they're unit tested.
import {type Season,reviewCounts,unrouted as unroutedOf,plural} from './model';

// ── Recent seasons ────────────────────────────────────────────────────────────────────────────────────────────────
// The welcome window lists the seasons opened on this computer, newest first, like Xcode's and Obsidian's. Only the
// path and the season's name are kept, in this app's own webview storage (one per bundle ID, so Dev and the real app
// never share a list). Opening a recent season still goes through the season's passphrase or the keychain.
export type Recent={path:string;name:string;openedAt:number};
export const RECENTS_KEY='opsanta.recents';
const MAX_RECENTS=6;
export function addRecent(list:Recent[],r:Recent):Recent[]{return [r,...list.filter(x=>x.path!==r.path)].slice(0,MAX_RECENTS);}
export function forgetRecent(list:Recent[],path:string):Recent[]{return list.filter(x=>x.path!==path);}
export function parseRecents(raw:string|null):Recent[]{
  try{const v=JSON.parse(raw??'[]');return Array.isArray(v)?v.filter((x):x is Recent=>typeof x?.path==='string'&&typeof x?.name==='string'&&typeof x?.openedAt==='number').slice(0,MAX_RECENTS):[];}catch{return [];}
}
// localStorage can throw (blocked storage) or be empty; the welcome window works without it.
export function loadRecents():Recent[]{try{return parseRecents(localStorage.getItem(RECENTS_KEY));}catch{return [];}}
export function storeRecents(list:Recent[]){try{localStorage.setItem(RECENTS_KEY,JSON.stringify(list));}catch{/* the list is a convenience */}}
export const fileName=(path:string)=>path.split(/[\\/]/).pop()??path;
export const folderOf=(path:string)=>{const parts=path.split(/[\\/]/);parts.pop();const home=parts.slice(0,3).join('/');return (/^\/Users\/[^/]+$/.test(home)?'~'+parts.slice(3).map(p=>'/'+p).join(''):parts.join('/'))||'/';};

// ── Synced folders ────────────────────────────────────────────────────────────────────────────────────────────────
// A season file is a live encrypted database that the app locks and rewrites in place after every save. A folder that
// a sync service copies between computers can hand an older copy back or show it on two computers at once, so the app
// warns before saving a season there (Obsidian gives the same advice for vaults). Returns the service's name, or null.
export function syncedFolder(path:string):string|null{
  const p=path.replace(/\\/g,'/');
  if(/\/Library\/Mobile Documents\//.test(p))return 'iCloud Drive';
  const cloud=p.match(/\/Library\/CloudStorage\/([A-Za-z]+)/);
  if(cloud)return ({Dropbox:'Dropbox',OneDrive:'OneDrive',GoogleDrive:'Google Drive',Box:'Box'} as Record<string,string>)[cloud[1]]??'a cloud storage service';
  if(/\/(Dropbox|OneDrive[^/]*|Google Drive|My Drive|Box)\//i.test(p))return p.match(/\/(Dropbox|OneDrive|Google Drive|My Drive|Box)/i)![1].replace(/My Drive/i,'Google Drive');
  return null;
}

// ── The three steps ────────────────────────────────────────────────────────────────────────────────────────────────
// A step is done when it has had work and none is left. "Nothing to check" in an empty season isn't done.
// unrouted counts every home delivery on no route, and waiting the ones among them still waiting on an address (S01 C10:
// the step said "0 without a route" while 4 home deliveries waited). printed counts route prints, not the pickup packet.
export type StepCounts={giftIssues?:number;pickups?:number;families:number;importWork:number;addresses?:number;routes:number;unrouted:number;waiting?:number;children:number;pendingLetters:number;printed:number;stale:number;printBlockers:number;unprinted:number};
export function stepsDone(c:StepCounts){
  return {
    Import:c.families>0&&c.importWork===0,
    Routes:c.routes>0&&c.unrouted===0,
    // Every letter looked at, every route printed and up to date. One route blocked by an Airtable hold used to leave
    // "All printed" ✓ (Nov 28 run).
    'Mail merge':!c.giftIssues&&!c.printBlockers&&c.unrouted===0&&c.children>0&&c.pendingLetters===0&&c.printed>0&&c.stale===0&&c.unprinted===0,
  };
}
// What each step has left (RELEASE-UX-PLAN item 4). Before the first print, Mail merge counts what blocks printing, the same
// number as Mail merge's check; after it, the routes to reprint.
export function stepWork(c:StepCounts){
  return {
    // When addresses are all that's left, say so in the same words as Families and Routes ("5 addresses to confirm").
    Import:c.importWork&&c.importWork===c.addresses?`${c.importWork} ${c.importWork===1?'address':'addresses'} to confirm`:`${c.importWork} ${c.importWork===1?'family':'families'} to check`,
    // Families only waiting on Import are Import's work: don't count them twice. No check mark until they're routed (stepsDone).
    Routes:c.unrouted&&c.unrouted===(c.waiting??0)?(c.routes?`${c.routes} ${c.routes===1?'route':'routes'}`:'Plan routes'):`${plural(c.unrouted,'family','families')} without a route`,
    // Letters to look at are this step's own work, so they count first. U3: otherwise, before the first print, it waits on
    // steps 1–2 instead of re-counting their work as its own blockers.
    'Mail merge':!c.families&&!c.routes?'Toy categories available':!c.routes&&c.pickups?`${c.pickups} pickup ${c.pickups===1?'family':'families'}`:c.printed>0?(c.unrouted?`${plural(c.unrouted,'family','families')} without a route`:c.stale?`${c.stale} to reprint`:c.unprinted?`${c.unprinted} not printed`:c.pendingLetters?`${c.pendingLetters} ${c.pendingLetters===1?'letter':'letters'} to look at`:c.printBlockers?c.printBlockers+' to fix':c.giftIssues?plural(c.giftIssues,'gift check'):'All printed'):c.pendingLetters?`${c.pendingLetters} ${c.pendingLetters===1?'letter':'letters'} to look at`:(!c.routes||c.importWork||c.unrouted)?'After steps 1–2':c.printBlockers?`${c.printBlockers} to fix`:'Ready to print',
  };
}
// One line per step for "How the three steps work" (Help menu, and once on first opening a season; it floats over Families).
export const STEP_GUIDE=[
  {label:'Import',line:'Bring in the Airtable export, then fix addresses the map couldn’t find.'},
  {label:'Routes',line:'Add your Santa teams and plan routes. Lock any route you’ve set by hand.'},
  {label:'Mail merge',line:'See each family’s page as it will print, route by route, then print the teams’ packets. Letters the app flags wait in Letter review; everything else prints as written.'},
] as const;
export const TOUR_KEY='opsanta.fourStepsSeen';
export function tourSeen(){try{return localStorage.getItem(TOUR_KEY)==='1';}catch{return false;}}
export function markTourSeen(seen:boolean){try{if(seen)localStorage.setItem(TOUR_KEY,'1');else localStorage.removeItem(TOUR_KEY);}catch{/* convenience only */}}
// S01 B5: what each step's number is made of, for the step's tooltip. A family can be on more than one of Import's lists.
export function stepHints(s:Season){const c=reviewCounts(s);const u=unroutedOf(s);return {
  Import:[c.addresses&&`${plural(c.addresses,'address','addresses')} to confirm`,c.dupGroups&&`${plural(c.dupGroups,'possible duplicate group')} (${plural(c.dupFamilies,'family','families')})`,c.outOfArea&&`${plural(c.outOfArea,'family','families')} out of area`,c.proposals&&`${plural(c.proposals,'family','families')} with proposed flags`,c.notReady&&`${plural(c.notReady,'family','families')} not ready in Airtable`].filter(Boolean).join(' · ')||'Nothing left to check.',
  Routes:u.all.length?`${plural(u.all.length,'home delivery isn’t','home deliveries aren’t')} on a route: ${[u.needsAddress.length&&`${plural(u.needsAddress.length,'address','addresses')} to confirm in Import, then plan again`,u.leftOff.length&&`${u.leftOff.length} left off routes`,u.notReady.length&&`${u.notReady.length} not ready in Airtable`,u.outOfArea.length&&`${u.outOfArea.length} out of area`,u.noRoom.length&&`${u.noRoom.length} ready to route`,].filter(Boolean).join(' · ')}.`:'Every home delivery is on a route.',
  'Mail merge':'Each family’s page as it will print, route by route. Letter review lists letters with a warning, an upload problem or a flag.',
};}
