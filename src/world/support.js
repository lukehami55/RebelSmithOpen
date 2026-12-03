// What holds what up. Nodes are boxes turned about the upright: {x,z,ux,uz (unit, along u),hu,hv,y0,y1,reach,held}.
// A node stands when it is held (ground, a wall) or rests on, hangs from or joins one that stands, as far
// sideways as its matter can carry. Pure.

const GAP=.22;

/** Do two upright boxes meet, within a gap? */
export function meets(a,b,gap=GAP) {
  if (a.y0>b.y1+gap || a.y1<b.y0-gap) return false;
  const dx=b.x-a.x,dz=b.z-a.z;
  if (dx*dx+dz*dz>(a.r+b.r+gap)**2) return false;
  for (const [ux,uz] of [[a.ux,a.uz],[-a.uz,a.ux],[b.ux,b.uz],[-b.uz,b.ux]]) {
    const d=Math.abs(dx*ux+dz*uz),ra=a.hu*Math.abs(a.ux*ux+a.uz*uz)+a.hv*Math.abs(-a.uz*ux+a.ux*uz),rb=b.hu*Math.abs(b.ux*ux+b.uz*uz)+b.hv*Math.abs(-b.uz*ux+b.ux*uz);
    if (d>ra+rb+gap) return false;
  }
  return true;
}

/** Links between nodes that meet: lists of neighbours by index. Nodes flagged `decor` carry nothing. */
export function contacts(nodes,gap=GAP) {
  for (const n of nodes) n.r ??= Math.hypot(n.hu,n.hv);
  const order=nodes.map((n,i)=>i).sort((i,j)=>nodes[i].x-nodes[i].r-(nodes[j].x-nodes[j].r)),links=nodes.map(()=>[]);
  for (let a=0;a<order.length;a++) {
    const i=order[a],n=nodes[i],end=n.x+n.r+gap;
    for (let b=a+1;b<order.length;b++) {
      const j=order[b],m=nodes[j];
      if (m.x-m.r>end) break;
      if (meets(n,m,gap)) {links[i].push(j);links[j].push(i);}
    }
  }
  return links;
}

/**
 * Which nodes stand. gone: indexes to leave out. Standing on something costs nothing; holding on sideways or hanging
 * spends the node's own reach, and a run of such holds adds up.
 */
export function standing(nodes,links,gone=null) {
  const cost=nodes.map((n,i)=>n.held && !gone?.has(i)?0:Infinity),queue=[];
  cost.forEach((c,i)=>{if (c===0) queue.push(i);});
  while (queue.length) {
    const i=queue.shift(),n=nodes[i];
    if (n.decor) continue;
    for (const j of links[i]) {
      if (gone?.has(j)) continue;
      const m=nodes[j],on=m.y0>=n.y1-Math.max(.25,(n.y1-n.y0)*.12) || m.y0>(n.y0+n.y1)/2 && m.hu*m.hv<=n.hu*n.hv*1.4;
      // Sideways and hanging: how far its middle is from the carrier's side.
      const dx=Math.abs((m.x-n.x)*n.ux+(m.z-n.z)*n.uz)-n.hu,dz=Math.abs(-(m.x-n.x)*n.uz+(m.z-n.z)*n.ux)-n.hv,out=Math.hypot(Math.max(0,dx),Math.max(0,dz));
      // A wide thing on one slim post tips once its middle is far from it.
      const step=on && out<Math.min(m.hu,m.hv)*.9+.35?0:on?out*.7:out*.8+.12,next=cost[i]+step;
      if (next>(m.reach ?? 2.5) || next>=cost[j]-1e-6) continue;
      cost[j]=next;
      queue.push(j);
    }
  }
  return cost.map(c=>c<Infinity);
}

/** Indexes that fall once `gone` are out: only what stood before. */
export function unsupported(nodes,links,gone) {
  const before=standing(nodes,links),after=standing(nodes,links,gone);
  const out=[];
  for (let i=0;i<nodes.length;i++) if (before[i] && !after[i] && !gone.has(i)) out.push(i);
  return out;
}

/** An upright box about points [x,y,z,...]: its long side follows the points. */
export function boxOf(p,n=p.length/3) {
  let mx=0,mz=0,y0=Infinity,y1=-Infinity;
  for (let k=0;k<n;k++) {mx+=p[k*3];mz+=p[k*3+2];y0=Math.min(y0,p[k*3+1]);y1=Math.max(y1,p[k*3+1]);}
  mx/=n;mz/=n;
  let xx=0,zz=0,xz=0;
  for (let k=0;k<n;k++) {const a=p[k*3]-mx,b=p[k*3+2]-mz;xx+=a*a;zz+=b*b;xz+=a*b;}
  const t=.5*Math.atan2(2*xz,xx-zz),ux=Math.cos(t),uz=Math.sin(t);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (let k=0;k<n;k++) {
    const a=p[k*3]-mx,b=p[k*3+2]-mz,u=a*ux+b*uz,v=-a*uz+b*ux;
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  const cu=(u0+u1)/2,cv=(v0+v1)/2,hu=(u1-u0)/2,hv=(v1-v0)/2;
  return {x:mx+cu*ux-cv*uz,z:mz+cu*uz+cv*ux,ux,uz,hu,hv,y0,y1,r:Math.hypot(hu,hv)};
}

/**
 * Groups of triangles that share corners. positions: 9 numbers a triangle. -> [[triangle numbers]].
 * Corners closer than about 1 cm are one.
 */
export function islands(positions) {
  const n=positions.length/9,parent=new Int32Array(n),at=new Map(),find=i=>{while (parent[i]!==i) i=parent[i]=parent[parent[i]];return i;},lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for (let q=0;q<positions.length;q++) {const v=positions[q],k=q%3;if (v<lo[k]) lo[k]=v;if (v>hi[k]) hi[k]=v;}
  // One number a corner: a lattice of 1.25 cm counted from the lowest corner.
  const nx=Math.ceil((hi[0]-lo[0])*80)+2,ny=Math.ceil((hi[1]-lo[1])*80)+2;
  for (let t=0;t<n;t++) {
    parent[t]=t;
    for (let k=0;k<3;k++) {
      const q=t*9+k*3,key=Math.round((positions[q]-lo[0])*80)+nx*(Math.round((positions[q+1]-lo[1])*80)+ny*Math.round((positions[q+2]-lo[2])*80)),o=at.get(key);
      if (o===undefined) at.set(key,t);
      else {const a=find(t),b=find(o);if (a!==b) parent[a]=b;}
    }
  }
  const out=new Map();
  for (let t=0;t<n;t++) {const k=find(t);if (!out.has(k)) out.set(k,[]);out.get(k).push(t);}
  return [...out.values()];
}
