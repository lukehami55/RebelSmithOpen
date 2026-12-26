// What people keep open so as to see and be seen: the ground between a house and its street, the first forty metres before its face, and the
// corners of a crossing. No brush is grown there however closed the crowns look from the air: a hidden house costs more than a thin wood.
// Read from the map alone, so that near tiles agree.
const STEP=2,PAD=24;
/** Streets people live along; tracks, drives and freeways have no fronts. */
const STREET=/^(trunk|primary|secondary|tertiary|residential|unclassified|living_street)$/;
export const FRONT=40,REACH=62,CORNER=20,SIDE=7;

const MADE=new WeakMap();
/** (x,z) -> must stay open. tile.vectors as read by data/vectors.js; false everywhere without houses or crossings. */
export function viewsOf(vectors,bounds) {
  if (!vectors) return ()=>false;
  const made=MADE.get(vectors),[w,n,e,s]=bounds;
  if (made && made.w<=w && made.n<=n && made.e>=e && made.s>=s) return made.at;
  const at=draw(vectors,bounds);
  MADE.set(vectors,{w,n,e,s,at});
  return at;
}

function draw(vectors,[w,n,e,s]) {
  const i0=Math.floor((w-PAD)/STEP),j0=Math.floor((n-PAD)/STEP),cols=Math.ceil((e+PAD)/STEP)-i0+1,rows=Math.ceil((s+PAD)/STEP)-j0+1,open=new Uint8Array(cols*rows);
  const stamp=(a,b,c,d,test)=>{
    for (let j=Math.max(0,Math.ceil(b/STEP)-j0);j<=Math.min(rows-1,Math.floor(d/STEP)-j0);j++) for (let i=Math.max(0,Math.ceil(a/STEP)-i0);i<=Math.min(cols-1,Math.floor(c/STEP)-i0);i++)
      if (!open[j*cols+i] && test((i+i0)*STEP,(j+j0)*STEP)) open[j*cols+i]=1;
  };
  const roads=(vectors.roads ?? []).filter(r=>STREET.test(r.cls) && !r.bridge && !r.tunnel && r.points?.length>1);
  for (const b of vectors.nearBuildings ?? vectors.buildings ?? []) {
    if (!b.box || b.minHeight>1 || b.area<45) continue;
    const [a,c,d,f]=b.box,x=(a+d)/2,z=(c+f)/2,hw=(d-a)/2,hd=(f-c)/2,near=new Map();
    if (x<w-REACH-PAD || x>e+REACH+PAD || z<n-REACH-PAD || z>s+REACH+PAD) continue;
    // A house at a corner has two streets; the pieces of one street are one.
    for (const r of roads) {
      const p=nearest(r.points,x,z),far=p.d-Math.hypot(hw,hd)*.8;
      if (far>REACH) continue;
      const way=Math.round(Math.atan2(p.z-z,p.x-x)/(Math.PI/2));
      if (!(near.get((way+4)%4)?.d<=p.d)) near.set((way+4)%4,p);
    }
    for (const p of near.values()) {
      if (p.d<1) continue;
      const ux=(p.x-x)/p.d,uz=(p.z-z)/p.d,half=Math.abs(uz)*hw+Math.abs(ux)*hd+SIDE,face=Math.abs(ux)*hw+Math.abs(uz)*hd,long=Math.min(p.d,face+Math.max(FRONT,p.d-face));
      // A little wider at the street: a house is seen coming, not only from right before it.
      stamp(Math.min(x,p.x)-half-14,Math.min(z,p.z)-half-14,Math.max(x,p.x)+half+14,Math.max(z,p.z)+half+14,(q,t)=>{
        const along=(q-x)*ux+(t-z)*uz,across=Math.abs((t-z)*ux-(q-x)*uz);
        return along>=0 && along<=long && across<=half+Math.max(0,along-face)*.25;
      });
    }
  }
  for (const [x,z] of crossings(roads)) stamp(x-CORNER,z-CORNER,x+CORNER,z+CORNER,(q,t)=>Math.hypot(q-x,t-z)<=CORNER);
  return (x,z)=>{const i=Math.round(x/STEP)-i0,j=Math.round(z/STEP)-j0;return i>=0 && j>=0 && i<cols && j<rows && open[j*cols+i]===1;};
}

function nearest(points,x,z) {
  let best={d:Infinity};
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1))),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(px-x,pz-z);
    if (d<best.d) best={x:px,z:pz,d};
  }
  return best;
}

/** Where a street ends on another, or two pass through one point, at an angle: not the joints between the pieces of one street. */
export function crossings(roads) {
  const at=new Map(),key=(x,z)=>`${Math.round(x)},${Math.round(z)}`;
  for (const r of roads) r.points.forEach(([x,z],i)=>{
    const k=key(x,z),arms=at.get(k) ?? {x,z,ways:[]};
    for (const q of [r.points[i-1],r.points[i+1]]) if (q) {const a=Math.atan2(q[1]-z,q[0]-x);if (!arms.ways.some(o=>Math.cos(o-a)>.94)) arms.ways.push(a);}
    at.set(k,arms);
  });
  return [...at.values()].filter(a=>a.ways.length>2).map(a=>[a.x,a.z]);
}
