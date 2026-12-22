import {describe,expect,it} from 'vitest';
import {demoSeason,moveGroup,removeStop,emptySeason,audit} from './model';
import {solve} from './solver';
import {changeText,changeRows,short} from './more';
// RELEASE-UX-PLAN item 5: the change log shows what changed and finds it by value.
describe('Change log',()=>{
 const moved=()=>{const s=demoSeason(24);s.routes=solve(s).routes;const r=s.routes.find(r=>r.number===2)!;const id=r.ids[0];const f=s.families.find(f=>f.id===id)!;f.airtableFlags='Address problem';removeStop(s,id,'');f.airtableFlags='';moveGroup(s,id,r.number,'');return {s,id};};
 it('shows field: before → after in the row, using route labels',()=>{const {s,id}=moved();const c=s.changes.find(c=>c.entity.split(', ').includes(id)&&c.after==='Route 02')!;expect(changeText(c)).toBe('route: Unrouted → Route 02');expect(s.changes.some(c=>c.before==='Route 02'&&c.after==='Unrouted')).toBe(true);});
 it('searching for a value finds who moved onto or off a route',()=>{const {s,id}=moved();const rows=changeRows(s.changes,'route 02');expect(rows.length).toBeGreaterThanOrEqual(2);expect(rows.every(c=>c.entity.split(', ').includes(id)||/Route 02/.test(c.before+c.after+c.entity))).toBe(true);expect(changeRows(s.changes,'zzz-nothing')).toEqual([]);});
 it('keeps long values short, with the full value kept for hover',()=>{expect(short('x'.repeat(200)).length).toBeLessThanOrEqual(61);expect(short('short')).toBe('short');const s=emptySeason();audit(s,'1','notes','',`${'a'.repeat(100)}`,'');expect(changeText(s.changes[0])).toMatch(/^notes: Empty → a+…$/);});
});
