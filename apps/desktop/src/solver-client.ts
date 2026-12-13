import type {Season} from './model';
import type {SolveResult} from './solver';
import type {RoadMatrix} from './roads/network';

function run<T>(worker:Worker,job:object,transfer:Transferable[]=[]):Promise<T>{
  return new Promise((resolve,reject)=>{
    const finish=()=>{clearTimeout(timer);worker.terminate();};
    const timer=setTimeout(()=>{finish();reject(Error('Route planning exceeded 90 seconds. The previous plan is still available.'));},90000);
    worker.onmessage=e=>{finish();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.result);};
    worker.onerror=()=>{finish();reject(Error('The local road planner could not start.'));};
    worker.postMessage(job,transfer);
  });
}
export async function solveInWorker(season:Season){
  const matrix=await run<RoadMatrix>(new Worker(new URL('./roads/costs.worker.ts',import.meta.url),{type:'module'}),{season});
  return run<SolveResult>(new Worker(new URL('./solver.worker.ts',import.meta.url),{type:'module'}),
    {season,matrix},[matrix.minutes.buffer,matrix.miles.buffer]);
}
