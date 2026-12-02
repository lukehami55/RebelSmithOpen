// Loads sources and runs every generator for one tile at a time.
import {TileSource} from '../data/tile-source.js';
import {setImageryFocus} from '../data/imagery.js';
import {transferables} from '../core/packets.js';
import {generateGround} from '../gen/ground/index.js';
import {buildSurfaceIndex} from './surface-index.js';
import {loadHorizon} from '../gen/horizon.js';
import {kits} from './kits.js';

// Set by the page: workers cannot know where the app is served from.
let assetBase=new URL('assets/',self.location.origin).href;
let source,jobs=new Map();
function reset() {
  for (const job of jobs.values()) job.abort();
  jobs=new Map();
  source=new TileSource();
  for (const kit of kits) kit.reset?.(assetBase);
}
reset();

async function load({key,tx,tz,origin,epoch}) {
  const controller=new AbortController();
  jobs.set(key,controller);
  const timing={};
  try {
    let t=performance.now();
    const mark=name=>{const n=performance.now();timing[name]=Math.round(n-t);t=n;};
    // Evidence that needs only streets and ground starts while pictures are still arriving.
    const started=new Map();
    const tile=await source.load(tx,tz,origin,controller.signal,{early(partial) {
      for (const kit of kits) if (kit.early) {
        const job=Promise.resolve().then(()=>kit.early(partial,controller.signal));
        job.catch(()=>{});
        started.set(kit,job);
      }
    }});
    mark('fetch');
    tile.lidar=null;
    tile.buildingPlan=null;
    for (const kit of kits) if (kit.evidence) {
      try {await kit.evidence(tile,controller.signal,started.get(kit));} catch (error) {
        controller.signal.throwIfAborted();
        timing[`${kit.name}Error`]=String(error.message ?? error);
      }
      mark(`${kit.name}.evidence`);
    }
    for (const kit of kits) {kit.plan?.(tile);}
    mark('plan');
    const out=generateGround(tile);
    mark('ground');
    for (const kit of kits) {
      if (!kit.generate) continue;
      try {
        const part=kit.generate(tile);
        out.meshes.push(...(part.meshes ?? []));
        out.instances.push(...(part.instances ?? []));
        out.colliders.push(...(part.colliders ?? []));
        Object.assign(out.meta,{[kit.name]:part.meta ?? {}});
      } catch (error) {
        timing[`${kit.name}Error`]=String(error.stack ?? error);
      }
      mark(kit.name);
    }
    controller.signal.throwIfAborted();
    out.meshes=out.meshes.filter(Boolean);
    const index=buildSurfaceIndex(out.meshes,tile.bounds);
    mark('index');
    const message={type:'tile',epoch,key,tx,tz,bounds:tile.bounds,cover:out.cover,region:tile.region,
      meshes:out.meshes,instances:out.instances,colliders:out.colliders,index,
      meta:{...out.meta,timing,dem:tile.dem.source,demErrors:tile.dem.errors,errors:tile.vectors.errors},
      map:{water:tile.vectors.water.map(w=>w.outer),buildings:tile.vectors.buildings.map(b=>b.outer)},
      controls:[...tile.controls.values()].filter(c=>inside(c.node,tile.bounds)).map(({node,type,top})=>({x:node.x,z:node.z,key:node.key,type,top}))};
    postMessage(message,transferables([out.meshes,out.instances,index,out.cover]));
  } catch (error) {
    if (!controller.signal.aborted) postMessage({type:'failed',epoch,key,message:String(error.stack ?? error)});
  } finally {
    if (jobs.get(key)===controller) jobs.delete(key);
  }
}
async function horizon(job) {
  const controller=new AbortController(),id=`horizon ${job.key}`;
  jobs.set(id,controller);
  try {
    const patch=await loadHorizon(job,source,AbortSignal.any([controller.signal,AbortSignal.timeout(40000)]));
    postMessage({type:'horizon',epoch:job.epoch,key:job.key,patch},transferables(patch));
  } catch (error) {
    if (!controller.signal.aborted) postMessage({type:'horizon',epoch:job.epoch,key:job.key,error:String(error.message ?? error)});
  } finally {jobs.delete(id);}
}
const inside=(p,[w,n,e,s])=>p.x>=w && p.x<e && p.z>=n && p.z<s;

self.onmessage=({data})=>{
  if (data.type==='load') load(data);
  else if (data.type==='horizon') horizon(data);
  else if (data.type==='focus') setImageryFocus(data.x,data.z);
  else if (data.type==='cancel') {jobs.get(data.key)?.abort();jobs.delete(data.key);}
  else if (data.type==='reset') {assetBase=data.assetBase ?? assetBase;reset();}
};
