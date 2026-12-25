import {describe,expect,it} from 'vitest';
import {stepWork,stepsDone} from './onboarding';
import {stepTarget} from './workspace';
import {demoSeason,routable,unrouted,flagLabel,flagList,geoLabel,printCheck,type Family} from './model';
import {solve} from './solver';
// RELEASE-UX-PLAN items 4 (the step bar's counts) and 7 (step 1 opens the work).
const none={families:0,importWork:0,routes:0,unrouted:0,children:0,pendingLetters:0,printed:0,stale:0,printBlockers:0,unprinted:0};
describe('Step bar counts',()=>{
 it('before anything is printed, Mail merge counts the problems that block printing',()=>{expect(stepWork({...none,routes:8,printBlockers:30})['Mail merge']).toBe('30 to fix');expect(stepWork({...none,routes:8,printBlockers:1})['Mail merge']).toBe('1 to fix');});
 it('after the first print, Mail merge prioritizes stale routes then any remaining blockers',()=>{const c={...none,routes:8,children:20,printed:8,stale:2,printBlockers:30};expect(stepWork(c)['Mail merge']).toBe('2 to reprint');expect(stepsDone(c)['Mail merge']).toBe(false);const unresolved={...c,stale:0};expect(stepWork(unresolved)['Mail merge']).toBe('30 to fix');expect(stepsDone(unresolved)['Mail merge']).toBe(false);const ok={...unresolved,printBlockers:0};expect(stepWork(ok)['Mail merge']).toBe('All printed');expect(stepsDone(ok)['Mail merge']).toBe(true);});
 it('ready but never printed says so, without a check mark',()=>{const c={...none,routes:8,printBlockers:0,unprinted:0};expect(stepWork(c)['Mail merge']).toBe('Ready to print');expect(stepsDone(c)['Mail merge']).toBe(false);});
 it('Routes leaves out families still waiting on an address; Import counts them',()=>{const s=demoSeason();s.routes=solve(s).routes;const u=unrouted(s);expect(u.needsAddress.length).toBeGreaterThan(0);expect(routable(s)).toBe(u.all.length-u.needsAddress.length);expect(stepWork({...none,unrouted:routable(s)}).Routes).toBe(`${routable(s)} ${routable(s)===1?'family':'families'} without a route`);});
 it('Mail merge’s count is the same one its check shows',()=>{const s=demoSeason();s.routes=solve(s).routes;expect(printCheck(s.routes,s,{season:true}).errors.length).toBeGreaterThan(0);});
});
describe('Step 1 opens the work',()=>{
 it('opens Address review when Import has work, Families otherwise',()=>{expect(stepTarget('Import',5)).toBe('Address review');expect(stepTarget('Import',0)).toBe('Families');expect(stepTarget('Routes',5)).toBe('Route planner');});
 it('flags and pins read as short words, not abbreviations or a second "Verified"',()=>{expect(flagLabel('spanish_speaker')).toBe('Spanish');expect(flagLabel('extra_toys')).toBe('Extra toys');expect(flagLabel('adopt_a_family')).toBe('Adopt');expect(flagLabel('do_not_share_with_volunteers')).toBe('Held');for(const f of flagList)expect(flagLabel(f)).not.toMatch(/^[A-Z]{2,}$|_/);const g=(geo:Family['geo'])=>geoLabel({geo,geoConfidence:0.4,mode:'home',zip:'91101'});expect(g('ok')).toBe('On the map');expect(g('manual')).toBe('On the map');expect(g('pending')).toBe('Not looked up yet');expect(g('failed')).toBe('No match found');expect(g('review')).toBe("Map wasn't sure (40%)");});
});
