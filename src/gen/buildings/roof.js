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

/**
 * Where a roof of the same height ends against t: at the drip of its eaves, but at the wall of its gables. Nothing comes down there to meet it,
 * and a roof that stopped under the rake left a slit along the wall, through which one saw the lawn.
 */
function eaveSides(t) {
  return t.edge.map((e,k)=>{
    const side=HALF_SIDE[k],[a,b]=[t.poly[[1,2,3,0][side]],t.poly[[2,3,0,1][side]]];
    return heightAt(t,(a[0]+b[0])/2,(a[1]+b[1])/2)>t.eave+.3?t.hold[k]:e;
  });
}
const inLine=(w,t)=>t.wall.some(q=>Math.abs(q[0]-w[0])+Math.abs(q[1]-w[1])<1e-3 && Math.abs(q[2]-w[2])<.35);
/** Whether t lies close under the edge of s over one of its walls, along half or more of the stretch they share. */
function meets(s,w,t) {
  const ends=s.poly.filter(([u,v])=>Math.abs(planeAt(w,u,v))<1e-6);
  let all=0,near=0;
  if (ends.length===2) for (let i=1;i<12;i++) {
    const [u,v]=[0,1].map(k=>ends[0][k]+(ends[1][k]-ends[0][k])*i/12),out=[u-w[0]*.1,v-w[1]*.1];
    if (within(t,...out)) {all++;near+=Number(Math.abs(heightAt(s,u,v)-heightAt(t,...out))<.9);}
  }
  return near>0 && near*2>=all;
}
/** -> pieces [{solid, plane, poly:[[u,v]...]}], convex, non-overlapping where visible. flush: no eave runs on across the gable of another roof over the same wall, nor stands as a loose board over a roof it meets. */
export function envelope(solids,flush=false) {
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
        const same=j<i && t.planes.some(q=>coplanar(p,q)),level=!same && Math.abs(s.eave-t.eave)<.4 && s.walls && t.walls;
        const e=j<i?1e-4:-1e-4;
        const over=d=>t.planes.map(q=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]+d]),less=cut=>{parts=parts.flatMap(part=>subtract(part,cut));};
        if (!flush || !s.walls || !t.walls) return less([...(same?t.edge:level?eaveSides(t):t.hold),...over(e)]);
        less([...t.hold,...over(e)]);
        // What hangs over its own wall gives way to a roof close under it, to the gable of another over the same wall, and to one in the same plane.
        for (const w of s.wall) {const out=w.map(x=>-x);if (meets(s,w,t)) less([out,...t.hold]);if (same || inLine(w,t)) less([out,...t.edge,...over(e)]);}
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
 * The outline with fewer corners, only ever larger, so that a roof over it covers every wall. In a wall that steps back by less than `step`
 * the outer line runs on; above `most` corners whatever moves the outline least goes: an inner corner is bridged, a cut corner squared.
 * One that takes more than a fair share of the `work` gets the figure of sixteen sides round it.
 */
export function eased(ring,step,most,work={cuts:0}) {
  let out=ring;
  const until=work.cuts+RINGS.most/4;
  const line=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,p=-(b[1]-a[1])/l,q=(b[0]-a[0])/l;return [p,q,-p*a[0]-q*a[1]];},off=(h,q)=>h[0]*q[0]+h[1]*q[1]+h[2];
  const cross=(g,h)=>{const d=g[0]*h[1]-g[1]*h[0];return Math.abs(d)<.05?null:[(g[1]*h[2]-h[1]*g[2])/d,(h[0]*g[2]-g[0]*h[2])/d];};
  for (;;) {
    if (work.cuts>until) return around(ring);
    const n=out.length,at=i=>out[(i+2*n)%n],many=n>most;let best=null;
    const turn=i=>off(line(at(i-1),at(i)),at(i+1));
    // `cut` corners from i on give way to `add`: the ground between must be free of the rest of the outline.
    const offer=(i,cut,add,far)=>{
      // How far the outline moves: at the walls that go, or at the new corner.
      for (const x of add) {let d=Infinity;for (let k=0;k<=cut;k++) d=Math.min(d,segmentDistance(...x,at(i+k-1),at(i+k)));far=Math.max(far,d);}
      if (!many && far>=step || far>=(best?.far ?? Infinity)) return;
      work.cuts+=n/32;
      const way=[at(i-1),...add,at(i+cut)],patch=[at(i-1),...add,...Array.from({length:cut+1},(_,k)=>at(i+cut-k))];
      for (let k=1;k<way.length;k++) {
        const h=line(way[k-1],way[k]);
        for (let j=0;j<cut;j++) if (off(h,at(i+j))<-1e-6) return;
        // A side that runs through all of the new ground crosses both new walls.
        if (add.length) for (let j=cut+1;j<n-1;j++) {const a=at(i+j),b=at(i+j+1),g=line(a,b);if (off(h,a)*off(h,b)<0 && off(g,way[k-1])*off(g,way[k])<0) return;}
      }
      for (let k=1;k<n-cut-1;k++) if (inside(...at(i+cut+k),patch)) return;
      best={far,i:(i+n)%n,cut,add};
    };
    for (let i=0;i<n && n>4;i++) {
      const b=turn(i),c=turn(i+1);
      if (b<0 && turn(i-1)>0 && c>0 || b<0 && turn(i+1)>0 && turn(i-1)>0) {
        // A step: a wall set back between two that run on, on either hand.
        for (const back of [true,false]) {
          const wall=back?line(at(i+1),at(i+2)):line(at(i-2),at(i-1)),end=back?line(at(i-2),at(i-1)):line(at(i+1),at(i+2)),set=back?line(at(i-1),at(i)):line(at(i),at(i+1));
          const far=Math.max(Math.abs(off(wall,at(i))),Math.abs(off(wall,back?at(i-1):at(i+1)))),x=cross(wall,end);
          if (n>5 && x && wall[0]*set[0]+wall[1]*set[1]>.98 && off(wall,at(i))>0) offer(i-1,3,[x],far);
        }
      }
      if (!many) continue;
      if (b<0) offer(i,1,[],Math.abs(off(line(at(i-1),at(i+1)),at(i))));
      if (b>0 && c>0) {
        const x=cross(line(at(i-1),at(i)),line(at(i+1),at(i+2))),edge=line(at(i),at(i+1));
        if (x && off(edge,x)<0) offer(i,2,[x],-off(edge,x));
      }
    }
    if (!best) return many && n>4 && turnsIn(out)?eased(convexHull(out),step,most,work):out;
    const keep=Array.from({length:n-best.cut},(_,k)=>at(best.i+best.cut+k));
    out=[...keep,...best.add];
  }
}
function around(ring) {
  const xs=ring.map(q=>q[0]),ys=ring.map(q=>q[1]);let out=rectPoly([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]);
  for (let i=0;i<16;i++) {const a=Math.cos(i/8*Math.PI),b=Math.sin(i/8*Math.PI);out=clip(out,a,b,-Math.min(...ring.map(q=>a*q[0]+b*q[1])));}
  return plain(out,.02);
}
const turnsIn=ring=>ring.some((q,i)=>{const n=ring.length,a=ring[(i+n-1)%n],c=ring[(i+1)%n];return (q[0]-a[0])*(c[1]-q[1])-(q[1]-a[1])*(c[0]-q[0])<-1e-9;});

// The work of one roof is counted in cuts of a polygon by a line, and ends at MOST of them whatever the outline.
export const RINGS={corners:20,step:1,most:5000,wild:128};
/** A convex polygon cut by a line; each corner [u,v,line] carries the line its next side lies on. */
function cutBy(poly,h) {
  const out=[];
  for (let i=0;i<poly.length;i++) {
    const p=poly[i],q=poly[(i+1)%poly.length],dp=h[0]*p[0]+h[1]*p[1]+h[2],dq=h[0]*q[0]+h[1]*q[1]+h[2];
    if (dp>=-1e-7) out.push(dq<-1e-7 && dp<=1e-7?[p[0],p[1],h]:p);
    if (dp>1e-7 && dq<-1e-7) {const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,h]);}
    else if (dp<-1e-7 && dq>1e-7) {const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]]);}
  }
  return out;
}
/**
 * The convex rooms an outline is made of, as large as they get, each bounded by lines of its walls only: an L is two rectangles that share
 * its corner. Together they cover it. -> [{sides:[inward half plane], poly}], or null when `work` runs out.
 */
function bodies(ring,parts,work) {
  const lines=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,p=-(b[1]-a[1])/l,q=(b[0]-a[0])/l;return [p,q,-p*a[0]-q*a[1]];});
  const xs=ring.map(q=>q[0]),ys=ring.map(q=>q[1]),box=rectPoly([Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+1,Math.max(...ys)+1]).map(q=>[...q,null]);
  const on=(h,u,v)=>h[0]*u+h[1]*v+h[2]>0,rooms=[];
  // The room within some lines, if they close it and no wall runs through the middle of it.
  const room=half=>{
    let poly=box;
    for (const h of half) {poly=cutBy(poly,h);work.cuts++;if (poly.length<3) return null;}
    const sides=poly.map(q=>q[2]);
    if (sides.includes(null)) return null;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];let t0=0,t1=1;
      for (const [p,q,k] of sides) {const x=p*a[0]+q*a[1]+k-.02,y=p*b[0]+q*b[1]+k-.02;if (x<=0 && y<=0) {t1=-1;break;}if (x<0) t0=Math.max(t0,x/(x-y));else if (y<0) t1=Math.min(t1,x/(x-y));}
      if (t1-t0>=1e-6) return null;
    }
    return {sides,poly,size:Math.abs(area(poly))};
  };
  // The room round a point (that stands on the wall `foot`): lines are let go one by one, the one that gives most room first. Only a line
  // that bounds it gives any, and one that must stay stays: later rooms are only larger.
  const grow=(u,v,foot)=>{
    let half=lines.filter(h=>on(h,u,v)),now=room(half);
    const stay=new Set([foot]);
    while (now) {
      let best=null;
      for (const h of now.sides) if (!stay.has(h)) {const next=room(half.filter(x=>x!==h));if (!next) stay.add(h);else if (next.size>(best?.next.size ?? now.size)) best={h,next};}
      if (!best) break;
      half=half.filter(x=>x!==best.h);now=best.next;
      if (work.cuts>work.most) return null;
    }
    return now;
  };
  let bare=parts;
  const take=r=>{
    if (!r) return false;
    rooms.push(r);
    bare=bare.flatMap(part=>{work.cuts+=r.sides.length;return subtract(part,r.sides);}).filter(part=>Math.abs(area(part))>1e-3);
    return true;
  };
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=lines[i],u=(a[0]+b[0])/2+l[0]*.06,v=(a[1]+b[1])/2+l[1]*.06;
    if (!rooms.some(r=>r.sides.includes(l) && r.sides.every(h=>on(h,u,v)))) take(grow(u,v,l));
    if (work.cuts>work.most) return null;
  }
  // Whatever no room holds yet gets one of its own.
  while (bare.length) {
    let part=bare[0];
    for (const q of bare) if (Math.abs(area(q))>Math.abs(area(part))) part=q;
    if (!take(grow(part.reduce((n,q)=>n+q[0],0)/part.length,part.reduce((n,q)=>n+q[1],0)/part.length)) || work.cuts>work.most) return null;
  }
  return rooms;
}
/**
 * Hip roof over any outline (u,v): a slope rises from every wall, valleys stand over the inner corners, and all eaves are level, `over` out
 * from the walls. An outline of too many corners is eased first, and more so until the work keeps within its bound.
 */
export function polygonRoof(ring,eave,slope,over,triangulate) {
  const work={cuts:0,most:0},first=ring.length>RINGS.wild?around(ring):plain(area(ring)<0?ring.slice().reverse():ring,.15);
  let base=null,rooms=null;
  for (let most=RINGS.corners;!rooms;most=Math.max(4,most-4)) {
    base=eased(base ?? first,RINGS.step,most,work);
    if (most===4 && base.length>4) base=convexHull(base);
    work.most=work.cuts+RINGS.most;
    rooms=bodies(base,triangulate(base).map(t=>area(t)<0?t.slice().reverse():t),work);
    if (!rooms && most===4) {base=convexHull(base);const [a,b]=[base.map(q=>q[0]),base.map(q=>q[1])];base=rectPoly([Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b)]);work.most=Infinity;rooms=bodies(base,[base],work);}
  }
  const pieces=[],all=rooms.map(r=>{
    // The room out to its eaves; those of a sharp corner end at twice their depth.
    const tips=[];
    r.poly.forEach((q,i)=>{
      const g=r.sides[(i+r.sides.length-1)%r.sides.length],h=r.sides[i],l=Math.hypot(g[0]+h[0],g[1]+h[1]);
      if (l>1e-6 && l<1) {const u=(g[0]+h[0])/l,v=(g[1]+h[1])/l;tips.push([u,v,2*over-u*q[0]-v*q[1]]);}
    });
    const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]),far=2*over+1;
    let grown=rectPoly([Math.min(...xs)-far,Math.min(...ys)-far,Math.max(...xs)+far,Math.max(...ys)+far]);
    for (const [p,q,k] of r.sides) grown=clip(grown,p,q,k+over);
    for (const t of tips) grown=clip(grown,...t);
    work.cuts+=r.sides.length+tips.length;
    return {planes:r.sides.map(([p,q,k])=>[p*slope,q*slope,k*slope+eave]),tips,grown,box:[Math.min(...grown.map(q=>q[0])),Math.min(...grown.map(q=>q[1])),Math.max(...grown.map(q=>q[0])),Math.max(...grown.map(q=>q[1]))]};
  });
  all.forEach((r,i)=>r.planes.forEach((p,k)=>{
    let poly=r.grown;
    r.planes.forEach((q,m)=>{if (m!==k && poly.length>2) {poly=clip(poly,q[0]-p[0],q[1]-p[1],q[2]-p[2]+(m<k?-1e-6:0));work.cuts++;}});
    let parts=poly.length>2?[poly]:[];
    all.forEach((t,j)=>{
      if (j===i || !parts.length || t.box[0]>r.box[2] || t.box[2]<r.box[0] || t.box[1]>r.box[3] || t.box[3]<r.box[1]) return;
      const e=j<i?1e-5:-1e-5,higher=[...t.planes.map(q=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]+e]),...t.tips];
      parts=parts.flatMap(part=>{work.cuts+=higher.length;return subtract(part,higher);});
    });
    for (const part of parts) if (Math.abs(area(part))>.002) pieces.push({solid:0,plane:p,poly:part});
  }));
  return {planes:[[0,0,eave]],pieces,cuts:Math.round(work.cuts),base,over:[over,over,over,over],domain:[0,0,0,0],rect:[0,0,0,0]};
}
/** The underside of such a roof along a wall from a to b: [[from, to, height, height]...], parts of its length. */
export function roofAlong(roof,a,b) {
  const out=[],du=b[0]-a[0],dv=b[1]-a[1];
  for (const {plane,poly} of roof.pieces) {
    const way=area(poly)<0?-1:1;let t0=0,t1=1;
    for (let i=0;i<poly.length && t1>t0;i++) {
      const p=poly[i],q=poly[(i+1)%poly.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]) || 1,x=way*(p[1]-q[1])/l,y=way*(q[0]-p[0])/l,k=x*(a[0]-p[0])+y*(a[1]-p[1])+1e-4,d=x*du+y*dv;
      if (Math.abs(d)<1e-9) {if (k<0) t1=-1;}else if (d>0) t0=Math.max(t0,-k/d);else t1=Math.min(t1,-k/d);
    }
    if (t1-t0>1e-3) out.push([t0,t1,planeAt(plane,a[0]+du*t0,a[1]+dv*t0),planeAt(plane,a[0]+du*t1,a[1]+dv*t1)]);
  }
  // A wall on the seam of two pieces lies in both.
  const row=[];
  for (const s of out.sort((p,q)=>p[0]-q[0] || q[1]-p[1])) {const was=row.at(-1);if (!was || s[1]>was[1]+1e-3) row.push(was && s[0]<was[1]?[was[1],s[1],s[2]+(s[3]-s[2])*(was[1]-s[0])/(s[1]-s[0]),s[3]]:s);}
  return row;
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
