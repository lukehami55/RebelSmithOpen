// What a vehicle, boat or person fills, as upright boxes [x0,x1,y0,y1,z0,z1] in its own frame (+z ahead, y from the
// ground or waterline it stands on, origin at its x,z). One answer for feet, rotors, bumpers and bullets. Pure.
const cache=new WeakMap();

/** Boxes from a body's lines: the silhouette over the middle in four bands, a cargo box, a trailer's high floor. */
export function linesHull(spec) {
  if (cache.has(spec)) return cache.get(spec);
  const half=spec.width/2,clear=spec.clear ?? .2,front=spec.front,rear=spec.end ?? spec.rear,out=[],top=spec.top ?? [];
  const at=z=>{ // the silhouette's height at z
    if (!top.length) return spec.height;
    if (z<=top[0][0]) return top[0][1];
    for (let i=1;i<top.length;i++) if (z<=top[i][0]) {const [a,p]=top[i-1],[b,q]=top[i];return p+(q-p)*(z-a)/(b-a || 1);}
    return top.at(-1)[1];
  };
  const tall=Math.max(...top.map(p=>p[1]),0),own=spec.cargo?spec.rear:rear;
  // Old lines were the deck alone: the cabin stands over it to the roof.
  const roofless=tall<spec.height*.85;
  const bands=Math.max(2,Math.min(6,Math.round((front-own)/1.4)));
  for (let k=0;k<bands;k++) {
    const z0=own+(front-own)*k/bands,z1=own+(front-own)*(k+1)/bands;
    let y=0;
    for (let i=0;i<=6;i++) y=Math.max(y,at(z0+(z1-z0)*i/6));
    out.push([-half,half,clear,Math.max(clear+.3,y),z0,z1]);
  }
  if (roofless && spec.glass) {const [,f,r]=spec.glass;out.push([-half*.86,half*.86,tall*.9,spec.height,Math.min(f,r),Math.max(f,r)]);}
  if (spec.cargo) {const [z0,z1,w,h]=spec.cargo;out.push([-w/2,w/2,Math.max(clear,1.0)-.6,h,z0,z1]);}
  cache.set(spec,out);
  return out;
}

/** The boxes of any body: its own `hull`, its lines, a boat's or a person's shape, else a car's body and cabin. */
export function hullOf(v) {
  if (v.hull) return v.hull;
  if (v.spec?.top || v.spec?.cargo) return linesHull(v.spec);
  const w=v.width/2,l=v.length/2,h=v.height ?? 1.45;
  if (v.kind==='boat') return [[-w,w,-.3,h,-l,l]];
  if (v.r && v.length<1) return [[-v.r,v.r,0,h,-v.r,v.r]];
  return [[-w,w,.15,h*.62,-l,l],[-w*.8,w*.8,h*.6,h,-v.length*.37,v.length*.23]];
}

/** Into the body's frame: [lx,ly,lz]. */
function local(v,x,y,z,out) {
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw),dx=x-v.x,dz=z-v.z;
  out[0]=dx*c-dz*s;out[1]=y-v.y;out[2]=dx*s+dz*c;
  return out;
}
const q=[0,0,0];

/** Segment a->b against a body, as a fraction <= limit, or -1. Fills out.n* facing the segment. */
export function rayHull(v,ax,ay,az,bx,by,bz,limit,out) {
  const reach=Math.hypot(bx-ax,bz-az)/2+Math.max(v.length,v.width)+1,mx=(ax+bx)/2-v.x,mz=(az+bz)/2-v.z;
  if (mx*mx+mz*mz>reach*reach) return -1;
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
  local(v,ax,ay,az,q);
  const ox=q[0],oy=q[1],oz=q[2],dx=(bx-ax)*c-(bz-az)*s,dy=by-ay,dz=(bx-ax)*s+(bz-az)*c;
  let best=-1;
  for (const [x0,x1,y0,y1,z0,z1] of hullOf(v)) {
    let t0=0,t1=limit,axis=-1,sign=0,ok=true;
    for (const [o,d,lo,hi,k] of [[ox,dx,x0,x1,0],[oy,dy,y0,y1,1],[oz,dz,z0,z1,2]]) {
      if (Math.abs(d)<1e-9) {if (o<lo || o>hi) ok=false;continue;}
      let p=(lo-o)/d,r=(hi-o)/d,sg=-1;
      if (p>r) {const w=p;p=r;r=w;sg=1;}
      if (p>t0) {t0=p;axis=k;sign=sg;}
      if (r<t1) t1=r;
      if (t0>t1) ok=false;
    }
    if (!ok || axis<0 || best>=0 && t0>=best) continue;
    best=t0;limit=t0;
    out.nx=axis===0?sign*c:axis===2?sign*s:0;out.ny=axis===1?sign:0;out.nz=axis===0?-sign*s:axis===2?sign*c:0;
  }
  return best;
}

/** Deepest overlap of a sphere with a body: fills out {depth,nx,ny,nz}, true when it touches. */
export function sphereHull(v,x,y,z,r,out) {
  const reach=Math.max(v.length,v.width)/2+r+.5,dx=x-v.x,dz=z-v.z;
  if (dx*dx+dz*dz>reach*reach) return false;
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
  local(v,x,y,z,q);
  const lx=q[0],ly=q[1],lz=q[2];
  let best=0;
  for (const [x0,x1,y0,y1,z0,z1] of hullOf(v)) {
    const px=Math.max(x0,Math.min(x1,lx)),py=Math.max(y0,Math.min(y1,ly)),pz=Math.max(z0,Math.min(z1,lz));
    let ox=lx-px,oy=ly-py,oz=lz-pz,d=Math.hypot(ox,oy,oz),depth;
    if (d>=r) continue;
    if (d>1e-5) {ox/=d;oy/=d;oz/=d;depth=r-d;} else { // centre inside: out by the nearest face
      const faces=[[lx-x0,-1,0,0],[x1-lx,1,0,0],[ly-y0,0,-1,0],[y1-ly,0,1,0],[lz-z0,0,0,-1],[z1-lz,0,0,1]].sort((a,b)=>a[0]-b[0]);
      [depth,ox,oy,oz]=faces[0];depth+=r;
    }
    if (depth<=best) continue;
    best=depth;
    out.nx=ox*c+oz*s;out.ny=oy;out.nz=-ox*s+oz*c;
  }
  out.depth=best;
  return best>0;
}

/** Overlap of an upright disc (feet y0 to head y1) with a body in plan: {depth,nx,nz}; true when it touches. */
export function discHull(v,x,y0,y1,z,r,out) {
  const reach=Math.max(v.length,v.width)/2+r+.5,dx=x-v.x,dz=z-v.z;
  if (dx*dx+dz*dz>reach*reach) return false;
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
  local(v,x,y0,z,q);
  const lx=q[0],lz=q[2],ly0=q[1],ly1=ly0+(y1-y0);
  let best=0;
  for (const [x0,x1,b0,b1,z0,z1] of hullOf(v)) {
    if (b1<=ly0 || b0>=ly1) continue;
    const px=Math.max(x0,Math.min(x1,lx)),pz=Math.max(z0,Math.min(z1,lz));
    let ox=lx-px,oz=lz-pz,d=Math.hypot(ox,oz),depth;
    if (d>=r) continue;
    if (d>1e-5) {ox/=d;oz/=d;depth=r-d;} else {
      const faces=[[lx-x0,-1,0],[x1-lx,1,0],[lz-z0,0,-1],[z1-lz,0,1]].sort((a,b)=>a[0]-b[0]);
      [depth,ox,oz]=faces[0];depth+=r;
    }
    if (depth<=best) continue;
    best=depth;
    out.nx=ox*c+oz*s;out.nz=-ox*s+oz*c;
  }
  out.depth=best;
  return best>0;
}

/** Highest top of a body under a point that one could stand on, or null beside it. */
export function topOf(v,x,z) {
  local(v,x,0,z,q);
  let best=null;
  for (const [x0,x1,,y1,z0,z1] of hullOf(v)) if (q[0]>x0 && q[0]<x1 && q[2]>z0 && q[2]<z1 && (best===null || y1>best)) best=y1;
  return best===null?null:v.y+best;
}
