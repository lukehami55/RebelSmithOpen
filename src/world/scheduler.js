// Which tiles to make next, and where. Pure: World carries out the orders.
import {corridor,gapToBox,gapToPath,needOf,reachAside} from './arrival.js';

export const TILE=256;
const box=(tx,tz)=>[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];
export const gapTo=(x,z,tx,tz)=>gapToBox(x,z,box(tx,tz));
/** Seconds until a tile is wanted (arrival.js needOf): everything that orders tiles orders them by it. */
export const etaTo=(tx,tz,player)=>needOf(box(tx,tz),player);

// Metres from the way ahead within which a tile is ground the player drives through or sees close: such tiles come first.
export const WAY=120;
/** Seconds a tile beside the way waits behind the tiles on it, by speed: none on foot, twenty at freeway speed. */
export const sideWait=speed=>Math.max(0,Math.min(1,(speed-12)/18))*20;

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
    if (speed>15 && gap>TILE && ((tx+.5)*TILE-x)*ux+((tz+.5)*TILE-z)*uz<-TILE) continue;
    const key=`${tx},${tz}`,way=speed>3 && off<WAY,eta=etaTo(tx,tz,player);
    if (gap>radius) beyond.add(key);
    list.push({key,tx,tz,gap,eta,way,order:eta+(way?0:wait)});
  }
  list.sort((a,b)=>a.order-b.order || a.gap-b.gap);
  return {list,beyond};
}

/** How long a tile that failed is left alone: it is never given up for good. */
export const restAfter=count=>Math.min(45000,[0,2500,7000,18000][count] ?? 45000);

/**
 * The worker for a tile: the least busy one, and among near equals the one that lately made its
 * neighbours, whose sources it still holds. loads: jobs in hand per worker; homes: block -> worker.
 */
export function chooseWorker(tx,tz,loads,homes,limit) {
  const home=homes.get(blockOf(tx,tz));
  let best=-1;
  for (let i=0;i<loads.length;i++) if (loads[i]<limit && (best<0 || loads[i]<loads[best])) best=i;
  if (best<0) return -1;
  return home!==undefined && loads[home]<limit && loads[home]<=loads[best]+1?home:best;
}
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
  const {x,z,vx,vz}=player,speed=Math.hypot(vx,vz),reach=speed>3?Math.min(3000,speed*60):0,span=Math.max(radius+rim,reach),out=[];
  for (let bz=Math.floor((z-span)/SQUARE);bz<=Math.floor((z+span)/SQUARE);bz++) for (let bx=Math.floor((x-span)/SQUARE);bx<=Math.floor((x+span)/SQUARE);bx++) {
    const b=[bx*SQUARE,bz*SQUARE,(bx+1)*SQUARE,(bz+1)*SQUARE];
    if (gapToBox(x,z,b)>radius+rim && !(reach>0 && gapToPath(b,player,reach)<300)) continue;
    out.push({key:`${bx},${bz}`,bx,bz,eta:needOf(b,player)});
  }
  return out.sort((a,b)=>a.eta-b.eta);
}
