// Plane geometry shared by the recreation and yard kits. x east, z south, metres.
import * as clip from '../ground/clip.js';

export const FEET=.3048;

export function ringArea(ring) {
  let sum=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) sum+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return sum/2;
}
export const areaOf=p=>Math.abs(ringArea(p.outer))-(p.holes ?? []).reduce((s,h)=>s+Math.abs(ringArea(h)),0);

export function centroid(ring) {
  let a=0,x=0,z=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const c=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
    a+=c;x+=(ring[j][0]+ring[i][0])*c;z+=(ring[j][1]+ring[i][1])*c;
  }
  return Math.abs(a)<1e-9?ring[0].slice():[x/(3*a),z/(3*a)];
}

export function insideRing(x,z,ring) {
  let result=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j],ax=a[0],az=a[1],bx=b[0],bz=b[1];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) result=!result;
  }
  return result;
}
export const insideShape=(x,z,p)=>{
  if (!insideRing(x,z,p.outer)) return false;
  const holes=p.holes;
  if (holes) for (let k=0;k<holes.length;k++) if (insideRing(x,z,holes[k])) return false;
  return true;
};

export function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function ringDistance(x,z,ring) {
  let best=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) best=Math.min(best,segmentDistance(x,z,ring[j],ring[i]));
  return best;
}
export function lineDistance(x,z,points) {
  let best=Infinity;
  for (let i=1;i<points.length;i++) best=Math.min(best,segmentDistance(x,z,points[i-1],points[i]));
  return best;
}
/** Positive inside. */
export const depthInside=(x,z,p)=>{
  let d=ringDistance(x,z,p.outer);
  for (const h of p.holes ?? []) d=Math.min(d,ringDistance(x,z,h));
  return insideShape(x,z,p)?d:-d;
};

export function convexHull(points) {
  const list=points.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]),half=seq=>{
    const out=[];
    for (const p of seq) {
      while (out.length>1 && (out.at(-1)[0]-out.at(-2)[0])*(p[1]-out.at(-2)[1])-(out.at(-1)[1]-out.at(-2)[1])*(p[0]-out.at(-2)[0])<=0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return list.length<3?list:[...half(list),...half(list.reverse())];
}

/** A local frame: u along (ux,uz), v to its right (-uz,ux). */
export function makeFrame(x,z,ux,uz,hu=0,hv=0) {
  return {x,z,ux,uz,hu,hv,
    at:(u,v)=>[x+ux*u-uz*v,z+uz*u+ux*v],
    local:(px,pz)=>[(px-x)*ux+(pz-z)*uz,(pz-z)*ux-(px-x)*uz],
    rect(u0,v0,u1,v1) {return [this.at(u0,v0),this.at(u1,v0),this.at(u1,v1),this.at(u0,v1)];},
    shift(u,v,hu2=hu,hv2=hv) {const p=this.at(u,v);return makeFrame(p[0],p[1],ux,uz,hu2,hv2);},
    turn(quarter) {
      const q=((quarter%4)+4)%4,[a,b]=[[ux,uz],[-uz,ux],[-ux,-uz],[uz,-ux]][q];
      return makeFrame(x,z,a,b,q%2?hv:hu,q%2?hu:hv);
    }};
}

/** Smallest enclosing rectangle; u is the long side. Direction is made canonical so it never depends on ring order. */
export function rectFrame(ring) {
  const hull=convexHull(ring);
  let best=null;
  for (let i=0;i<hull.length;i++) {
    const a=hull[i],b=hull[(i+1)%hull.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.2) continue;
    const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of hull) {
      const u=x*ux+z*uz,v=z*ux-x*uz;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    const area=(u1-u0)*(v1-v0);
    if (!best || area<best.area-1e-6) best={area,ux,uz,u0,u1,v0,v1};
  }
  if (!best) {const c=ring[0] ?? [0,0];return makeFrame(c[0],c[1],1,0,0,0);}
  let {ux,uz,u0,u1,v0,v1}=best;
  const cu=(u0+u1)/2,cv=(v0+v1)/2,x=ux*cu-uz*cv,z=uz*cu+ux*cv;
  let hu=(u1-u0)/2,hv=(v1-v0)/2;
  if (hv>hu) {[ux,uz]=[-uz,ux];[hu,hv]=[hv,hu];}
  if (ux<-1e-6 || Math.abs(ux)<1e-6 && uz<0) {ux=-ux;uz=-uz;}
  return makeFrame(x,z,ux,uz,hu,hv);
}

/** Yaw that turns a piece's +z toward (dx,dz). */
export const yawZ=(dx,dz)=>Math.atan2(dx,dz);
/** Yaw that turns a piece's +x toward (dx,dz). */
export const yawX=(dx,dz)=>Math.atan2(-dz,dx);

// --- Region helpers (metres in, metres out) --------------------------------
export const region=shape=>clip.polygonRegion(Array.isArray(shape)?shape:[shape]);
export const shapes=reg=>clip.toPolygons(reg).map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)}))
  .filter(p=>Math.abs(ringArea(p.outer))>.05);
export const grow=(shape,d,options)=>shapes(clip.offset(region(shape),d,options));
export const cut=(shape,...others)=>shapes(clip.subtract(region(shape),...others.filter(o=>o && (!Array.isArray(o) || o.length)).map(region)));
export const meet=(a,b)=>shapes(clip.intersect(region(a),region(b)));
export const join=list=>shapes(clip.union(...list.map(region)));
export const biggest=list=>list.reduce((best,p)=>!best || areaOf(p)>areaOf(best)?p:best,null);
export const circleRing=(x,z,r,n=28)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
export function smoothShape(shape,r) {return shapes(clip.offset(clip.offset(clip.offset(region(shape),r),-2*r),r));}

/** Arc points from angle a to b about (x,z). */
export function arc(x,z,r,a,b,step=.9) {
  const n=Math.max(2,Math.ceil(Math.abs(b-a)*r/step)),out=[];
  for (let i=0;i<=n;i++) {const t=a+(b-a)*i/n;out.push([x+Math.cos(t)*r,z+Math.sin(t)*r]);}
  return out;
}

/** Oriented boxes {x,z,ux,uz,hu,hv}: do they overlap (separating axes)? */
export function boxesOverlap(a,b,gap=0) {
  // The four separating axes share the same two absolute projections.
  const dx=b.x-a.x,dz=b.z-a.z,c=Math.abs(a.ux*b.ux+a.uz*b.uz),s=Math.abs(a.ux*b.uz-a.uz*b.ux);
  return Math.abs(dx*a.ux+dz*a.uz)<a.hu+(c*b.hu+s*b.hv)+gap &&
    Math.abs(dz*a.ux-dx*a.uz)<a.hv+(s*b.hu+c*b.hv)+gap &&
    Math.abs(dx*b.ux+dz*b.uz)<b.hu+(c*a.hu+s*a.hv)+gap &&
    Math.abs(dz*b.ux-dx*b.uz)<b.hv+(s*a.hu+c*a.hv)+gap;
}
export const boxCorners=(b,pad=0)=>makeFrame(b.x,b.z,b.ux,b.uz).rect(-b.hu-pad,-b.hv-pad,b.hu+pad,b.hv+pad);
function edgeNear(ring,x,z,margin) {
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i];
    if (Math.min(a[0],b[0])>x+margin || Math.max(a[0],b[0])<x-margin ||
        Math.min(a[1],b[1])>z+margin || Math.max(a[1],b[1])<z-margin) continue;
    if (segmentDistance(x,z,a,b)<margin) return true;
  }
  return false;
}
/** Corners and edge midpoints all at least `margin` inside the shape. */
export function boxInside(b,shape,margin=0) {
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
    const u=i*b.hu,v=j*b.hv,x=b.x+b.ux*u-b.uz*v,z=b.z+b.uz*u+b.ux*v;
    // Zero margin also allows points exactly on a boundary. For a positive gap
    // only nearby edges matter, and an outside point has already failed.
    if (margin<=0) {
      if (depthInside(x,z,shape)<margin) return false;
    } else {
      if (!insideShape(x,z,shape) || edgeNear(shape.outer,x,z,margin)) return false;
      if (shape.holes) for (const h of shape.holes) if (edgeNear(h,x,z,margin)) return false;
    }
  }
  return true;
}
/** Strict fit including tiny holes between the probes of boxInside.
 * The box centre is inside and no boundary segment touches the padded
 * rectangle. Work in the frame of the box without clipping any rings. */
export function wholeBoxInside(b,shape,margin=0) {
  if (!insideShape(b.x,b.z,shape)) return false;
  const w=b.hu+margin,h=b.hv+margin;
  const touches=ring=>{
    const a=ring[ring.length-1];
    if (!a) return false;
    let u=(a[0]-b.x)*b.ux+(a[1]-b.z)*b.uz,v=(a[1]-b.z)*b.ux-(a[0]-b.x)*b.uz;
    for (const p of ring) {
      const x=(p[0]-b.x)*b.ux+(p[1]-b.z)*b.uz,z=(p[1]-b.z)*b.ux-(p[0]-b.x)*b.uz;
      if (!(x<-w && u<-w || x>w && u>w || z<-h && v<-h || z>h && v>h) &&
          segmentMeetsBox(u,v,x-u,z-v,-w,-h,w,h)) return true;
      u=x;v=z;
    }
    return false;
  };
  return !touches(shape.outer) && !shape.holes?.some(touches);
}
export const boundsOf=ring=>{
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of ring) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}
  return b;
};

/**
 * Can any point of the closed box [w,n,e,s] lie inside the ring? False only when it surely cannot: no edge comes within half a
 * metre of the box and the box's middle is outside. Then every point of the box is that far from every edge, where insideRing
 * gives the true answer, and the true answer is the same all over the box. A cheap no before a search whose every find must
 * have its middle inside the ring.
 */
export function ringMayTouchBox(ring,box) {
  const w=box[0]-.5,n=box[1]-.5,e=box[2]+.5,s=box[3]+.5;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const ax=ring[j][0],az=ring[j][1],bx=ring[i][0],bz=ring[i][1];
    if (ax<w && bx<w || ax>e && bx>e || az<n && bz<n || az>s && bz>s) continue;
    if (segmentMeetsBox(ax,az,bx-ax,bz-az,w,n,e,s)) return true;
  }
  return insideRing((w+e)/2,(n+s)/2,ring);
}
/** Liang-Barsky: does the segment a + t d, t in [0,1], meet the box. */
export function segmentMeetsBox(ax,az,dx,dz,w,n,e,s) {
  let t0=0,t1=1;
  const p=[-dx,dx,-dz,dz],q=[ax-w,e-ax,az-n,s-az];
  for (let k=0;k<4;k++) {
    if (p[k]===0) {if (q[k]<0) return false;continue;}
    const r=q[k]/p[k];
    if (p[k]<0) {if (r>t1) return false;if (r>t0) t0=r;}
    else {if (r<t0) return false;if (r<t1) t1=r;}
  }
  return true;
}

/**
 * Shapes by the cells their boxes cover: near(x,z) -> the shapes whose box could hold the point, in list order, or an empty list.
 * A test of every shape's box that stops at the first hit gives the same yes or no from these alone.
 */
export function boxIndex(list,size=32) {
  const cells=new Map(),none=[];
  for (const p of list) {
    const b=p.box;
    if (!(b[0]<=b[2] && b[1]<=b[3])) continue;
    const i0=Math.floor(b[0]/size),i1=Math.floor(b[2]/size),j0=Math.floor(b[1]/size),j1=Math.floor(b[3]/size);
    if ((i1-i0+1)*(j1-j0+1)>4096) return ()=>list;
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const k=i*131072+j;
      let at=cells.get(k);
      if (!at) cells.set(k,at=[]);
      at.push(p);
    }
  }
  return (x,z)=>cells.get(Math.floor(x/size)*131072+Math.floor(z/size)) ?? none;
}
