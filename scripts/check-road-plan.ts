// Usage: npx tsx scripts/check-road-plan.ts < decrypted-season.json
// Only aggregate counts and elapsed times go to stdout. No state is written.
import {readFileSync} from 'node:fs';
import {addressReady,building,demoSeason,eligible,routeStats,type Season} from '../apps/desktop/src/model';
import {installCosts,roads} from '../apps/desktop/src/roads/network';
import {prepareRoadCosts} from '../apps/desktop/src/roads/planning';
import {solve} from '../apps/desktop/src/solver';
function synthetic():Season{
  const s=demoSeason(376);s.settings.fleet=40;
  s.families.forEach((f,i)=>{
    f.street=`${i+1} Synthetic Lane`;f.city='Pasadena';f.unit='';f.mode='home';f.geo='manual';
    f.lat=34.135+Math.floor(i/25)*.0016;f.lon=-118.158+(i%25)*.0014;
  });return s;
}
const s:Season=process.argv.includes('--synthetic')?synthetic():JSON.parse(readFileSync(0,'utf8'));
const count=new Set(s.families.filter(f=>eligible(f)&&addressReady(f)).map(building)).size;
const start=performance.now();
try{
  const matrix=prepareRoadCosts(s);installCosts(matrix);s.settings.travelMode='roads';
  const prepared=performance.now(),result=solve(s);
  const stats=result.routes.map(r=>routeStats(r,s)),ids=result.routes.flatMap(r=>r.ids);
  console.log(JSON.stringify({provider:roads().version,eligibleBuildings:count,points:matrix.keys.length,
    costSeconds:(prepared-start)/1000,solveSeconds:(performance.now()-prepared)/1000,routes:stats.length,
    assigned:ids.length,duplicates:ids.length-new Set(ids).size,unserved:result.unserved.length,
    outOfArea:result.outOfArea.length,legs:result.routes.reduce((a,r)=>a+(r.road?.legs.length??0),0),
    miles:result.metrics.miles},null,2));
}catch(e){
  // Only provider/solver messages are allowed. Never log season contents.
  console.error(JSON.stringify({eligibleBuildings:count,error:e instanceof Error?e.message:'Road check failed'}));process.exitCode=1;
}
