// Circle, sphere and segment queries against world colliders. Pure and allocation-free
// apart from the caller's result object.
//   prism {ring:[[x,z]...],y0,y1}   cylinder {x,z,r,y0,y1}

export function insideRing(ring,x,z) {
  let inside=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j];
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}

/** Cached axis-aligned box of a collider: [x0,z0,x1,z1]. */
const boxes=new WeakMap();
export function boxOf(c) {
  let box=boxes.get(c);
  if (box) return box;
  if (c.type==='cylinder') box=[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r];
  else {
    box=[Infinity,Infinity,-Infinity,-Infinity];
    for (const [x,z] of c.ring) {box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);}
  }
  boxes.set(c,box);
  return box;
}

/**
 * Overlap of a horizontal disc with a collider's footprint. Writes {depth,nx,nz,px,pz}
 * (normal pushes the disc out, p is the contact) and returns true when overlapping.
 */
export function discOverlap(c,x,z,r,out) {
  const box=boxOf(c);
  if (x+r<box[0] || z+r<box[1] || x-r>box[2] || z-r>box[3]) return false;
  if (c.type==='cylinder') {
    const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),reach=r+c.r;
    if (d>=reach) return false;
    if (d<1e-6) {out.nx=1;out.nz=0;} else {out.nx=dx/d;out.nz=dz/d;}
    out.depth=reach-d;out.px=c.x+out.nx*c.r;out.pz=c.z+out.nz*c.r;
    return true;
  }
  const ring=c.ring;
  let best=Infinity,bx=0,bz=0,ex=0,ez=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz;
    if (l<1e-10) continue;
    let t=((x-a[0])*ux+(z-a[1])*uz)/l;
    t=t<0?0:t>1?1:t;
    const qx=a[0]+ux*t,qz=a[1]+uz*t,d=(x-qx)*(x-qx)+(z-qz)*(z-qz);
    if (d<best) {best=d;bx=qx;bz=qz;ex=ux;ez=uz;}
  }
  const d=Math.sqrt(best),inside=insideRing(ring,x,z);
  if (!inside && d>=r) return false;
  if (d<1e-6) {const l=Math.hypot(ex,ez) || 1;out.nx=ez/l;out.nz=-ex/l;} else {
    const s=inside?-1:1;
    out.nx=(x-bx)/d*s;out.nz=(z-bz)/d*s;
  }
  out.depth=inside?r+d:r-d;out.px=bx;out.pz=bz;
  return true;
}

/** Nearest hit of a segment with a collider volume, as a fraction t in [0,limit], or -1. Fills out.n*. */
export function segmentHit(c,ax,ay,az,bx,by,bz,limit,out) {
  const box=boxOf(c),dx=bx-ax,dy=by-ay,dz=bz-az;
  if (Math.max(ax,bx)<box[0] || Math.min(ax,bx)>box[2] || Math.max(az,bz)<box[1] || Math.min(az,bz)>box[3]) return -1;
  if (Math.max(ay,by)<c.y0 || Math.min(ay,by)>c.y1) return -1;
  let best=limit,found=false;
  const take=(t,nx,ny,nz)=>{if (t>=0 && t<best) {best=t;found=true;out.nx=nx;out.ny=ny;out.nz=nz;}};
  const inFootprint=(x,z)=>c.type==='cylinder'?(x-c.x)**2+(z-c.z)**2<=c.r*c.r:insideRing(c.ring,x,z);
  if (inFootprint(ax,az) && ay>=c.y0 && ay<=c.y1) {out.nx=-dx;out.ny=-dy;out.nz=-dz;const l=Math.hypot(dx,dy,dz) || 1;out.nx/=l;out.ny/=l;out.nz/=l;return 0;}
  if (Math.abs(dy)>1e-9) {
    for (const [y,ny] of [[c.y1,1],[c.y0,-1]]) {
      const t=(y-ay)/dy;
      if (t>=0 && t<best && dy*ny<0 && inFootprint(ax+dx*t,az+dz*t)) take(t,0,ny,0);
    }
  }
  if (c.type==='cylinder') {
    const fx=ax-c.x,fz=az-c.z,A=dx*dx+dz*dz,B=2*(fx*dx+fz*dz),C=fx*fx+fz*fz-c.r*c.r,D=B*B-4*A*C;
    if (A>1e-12 && D>=0) {
      const t=(-B-Math.sqrt(D))/(2*A),y=ay+dy*t;
      if (y>=c.y0 && y<=c.y1) take(t,(fx+dx*t)/c.r,0,(fz+dz*t)/c.r);
    }
  } else {
    const ring=c.ring;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const p=ring[j],q=ring[i],ux=q[0]-p[0],uz=q[1]-p[1],den=dx*uz-dz*ux;
      if (Math.abs(den)<1e-12) continue;
      const wx=p[0]-ax,wz=p[1]-az,t=(wx*uz-wz*ux)/den,s=(wx*dz-wz*dx)/den;
      if (s<0 || s>1 || t<0 || t>=best) continue;
      const y=ay+dy*t;
      if (y<c.y0 || y>c.y1) continue;
      const l=Math.hypot(ux,uz),side=dx*uz-dz*ux>0?-1:1;
      take(t,uz/l*side,0,-ux/l*side);
    }
  }
  return found?best:-1;
}

/** First ground crossing of a segment: marches, then bisects. Returns t or -1. */
export function groundHit(groundAt,ax,ay,az,bx,by,bz,limit=1,step=1.5) {
  const length=Math.hypot(bx-ax,by-ay,bz-az)*limit,n=Math.max(1,Math.min(400,Math.ceil(length/step)));
  let previous=0;
  for (let i=1;i<=n;i++) {
    const t=i/n*limit,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t,g=groundAt(x,z,y+1);
    if (g && y<g.y) {
      let lo=previous,hi=t;
      for (let k=0;k<7;k++) {
        const m=(lo+hi)/2,h=groundAt(ax+(bx-ax)*m,az+(bz-az)*m,ay+(by-ay)*m+1);
        if (h && ay+(by-ay)*m<h.y) hi=m; else lo=m;
      }
      return hi;
    }
    previous=t;
  }
  return -1;
}
