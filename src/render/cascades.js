// Where the sun's shadow maps lie, for whoever draws many casters at once and can leave out what a map does not reach.
// An instanced kind is one draw whatever it holds: without this, every parked car of the town goes into the map of the
// forty metres about the player.
import {servedBy} from './caster-change.js';

const held={list:[],right:null,top:null,toward:null,version:0};

/** list: [{light,half,x,y,w,behind}] as createSun keeps them; right, top: the maps' axes; toward: the sun (w along it). */
export function setCascades(list,right,top,toward=null) {Object.assign(held,{list,right,top,toward});held.version++;}
/** The player on foot: is there one, and where his feet are (game/character/character.js). His own shadow is the one a player watches (sun.js). */
export const figure={on:false,x:0,y:0,z:0};
/** Changes whenever the maps turn (a new hour). */
export const cascadeVersion=()=>held.version;
export function turned() {held.version++;}
/** Toward the sun (the maps' w axis), or null before the maps exist. */
export const sunward=()=>held.toward;

/** The innermost map that reaches a sphere: 0, 1, 2, or 3 for none. Unknown maps reach everything. */
export function innermost(x,y,z,r) {
  const {list,right,top,toward}=held;
  if (!right) return 0;
  const u=x*right.x+y*right.y+z*right.z,v=x*top.x+y*top.y+z*top.z,w=toward?x*toward.x+y*toward.y+z*toward.z:NaN;
  for (let k=0;k<list.length;k++) {
    const c=list[k],q=c.half+r;
    // Beyond the map's depth, away from the sun, a caster shadows only what the next map draws.
    if (!(Math.abs(u-c.x)>q || Math.abs(v-c.y)>q || w+r<c.w-c.behind)) return k;
  }
  return list.length;
}
/** Does a sphere reach into map k? A map that is not known, or not placed yet, is reached by everything. */
export function reaches(k,x,y,z,r) {
  const {list,right,top,toward}=held,c=list[k];
  if (!c || !right || !toward) return true;
  const q=c.half+r;
  return !(Math.abs(x*right.x+y*right.y+z*right.z-c.x)>q || Math.abs(x*top.x+y*top.y+z*top.z-c.y)>q || x*toward.x+y*toward.y+z*toward.z+r<c.w-c.behind);
}
/** Which map a shadow camera draws, or -1. */
export function mapOf(shadowCamera) {
  const {list}=held;
  let k=0;
  while (k<list.length && list[k].light.shadow.camera!==shadowCamera) k++; // findIndex without a closure a mesh a map (perf audit B11)
  return k<list.length?k:-1;
}
/** Does any of n spheres (x,y,z,r at every `step` numbers; r below nought: unknown) reach into map k? */
export function anyIn(k,spheres,n,step) {
  const {list,right,top,toward}=held,c=list[k];
  if (!c || !right || !toward) return true;
  const {half}=c,floor=c.w-c.behind;
  for (let i=0,o=0;i<n;i++,o+=step) {
    const x=spheres[o],y=spheres[o+1],z=spheres[o+2],r=spheres[o+3];
    if (r<0 || !(Math.abs(x*right.x+y*right.y+z*right.z-c.x)>half+r || Math.abs(x*top.x+y*top.y+z*top.z-c.y)>half+r || x*toward.x+y*toward.y+z*toward.z+r<floor)) return true;
  }
  return false;
}
/** Where the maps' middles are, to see how far they have moved: [x,y,w] of the widest. */
export function cascadeAt() {const c=held.list.at(-1);return c?[c.x,c.y,c.w]:[NaN,NaN,NaN];}

/** Do the maps before map k answer alone for all a sphere can shadow (caster-change.js)? Then nothing of it is ever read from map k. */
const ask=[0,0,0,0],axes={right:null,top:null,direction:null};
export function servedBefore(k,x,y,z,r) {
  const {list,right,top,toward}=held;
  if (!right || !toward) return false;
  ask[0]=x;ask[1]=y;ask[2]=z;ask[3]=r;axes.right=right;axes.top=top;axes.direction=toward;
  for (let i=0;i<k;i++) if (servedBy(list[i],ask,axes,list[k].texel)) return true;
  return false;
}

const at0=[0,0,0,0];
/** Where map k lies: its middle, its depth along the light, and which way the maps lie. No numbers before it lies anywhere. */
export function mapAt(k) {const c=held.list[k];at0[0]=c?.x ?? NaN;at0[1]=c?.y ?? NaN;at0[2]=c?.w ?? NaN;at0[3]=held.version;return at0;}

/** Where every map lies now: to be kept with a sorting, and handed back to perCascade. */
export function cascadesNow(out=[]) {
  const list=held.list;
  for (let k=0;k<list.length;k++) {out[k*2]=list[k].x;out[k*2+1]=list[k].y;out[7+k]=list[k].w;}
  out[6]=held.version;
  return out;
}
/**
 * For an instanced mesh whose instances are sorted: draws only the first counts[k] into map k. sorting() -> {counts, at
 * (cascadesNow when they were sorted), room (metres a map may have moved since)} or null. A map that has moved further, as
 * when the player turns about, is given them all. So is one that reaches further down: away from a low sun a map moves four metres in
 * depth for each it moves across, and what stood below it when they were sorted was missing from it. inMap(k): instead of counts, all or none into map k (lists kept per map).
 */
export function perCascade(mesh,sorting,inMap=null) {
  let whole=0;
  mesh.onBeforeShadow=(renderer,object,camera,shadowCamera)=>{
    whole=mesh.count;
    const k=mapOf(shadowCamera),s=k<0?null:sorting();
    if (!s?.counts || s.at[6]!==held.version || !(Math.hypot(held.list[k].x-s.at[k*2],held.list[k].y-s.at[k*2+1])<s.room && s.at[7+k]-held.list[k].w<s.room)) return;
    mesh.count=inMap?(inMap(k)?whole:0):Math.min(whole,s.counts[k]);
  };
  mesh.onAfterShadow=()=>{mesh.count=whole;};
}
/** This mesh is drawn into map k alone: the others do not even set it up. Every camera but theirs is told yes. */
export function onlyInto(mesh,k) {
  mesh.frustumCulled=true;
  mesh.intersectsFrustum=frustum=>{
    const {list}=held;
    for (let i=0;i<list.length;i++) if (i!==k && list[i].light.shadow.getFrustum?.()===frustum) return false;
    return true;
  };
}
/**
 * A list with nothing for a map is not drawn into it at all: three would bind its material and its buffers first and find no instance
 * after. It asks whether a mesh is in a map's frustum before it sets anything up; the answer is the count the mesh's own
 * onBeforeShadow leaves it, so what is drawn stays the same. Every other camera is told yes. Call it after the last change to that hook.
 */
export function skipEmpty(mesh) {
  mesh.frustumCulled=true;
  mesh.intersectsFrustum=frustum=>{
    const {list}=held;
    for (let k=0;k<list.length;k++) {
      const shadow=list[k].light.shadow;
      if (shadow.getFrustum?.()!==frustum) continue;
      mesh.onBeforeShadow(null,mesh,null,shadow.camera);
      const some=mesh.count>0;
      mesh.onAfterShadow(null,mesh,null,shadow.camera);
      return some;
    }
    return true;
  };
}
