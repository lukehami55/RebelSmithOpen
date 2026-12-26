// Tiles built in stages. A tile is first made without its close detail (building trim) and its lanes: what a tile needs to be seen
// from beyond that detail's fade is all there, byte for byte as a whole tile has it. The worker that made it holds it, and makes the
// rest (stage 3) when the eye comes near enough that the detail would start to dither in a few seconds later, or lanes are wanted.
// What stage 3 adds was never drawn yet, so nothing in view changes.
import {gapTo} from './scheduler.js';
import {SOON} from './reveal.js';

// Off by default: measured, stage 2 saved no worker time and stage 3 added 25-83 ms a tile (perfaudit A-report.md). ?stages=1 for the experiment.
export const STAGED=new URLSearchParams(globalThis.location?.search ?? '').get('stages')==='1';
// Building trim has dithered away by 330 m (gen/buildings/shell.js FADE.eave); traffic keeps cars within 610 m (game/traffic.js).
const TRIM=330,LANES=640,LEAD=2.5,MARGIN=60,WAIT=4000;

export class Stages {
  constructor(world) {
    this.world=world;
    this.asked=new Map(); // key -> {at, parts, gap, speed}
    this.refills=new Set();
    this.forced=0;
    this.made=0;
    this.skipped=0;
    this.last=null;
    this.log=[]; // for the tools: [key, part, asked at, came at, gap when asked (m), gap when it came (m), worker ms, refilled, closing speed m/s, held back until it came]
  }
  /** A tile message came: a staged one waits for its rest. */
  installed(tile,job) {
    if (!tile.staged) return;
    this.made++;
    tile.worker=job?.worker ?? -1;
    let lo=Infinity,hi=-Infinity;
    for (const p of tile.packets) {lo=Math.min(lo,p.bounds[1]);hi=Math.max(hi,p.bounds[4]);}
    tile.heights=[lo,hi];
    tile.rest={trim:true,lanes:true};
    // Already within the trim's reach (a late tile, or arrival): it is not shown until its trim is here, so nothing dithers in at once.
    const e=this.world.eye;
    if (e && this.gapOf(tile,e)<TRIM+MARGIN) {
      tile.waiting=performance.now();
      this.ask(tile,'trim',this.gapOf(tile,e),0,tile.waiting);
    }
  }
  gapOf(tile,e) {
    const flat=gapTo(e.x,e.z,tile.tx,tile.tz),[lo,hi]=tile.heights;
    return Math.hypot(flat,Math.max(0,lo-e.y,e.y-hi));
  }
  /** Each frame: ask for the rest of the tiles the eye is closing in on. */
  update(eye,now=performance.now()) {
    const prev=this.last;
    this.last={x:eye.x,y:eye.y,z:eye.z,at:now};
    if (!prev || now-prev.at<=0) return;
    // How fast the eye closes in, any way it moves (a drone coming down too).
    const dt=(now-prev.at)/1000,speed=dt>0 && dt<1?Math.hypot(eye.x-prev.x,eye.y-prev.y,eye.z-prev.z)/dt:0,lead=speed*LEAD+MARGIN;
    for (const tile of this.world.tiles.values()) {
      // A tile held back for its trim is shown anyway if that is lost (the count says how often).
      if (tile.waiting && now-tile.waiting>WAIT) {this.forced++;this.show(tile);}
      if (!tile.rest) continue;
      const flat=gapTo(eye.x,eye.z,tile.tx,tile.tz),[lo,hi]=tile.heights,up=Math.max(0,lo-eye.y,eye.y-hi),gap=Math.hypot(flat,up);
      if (tile.rest.trim && !this.asked.has(tile.key+'|trim') && gap<TRIM+lead) this.ask(tile,'trim',gap,speed,now);
      if (tile.rest.lanes && !this.asked.has(tile.key+'|lanes') && flat<LANES+lead) this.ask(tile,'lanes',gap,speed,now);
    }
  }
  ask(tile,part,gap,speed,now) {
    this.asked.set(tile.key+'|'+part,{at:now,gap,speed});
    const w=this.world,worker=w.builders[tile.worker];
    if (worker) worker.postMessage({type:'detail',key:tile.key,epoch:w.epoch,part});
    else this.refill(tile);
  }
  /** The worker no longer holds it: the whole tile is made again and only what was missing is taken from it. */
  refill(tile) {
    const w=this.world,k=w.workers.length?Math.floor(Math.random()*w.workers.length):-1;
    if (k<0 || this.refills.has(tile.key)) return;
    this.refills.add(tile.key);
    w.workers[k].postMessage({type:'load',key:tile.key,tx:tile.tx,tz:tile.tz,way:false,origin:w.origin,epoch:w.epoch,allow:true});
  }
  /** Messages for this: stage 3, or a whole tile made for a refill. Returns true when taken. */
  receive(data) {
    if (data.type==='tile' && this.refills.has(data.key) && this.world.tiles.has(data.key)) {
      this.refills.delete(data.key);
      const meshes=data.meshes.filter(p=>p.material==='bldgDetail' && p.lod==='near');
      const tile=this.world.tiles.get(data.key);
      if (tile?.rest?.trim) this.apply(data.key,{part:'trim',meshes,refill:true});
      if (tile?.rest?.lanes) this.apply(data.key,{part:'lanes',meshes:[],meta:{lanes:data.meta.lanes,links:data.meta.links},refill:true});
      return true;
    }
    if (data.type!=='detail') return false;
    if (data.missing) {const tile=this.world.tiles.get(data.key);if (tile?.rest) this.refill(tile);return true;}
    this.apply(data.key,data);
    return true;
  }
  apply(key,{part,meshes=[],meta=null,timing,refill=false}) {
    const w=this.world,tile=w.tiles.get(key),asked=this.asked.get(key+'|'+part);
    if (!tile?.rest?.[part]) return;
    tile.rest[part]=false;
    // Whole now: kept on the shelf and put back as a whole tile.
    if (!tile.rest.trim && !tile.rest.lanes) {tile.rest=null;tile.made.staged=false;}
    // tile.packets and tile.meta are the message's own: the shelf keeps the tile whole from now on.
    const held=Boolean(part==='trim' && tile.waiting);
    if (held) this.show(tile);
    if (meshes.length) {
      tile.packets.push(...meshes);
      for (const packet of meshes) {
        if (packet.folded && !packet.open) continue;
        const mesh=w.mesh(packet,tile.source);
        if (mesh) tile.group.add(mesh);
      }
      tile.parts=null;
      for (const id of w.destroyed) w.raze(tile,id);
      tile.fading=w.near.entries(tile);
    }
    if (meta) {
      Object.assign(tile.meta,meta);
      w.unmergeLanes(tile);
      w.mergeLanes(tile);
    }
    if (asked && w.eye) {
      const e=w.eye,flat=gapTo(e.x,e.z,tile.tx,tile.tz),[lo,hi]=tile.heights,gap=Math.hypot(flat,Math.max(0,lo-e.y,e.y-hi));
      if (this.log.length<20000) this.log.push([key,part,Math.round(asked.at),Math.round(performance.now()),Math.round(asked.gap),Math.round(gap),timing?.all ?? null,refill,Math.round(asked.speed),held]);
    }
  }
  show(tile) {
    const w=this.world;
    tile.waiting=0;
    if (w.quick || !w.focus || gapTo(w.focus[0],w.focus[1],tile.tx,tile.tz)<SOON) w.reveal.show(tile);
  }
  /** A tile still waiting for its rest is not kept on the shelf: its worker lets go of what the rest is made from. */
  shelvable(tile) {return !tile.rest;}
  dropped(tile) {
    if (tile.rest?.trim) this.skipped++; // let go without ever needing its close detail
    for (const part of ['trim','lanes']) this.asked.delete(tile.key+'|'+part);
    this.refills.delete(tile.key);
  }
  reset() {this.asked.clear();this.refills.clear();this.last=null;}
}
