// Assemble: generated meshes that must follow an outline or a slope. Worker-safe.
import earcut from 'earcut';
import {PAINT,linear} from './palette.js';
import {samples} from '../../core/line.js';

export const PATTERN={plain:0,boards:1,block:2,vinyl:3,metal:4,stone:5,planks:6,tile:7,timber:8,stucco:9,turf:10,lit:13};
export const COLOURS={galv:linear('#9aa0a2'),black:linear('#1d1f21'),green:linear('#1d3d2d'),white:linear('#dcdad3'),cedar:linear('#8f6d4f'),weathered:linear('#857a6d'),brown:linear('#7d6046'),
  tan:linear('#b8a58a'),block:linear('#a79a88'),brick:linear('#9a705c'),tanbrick:linear('#b2977b'),stucco:linear('#c2ad8d'),timber:linear('#7c6248'),concrete:linear('#9c978c'),coping:linear('#b9b1a1'),tile:linear('#2f7f95'),pool:linear('#86b9c0'),bronze:linear('#463a2e')};
const dim=.62;
for (const k of Object.keys(COLOURS)) COLOURS[k]=COLOURS[k].map(v=>v*dim);
const root=v=>Math.sqrt(Math.max(0,v));

/** Vertex colour meshes for recBuild: position, normal, color (gamma 2), uv metres, aBuild (pattern, fade end). */
/** Index ranges that belong to one destructible thing. */
class Marked {
  mark(id) {
    const at=this.i.length,last=this.open;
    if (last && at>last.start) {
      const prior=this.parts.at(-1);
      if (prior && prior.id===last.id && prior.start+prior.count===last.start) prior.count+=at-last.start;
      else this.parts.push({id:last.id,start:last.start,count:at-last.start});
    }
    this.open=id?{id,start:at}:null;
  }
  ranges() {this.mark(null);return this.parts.length?{parts:this.parts}:{};}
}

export class Build extends Marked {
  constructor(fade=420) {super();Object.assign(this,{fade,p:[],n:[],c:[],t:[],b:[],i:[],parts:[],open:null});}
  get count() {return this.p.length/3;}
  vertex(p,n,c,u,v,pattern,fade=this.fade) {this.p.push(...p);this.n.push(...n);this.c.push(root(c[0]),root(c[1]),root(c[2]));this.t.push(u,v);this.b.push(pattern,fade);return this.count-1;}
  /** Corners counter-clockwise from the front; uv in metres. */
  quad(a,b,c,d,uv,colour,pattern=0,fade=this.fade) {
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const l=Math.hypot(...n) || 1;
    n=n.map(x=>x/l);
    const o=this.count;
    [a,b,c,d].forEach((p,k)=>this.vertex(p,n,colour,uv[k][0],uv[k][1],pattern,fade));
    this.i.push(o,o+1,o+2,o,o+2,o+3);
  }
  /** Upright box from a frame: centre x,z, unit axis (ux,uz), half sizes, y0..y1. */
  box(x,z,ux,uz,hu,hv,y0,y1,colour,pattern=0,{bottom=false,fade=this.fade,top=true}={}) {
    const at=(u,v,y)=>[x+ux*u-uz*v,y,z+uz*u+ux*v],h=y1-y0;
    const side=(u0,v0,u1,v1)=>{const w=Math.hypot(u1-u0,v1-v0);this.quad(at(u0,v0,y0),at(u1,v1,y0),at(u1,v1,y1),at(u0,v0,y1),[[0,0],[w,0],[w,h],[0,h]],colour,pattern,fade);};
    side(-hu,hv,hu,hv);side(hu,hv,hu,-hv);side(hu,-hv,-hu,-hv);side(-hu,-hv,-hu,hv);
    if (top) this.quad(at(-hu,hv,y1),at(hu,hv,y1),at(hu,-hv,y1),at(-hu,-hv,y1),[[0,0],[hu*2,0],[hu*2,hv*2],[0,hv*2]],colour,pattern===1?0:pattern,fade);
    if (bottom) this.quad(at(-hu,-hv,y0),at(hu,-hv,y0),at(hu,hv,y0),at(-hu,hv,y0),[[0,0],[hu*2,0],[hu*2,hv*2],[0,hv*2]],colour,pattern,fade);
  }
  /** Thin upright slab: front, back and top only; bottom too where it overhangs what it sits on (a cap seen from below). */
  slab(x,z,ux,uz,hu,hv,y0,y1,colour,pattern=0,fade=this.fade,s=0,bottom=false,ku=1,kv=1) {
    const at=(u,v,y)=>[x+ux*u-uz*v,y,z+uz*u+ux*v],w=hu*2*ku,h=(y1-y0)*kv;
    this.quad(at(-hu,hv,y0),at(hu,hv,y0),at(hu,hv,y1),at(-hu,hv,y1),[[s,0],[s+w,0],[s+w,h],[s,h]],colour,pattern,fade);
    this.quad(at(hu,-hv,y0),at(-hu,-hv,y0),at(-hu,-hv,y1),at(hu,-hv,y1),[[s+w,0],[s,0],[s,h],[s+w,h]],colour,pattern,fade);
    if (hv>.015) this.quad(at(-hu,hv,y1),at(hu,hv,y1),at(hu,-hv,y1),at(-hu,-hv,y1),[[s,0],[s+w,0],[s+w,hv*2],[s,hv*2]],colour,0,fade);
    if (bottom) this.quad(at(-hu,-hv,y0),at(hu,-hv,y0),at(hu,hv,y0),at(-hu,hv,y0),[[s,0],[s+w,0],[s+w,hv*2],[s,hv*2]],colour,0,fade);
  }
  /** Bar of square section between two 3D points: four faces. */
  bar(a,b,r,colour,pattern=4,fade=this.fade) {
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);
    if (l<1e-4) return;
    const flat=Math.hypot(d[0],d[2])/l;
    const s=flat>.05?[-d[2]/l/flat*r,0,d[0]/l/flat*r]:[r,0,0];
    const t=[(d[1]*s[2]-d[2]*s[1])/l,(d[2]*s[0]-d[0]*s[2])/l,(d[0]*s[1]-d[1]*s[0])/l];
    const c=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([p,q])=>[s[0]*p+t[0]*q,s[1]*p+t[1]*q,s[2]*p+t[2]*q]),o=(p,k)=>[p[0]+c[k][0],p[1]+c[k][1],p[2]+c[k][2]];
    for (let k=0;k<4;k++) {
      const q=(k+1)%4,o0=this.count,m=[c[k][0]+c[q][0],c[k][1]+c[q][1],c[k][2]+c[q][2]],ml=Math.hypot(...m);
      const nk=c[k].map(v=>v/(r*1.414)),nq=c[q].map(v=>v/(r*1.414));
      void ml;
      this.vertex(o(a,k),nk,colour,0,0,pattern,fade);this.vertex(o(a,q),nq,colour,0,r*2,pattern,fade);this.vertex(o(b,q),nq,colour,l,r*2,pattern,fade);this.vertex(o(b,k),nk,colour,l,0,pattern,fade);
      // Face outward whatever the bar's direction.
      const e1=[d[0],d[1],d[2]],e2=[c[q][0]-c[k][0],c[q][1]-c[k][1],c[q][2]-c[k][2]],w=[e2[1]*e1[2]-e2[2]*e1[1],e2[2]*e1[0]-e2[0]*e1[2],e2[0]*e1[1]-e2[1]*e1[0]];
      if (w[0]*m[0]+w[1]*m[1]+w[2]*m[2]>0) this.i.push(o0,o0+1,o0+2,o0,o0+2,o0+3);else this.i.push(o0,o0+2,o0+1,o0,o0+3,o0+2);
    }
  }
  packet(material='recBuild',cast=true) {
    if (!this.i.length) return null;
    const position=new Float32Array(this.p),far=Math.max(...this.fadeValues());
    return {material,position,normal:Int16Array.from(this.n,v=>Math.round(Math.max(-1,Math.min(1,v))*32767)),uv:new Float32Array(this.t),color:Uint8Array.from(this.c,v=>Math.round(Math.min(1,v)*255)),
      index:this.count>65535?new Uint32Array(this.i):new Uint16Array(this.i),extra:{aBuild:{array:new Float32Array(this.b),itemSize:2,normalized:false}},castShadow:cast,receiveShadow:true,lod:'near',fade:[far*.72,far],bounds:boundsOf(position),...this.ranges()};
  }
  fadeValues() {let m=0;for (let k=1;k<this.b.length;k+=2) m=Math.max(m,this.b[k]);return [m || 1e6];}
}

/** Net sheets for recFabric: uv metres, aPattern. Drawn blended. */
export class Fabric extends Marked {
  constructor() {super();Object.assign(this,{p:[],n:[],t:[],k:[],i:[],parts:[],open:null});}
  quad(a,b,c,d,uv,pattern) {
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const l=Math.hypot(...n) || 1,o=this.p.length/3;
    n=n.map(x=>x/l);
    [a,b,c,d].forEach((p,k)=>{this.p.push(...p);this.n.push(...n);this.t.push(...uv[k]);this.k.push(pattern);});
    this.i.push(o,o+1,o+2,o,o+2,o+3);
  }
  packet(fade=360) {
    if (!this.i.length) return null;
    const position=new Float32Array(this.p);
    return {material:'recFabric',position,normal:Int16Array.from(this.n,v=>Math.round(v*32767)),uv:new Float32Array(this.t),color:null,index:new Uint32Array(this.i),
      extra:{aPattern:{array:new Float32Array(this.k),itemSize:1,normalized:false}},castShadow:false,receiveShadow:true,lod:'near',fade:[fade*.72,fade],bounds:boundsOf(position),...this.ranges()};
  }
}

/** Painted lines and marks draped on the ground. Tiles own each piece by its midpoint. */
export class Paint {
  constructor(tile,lift=.012) {Object.assign(this,{tile,lift,p:[],n:[],c:[],t:[],s:[],i:[]});}
  inside(x,z) {const [w,n,e,s]=this.tile.bounds;return x>=w && x<e && z>=n && z<s;}
  vertex(x,z,c,wear,sx=0,sz=0,half=0,thin=0) {
    this.s.push(sx,sz,half);
    const {tile,lift}=this,h=tile.height(x,z),e=.5,nx=tile.height(x-e,z)-tile.height(x+e,z),nz=tile.height(x,z-e)-tile.height(x,z+e),l=Math.hypot(nx,2*e,nz);
    this.p.push(x,h+lift,z);this.n.push(nx/l,2*e/l,nz/l);this.c.push(root(c[0]),root(c[1]),root(c[2]));this.t.push(wear,thin);
    return this.p.length/3-1;
  }
  line({points,width=.05,color='white',wear=0,coarse=false,fine=false,recess=null}) {
    const c=PAINT[color] ?? color,list=points.length>2 && !coarse?points.map((p,i)=>direction(points,i)):samples(points,coarse?6:fine?8:3).map(s=>[s.x,s.z,s.dx,s.dz]);
    const dense=[];
    // Long straight runs need vertices to follow the ground.
    list.forEach((p,i)=>{
      if (i) {const q=list[i-1],l=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.floor(l/3.2);for (let k=1;k<=n;k++) {const t=k/(n+1);dense.push([q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,(p[0]-q[0])/l,(p[1]-q[1])/l]);}}
      dense.push(p);
    });
    // Cut where a tile ends, so each side lies on its own ground and neither reaches over.
    const [bw,bn,be,bs]=this.tile.bounds;
    for (let i=1;i<dense.length;i++) {
      const p=dense[i-1],q=dense[i];
      let t=null;
      for (const [k,e] of [[0,bw],[0,be],[1,bn],[1,bs]]) if ((p[k]-e)*(q[k]-e)<-1e-9) {const s=(e-p[k])/(q[k]-p[k]);if (t===null || s<t) t=s;}
      if (t!==null && t>1e-4 && t<.9999) dense.splice(i,0,[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t,p[3]+(q[3]-p[3])*t,1]);
    }
    for (let i=1;i<dense.length;i++) {
      const a=dense[i-1],b=dense[i];
      if (!this.inside((a[0]+b[0])/2,(a[1]+b[1])/2)) continue;
      const h=width/2,v=[];
      for (const [x,z,dx,dz,m=1] of [a,b]) {
        // Only playground paint uses negative wear. Feet concentrate at the centre.
        const coat=recess?-(wear+.11*Math.max(0,1-Math.hypot(x-recess[0],z-recess[1])/recess[2])):wear;
        for (const o of [-h,h]) v.push(this.vertex(x-dz*o*m,z+dx*o*m,c,coat,-dz,dx,o));
      }
      this.i.push(v[0],v[1],v[2],v[1],v[3],v[2]);
    }
  }
  shape(points,color='white',wear=0) {
    const c=PAINT[color] ?? color,mx=points.reduce((s,p)=>s+p[0],0)/points.length,mz=points.reduce((s,p)=>s+p[1],0)/points.length;
    if (!this.inside(mx,mz)) return;
    const v=points.map(([x,z])=>this.vertex(x,z,c,wear)),tri=earcut(points.flat());
    // Wide ones are cut up to lie on their ground, where a plain triangle would dive under a crowned field.
    const mids=new Map(),list=Array.from({length:tri.length/3},(_,k)=>[0,1,2].map(j=>tri[k*3+j]));
    points=points.slice();
    for (let k=0;k<list.length;) {
      const t=list[k],d=t.map((a,j)=>{const p=points[a],q=points[t[(j+1)%3]];return Math.hypot(p[0]-q[0],p[1]-q[1]);}),j=d.indexOf(Math.max(...d));
      if (d[j]<5 || list.length>4000) {k++;continue;}
      const a=t[j],b=t[(j+1)%3],e=t[(j+2)%3],key=a<b?`${a},${b}`:`${b},${a}`;
      let m=mids.get(key);
      if (m===undefined) {const p=[(points[a][0]+points[b][0])/2,(points[a][1]+points[b][1])/2];m=points.push(p)-1;v.push(this.vertex(...p,c,wear));mids.set(key,m);}
      list[k]=[a,m,e];list.push([m,b,e]);
    }
    for (const [i,j,k] of list) {
      const a=points[i],b=points[j],d=points[k],cross=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
      if (cross<0) this.i.push(v[i],v[j],v[k]);else this.i.push(v[i],v[k],v[j]);
    }
  }
  /** A soft-edged patch of trodden ground. */
  worn({x,z,ux,uz,ru,rv,strength,color='soil',compact=false}) {
    if (!this.inside(x,z)) return;
    // Shoe marks are under a metre wide. A soft edge needs only ten
    // sides there, and only one ring in a faint trail.
    const n=compact?10:18,c=PAINT[color] ?? color,rings=compact?(strength<.25?[1]:[.4,1]):[.35,.7,1],ids=[[this.vertex(x,z,c,0,0,0,0,1-strength)]];
    for (const r of rings) ids.push(Array.from({length:n},(_,k)=>{
      const a=k/n*Math.PI*2,wob=1+.13*Math.sin(a*3+x)+.09*Math.sin(a*5+z),u=Math.cos(a)*ru*r*wob,v=Math.sin(a)*rv*r*wob;
      return this.vertex(x+ux*u-uz*v,z+uz*u+ux*v,c,0,0,0,0,1-strength*(r<.5?.95:r<.9?.55:0));
    }));
    for (let k=0;k<n;k++) {
      const q=(k+1)%n;
      this.i.push(ids[0][0],ids[1][q],ids[1][k]);
      for (let r=1;r<rings.length;r++) this.i.push(ids[r][k],ids[r][q],ids[r+1][k],ids[r][q],ids[r+1][q],ids[r+1][k]);
    }
  }
  add(item) {if (item.worn) this.worn(item.worn);else if (item.shape) this.shape(item.shape,item.color,item.wear ?? 0);else this.line(item);}
  packet() {
    if (!this.i.length) return null;
    const position=new Float32Array(this.p);
    return {material:'recPaint',position,normal:Int16Array.from(this.n,v=>Math.round(v*32767)),uv:new Float32Array(this.t),color:Uint8Array.from(this.c,v=>Math.round(Math.min(1,v)*255)),
      index:new Uint32Array(this.i),extra:{aSide:{array:new Float32Array(this.s),itemSize:3,normalized:false}},castShadow:false,receiveShadow:true,lod:'all',bounds:boundsOf(position)};
  }
}
// Vertex with a mitred direction: [x,z,dx,dz,miter].
function direction(points,i) {
  const n=points.length,closed=Math.hypot(points[0][0]-points[n-1][0],points[0][1]-points[n-1][1])<.01;
  const p=points[i],a=points[i>0?i-1:closed?n-2:0],b=points[i<n-1?i+1:closed?1:n-1];
  const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);
  const x=lu>1e-6?[u[0]/lu,u[1]/lu]:[v[0]/lv,v[1]/lv],y=lv>1e-6?[v[0]/lv,v[1]/lv]:x;
  let dx=x[0]+y[0],dz=x[1]+y[1];
  const l=Math.hypot(dx,dz);
  if (l<1e-3) return [p[0],p[1],x[0],x[1],1];
  dx/=l;dz/=l;
  return [p[0],p[1],dx,dz,Math.min(2,1/Math.max(.4,dx*x[0]+dz*x[1]))];
}

export function boundsOf(position) {
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {b[a]=Math.min(b[a],position[k+a]);b[a+3]=Math.max(b[a+3],position[k+a]);}
  return b;
}
