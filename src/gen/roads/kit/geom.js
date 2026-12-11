// Road kit: small 2-D geometry helpers (window or world metres, x east, z south).
// Polygons are arrays of rings [[x,z],...]; a "shape" is a list of polygons. Union and triangulation use clipper-lib
// and earcut, both already dependencies of the game, so the kit runs unchanged in the browser.
import ClipperLib from 'clipper-lib';
import earcut from 'earcut';

export const hyp=(x,z)=>Math.sqrt(x*x+z*z);   // (Math.hypot is several times slower)
export const lerp=(a,b,t)=>a+(b-a)*t;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/** C2 "smootherstep": 0..1 with zero slope and curvature at both ends, so an offset that follows it keeps G2 edges. */
export const smoother=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
export const wrapPi=a=>{while (a>Math.PI) a-=2*Math.PI;while (a<-Math.PI) a+=2*Math.PI;return a;};

export function polyLength(p) {let L=0;for (let i=1;i<p.length;i++) L+=hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L;}

/** Cumulative arc lengths of a polyline. */
export function cumlen(p) {const s=[0];for (let i=1;i<p.length;i++) s.push(s[i-1]+hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return s;}

/** Point and unit tangent at arc length t along a polyline (clamped, linear extrapolation beyond the ends). */
export function along(p,cum,t) {
  const n=p.length;let i=1;
  if (t<=0) i=1;else if (t>=cum[n-1]) i=n-1;else {let lo=1,hi=n-1;while (lo<hi) {const m=(lo+hi)>>1;if (cum[m]<t) lo=m+1;else hi=m;}i=lo;}
  const a=p[i-1],b=p[i],L=cum[i]-cum[i-1]||1e-9,f=(t-cum[i-1])/L;
  const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,tx,tz];
}

/** Closest arc length of point q on polyline p (global search). Returns [s, signed lateral offset (+ right of travel)]. */
export function project(p,cum,q) {
  let best=Infinity,bs=0,bu=0;
  for (let i=1;i<p.length;i++) {
    const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-12;
    let f=((q[0]-a[0])*dx+(q[1]-a[1])*dz)/L2;f=clamp(f,0,1);
    const x=a[0]+dx*f,z=a[1]+dz*f,d=hyp(q[0]-x,q[1]-z);
    if (d<best) {best=d;const L=Math.sqrt(L2);bs=cum[i-1]+f*L;bu=((q[0]-a[0])*(-dz)+(q[1]-a[1])*dx)/L;}
  }
  return [bs,bu,best];
}

// right-hand normal of a tangent (x east, z south): heading north (0,-1) -> right is east (1,0)
export const rightOf=(tx,tz)=>[-tz,tx];

// ---- polygon algebra (clipper, integer millimetres) ------------------------------------------------------------
const SC=1000;
const toPath=r=>r.map(([x,z])=>({X:Math.round(x*SC),Y:Math.round(z*SC)}));
const fromPath=p=>p.map(q=>[q.X/SC,q.Y/SC]);

function run(type,subj,clip,fill=ClipperLib.PolyFillType.pftNonZero) {
  const c=new ClipperLib.Clipper();
  for (const poly of subj) for (const r of poly) if (r.length>=3) c.AddPath(toPath(r),ClipperLib.PolyType.ptSubject,true);
  for (const poly of clip||[]) for (const r of poly) if (r.length>=3) c.AddPath(toPath(r),ClipperLib.PolyType.ptClip,true);
  const paths=new ClipperLib.Paths();
  c.Execute(type,paths,fill,fill);
  return pathsToPolys(paths);
}
/** Flat clipper output -> [outer, ...holes] polygons: each hole goes to the smallest outer that holds it (a PolyTree
 *  does the same, but re-parents on every join: quadratic in the outputs, ~1 s for a city block's streets). */
function pathsToPolys(paths) {
  const O=[],H=[];
  for (const p of paths) {
    if (p.length<3) continue;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for (const q of p) {if (q.X<x0) x0=q.X;if (q.X>x1) x1=q.X;if (q.Y<y0) y0=q.Y;if (q.Y>y1) y1=q.Y;}
    const a=ClipperLib.Clipper.Area(p),r={p,a:Math.abs(a),box:[x0,y0,x1,y1],holes:[]};
    (a>0?O:H).push(r);
  }
  O.sort((u,v)=>u.a-v.a);
  for (const h of H) {
    for (const o of O) {
      if (o.a<h.a || h.box[0]<o.box[0] || h.box[2]>o.box[2] || h.box[1]<o.box[1] || h.box[3]>o.box[3]) continue;
      let inside=0;for (const q of h.p) {const k=ClipperLib.Clipper.PointInPolygon(q,o.p);if (k!==-1) {inside=k;break;}}
      if (inside) {o.holes.push(h.p);break;}
    }
  }
  return O.map(o=>[fromPath(o.p),...o.holes.map(fromPath)]);
}
function treeToPolys(tree) {
  const out=[];
  const walk=node=>{
    for (const ch of node.Childs()) {
      if (!ch.IsHole()) {
        const poly=[fromPath(ch.Contour())];
        for (const h of ch.Childs()) {poly.push(fromPath(h.Contour()));walk(h);}
        out.push(poly);
      }
    }
  };
  walk(tree);
  return out;
}
/** Union of a list of polygons (each [outer, ...holes]); outers are made CCW and holes CW, non-zero fill. */
export const union=polys=>run(ClipperLib.ClipType.ctUnion,polys.map(p=>p.map((r,k)=>orient(r,k===0))),null);
export const difference=(a,b)=>run(ClipperLib.ClipType.ctDifference,a,b);
export const intersection=(a,b)=>run(ClipperLib.ClipType.ctIntersection,a,b);
/** Grow (d>0) or shrink a shape by d metres with round joins. */
export function offsetShape(polys,d,arc=0.02) {
  const co=new ClipperLib.ClipperOffset(2,arc*SC);
  for (const poly of polys) for (const r of poly) co.AddPath(toPath(r),ClipperLib.JoinType.jtRound,ClipperLib.EndType.etClosedPolygon);
  const tree=new ClipperLib.PolyTree();co.Execute(tree,d*SC);
  return treeToPolys(tree);
}
export function ringArea(r) {let a=0;for (let i=0,j=r.length-1;i<r.length;j=i++) a+=(r[j][0]+r[i][0])*(r[j][1]-r[i][1]);return a/2;}
export function orient(r,ccw) {const a=ringArea(r);return (a>0)===ccw?r:r.slice().reverse();}
export const shapeArea=polys=>polys.reduce((s,p)=>s+Math.abs(ringArea(p[0]))-p.slice(1).reduce((t,h)=>t+Math.abs(ringArea(h)),0),0);

/** Triangles [x0,z0,x1,z1,x2,z2] of a shape (earcut on each polygon with holes). */
export function triangulate(polys) {
  const out=[];
  for (const poly of polys) {
    const flat=[],holes=[];
    for (let k=0;k<poly.length;k++) {if (k) holes.push(flat.length/2);for (const [x,z] of poly[k]) flat.push(x,z);}
    const idx=earcut(flat,holes,2);
    for (let i=0;i<idx.length;i+=3) {
      const a=idx[i]*2,b=idx[i+1]*2,c=idx[i+2]*2;
      out.push([flat[a],flat[a+1],flat[b],flat[b+1],flat[c],flat[c+1]]);
    }
  }
  return out;
}

/** Closed ring from a left edge and a right edge sampled at the same stations (both ordered by station). */
export const ribbonRing=(left,right)=>left.concat(right.slice().reverse());

/** Rectangle ring from a centre, unit axis (ax,az), half length hl along the axis and half width hw across. */
export function rectRing(cx,cz,ax,az,hl,hw) {
  const nx=-az,nz=ax;
  return [[cx-ax*hl-nx*hw,cz-az*hl-nz*hw],[cx+ax*hl-nx*hw,cz+az*hl-nz*hw],[cx+ax*hl+nx*hw,cz+az*hl+nz*hw],[cx-ax*hl+nx*hw,cz-az*hl+nz*hw]];
}

/** Segment intersection of p+t*r and q+u*s; returns [t,u] or null. */
export function segX(p,r,q,s) {
  const d=r[0]*s[1]-r[1]*s[0];if (Math.abs(d)<1e-12) return null;
  const qp=[q[0]-p[0],q[1]-p[1]];
  return [(qp[0]*s[1]-qp[1]*s[0])/d,(qp[0]*r[1]-qp[1]*r[0])/d];
}
/** First intersection of two polylines: [i, t along a (arc), j, u along b (arc), x, z] or null. */
export function polyX(a,b) {
  // same arithmetic and order as the plain double loop; b's segments are pruned 16 at a time by bounding box
  const ca=cumlen(a),cb=cumlen(b),C=16,nb=b.length-1,boxes=[];let best=null;
  for (let j0=1;j0<=nb;j0+=C) {
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (let j=j0-1;j<=Math.min(nb,j0+C-1);j++) {const q=b[j];if (q[0]<x0) x0=q[0];if (q[0]>x1) x1=q[0];if (q[1]<z0) z0=q[1];if (q[1]>z1) z1=q[1];}
    boxes.push(x0-1e-6,z0-1e-6,x1+1e-6,z1+1e-6);
  }
  for (let i=1;i<a.length;i++) {
    const p=a[i-1],r0=a[i][0]-p[0],r1=a[i][1]-p[1];
    const ax0=Math.min(p[0],a[i][0]),ax1=Math.max(p[0],a[i][0]),az0=Math.min(p[1],a[i][1]),az1=Math.max(p[1],a[i][1]);
    for (let c=0,j0=1;j0<=nb;c+=4,j0+=C) {
      if (ax1<boxes[c] || ax0>boxes[c+2] || az1<boxes[c+1] || az0>boxes[c+3]) continue;
      for (let j=j0;j<=Math.min(nb,j0+C-1);j++) {
        const q=b[j-1],s0=b[j][0]-q[0],s1=b[j][1]-q[1];
        const d=r0*s1-r1*s0;if (Math.abs(d)<1e-12) continue;
        const qp0=q[0]-p[0],qp1=q[1]-p[1],x0=(qp0*s1-qp1*s0)/d,x1=(qp0*r1-qp1*r0)/d;
        if (x0>=-1e-9 && x0<=1+1e-9 && x1>=-1e-9 && x1<=1+1e-9) {
          const ta=ca[i-1]+x0*hyp(r0,r1);
          if (!best || ta<best[1]) best=[i,ta,j,cb[j-1]+x1*hyp(s0,s1),p[0]+r0*x0,p[1]+r1*x0];
        }
      }
    }
  }
  return best;
}
