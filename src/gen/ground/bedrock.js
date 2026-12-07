import {pixelReader} from './pixels.js';
import {inside} from '../buildings/poly.js';

// Linear reflectance of procedural finishes. RGB evidence selects a finish, not a rock type.
export const ROCK_COLOURS=[
  [.29,.115,.066], // rusty red
  [.38,.28,.18],   // buff
  [.25,.245,.226], // grey
  [.105,.102,.096],// dark
];
const STEP=8,ARM=12;
const OFFSETS=[[0,0],[-3,-3],[3,-3],[-3,3],[3,3]];
const FALLBACK=2;
const readers=new WeakMap();
export const ROCK_FINISH_MASK=7,ROCK_SHARP_EDGE=8;

export const rockTag=(...tags)=>tags.some(tag=>/^(bare_rock|rock|bedrock)$/.test(tag ?? ''));

export function rockFinish(r,g,b) {
  const light=.3*r+.59*g+.11*b;
  if (light<38) return null; // deep shadow has no reliable hue
  if (r-g>Math.max(12,r*.115) && r-b>r*.205) return 0;
  if (r>=g*.97 && r-b>Math.max(12,r*.14)) return 1;
  return light<85?3:2;
}

/** Pick a finish from the illuminated majority of a mapped formation. A
 * shadow may hide the finish at one point without changing the rock itself. */
export function formationFinish(tile,{outer,holes=[],box}) {
  if (!tile.imagery) return FALLBACK;
  const [w,n,e,s]=box,step=Math.max(3,Math.max(e-w,s-n)/18),px=pixelReader(tile.imagery),samples=[];
  for (let z=Math.floor(n/step)*step+step*.5;z<s;z+=step) for (let x=Math.floor(w/step)*step+step*.5;x<e;x+=step) {
    if (!inside(x,z,outer) || holes.some(h=>inside(x,z,h)) || !px.at(x,z) || px.v>.25 || px.g-px.r>10) continue;
    const finish=rockFinish(px.r,px.g,px.b);
    if (finish!==null) samples.push({light:px.r*.3+px.g*.59+px.b*.11,finish});
  }
  if (!samples.length) return FALLBACK;
  samples.sort((a,b)=>a.light-b.light);
  const low=samples[Math.floor(samples.length*.28)].light,best=samples.at(-1).light;
  const count=[0,0,0,0];
  for (const {light,finish} of samples) {
    if (light>=low && light>=best*.47) count[finish]++;
  }
  const warm=count[0]+count[1],neutral=count[2]+count[3];
  if (warm>=neutral*.9 && warm>0) return count[0]>=count[1]*.65?0:1;
  return count[3]>count[2]?3:2;
}

export function rockConfidence({slope,curvature,texture,ndvi,green,warm,pseudo=false}) {
  if (green>.055 || ndvi>(pseudo?.22:.18)) return 0;
  const red=warm>.23 && green<-.08;
  if (slope<(red?.31:.48) || curvature<(red?.075:.12) || texture<(red?.055:.07)) return 0;
  return Math.min(1,.55+Math.max(0,slope-.35)*.36+curvature*.32+texture*.6);
}

// Cache world-aligned observations while this source window is held. The terrain stencil
// and colour window have the same footprint regardless of the cover grid's resolution.
function rockReader(tile) {
  if (readers.has(tile)) return readers.get(tile);
  const height=tile.rawHeight,im=tile.imagery,px=im && pixelReader(im),cache=new Map();
  const read=(x,z)=>{
    if (!px || !height) return {confidence:0};
    const i=Math.floor(x/STEP),j=Math.floor(z/STEP),key=i*2097152+j;
    let obs=cache.get(key);
    if (!obs) {
      const cx=(i+.5)*STEP,cz=(j+.5)*STEP;
      const pseudo=im.inferredInfrared || im.blockAt?.(Math.floor(cx/512),Math.floor(cz/512))?.source!=='naip' && Boolean(im.blocks);
      obs=observe(px,height,cx,cz,pseudo);
      cache.set(key,obs);
    }
    return obs;
  };
  readers.set(tile,read);
  return read;
}

export function rockLattice(tile,[w,n,e,s]) {
  // Each reading is at a node centre. Include the neighbouring centres needed
  // to interpolate at the edge of this window.
  const read=rockReader(tile),x0=Math.floor(w/STEP-.5),z0=Math.floor(n/STEP-.5),
    cols=Math.floor(e/STEP-.5)-x0+2,rows=Math.floor(s/STEP-.5)-z0+2;
  const finishes=new Uint8Array(cols*rows),support=new Float32Array(cols*rows);
  let possible=false;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const {confidence,finish}=read((x0+i+.5)*STEP,(z0+j+.5)*STEP),k=j*cols+i;
    if (finish==null) continue;
    support[k]=Math.max(0,confidence-.42);
    finishes[k]=finish+1;
    if (support[k]>=.2) possible=true;
  }
  if (!possible) return null;
  const votes=new Float32Array(5);
  return (x,z)=>{
    const u=x/STEP-.5-x0,v=z/STEP-.5-z0,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const k=j*cols+i,s=k+cols;
    const nw=support[k]*(1-a)*(1-b),ne=support[k+1]*a*(1-b),sw=support[s]*(1-a)*b,se=support[s+1]*a*b;
    const total=nw+ne+sw+se;
    if (total<.2) return 0;
    votes.fill(0);
    votes[finishes[k]]+=nw;votes[finishes[k+1]]+=ne;votes[finishes[s]]+=sw;votes[finishes[s+1]]+=se;
    let best=1;
    for (let f=2;f<votes.length;f++) if (votes[f]>votes[best]) best=f;
    // Require corroboration from neighbouring samples for an inferred edge.
    const cnw=support[k]>=.35 && finishes[k]===best,cne=support[k+1]>=.35 && finishes[k+1]===best;
    const csw=support[s]>=.35 && finishes[s]===best,cse=support[s+1]>=.35 && finishes[s+1]===best;
    const confirmed=(cnw?nw:0)+(cne?ne:0)+(csw?sw:0)+(cse?se:0);
    const sharp=Number(cnw)+Number(cne)+Number(csw)+Number(cse)>=2 && confirmed>=total*.72;
    return best|(sharp?ROCK_SHARP_EDGE:0);
  };
}

function observe(px,height,x,z,pseudo) {
  const y=height(x,z),w=height(x-ARM,z),e=height(x+ARM,z),n=height(x,z-ARM),s=height(x,z+ARM);
  const slope=Math.hypot(e-w,s-n)/(ARM*2),curvature=Math.max(Math.abs(w+e-2*y),Math.abs(n+s-2*y))/ARM;
  if (slope<.31 || curvature<.075) return {confidence:0};
  const votes=[0,0,0,0],samples=[];
  let sum=0,squared=0,count=0,vegetated=0;
  for (const [dx,dz] of OFFSETS) {
    if (!px.at(x+dx,z+dz) || !Number.isFinite(px.v)) continue;
    const {r,g,b,v}=px,max=Math.max(40,r,g,b),light=.3*r+.59*g+.11*b;
    sum+=light;squared+=light*light;count++;
    const green=(g-r)/max,finish=rockFinish(r,g,b);
    if (green>.055 || v>(pseudo?.22:.18)) vegetated++;
    else if (finish!==null) samples.push({finish,ndvi:v,green,warm:(r-b)/max});
  }
  const texture=count?Math.sqrt(Math.max(0,squared/count-(sum/count)**2))/Math.max(45,sum/count):0;
  let confidence=0,finish=null,best=0;
  for (const sample of samples) {
    const score=rockConfidence({...sample,slope,curvature,texture,pseudo});
    const weight=++votes[sample.finish];
    if (weight>best) {best=weight;finish=sample.finish;}
    confidence+=score;
  }
  return {finish,confidence:vegetated>1 || samples.length<3?0:confidence/Math.max(3,samples.length)};
}
