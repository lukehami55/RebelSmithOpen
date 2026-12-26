// Geometry helpers for vehicle bodies: an indexed mesh with surface attributes, lofts and
// their place in the painted skin. Pure; no three.
//
// Every vertex carries colour + paint mask (how much the instance paint replaces it)
// and roughness, metalness, light kind.
export const LIGHT={none:0,head:1,tail:2,left:3,right:4,reverse:5,marker:6,beaconA:7,beaconB:8,work:9,stop:10,front:11,box:12,bike:13,
  schoolA:16,schoolB:17,arm:18,armA:19,armB:20}; // a school bus's red lamps, by turns; its stop arm and the two on that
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
  constructor() {this.p=[];this.n=[];this.c=[];this.s=[];this.i=[];this.k=[];this.u=[];}
  get count() {return this.p.length/3;}
  get triangles() {return this.i.length/3;}
  /** skin: {z, y, |x|} on the undressed form, for parts that carry the painted skin. */
  vertex(x,y,z,m,light=0,normal=null,skin=null) {
    this.k.push(...(skin ?? [0,0,-1]));
    this.u.push(-1,-1);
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
    rows.forEach((row,r)=>row.forEach((p,k)=>this.vertex(p[0],p[1],p[2],typeof m==='function'?m(r,k):m,light,null,p.length>3?p.slice(3):null)));
    for (let r=0;r<rows.length-1;r++) for (let k=0;k<(closed?w:w-1);k++) {
      if (skip?.(r,k)) continue;
      const a=start+r*w+k,b=start+r*w+(k+1)%w,c=start+(r+1)*w+(k+1)%w,d=start+(r+1)*w+k;
      if (flip) this.quad(a,d,c,b); else this.quad(a,b,c,d);
    }
    return start;
  }
  /** Area-weighted normals for vertices that have none, welding equal positions within [from,to). */
  smooth(from=0,to=this.count,crease=.35) {
    const faces=[],at=new Map(),P=this.p,key=v=>((Math.round(P[v*3]*5000)+65536)*131072+Math.round(P[v*3+1]*5000)+65536)*131072+Math.round(P[v*3+2]*5000)+65536;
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
      const l=Math.hypot(...sum) || 1,n=sum.map(q=>q/l),tag=((v*121+Math.round(n[0]*60)+60)*121+Math.round(n[1]*60)+60)*121+Math.round(n[2]*60)+60;
      face.v[k]=tag;
      if (!own.has(tag)) own.set(tag,{v,n});
    }
    const taken=new Set(),ids=new Map();
    for (const [tag,{v,n}] of own) {
      if (!taken.has(v)) {taken.add(v);this.n.splice(v*3,3,...n);ids.set(tag,v);}
      else {
        const id=this.vertex(P[v*3],P[v*3+1],P[v*3+2],[this.c[v*4],this.c[v*4+1],this.c[v*4+2],this.c[v*4+3],this.s[v*3],this.s[v*3+1]],this.s[v*3+2],n,this.k.slice(v*3,v*3+3));
        ids.set(tag,id);
      }
    }
    const keep=[];
    for (let t=0;t<this.i.length;t+=3) if (this.i[t]<from || this.i[t]>=to) keep.push(this.i[t],this.i[t+1],this.i[t+2]);
    for (const face of faces) keep.push(...face.v.map(tag=>ids.get(tag)));
    this.i=keep;
  }
  /** Give the triangles from index `from` on their place in the painted skin: each face takes the view it faces. */
  dress(layout,from,uvOf,to=this.i.length,ends=null) {
    const own=new Map(),P=this.p,uv=[0,0];
    for (let t=from;t<to;t+=3) {
      const [a,b,c]=[this.i[t]*3,this.i[t+1]*3,this.i[t+2]*3];
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
      const nx=Math.abs(uy*vz-uz*vy),ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz) || 1;
      // The lip over the grille leans back: up to the grille's head it is still the face, and so behind.
      const end=ends && ny>.42*l && Math.abs(nz)>.15*l && Math.abs(nz)>nx*.6?nz>0?(P[a+1]+P[b+1]+P[c+1]<ends[0]*3?2:-1):P[a+1]+P[b+1]+P[c+1]<ends[1]*3?3:-1:-1;
      const view=end>0?end:Math.abs(nz)>.72*l?nz>0?2:3:ny>.42*l && ny>nx*.8?1:nx>Math.abs(nz)*.75?0:nz>0?2:3;
      for (let k=0;k<3;k++) {
        const v=this.i[t+k],tag=v*4+view;
        let id=own.get(tag);
        if (id===undefined) {
          id=v;
          if (this.k[v*3+2]>=0 && this.u[v*2]>=0) id=this.vertex(P[v*3],P[v*3+1],P[v*3+2],[this.c[v*4],this.c[v*4+1],this.c[v*4+2],this.c[v*4+3],this.s[v*3],this.s[v*3+1]],this.s[v*3+2],this.n.slice(v*3,v*3+3),this.k.slice(v*3,v*3+3));
          uvOf(layout,view,this.k[id*3],this.k[id*3+1],this.k[id*3+2],uv);
          this.u[id*2]=uv[0];this.u[id*2+1]=uv[1];
          own.set(tag,id);
        }
        this.i[t+k]=id;
      }
    }
  }
  /** Drop the vertices no triangle uses. */
  compact() {
    const to=new Int32Array(this.count).fill(-1),o={p:[],n:[],c:[],s:[],k:[],u:[]},wide={p:3,n:3,c:4,s:3,k:3,u:2};
    let n=0;
    this.i=this.i.map(v=>{
      if (to[v]<0) {to[v]=n++;for (const a in o) for (let q=0,w=wide[a];q<w;q++) o[a].push(this[a][v*w+q]);}
      return to[v];
    });
    return Object.assign(this,o);
  }
  append(o,[x,y,z]=[0,0,0],mirror=false) {
    const base=this.count,sx=mirror?-1:1;
    for (let k=0;k<o.count;k++) {
      this.p.push(o.p[k*3]*sx+x,o.p[k*3+1]+y,o.p[k*3+2]+z);
      this.n.push(o.n[k*3]*sx,o.n[k*3+1],o.n[k*3+2]);
    }
    this.c.push(...o.c);this.s.push(...o.s);this.k.push(...o.k);this.u.push(...o.u);
    for (let t=0;t<o.i.length;t+=3) this.i.push(o.i[t]+base,o.i[t+(mirror?2:1)]+base,o.i[t+(mirror?1:2)]+base);
  }
  arrays() {
    return {position:new Float32Array(this.p),normal:Int8Array.from(this.n,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),
      color:Uint8Array.from(this.c,(v,k)=>Math.round(Math.max(0,Math.min(1,k%4===3?v:Math.sqrt(v)))*255)),
      uv:new Float32Array(this.u),surf:Uint8Array.from(this.s,(v,k)=>k%3===2?v:Math.round(Math.max(0,Math.min(1,v))*255)),index:new Uint16Array(this.i)};
  }
}
