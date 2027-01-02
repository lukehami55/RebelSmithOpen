// When a standing tile is drawn, and how its buffers get to the card.
import {gapTo} from './scheduler.js';
import {NOTICE,sizeInPicture} from './entry.js';
import {UNSEEN} from './sight.js';

// Tiles nearer than this are shown at once; the others from radius+SHOW, having sent this many bytes to the card a frame
// over the AHEAD metres before that.
export const SOON=300;
const SHOW=70,AHEAD=220,LOAD=1.6e6;
// A tile that comes late (world.late: still being made when the player came in, or when it came near) waits until it can take its place
// unnoticed, but not nearer than HOLD metres or REACH seconds, nor for someone faster than FAST (m/s).
const HOLD=210,REACH=6,FAST=45,ASK=120; // ASK: ms between two looks at one tile
// For someone who stands still that moment may never come: after LONG ms in full view it goes in all the same, and what stood for it melts away.
// One at a time: the next when GAP ms have passed.
const LONG=10000,STILL=2,GAP=2000; // STILL: m/s
// The far country stands for a tile until all it draws with is ready (world.fitted: render/prepare.js), but for at most LINK ms (near, far
// off), and not where the player is about to stand on it.
const LINK=[3000,8000],STAND=40;

export class Reveal {
  constructor(world) {
    this.world=world;
    this.staging=null; // a tile whose buffers are on their way to the card
  }
  /** Is this tile so near that it is drawn as it comes? */
  at(tile,gap) {return this.world.quick || gap<(this.world.late?.has(tile.key)?Math.min(SOON,Math.max(HOLD,this.speed*REACH)):SOON);}
  /** Can it be drawn, or sent to the card, without a first use of anything holding the frame? */
  ready(tile,gap,now=performance.now()) {
    const w=this.world;
    if (tile.ready || !w.fitted || w.quick || gap<STAND) return true;
    tile.metAt ??= now;
    return tile.ready=now-tile.metAt>LINK[gap<SOON?0:1] || w.fitted(tile);
  }
  get speed() {const p=this.world.player;return Math.hypot(p?.vx ?? 0,p?.vz ?? 0);}
  /** Too fast to wait for a moment that nobody can tell? Not on the way down to the start (stream.active: in play), which looks fast too. */
  get rushed() {return this.speed>FAST && Boolean(this.world.stream?.active);}
  /** Has it waited long enough in the sight of someone who does not move? On the move it comes near or out of the picture by itself. */
  long(tile,now=performance.now()) {
    if (this.speed>STILL) {tile.plainAt=0;return false;}
    if (now-(tile.plainAt||=now)<=LONG || now-(this.longAt ?? -Infinity)<GAP) return false;
    this.longAt=now;
    return true;
  }
  /** May it take the far country's place now? Always, unless it came late (world.late): then where nobody can tell. */
  unnoticed(tile,gap,now=performance.now()) {
    const w=this.world;
    if (!w.late?.has(tile.key) || !w.view || gap>w.radius) return true;
    return this.slight(tile,now) ?? w.mend.hidden(tile);
  }
  /** Does it take so little of the picture, or lie so far behind hills and houses, that another may stand in its place and nobody can tell? null: it is not
   *  in the picture at all, though its shadow may be. Looked at now and then: false between. */
  slight(tile,now=performance.now()) {
    const w=this.world;
    if (now<(tile.askAt ?? 0)) return false;
    tile.askAt=now+ASK;
    if (!tile.lies) {
      let low=Infinity,high=-Infinity;
      const [x0,z0,x1,z1]=tile.bounds;
      for (const x of [x0+1,(x0+x1)/2,x1-1]) for (const z of [z0+1,(z0+z1)/2,z1-1]) {const y=w.groundAt(x,z)?.y;if (Number.isFinite(y)) {low=Math.min(low,y);high=Math.max(high,y+8);}}
      // The ground's buffers claim every height.
      for (const p of tile.packets) if (p.bounds && p.bounds[4]-p.bounds[1]<3000) high=Math.max(high,p.bounds[4]);
      tile.lies=[low-2,high];
    }
    w.view.updateMatrixWorld();
    const size=sizeInPicture(w.view,tile.bounds,...tile.lies);
    return size>0?size<=NOTICE || this.behind(tile,now):null;
  }
  /** Does it lie behind hills or houses? Trees are given room to look over them. */
  behind(tile,now) {
    const d=this.world.distant;
    if (!d?.sight) return false;
    const e=this.world.view.matrixWorld.elements,s=this.sight,age=s?now-s.at:Infinity;
    // What was hidden a moment ago says nothing once the eye has turned or moved on; it is looked at anew, but not at every frame.
    const moved=s && (e[8]*s.e[8]+e[9]*s.e[9]+e[10]*s.e[10]<.9996 || Math.hypot(e[12]-s.e[12],e[13]-s.e[13],e[14]-s.e[14])>4);
    if (moved && age<ASK/2) return false;
    if (moved || age>ASK*1.5) this.sight={at:now,e:e.slice(),shares:d.sight(this.world.view,25,false,96)};
    return !(this.sight.shares.get(tile.key)>UNSEEN);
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
      if (this.world.tiles.get(s.tile.key)===s.tile && this.at(s.tile,gapTo(x,z,s.tile.tx,s.tile.tz))) {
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
      if (gap<this.world.radius+SHOW+AHEAD && !this.ready(tile,gap)) continue;
      // Sent ahead, it shows as it comes near the player, or near the eye where that stands far behind (a ball in flight).
      const eye=this.world.eye,seen=tile.sent1 && eye && gapTo(eye.x,eye.z,tile.tx,tile.tz)<this.world.radius*.9;
      if (this.at(tile,gap) || tile.sent1 && (gap<this.world.radius+SHOW || seen) && (this.rushed || this.unnoticed(tile,gap) || this.long(tile))) {this.show(tile);return;}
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
    // It could not wait to be out of sight: what stands for it melts away (horizon.js) rather than being gone in one frame.
    if (!this.world.quick && this.world.late?.has(tile.key) && !this.unnoticed(Object.assign(tile,{askAt:0}))) tile.melting=performance.now();
    if (this.staging?.tile===tile) {this.restore(this.staging);this.staging=null;}
    const {borne}=this.world;
    borne?.came(tile);
    tile.shown=true;
    this.world.late?.delete(tile.key);
    tile.group.visible=true;
    for (const mesh of tile.group.children) if (!mesh.userData.packet.fade) mesh.visible=borne?.stands(mesh.userData.packet) ?? true;
    this.world.instancer?.add(tile.key,borne?.of(tile) ?? tile.instances,tile);
    this.cast(tile);
    this.world.stream?.show(this.world,tile);
    if (this.world.distant) this.world.distant.dirty=true; // the far ground gives way in the same frame
  }
  /** Stands but is not drawn: the far country takes its place again. */
  hide(tile) {
    if (this.staging?.tile===tile) {this.restore(this.staging);this.staging=null;}
    tile.shown=false;tile.melting=0;
    tile.group.visible=false;
    this.world.borne?.went(tile);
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
