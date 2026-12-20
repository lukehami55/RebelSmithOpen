// What trees leave to be seen. A crown is an egg on a stem (arena.js leaves); one before the eye hides the half of what is behind it,
// three hide it all. The trees about the last place asked for are kept, for many lines are drawn from each.
const REACH=110,THROUGH=.42;

/** How much shows along a line from a to b past these crowns, 0..1. spare: metres before b that do not count. crowns: {x,z,h,r,gy}. */
export function past(crowns,ax,ay,az,bx,by,bz,spare=0) {
  const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz) || 1,far=1-spare/l;
  let left=1;
  for (const t of crowns) {
    const tall=t.h*.4,x=(ax-t.x)/t.r,y=(ay-t.gy-t.h*.62)/tall,z=(az-t.z)/t.r,u=dx/t.r,v=dy/tall,w=dz/t.r;
    // Where the line comes nearest to the middle of it, the egg made round.
    const k=Math.max(0,Math.min(far,-(x*u+y*v+z*w)/(u*u+v*v+w*w)));
    if ((x+u*k)**2+(y+v*k)**2+(z+w*k)**2<1 && (left*=THROUGH)<.1) return 0;
  }
  return left;
}
export function createCanopy(view) {
  const list=[];
  let at=null;
  function about(x,z) {
    if (at && Math.abs(at.x-x)<.5 && Math.abs(at.z-z)<.5) return list;
    list.length=0;view.solids.crowns(x,z,REACH,list);at={x,z};
    for (const t of list) t.gy ??= view.groundAt(t.x,t.z)?.y ?? 0;
    return list;
  }
  return {
    shows:(ax,ay,az,bx,by,bz,spare=20)=>past(about(ax,az),ax,ay,az,bx,by,bz,spare),
    /** Does a crown reach within r of a place, or stand so close under it? */
    near:(x,y,z,r,under=5)=>about(x,z).some(t=>Math.hypot(t.x-x,t.z-z)<r+t.r && t.gy+t.h>y-under),
    /** Trees fall: what was kept is old. */
    forget() {at=null;},
  };
}
