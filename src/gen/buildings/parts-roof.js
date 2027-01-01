// Roof of one solid: where its surface is, and its facets. Heights are metres over the building's floor.
import earcut from 'earcut';
import {area,centroid,clip,frame as makeFrame,inside,orientedBox} from './poly.js';
import {decompose} from './wings.js';
import {fromRing,intersect,polygonRegion,rectRegion,toPolygons} from '../ground/clip.js';
import {capShare,capSteps} from './capparts.js';
import {envelope,planeAt,solid,topAt,within,heightAt} from './roof.js';

export const PROFILE={
  dome:Array.from({length:9},(_,i)=>{const a=i/8*Math.PI/2;return i===8?[0,1]:[Math.cos(a),Math.sin(a)];}),
  onion:[[.82,0],[1.02,.1],[1.1,.2],[1.04,.32],[.84,.46],[.56,.6],[.32,.72],[.16,.84],[.06,.94],[0,1]],
  cone:[[1,0],[0,1]],
  saucer:[[1,0],[.9,.24],[.78,.47],[.65,.65],[.5,.8],[.33,.92],[.17,.98],[0,1]],
};
export const triangles=(ring,holes=[])=>{
  const flat=[],starts=[];
  for (const p of ring) flat.push(p[0],p[1]);
  for (const h of holes) {starts.push(flat.length/2);for (const p of h) flat.push(p[0],p[1]);}
  const t=earcut(flat,starts,2),out=[];
  for (let i=0;i<t.length;i+=3) out.push([t[i],t[i+1],t[i+2]].map(k=>[flat[k*2],flat[k*2+1]]));
  return out;
};
// A prism has no inner rings. Cut through each court, not around its
// bounding box, so the solid corners of a rotated or curved wing remain.
export function courtPrisms(ring,holes) {
  const whole=polygonRegion([{outer:ring,holes}]);
  const cuts=holes.map(h=>{
    const xs=h.map(p=>p[0]);
    return (Math.min(...xs)+Math.max(...xs))/2;
  }).sort((a,b)=>a-b);
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),lo=Math.min(...zs)-1,hi=Math.max(...zs)+1;
  let start=Math.min(...xs)-1;
  const out=[];
  for (const end of [...cuts,Math.max(...xs)+1]) {
    if (end-start<.001) continue;
    for (const p of toPolygons(intersect(whole,rectRegion([start,lo,end,hi])))) {
      const outer=fromRing(p.outer);
      if (p.holes.length) out.push(...triangles(outer,p.holes.map(fromRing)));
      else if (Math.abs(area(outer))>.02) out.push(outer);
    }
    start=end;
  }
  return out;
}

/** Ridge direction of a solid: a frame at its middle, u along the ridge, with half extents. */
function ridgeFrame(s) {
  const o=orientedBox(s.ring);
  let f=makeFrame(o.cx,o.cz,o.angle),L=o.w/2,W=o.d/2;
  if (s.across) {f=makeFrame(o.cx,o.cz,o.angle+Math.PI/2);[L,W]=[W,L];}
  else if (s.dir!==null && s.shape!=='skillion') {
    // The direction a slope faces, compass degrees: the ridge runs across it.
    const a=s.dir*Math.PI/180,[du,dv]=f.localDir(Math.sin(a),-Math.cos(a));
    if (Math.abs(du)>Math.abs(dv)) {f=makeFrame(o.cx,o.cz,o.angle+Math.PI/2);[L,W]=[W,L];}
  }
  return {f,L,W};
}
/**
 * An outline along the two axes of its own ridge, drawn square: every wall moves out to its farther end. Outlines traced by hand are a few
 * degrees off; null when a wall really stands aslant.
 */
function square(local) {
  const n=local.length,turn=Math.sign(area(local)),lines=[[],[]],at=(k,v)=>{const q=lines[k].find(q=>Math.abs(q-v)<.3);if (q!==undefined) return q;lines[k].push(v);return v;};
  const walls=local.map((p,i)=>{
    const q=local[(i+1)%n],du=q[0]-p[0],dv=q[1]-p[1],k=Math.abs(du)>Math.abs(dv)?1:0,off=Math.min(Math.abs(du),Math.abs(dv));
    if (off>.3 && (off>.9 || off>.2*Math.max(Math.abs(du),Math.abs(dv)))) return null;
    return {k,v:at(k,(k?du*turn>0:dv*turn<0)?Math.min(p[k],q[k]):Math.max(p[k],q[k]))};
  });
  if (walls.includes(null)) return null;
  const ring=[];
  for (let i=0;i<n;i++) {const a=walls[(i+n-1)%n],b=walls[i];if (a.k!==b.k) ring.push(a.k?[b.v,a.v]:[a.v,b.v]);else if (a.v!==b.v) return null;}
  return ring;
}

/**
 * -> {eave, kind, at(x,z), planes [[a,b,c]...] world, pieces() -> [{plane,poly (world)}], loft {profile}}
 * at() is the top surface anywhere inside the ring.
 */
export function roofOf(s) {
  const eave=s.y1-s.rh;
  if (s.pitch) return wingsRoof(s.pitch.solids,makeFrame(...s.pitch.frame),eave);
  if (s.shape==='flat' || s.rh<=0) return {kind:'flat',eave:s.y1,at:()=>s.y1,planes:null};
  if (PROFILE[s.shape] || s.shape==='pyramidal' && s.round) {
    const profile=PROFILE[s.shape==='pyramidal'?'cone':s.shape],[cx,cz]=s.round?[s.round.x,s.round.z]:centroid(s.ring);
    const reach=(x,z)=>{
      if (s.round) return Math.hypot(x-cx,z-cz)/s.round.r;
      const dx=x-cx,dz=z-cz,l=Math.hypot(dx,dz);
      if (l<1e-6) return 0;
      let far=0;
      for (let i=0;i<s.ring.length;i++) {
        const a=s.ring[i],b=s.ring[(i+1)%s.ring.length],ex=b[0]-a[0],ez=b[1]-a[1],d=dx*ez-dz*ex;
        if (Math.abs(d)<1e-9) continue;
        const t=((a[0]-cx)*ez-(a[1]-cz)*ex)/d,k=((a[0]-cx)*dz-(a[1]-cz)*dx)/d;
        if (t>0 && k>=-1e-6 && k<=1+1e-6) far=Math.max(far,t);
      }
      return far?1/far:1;
    };
    return {kind:'loft',eave,profile,centre:[cx,cz],planes:null,at:(x,z)=>{
      const k=Math.min(1,reach(x,z));
      for (let i=profile.length-1;i>0;i--) {const [r0,y0]=profile[i-1],[r1,y1]=profile[i];if (k<=r0 && k>=r1 || k<=r1 && k>=r0) return eave+s.rh*(y0+(y1-y0)*(Math.abs(r1-r0)<1e-6?0:(k-r0)/(r1-r0)));}
      return eave;
    }};
  }
  if (s.shape==='cap') {const {x:cx,z:cz,r,rise,eave:low}=s.cap;return {kind:'loft',cap:s.cap,bent:!s.round,eave,centre:[cx,cz],planes:null,at:(x,z)=>Math.max(eave,low+rise*capShare(s.cap,Math.min(1,Math.hypot(x-cx,z-cz)/r)))};}
  let planes=[];
  const {f,L,W}=ridgeFrame(s),h=s.rh,plane=(a,b,c)=>{ // local u,v -> world
    return [a*f.c-b*f.s,a*f.s+b*f.c,c-(a*f.c-b*f.s)*f.cx-(a*f.s+b*f.c)*f.cz];
  };
  const local=s.ring.map(p=>f.local(...p)),fill=Math.abs(area(s.ring))/(4*L*W);
  if (s.shape==='skillion') {
    // Falls towards `dir`; else along the short side.
    let d;
    if (s.dir!==null) {const a=s.dir*Math.PI/180;d=[Math.sin(a),-Math.cos(a)];}
    else d=f.dir(0,1);
    let lo=Infinity,hi=-Infinity;
    for (const [x,z] of s.ring) {const t=x*d[0]+z*d[1];lo=Math.min(lo,t);hi=Math.max(hi,t);}
    const k=h/Math.max(.2,hi-lo);
    planes=[[-d[0]*k,-d[1]*k,eave+hi*k]];
  } else if (s.shape==='pyramidal' && !s.holes.length) {
    const [cx,cz]=centroid(s.ring),n=s.ring.length;
    let convex=true;
    for (let i=0;i<n;i++) {
      const a=s.ring[i],b=s.ring[(i+1)%n],c=s.ring[(i+2)%n];
      if ((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<-1e-6) convex=false;
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,d=(cx-a[0])*nx+(cz-a[1])*nz;
      if (d<.05) {convex=false;continue;}
      const k=h/d;
      planes.push([nx*k,nz*k,eave-k*(nx*a[0]+nz*a[1])]);
    }
    if (!convex) return roofOf({...s,shape:'hipped'});
  } else if ((s.shape==='gabled' || s.shape==='hipped' || s.shape==='halfhip') && fill<.86 && local.length>5) {
    const plan=square(local),dec=plan && decompose(plan);
    if (dec && dec.coverage>.93) {
      const short=Math.min(dec.wings[0].rect[2]-dec.wings[0].rect[0],dec.wings[0].rect[3]-dec.wings[0].rect[1]),slope=h/(short/2);
      const wings=dec.wings.map(w=>{
        const r=w.rect,u=r[2]-r[0],v=r[3]-r[1];
        return solid({rect:r.slice(),eave,slope:Math.min(slope,h/(Math.min(u,v)/2)),axis:u>=v?'u':'v',type:'gable',hip:s.shape==='hipped'?[true,true]:[false,false]});
      });
      return wingsRoof(wings,f,eave);
    }
  }
  if (!planes.length) {
    const V0=k=>plane(0,-k,eave+k*W),V1=k=>plane(0,k,eave+k*W),U0=k=>plane(-k,0,eave+k*L),U1=k=>plane(k,0,eave+k*L),top=plane(0,0,s.y1);
    const k=h/W;
    if (s.shape==='gabled') planes=[V0(k),V1(k)];
    else if (s.shape==='hipped' || s.shape==='pyramidal') planes=fill>.86 || s.ring.length<6?[V0(k),V1(k),U0(Math.max(k,h/L)),U1(Math.max(k,h/L))]:skirt(s,eave,Math.max(h/(Math.min(L,W)*.8),.35));
    else if (s.shape==='halfhip') {const e=h/L*2.2;planes=[V0(k),V1(k),plane(-e,0,eave+h*.45+e*L),plane(e,0,eave+h*.45+e*L)];}
    else if (s.shape==='gambrel') {const st=h*.68/(W*.36),sl=h*.32/(W*.64);planes=[V0(st),V1(st),plane(0,-sl,eave+h*.68+sl*W*.64),plane(0,sl,eave+h*.68+sl*W*.64)];}
    else if (s.shape==='mansard') planes=fill>.8?[V0(h/Math.min(W*.5,h*.6)),V1(h/Math.min(W*.5,h*.6)),U0(h/Math.min(L*.5,h*.6)),U1(h/Math.min(L*.5,h*.6)),top]:skirt(s,eave,1.6);
    else if (s.shape==='round') for (let i=0;i<8;i++) {
      // Tangents of the arch.
      const a=(i+.5)/8*Math.PI,v=-Math.cos(a)*W,y=Math.sin(a)*h,m=Math.abs(Math.sin(a))<.02?0:(Math.cos(a)/Math.sin(a))*h/W;
      planes.push(plane(0,m,eave+y-m*v));
    }
    if (fill<=.86 && planes.at(-1)!==top && /hipped|mansard|pyramidal/.test(s.shape)) planes.push(top);
  }
  const at=(x,z)=>{let y=Infinity;for (const p of planes) y=Math.min(y,p[0]*x+p[1]*z+p[2]);return Math.max(eave-.01,y);};
  return {kind:'planes',eave,planes,at,pieces:()=>pieces(s,planes)};
}
/** The roof over a set of solids (roof.js), heights over the floor. */
const wingsRoof=(wings,f,eave)=>({kind:'wings',eave,planes:null,wings,frame:f,at:(x,z)=>{const [u,v]=f.local(x,z),t=topAt(wings,u,v);return t>-Infinity?t:eave;},
  pieces:()=>envelope(wings).map(q=>({poly:q.poly.map(p=>f.world(...p)),at:(x,z)=>planeAt(q.plane,...f.local(x,z))}))});
/** One slope from every side of the hull: a low roof over an outline no simpler form fits. */
function skirt(s,eave,k) {
  return s.ring.map((a,i)=>{
    const b=s.ring[(i+1)%s.ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    return {p:[nx*k,nz*k,eave-k*(nx*a[0]+nz*a[1])],out:s.ring.every(q=>(q[0]-a[0])*nx+(q[1]-a[1])*nz>-.35),l};
  }).filter(q=>q.out && q.l>.6).map(q=>q.p);
}
function pieces(s,planes) {
  const out=[];
  for (const t of triangles(s.ring,s.holes)) planes.forEach((p,k)=>{
    let poly=area(t)<0?t.slice().reverse():t;
    planes.forEach((q,m)=>{if (m!==k && poly.length>2) poly=clip(poly,q[0]-p[0],q[1]-p[1],q[2]-p[2]+(m<k?-1e-6:0));});
    if (poly.length>2 && Math.abs(area(poly))>.002) out.push({poly,at:(x,z)=>p[0]*x+p[1]*z+p[2]});
  });
  return out;
}
/** Where a straight wall under this roof changes slope: distances along a->b. */
export function creasesAlong(roof,a,b,len) {
  const out=[],dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  if (roof.planes) for (let i=0;i<roof.planes.length;i++) for (let j=i+1;j<roof.planes.length;j++) {
    const p=roof.planes[i],q=roof.planes[j],k=(p[0]-q[0])*dx+(p[1]-q[1])*dz;
    if (Math.abs(k)<1e-6) continue;
    const t=-((p[0]-q[0])*a[0]+(p[1]-q[1])*a[1]+p[2]-q[2])/k;
    if (t>.05 && t<len-.05) out.push(t);
  } else if (roof.bent) {
    const n=capSteps(len);
    for (let i=1;i<n;i++) out.push(i*len/n);
  } else if (roof.kind==='wings') for (const w of roof.wings) {
    // Ridge lines and wing edges in the frame.
    const A=roof.frame.local(...a),D=roof.frame.localDir(dx,dz);
    for (let i=0;i<w.planes.length;i++) for (let j=i+1;j<w.planes.length;j++) {
      const p=w.planes[i],q=w.planes[j],k=(p[0]-q[0])*D[0]+(p[1]-q[1])*D[1];
      if (Math.abs(k)>1e-6) {const t=-((p[0]-q[0])*A[0]+(p[1]-q[1])*A[1]+p[2]-q[2])/k;if (t>.05 && t<len-.05) out.push(t);}
    }
    for (const p of w.wall) {const k=p[0]*D[0]+p[1]*D[1];if (Math.abs(k)>1e-6) {const t=-(p[0]*A[0]+p[1]*A[1]+p[2])/k;if (t>.05 && t<len-.05) out.push(t);}}
  }
  return out;
}
export {inside,within,heightAt};
