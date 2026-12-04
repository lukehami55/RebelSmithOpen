// The way ahead along the drivable network: on a road, the player will be where the road goes, not where the
// last few seconds of turning point. Pure.

/**
 * [[x,z],...] from the player along their lane and the straightest lane after each, about `reach` metres, or null
 * off any road (or crossing one). nearest(x,z,r,filter) -> {lane,s,y,dx,dz} | null; byId: lanes by id.
 */
export function roadAhead({nearest,byId},{x,z,y=null,vx,vz},reach) {
  const speed=Math.hypot(vx,vz);
  if (speed<8 || !nearest) return null;
  const hx=vx/speed,hz=vz/speed,skip=new Set();
  let n=null;
  for (let k=0;k<3 && !n;k++) {
    const q=nearest(x,z,9,l=>!skip.has(l));
    if (!q) return null;
    if (q.dx*hx+q.dz*hz>.75 && (y===null || !Number.isFinite(q.y) || Math.abs(y-q.y)<8)) n=q;
    else skip.add(q.lane);
  }
  if (!n) return null;
  const out=[[x,z]];
  let lane=n.lane,from=n.s,length=0,last=out[0];
  const put=(px,pz)=>{const d=Math.hypot(px-last[0],pz-last[1]);if (d<25) return;length+=d;out.push(last=[px,pz]);};
  for (let hops=0;lane && length<reach && hops<60;hops++) {
    const p=lane.points;
    let s=0;
    for (let i=1;i<p.length && length<reach;i++) {
      s+=Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);
      if (s>from) put(p[i][0],p[i][2]);
    }
    from=0;
    const end=p.at(-1),before=p.at(-2) ?? end,dir=Math.atan2(end[2]-before[2],end[0]-before[0]);
    let best=null,turn=Infinity;
    for (const id of lane.next ?? []) {
      const l=byId.get(id);
      if (!l || l.points.length<2) continue;
      const a=Math.atan2(l.points[1][2]-l.points[0][2],l.points[1][0]-l.points[0][0]),t=Math.abs(Math.atan2(Math.sin(a-dir),Math.cos(a-dir)));
      if (t<turn) {turn=t;best=l;}
    }
    lane=best;
  }
  const tail=out.at(-1);
  if (out.length>1 && Math.hypot(tail[0]-last[0],tail[1]-last[1])>0) out.push(last);
  return out.length>1?out:null;
}
