// Ground relations of a building: lowest and highest grade, floor level, clearances.
import {edgeDistance,inside} from './poly.js';

/** Finished ground; past the tile's window the survey, for what reaches further than the tile knows its streets. */
export function groundAt(tile,x,z) {
  const p=tile.padded;
  if (!p || !tile.evidence?.height || x>p[0]+2 && z>p[1]+2 && x<p[2]-2 && z<p[3]-2) return tile.height(x,z);
  return tile.evidence.height(x,z) ?? tile.height(x,z);
}
export function gradeAlong(tile,ring,reach=.25) {
  let lo=Infinity,hi=-Infinity,sum=0,n=0;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l/2.2));
    const nx=(b[1]-a[1])/(l || 1)*reach,nz=-(b[0]-a[0])/(l || 1)*reach;
    for (let j=0;j<k;j++) {
      const t=j/k,h=groundAt(tile,a[0]+(b[0]-a[0])*t+nx,a[1]+(b[1]-a[1])*t+nz);
      lo=Math.min(lo,h);hi=Math.max(hi,h);sum+=h;n++;
    }
  }
  return {lo,hi,mean:sum/n};
}

/** Finished floor of a house: above grade at the entry, never buried, not absurdly high on slopes. raise: a basement standing out of the ground. */
export function houseFloor(tile,ring,door,slab,raise=0) {
  const g=gradeAlong(tile,ring),lift=(slab?.14:.34)+raise;
  const d=door?tile.height(door.x+door.dirX*.9,door.z+door.dirZ*.9):g.mean;
  const range=g.hi-g.lo;
  // A tall bank at the back is no reason for another flight at the front.
  // Keep the designed basement lift. Check both jambs on a cross slope.
  let floor=range<1?Math.max(g.hi+.1,d+lift):Math.max(d+lift,g.hi-.85);
  if (door && range>.6 && floor>d+lift+.1) {
    const {x,z,dirX,dirZ}=door;
    const at=s=>groundAt(tile,x+dirX*.35-dirZ*s,z+dirZ*.35+dirX*s);
    const walk=Math.max(d,at(0),at(-.53),at(.53));
    floor=Math.min(floor,Math.max(d+lift,walk+.12,g.hi-2.15));
  }
  // Steps to a door end before the curb does.
  if (door && tile.surfaceAt && floor-d>.5) {
    const room=roomBefore(tile,door.x,door.z,door.dirX,door.dirZ);
    if (room<6.5) return {floor:Math.min(floor,d+Math.max(.2,(room-1.5)/.29*.175)),...g,doorGrade:d};
  }
  // A door more than a storey above its own walk belongs to the lower grade instead.
  return {floor:Math.min(floor,Math.max(d+2.6,g.hi-1.6)),...g,doorGrade:d};
}

/** Metres from a wall straight out to the carriageway, 7 at most. */
export function roomBefore(tile,x,z,dx,dz) {
  let room=.8;
  while (room<7 && !/road|parking|curb/.test(tile.surfaceAt?.(x+dx*room,z+dz*room) ?? 'ground')) room+=.3;
  return room;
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
