// Measurements use the visit clock. No GPU readback and no timers between frames.
import {Box3,Frustum,Matrix4} from 'three';
import {gapTo} from './scheduler.js';
import {sampleSurface} from './surface-index.js';

// Largest complete disc, capped at the requested ring. The road disc also
// requires settled lane heights. No road evidence means no road radius.
export function coverage(world) {
  const [x,z]=world.focus;
  let ground=world.radius,road=world.radius,nearest=Infinity;
  for (const key of world.needed(x,z)) {
    const tile=world.tiles.get(key);
    if (!tile?.shown || !tile.index || tile.waiting || tile.rest?.lanes) {
      const [tx,tz]=key.split(',').map(Number),d=gapTo(x,z,tx,tz);
      if (!tile?.shown || !tile.index || tile.waiting) ground=Math.min(ground,d);
      road=Math.min(road,d);
    }
  }
  for (const lane of world.network.lanes) for (const [u,y,v] of lane.points) {
    const d=(u-x)**2+(v-z)**2;
    if (!Number.isFinite(y)) road=Math.min(road,Math.sqrt(d));
    else nearest=Math.min(nearest,d);
  }
  return {groundRadius:Math.floor(ground),roadRadius:nearest<=road*road?Math.floor(road):0};
}

// A little over two minutes at 60 Hz. Summaries are computed only on request.
class Samples {
  data=new Float32Array(8192);
  count=0;
  add(ms) {this.data[this.count++%this.data.length]=ms;}
  p95() {
    const a=this.data.slice(0,this.count).sort();
    return a.length?Math.round(a[Math.ceil(a.length*.95)-1]*10)/10:null;
  }
}

// Compare at the closest point in the incoming tile. Bridges do not
// replace the terrain below them. A null reading is different from zero.
function groundChange(world,tile) {
  if (!tile.index || !world.distant?.heightAt) return null;
  const [w,n,e,s]=tile.bounds,[u,v]=world.focus;
  const x=Math.min(e-.01,Math.max(w+.01,u)),z=Math.min(s-.01,Math.max(n+.01,v));
  const old=world.distant.heightAt(x,z);
  if (!Number.isFinite(old)) return null;
  const hit=sampleSurface(tile,x,z,Infinity,.6,'deck');
  return hit?Math.round((hit.y-old)*100)/100:null;
}

export class StreamStats {
  active=true;
  firstControlMs=null;
  frames=new Samples();
  updates=new Samples();
  installs=new Samples();
  changes=[];
  stalls=[];
  shown=0;
  visible=0;
  shadowChanges=0;
  near=0;
  over50=0;
  start(world,startedAt,now=performance.now()) {
    if (this.firstControlMs!==null) return;
    this.firstControlMs=Math.round(now-startedAt);
    this.startTime=now;
    this.atControl=coverage(world);
  }
  frame(start,end,renderer) {
    if (this.firstControlMs===null || !this.active) {this.last=null;return;}
    const info=renderer?.info,programs=info?.programs?.length;
    if (this.last!=null) {
      const dt=start-this.last;
      this.frames.add(dt);
      if (dt>50) {
        this.over50++;
        // Correlate with the preceding frame, whose rendering has completed.
        // Program count and pixel dimensions are workload indicators only.
        if (this.stalls.length===32) this.stalls.shift();
        this.stalls.push({ms:Math.round(start-this.startTime),frameMs:Math.round(dt),worldMs:this.lastWorld,
          programsAdded:programs!=null && this.programs!=null?Math.max(0,programs-this.programs):null,
          triangles:info?.render?.triangles,calls:info?.render?.calls,
          pixels:renderer?.domElement?renderer.domElement.width*renderer.domElement.height:null});
      }
    }
    this.last=start;
    this.lastWorld=Math.round((end-start)*10)/10;
    this.programs=programs;
    this.updates.add(end-start);
  }
  // Visibility here means intersection with the view frustum, before occlusion.
  // A caster change is a shadow invalidation, not a measured change in pixels.
  show(world,tile,now=performance.now()) {
    if (this.firstControlMs===null || !this.active) return;
    this.shown++;
    const camera=world.view;
    if (!camera?.projectionMatrix) return;
    const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const box=new Box3();
    let triangles=0,casts=false;
    for (const mesh of tile.group.children) {
      const b=mesh.userData.packet?.bounds;
      if (!b || !mesh.visible || !mesh.geometry.drawRange.count) continue;
      box.min.fromArray(b);box.max.fromArray(b,3);
      if (!frustum.intersectsBox(box)) continue;
      triangles+=mesh.geometry.index.count/3;
      if (mesh.castShadow) casts=true;
    }
    if (!triangles) return;
    this.visible++;
    if (casts) this.shadowChanges++;
    const distance=Math.round(gapTo(camera.position.x,camera.position.z,tile.tx,tile.tz));
    if (distance<150) this.near++;
    if (this.changes.length===64) this.changes.shift();
    this.changes.push({key:tile.key,ms:Math.round(now-this.startTime),distance,triangles,casts,prepared:!!tile.sent1,
      groundDeltaM:distance<150?groundChange(world,tile):null,trees:tile.meta?.vegetation?.trees ?? 0,
      buildings:tile.meta?.buildings?.structures?.length ?? 0,parked:tile.instances.find(p=>p.kind==='car.parked')?.count ?? 0});
  }
  report() {
    return {firstControlMs:this.firstControlMs,atControl:this.atControl,frames:this.frames.count,over50:this.over50,
      frameP95:this.frames.p95(),worldP95:this.updates.p95(),installP95:this.installs.p95(),
      stalls:this.stalls.slice(),shown:this.shown,visible:this.visible,near:this.near,shadowChanges:this.shadowChanges,changes:this.changes.slice()};
  }
}
