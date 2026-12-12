// What counts as a hit, and what a pair of pins may be. Pure.
export const TARGET={r:1.5,h:3};
export const NEAREST=4,FARTHEST=8000;

/** Keep the launcher connected between shots. Controls arm only after the
 * camera has finished moving to the new lie. */
export function roundInput(state,paused,hit,hidden) {
  const connected=!paused && !hit && !hidden && ['ready','moving','rest','returning'].includes(state);
  return {connected,armed:connected && state==='ready'};
}

/** Does the ball's path from a to b enter the upright cylinder of the target? Swept, so nothing is too fast to count. */
export function targetHit(t,ax,ay,az,bx,by,bz,radius=0) {
  const r=t.r+radius,dx=bx-ax,dy=by-ay,dz=bz-az,fx=ax-t.x,fz=az-t.z,low=t.y-.6-radius,high=t.y+t.h+radius;
  let t0=0,t1=1;
  const A=dx*dx+dz*dz,B=fx*dx+fz*dz,C=fx*fx+fz*fz-r*r;
  if (A<1e-12) {if (C>0) return false;}
  else {
    const D=B*B-A*C;
    if (D<0) return false;
    const q=Math.sqrt(D);
    t0=Math.max(t0,(-B-q)/A);t1=Math.min(t1,(-B+q)/A);
  }
  if (Math.abs(dy)<1e-12) {if (ay<low || ay>high) return false;}
  else {
    const a=(low-ay)/dy,b=(high-ay)/dy;
    t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));
  }
  return t0<=t1;
}

const YARD=.9144;
export const yards=m=>m/YARD;
/** A distance as a player reads it: feet when close, yards beyond, miles far off. */
export function distanceText(m) {
  return m<18?`${Math.round(m/.3048)} ft`:m<1600?`${Math.round(yards(m))} yd`:`${(m/1609.34).toFixed(1)} mi`;
}
