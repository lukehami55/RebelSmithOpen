// A body for every placed piece whose kit gave it none: upright boxes read off the piece as it is drawn. One rule for
// all kits, also kits that do not exist yet. Pure.
import {discOverlap,insideRing} from '../physics/shapes.js';

const STRIDE=12;
// A person is met between the shin and the crown; what is lower is stepped over or on, what is higher is walked under.
const LOW=.2,HIGH=2.1,MOST=7;

/**
 * Boxes [x0,z0,x1,z1,y0,y1] of a piece in its own space. shape: {p:Float32Array of triangles, box, count}.
 * What stands between LOW and HIGH over the piece's foot is rastered in plan; each connected blot becomes one box, or
 * several where a box would fill much that is empty.
 */
export function boxesOf(shape) {
  if (shape.boxes) return shape.boxes;
  const {p,box:[X0,,Z0,X1,Y1,Z1],count}=shape,base=0,w=X1-X0,d=Z1-Z0,out=[];
  if (Y1-base<LOW) return shape.boxes=out;
  const cell=Math.max(.06,Math.max(w,d)/36),cols=Math.max(1,Math.ceil(w/cell)),rows=Math.max(1,Math.ceil(d/cell)),lo=new Float32Array(cols*rows).fill(Infinity),hi=new Float32Array(cols*rows).fill(-Infinity);
  const mark=(x,y,z)=>{
    const c=Math.max(0,Math.min(cols-1,Math.floor((x-X0)/cell))),r=Math.max(0,Math.min(rows-1,Math.floor((z-Z0)/cell))),o=r*cols+c;
    if (y<lo[o]) lo[o]=y;
    if (y>hi[o]) hi[o]=y;
  };
  for (let t=0;t<count;t++) {
    const q=t*9,ax=p[q],ay=p[q+1],az=p[q+2],ux=p[q+3]-ax,uy=p[q+4]-ay,uz=p[q+5]-az,vx=p[q+6]-ax,vy=p[q+7]-ay,vz=p[q+8]-az;
    if (Math.max(ay,ay+uy,ay+vy)<base+LOW*.6) continue;
    const n=Math.min(40,Math.ceil(Math.max(Math.hypot(ux,uz),Math.hypot(vx,vz),Math.hypot(vx-ux,vz-uz),Math.hypot(uy,vy)*.4)/cell)+1);
    for (let i=0;i<=n;i++) for (let j=0;j<=n-i;j++) mark(ax+ux*i/n+vx*j/n,ay+uy*i/n+vy*j/n,az+uz*i/n+vz*j/n);
  }
  const solid=o=>hi[o]>=base+LOW && lo[o]<base+HIGH;
  const seen=new Uint8Array(cols*rows);
  for (let s=0;s<seen.length;s++) {
    if (seen[s] || !solid(s)) continue;
    const blot=[s];
    seen[s]=1;
    for (let k=0;k<blot.length;k++) {
      const o=blot[k],c=o%cols,r=(o-c)/cols;
      for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {
        const a=c+i,b=r+j;
        if (a<0 || b<0 || a>=cols || b>=rows) continue;
        const q=b*cols+a;
        if (!seen[q] && solid(q)) {seen[q]=1;blot.push(q);}
      }
    }
    split(blot,out,0);
  }
  function split(blot,list,depth) {
    let c0=Infinity,c1=-1,r0=Infinity,r1=-1,y0=Infinity,y1=-Infinity;
    for (const o of blot) {const c=o%cols,r=(o-c)/cols;c0=Math.min(c0,c);c1=Math.max(c1,c);r0=Math.min(r0,r);r1=Math.max(r1,r);y0=Math.min(y0,lo[o]);y1=Math.max(y1,hi[o]);}
    const W=c1-c0+1,H=r1-r0+1;
    // Only the rim of a closed thing is marked: what it encloses counts as filled, seen from outside along rows and columns.
    let filled=0;
    const row=Array.from({length:H},()=>[Infinity,-1]),col=Array.from({length:W},()=>[Infinity,-1]);
    for (const o of blot) {const c=o%cols-c0,r=(o-o%cols)/cols-r0;row[r][0]=Math.min(row[r][0],c);row[r][1]=Math.max(row[r][1],c);col[c][0]=Math.min(col[c][0],r);col[c][1]=Math.max(col[c][1],r);}
    for (let r=0;r<H;r++) for (let c=0;c<W;c++) if (c>=row[r][0] && c<=row[r][1] && r>=col[c][0] && r<=col[c][1]) filled++;
    if (depth<3 && filled<W*H*.62 && W*H>6 && list.length<MOST) {
      const long=W>=H,m=long?c0+(W>>1):r0+(H>>1),a=[],b=[];
      for (const o of blot) {const c=o%cols,r=(o-c)/cols;((long?c:r)<m?a:b).push(o);}
      if (a.length && b.length) {split(a,list,depth+1);split(b,list,depth+1);return;}
    }
    if (y1-Math.max(y0,base)<.1) return;
    list.push([X0+c0*cell,Z0+r0*cell,Math.min(X1,X0+(c1+1)*cell),Math.min(Z1,Z0+(r1+1)*cell),y0,y1]);
  }
  return shape.boxes=out;
}

/** The body of one box of an instance: it goes when the piece goes. */
class Standin {
  constructor(kind,data,o,ring,y0,y1) {
    Object.assign(this,{type:'prism',kind,ring,y0,y1,instance:{kind},standin:true,data,o,away:false});
  }
  get gone() {const d=this.data,o=this.o;return this.away || !this.leaning && !(d[o+4] || d[o+5] || d[o+6]);}
  set gone(v) {this.away=Boolean(v);}
}

const flat={depth:0,nx:0,nz:0,px:0,pz:0};
/** Bodies for the rows of one packet that no collider of `near(x,z,r)` already stands for. */
export function standIns(packet,shape,near,from=0,to=packet.count) {
  const boxes=boxesOf(shape),out=[],{data:d,kind}=packet;
  if (!boxes.length) return out;
  for (let k=from;k<to;k++) {
    const o=k*STRIDE,sx=d[o+4],sy=d[o+5],sz=d[o+6];
    if (!sx && !sy && !sz) continue;
    const c=Math.cos(d[o+3]),s=Math.sin(d[o+3]),stretch=shape.stretch?Math.max(1,Math.abs(d[o+7])):1;
    for (const [x0,z0,x1,z1,y0,y1] of boxes) {
      const at=(a,b)=>{const lx=a*sx*stretch,lz=b*sz;return [d[o]+lx*c+lz*s,d[o+2]-lx*s+lz*c];},Y0=d[o+1]+Math.min(y0*sy,y1*sy),Y1=d[o+1]+Math.max(y0*sy,y1*sy);
      if (Y1-Y0<.1) continue;
      const ring=[at(x0,z0),at(x1,z0),at(x1,z1),at(x0,z1)],[mx,mz]=at((x0+x1)/2,(z0+z1)/2);
      let held=0;
      for (const [u,v] of [[.5,.5],[.15,.15],[.85,.15],[.85,.85],[.15,.85]]) {
        const [px,pz]=at(x0+(x1-x0)*u,z0+(z1-z0)*v);
        for (const q of near(px,pz,.3)) {
          if (q.y1<Y0+Math.min(.5,(Y1-Y0)*.4) || q.y0>Y1-.1 || q.kind==='car') continue;
          if (q.type==='cylinder'?(px-q.x)**2+(pz-q.z)**2<(q.r+.03)**2:insideRing(q.ring,px,pz) || q.instance?.kind===kind && discOverlap(q,px,pz,.03,flat)) {held++;break;}
        }
      }
      if (held<5) out.push(new Standin(kind,d,o,ring,Y0,Y1));
    }
  }
  return out;
}
