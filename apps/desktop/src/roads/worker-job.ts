import type {Season} from '../model';
import {solve} from '../solver';
import {installCosts,type RoadMatrix} from './network';

// A legacy season gets its road profile in the candidate draft. The saved
// season changes only after the whole worker job succeeds and is applied.
export function solveRoadJob(season:Season,matrix:RoadMatrix){
  installCosts(matrix);
  return solve({...season,settings:{...season.settings,travelMode:'roads'}});
}
