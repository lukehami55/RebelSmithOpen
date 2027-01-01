// One level to a lake. The ground's sheets are of different makes and days, and where two meet on a lake its surface would
// step: every tile reads the whole of a still body from the survey itself, at the same places, and holds to that. Where no
// survey lies the worldwide terrain says it, held to only where the window's own reading says much the same.
import {canonicalBoxes,geoBounds,overlaps,toGeo,wrapLongitude} from '../../data/geography.js';
import {hurried} from '../../data/hurry.js';
import {terrariumHeights} from '../../data/terrarium.js';
import {insideShape} from '../recreation/geometry.js';
import {MOVING,SALT,kindOf} from './kinds.js';

const ZOOM=14,LEAST=54,MOST=4200,EVEN=1.2,AGREE=.9,ACROSS=12,EDGE=120,FLAT=.12,INLAND=4;
export const keyOf=(id,box)=>`${id}:${box.map(v=>Math.round(v)).join()}`;
const at=(sorted,f)=>sorted[Math.floor((sorted.length-1)*f)],sort=list=>Array.from(list).sort((a,b)=>a-b);

/** Pure: heights over a body -> its level, or null where they are no still water. */
export function stillLevel(heights) {
  if (heights.length<6) return null;
  const s=sort(heights);
  return at(s,.75)-at(s,.15)<EVEN?at(s,.3):null;
}

// The height that most of a sorted list lies within a hand of: {y, many}.
function commonest(s) {
  let best=0,from=0;
  for (let a=0,b=0;b<s.length;b++) {
    while (s[b]-s[a]>FLAT) a++;
    if (b-a+1>best) {best=b-a+1;from=a;}
  }
  return {y:s[from+(best>>1)],many:best};
}

/**
 * Pure: the level of a still body by the survey, or null where it cannot be said. wet: heights over it; edge: heights along its mapped
 * shore; from: which file each of wet is of; dug: a basin, whose edge is its dam and not its shore.
 */
export function surveyedLevel(wet,edge=[],{from=null,dug=false}={}) {
  if (wet.length<4) return null;
  const s=sort(wet),flat=commonest(s),known=flat.many>=Math.max(4,s.length*.3);
  // Flown when it was drawn down: the bed lies bare inside the mapped shore, and all along that the ground stands at one height, above
  // what water was left. That height is the level it is mapped at.
  if (edge.length>=12 && !dug) {
    const e=sort(edge),low=at(e,.2),y=known?flat.y:at(s,.2);
    if (low>y+1 && at(e,.6)-low<1.2 && s.filter(h=>h>y+.5).length>=s.length*.15 && at(s,.8)<at(e,.6)+.5) return at(e,.3);
  }
  if (!known) return stillLevel(s);
  // Two waters under one name, as above and below a dam: no one level. Two days' surveys of one water: the larger part's.
  const file=i=>from?from[i]:0,mine=new Map(),rest=[];
  for (let i=0;i<wet.length;i++) if (Math.abs(wet[i]-flat.y)<=FLAT) mine.set(file(i),1); else if (Math.abs(wet[i]-flat.y)>AGREE) rest.push(i);
  const same=sort(rest.filter(i=>mine.has(file(i))).map(i=>wet[i]));
  if (same.length && commonest(same).many>=Math.max(4,s.length*.08)) return null;
  return flat.y;
}

/**
 * Maps call bays of lakes bays too. Water that stands metres above the sea is a lake's, whatever its name: they are made so, in place.
 * Said by the lowest ground under a bay, which is the same in every tile it reaches.
 */
export function freshBays(water,{bounds:[w,n],side,step,heights}) {
  for (const f of water) {
    if (!SALT.has(kindOf(f))) continue;
    const list=[],i0=Math.max(0,Math.ceil((f.box[0]-w)/step)),i1=Math.min(side-1,Math.floor((f.box[2]-w)/step)),j0=Math.max(0,Math.ceil((f.box[1]-n)/step)),j1=Math.min(side-1,Math.floor((f.box[3]-n)/step));
    for (let j=j0;j<=j1;j+=4) for (let i=i0;i<=i1;i+=4) if (insideShape(w+i*step,n+j*step,{outer:f.outer,holes:f.holes ?? []})) list.push(heights[j*side+i]);
    if (list.length && at(sort(list),.1)>INLAND) f.kind='lake';
  }
}

const within=(parts,x,z)=>parts.some(p=>insideShape(x,z,{outer:p.outer,holes:p.holes ?? []}));
/** Places over a body and along its own shore (not where map tiles cut it), the same whoever asks: {wet:[[x,z]], edge, wide: metres between them}. */
export function placesOf({parts,box}) {
  const step=Math.max(6,Math.sqrt((box[2]-box[0])*(box[3]-box[1]))/ACROSS),wide=Math.max(2,Math.min(16,step/5)),clear=[],all=[],edge=[];
  for (let z=Math.ceil(box[1]/step)*step;z<box[3];z+=step) for (let x=Math.ceil(box[0]/step)*step;x<box[2];x+=step) {
    if (!within(parts,x,z)) continue;
    all.push([x,z]);
    if ([[wide,0],[-wide,0],[0,wide],[0,-wide]].every(([i,j])=>within(parts,x+i,z+j))) clear.push([x,z]);
  }
  let round=0;
  const each=f=>{for (const {outer} of parts) for (let i=0;i<outer.length;i++) f(outer[i],outer[(i+1)%outer.length]);};
  each((a,b)=>{round+=Math.hypot(b[0]-a[0],b[1]-a[1]);});
  const pace=Math.max(6,round/EDGE);
  let due=pace/2;
  each((a,b)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for (;due<l;due+=pace) {
      const x=a[0]+(b[0]-a[0])*due/l,z=a[1]+(b[1]-a[1])*due/l,i=(b[1]-a[1])/l*3,j=(a[0]-b[0])/l*3;
      if (within(parts,x+i,z+j)!==within(parts,x-i,z-j)) edge.push([x,z]);
    }
    due-=l;
  });
  return {wet:clear.length>=8?clear:all,edge,wide};
}

/**
 * Map(key -> {y, firm}) for the still bodies that touch a window; firm: the survey's own word. lost: true where a source did not answer.
 * shapes: Map(id -> {parts,box,whole}) of those cut at map tiles. survey: ElevationSource.
 */
export async function loadStill(vectors,shapes,padded,origin,signal,survey=null) {
  const bodies=new Map(),out=new Map();
  for (const f of vectors.water) {
    if (!overlaps(f.box,padded)) continue;
    const whole=shapes.get(String(f.id)),s=whole && overlaps(whole.box,f.box,2)?whole:{parts:[f],box:f.box,whole:true},kind=kindOf({...f,box:s.box}),span=Math.max(s.box[2]-s.box[0],s.box[3]-s.box[1]);
    if (s.whole && !MOVING.has(kind) && !SALT.has(kind) && span>=LEAST && span<=MOST) bodies.set(keyOf(f.id,s.box),{...placesOf(s),box:s.box,dug:kind==='basin'});
  }
  const degrees=list=>{const c=new Float64Array(list.length*2);list.forEach(([x,z],i)=>{const [lat,lon]=toGeo(x,z,origin);c[i*2]=wrapLongitude(lon);c[i*2+1]=lat;});return c;};
  const haste=hurried(signal,padded,{patience:7000,before:13}),coarse=[];
  let lost=false;
  try {
    await Promise.all([...bodies].map(async ([key,b])=>{
      const count=b.wet.length;
      if (!count) return;
      if (survey?.spread) try {
        const {heights,from}=await survey.spread(degrees([...b.wet,...b.edge]),canonicalBoxes(geoBounds(b.box,origin)),b.wide,{signal:haste.signal,count(){}}),has=[...heights.keys()].filter(i=>Number.isFinite(heights[i])),wet=has.filter(i=>i<count);
        if (wet.length>=count*.6) {
          const y=surveyedLevel(wet.map(i=>heights[i]),has.filter(i=>i>=count).map(i=>heights[i]),{from:wet.map(i=>from[i]),dug:b.dug});
          if (y!==null) out.set(key,{y,firm:true});
          return;
        }
      } catch {signal?.throwIfAborted();lost=true;return;}
      coarse.push([key,b]);
    }));
  } finally {haste.done();}
  const places=coarse.flatMap(([,b])=>b.wet),heights=places.length?await terrariumHeights(degrees(places),ZOOM,signal).catch(()=>{signal?.throwIfAborted();lost=true;return null;}):null;
  let o=0;
  if (heights) for (const [key,b] of coarse) {const y=stillLevel(heights.slice(o,o+=b.wet.length));if (y!==null) out.set(key,{y,firm:false});}
  return Object.assign(out,{lost});
}

/** Lays the one level over a window's lattice (levels.js); what is not the survey's word only where the window's own reading agrees. bodies: [{outer,holes,box,level,firm}]. */
export function holdStill({values,size},[w,n],lattice,bodies,bars=null) {
  for (const b of bodies) {
    const i0=Math.max(0,Math.floor((b.box[0]-w)/lattice)-1),i1=Math.min(size-1,Math.ceil((b.box[2]-w)/lattice)+1),j0=Math.max(0,Math.floor((b.box[1]-n)/lattice)-1),j1=Math.min(size-1,Math.ceil((b.box[3]-n)/lattice)+1),near=[],own=[];
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const x=w+i*lattice,z=n+j*lattice,o=j*size+i;
      if (Number.isNaN(values[o])) continue;
      const inside=insideShape(x,z,b);
      if (inside) own.push(values[o]);
      if (inside || [[6,0],[-6,0],[0,6],[0,-6]].some(([p,q])=>insideShape(x+p,z+q,b) && !bars?.parts(x,z,x+p,z+q))) near.push(o);
    }
    if (!own.length && !b.firm) continue;
    own.sort((p,q)=>p-q);
    if (b.firm || Math.abs(own[own.length>>1]-b.level)<AGREE) for (const o of near) values[o]=b.level;
  }
}
