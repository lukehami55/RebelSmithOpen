// Where a hole is played from nothing grows: a tee is kept clear for the throw, and so is the basket for a putt. Neither the survey nor the
// photograph shows a pad under trees, but the map says where it is.
import {toWorld} from '../../data/geography.js';
import {FORM_SIZE,TREES} from '../../gen/vegetation/species.js';
import {STRIDE} from '../../core/packets.js';
import {crownOf,crownWidth} from '../crowns.js';

const BACK=3.6,AHEAD=6,ROOM=.6,PUTT=1.2,HEIGHTS=[.3,1,1.7,2.4]; // metres: behind the tee stands the eye (follow.js), ahead of it the disc leaves the hand

/** Stretches [x0,z0,x1,z1] to keep clear, for the holes of a course: about each tee towards its basket, and each basket. */
export function padsOf(holes,origin) {
  return holes.flatMap(({start,target})=>{
    const [x,z]=toWorld(start.lat,start.lon,origin),[bx,bz]=toWorld(target.lat,target.lon,origin),l=Math.hypot(bx-x,bz-z) || 1,dx=(bx-x)/l,dz=(bz-z)/l,ahead=Math.min(AHEAD,l);
    return [[x-dx*BACK,z-dz*BACK,x+dx*ahead,z+dz*ahead],[bx-dx*PUTT,bz-dz*PUTT,bx+dx*PUTT,bz+dz*PUTT]];
  });
}
const gapOf=([ax,az,bx,bz],x,z)=>{
  const dx=bx-ax,dz=bz-az,k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(ax+dx*k-x,az+dz*k-z);
};

/** Takes what stands or hangs in them out of a tile before it is installed: drawn, met and seen through alike. -> how many plants. */
export function clearPads(tile,pads) {
  const [w,n,e,s]=tile.bounds,near=pads.filter(p=>Math.max(p[0],p[2])>w-20 && Math.min(p[0],p[2])<e+20 && Math.max(p[1],p[3])>n-20 && Math.min(p[1],p[3])<s+20);
  if (!near.length) return 0;
  const gap=(x,z)=>{let least=Infinity;for (const p of near) least=Math.min(least,gapOf(p,x,z));return least;},felled=[];
  let shrubs=0;
  for (const t of tile.meta?.vegetation?.list ?? []) {
    const d=gap(t.x,t.z);
    if (d>t.r+ROOM) continue;
    const c=crownOf(t,0);
    if (d<ROOM+.3 || HEIGHTS.some(h=>{const wide=crownWidth(c,h);return wide>0 && d<wide+ROOM;})) {t.gone=true;felled.push(t);}
  }
  const cut=(x,z)=>felled.some(t=>Math.abs(t.x-x)<.06 && Math.abs(t.z-z)<.06);
  for (const packet of tile.instances ?? []) if (packet.kind.startsWith('veg:')) {
    const form=packet.kind.slice(4),size=TREES.includes(form)?null:FORM_SIZE[form],{data}=packet;
    for (let i=0,o=0;i<packet.count;i++,o+=STRIDE) {
      if (!data[o+5]) continue;
      let out=cut(data[o],data[o+2]);
      // Shrubs, hedges and tall weeds, of which the list says nothing.
      if (!out && size && size[0]*data[o+5]>.35 && gap(data[o],data[o+2])<size[1]*(data[o+4]+data[o+6])/2+ROOM/2) {out=true;shrubs++;}
      if (out) data[o+4]=data[o+5]=data[o+6]=0;
    }
  }
  for (const c of tile.colliders ?? []) if (c.type==='cylinder' && /^(tree|saguaro)$/.test(c.kind ?? '') && felled.some(t=>Math.hypot(t.x-c.x,t.z-c.z)<.5)) c.gone=true;
  return felled.length+shrubs;
}
