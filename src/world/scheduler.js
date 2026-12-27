// Which tiles to make next, and where. Pure: World carries out the orders.
import {corridor,etaOf,gapToBox,gapToPath,needOf,publishedAside,reachAside} from './arrival.js';
// Tile scheduling at speed follows the published policy (75447c7). Pass 4 had added a twenty-second wait for tiles more than 120 m off
// the way, ordering by when a tile enters the picture (needOf) instead of when it is reached (etaOf), the last worker place kept for the
// way, a wider swap margin, a narrower side band from 15 m/s and a longer scout reach. On a 4-core laptop at 58 m/s the drone then asked
// for side-row tiles 0-2 s before passing them (published: 9 s) and gave up 36-92 tiles a flight (published: 0-3): perfaudit A-report.md.
// ?sched=p4 brings that policy back, or a list of its parts to keep published (eta,side,behind,margin,last,aside,scout) for A/B.
const PUBLISHED=['eta','side','behind','margin','last','aside','scout'];
const expand=list=>list.flatMap(k=>k==='pub'?PUBLISHED:k==='p4'?[]:[k]);
const asked=new URLSearchParams(globalThis.location?.search ?? '').get('sched');
export const SCHED_LIST=asked===null?['pub']:asked.split(/[,~]/).filter(Boolean);
const SCHED=new Set(expand(SCHED_LIST));
queueMicrotask?.(()=>tune());
export const sched=k=>SCHED.has(k);
/** Workers are told by the page (their own location has no query). */
export const setSched=list=>{SCHED.clear();for (const k of expand(list)) SCHED.add(k);tune();};
// way300: tiles within 300 m of the way count as on it; wait5: a side tile waits 5 s at speed (tuning, perfaudit A).
// side65: the way-first wait (not published) only from 65 m/s, where the workers cannot keep up with the side rows anyway.
function tune() {
  publishedAside(SCHED.has('aside'));WAY=120;WAIT=20;FROM=12;
  for (const k of SCHED) {
    const m=/^(way|wait|side)(\d+)$/.exec(k);
    if (!m) continue;
    const value=Number(m[2]);
    if (m[1]==='way') WAY=Math.min(1024,value);
    if (m[1]==='wait') WAIT=Math.min(60,value);
    if (m[1]==='side') FROM=Math.min(120,value);
  }
}

export const TILE=256;
const box=(tx,tz)=>[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];
export const gapTo=(x,z,tx,tz)=>gapToBox(x,z,box(tx,tz));
/** Seconds until a tile is wanted (arrival.js needOf): everything that orders tiles orders them by it. */
export function etaTo(tx,tz,player) {
  const usual=(SCHED.has('eta')?etaOf:needOf)(box(tx,tz),player);
  return player.deadlines?Math.min(usual,player.deadlines.get(`${tx},${tz}`) ?? Infinity):usual;
}

// History is a hint only. Never retain one entry for every kilometre travelled.
export function rememberRecent(collection,key,value,limit) {
  collection.delete(key);
  if (collection instanceof Map) collection.set(key,value);else collection.add(key);
  if (collection.size>limit) collection.delete(collection.keys().next().value);
}

// Metres from the way ahead within which a tile is ground the player drives through or sees close: such tiles come first.
export let WAY=120;
/** Seconds a tile beside the way waits behind the tiles on it, by speed: none on foot, twenty at freeway speed. */
export const sideWait=speed=>Math.max(0,Math.min(1,(speed-FROM)/(FROM>12?10:18)))*WAIT;
let WAIT=20,FROM=12;

/**
 * Tiles wanted around a moving player: [{key,tx,tz,eta,gap,way}] soonest first, and the keys of the
 * corridor beyond the disc. The disc at rest; a band along the line of travel when fast, the way itself first,
 * and nothing that has been passed.
 */
export function wantedTiles(player,radius,latency) {
  const {x,z,vx,vz}=player,speed=Math.hypot(vx,vz),reach=corridor(speed,latency),aside=reachAside(radius,speed),span=radius+reach,list=[],beyond=new Set();
  const wait=sideWait(speed),ux=vx/(speed || 1),uz=vz/(speed || 1);
  for (let tz=Math.floor((z-span)/TILE);tz<=Math.floor((z+span)/TILE);tz++) for (let tx=Math.floor((x-span)/TILE);tx<=Math.floor((x+span)/TILE);tx++) {
    const gap=gapTo(x,z,tx,tz);
    if (gap>span) continue;
    const off=speed>3?gapToPath(box(tx,tz),player,span):gap;
    if (gap>radius && !(reach>0 && off<aside-50)) continue;
    // What slides past at the rim of a fast flight would only arrive behind.
    if (gap<=radius && aside<radius && off>aside+25 && gap>TILE) continue;
    // Behind a fast player: what is passed is not made (the horizon stands there), but the tile just left is kept.
    if (!SCHED.has('behind') && speed>15 && gap>TILE && ((tx+.5)*TILE-x)*ux+((tz+.5)*TILE-z)*uz<-TILE) continue;
    const key=`${tx},${tz}`,way=speed>3 && off<WAY,eta=etaTo(tx,tz,player);
    if (gap>radius) beyond.add(key);
    list.push({key,tx,tz,gap,eta,way,order:eta+(way || SCHED.has('side')?0:wait)});
  }
  list.sort((a,b)=>a.order-b.order || a.gap-b.gap);
  return {list,beyond};
}

/** How long a tile that failed is left alone: it is never given up for good. */
export const restAfter=count=>Math.min(45000,[0,2500,7000,18000][count] ?? 45000);

// While loading, let workers refill as packets arrive, even when the page is busy installing earlier ones.
// Keep their keys pending to prevent duplicates. Only one batch can wait without counting against worker capacity.
export function installingKeys(queue,quick,capacity) {
  return quick && queue.length?new Set(queue.slice(0,capacity).map(packet=>packet.key)):null;
}

/**
 * The worker for a tile: the least busy one, and among near equals the one that lately made its
 * neighbours, whose sources it still holds. loads: jobs in hand per worker; homes: block -> worker.
 */
export function chooseWorker(tx,tz,loads,homes,limit,slack=1) {
  const home=homes.get(blockOf(tx,tz));
  let best=-1;
  for (let i=0;i<loads.length;i++) if (loads[i]<limit && (best<0 || loads[i]<loads[best])) best=i;
  if (best<0) return -1;
  return home!==undefined && loads[home]<limit && loads[home]<=loads[best]+slack?home:best;
}
/**
 * While the player waits: {job, worker}, a tile to be handed to another worker, or null. A tile is many seconds of work on a busy machine, and
 * the second one of a worker holds the player up while others have done. So the nearest tiles, as many as there are workers, get one each;
 * those further off, which may turn out not to be needed, wait behind them. Only a tile whose sources are still on their way is handed on
 * (later, a survey would be read anew, which takes as long as the wait), and not twice. jobs: those waited for; moved: keys handed on before.
 * With all of them asked for, one that has its sources but lies behind another being built may be made by a worker that has nothing left to
 * do as well (race): whichever of the two begins to build it first goes on.
 */
export function overfull(jobs,workers,moved) {
  const loads=Array(workers).fill(0),mine=jobs.filter(j=>j.worker>=0 && j.stage!=='done').sort((a,b)=>a.gap-b.gap),first=new Set();
  for (const j of mine) loads[j.worker]++;
  let job=null;
  for (const j of mine.slice(0,workers)) {
    if (!first.has(j.worker)) first.add(j.worker);
    else if (!job && /sent|fetch/.test(j.stage) && !moved.has(j.key)) job=j;
  }
  let worker=-1;
  if (job) for (let i=0;i<workers;i++) if (!first.has(i) && (worker<0 || loads[i]<loads[worker])) worker=i;
  if (worker>=0) return {job,worker};
  worker=loads.indexOf(0);
  job=worker<0?null:mine.find(j=>j.stage==='evidence' && !moved.has(`race ${j.key}`) && mine.some(o=>o.worker===j.worker && o.stage==='build'));
  return job?{job,worker,race:true}:null;
}
/**
 * A machine that needs long for a tile has fewer cores to spare than there are workers: side by side, all their tiles are done late and none
 * soon. Then only the first few that have what they need to be worked on are, and the others lie (turns.js): the seconds until the last of
 * these is due, else Infinity. toil: seconds of work in a tile, here and now.
 */
export const SLOW=5;
export function atHand(jobs,player,toil) {
  if (toil<SLOW) return Infinity;
  const due=[];
  for (const job of jobs) if (/evidence|build/.test(job.stage)) due.push(etaTo(job.tx,job.tz,player));
  return due.length>FEW?due.sort((a,b)=>a-b)[FEW-1]+.01:Infinity;
}
const FEW=3;
export const blockOf=(tx,tz)=>`${Math.floor(tx/2)},${Math.floor(tz/2)}`;

/**
 * The job to give up for a tile wanted sooner, or null. Jobs already being built are finished. way: the tile
 * that wants a place is on the way ahead, and a fast player's job beside the way gives its place up to it.
 */
export function worstJob(jobs,player,sooner,margin=12,way=false) {
  let worst=null,most=sooner+margin;
  const fast=way && sideWait(Math.hypot(player.vx,player.vz))>0;
  for (const job of jobs) {
    if (job.stage==='build') continue;
    if (fast && !job.way && job.worker>=0) {const eta=etaTo(job.tx,job.tz,player)+1e3;if (eta>most) {most=eta;worst=job;}continue;}
    const eta=etaTo(job.tx,job.tz,player);
    if (eta>most) {most=eta;worst=job;}
  }
  return worst;
}

const SQUARE=512,SHEET=1024;
/** The nearest elevation sheet (data/elevation-blocks.js, 1024 m) within reach not yet asked for, or null. */
export function nextSheet({x,z},reach,asked) {
  let best=null,least=Infinity;
  for (let sz=Math.floor((z-reach)/SHEET);sz<=Math.floor((z+reach)/SHEET);sz++) for (let sx=Math.floor((x-reach)/SHEET);sx<=Math.floor((x+reach)/SHEET);sx++) {
    const key=`${sx},${sz}`,gap=gapToBox(x,z,[sx*SHEET,sz*SHEET,(sx+1)*SHEET,(sz+1)*SHEET]);
    if (gap<=reach && gap<least && !asked.has(key)) {least=gap;best={key,sx,sz};}
  }
  return best;
}
/** The 512 m squares whose sources to send for, soonest first: the disc's rim at rest, the way ahead on the move. */
export function scoutSquares(player,radius,rim=64) {
  const {x,z,vx,vz}=player,speed=Math.hypot(vx,vz),reach=speed>3?(SCHED.has('scout')?Math.min(2600,speed*34):Math.min(3000,speed*60)):0,span=Math.max(radius+rim,reach),out=[];
  for (let bz=Math.floor((z-span)/SQUARE);bz<=Math.floor((z+span)/SQUARE);bz++) for (let bx=Math.floor((x-span)/SQUARE);bx<=Math.floor((x+span)/SQUARE);bx++) {
    const b=[bx*SQUARE,bz*SQUARE,(bx+1)*SQUARE,(bz+1)*SQUARE];
    if (gapToBox(x,z,b)>radius+rim && !(reach>0 && gapToPath(b,player,reach)<300)) continue;
    out.push({key:`${bx},${bz}`,bx,bz,eta:etaOf(b,player)});
  }
  return out.sort((a,b)=>a.eta-b.eta);
}
