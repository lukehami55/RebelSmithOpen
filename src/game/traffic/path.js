// Axle poses along a route. Lane stations (and therefore stop lines and car
// following) stay in metres on the original polyline. Blend the two tangents
// at a vertex over a few metres on either side, including at lane boundaries.
const BEND=3.6,REACH=18;
const sample={};

// At a repeated terminal point the lane search returns the final, empty
// segment. Use the adjacent nonempty segment for the tangent and extrapolate
// from it, including when an axle is behind an open start.
function point(index,lane,s,out) {
  index.at(lane,s,out);
  if (out.dx || out.dz || !lane.length) return;
  const eps=Math.min(1e-6,lane.length/2),inside=s<=0?eps:lane.length-eps;
  index.at(lane,inside,out);
  out.x+=out.dx*(s-inside);out.z+=out.dz*(s-inside);
}

export function following(car,lane) {
  if (lane.nextLanes?.length===1) return lane.nextLanes[0];
  if (car.plan?.lane===lane && lane.nextLanes.includes(car.plan.next)) return car.plan.next;
  return null;
}

// Walk forward from the bumper for collision checks. A forecourt or healed
// merge can join partway along the next lane. Stop on a malformed empty cycle.
export function aheadAt(car,d,index,out) {
  let lane=car.lane,s=car.s+d;
  for (let hops=0;lane && hops<32;hops++) {
    if (s<=lane.length) {index.at(lane,s,out);return lane;}
    s+=(lane.entry ?? 0)-lane.length;
    lane=hops===0?car.next:following(car,lane) ?? lane.nextLanes?.[0];
  }
  return null;
}

// Convolve a corner with a symmetric parabolic kernel. A straight continues
// unchanged. The position correction is the integral of the heading correction,
// so heading, position and curvature agree even through closely spaced vertices.
function corner(out,d,sign,dx,dz) {
  if (d>=BEND) return;
  const t=d/BEND,u=1-t,shift=BEND*u*u*u*(3+t)/16,rate=sign*u*u*(2+t)/4;
  out.x+=dx*shift;out.z+=dz*shift;
  out.dx+=dx*rate;out.dz+=dz*rate;
}

// Adjacent tiles can disagree on lateral offset. Replace the step between
// endpoints with a smooth change, longer for a wider shift. Never stretch a
// zero-length link into a sideways (or backwards) segment.
function seam(out,d,sign,dx,dz) {
  if (Math.abs(dx)+Math.abs(dz)<1e-7) return;
  const gap=Math.hypot(dx,dz);
  const span=Math.min(REACH,Math.max(BEND,13*Math.sqrt(gap)));
  if (d>=span) return;
  const t=(1-d/span)/2,shift=sign*t*t*(3-2*t),rate=3*t*(1-t)/span;
  out.x+=dx*shift;out.z+=dz*shift;
  out.dx+=dx*rate;out.dz+=dz*rate;
}

// Negative indices follow the actual path back. Look ahead only over a
// committed movement or a single exit, never guess at a fork.
function piece(car,k) {
  if (k===0) return car.lane;
  if (k<0) return k===-1?car.prev:car.back?.[-k-1];
  let lane=car.next;
  for (let i=1;i<k && lane;i++) lane=following(car,lane);
  return lane;
}

function blend(car,index,out,k,lane,s,sign) {
  const ahead=sign>0;
  let i=out.i;
  for (let hops=0;hops<24;hops++) {
    const {cum,points}=lane,entry=ahead?0:piece(car,k-1)?.entry ?? 0;
    // Interior slope changes. Repeated vertices count just once.
    for (;;) {
      const j=ahead?i+1:i,d=(cum[j]-s)*sign;
      if (d>=BEND || cum[j]<=entry || j===points.length-1) break;
      let next=i+sign;
      while (next>=0 && next+1<cum.length && cum[next+1]===cum[next]) next+=sign;
      if (next<0 || next+1>=cum.length) break;
      const a=points[i],b=points[i+1],c=points[next],e=points[next+1],u=sign/(cum[i+1]-cum[i]),v=sign/(cum[next+1]-cum[next]);
      corner(out,d,sign,(e[0]-c[0])*v-(b[0]-a[0])*u,(e[2]-c[2])*v-(b[2]-a[2])*u);
      i=next;
    }
    const end=ahead?lane.length:entry,d=(end-s)*sign;
    if (d>=REACH || d<0) break;
    // Skip links with no travelled distance. Compare the actual two lanes,
    // independent of which tile supplied the link or where it put the point.
    let other,start;
    do {
      k+=sign;
      if (Math.abs(k)>24 || !(other=piece(car,k))) return;
      start=ahead?(piece(car,k-1)?.entry ?? 0):other.length;
    } while (!other.length);
    point(index,lane,end,sample);
    const {x,z,dx,dz}=sample;
    point(index,other,start,sample);
    seam(out,d,sign,(sample.x-x)*sign,(sample.z-z)*sign);
    corner(out,d,sign,(sample.dx-dx)*sign,(sample.dz-dz)*sign);
    lane=other;s=start-sign*d;i=sample.i;
  }
}

export function axleAt(car,dist,index,out) {
  let k=0,lane=car.lane,s=car.s-dist,prev;
  while ((prev=piece(car,k-1)) && s<(prev.entry ?? 0)) {
    s+=prev.length-(prev.entry ?? 0);lane=prev;k--;
  }
  if (!lane.length) {lane=car.lane;s=car.s-dist;k=0;}
  if (!lane.length) return index.smoothAt(lane,0,out);
  // At an open start extend the tangent behind the car. Clamping both axles
  // to the first point would leave its heading undefined.
  point(index,lane,s,out);
  if (!Number.isFinite(out.y)) out.y=car.y;
  blend(car,index,out,k,lane,s,1);
  blend(car,index,out,k,lane,s,-1);
  const len=Math.hypot(out.dx,out.dz);
  if (len>1e-6) {out.dx/=len;out.dz/=len;}
  return out;
}
