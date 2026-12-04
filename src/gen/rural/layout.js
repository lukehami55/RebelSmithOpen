import {applyTraits,TRAITS} from './traits.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {boundsOf,insideShape,makeFrame,rectFrame} from '../recreation/geometry.js';

export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export const unit=(x,z,s=0)=>hashPoint(x,z,s)/4294967296;
/** unit() read on the Earth (core/fixed.js): the same field, stone or bale from any start. */
export const unitAt=(origin,x,z,s=0)=>unit(...fixedOf(x,z,origin),s);
export const owns=([w,n,e,s],x,z)=>x>=w && x<e && z>=n && z<s;
export const touches=(a,b,p=0)=>a[0]<b[2]+p && a[2]>b[0]-p && a[1]<b[3]+p && a[3]>b[1]-p;
export const boxRing=([w,n,e,s])=>[[w,n],[e,n],[e,s],[w,s]];
export const subset=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
export const recipe=(kind,id)=>({kind,id,pieces:[],paint:[],fences:[],flats:[]});
export function put(r,name,x,z,yaw=0,options={}) {
  const p={kind:name.includes('.') || name.startsWith('veg:')?name:'rural.'+name,x,z,yaw,...options};
  r.pieces.push(TRAITS[name]?applyTraits(name,p,options.traits):p);
}
export const at=(x,z,yaw,u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
export const rect=(x,z,yaw,width,length)=>makeFrame(x,z,Math.cos(yaw),-Math.sin(yaw)).rect(-width/2,-length/2,width/2,length/2);
export function axis(site) {
  const f=rectFrame(site.outer);
  return {x:f.x,z:f.z,yaw:Math.atan2(f.ux,f.uz),width:f.hv*2,length:f.hu*2};
}
export const area=(outer,holes=[])=>({outer,holes,box:boundsOf(outer)});
export function register(tile,shape,finish,plane) {
  (tile.kitOutlines ??=[]).push(shape);
  (tile.kitRegions ??=[]).push({...shape,kind:'court',finish});
  if (plane) (tile.kitPads ??=[]).push({outline:shape,plane,ease:3});
}
/** A globally anchored lattice, iterated only over centres in the requested window. */
export function lattice(box,yaw,across,along,visit,phase=[0,0]) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const uv=boxRing(box).map(([x,z])=>[c*x-s*z,s*x+c*z]),[u0,v0,u1,v1]=boundsOf(uv);
  for (let j=Math.ceil((v0-phase[1])/along);j*along+phase[1]<v1+1e-7;j++) for (let i=Math.ceil((u0-phase[0])/across);i*across+phase[0]<u1+1e-7;i++) {
    const u=i*across+phase[0],v=j*along+phase[1],x=c*u+s*v,z=-s*u+c*v;
    if (owns(box,x,z)) visit(x,z,i,j);
  }
}
export const inside=(shape,x,z)=>owns(shape.box,x,z) && insideShape(x,z,shape);
export function sampleLight(photo) {
  const scratch=[0,0,0];
  return (x,z)=>{const p=photo?.color(x,z,scratch);return p?p[0]*.27+p[1]*.58+p[2]*.15:NaN;};
}
export function stableLimit(list,n,salt) {
  if (list.length<=n) return list;
  return list.sort((a,b)=>hashPoint(a.x,a.z,salt)-hashPoint(b.x,b.z,salt)).slice(0,n);
}
