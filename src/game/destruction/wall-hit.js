// Where a blow takes a wall. Pure sums on the footprint and on the openings as they were drawn, so that they can be tested alone.
import {inRing} from '../../world/destruction.js';

/** The point of a footprint's outline nearest to a spot, its distance and the way that wall faces. */
export function nearestWall(ring,x,z) {
  let best=null;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const p=ring[j],q=ring[i],ux=q[0]-p[0],uz=q[1]-p[1],l=ux*ux+uz*uz;
    if (l<1e-6) continue;
    const t=Math.max(0,Math.min(1,((x-p[0])*ux+(z-p[1])*uz)/l)),wx=p[0]+ux*t,wz=p[1]+uz*t,d=Math.hypot(x-wx,z-wz);
    if (!best || d<best.d) best={d,x:wx,z:wz,nx:uz/Math.sqrt(l),nz:-ux/Math.sqrt(l),mx:p[0]+ux*.5,mz:p[1]+uz*.5};
  }
  if (best && inRing(ring,best.mx+best.nx*.3,best.mz+best.nz*.3)) {best.nx=-best.nx;best.nz=-best.nz;}
  return best;
}

/**
 * A hole of radius r struck in a wide pane or door: moved to the nearer jamb and up towards the head, so that it takes frame and wall with
 * the glass. panes: [x,y,z of the middle, width, height, style] each. Null where no opening is hit or the hole is as large as the opening.
 */
export function frameHit(panes,x,y,z,nx,nz,r) {
  const tx=nz,tz=-nx;
  for (const [px,py,pz,w,h] of panes) {
    const dx=x-px,dz=z-pz,s=dx*tx+dz*tz;
    if (Math.abs(dx*nx+dz*nz)>.9 || Math.abs(s)>w/2 || Math.abs(y-py)>h/2) continue;
    if (w<r*1.4 && h<r*1.4) return null;
    const to=(s<0?-1:1)*Math.max(Math.abs(s),w/2-r*.35),up=Math.max(y,Math.min(y+1.3,py+h/2-r*.45));
    return {x:x+(to-s)*tx,y:up,z:z+(to-s)*tz};
  }
  return null;
}
