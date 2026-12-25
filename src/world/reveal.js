// When a standing tile is drawn, and how its buffers get to the card.
import {gapTo} from './scheduler.js';

// Tiles nearer than this are shown at once; the others from radius+SHOW, having sent this many bytes to the card a frame
// over the AHEAD metres before that.
export const SOON=300;
const SHOW=70,AHEAD=220,LOAD=1.6e6;

export class Reveal {
  constructor(world) {
    this.world=world;
    this.staging=null; // a tile whose buffers are on their way to the card
  }
  /**
   * Shows what has come near enough. A tile made ahead of a flight stands (ground, colliders, lanes) from the moment it is
   * here, but the far country goes on being drawn in its place until it is as near as tiles come at rest: full detail a
   * kilometre off is many draws and no more to see. Its buffers go to the card over the frames before that, out of sight;
   * sent all at once, with the frame that shows it, a city tile stopped that frame.
   */
  update(x,z,idle) {
    if (idle) this.trickle(x,z);
    const s=this.staging;
    if (s) {
      // A turn or a leap can put an unfinished upload under the player.
      // Restore the temporary zero draw ranges before making the tile visible.
      if (this.world.tiles.get(s.tile.key)===s.tile && (this.world.quick || gapTo(x,z,s.tile.tx,s.tile.tz)<SOON)) {
        this.show(s.tile);
        return;
      }
      this.stage(s);
      if (s.wait) return;
    }
    this.prepare();
    let next=null,least=Infinity;
    for (const tile of this.world.tiles.values()) {
      // A tile built in stages may wait for its close detail (stages.js).
      if (tile.shown || tile.waiting) continue;
      const gap=gapTo(x,z,tile.tx,tile.tz);
      // Sent ahead, it shows as it comes near the player, or near the eye where that stands far behind (a ball in flight).
      const eye=this.world.eye,seen=tile.sent1 && eye && gapTo(eye.x,eye.z,tile.tx,tile.tz)<this.world.radius*.9;
      if (gap<SOON || this.world.quick || tile.sent1 && (gap<this.world.radius+SHOW || seen)) {this.show(tile);return;}
      // A place asked for besides the player's (world.also: where a ball in flight comes down) is sent whole, nearest the way first.
      const asked=!tile.sent1 && this.world.also?.some(a=>a.send && gapTo(a.x,a.z,tile.tx,tile.tz)<=a.r);
      if (!tile.sent1 && (asked || gap<this.world.radius+SHOW+AHEAD) && (asked?-1e6+gap:gap)<least) {least=asked?-1e6+gap:gap;next=tile;}
    }
    if (!next) return;
    // Only what will be in the picture: what lies behind is sent if the player ever turns to it.
    for (const mesh of next.group.children) mesh.visible=false;
    this.world.near?.again(next);
    next.group.visible=true;
    const whole=least<0;
    this.staging={tile:next,wait:next.group.children.filter(m=>!m.userData.packet.fade && (whole || this.ahead(m.geometry.boundingSphere))),sent:[],textured:false,whole};
  }
  /** A tile that has come has its shaders made on the side, one tile at a time, so that whenever it is shown nothing waits. */
  prepare() {
    const r=this.world.renderer;
    // Where render/prepare.js links what a tile brings as it is installed (the game, the sim stage: world.prepares), this would link it again.
    if (this.world.prepares || this.preparing || !r?.compileAsync || !this.world.view) return;
    for (const tile of this.world.tiles.values()) {
      if (tile.prepared || tile.shown) continue;
      tile.prepared=true;
      const was=tile.group.children.map(m=>m.visible),seen=tile.group.visible;
      tile.group.visible=true;
      for (const m of tile.group.children) if (!m.userData.packet?.fade) m.visible=true;
      this.preparing=r.compileAsync(tile.group,this.world.view,this.world.scene).catch(()=>{}).finally(()=>{this.preparing=null;});
      tile.group.visible=seen;
      tile.group.children.forEach((m,i)=>{m.visible=was[i];});
      return;
    }
  }
  show(tile) {
    if (this.staging?.tile===tile) {this.restore(this.staging);this.staging=null;}
    tile.shown=true;
    tile.group.visible=true;
    for (const mesh of tile.group.children) if (!mesh.userData.packet.fade) mesh.visible=true;
    this.world.instancer?.add(tile.key,tile.instances,tile);
    this.cast(tile);
    this.world.stream?.show(this.world,tile);
    if (this.world.distant) this.world.distant.dirty=true; // the far ground gives way in the same frame
  }
  /** Stands but is not drawn: the far country takes its place again. */
  hide(tile) {
    if (this.staging?.tile===tile) {this.restore(this.staging);this.staging=null;}
    tile.shown=false;
    tile.group.visible=false;
    this.world.instancer?.remove(tile.key);
    this.cast(tile);
    if (this.world.distant) this.world.distant.dirty=true;
  }
  /** Its casters came or went: only the shadow maps that reach them are drawn again (render/sun.js). */
  cast(tile) {
    if (!tile.bounds || !this.world.castersNear) {this.world.castersDirty=true;return;}
    const b=[tile.bounds[0]-64,Infinity,tile.bounds[1]-64,tile.bounds[2]+64,-Infinity,tile.bounds[3]+64];
    for (const p of tile.packets ?? []) if (p.bounds) for (let i=0;i<6;i++) b[i]=i<3?Math.min(b[i],p.bounds[i]):Math.max(b[i],p.bounds[i]);
    // Trees and poles stand on the ground: as tall as the tallest.
    b[4]+=45;
    const s=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2];
    if (s.every(Number.isFinite)) this.world.castersNear(...s);
    else this.world.castersDirty=true;
  }
  restore(s) {
    for (const mesh of s.sent.splice(0)) {mesh.visible=false;mesh.frustumCulled=true;mesh.geometry.setDrawRange(0,Infinity);}
  }
  /** One frame's share of a tile on its way to the card. */
  stage(s) {
    const {tile}=s;
    this.restore(s);
    if (this.world.tiles.get(tile.key)!==tile) {this.staging=null;s.wait=null;return;}
    if (!s.textured) {
      s.textured=true;
      this.world.renderer?.initTexture(tile.source.cover);
      // Sent whole, ahead of a ball: its shaders are made on the side first, so that neither sending nor showing it waits on them.
      if (s.whole && !this.world.prepares && this.world.renderer?.compileAsync && this.world.view) {
        const was=tile.group.children.map(m=>m.visible);
        for (const m of s.wait) m.visible=true;
        s.since=performance.now();
        s.compiling=this.world.renderer.compileAsync(tile.group,this.world.view,this.world.scene).catch(()=>{}).finally(()=>{s.compiling=null;});
        tile.group.children.forEach((m,i)=>{m.visible=was[i];});
      }
      return;
    }
    if (s.compiling && performance.now()-s.since<4000) return;
    if (!s.wait.length) {
      this.staging=null;s.wait=null;
      tile.sent1=true;
      tile.group.visible=false;
      return;
    }
    // A mesh that draws nothing is sent all the same.
    for (let bytes=0;s.wait.length && s.sent.length<48 && (!bytes || bytes<LOAD);) {
      const mesh=s.wait.pop(),g=mesh.geometry;
      for (const a of [...Object.values(g.attributes),g.index]) bytes+=a.array.byteLength;
      Object.assign(mesh,{visible:true,frustumCulled:false});
      g.setDrawRange(0,0);
      s.sent.push(mesh);
    }
  }
  /** Is a sphere in the picture, or near its edge? */
  ahead({center,radius}) {
    if (!this.world.view?.fov) return true;
    const e=this.world.view.matrixWorld.elements,x=center.x-e[12],y=center.y-e[13],z=center.z-e[14],d=Math.hypot(x,y,z) || 1,half=Math.atan(Math.tan(this.world.view.fov*Math.PI/360)*Math.hypot(1,this.world.view.aspect))+.15;
    return d<radius*1.5 || Math.acos(Math.max(-1,Math.min(1,-(x*e[8]+y*e[9]+z*e[10])/d)))-Math.asin(Math.min(1,radius/d))<half;
  }
  /** Nothing else to do: what stands near but out of the picture goes to the card, so that turning about does not send it all at once. */
  trickle(x,z) {
    if (this.world.quick || !this.world.view) return;
    for (const tile of this.world.tiles.values()) {
      if (tile.sent || !tile.shown || gapTo(x,z,tile.tx,tile.tz)>SOON) continue;
      let bytes=0,left=false;
      for (const mesh of tile.group.children) {
        const {packet,sent}=mesh.userData,g=mesh.geometry;
        // Casters are sent with the shadows; what is in the picture sends itself.
        if (sent || mesh.castShadow || packet.fade) continue;
        left=true;
        if (bytes>LOAD/2 || !mesh.visible || !mesh.frustumCulled || this.ahead(g.boundingSphere)) continue;
        for (const a of [...Object.values(g.attributes),g.index]) bytes+=a.array.byteLength;
        this.world.near.warm(mesh);
      }
      tile.sent=!left;
      if (bytes) return;
    }
  }
}
