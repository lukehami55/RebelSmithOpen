// Surfaces of solids: wall panels, window grids, roofs, domes and steps. y is absolute unless a floor is given.
import {polygon,box,post} from './mesh.js';
import {area,clip} from './poly.js';
import {FINISH,scale} from './style.js';
import {capKnots,capShare,capSteps} from './capparts.js';

export const STONE=100; // wall code of dressed stone: drawn by the facade material, without its windows
const COURSE=.62,BLOCK=1.18;
const dedupe=pts=>pts.filter((p,i)=>{const q=pts[(i+pts.length-1)%pts.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.015;});

/** Wall between (s0,b0)-(s1,b1) below and (s1,t1)-(s0,t0) above. */
export function panel(sink,e,s0,s1,b0,b1,t0,t1,wall,{floor,seed,o=0}) {
  const pts=dedupe([[s0,b0],[s1,b1],[s1,t1],[s0,t0]]);
  if (pts.length<3 || s1-s0<.01) return;
  const top=Math.max(t0,t1);
  if (wall.code===STONE) {
    // Below zero the facade draws cladding alone.
    polygon(sink.buf('bldgFacade'),pts.map(([s,y])=>e.F(s,y,o)),wall.colour,(_,i)=>[pts[i][0]/(BLOCK*2),pts[i][1]-floor-COURSE*400],[COURSE*2,top-floor,BLOCK*2,48*256+seed]);
    return;
  }
  polygon(sink.buf('bldgWall'),pts.map(([s,y])=>e.F(s,y,o)),wall.colour,(_,i)=>[pts[i][0],pts[i][1]-floor],(_,i)=>[Math.max(0,top-pts[i][1]),wall.code*256+seed]);
}
/** Window grid. u: bay coordinates at both ends; rows start at `base`. */
export function grid(sink,e,s0,s1,y0,y1,{floorH,bay,style,colour,seed,u0=0,u1=null,base=y0,height=y1-y0}) {
  const len=s1-s0,n=u1===null?Math.max(1,Math.round(len/bay)):0,a=u1===null?0:u0,b=u1===null?n:u1;
  polygon(sink.buf('bldgFacade'),[e.F(s0,y0),e.F(s1,y0),e.F(s1,y1),e.F(s0,y1)],colour,(_,i)=>[i===0 || i===3?a:b,(i<2?y0:y1)-base],[floorH,height,u1===null?len/n:bay,style*256+seed]);
}
export function trim(sink,e,s0,s1,y0,y1,o0,o1,colour,{skip='b',shadow=false,finish=FINISH.concrete}={}) {
  box(sink.buf('bldgTrim','all',shadow),e.F,s0,s1,y0,y1,o0,o1,colour,[finish,0],skip);
}
/** Frame on a circle of radius r: s along the tangent at angle a, o outward. */
export function around(c,a,r=c.r) {
  const ca=Math.cos(a),sa=Math.sin(a);
  return (s,y,o=0)=>[c.x+ca*(r+o)+sa*s,y,c.z+sa*(r+o)-ca*s];
}

/** Sloped facets of a roof, y relative to floor. */
export function facets(sink,roof,floor,cover,seed,frame) {
  const b=sink.buf('bldgRoof'),x=[cover.code*256+seed];
  for (const q of roof.pieces()) {
    const pts=q.poly.map(([px,pz])=>[px,floor+q.at(px,pz),pz]).reverse();
    // uv: along the eave and up the slope.
    const [p0,p1,p2]=pts,ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz) || 1;
    nx/=l;ny/=l;nz/=l;
    const h=Math.hypot(nx,nz),tx=h>.01?-nz/h:frame.c,tz=h>.01?nx/h:frame.s,wx=ny*-tz,wy=nx*tz-nz*tx,wz=ny*tx;
    polygon(b,pts,cover.colour,p=>[p[0]*tx+p[2]*tz,p[0]*wx+p[1]*wy+p[2]*wz],x);
  }
}
/** A cap (capparts.js) over its outline, whatever that is: rows of corners from the edge to the middle, each at the height the curve has there. */
function shell(sink,s,roof,floor,cover,seed) {
  const {cap,centre:[cx,cz]}=roof,b=sink.buf('bldgRoof'),extra=[cover.code*256+seed],knots=capKnots(cap).slice().reverse(),own=area(s.ring)<0?s.ring.slice().reverse():s.ring,ring=[],run=[0];
  own.forEach((p,i)=>{const q=own[(i+1)%own.length],n=s.round?1:capSteps(Math.hypot(q[0]-p[0],q[1]-p[1]));for (let k=0;k<n;k++) ring.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);});
  const n=ring.length,steep=cap.rise/cap.r;
  for (let i=1;i<=n;i++) run.push(run[i-1]+Math.hypot(ring[i%n][0]-ring[i-1][0],ring[i%n][1]-ring[i-1][1]));
  const row=(k,flat)=>{
    const at=b.count;
    for (let i=0;i<=n;i++) {
      const [x,z]=ring[i%n],d=Math.hypot(x-cx,z-cz) || 1,out=knots[k]===1?d:cap.k?knots[k]*d:Math.min(d,knots[k]*cap.r),t=Math.min(.995,out/cap.r),q=out/d;
      const g=cap.k?steep*(capShare(cap,Math.max(0,t-.005))-capShare(cap,t+.005))/(t<.005?t+.005:.01):flat?0:steep/(1-cap.a),l=Math.hypot(1,g),px=cx+(x-cx)*q,pz=cz+(z-cz)*q;
      b.vertex(px,floor+roof.at(px,pz),pz,(x-cx)/d*g/l,1/l,(z-cz)/d*g/l,run[i],(d-out)*l,cover.colour,extra);
    }
    return at;
  };
  for (let k=1;k<knots.length;k++) {
    // A skirt meets its flat top in an edge, a ball has none.
    const flat=!cap.k && knots[k-1]<=cap.a,lo=row(k-1,flat),hi=row(k,flat);
    for (let i=0;i<n;i++) {b.tri(lo+i,hi+i,lo+i+1);if (knots[k]>0) b.tri(hi+i,hi+i+1,lo+i+1);}
  }
}
/** Dome, onion or cone over a ring. `smooth`: round outlines are shaded as one surface. */
export function loft(sink,s,roof,floor,cover,seed) {
  if (roof.cap) return shell(sink,s,roof,floor,cover,seed);
  const b=cover.metal || !cover.smoothStone?sink.buf('bldgRoof'):sink.buf('bldgTrim'),trimmed=b.material==='bldgTrim';
  const ring=s.ring,n=ring.length,[cx,cz]=roof.centre,smooth=Boolean(s.round),R=s.round?.r ?? s.span/2;
  const extra=trimmed?[FINISH.concrete,0]:[cover.code*256+seed],P=(i,[k,y])=>[cx+(ring[i%n][0]-cx)*k,floor+roof.eave+s.rh*y,cz+(ring[i%n][1]-cz)*k];
  const prof=roof.profile;
  if (!smooth) {
    for (let i=0;i<n;i++) for (let k=1;k<prof.length;k++) {
      const pts=[P(i+1,prof[k-1]),P(i,prof[k-1]),P(i,prof[k]),P(i+1,prof[k])],q=prof[k][0]<.01?pts.slice(0,3):pts;
      polygon(b,q,cover.colour,(p,m)=>[m===0 || m===3?0:Math.hypot(ring[i][0]-ring[(i+1)%n][0],ring[i][1]-ring[(i+1)%n][1]),p[1]-floor],extra);
    }
    return;
  }
  const base=b.count,circumference=Math.max(8,Math.round(R*2.2))*.82,foot=floor+roof.eave;
  prof.forEach(([radius,rise],j)=>{
    // Use the actual tangent of the ellipsoid at the spring line and
    // crown. A one-sided chord here makes a star in the reflected sky.
    const dome=s.shape==='dome',a=prof[Math.max(0,j-1)],c=prof[Math.min(prof.length-1,j+1)];
    const dr=(dome?-rise:c[0]-a[0])*R,dy=(dome?radius:c[1]-a[1])*s.rh,l=Math.hypot(dr,dy) || 1;
    const nr=dy/(l*R),ny=-dr/l,above=rise*s.rh;
    for (let i=0;i<=n;i++) {
      const point=ring[i%n],ox=point[0]-cx,oz=point[1]-cz;
      b.vertex(cx+ox*radius,foot+above,cz+oz*radius,ox*nr,ny,oz*nr,i/n*circumference,above,cover.colour,extra);
    }
  });
  for (let j=1;j<prof.length;j++) for (let i=0;i<n;i++) {
    const a=base+(j-1)*(n+1)+i,c=a+n+1;
    b.tri(a,c,a+1);
    if (prof[j][0]>.005) b.tri(c,c+1,a+1);
  }
}
/** Ribs that follow a round dome from eave to crown. */
export function ribs(sink,s,roof,floor,colour,metal) {
  const R=s.round.r,n=R>9?20:R>5.5?16:12,b=sink.buf('bldgTrim','all',false),x=[metal?FINISH.metal:FINISH.concrete,0],prof=roof.profile;
  for (let i=0;i<n;i++) {
    const a=i/n*Math.PI*2,c=Math.cos(a),q=Math.sin(a),at=(k,side)=>{
      const [r,y]=prof[k],w=(.1+.16*r)*Math.min(1,R/9)*side,d=r*(R+.16);
      return [s.round.x+c*d+q*w,floor+roof.eave+(s.rh+.08)*y,s.round.z+q*d-c*w];
    };
    let left=at(0,-1),right=at(0,1);
    for (let k=1;k<prof.length;k++) {
      if (k===prof.length-1) polygon(b,[left,right,at(k,0)],colour,null,x);
      else {
        const l=at(k,-1),r=at(k,1);
        polygon(b,[left,right,r,l],colour,null,x);
        left=l;right=r;
      }
    }
  }
}
/** Round column with base and capital. */
export function column(sink,x,z,y0,y1,r,colour,n=10) {
  const b=sink.buf('bldgTrim'),x0=[FINISH.concrete,0];
  post(b,x,z,y0+.34*r*2,y1-.3*r*2,r,r*.85,n,colour,x0,false);
  const F=(s,y,o)=>[x+s,y,z+o],t=sink.buf('bldgTrim','all',false),q=r*1.28;
  box(t,F,-q,q,y0,y0+.36*r*2,-q,q,colour,x0,'d');
  box(t,F,-q,q,y1-.32*r*2,y1,-q,q,colour,x0,'u');
}
/** Vertical taper: statues, finials, flagpoles. */
export function finial(sink,x,z,y0,y1,r,colour,metal=true) {
  post(sink.buf('bldgTrim'),x,z,y0,y1,r,Math.max(.04,r*.25),6,colour,[metal?FINISH.metal:FINISH.concrete,0],true);
}

/** Flight of stairs where a wedge was drawn: treads fall towards d. Returns collider slabs. */
export function stairs(sink,s,floor,ground,colour) {
  const plane=s.top.planes[0];
  const gx=plane[0],gz=plane[1],g=Math.hypot(gx,gz) || 1,d=[-gx/g,-gz/g];
  let lo=Infinity,hi=-Infinity;
  for (const [x,z] of s.ring) {const t=x*d[0]+z*d[1];lo=Math.min(lo,t);hi=Math.max(hi,t);}
  const yTop=floor+s.y1,mouth=s.ring.filter(([x,z])=>x*d[0]+z*d[1]>hi-.6),yLow=Math.min(floor+s.top.eave,...mouth.map(([x,z])=>ground(x+d[0]*.4,z+d[1]*.4)));
  const run=hi-lo,rise=yTop-Math.max(yLow,floor+s.top.eave-3),n=Math.max(2,Math.min(64,Math.round(rise/.168))),out=[];
  const b=sink.buf('bldgTrim'),x=[FINISH.concrete,0],riser=scale(colour,.8),shadow=scale(colour,.4);
  for (let k=0;k<n;k++) {
    const t0=lo+run*k/n,t1=lo+run*(k+1)/n,y=yTop-rise*(k+1)/n+(k===0?rise/n:0);
    let poly=clip(clip(s.ring,d[0],d[1],-t0),-d[0],-d[1],t1);
    if (poly.length<3) continue;
    polygon(b,poly.map(([a,c])=>[a,y,c]).reverse(),colour,null,x);
    const edge=poly.filter(([a,c])=>Math.abs(a*d[0]+c*d[1]-t1)<1e-4);
    if (edge.length>=2) {
      const side=[-d[1],d[0]],e=edge.slice().sort((p,q)=>(p[0]*side[0]+p[1]*side[1])-(q[0]*side[0]+q[1]*side[1])),a=e[0],c=e.at(-1),yn=y-rise/n;
      // Seen from below only the risers show: the shadow under each nosing keeps them apart.
      const ys=y-rise/n*.3;
      polygon(b,[[c[0],yn,c[1]],[a[0],yn,a[1]],[a[0],ys,a[1]],[c[0],ys,c[1]]],riser,null,x);
      polygon(b,[[c[0],ys,c[1]],[a[0],ys,a[1]],[a[0],y,a[1]],[c[0],y,c[1]]],shadow,null,x);
    }
    if (k%2===0) out.push({ring:clip(clip(s.ring,d[0],d[1],-t0),-d[0],-d[1],Math.min(hi,t1+run/n)),y});
  }
  return out.filter(q=>q.ring.length>2);
}
