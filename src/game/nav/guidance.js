// The resident lanes carry actual deck heights. Map tile layers alone don't tell
// us which road the player is on, especially where two ramps share a layer.
export function roadAt(index,{x,y,z},yaw) {
  let best=null,score=Infinity;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  for (const lane of index.nearby(x,z,38)) {
    const {points,cum}=lane;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],len=cum[i]-cum[i-1];
      if (len<.01) continue;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(len*len)));
      const dy=y-a[1]-(b[1]-a[1])*t;
      if (Math.abs(dy)>3) continue;
      const d2=(x-a[0]-dx*t)**2+(z-a[2]-dz*t)**2;
      const facing=(fx*dx+fz*dz)/len;
      const cost=d2+dy*dy*2+4*(1-facing);
      if (d2<38*38 && cost<score) {
        best={lane,s:cum[i-1]+t*len,d2,facing};
        score=cost;
      }
    }
  }
  return best;
}

// Follow only unambiguous successors. Never invent a turn across a gap,
// or choose a branch for the player at a fork.
export function approach(hit,speed) {
  if (!hit || hit.d2>36 || hit.facing<.35) return null;
  const lanes=[],reach=Math.max(90,speed*6);
  let lane=hit.lane,d=-hit.s;
  while (lane && d<reach && lanes.length<16 && !lanes.includes(lane)) {
    lanes.push(lane);
    d+=lane.length;
    if (d>reach) break;
    const end=lane.points.at(-1);
    const next=lane.nextLanes.filter(n=>!n.temp && n.turn!=='u' &&
      Math.abs(n.points[0][1]-end[1])<2 && Math.hypot(n.points[0][0]-end[0],n.points[0][2]-end[2])<6);
    if (next.length>1) {
      const roads=new Set(next.map(n=>(n.isLink?n.nextLanes[0]:n)?.edge).filter(e=>e!=null));
      if (roads.size>1 && (lane.freeway || lane.link || lane.cls==='motorway')) return {lanes,fork:d};
      break;
    }
    lane=next[0];
  }
  return {lanes,fork:null};
}
