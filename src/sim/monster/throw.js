// A throw at the size of the thing it is thrown at. The shell goes where the ball struck the picture, out of the player's own
// hand and in a true arc: a slow lob climbs and takes its time, a hard one goes flat. Pure.
const G=9.81,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Where on the picture (0..1 across, 0..1 up) and how hard. What the tracker could not see is the middle of the screen. */
export function aimOf(shot) {
  const x=shot.x ?? (shot.contactX!==null && shot.contactX!==undefined?.5+shot.contactX/4:.5),y=shot.y ?? (shot.height!==null && shot.height!==undefined?(shot.height-.15)/2.4:.5);
  return {x:clamp(x,.01,.99),y:clamp(y,.02,.98),speed:clamp(shot.speed || 10,3,70)};
}
/** Seconds in the air over a way of d metres. */
export const flightOf=(speed,d)=>(.15+4.4/Math.sqrt(speed))*clamp(d/190,.62,1.4);
/** What a throw is worth: a child's gentle one nine tenths of an ordinary one, the hardest a third more. */
export const powerOf=speed=>.92+.43*clamp((speed-4)/28,0,1)**.8;

/** The way out of the hand that arrives at b after t seconds, falling as everything falls. */
export function arc(a,b,t) {return {vx:(b.x-a.x)/t,vy:(b.y-a.y)/t+G*t/2,vz:(b.z-a.z)/t};}

/** Where a ray (unit direction) first meets a capsule grown by `grow`, or Infinity. */
export function meets(o,d,c,grow=0) {
  const r=c.r+grow,bx=c.bx-c.ax,by=c.by-c.ay,bz=c.bz-c.az,ox=o.x-c.ax,oy=o.y-c.ay,oz=o.z-c.az;
  const bb=bx*bx+by*by+bz*bz,bd=bx*d.x+by*d.y+bz*d.z,bo=bx*ox+by*oy+bz*oz,od=ox*d.x+oy*d.y+oz*d.z,oo=ox*ox+oy*oy+oz*oz;
  const ball=(x,y,z)=>{const b=x*d.x+y*d.y+z*d.z,q=b*b-(x*x+y*y+z*z-r*r);if (q<0) return Infinity;const t=-b-Math.sqrt(q);return t>=0?t:x*x+y*y+z*z<r*r?0:Infinity;};
  let best=Infinity;
  if (bb>1e-6) {
    const a=bb-bd*bd,b=bb*od-bo*bd,k=bb*(oo-r*r)-bo*bo,q=b*b-a*k;
    if (a>1e-6 && q>=0) {const t=(-b-Math.sqrt(q))/a,s=bo+t*bd;if (t>=0 && s>=0 && s<=bb) best=t;}
  }
  return Math.min(best,ball(ox,oy,oz),ball(o.x-c.bx,o.y-c.by,o.z-c.bz));
}
/** The first of some capsules on a ray: {t,part} or null. */
export function strike(o,d,list,grow=0,far=Infinity) {
  let best=null;
  for (const c of list) {const t=meets(o,d,c,grow);if (t<(best?.t ?? far)) best={t,part:c.part};}
  return best;
}
/** How far a point is from the nearest open spot's middle, in its own sizes; {spot,k} or null. */
export function nearest(p,spots) {
  let best=null;
  for (const s of spots) {const k=Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)/s.r;if (k<(best?.k ?? Infinity)) best={spot:s,k};}
  return best;
}
/**
 * What is thrown at. ray {o,d}: from the eye through the place the ball struck. town(o,d,far) -> distance to the first thing that
 * stands there. Returns {x,y,z,part,weak}: part null when it passes the monster by. One that strikes close beside an open spot is
 * helped a third of the way to it, and a hair's breadth past the body still counts; nothing else is. aim: how large a spot counts as,
 * by the level (round.js).
 */
export function targetOf({o,d},volumes,spots,town,aim=1) {
  const far=town(o,d,900),body=strike(o,d,volumes,0,far) ?? strike(o,d,volumes,1.4,far),t=body?.t ?? Math.min(far,900),p={x:o.x+d.x*t,y:o.y+d.y*t,z:o.z+d.z*t};
  // An open spot may stand a little proud of the body it is on, or be struck at its edge.
  const near=nearest(p,spots.filter(s=>s.state!=='armoured'));
  if (near && near.k<2.1*aim && (body || near.k<1.3*aim)) {
    const s=near.spot,k=near.k>1?.34:.2;
    return {x:p.x+(s.x-p.x)*k,y:p.y+(s.y-p.y)*k,z:p.z+(s.z-p.z)*k,part:body?.part ?? s.id,weak:near.k*(1-k)<=1.12*aim?s.id:null};
  }
  return {...p,part:body?.part ?? null,weak:null};
}
