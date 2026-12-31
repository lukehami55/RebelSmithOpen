// Roof as the upper envelope of simple solids. Each solid is a rectangle in the
// building frame with a concave roof (minimum of a few planes). Valleys, ridges
// and dying gables come out of exact polygon clipping.
import {area,clip,inside,rectPlanes,rectPoly,segmentDistance,subtract} from './poly.js';

// Sides everywhere: 0 +u, 1 +v, 2 -u, 3 -v.
export const SIDE=[[1,0],[0,1],[-1,0],[0,-1]];

// Building-level tags are separate from the records for mapped parts.
// Match only forms the solid can actually represent.
export function mappedForm(b) {
  const shape=b?.roofShape;
  if (!shape) return null;
  if (shape==='flat') return 'flat';
  if (/^(gable|gabled)$/.test(shape)) return 'gable';
  if (/^(hip|hipped|side_hipped)$/.test(shape)) return 'hip';
  if (/^(skillion|lean_to|shed)$/.test(shape)) return 'shed';
  return null;
}

// Compass direction is the downhill bearing. Convert it into the
// wing's frame before deciding which side rises and which edges rake.
export function mappedProfile(b,form,frame,wing,slope,maxRise) {
  const [u0,v0,u1,v1]=wing.rect,w=u1-u0,d=v1-v0;
  const long=w>=d?'u':'v',cross=w>=d?'v':'u';
  let axis=b.roofOrientation==='across'?cross:long;
  let rise=axis==='u'?3:2;
  if (Number.isFinite(b.roofDirection) && b.roofDirection>=0 && b.roofDirection<=360) {
    const angle=b.roofDirection*Math.PI/180-frame.angle-(wing.rot ?? 0);
    const du=Math.sin(angle),dv=-Math.cos(angle);
    axis=Math.abs(du)>Math.abs(dv)?'v':'u';
    rise=axis==='v'?(du>0?2:0):(dv>0?3:1);
  }
  const span=axis==='u'?d:w,hipped=form==='hip';
  const run=form==='shed'?span:hipped?Math.min(w,d)/2:span/2;
  const rh=b.roofHeight;
  const stated=Number.isFinite(rh) && rh>=.3 && rh<=Math.min(12,run*1.6);
  const grade=form==='flat'?0:stated?rh/run:Math.min(slope,maxRise/run);
  return {axis,slope:grade,type:hipped?'gable':form,hipped,hip:[hipped,hipped],
    rise:form==='shed'?rise:null};
}

const turnPlane=([a,b,k],c,n)=>[a*c-b*n,a*n+b*c,k];

// Survey fitting tests many inclinations of the same footprint. It needs only
// the roof planes, in the identical order and frame used by the final solid.
export function roofPlanes(rect,e,o,rot=0,c=Math.cos(rot),n=Math.sin(rot)) {
  const [u0,v0,u1,v1]=rect,s=o.slope ?? 0;
  const U0=[s,0,e-s*u0],U1=[-s,0,e+s*u1],V0=[0,s,e-s*v0],V1=[0,-s,e+s*v1];
  let planes;
  if (o.type==='flat') planes=[[0,0,e]];
  else if (o.type==='shed') {
    // Rises towards side `rise`.
    planes=[[U0,V0,U1,V1][o.rise===0?0:o.rise===1?1:o.rise===2?2:3]];
  } else {
    const along=o.axis==='u',hip=o.type==='hip'?[true,true]:o.hip ?? [false,false];
    planes=along?[V0,V1]:[U0,U1];
    // Two slopes of one pitch with their eaves at two heights: the ridge lies nearer the higher one.
    if (o.lift) planes=planes.map((p,k)=>[p[0],p[1],p[2]+o.lift[k]]);
    if (hip[0]) planes.push(along?U0:V0);
    if (hip[1]) planes.push(along?U1:V1);
  }
  return rot?planes.map(p=>turnPlane(p,c,n)):planes;
}

/**
 * solid({rect, rot (rectangle turned about the frame origin), eave, slope, axis:'u'|'v', type:'gable'|'hip'|'shed'|'flat', hip:[loEnd,hiEnd], rise:side,
 *        lift:[lo,hi] (a gable's eaves over `eave`, as a saltbox has them),
 *        over:[4 overhangs by side], inset:[4: how far the wall stands back under the roof, by side], walls:boolean, ...})
 * With an inset the roof is that of the larger rectangle, `span`: a porch under the main roof leaves the roof as it was measured.
 */
export function solid(o) {
  const back=o.inset,span=back?[o.rect[0]-back[2],o.rect[1]-back[3],o.rect[2]+back[0],o.rect[3]+back[1]]:o.rect,[u0,v0,u1,v1]=span;
  const over=o.over ?? [0,0,0,0];
  const domain=[u0-over[2],v0-over[3],u1+over[0],v1+over[1]],rot=o.rot ?? 0,c=Math.cos(rot),n=Math.sin(rot);
  const turn=p=>turnPlane(p,c,n),turnPoint=([p,q])=>rot?[p*c-q*n,p*n+q*c]:[p,q];
  const poly=rectPoly(o.rect).map(turnPoint),grown=rectPoly(domain).map(turnPoint);
  const planes=roofPlanes(span,o.eave,o,rot,c,n),wall=rectPlanes(o.rect),edge=rectPlanes(domain),hold=back?rectPlanes(span):wall;
  // Half planes in the order of rectPlanes: sides 2, 0, 3, 1.
  return {walls:true,...o,rot,cos:c,sin:n,planes,over,span,domain,poly,grown,
    wall:rot?wall.map(turn):wall,hold:rot?hold.map(turn):hold,edge:rot?edge.map(turn):edge,
    box:[Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))]};
}
export const HALF_SIDE=[2,0,3,1];
export function within(s,u,v,e=0) {
  for (const p of s.wall) if (p[0]*u+p[1]*v+p[2]<-e) return false;
  return true;
}
/** Outward normal of a side in the building frame. */
export const sideNormal=(s,side)=>{const [a,b]=SIDE[side];return [a*s.cos-b*s.sin,a*s.sin+b*s.cos];};
export const planeAt=(p,u,v)=>p[0]*u+p[1]*v+p[2];
export function heightAt(s,u,v) {
  let h=Infinity;
  for (const p of s.planes) h=Math.min(h,planeAt(p,u,v));
  return h;
}
/** Where the ridge of a gable runs, across its axis: in the middle but for a saltbox. */
export function ridgeLine(s) {
  const k=s.axis==='u'?1:0;
  return (s.span[k]+s.span[k+2]+(s.lift?(s.lift[1]-s.lift[0])/s.slope:0))/2;
}
/** The slope of a gable over one of its long sides: its eave there and how far in the ridge is. */
export const slopeOver=(s,side)=>({eave:s.eave+(s.lift?.[side<2?1:0] ?? 0),deep:s.lift?Math.abs([s.span[2],s.span[3],s.span[0],s.span[1]][side]-ridgeLine(s)):(s.axis==='u'?s.span[3]-s.span[1]:s.span[2]-s.span[0])/2});
export function ridgeOf(s) {
  if (s.lift) {const [u0,v0,u1,v1]=s.span;return s.eave+(s.slope*(s.axis==='u'?v1-v0:u1-u0)+s.lift[0]+s.lift[1])/2;}
  let top=-Infinity;
  const [a,b,c,d]=s.inset?rectPoly(s.span).map(([p,q])=>[p*s.cos-q*s.sin,p*s.sin+q*s.cos]):s.poly,mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  for (const p of [a,c,mid(a,c),mid(a,b),mid(b,c),mid(c,d),mid(d,a)]) top=Math.max(top,heightAt(s,p[0],p[1]));
  return top;
}

const coplanar=(p,q)=>Math.abs(p[0]-q[0])<1e-4 && Math.abs(p[1]-q[1])<1e-4 && Math.abs(p[2]-q[2])<.008;

/** -> pieces [{solid, plane, poly:[[u,v]...]}], convex, non-overlapping where visible. */
export function envelope(solids) {
  const out=[];
  solids.forEach((s,i)=>{
    s.planes.forEach((p,k)=>{
      let poly=s.grown;
      s.planes.forEach((q,m)=>{
        if (m===k || poly.length<3) return;
        const e=m<k?-1e-6:0;
        poly=clip(poly,q[0]-p[0],q[1]-p[1],q[2]-p[2]+e);
      });
      let parts=poly.length>2 && Math.abs(area(poly))>1e-3?[poly]:[];
      solids.forEach((t,j)=>{
        if (j===i || !parts.length) return;
        const same=j<i && t.planes.some(q=>coplanar(p,q)) || Math.abs(s.eave-t.eave)<.4 && s.walls && t.walls && i!==j;
        const e=j<i?1e-4:-1e-4;
        const cut=[...(same?t.edge:t.hold),...t.planes.map(q=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]+e])];
        parts=parts.flatMap(part=>subtract(part,cut));
      });
      for (const part of parts) if (Math.abs(area(part))>.002) out.push({solid:i,plane:p,poly:area(part)<0?part.slice().reverse():part});
    });
  });
  return out;
}

/** Pieces of one slope that share an edge, joined wherever what comes of it is convex: the same roof in fewer triangles. */
export function joined(pieces) {
  const out=[],near=(a,b)=>Math.abs(a[0]-b[0])<.004 && Math.abs(a[1]-b[1])<.004;
  const bend=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  // One corner at a time: of two a hair apart only one is spare.
  const round=poly=>{
    const on=poly.slice();
    for (let i=0;i<on.length && on.length>3;i++) {const n=on.length,a=on[(i+n-1)%n],c=on[(i+1)%n];if (Math.abs(bend(a,on[i],c))<=1e-3*Math.hypot(c[0]-a[0],c[1]-a[1])) {on.splice(i,1);i=-1;}}
    return on.every((q,i)=>bend(on[(i+on.length-1)%on.length],q,on[(i+1)%on.length])>0) && Math.abs(area(on)-area(poly))<.01?on:null;
  };
  const pair=(p,q)=>{
    for (let i=0;i<p.length;i++) for (let j=0;j<q.length;j++) if (near(p[i],q[(j+1)%q.length]) && near(p[(i+1)%p.length],q[j]))
      return round([...rotate(p,i+1),...rotate(q,j+1).slice(1,-1)]);
    return null;
  };
  for (let one of pieces) {
    for (let k=0;k<out.length;k++) {
      const t=out[k];
      if (t.solid!==one.solid || !coplanar(t.plane,one.plane)) continue;
      const poly=pair(t.poly,one.poly);
      if (poly) {one={...t,poly};out.splice(k,1);k=-1;}
    }
    out.push(one);
  }
  return out;
}
const rotate=(l,k)=>[...l.slice(k%l.length),...l.slice(0,k%l.length)];

const Q=400;
const key=(u,y,v)=>Math.round(u*Q)+','+Math.round(y*Q)+','+Math.round(v*Q);

/**
 * Welds pieces into facets that share every vertex along common edges.
 * -> {facets:[{solid,plane,points:[[u,y,v]...],extra:boolean}], edges:[{a,b,solid,side|-1}] (boundary)}
 */
export function weld(pieces,solids,free=false) {
  const verts=new Map();
  const facets=pieces.map(p=>{
    const pts=[];
    for (const [u,v] of p.poly) {
      const y=planeAt(p.plane,u,v),k=key(u,y,v);
      if (!verts.has(k)) verts.set(k,[u,y,v]);
      const w=verts.get(k);
      if (pts.at(-1)!==w && pts[0]!==w) pts.push(w);
    }
    return {solid:p.solid,plane:p.plane,points:pts,extra:false};
  }).filter(f=>f.points.length>2);
  const all=[...verts.values()];
  for (const f of facets) {
    const out=[];
    for (let i=0;i<f.points.length;i++) {
      const a=f.points[i],b=f.points[(i+1)%f.points.length];
      out.push(a);
      const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2];
      const on=[];
      for (const w of all) {
        if (w===a || w===b) continue;
        const e=[w[0]-a[0],w[1]-a[1],w[2]-a[2]],t=(e[0]*d[0]+e[1]*d[1]+e[2]*d[2])/l2;
        if (t<=1e-4 || t>=1-1e-4) continue;
        if (Math.hypot(e[0]-d[0]*t,e[1]-d[1]*t,e[2]-d[2]*t)<.005) on.push([t,w]);
      }
      if (on.length) {
        on.sort((p,q)=>p[0]-q[0]);
        for (const [,w] of on) out.push(w);
        f.extra=true;
      }
    }
    f.points=out;
  }
  const seen=new Map();
  for (const f of facets) f.points.forEach((a,i)=>{
    const b=f.points[(i+1)%f.points.length],ka=key(...a),kb=key(...b);
    if (ka===kb) return;
    const k=ka<kb?ka+'|'+kb:kb+'|'+ka;
    const e=seen.get(k);
    if (e) {e.count++;e.plane2=f.plane;}
    else seen.set(k,{count:1,a,b,solid:f.solid,plane:f.plane});
  });
  const edges=[],ridges=[];
  for (const e of seen.values()) {
    if (e.count===2 && e.plane2 && !coplanar(e.plane,e.plane2)) {
      // Convex where each plane is the lower one on its own side.
      const mx=(e.a[0]+e.b[0])/2,mz=(e.a[2]+e.b[2])/2,du=e.b[0]-e.a[0],dv=e.b[2]-e.a[2],l=Math.hypot(du,dv) || 1;
      const iu=mx-dv/l*.2,iv=mz+du/l*.2;
      if (l>.25 && planeAt(e.plane,iu,iv)<planeAt(e.plane2,iu,iv)-.01) ridges.push({a:e.a,b:e.b,planes:[e.plane,e.plane2],inward:[-dv/l,du/l]});
    }
    if (e.count!==1) continue;
    let side=free?4:-1;
    if (!free) solids[e.solid].edge.forEach((p,k)=>{
      if (Math.abs(p[0]*e.a[0]+p[1]*e.a[2]+p[2])<.01 && Math.abs(p[0]*e.b[0]+p[1]*e.b[2]+p[2])<.01) side=HALF_SIDE[k];
    });
    // An edge with another walled roof just beyond it at its own height or above is inside the roof: no eave, fascia or gutter.
    if (side>=0 && !free) {
      const l=Math.hypot(e.b[0]-e.a[0],e.b[2]-e.a[2]) || 1,ou=(e.b[2]-e.a[2])/l*.25,ov=-(e.b[0]-e.a[0])/l*.25;
      const inner=[.25,.5,.75].every(f=>{
        const u=e.a[0]+(e.b[0]-e.a[0])*f+ou,v=e.a[2]+(e.b[2]-e.a[2])*f+ov,y=e.a[1]+(e.b[1]-e.a[1])*f;
        return solids.some((t,j)=>j!==e.solid && t.walls && within(t,u,v,-.02) && heightAt(t,u,v)>y-.05);
      });
      if (inner) side=-1;
    }
    edges.push({a:e.a,b:e.b,solid:e.solid,plane:e.plane,side});
  }
  return {facets,edges,ridges};
}

/** Triangles of a facet (index triples into points; a centre is appended when needed). */
export function facetTriangles(f) {
  const n=f.points.length,tris=[],points=f.points.slice();
  if (!f.extra) {
    for (let i=1;i<n-1;i++) tris.push([0,i,i+1]);
  } else {
    const c=[0,0,0];
    for (const p of f.points) for (let k=0;k<3;k++) c[k]+=p[k]/n;
    points.push(c);
    for (let i=0;i<n;i++) tris.push([n,i,(i+1)%n]);
  }
  return {points,tris};
}

/** Highest roof over a point, optionally ignoring one solid. -Infinity when none. */
export function topAt(solids,u,v,skip=-1,walledOnly=true) {
  let h=-Infinity;
  solids.forEach((s,i)=>{
    if (i===skip || walledOnly && !s.walls || !within(s,u,v,1e-3)) return;
    h=Math.max(h,heightAt(s,u,v));
  });
  return h;
}

/** The corners that make an outline: those that move it by less than `eps` go. */
function plain(ring,eps) {
  const out=ring.slice();
  for (;;) {
    let k=-1,least=eps;
    if (out.length>4) out.forEach((q,i)=>{const d=segmentDistance(q[0],q[1],out[(i+out.length-1)%out.length],out[(i+1)%out.length]);if (d<least) {least=d;k=i;}});
    if (k<0) return out;
    out.splice(k,1);
  }
}
/**
 * The convex rooms an outline is made of, as large as they get, each bounded by lines of its walls only: an L is two rectangles that share
 * its corner. Together they cover it. -> [[inward half plane ...]...]
 */
function bodies(ring) {
  const lines=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,p=-(b[1]-a[1])/l,q=(b[0]-a[0])/l;return [p,q,-p*a[0]-q*a[1]];});
  const xs=ring.map(q=>q[0]),ys=ring.map(q=>q[1]),box=rectPoly([Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+1,Math.max(...ys)+1]);
  const cut=(half,poly)=>{for (const h of half) {if (poly.length<3) break;poly=clip(poly,...h);}return poly;};
  // Inside the outline where no wall runs through the middle of it.
  const fits=half=>ring.every((a,i)=>{
    let t0=0,t1=1;const b=ring[(i+1)%ring.length];
    for (const [p,q,k] of half) {const x=p*a[0]+q*a[1]+k-.02,y=p*b[0]+q*b[1]+k-.02;if (x<=0 && y<=0) return true;if (x<0) t0=Math.max(t0,x/(x-y));else if (y<0) t1=Math.min(t1,x/(x-y));}
    return t1-t0<1e-6;
  }) && cut(half,box).every(([u,v])=>u>box[0][0]+.5 && u<box[2][0]-.5 && v>box[0][1]+.5 && v<box[2][1]-.5);
  const out=[],on=(h,u,v)=>h[0]*u+h[1]*v+h[2]>0;
  // The body round a point (that stands on the wall `foot`): lines are let go one by one, the one that gives most room first.
  const grow=(u,v,foot)=>{
    let half=lines.filter(h=>on(h,u,v));
    if (!fits(half)) return;
    for (;;) {
      let best=null,most=0;
      for (const h of half) if (h!==foot) {const next=half.filter(x=>x!==h);if (fits(next)) {const A=Math.abs(area(cut(next,box)));if (A>most) {most=A;best=next;}}}
      if (!best) break;
      half=best;
    }
    out.push(half);
  };
  const held=(u,v)=>out.some(H=>H.every(h=>on(h,u,v)));
  ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],l=lines[i],u=(a[0]+b[0])/2+l[0]*.06,v=(a[1]+b[1])/2+l[1]*.06;if (!out.some(H=>H.includes(l) && H.every(h=>on(h,u,v)))) grow(u,v,l);});
  for (let u=box[0][0]+1.3;u<box[2][0];u+=.7) for (let v=box[0][1]+1.3;v<box[2][1];v+=.7) if (inside(u,v,ring) && !held(u,v)) grow(u,v);
  return out;
}
/**
 * Hip roof over any outline (u,v): a slope rises from every wall, valleys stand over the inner corners, and all eaves are level. Clipped to
 * the ring grown by `over`.
 */
export function polygonRoof(ring,eave,slope,over,triangulate,grow) {
  const base=plain(area(ring)<0?ring.slice().reverse():ring,.15),rooms=bodies(base),planes=(rooms.length?rooms:bodies(convexHull(base))).map(half=>half.map(([p,q,k])=>[p*slope,q*slope,k*slope+eave])),pieces=[];
  const reach=(over+.3)*slope;
  for (const t of triangulate(grow(ring,over))) planes.forEach((P,i)=>P.forEach((p,k)=>{
    let poly=area(t)<0?t.slice().reverse():t;
    P.forEach((q,m)=>{if (m!==k && poly.length>2) poly=clip(poly,q[0]-p[0],q[1]-p[1],q[2]-p[2]+(m<k?-1e-6:0));});
    poly=poly.length>2?clip(poly,p[0],p[1],p[2]-eave+reach):poly;
    let parts=poly.length>2?[poly]:[];
    planes.forEach((Q,j)=>{if (j!==i && parts.length) {const e=j<i?1e-5:-1e-5,higher=Q.map(q=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]+e]);parts=parts.flatMap(part=>subtract(part,higher));}});
    for (const part of parts) if (Math.abs(area(part))>.002) pieces.push({solid:0,plane:p,poly:part});
  }));
  return {planes:[[0,0,eave]],pieces,over:[over,over,over,over],domain:[0,0,0,0],rect:[0,0,0,0]};
}
export function convexHull(ring) {
  const pts=ring.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=list=>{
    const out=[];
    for (const p of list) {
      while (out.length>1 && cross(out.at(-2),out.at(-1),p)<=1e-9) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(pts),...half(pts.slice().reverse())];
}
