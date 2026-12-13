import {prepareRoadCosts} from './planning';
import type {Season} from '../model';
self.onmessage=(event:MessageEvent<{season:Season}>)=>{
  try{
    const result=prepareRoadCosts(event.data.season);
    self.postMessage({result},{transfer:[result.minutes.buffer,result.miles.buffer]});
  }catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)});}
};
