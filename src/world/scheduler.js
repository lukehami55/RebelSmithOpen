// Which tiles to make next, and where. Pure: World carries out the orders.
import {corridor,gapToBox,gapToPath,needOf,reachAside} from './arrival.js';

export const TILE=256;
const box=(tx,tz)=>[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];
export const gapTo=(x,z,tx,tz)=>gapToBox(x,z,box(tx,tz));
/** Seconds until a tile is wanted (arrival.js needOf): everything that orders tiles orders them by it. */
export const etaTo=(tx,tz,player)=>needOf(box(tx,tz),player);

/**
 * Tiles wanted around a moving player: [{key,tx,tz,eta,gap}] soonest first, and the keys of the
 * corridor beyond the disc. The disc at rest; a band along the line of travel when fast.
 */
export function wantedTiles(player,radius,latency) {
  const {x,z,vx,vz}=player,speed=Math.hypot(vx,vz),reach=corridor(speed,latency),aside=reachAside(radius,speed),span=radius+reach,list=[],beyond=new Set();
  for (let tz=Math.floor((z-span)/TILE);tz<=Math.floor((z+span)/TILE);tz++) for (let tx=Math.floor((x-span)/TILE);tx<=Math.floor((x+span)/TILE);tx++) {
    const gap=gapTo(x,z,tx,tz);
    if (gap>span) continue;
    const off=speed>3?gapToPath(box(tx,tz),player,span):gap;
    if (gap>radius && !(reach>0 && off<aside-50)) continue;
    // What slides past at the rim of a fast flight would only arrive behind.
    if (gap<=radius && aside<radius && off>aside+25 && gap>TILE) continue;
    const key=`${tx},${tz}`;
    if (gap>radius) beyond.add(key);
    list.push({key,tx,tz,gap,eta:etaTo(tx,tz,player)});
  }
  list.sort((a,b)=>a.eta-b.eta || a.gap-b.gap);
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

/** The job to give up for a tile wanted sooner, or null. Jobs already being built are finished. */
export function worstJob(jobs,player,sooner,margin=12) {
  let worst=null,most=sooner+margin;
  for (const job of jobs) {
    if (job.stage==='build') continue;
    const eta=etaTo(job.tx,job.tz,player);
    if (eta>most) {most=eta;worst=job;}
  }
  return worst;
}

const SQUARE=512;
/** The 512 m squares whose sources to send for, soonest first: the disc's rim at rest, the way ahead on the move. */
export function scoutSquares(player,radius,rim=64) {
  const {x,z,vx,vz}=player,speed=Math.hypot(vx,vz),reach=speed>3?Math.min(2600,speed*34):0,span=Math.max(radius+rim,reach),out=[];
  for (let bz=Math.floor((z-span)/SQUARE);bz<=Math.floor((z+span)/SQUARE);bz++) for (let bx=Math.floor((x-span)/SQUARE);bx<=Math.floor((x+span)/SQUARE);bx++) {
    const b=[bx*SQUARE,bz*SQUARE,(bx+1)*SQUARE,(bz+1)*SQUARE];
    if (gapToBox(x,z,b)>radius+rim && !(reach>0 && gapToPath(b,player,reach)<300)) continue;
    out.push({key:`${bx},${bz}`,bx,bz,eta:needOf(b,player)});
  }
  return out.sort((a,b)=>a.eta-b.eta);
}
