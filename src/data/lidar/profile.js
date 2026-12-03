// Upright profile of one tall structure (water tower, silo, mast) from the returns around its point.
// Pure: what stands there, how high and how wide it is, and what holds it up.

const RISE=3,SECTORS=24;

/**
 * -> {ground, top, x, z, radius, bow, core, legs, ring, stem, returns} (metres over the ground) or null.
 *   radius  of the widest part            bow   height of the dome over its own widest part
 *   core    share of levels under the bowl with returns on the axis          stem  radius of what stands there
 *   legs    share of levels under it with returns at the edge                ring  share of the compass those fill
 */
export function uprightProfile(points,at,reach,ground) {
  const [cx,cz]=at,list=[];
  for (let i=0;i<points.n;i++) {
    const dx=points.x[i]-cx,dz=points.z[i]-cz,h=points.hag[i];
    if (dx*dx+dz*dz<reach*reach && h>2.5 && h<140 && !(points.cls[i]>=3 && points.cls[i]<=5 && h<24)) list.push(i);
  }
  if (list.length<12) return null;
  const heights=list.map(i=>points.hag[i]).sort((a,b)=>a-b),top=heights[Math.floor(heights.length*.997)];
  if (top<9) return null;
  // The axis is the middle of what stands in the top part. Cells, not returns: overlapping flight lines crowd one side.
  const high=list.filter(i=>points.hag[i]>top*.78),cells=new Map();
  for (const i of high) {
    const k=`${Math.floor(points.x[i])},${Math.floor(points.z[i])}`;
    if (!cells.has(k)) cells.set(k,[points.x[i],points.z[i]]);
  }
  if (cells.size<4) return null;
  const spots=[...cells.values()],span=k=>{const s=spots.map(q=>q[k]).sort((a,b)=>a-b),c=Math.min(2,Math.floor(s.length*.03));return (s[c]+s[s.length-1-c])/2;};
  const x=span(0),z=span(1),away=i=>Math.hypot(points.x[i]-x,points.z[i]-z),levels=[];
  for (const i of list) (levels[Math.floor(points.hag[i]/RISE)] ??= []).push(i);
  let radius=0;
  levels.forEach((l,k)=>{
    if (!l || k*RISE<top*.62 || l.length<4) return;
    const r=l.map(away).sort((a,b)=>a-b);
    radius=Math.max(radius,r[Math.floor(r.length*.96)]);
  });
  if (!(radius>.2)) return null;
  // A dome falls away from its axis as an ellipse does; the rim sits `bow` below the top.
  const bows=[];
  for (const i of high) {
    const r=away(i)/radius;
    if (r>.35 && r<.95) bows.push((top-points.hag[i])/(1-Math.sqrt(1-r*r)));
  }
  bows.sort((a,b)=>a-b);
  const bow=bows.length>5?Math.max(radius*.08,Math.min(radius*1.15,bows[bows.length>>1])):null;
  let core=0,legs=0,n=0;
  const on=[],round=new Set(),from=Math.max(1,Math.floor(top*.12/RISE)),to=Math.floor((top-(bow ?? radius*.5)-radius*.55)/RISE);
  for (let k=from;k<=Math.max(from,to);k++) {
    n++;
    let axis=0,edge=0;
    for (const i of levels[k] ?? []) {
      const r=away(i);
      if (r<Math.max(1.2,radius*.4)) {axis++;on.push(r);}
      else if (r>radius*.62 && r<radius*1.1) {
        edge++;
        // Trees stand round a tower; only what is above them can be its own.
        if (k*RISE>Math.min(22,top*.45)) round.add(Math.floor((Math.atan2(points.z[i]-z,points.x[i]-x)/Math.PI+1)*SECTORS/2)%SECTORS);
      }
    }
    core+=Number(axis>0);legs+=Number(edge>1);
  }
  on.sort((a,b)=>a-b);
  return {ground,top,x,z,radius,bow,core:core/n,legs:legs/n,ring:round.size/SECTORS,stem:on.length>4?on[Math.floor(on.length*.85)]:null,returns:list.length};
}
