import type {Season} from './model';
import type {RoadMatrix} from './roads/network';
import {solveRoadJob} from './roads/worker-job';
self.onmessage=(event:MessageEvent<{season:Season;matrix:RoadMatrix}>)=>{
  try{self.postMessage({result:solveRoadJob(event.data.season,event.data.matrix)});}
  catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)});}
};
