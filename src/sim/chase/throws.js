// A thrown bag on its way from the launcher to the strip. Everything the camera reports as a throw counts here: a strip needs no measured
// speed, so one whose speed could not be read is a throw of ordinary pace and not a throw that never was.
import {readShot} from '../shot.js';

/** A message of the launcher as a throw {x,y,speed}, or null when it is something else. */
export function readThrow(data) {
  const shot=readShot(data);
  if (shot) return shot;
  let m=data;
  if (typeof m==='string') {try {m=JSON.parse(m);} catch {return null;}}
  if (!m || typeof m!=='object' || m.type!=='shot') return null;
  const number=v=>typeof v==='number' && Number.isFinite(v)?v:null;
  return {motion:null,speed:null,x:number(m.x),y:number(m.y)};
}

/** The way it goes, seen from above: from the eye through the point of the picture that was hit. {x,z,dx,dz}. x, y: 0..1, y from the lower edge. */
export function rayOf(camera,{x,y}) {
  const m=camera.matrixWorld.elements,high=Math.tan(camera.fov*Math.PI/360),u=((x ?? .5)*2-1)*high*camera.aspect,v=((y ?? .45)*2-1)*high;
  // Right, up and back of the camera are its matrix's columns.
  const dx=m[0]*u+m[4]*v-m[8],dz=m[2]*u+m[6]*v-m[10],l=Math.hypot(dx,dz);
  return l>1e-4?{x:m[12],z:m[14],dx:dx/l,dz:dz/l}:null;
}
