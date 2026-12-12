// A lane's middle vertex may be a junction seam, even on a 100 m link.
// Project onto usable run length instead. Leave a car and camera behind,
// plus room to brake before the first crossing or downstream turn.
export function roadStart(lanes,home,ground,crossings=[],walks=[]) {
  const guards=crossings.flatMap(c=>c.lines);
  // Project onto the real skewed zebra, including both carriageways. Unlike
  // a rail stop line, the same walk must protect traffic in both directions.
  for (const {x,z,dx,dz,left,right,k=0} of walks) {
    const scale=Math.hypot(1,k),mid=(right-left)/2;
    guards.push({walk:true,x:x+mid*(dx*k-dz),z:z+mid*(dz*k+dx),
      dx:(dx+dz*k)/scale,dz:(dz-dx*k)/scale,width:(left+right)*scale/2,span:9});
  }
  const candidates=[];
  for (const lane of lanes) {
    if (lane.from || lane.minor || lane.gone || lane.points.length<2) continue;
    const p=lane.points;
    let length=0;
    for (let i=1;i<p.length;i++) length+=Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);
    const end=lane.stopAt>0?Math.min(length,lane.stopAt):length;
    if (end<5) continue;
    const short=end<23,lo=short?end*.42:9,hi=short?lo:end-13;
    const penalty=(lane.freeway || lane.rank>=8?120:0)+(lane.level?48:0)+(lane.link?65:0)+
      (lane.turns?.length && !lane.turns.some(t=>t==='through' || t==='none')?32:0)+(short?55:0);
    let s=0,best=null;
    for (let i=1;i<p.length && s<=hi;i++) {
      const [x,y,z]=p[i-1],dx=p[i][0]-x,dz=p[i][2]-z,len=Math.hypot(dx,dz);
      const a=Math.max(0,lo-s),b=Math.min(len,hi-s);
      s+=len;
      if (len<.01 || b<a || !Number.isFinite(y+p[i][1])) continue;
      const foot=((home.x-x)*dx+(home.z-z)*dz)/len;
      let ranges=[[a,b]];
      // A rail crossing may be in the middle of a long uninterrupted lane.
      // Reserve its swept zone and keep the player behind the lowered arm.
      if (!lane.level) for (const line of guards) {
        const along=(line.dx*dx+line.dz*dz)/len;
        if (line.walk ? Math.abs(along)<.5 : along<.7 || Math.abs(line.y-y)>4) continue;
        const stop=((line.x-x)*line.dx+(line.z-z)*line.dz)/along;
        if (stop-12>b || stop+line.span+7<a) continue;
        if (Math.abs((x+stop*dx/len-line.x)*line.dz-(z+stop*dz/len-line.z)*line.dx)>line.width+1) continue;
        ranges=ranges.flatMap(([l,h])=>[[l,Math.min(h,stop-12)],[Math.max(l,stop+line.span+7),h]].filter(([u,v])=>v>=u));
      }
      for (const [l,h] of ranges) {
        const t=Math.max(l,Math.min(h,foot))/len;
        const u=x+t*dx,v=z+t*dz,score=penalty+Math.hypot(u-home.x,v-home.z)+(lane.stopAt>0?0:Math.max(0,18-(s-len+t*len)));
        if (!best || score<best.score) best={score,id:lane.id,x:u,z:v,y:y+(p[i][1]-y)*t,yaw:Math.atan2(dx,dz)};
      }
    }
    if (best) candidates.push(best);
  }
  candidates.sort((a,b)=>a.score-b.score || String(a.id).localeCompare(String(b.id)));
  for (const {x,y,z,yaw} of candidates) {
    // Vehicle placement uses the highest floor. Don't pick a street underneath a deck.
    const g=ground(x,z);
    if (!g || g.provisional || Math.abs(g.y-y)>1 || g.surface!=='road') continue;
    return {x,y:g.y,z,yaw};
  }
  return {x:home.x,z:home.z,yaw:0};
}
