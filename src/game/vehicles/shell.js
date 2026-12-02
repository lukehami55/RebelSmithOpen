// Geometry helpers for vehicle bodies: an indexed mesh with surface attributes, lofts,
// and patches projected onto a finished shell. Pure; no three.
//
// Every vertex carries colour + paint mask (how much the instance paint replaces it)
// and roughness, metalness, light kind.
export const LIGHT={none:0,head:1,tail:2,left:3,right:4,reverse:5};
export const M={ // [r,g,b, paint, roughness, metalness]  linear colour
  paint:[1,1,1,1,.36,.22],
  glass:[.012,.016,.02,0,.07,.1],
  black:[.016,.016,.017,0,.62,0],
  gloss:[.01,.01,.011,0,.25,.05],
  rubber:[.018,.018,.019,0,.88,0],
  chrome:[.62,.64,.66,0,.2,.95],
  alloy:[.3,.31,.33,0,.42,.7],
  dark:[.03,.031,.033,0,.5,.4],
  under:[.008,.008,.009,0,.95,0],
  lamp:[.78,.8,.82,0,.12,.35],
  lampDark:[.05,.052,.055,0,.15,.3],
  red:[.3,.008,.01,0,.2,.05],
  amber:[.62,.2,.02,0,.22,.05],
  white:[.72,.72,.7,0,.3,.05],
  plate:[.6,.62,.64,0,.5,.1],
  bed:[.02,.02,.021,0,.85,0],
  boxWhite:[.78,.79,.8,0,.5,.05],
};

export class Shell {
  constructor() {this.p=[];this.n=[];this.c=[];this.s=[];this.i=[];}
  get count() {return this.p.length/3;}
  get triangles() {return this.i.length/3;}
  vertex(x,y,z,m,light=0,normal=null) {
    this.p.push(x,y,z);
    this.n.push(...(normal ?? [0,0,0]));
    this.c.push(m[0],m[1],m[2],m[3]);
    this.s.push(m[4],m[5],light);
    return this.count-1;
  }
  tri(a,b,c) {if (a!==b && b!==c && a!==c) this.i.push(a,b,c);}
  quad(a,b,c,d) {this.tri(a,b,c);this.tri(a,c,d);}
  /** Flat face from corner points, counter-clockwise from outside. */
  face(points,m,light=0) {
    const [a,b,c]=points,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const l=Math.hypot(...n) || 1;
    n=n.map(q=>q/l);
    const ids=points.map(p=>this.vertex(p[0],p[1],p[2],m,light,n));
    for (let k=1;k<ids.length-1;k++) this.tri(ids[0],ids[k],ids[k+1]);
  }
  /** Axis box with bevelled-looking flat faces; r shrinks the top. */
  box(x0,y0,z0,x1,y1,z1,m,light=0,skip='') {
    const f=(tag,pts)=>{if (!skip.includes(tag)) this.face(pts,m,light);};
    f('x',[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]);
    f('X',[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]]);
    f('y',[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]);
    f('Y',[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]]);
    f('z',[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]]);
    f('Z',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]);
  }
  /** Grid of rows of points; smooth inside, wound so (row+1)x(col+1) faces out. */
  grid(rows,m,{closed=false,flip=false,light=0,skip=null}={}) {
    const start=this.count,w=rows[0].length;
    rows.forEach((row,r)=>row.forEach((p,k)=>this.vertex(p[0],p[1],p[2],typeof m==='function'?m(r,k):m,light)));
    for (let r=0;r<rows.length-1;r++) for (let k=0;k<(closed?w:w-1);k++) {
      if (skip?.(r,k)) continue;
      const a=start+r*w+k,b=start+r*w+(k+1)%w,c=start+(r+1)*w+(k+1)%w,d=start+(r+1)*w+k;
      if (flip) this.quad(a,d,c,b); else this.quad(a,b,c,d);
    }
    return start;
  }
  /** Area-weighted normals for vertices that have none, welding equal positions within [from,to). */
  smooth(from=0,to=this.count,crease=.35) {
    const faces=[],at=new Map(),P=this.p,key=v=>`${Math.round(P[v*3]*5000)},${Math.round(P[v*3+1]*5000)},${Math.round(P[v*3+2]*5000)}`;
    for (let t=0;t<this.i.length;t+=3) {
      const [a,b,c]=[this.i[t],this.i[t+1],this.i[t+2]];
      if (a<from || a>=to) continue;
      const ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2];
      const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...n);
      if (l<1e-10) continue;
      const face={n,u:n.map(q=>q/l),v:[a,b,c]};
      faces.push(face);
      for (const v of face.v) {const k=key(v);if (!at.has(k)) at.set(k,[]);at.get(k).push(face);}
    }
    // Split a vertex whose faces disagree beyond the crease angle.
    const own=new Map();
    for (const face of faces) for (let k=0;k<3;k++) {
      const v=face.v[k],sum=[0,0,0];
      for (const o of at.get(key(v))) if (o.u[0]*face.u[0]+o.u[1]*face.u[1]+o.u[2]*face.u[2]>crease) for (let q=0;q<3;q++) sum[q]+=o.n[q];
      const l=Math.hypot(...sum) || 1,n=sum.map(q=>q/l),tag=`${v}|${n.map(q=>Math.round(q*60)).join()}`;
      face.v[k]=tag;
      if (!own.has(tag)) own.set(tag,{v,n});
    }
    const taken=new Set(),ids=new Map();
    for (const [tag,{v,n}] of own) {
      if (!taken.has(v)) {taken.add(v);this.n.splice(v*3,3,...n);ids.set(tag,v);}
      else {
        const id=this.vertex(P[v*3],P[v*3+1],P[v*3+2],[this.c[v*4],this.c[v*4+1],this.c[v*4+2],this.c[v*4+3],this.s[v*3],this.s[v*3+1]],this.s[v*3+2],n);
        ids.set(tag,id);
      }
    }
    const keep=[];
    for (let t=0;t<this.i.length;t+=3) if (this.i[t]<from || this.i[t]>=to) keep.push(this.i[t],this.i[t+1],this.i[t+2]);
    for (const face of faces) keep.push(...face.v.map(tag=>ids.get(tag)));
    this.i=keep;
  }
  /** First hit of a ray with triangles [0,limit): {t,n} or null. */
  ray(o,d,limit=this.i.length) {
    let best=Infinity,hit=null;
    const P=this.p,I=this.i;
    for (let t=0;t<limit;t+=3) {
      const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const e1x=P[b]-P[a],e1y=P[b+1]-P[a+1],e1z=P[b+2]-P[a+2],e2x=P[c]-P[a],e2y=P[c+1]-P[a+1],e2z=P[c+2]-P[a+2];
      const hx=d[1]*e2z-d[2]*e2y,hy=d[2]*e2x-d[0]*e2z,hz=d[0]*e2y-d[1]*e2x,det=e1x*hx+e1y*hy+e1z*hz;
      if (det<1e-9) continue; // front faces only
      const f=1/det,sx=o[0]-P[a],sy=o[1]-P[a+1],sz=o[2]-P[a+2],u=f*(sx*hx+sy*hy+sz*hz);
      if (u<-1e-6 || u>1+1e-6) continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(d[0]*qx+d[1]*qy+d[2]*qz);
      if (v<-1e-6 || u+v>1+1e-6) continue;
      const tt=f*(e2x*qx+e2y*qy+e2z*qz);
      if (tt>1e-5 && tt<best) {
        best=tt;
        const w=1-u-v,n=[0,1,2].map(k=>this.n[a+k]*w+this.n[b+k]*u+this.n[c+k]*v),l=Math.hypot(...n) || 1;
        hit={t:tt,n:n.map(q=>q/l)};
      }
    }
    return hit;
  }
  /**
   * Lay a four-cornered patch on the shell. Corners are 2-D in the projection plane:
   *   'f' / 'r' front and rear: [x,y]     'l' / 's' left (+x) and right (-x) side: [z,y]   't' top: [x,z]
   * given counter-clockwise as seen from that side's outside for 'f','l'; mirrored ones are fixed up here.
   */
  patch(side,corners,m,{nu=4,nv=2,lift=.004,light=0,limit=this.i.length}={}) {
    const far=12,rows=[];
    const cast=(a,b)=>{
      const [o,d]=side==='f'?[[a,b,far],[0,0,-1]]:side==='r'?[[a,b,-far],[0,0,1]]:side==='l'?[[far,b,a],[-1,0,0]]:side==='s'?[[-far,b,a],[1,0,0]]:[[a,far,b],[0,-1,0]];
      const h=this.ray(o,d,limit);
      return h && {p:[0,1,2].map(k=>o[k]+d[k]*h.t+h.n[k]*lift),n:h.n};
    };
    for (let j=0;j<=nv;j++) {
      const row=[];
      for (let i=0;i<=nu;i++) {
        const u=i/nu,v=j/nv,at=k=>(corners[0][k]*(1-u)+corners[1][k]*u)*(1-v)+(corners[3][k]*(1-u)+corners[2][k]*u)*v;
        row.push(cast(at(0),at(1)));
      }
      rows.push(row);
    }
    const ids=rows.map(row=>row.map(h=>h?this.vertex(...h.p,m,light,h.n):-1));
    for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
      const q=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];
      if (q.some(v=>v<0)) continue;
      // Wind toward the stored normals whichever way the corners ran.
      const P=this.p,[a,b,c]=[q[0]*3,q[1]*3,q[2]*3];
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
      const dot=(uy*vz-uz*vy)*this.n[a]+(uz*vx-ux*vz)*this.n[a+1]+(ux*vy-uy*vx)*this.n[a+2];
      if (dot>=0) this.quad(...q); else this.quad(q[0],q[3],q[2],q[1]);
    }
  }
  /** The same patch on both sides of the car (side patches) or mirrored in x (front, rear, top). */
  both(side,corners,m,opts={}) {
    if (side==='l') {this.patch('l',corners,m,opts);this.patch('s',corners,m,{...opts,light:opts.lightRight ?? opts.light});}
    else {this.patch(side,corners,m,opts);this.patch(side,corners.map(([x,y])=>[-x,y]),m,{...opts,light:opts.lightRight ?? opts.light});}
  }
  /** A thin line patch between 2-D points. */
  line(side,a,b,width,m,opts={}) {
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy) || 1,nx=-dy/l*width/2,ny=dx/l*width/2;
    const q=[[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny],[a[0]+nx,a[1]+ny]];
    const n=Math.max(1,Math.ceil(l/.28));
    (side==='l'?this.both:this.patch).call(this,side,q,m,{nu:n,nv:1,lift:.003,...opts});
  }
  append(o,[x,y,z]=[0,0,0],mirror=false) {
    const base=this.count,sx=mirror?-1:1;
    for (let k=0;k<o.count;k++) {
      this.p.push(o.p[k*3]*sx+x,o.p[k*3+1]+y,o.p[k*3+2]+z);
      this.n.push(o.n[k*3]*sx,o.n[k*3+1],o.n[k*3+2]);
    }
    this.c.push(...o.c);this.s.push(...o.s);
    for (let t=0;t<o.i.length;t+=3) this.i.push(o.i[t]+base,o.i[t+(mirror?2:1)]+base,o.i[t+(mirror?1:2)]+base);
  }
  arrays() {
    return {position:new Float32Array(this.p),normal:Int8Array.from(this.n,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),
      color:Uint8Array.from(this.c,(v,k)=>Math.round(Math.max(0,Math.min(1,k%4===3?v:Math.sqrt(v)))*255)),
      surf:Uint8Array.from(this.s,(v,k)=>k%3===2?v:Math.round(Math.max(0,Math.min(1,v))*255)),index:new Uint16Array(this.i)};
  }
}

/** Piecewise-linear lookup in [[x,y]...] sorted by ascending x, smoothed at the knots. */
export function curve(points,x) {
  if (x<=points[0][0]) return points[0][1];
  for (let i=1;i<points.length;i++) if (x<=points[i][0]) {
    const [x0,y0]=points[i-1],[x1,y1]=points[i];
    const t=(x-x0)/(x1-x0),m0=i>1?(y1-points[i-2][1])/(x1-points[i-2][0])*(x1-x0):y1-y0,m1=i<points.length-1?(points[i+1][1]-y0)/(points[i+1][0]-x0)*(x1-x0):y1-y0;
    const soft=.6,a=m0*soft+(y1-y0)*(1-soft),b=m1*soft+(y1-y0)*(1-soft),t2=t*t,t3=t2*t;
    return y0*(2*t3-3*t2+1)+a*(t3-2*t2+t)+y1*(-2*t3+3*t2)+b*(t3-t2);
  }
  return points.at(-1)[1];
}
