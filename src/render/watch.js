// Who among the casters moves, found by looking at them and not by a list somebody keeps.
//
// The outer shadow maps rest (sun.js), and what moves is laid over them each frame (moving.js). Whoever forgot to say that his thing moves had its
// shadow stand still and then jump after it: the ball, the giant, flying bricks. So every caster that is not streamed with the town (casters.js
// tell()) is looked at once a frame. One that is new, or whose place, copies or corners changed, is a mover from that frame on. When it has
// rested a while it is drawn into the resting maps with the town, and when it stirs again they are drawn without it.
//
// What a shader moves cannot be seen from here. Such an object has astir(push): true while it moves, after push(x,y,z,r) round all of it.
import {Sphere,Vector3} from 'three';

/** Frames without a change until something counts as at rest, and between two redraws of a map for those who have come to it. */
const CALM=75,GATHER=150;
/** Metres: what is bigger is no thing that flies but a piece of the town (a patch of a street). It stands, and the maps are drawn again when it changes. */
const BROAD=70,AGAIN=12;
const ball=new Sphere(),at=new Vector3();
const largest=m=>Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]));

/** Everything of a caster that a walk can see change, as one number each. place: its matrix is compared apart. */
function mark(o) {
  const {geometry:g}=o;
  let n=o.instanceMatrix?o.instanceMatrix.version*7+o.count:0;
  if (!g) return n;
  n+=g.id*1e3+(g.instanceCount===undefined || g.instanceCount===Infinity?0:g.instanceCount)*3;
  if (g.drawRange.count!==Infinity) n+=g.drawRange.start*5+g.drawRange.count*11;
  for (const name in g.attributes) {const a=g.attributes[name];n+=(a.version ?? a.data?.version ?? 0)*13;}
  return n;
}
/** Spheres round all a caster's own copies: push(x,y,z,r). False: they cannot be known. */
export function around(o,push) {
  const {geometry:g}=o,m=o.matrixWorld.elements;
  if (o.boundingSphere && o.isSkinnedMesh) ball.copy(o.boundingSphere);
  else {
    if (!g.boundingSphere) g.computeBoundingSphere();
    ball.copy(g.boundingSphere);
    // Its limbs reach further than it does as it was made.
    if (o.isSkinnedMesh) ball.radius*=1.5;
  }
  const {center:c,radius:r}=ball;
  if (!(r>=0) || g.isInstancedBufferGeometry) return false;
  const by=largest(m);
  if (!o.isInstancedMesh) {at.copy(c).applyMatrix4(o.matrixWorld);push(at.x,at.y,at.z,r*by);return true;}
  const e=o.instanceMatrix.array;
  for (let i=0,k=0;i<o.count;i++,k+=16) {
    const x=e[k]*e[k]+e[k+1]*e[k+1]+e[k+2]*e[k+2],y=e[k+4]*e[k+4]+e[k+5]*e[k+5]+e[k+6]*e[k+6],z=e[k+8]*e[k+8]+e[k+9]*e[k+9]+e[k+10]*e[k+10],s=Math.sqrt(Math.max(x,y,z));
    if (!(s>1e-5)) continue; // put away
    at.set(e[k]*c.x+e[k+4]*c.y+e[k+8]*c.z+e[k+12],e[k+1]*c.x+e[k+5]*c.y+e[k+9]*c.z+e[k+13],e[k+2]*c.x+e[k+6]*c.y+e[k+10]*c.z+e[k+14]).applyMatrix4(o.matrixWorld);
    push(at.x,at.y,at.z,r*s*by);
  }
  return true;
}

const broad=o=>{let most=0;around(o,(x,y,z,r)=>{most=Math.max(most,r);});return most>BROAD;};

export class Watch {
  constructor() {
    this.known=new Map();this.frame=0;
    /** Those that move in this frame. */
    this.movers=new Set();
    this.since=[-1e9,-1e9,-1e9];
    this.stats={watched:0,movers:0,redraws:0,unknown:0};
  }
  /** One frame: `list`, the watched casters. Sets movers; returns which of the maps 1 and 2 hold one that has stirred or gone, or should take in those at rest, as bits. */
  look(list) {
    const {known,movers,stats}=this,frame=++this.frame;
    let redraw=0,rested=false;
    stats.unknown=0;
    movers.clear();
    for (const o of list) {
      let k=known.get(o);
      if (!k) known.set(o,k={place:new Float64Array(16),mark:NaN,calm:0,held:0,seen:-1,broad:false});
      const fresh=k.seen!==frame-1;
      k.seen=frame;
      let stirs=this.stirs(o,k);
      if (stirs===null) {k.held=3;stats.unknown++;continue;}
      if (fresh && !k.held) {stirs=true;k.broad=!o.astir && !o.isSkinnedMesh && broad(o);}
      if (k.broad) {
        if (stirs) k.calm=1;
        k.held=3;
        if (k.calm && !(frame-this.since[1]<AGAIN)) {k.calm=0;redraw=3;}
        continue;
      }
      if (stirs) {
        k.calm=0;redraw|=k.held;k.held=0;movers.add(o);
      } else if ((k.held&3)!==3) {
        movers.add(o); // (as long as one of the maps is without it; it is laid over that one only)
        if (++k.calm>CALM) rested=true;
      }
    }
    if (known.size>list.length) for (const [o,k] of known) if (k.seen!==frame) {redraw|=k.held;known.delete(o);}
    if (rested) for (const m of [1,2]) if (frame-this.since[m]>GATHER) redraw|=m;
    stats.watched=list.length;stats.movers=movers.size;
    return redraw;
  }
  /** Has it changed since the last look? null: what it throws cannot be bounded, and it stands as before. */
  stirs(o,k) {
    if (o.astir) return Boolean(o.astir(()=>{}));
    if (o.isSkinnedMesh) return true;
    if (o.geometry?.isInstancedBufferGeometry) return null;
    const e=o.matrixWorld.elements,p=k.place;
    let other=false;
    for (let i=0;i<16;i++) if (p[i]!==e[i]) {p[i]=e[i];other=true;}
    let n=mark(o);
    for (const c of o.children) c.traverseVisible(q=>{if (!q.castShadow) return;n=n*3+mark(q);const w=q.matrixWorld.elements;for (let i=0;i<16;i++) n+=w[i]*(i+1.37);});
    if (n!==k.mark) {k.mark=n;other=true;}
    return other;
  }
  /** Map m (1, 2) is about to be drawn anew: who is at rest goes into it, and is no mover of it any more. */
  settle(m) {
    this.since[m]=this.frame;
    for (const o of this.movers) {const k=this.known.get(o);if (k.calm>CALM) k.held|=m;}
  }
  /** There is no room to lay it over: from now on it stands with the town, and the maps are drawn again as it changes. */
  stand(o) {const k=this.known.get(o);if (k) {k.broad=true;k.calm=1;}}
  /** Is it laid over map m, or does it lie in it with the town? */
  over(o,m) {return !(this.known.get(o)?.held&m);}
  /** push(x,y,z,r) round all that o casts. */
  spheres(o,push) {
    if (o.astir) {o.astir(push);return;}
    around(o,push);
    for (const c of o.children) c.traverseVisible(q=>{if (q.castShadow && q.geometry) around(q,push);});
  }
}
