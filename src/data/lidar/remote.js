// The laser survey of a tile is read in the scout (world/worker.js), which is idle most of the time: decoding and reading the
// points is about a sixth of a tile's work, and on a tile worker it holds up the tiles behind it. Same inputs, same code, same answer.
import {scheduleEvidence} from '../evidence-work.js';
import {latticeSampler} from '../tile-source.js';

let line=null,asked=0,served=0;
const CACHE=1.6e6; // decoded points one worker keeps (index.js)
const answers=new Map();

/** Tile worker: its line to the scout. */
export function attachLidar(port) {
  line=port;
  port.onmessage=({data})=>{
    const a=answers.get(data.id);
    if (!a) return;
    answers.delete(data.id);
    if (data.error) a.reject(new Error(data.error));else a.resolve(data.result);
  };
}
/** Scout: answers a tile worker's line from its own LidarSource (lidar() gives the current one). */
export function serveLidar(port,lidar,turns) {
  const jobs=new Map();
  // It keeps the decoded nodes the tile workers no longer keep: every line adds one worker's budget.
  served++;
  port.onmessage=async ({data})=>{
    if (data.cancel) {jobs.get(data.cancel)?.abort();jobs.delete(data.cancel);return;}
    const controller=new AbortController();
    jobs.set(data.id,controller);
    try {
      const {bounds,origin,buildings,worship,upright,play,pumps,venues,lattice,limit}=data,source=lidar();
      if (turns) scheduleEvidence(controller.signal,turns,{tx:bounds[0]/256,tz:bounds[1]/256});
      source.most=CACHE*served;
      const result=await source.load(bounds,origin,{signal:controller.signal,buildings,worship,upright,play,pumps,venues,limit,groundHeight:latticeSampler(lattice)});
      port.postMessage({id:data.id,result});
    } catch (error) {if (!controller.signal.aborted) port.postMessage({id:data.id,error:String(error.message ?? error)});}
    finally {jobs.delete(data.id);}
  };
}
/** What LidarSource.load reads of a footprint. */
const plain=b=>({id:b.id,outer:b.outer,holes:b.holes,box:b.box,area:b.area,name:b.name});
/** lidar.load, in the scout when there is one. lattice: the elevation window rawHeight samples. */
export function loadLidar(local,bounds,origin,{signal,buildings=[],worship=[],upright=[],play=[],pumps=[],venues=[],groundHeight,lattice,limit}) {
  if (!line || !lattice) return local.load(bounds,origin,{signal,buildings,worship,upright,play,pumps,venues,groundHeight,limit});
  return new Promise((resolve,reject)=>{
    const id=++asked;
    answers.set(id,{resolve,reject});
    signal.addEventListener('abort',()=>{if (answers.delete(id)) {line.postMessage({cancel:id});reject(signal.reason);}},{once:true});
    line.postMessage({id,bounds,origin,buildings:buildings.map(plain),worship,upright,play,pumps,venues,lattice,limit});
  });
}
