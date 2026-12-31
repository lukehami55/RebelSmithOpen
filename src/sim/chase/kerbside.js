// What is parked along the road takes some of its width. Everyone in the chase keeps to what is left, instead of finding out by driving into it.
const STEP=4;

/** The free width between what is parked at one place of a route: metres to the side of its middle, [left, right] of the driver.
 *  near(x,z,radius,visit): every vehicle that stands there, {x,z,yaw,spec}. */
export function roomAt(p,near) {
  let lo=-Infinity,hi=Infinity;
  near(p.x,p.z,9,f=>{
    const rx=f.x-p.x,rz=f.z-p.z,along=rx*p.dx+rz*p.dz,side=rz*p.dx-rx*p.dz;
    // How far it reaches along the road and across it, as it stands.
    const turn=f.yaw-Math.atan2(p.dx,p.dz),s=Math.abs(Math.sin(turn)),c=Math.abs(Math.cos(turn));
    const long=(f.spec?.length ?? 4.7)/2,wide=(f.spec?.width ?? 1.9)/2;
    if (Math.abs(along)>long*c+wide*s+STEP/2) return;
    const out=long*s+wide*c;
    if (side>=0) hi=Math.min(hi,side-out);else lo=Math.max(lo,side+out);
  });
  return [lo,hi];
}

/** steer(s, side, ahead, half): the side to hold with a vehicle that reaches `half` metres either way, for all that stands within `ahead` metres. */
export function createKerbside(route,near) {
  const known=new Map();
  const at=k=>{
    let room=known.get(k);
    if (!room) known.set(k,room=roomAt(route.at(k*STEP),near));
    return room;
  };
  return (s,side,ahead,half)=>{
    let lo=-Infinity,hi=Infinity;
    // (From the rear axle on: the tail has to be past it as well.)
    for (let k=Math.floor((s-2.6)/STEP),end=Math.ceil((s+ahead)/STEP);k<=end;k++) {
      const [a,b]=at(k);
      // The nearest squeeze counts first: what comes after it only as far as it leaves a way through.
      const l=Math.max(lo,a+half),h=Math.min(hi,b-half);
      if (l>h) {if (!Number.isFinite(lo) && !Number.isFinite(hi)) return (a+b)/2;break;}
      lo=l;hi=h;
    }
    return Math.max(lo,Math.min(hi,side));
  };
}
