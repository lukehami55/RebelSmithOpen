// Solved rows to stalls: which way each row is nosed in, where it may run on past what was seen of it, and what must lie
// beside it. Everything offered here keeps its row's own pitch and phase.
import {Bins} from './stalls.js';

const DEPTH=5.5;

/** Stalls of rows: [{..stall, row, k}] and how each row would continue: row.at(k) -> stall. */
export function layRows(rows,field) {
  const out=[],heads=new Bins(16);
  for (const r of rows) for (let k=0;k<r.count;k+=2) heads.add({x:r.x+r.ux*at(r,k),z:r.z+r.uz*at(r,k),r});
  for (const r of rows) {
    r.face=r.side || facing(r,field,heads);
    // Slanted stalls lie along their own lines.
    const k=1/Math.hypot(1,r.shear),fx=(r.ux*r.shear-r.uz)*k*r.face,fz=(r.uz*r.shear+r.ux)*k*r.face,angled=Math.abs(r.shear)>.2;
    r.stall=n=>{const s=at(r,n);return {x:r.x+r.ux*s,z:r.z+r.uz*s,fx,fz,ux:r.ux,uz:r.uz,pitch:r.pitch,depth:r.depth ?? (angled?DEPTH+.3:DEPTH),angled,row:r,k:n};};
    for (let k=0;k<r.count;k++) out.push({...r.stall(k),score:2+Math.min(.9,r.score)+Math.min(.09,r.weight*.02)+(r.aisle!=null && !r.inferred?.6:0),seen:true});
  }
  return out;
}
const at=(r,k)=>(k+.5-r.count/2)*r.pitch;

/** +1 when the noses point along the row's left (-uz,ux): where the aisle is not. */
function facing(r,field,heads) {
  let lean=0;
  for (let k=0;k<r.count;k++) {
    const s=at(r,k),x=r.x+r.ux*s,z=r.z+r.uz*s;
    for (const side of [1,-1]) for (const d of [1,2.2,3.4,4.6]) lean-=side*field.hard(x-r.uz*side*(DEPTH/2+d),z+r.ux*side*(DEPTH/2+d));
    for (const q of heads.near(x,z,9)) {
      if (q.r===r || Math.abs(q.r.ux*r.ux+q.r.uz*r.uz)<.96) continue;
      const dx=q.x-x,dz=q.z-z,u=dx*r.ux+dz*r.uz,v=-dx*r.uz+dz*r.ux;
      // Another row right behind: noses meet.
      if (Math.abs(u)<4 && Math.abs(v)>4.4 && Math.abs(v)<8.2) lean+=1.6*Math.sign(v);
    }
  }
  return lean>=0?1:-1;
}
