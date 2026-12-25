// Close detail of the standing tiles. It has dithered away by its packet's fade[1], so beyond that it is not drawn, and
// well beyond it is not even held: folded (core/fold.js) it weighs a third and the card has none of it. It is brought out
// some way before it can be seen and put away some way after.
import {spread,tuck} from '../core/fold.js';
import {gapTo} from './scheduler.js';

const OPEN=110,LEAVE=240,BUDGET=2.2,LATE=14,SLACK=.01;
const boxGap2=([x0,y0,z0,x1,y1,z1],{x,y,z})=>Math.max(x0-x,0,x-x1)**2+Math.max(y0-y,0,y-y1)**2+Math.max(z0-z,0,z-z1)**2;

export class NearDetail {
  constructor(world) {
    this.world=world;
    this.hooks=new Set(); // (tile,packet): detail came out
    this.wanted=0; // should be out by now and is not yet
    this.warming=[];
    this.gone=0; // metres the eye has gone in all: nothing about a packet can change before it has gone as far as from the next bound
    this.at=null;
  }
  /** The entries of a tile; packets that were never folded have their mesh already. */
  entries(tile) {
    const out=[],meshes=new Map(tile.group.children.map(m=>[m.userData.packet,m]));
    for (const packet of tile.packets) if (packet.fade) out.push({tile,packet,mesh:meshes.get(packet) ?? null});
    tile.fadeMost=out.reduce((n,e)=>Math.max(n,e.packet.fade[1]),0);
    tile.rest=0;
    return out;
  }
  /** Its meshes were shown or hidden by another hand: each is looked at anew. */
  again(tile) {
    tile.rest=0;
    for (const e of tile.fading ?? []) e.rest=0;
  }
  update(x,z,eye) {
    for (const mesh of this.warming.splice(0)) {mesh.frustumCulled=true;mesh.geometry.setDrawRange(0,Infinity);}
    const wanted=[],{at}=this;
    if (at) {this.gone+=Math.hypot(eye.x-at.x,eye.y-at.y,eye.z-at.z);at.x=eye.x;at.y=eye.y;at.z=eye.z;} else this.at={x:eye.x,y:eye.y,z:eye.z};
    const {gone}=this;
    for (const tile of this.world.tiles.values()) {
      if (tile.rest>gone || !tile.fading.length || !tile.out && gapTo(x,z,tile.tx,tile.tz)>tile.fadeMost+OPEN+60) continue;
      tile.out=0;
      let rest=Infinity;
      for (const e of tile.fading) {
        if (!(e.rest>gone)) {
          const {packet}=e,end=packet.fade[1],away=Math.sqrt(boxGap2(packet.bounds,eye));
          let still=Infinity; // metres to the nearest bound that means something to it as it is
          if (e.mesh) {
            e.mesh.visible=away<end;
            still=Math.abs(away-end);
            if (packet.folded && away>end+LEAVE && !packet.touched) {this.close(e);still=0;}
            else if (packet.folded) still=Math.min(still,Math.abs(end+LEAVE-away));
          } else if (packet.folded) {
            still=away-end-OPEN;
            if (still<0) wanted.push({e,short:away-end});
          }
          e.rest=gone+still-SLACK;
        }
        if (e.mesh) tile.out++;
        if (e.rest<rest) rest=e.rest;
      }
      tile.rest=rest;
    }
    this.wanted=0;
    if (!wanted.length) return;
    wanted.sort((a,b)=>a.short-b.short);
    const began=performance.now();
    for (const [k,{e,short}] of wanted.entries()) {
      const spent=performance.now()-began;
      if (k && spent>(short<0 || this.world.quick?LATE:BUDGET)) {this.wanted=wanted.length-k;break;}
      this.open(e,short<0);
    }
  }
  open(e,seen) {
    const {tile,packet}=e,{destroyed}=this.world;
    spread(packet);
    for (const p of packet.parts ?? []) if (destroyed.has(p.id)) {packet.index.fill(packet.index[p.start],p.start,p.start+p.count);packet.touched=true;}
    const mesh=e.mesh=this.world.mesh(packet,tile.source);
    e.rest=tile.rest=0;
    if (!mesh) {tile.fading.splice(tile.fading.indexOf(e),1);return;}
    tile.group.add(mesh);
    tile.out=(tile.out ?? 0)+1;
    tile.nearVersion=(tile.nearVersion ?? 0)+1;
    for (const f of this.hooks) f(tile,packet);
    mesh.visible=true;
    if (seen) return;
    this.warm(mesh);
  }
  /** Sent to the card with this frame, drawn when its time comes. */
  warm(mesh) {
    mesh.frustumCulled=false;
    mesh.geometry.setDrawRange(0,0);
    this.warming.push(mesh);
  }
  close(e) {
    e.tile.group.remove(e.mesh);
    e.mesh.geometry.dispose();
    e.mesh=null;
    tuck(e.packet);
    e.tile.nearVersion=(e.tile.nearVersion ?? 0)+1;
  }
  /** A tile leaves: what was brought out is put away, unless it was changed. */
  leave(tile) {
    for (const e of tile.fading) if (e.mesh && e.packet.folded && !e.packet.touched) tuck(e.packet);
  }
}
