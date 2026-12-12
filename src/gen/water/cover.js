// What lies on the bank: a strip of mud, sand, stone or reeds along the waterline,
// written into the ground stage's cover classes, and the wetness that fades up from it.
import {CLASS} from '../ground/cover.js';
import {hashPoint} from '../../core/rng.js';
import {anchorOf} from '../../core/anchor.js';
import {EDGE,S,SHORE} from './shore.js';

const field=(x,z,scale)=>{
  const u=x/scale,v=z/scale,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=t=>t*t*(3-2*t),h=(p,q)=>(hashPoint(p*scale,q*scale,61)%1000)/1000;
  const top=h(i,j)+(h(i+1,j)-h(i,j))*s(a),low=h(i,j+1)+(h(i+1,j+1)-h(i,j+1))*s(a);
  return top+(low-top)*s(b);
};

/** Edits the class grid in place. */
export function shoreCover(read,plan,origin=null) {
  if (!plan) return;
  // Noise is read in a frame fixed on the Earth (core/anchor.js): the same bank from any start.
  const {sx,sz,ox,oz}=anchorOf(origin),noise=(x,z,k)=>field(x*sx+ox,z*sz+oz,k);
  const {bounds:[w,n],step,cols,rows,data}=read.grid;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const x=w+(c+.5)*step,z=n+(r+.5)*step,d=plan.distance(x,z);
    if (d>26 || d>9 && plan.shore.at(x,z)!==S.bare) continue;
    // The lattice is coarse: a wandering lookup hides its corners.
    const wx=(noise(x,z,7)-.5)*10,wz=(noise(x+91,z-37,7)-.5)*10,name=SHORE[plan.shore.at(x+wx,z+wz) || plan.shore.at(x,z)],edge=EDGE[name],o=r*cols+c;
    // The bed takes the finish of its shore, so the shallows read as sand, mud or stone.
    if (d<0) {data[o]=name==='beach'?CLASS.sand:name==='marsh' || name==='mud'?CLASS.soil:name==='bare'?CLASS[plan.shore.cover(x,z)]:CLASS.gravel;read.condition[o]=90;continue;}
    if (!data[o]) continue;
    // Bare ground along a pale shore is of the shore's own make, not of the country's soil.
    if (data[o]===CLASS.soil && (name==='bare' || name==='beach')) data[o]=CLASS[name==='beach'?'sand':plan.shore.cover(x,z)];
    // An equal change of lake level exposes less stone on a steep bank.
    const spread=Math.sqrt(edge.slope/plan.shore.slope(x,z));
    const reach=(name==='bare'?Math.min(24,Math.max(edge.bare,plan.shore.width(x,z))):edge.bare)
      *spread*(.47+noise(x,z,5)*.54+noise(x,z,21)*.66);
    if (d<reach) data[o]=CLASS[name==='bare'?plan.shore.cover(x,z):edge.cover];
    else if (name==='marsh' && d<reach+2.5 && data[o]===CLASS.lawn || (name==='mud' || name==='none') && d<reach+1.2 && data[o]===CLASS.lawn) data[o]=CLASS.rough;
  }
}

/** Wetness distance, 128 at the edge, adjusted for bank slope on the dry side. */
export function shoreCode(plan,bounds,size) {
  if (!plan) return null;
  const out=new Uint8Array(size*size).fill(255),cell=(bounds[2]-bounds[0])/size;
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const x=bounds[0]+(c+.5)*cell,z=bounds[1]+(r+.5)*cell,d=plan.distance(x,z);
    // The ground material uses this distance for damp ground and the wrack line.
    const wet=d>0 && d<8?d*Math.max(.63,Math.min(1.8,plan.shore.slope(x,z)/.15)):d;
    out[r*size+c]=Math.max(0,Math.min(255,Math.round(128+wet*16)));
  }
  return out;
}
