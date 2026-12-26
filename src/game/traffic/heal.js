// Gaps in the lane graph: a through lane or a junction link that stops short of the lane it plainly runs on into (a link
// the map data did not make). Bridged with a short link of our own, so nobody halts in the middle of a freeway. Pure.

/** The lane of the same street beside the one named, or null. */
function sibling(index,id) {
  const m=/^(.*\/[fb])(\d+)$/.exec(id ?? '');
  if (m) for (let k=+m[2]-1;k>=0;k--) {const o=index.byId.get(m[1]+k);if (o) return o;}
  return null;
}
/** Bridges every open end it can; returns how many. Only lanes the index has changed can have an open end not yet looked
 * at (index.toHeal); the bridges are told to the index (index.gaps), which keeps them while both ends stand. A lane is
 * looked at once for each list of what follows it the world gives it (bridged), and again when its bridge is let go. */
export function heal(index) {
  let made=0;
  const p={x:0,y:0,z:0,dx:0,dz:0,i:0};
  for (const lane of index.toHeal?.() ?? index.list) {
    if (lane.minor && !lane.isLink || lane.nextLanes.length || lane.temp || lane.bridged===lane.raw.next) continue;
    lane.bridged=lane.raw.next;
    // A link into a lane its street does not have (two tiles that count the lanes differently): into the street's nearest one.
    const kin=lane.isLink?sibling(index,lane.raw.to ?? lane.raw.next?.[0]):null;
    if (kin) {
      lane.nextLanes=[kin];kin.prevLanes.push(lane);
      for (const l of [lane,...kin.prevLanes]) for (const o of index.junctions?.get(l.junction) ?? []) o.conflicts=null;
      index.gaps?.push([lane,null,kin]);
      made++;
      continue;
    }
    const e=lane.points.at(-1),q=lane.points.at(-2),l=Math.hypot(e[0]-q[0],e[2]-q[2]) || 1,dx=(e[0]-q[0])/l,dz=(e[2]-q[2])/l,ey=e[1] ?? 0;
    let best=null,score=Infinity;
    for (const o of index.nearby(e[0],e[2],50)) {
      if (o===lane || o.isLink || o.minor || o.edge===lane.edge || lane.prevLanes.includes(o)) continue;
      // Where it begins, ahead.
      const s=o.points[0],n=o.points[1],m=Math.hypot(n[0]-s[0],n[2]-s[2]) || 1,ox=(n[0]-s[0])/m,oz=(n[2]-s[2])/m,gx=s[0]-e[0],gz=s[2]-e[2],g=Math.hypot(gx,gz);
      if (g<45 && ox*dx+oz*dz>.6 && (g<2 || (gx*dx+gz*dz)/g>.5) && Math.abs((s[1] ?? ey)-ey)<2) {
        const v=g+Math.abs(gx*-dz+gz*dx)*2;
        if (v<score) {score=v;best={o,at:0};}
      }
      // Or beside, running on: a lane dropped between two pieces of a street.
      if (!index.project || o.length<50) continue;
      const at=index.project(o,e[0],e[2],0);
      index.at(o,at,p);
      const lat=Math.hypot(p.x-e[0],p.z-e[2]),ahead=at+Math.max(18,lat*6);
      if (lat<6 && lat>.4 && p.dx*dx+p.dz*dz>.9 && ahead<o.length-8 && Math.abs((p.y ?? ey)-ey)<2 && lat*3+5<score) {score=lat*3+5;best={o,at:ahead};}
    }
    // Or round the corner: a street that begins at the same junction, the turn the map left out (never back the way it came).
    if (!best) for (const o of index.nearby(e[0],e[2],20)) {
      if (o===lane || o.isLink || o.minor || o.edge===lane.edge || o.length<8) continue;
      const s=o.points[0],n=o.points[1],m=Math.hypot(n[0]-s[0],n[2]-s[2]) || 1,ox=(n[0]-s[0])/m,oz=(n[2]-s[2])/m,g=Math.hypot(s[0]-e[0],s[2]-e[2]);
      if (g>18 || ox*dx+oz*dz<-.3 || Math.abs((s[1] ?? ey)-ey)>2 || (s[0]-e[0])*dx+(s[2]-e[2])*dz<-2) continue;
      const v=g+(o.index ?? 0)*2+20;
      if (v<score) {score=v;best={o,at:0,turn:dx*oz-dz*ox>0?'r':'l'};}
    }
    // Or, where a divided street stops at a junction whose other side is not made, round the median and back.
    if (!best && !lane.isLink) for (const o of index.nearby(e[0],e[2],30)) {
      if (o.isLink || o.minor || o.length<20) continue;
      const s=o.points[0],n=o.points[1],m=Math.hypot(n[0]-s[0],n[2]-s[2]) || 1,gx=s[0]-e[0],gz=s[2]-e[2],along=gx*dx+gz*dz,left=gx*dz-gz*dx;
      if (((n[0]-s[0])*dx+(n[2]-s[2])*dz)/m>-.9 || along<-9 || along>9 || left<9 || left>28 || Math.abs((s[1] ?? ey)-ey)>2) continue;
      const v=left+Math.abs((o.index ?? 0)-(lane.index ?? 0))*4;
      if (v<score) {score=v;best={o,at:0,turn:'u'};}
    }
    if (!best) continue;
    const o=best.o;
    index.at(o,best.at,p);
    const s=[p.x,p.y ?? ey,p.z],g=Math.hypot(s[0]-e[0],s[2]-e[2]),k=g*(best.turn==='u'?.66:.4),steps=Math.max(2,Math.ceil(g/(best.turn==='u'?1.2:3))),pts=[];
    for (let i=0;i<=steps;i++) {
      const t=i/steps,u=1-t,c1=[e[0]+dx*k,e[2]+dz*k],c2=[s[0]-p.dx*k,s[2]-p.dz*k];
      pts.push([e[0]*u*u*u+3*c1[0]*u*u*t+3*c2[0]*u*t*t+s[0]*t*t*t,ey*u+s[1]*t,e[2]*u*u*u+3*c1[1]*u*u*t+3*c2[1]*u*t*t+s[2]*t*t*t]);
    }
    const link=index.prepare({id:`gap:${lane.id}`,points:pts,speed:Math.min(lane.speed,o.speed,best.turn?6:Infinity),width:lane.width,next:[]});
    Object.assign(link,{isLink:true,temp:true,turn:best.turn ?? 's',nextLanes:[o],prevLanes:[lane],cars:[],entry:best.at || undefined});
    lane.nextLanes=[link];o.prevLanes.push(link);
    index.gaps?.push([lane,link,o]);
    made++;
  }
  crossOver(index);
  besides(index);
  return made;
}
/** Marks every lane that nobody is let into from the side, nor either of the two after it (driver.js sideZip): that is nearly all of them,
 *  and their drivers need not look for it. The mark holds until the lanes change. */
function besides(index) {
  const joint=l=>l.temp && l.entry!==undefined && l.prevLanes.length>0,none=!!index.gaps && !index.gaps.some(([,link])=>link && joint(link));
  const joined=(l,on)=>!l.isLink && l.prevLanes.some(joint) || on>0 && l.nextLanes.some(o=>joined(o,on-1));
  for (const lane of index.list) lane.alone=none || !joined(lane,2)?index.rebuilt:undefined;
}
/** Where two divided streets meet, the map has four crossings joined by pieces of lane a metre or two long, and the inner
 *  lane of such a piece turns left only: right for who came along that street, but who has just turned left onto it could
 *  only turn left again, and again, round and round in the box until it was shut. They get the way straight on, beside the
 *  lane next to theirs. */
function crossOver(index) {
  if (!index.across) return;
  const left=l=>l.turn==='l' || l.turn==='u';
  for (const lane of index.list) {
    if (lane.length>26 || lane.isLink || lane.temp || !lane.right || !lane.nextLanes.length || !lane.nextLanes.every(left) || !lane.prevLanes.some(left)) continue;
    let sib=null;
    for (let r=index.byId.get(lane.right),k=0;r && !sib && k<4;r=index.byId.get(r.right),k++) sib=r.nextLanes.find(l=>l.isLink && l.turn==='s' && l.nextLanes.length);
    if (!sib) continue;
    const to=sib.nextLanes[0],o=index.byId.get(to.left) ?? to;
    if (o.isLink || o===lane) continue;
    if (lane.over?.nextLanes[0]!==o || lane.over.junction!==sib.junction) {
      const e=lane.points.at(-1),q=lane.points.at(-2),s=o.points[0],n=o.points[1],l=Math.hypot(e[0]-q[0],e[2]-q[2]) || 1,m=Math.hypot(n[0]-s[0],n[2]-s[2]) || 1,g=Math.hypot(s[0]-e[0],s[2]-e[2]),k=g*.4,pts=[];
      if (g>70) continue;
      const c1=[e[0]+(e[0]-q[0])/l*k,e[2]+(e[2]-q[2])/l*k],c2=[s[0]-(n[0]-s[0])/m*k,s[2]-(n[2]-s[2])/m*k];
      for (let i=0,steps=Math.max(2,Math.ceil(g/3));i<=steps;i++) {
        const t=i/steps,u=1-t;
        pts.push([e[0]*u*u*u+3*c1[0]*u*u*t+3*c2[0]*u*t*t+s[0]*t*t*t,e[1]*u+s[1]*t,e[2]*u*u*u+3*c1[1]*u*u*t+3*c2[1]*u*t*t+s[2]*t*t*t]);
      }
      lane.over=index.prepare({id:`across:${lane.id}`,points:pts,speed:Math.min(lane.speed,9),width:lane.width,next:[o.id],junction:sib.junction});
      Object.assign(lane.over,{temp:true,turn:'s',nextLanes:[o],prevLanes:[lane],cars:[]});
    }
    const link=lane.over;
    lane.nextLanes=[...lane.nextLanes,link];o.prevLanes=[...o.prevLanes,link];
    index.junctions.get(link.junction)?.push(link);
    index.across.push([lane,link,o]);
  }
  if (index.across.length) for (const links of index.junctions.values()) for (const l of links) l.conflicts=null;
}
