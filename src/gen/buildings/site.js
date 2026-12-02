// Ground relations of a building: lowest and highest grade, floor level, clearances.
import {edgeDistance,inside} from './poly.js';

export function gradeAlong(tile,ring,reach=.25) {
  let lo=Infinity,hi=-Infinity,sum=0,n=0;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l/2.2));
    const nx=(b[1]-a[1])/(l || 1)*reach,nz=-(b[0]-a[0])/(l || 1)*reach;
    for (let j=0;j<k;j++) {
      const t=j/k,h=tile.height(a[0]+(b[0]-a[0])*t+nx,a[1]+(b[1]-a[1])*t+nz);
      lo=Math.min(lo,h);hi=Math.max(hi,h);sum+=h;n++;
    }
  }
  return {lo,hi,mean:sum/n};
}

/** Finished floor of a house: above grade at the entry, never buried, not absurdly high on slopes. */
export function houseFloor(tile,ring,door,slab) {
  const g=gradeAlong(tile,ring),lift=slab?.14:.34;
  const d=door?tile.height(door.x+door.dirX*.9,door.z+door.dirZ*.9):g.mean;
  const range=g.hi-g.lo;
  const floor=range<1?Math.max(g.hi+.1,d+lift):Math.max(d+lift,g.hi-.85);
  // A door more than a storey above its own walk belongs to the lower grade instead.
  return {floor:Math.min(floor,Math.max(d+2.6,g.hi-1.6)),...g,doorGrade:d};
}

/** Distance from a wall point to the nearest other building, along the outward direction. */
export function neighbourClearance(ctx,id,x,z,dx,dz,reach=6) {
  for (let o=.35;o<reach;o+=.5) {
    const px=x+dx*o,pz=z+dz*o;
    for (const b of ctx.nearBuildings(px,pz,1)) {
      if (b.id===id || b.area<14 || px<b.box[0] || pz<b.box[1] || px>b.box[2] || pz>b.box[3]) continue;
      if (inside(px,pz,b.outer)) return o;
    }
  }
  return reach;
}
export {edgeDistance};
