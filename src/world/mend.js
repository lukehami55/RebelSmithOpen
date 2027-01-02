// A tile whose laser survey, crop labels or any other source did not come in time is made without it and says so (tile.degraded). It is
// made again here while it stands, and the whole tile takes its place only where nobody sees it happen: behind the loading screen, while
// the tile and the shadows it throws are out of the picture, or where it is so small in it, or so well hidden by hills and houses, that a
// tile could take the far country's place there too (reveal.js). Until then the better one is kept in hand.
import * as THREE from 'three';
import {gapTo} from './scheduler.js';
import {better,mapless} from './map-outage.js';

const FIRST=6000,MOST=120000,TRIES=9; // ms before the first try, and between tries that find nothing new; tries for one tile
const BOUNDLESS=3000; // the ground's buffers claim every height (gen/ground/mesh.js)
const HELD=7,CLOSE=2; // better tiles kept in hand at once, and of these the ones that stand where the eye is and may wait long

/** Marks of a tile that lacks nothing one could see: it stands on the next service's photographs, or the catalogue did not tell their year. */
const whole=d=>/^photographs: stand-in( \d+)?$/.test(d) || d==='photo dates';
/** Made without the table of homes, the 1 m survey, the lanes of its streets or any sharp photograph: its houses, walls or streets are of other kinds than they will be, and the player may be on the way to them. */
const other=tile=>tile.degraded.some(d=>d==='homes table' || d==='1 m survey' || d==='road facts' || /^photographs: .*(none|mosaic|hurry)/.test(d));
const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),STILL={x:0,y:1,z:0};
/** Is nothing of these buffers, nor of the shadows they throw, in the picture? light: the way to the sun. */
export function unseen(camera,bounds,packets,light=STILL) {
  let low=Infinity,high=-Infinity;
  for (const p of packets) if (p.bounds) {low=Math.min(low,p.bounds[1]);high=Math.max(high,p.bounds[4]);}
  if (low>high) return false;
  low-=5;high+=25; // trees and poles are not among the buffers
  const flat=Math.hypot(light.x,light.z),far=flat>1e-4?Math.min(260,(high-low)*flat/Math.max(.12,light.y))/flat:0,sx=-light.x*far,sz=-light.z*far;
  const w=bounds[0]-12,n=bounds[1]-12,e=bounds[2]+12,s=bounds[3]+12;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  // All of the block and of its shadow beyond one side of the picture.
  return frustum.planes.some(({normal:m,constant})=>{
    const x=m.x>0?e:w,z=m.z>0?s:n,ground=m.x*x+m.z*z+constant;
    return ground+m.y*(m.y>0?high:low)<0 && ground+m.x*sx+m.z*sz+m.y*(m.y>0?high:low)<0;
  });
}

export class Mender {
  constructor(world,{unseenBy=unseen}={}) {
    Object.assign(this,{world,unseenBy});
    this.atOnce=false; // for the tools: a camera that never turns gets each better tile as it comes
    this.reset();
  }
  reset() {
    this.known=new WeakMap(); // tile -> {since, tries}
    this.jobs=new Map(); // key -> {tile, worker, at}
    this.hand=new Map(); // key -> {tile, data}
    this.rest=0; // no try before
    this.fails=0;
    this.wide=false; // the last try found something: more than one at a time
    this.held=false; // a game that has planned on the town as it stands, and gives it back as it was: nothing is put in, nothing asked for
    this.count={tried:0,failed:0,mended:0,gone:0,last:''};
  }
  /** For the tools. owing: tiles that stand without a source and are still to be asked for. */
  report() {
    let owing=0;
    for (const tile of this.world.tiles.values()) owing+=tile.degraded.length>0 && !((this.known.get(tile)?.tries ?? 0)>=TRIES || tile.rest || broken(tile));
    return {...this.count,trying:this.jobs.size,hand:this.hand.size,owing};
  }

  /** Is there something that may still come if it is waited for behind the loading screen? Until the first try that finds nothing new.
   *  A whole photograph of the next service is no such thing: the first one is silent, and its answer would be waited for in vain. */
  get hopeful() {return !this.count.failed && [...this.world.tiles.values()].some(t=>t.degraded.some(d=>!whole(d)) && !mapless(t) && !t.rest);}

  /** Each frame. */
  update(now=performance.now()) {
    const w=this.world;
    for (const [key,h] of this.hand) if (w.tiles.get(key)!==h.tile) {
      // The player left it behind meanwhile: the whole one waits for them on the shelf.
      this.hand.delete(key);
      if (!w.tiles.has(key) && !w.pending.has(key) && !h.data.degraded.length) w.keep(h.data);
    }
    for (const [key,j] of this.jobs) if (w.tiles.get(key)!==j.tile || w.owed || w.pending.size>w.workers.length && !other(j.tile)) this.cancel(key,j);
    if (this.held) return;
    // One a frame, and never in the frame in which another tile is put in.
    if (this.hand.size && !w.fresh && !w.queue.length) for (const [key,{tile,data}] of this.hand) {
      if (w.quick || this.atOnce || !tile.shown || w.view && (this.hidden(tile,data.meshes) || w.reveal?.slight(tile,now))) {
        this.hand.delete(key);
        w.exchange(tile,data);
        this.count.mended++;
        break;
      }
    }
    // The last few of a first round may take a minute each; the workers that are done need not wait for them.
    if (w.owed || now<this.rest || this.hand.size+this.jobs.size>=HELD) return;
    const busy=w.pending.size>(w.workers.length>>2) || w.queue.length>0;
    if (this.jobs.size>=(this.wide?Math.max(1,Math.min(3,w.workers.length-2)):1)) return;
    const next=this.next(now,busy);
    if (next) this.ask(next,now);
  }
  /** Out of the picture, with its shadow? */
  hidden(tile,more=[]) {
    const w=this.world,[x0,z0,x1,z1]=tile.bounds,parts=[...tile.packets,...more].filter(p=>p.bounds && p.bounds[4]-p.bounds[1]<BOUNDLESS);
    // The ground does not say how high it lies: it is asked.
    for (const x of [x0+1,(x0+x1)/2,x1-1]) for (const z of [z0+1,(z0+z1)/2,z1-1]) {const y=w.groundAt?.(x,z)?.y;if (Number.isFinite(y)) parts.push({bounds:[x,y-8,z,x,y+8,z]});}
    return Boolean(w.view) && this.unseenBy(w.view,tile.bounds,parts,w.light);
  }
  /** Does the eye stand in or right beside this tile? */
  close(tile) {const f=this.world.focus;return Boolean(f) && gapTo(f[0],f[1],tile.tx,tile.tz)<20;}
  /** The tile to try: one whose homes or walls are other than they will be, then the least often tried, then one that is out of the picture, then the nearest. busy: only one of the first kind, which waits for no quiet moment. */
  next(now,busy=false) {
    const w=this.world,[x,z]=w.focus ?? [0,0];
    let best=null,least=Infinity,near=0;
    for (const {tile} of [...this.hand.values(),...this.jobs.values()]) near+=this.close(tile);
    for (const tile of w.tiles.values()) {
      if (!tile.degraded.length || busy && !other(tile) || this.jobs.has(tile.key) || this.hand.has(tile.key)) continue;
      let k=this.known.get(tile);
      if (!k) this.known.set(tile,k={since:now,tries:0});
      // Behind the loading screen the street map is asked for by the one who watches it (map-outage.js).
      if (now-k.since<FIRST || k.tries>=TRIES || w.quick && mapless(tile) || tile.rest || broken(tile) || near>=CLOSE && this.close(tile)) continue;
      const score=(other(tile) && k.tries<3?0:1e7)+k.tries*1e5+(w.view && this.hidden(tile)?0:1e4)+gapTo(x,z,tile.tx,tile.tz);
      if (score<least) {least=score;best=tile;}
    }
    return best;
  }
  ask(tile,now) {
    const w=this.world,used=new Set([...this.jobs.values()].map(j=>j.worker));
    // Not the worker with the block's own sources: it lost them once already, and a fresh one shares the work.
    let worker=w.workers.length-1;
    while (worker>0 && used.has(worker)) worker--;
    this.known.get(tile).tries++;
    this.count.tried++;
    this.jobs.set(tile.key,{tile,worker,at:now});
    w.workers[worker].postMessage({type:'load',key:tile.key,tx:tile.tx,tz:tile.tz,way:false,origin:w.origin,epoch:w.epoch,allow:false,stages:0,mend:tile.degraded});
  }
  cancel(key,job) {
    this.jobs.delete(key);
    const k=this.known.get(job.tile);
    if (k) k.tries--; // it was not the service that failed
    this.world.workers[job.worker]?.postMessage({type:'cancel',key,mend:true});
  }
  /** A message of a tile made again. */
  receive(data) {
    const job=this.jobs.get(data.key),now=performance.now();
    if (!job) return;
    this.jobs.delete(data.key);
    if (this.world.tiles.get(data.key)!==job.tile) return;
    if (data.type==='tile' && better(job.tile.degraded,data.degraded)) {
      this.hand.set(data.key,{tile:job.tile,data});
      this.fails=0;
      this.rest=0;
      this.wide=true;
      return;
    }
    this.count.failed++;
    this.count.last=String(data.message ?? data.degraded).slice(0,120);
    this.wide=false;
    this.rest=now+Math.min(MOST,FIRST*2**this.fails++);
  }
}
/** Has the player changed something here? Then it stays as they left it. Parked cars are no sign of it: traffic takes over every one near the player. */
const broken=tile=>tile.colliders.some(c=>c.gone && !c.taken && c.kind!=='car');
