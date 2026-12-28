// Loads sources and runs every generator for one tile at a time.
import {setRoadLook} from '../core/roadlook.js';
import {TileSource,tileBounds} from '../data/tile-source.js';
import {schoolKeys,schoolPoints,visitSchools} from '../data/school-points.js';
import {geoBounds} from '../data/geography.js';
import {attachPhotos,servePhotos,setImageryFocus} from '../data/imagery.js';
import {attachNet} from '../data/net.js';
import {setVisit} from '../data/imagery-store.js';
import {setTraveller} from '../data/hurry.js';
import {scheduleEvidence} from '../data/evidence-work.js';
import {BEAT,Turns} from './turns.js';
import {better} from './map-outage.js';
import {PacketCache} from './finished-tiles.js';
import {provenanceOf} from './provenance.js';
import {setSched} from './scheduler.js';
import {transferables} from '../core/packets.js';
import {foldNear} from '../core/fold.js';
import {groundSteps,laneSet} from '../gen/ground/index.js';
import {generateBuildings} from '../gen/buildings/index.js';
import {buildSurfaceIndex} from './surface-index.js';
import {packSolid} from '../game/physics/solid.js';
import {loadHorizon,sketchHorizon} from '../gen/horizon.js';
import {kits,lidarSource} from './kits.js';
import {attachLidar,serveLidar} from '../data/lidar/remote.js';
import {askCanopy,attachCanopy,canopyLine,serveCanopy} from './remote-canopy.js';
import {firstLanes} from '../gen/roads/first-lanes.js';
import {buildSite} from '../gen/vegetation/site.js';
import {drainDecodes} from '../data/decode-log.js';
import {createScoutStats,startScoutStats} from './scout-stats.js';

// Set by the page: workers cannot know where the app is served from.
let assetBase=new URL('assets/',self.location.origin).href,options={};
let schools=null;
let source,jobs=new Map(),photoScout=false;
// The scout's load for tools (scout-stats.js): its serving ports are counted, and a reading goes to the page every second.
let scoutStats=null;
const served=(kind,port)=>{if (!scoutStats) {scoutStats=createScoutStats();startScoutStats(scoutStats,stats=>postMessage({type:'scoutStats',stats}));}return scoutStats.watch(kind,port);};
// Tiles built in stages (load with stage 2): what their close detail needs, until it is asked for (detail()) or let go.
const held=new Map(),HOLD=Number(globalThis.HOLD_TILES ?? 12);
// For the tools: which worker decoded what (data/decode-log.js).
const me=Math.random().toString(36).slice(2,7),work=()=>({worker:me,decodes:drainDecodes(),lag:Math.round(lagSum),at:Math.round(performance.timeOrigin+performance.now())});
const turns=new Turns(),cache=new PacketCache();
const owed=new Map(); // patches kept without their crops: key -> {job, tries}
const LATE=20000; // ms the scout may take over a crown reading once it is waited for (remote-canopy.js)
// How late this worker hears anything (a timer's lateness, ms): what every step of a tile still waiting for its sources pays.
let lagSum=0,lagN=0,lagAt=performance.now();
setInterval(()=>{const n=performance.now();lagSum+=Math.max(0,n-lagAt-100);lagN++;lagAt=n;},100);
// The page hears which tiles are under way here, in work or in line for a turn (generation.js).
const building=new Map(); // its AbortController -> {key, epoch}
setInterval(()=>{
  if (turns.look()) console.warn('A turn was not given back');
  postMessage({type:'beat',building:[...building.values()]});
},BEAT);
function reset() {
  for (const job of jobs.values()) job.abort();
  jobs=new Map();
  held?.clear();
  owed?.clear();
  source=new TileSource();
  for (const kit of kits) kit.reset?.(assetBase,options);
}
reset();

// mend: what the tile that stands lacked, when it is made again (mend.js). It gives way to every other, and is not built if that is still missing.
async function load({key,tx,tz,origin,epoch,allow=false,way,stages=0,mend=null,arriving=false}) {
  const controller=new AbortController(),job={tx,tz,way,later:Boolean(mend),signal:controller.signal},timing={},at={},id=mend?`mend ${key}`:key;
  scheduleEvidence(job.signal,turns,job);
  jobs.set(id,controller);
  const stage=name=>{at[name]=Math.round(performance.timeOrigin+performance.now());if (!mend) postMessage({type:'stage',epoch,key,stage:name});};
  stage('fetch');
  try {
    let t=performance.now();
    const lag0=[lagSum,lagN];
    const mark=name=>{const n=performance.now();timing[name]=Math.round((timing[name] ?? 0)+n-t);t=n;};
    const visit=schools,keys=visit?schoolKeys(tileBounds(tx,tz),origin):[];
    visit?.warm(keys);
    const {db,packet}=stages?{}:await cache.lookup(source.map,origin,key,options,Boolean(mend)).catch(()=>({}));
    controller.signal.throwIfAborted();
    // A cached neighbour supplies its version's cells. If a cell was
    // already unavailable this visit, rebuild without it everywhere.
    if (packet && (!visit || (await visit.take(keys,packet.schoolCells)).every(([,data])=>data))) {
      controller.signal.throwIfAborted();
      delete packet.schoolCells;
      mark('cache');
      at.done=Math.round(performance.timeOrigin+performance.now());
      Object.assign(packet,{epoch,trace:at,work:work(),mend:Boolean(mend)});
      packet.meta.timing=timing;
      postMessage(packet,transferables([packet.meshes,packet.instances,packet.index,packet.solid,packet.cover]));
      return;
    }
    // Someone waits for this place: what would be asked for only once the ground is known is asked for now.
    if (arriving) for (const kit of kits) kit.ahead?.(tileBounds(tx,tz),origin,controller.signal).then(s=>{timing['ahead nodes']=s.nodes;},()=>{});
    // Evidence that needs only streets and ground starts while pictures are still arriving.
    const started=new Map();
    const tile=await source.load(tx,tz,origin,controller.signal,{allow,markets:options.markets,again:Boolean(mend),early(partial) {
      for (const kit of kits) if (kit.early) {
        const job=Promise.resolve().then(()=>kit.early(partial,controller.signal,Boolean(mend)));
        job.catch(()=>{});
        started.set(kit,job);
      }
    }});
    mark('fetch');
    // Whatever the kits find now, it is no better than what stands.
    const still=()=>{if (mend && !better(mend,tile.degraded)) throw new Error(`still without ${tile.degraded.join(', ')}: ${Object.entries(timing).filter(([k])=>/Error$/.test(k)).map(([,v])=>v).join(', ')}`);};
    still();
    timing.lag=Math.round((lagSum-lag0[0])/Math.max(1,lagN-lag0[1]));
    for (const [name,ms] of Object.entries(tile.took ?? {})) timing[`by ${name}`]=ms;
    // How the photographs were read here: the slowest block's waits for its lock, the shared store and the decoding.
    for (const b of tile.imageBlocks ?? []) for (const [k,v] of Object.entries(b?.took ?? {})) timing[`photo ${k}`]=Math.max(timing[`photo ${k}`] ?? 0,v);
    stage('evidence');
    const settled=visit?.take(keys);
    tile.lidar=null;
    tile.buildingPlan=null;
    tile.stage=stages;
    // With a line to the scout, the crown reading is done there while the ground is made (remote-canopy.js). Its site is built
    // without the ground's surfaces and space, which the reading does not use.
    if (canopyLine()) tile.canopyAsk=()=>{
      const early=buildSite(tile,{masksOnly:true});
      if (options.canopyCheck) tile.earlySite=early;
      tile.canopyJob=askCanopy(tile,early,controller.signal);
    };
    if (canopyLine() && options.canopyCheck) tile.canopyCheck=(remote,local,late)=>{timing['canopy check']=canopyDiff(remote,local,tile.earlySite,late);};
    for (const kit of kits) if (kit.evidence) {
      try {await kit.evidence(tile,controller.signal,started.get(kit),Boolean(mend));} catch (error) {
        controller.signal.throwIfAborted();
        // Evidence a tile can stand without (laser survey, crop labels) never fails it: made without, it is made again out of sight.
        if (!allow && !kit.optional) throw new Error(`${kit.name}: ${error.message ?? error}`);
        tile.degraded.push(kit.name);
        timing[`${kit.name}Error`]=String(error.message ?? error);
      }
      mark(`${kit.name}.evidence`);
    }
    still();
    for (const [k,v] of Object.entries(tile.lidar?.stats?.ms ?? {})) timing[`lidar ${k}`]=v;
    const schoolCells=settled?await settled:[];
    controller.signal.throwIfAborted();
    if (tile.lidar?.vehicles) tile.schools=schoolPoints(schoolCells,tile.bounds,origin);
    // From here on it is work, not waiting: one tile at a time, the one wanted soonest.
    building.set(controller,{key,epoch});
    await turns.take(job);
    mark('wait');
    stage('build');
    let spent=performance.now();
    const rest=async name=>{
      mark(name);
      const piece=performance.now()-spent;
      if (piece>(timing.piece ?? 0)) {timing.piece=Math.round(piece);timing.longest=name;}
      if (piece<90) return;
      await turns.pause(job);
      mark('wait');
      spent=performance.now();
    };
    for (const kit of kits) if (kit.plan) {kit.plan(tile);await rest('plan');}
    const steps=groundSteps(tile);
    let out,answer;
    for (;;) {
      const {done,value}=steps.next(answer);
      answer=undefined;
      // A step may hand over a promise (the scout's crown reading): what it brings is passed back in.
      if (!done && value?.then) {
        await rest('ground');
        const late=setTimeout(()=>value.late?.(),LATE);
        answer=await turns.read(job,value,()=>{clearTimeout(late);mark('scout');});
        mark('wait');
        spent=performance.now();
        continue;
      }
      await rest('ground');
      if (done) {out=value;break;}
    }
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
      await rest(kit.name);
    }
    controller.signal.throwIfAborted();
    at.done=Math.round(performance.timeOrigin+performance.now());
    out.meshes=out.meshes.filter(Boolean);
    const index=buildSurfaceIndex(out.meshes,tile.bounds),solid=packSolid(out.meshes,tile.bounds);
    foldNear(out.meshes);
    mark('index');
    out.meta.provenance=provenanceOf(tile);
    // A source or content hash identifies a survey, never its capture date.
    out.meta.surveys={lidarYear:tile.lidar?.year ?? null,photos:(tile.imageBlocks ?? []).filter(Boolean).map(b=>({
      key:b.key,source:b.source,survey:b.survey,stamp:b.stamp,year:b.year ?? null,
    }))};
    mark('provenance');
    const message={type:'tile',mend:Boolean(mend),epoch,key,tx,tz,bounds:tile.bounds,cover:out.cover,region:tile.region,
      meshes:out.meshes,instances:out.instances,colliders:out.colliders,index,solid,
      degraded:tile.degraded,lacks:tile.lacks ?? [],trace:at,work:work(),meta:{...out.meta,timing,dem:tile.dem.source,sources:{ground:tile.dem.source,photos:tile.photos,points:tile.lidar?.project ?? 'none',lacks:[...tile.degraded,...(tile.lacks ?? [])].join('; ')},demErrors:tile.dem.errors,errors:tile.vectors.errors},
      map:{water:tile.vectors.water.map(w=>w.outer),buildings:tile.vectors.buildings.map(b=>b.outer)},
      controls:[...tile.controls.values()].filter(c=>inside(c.node,tile.bounds)).map(({node,type,top})=>({x:node.x,z:node.z,key:node.key,type,top}))};
    if (stages===2) {
      held.delete(key);held.set(key,{tile,epoch,rest:{trim:true,lanes:true}});
      while (held.size>HOLD) held.delete(held.keys().next().value);
      message.staged=true;
    }
    const buffers=transferables([out.meshes,out.instances,index,solid,out.cover]);
    cache.deliver(schoolCells.every(([,data])=>data)?db:null,source.map.releaseName,origin,options,message,buffers,turns.player,schoolCells);
  } catch (error) {
    if (!controller.signal.aborted) postMessage({type:'failed',mend:Boolean(mend),epoch,key,message:String(error.stack ?? error),work:work()});
  } finally {
    building.delete(controller);
    turns.give(job);
    if (jobs.get(id)===controller) jobs.delete(id);
  }
}
/** Stage 3 of a tile built in stages, from what stage 2 left: its close detail (part 'trim') or its lanes (part 'lanes'). */
function detail({key,epoch,part}) {
  const h=held.get(key);
  if (!h || h.epoch!==epoch || !h.rest[part]) {postMessage({type:'detail',epoch,key,part,missing:true,work:work()});return;}
  h.rest[part]=false;
  if (!h.rest.trim && !h.rest.lanes) held.delete(key);
  const {tile}=h,t0=performance.now();
  let meshes=[],meta=null;
  if (part==='trim') {
    tile.stage=3;
    meshes=generateBuildings(tile).meshes;
    tile.stage=2;
    foldNear(meshes);
  } else {
    const {lanes,links}=laneSet(tile);
    meta={lanes,links};
  }
  postMessage({type:'detail',epoch,key,part,meshes,meta,timing:{all:Math.round(performance.now()-t0)},work:work()},transferables([meshes]));
}
async function horizon(job) {
  const controller=new AbortController(),id=`horizon ${job.key}`;
  jobs.set(id,controller);
  try {
    const kept=await cache.patch(source.map,job.origin,job.key,options).catch(()=>null);
    controller.signal.throwIfAborted();
    if (kept) {
      if (kept.nearly) owe(job);
      postMessage({type:'horizon',epoch:job.epoch,key:job.key,patch:kept},transferables(kept));
      return;
    }
    const patch=await loadHorizon(job,source,AbortSignal.any([controller.signal,AbortSignal.timeout(40000)]));
    if (patch.nearly) owe(job);
    cache.deliverPatch(source.map.releaseName,job.origin,options,{type:'horizon',epoch:job.epoch,key:job.key,patch},transferables(patch),turns.player);
  } catch (error) {
    if (!controller.signal.aborted) postMessage({type:'horizon',epoch:job.epoch,key:job.key,error:String(error.message ?? error)});
  } finally {jobs.delete(id);}
}
// Far country that lacks only the crops of its fields is shown and kept so. When nobody waits for anything here and the player is calm it is
// made once more, for the store alone: what they look at does not change, and the next visit finds it whole.
const PAY=20000,CALM=6,TRIES=3; // ms between looks, m/s, tries for one patch
let paying=0;
function owe(job) {
  if (!owed.has(job.key)) owed.set(job.key,{job,tries:0});
  paying||=setTimeout(pay,PAY);
}
async function pay() {
  const [next]=owed.values(),{vx=0,vz=0}=turns.player ?? {};
  if (next && !jobs.size && Math.hypot(vx,vz)<CALM) {
    const {job}=next,controller=new AbortController(),id=`owed ${job.key}`,from=source;
    owed.delete(job.key);
    jobs.set(id,controller);
    try {
      const patch=await loadHorizon({...job,allow:false,again:true},from,AbortSignal.any([controller.signal,AbortSignal.timeout(40000)]));
      if (patch.complete && !controller.signal.aborted) cache.keepPatch(from.map.releaseName,job.origin,options,job.key,patch,transferables(patch));
      else throw new Error('still without');
    } catch {if (!controller.signal.aborted && ++next.tries<TRIES) owed.set(job.key,next);}
    if (jobs.get(id)===controller) jobs.delete(id);
  }
  paying=owed.size?setTimeout(pay,PAY):0;
}
async function sketch(job) {
  const controller=new AbortController(),id=`sketch ${job.key}`;
  jobs.set(id,controller);
  let made=null;
  try {
    // The patch itself, when at hand, says it better.
    if (!cache.hasPatch(await source.map.knownRelease(),job.origin,job.key,options)) made=await sketchHorizon(job,source,AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]));
  } catch {} finally {jobs.delete(id);} // it only orders work
  if (!controller.signal.aborted) postMessage({type:'sketch',epoch:job.epoch,key:job.key,...made});
}
// The lanes about the address before anything else is known of it (gen/roads/first-lanes.js): the page reads from them where the player will stand.
async function lanes({key,keys,origin,epoch}) {
  const controller=new AbortController(),out=[],walks=[],signal=AbortSignal.any([controller.signal,AbortSignal.timeout(30000)]);
  jobs.set(key,controller);
  try {
    const maps=await Promise.all(keys.map(k=>source.streets(...k.split(',').map(Number),origin,signal)));
    for (const map of maps) {
      const first=firstLanes(map);
      walks.push(...first.walks);
      for (const {id,points,stopAt,minor,freeway,rank,level,link,turns} of first.lanes) out.push({id,points,stopAt,minor,freeway,rank,level,link,turns});
    }
  } catch (error) {if (!controller.signal.aborted) console.warn('First lanes',error);} // the start is read from the finished ground then
  finally {jobs.delete(key);}
  if (!controller.signal.aborted) postMessage({type:'lanes',epoch,key,lanes:out,walks});
}
const AHEAD=90000; // ms a look ahead may take: behind all that is wanted sooner, a slow service may never come to it
// Looks ahead of the tiles: raw sources for a 512 m square, so that they are at hand when its tiles are made.
async function scout({bx,bz,origin,epoch,part}) {
  const controller=new AbortController(),id=`scout ${bx},${bz}`,signal=AbortSignal.any([controller.signal,AbortSignal.timeout(AHEAD)]),box=[bx*512,bz*512,(bx+1)*512,(bz+1)*512],geo=geoBounds(box,origin);
  jobs.set(id,controller);
  scheduleEvidence(signal,turns,{tx:bx*2,tz:bz*2});
  const reads=[];
  if (part!=='land') reads.push(source.imagery.prepare(bx,bz,origin,signal));
  if (part!=='photos') {
    source.map.ahead=true;
    reads.push(source.elevation.sheet(Math.floor(bx/2),Math.floor(bz/2),origin,signal),source.roadFacts.ahead(geo,signal));
    for (const theme of ['buildings','transportation','base','open','places','addresses']) reads.push(source.map.theme(theme,geo,{signal,count(){}}));
  }
  await Promise.allSettled(reads);
  jobs.delete(id);
  postMessage({type:'scouted',epoch,key:`${bx},${bz}`,work:work()});
}
// One elevation sheet, read and kept (data/elevation-blocks.js) before any tile on it is begun.
async function sheet({sx,sz,origin,epoch}) {
  const controller=new AbortController(),id=`sheet ${sx},${sz}`,signal=AbortSignal.any([controller.signal,AbortSignal.timeout(AHEAD)]);
  jobs.set(id,controller);
  scheduleEvidence(signal,turns,{tx:sx*4,tz:sz*4});
  try {await source.elevation.sheet(sx,sz,origin,signal);} catch {/* the tile that needs it asks again */}
  jobs.delete(id);
  postMessage({type:'sheeted',epoch,work:work()});
}
const inside=(p,[w,n,e,s])=>p.x>=w && p.x<e && p.z>=n && p.z<s;
/** For the tools: the first place two crown readings differ, and whether the early and late site rasters agree on roofs and water. */
function canopyDiff(a,b,early,late) {
  const out=[];
  let sites=0;
  for (let k=0;k<late.kind.length;k++) {const x=early.kind[k],y=late.kind[k];if (x!==y && (x===4 || y===4 || x===7 || y===7)) sites++;}
  out.push(`site roof/water cells differ ${sites}, crop ${early.crop.some((v,k)=>v!==late.crop[k])}`);
  if (!a || !b) {out.push(`null ${!a} ${!b}`);return out.join('; ');}
  for (const [name,x,y] of [['luma',a.layers.luma,b.layers.luma],['veg',a.layers.veg,b.layers.veg],['nir',a.layers.nir,b.layers.nir],['mask',a.seg.mask,b.seg.mask],['score',a.seg.score,b.seg.score],['depth',a.depth,b.depth]]) {
    let n=0,first=-1;
    for (let k=0;k<x.length;k++) if (x[k]!==y[k]) {n++;if (first<0) first=k;}
    if (n) out.push(`${name} ${n} (first ${first})`);
  }
  out.push(`floor ${a.seg.floor===b.seg.floor} bright ${a.seg.bright===b.seg.bright} crowns ${a.crowns.length}/${b.crowns.length}`);
  return out.join('; ');
}

self.onmessage=({data})=>{
  if (data.type==='load') load(data);
  else if (data.type==='horizon') horizon(data);
  else if (data.type==='sketch') sketch(data);
  else if (data.type==='lanes') lanes(data);
  else if (data.type==='scout') scout(data);
  else if (data.type==='sheet') sheet(data);
  else if (data.type==='ease') turns.ease(data.on);
  else if (data.type==='player') {turns.told(data.player);setTraveller(data.player);setImageryFocus(data.player);}
  else if (data.type==='sched') setSched(data.list);
  else if (data.type==='writer') cache.attach(data.port);
  else if (data.type==='net') attachNet(data.port);
  else if (data.type==='photos') attachPhotos(data.port);
  else if (data.type==='photoClient') {photoScout=true;servePhotos(served('photos',data.port),()=>source);}
  else if (data.type==='lidar') attachLidar(data.port);
  else if (data.type==='canopy') attachCanopy(data.port);
  else if (data.type==='canopyClient') serveCanopy(served('crowns',data.port),()=>source,turns);
  else if (data.type==='detail') detail(data);
  else if (data.type==='release') {const n=held.size;held.clear();postMessage({type:'released',tiles:n});}
  else if (data.type==='lidarClient') serveLidar(served('lidar',data.port),lidarSource,turns);
  else if (data.type==='cancel') {const id=data.mend?`mend ${data.key}`:data.key;jobs.get(id)?.abort();jobs.delete(id);}
  else if (data.type==='reset') {
    schools=data.schoolEpoch==null?null:visitSchools(data.schoolEpoch);
    assetBase=data.assetBase ?? assetBase;options={streets:data.streets,roadlook:data.roadlook,canopyCheck:data.canopyCheck,markets:data.markets===true,home:data.home ?? null};setRoadLook(data.roadlook);setVisit(data.visit,photoScout);reset();}
};
