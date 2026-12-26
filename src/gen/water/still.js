// One level to a lake. The survey comes in sheets of different makes and days, and where two meet on a lake its surface
// would step: every tile reads the whole of a still body from one source instead, and holds to that where its own survey
// says much the same.
import {overlaps,toGeo,wrapLongitude} from '../../data/geography.js';
import {terrariumHeights} from '../../data/terrarium.js';
import {insideShape} from '../recreation/geometry.js';
import {MOVING,SALT,kindOf} from './kinds.js';

const ZOOM=14,LEAST=54,MOST=4200,EVEN=1.2,AGREE=.9;
export const keyOf=(id,box)=>`${id}:${box.map(v=>Math.round(v)).join()}`;

/** Pure: heights over a body -> its level, or null where they are no still water. */
export function stillLevel(heights) {
  if (heights.length<6) return null;
  const s=heights.slice().sort((a,b)=>a-b),at=f=>s[Math.floor((s.length-1)*f)];
  return at(.75)-at(.15)<EVEN?at(.3):null;
}

/** Map(key -> level) for the still bodies that touch a window; lost: true where the terrain did not answer. shapes: Map(id -> {parts,box,whole}) of those cut at map tiles. */
export async function loadStill(vectors,shapes,padded,origin,signal) {
  const bodies=new Map();
  for (const f of vectors.water) {
    if (!overlaps(f.box,padded)) continue;
    const whole=shapes.get(String(f.id)),s=whole && overlaps(whole.box,f.box,2)?whole:{parts:[f],box:f.box,whole:true},kind=kindOf({...f,box:s.box}),span=Math.max(s.box[2]-s.box[0],s.box[3]-s.box[1]);
    if (s.whole && !MOVING.has(kind) && !SALT.has(kind) && span>=LEAST && span<=MOST) bodies.set(keyOf(f.id,s.box),s);
  }
  if (!bodies.size) return new Map();
  const coords=[],owner=[];
  for (const [key,{parts,box}] of bodies) {
    const step=Math.max(8,Math.sqrt((box[2]-box[0])*(box[3]-box[1]))/9);
    for (let z=Math.ceil(box[1]/step)*step;z<box[3];z+=step) for (let x=Math.ceil(box[0]/step)*step;x<box[2];x+=step) {
      if (!parts.some(p=>insideShape(x,z,{outer:p.outer,holes:p.holes ?? []}))) continue;
      const [lat,lon]=toGeo(x,z,origin);
      coords.push(wrapLongitude(lon),lat);owner.push(key);
    }
  }
  const heights=coords.length?await terrariumHeights(Float64Array.from(coords),ZOOM,signal).catch(()=>{signal?.throwIfAborted();return null;}):null,out=new Map();
  if (!heights) return Object.assign(out,{lost:coords.length>0});
  for (const key of bodies.keys()) {
    const level=stillLevel(Array.from(heights).filter((h,i)=>owner[i]===key));
    if (level!==null) out.set(key,level);
  }
  return out;
}

/** Lays the one level over a window's lattice (levels.js) where the window's own reading agrees. bodies: [{outer,holes,box,level}]. */
export function holdStill({values,size},[w,n],lattice,bodies) {
  for (const b of bodies) {
    const i0=Math.max(0,Math.floor((b.box[0]-w)/lattice)-1),i1=Math.min(size-1,Math.ceil((b.box[2]-w)/lattice)+1),j0=Math.max(0,Math.floor((b.box[1]-n)/lattice)-1),j1=Math.min(size-1,Math.ceil((b.box[3]-n)/lattice)+1),near=[],own=[];
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const x=w+i*lattice,z=n+j*lattice,o=j*size+i;
      if (Number.isNaN(values[o])) continue;
      const inside=insideShape(x,z,b);
      if (inside) own.push(values[o]);
      if (inside || [[6,0],[-6,0],[0,6],[0,-6]].some(([p,q])=>insideShape(x+p,z+q,b))) near.push(o);
    }
    if (!own.length) continue;
    own.sort((p,q)=>p-q);
    if (Math.abs(own[own.length>>1]-b.level)<AGREE) for (const o of near) values[o]=b.level;
  }
}
