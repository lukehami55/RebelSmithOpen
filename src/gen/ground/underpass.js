// A street beneath a short bridge. The survey's bare earth often carries the bank straight across a small railway or road bridge, as if the
// street under it ran into a hill: a wall of asphalt up to the girders. Where that is so the street is dug through, on an even grade between
// the two places where the survey has it again. Every tile reads the same few metres round the crossing, so neighbours dig the same.
import {overlaps} from '../../data/geography.js';

const REACH=34,STEP=2,BUMP=3,FALL=2.2,EVEN=.18,SIDE=3;
/** Where two lines cross: distance along the first. */
function meets(a,b) {
  const out=[];
  let s=0;
  for (let i=1;i<a.length;i++) {
    const [ax,az]=a[i-1],ex=a[i][0]-ax,ez=a[i][1]-az,l=Math.hypot(ex,ez);
    for (let k=1;k<b.length;k++) {
      const [bx,bz]=b[k-1],fx=b[k][0]-bx,fz=b[k][1]-bz,den=ex*fz-ez*fx;
      if (Math.abs(den)<1e-9) continue;
      const t=((bx-ax)*fz-(bz-az)*fx)/den,u=((bx-ax)*ez-(bz-az)*ex)/den;
      if (t>=0 && t<=1 && u>=0 && u<=1) out.push(s+t*l);
    }
    s+=l;
  }
  return out;
}
/** The street REACH metres on from a place on it, into the pieces that carry it on past its nodes. -> [[x,z]] from there. */
function onward(edge,s,way,streets) {
  let left=REACH+2*STEP,points=way>0?edge.points:edge.points.toReversed(),skip=way>0?s:edge.points.reduce((t,p,i)=>i?t+Math.hypot(p[0]-edge.points[i-1][0],p[1]-edge.points[i-1][1]):0,0)-s,used=new Set([edge]),out=[];
  while (points && left>0) {
    for (let i=1;i<points.length && left>0;i++) {
      const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
      if (l<1e-6) continue;
      if (skip>=l) {skip-=l;continue;}
      if (!out.length) out.push([ax+(bx-ax)*skip/l,az+(bz-az)*skip/l]);
      const to=Math.min(l,skip+left);
      out.push([ax+(bx-ax)*to/l,az+(bz-az)*to/l]);
      left-=to-skip;skip=0;
    }
    const end=points.at(-1),from=points.at(-2),dx=end[0]-from[0],dz=end[1]-from[1],n=Math.hypot(dx,dz) || 1;
    let best=.8,next=null;
    for (const e of streets) {
      if (used.has(e)) continue;
      for (const list of [e.points,e.points.toReversed()]) {
        if (Math.hypot(list[0][0]-end[0],list[0][1]-end[1])>.6) continue;
        const ex=list[1][0]-list[0][0],ez=list[1][1]-list[0][1],c=(ex*dx+ez*dz)/(n*(Math.hypot(ex,ez) || 1));
        if (c>best) {best=c;next=[e,list];}
      }
    }
    if (!next) break;
    used.add(next[0]);points=next[1];
  }
  return out;
}
const walk=line=>{
  const out=[];
  let s=0,at=0;
  for (let i=1;i<line.length;i++) {
    const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az) || 1e-9;
    for (;at<=s+l;at+=STEP) out.push([ax+(bx-ax)*(at-s)/l,az+(bz-az)*(at-s)/l]);
    s+=l;
  }
  return out;
};
/** The first place outward where the survey is down on the street again, as steps of STEP; -1 where it never is. */
function foot(y,top) {
  for (let i=1;i<y.length-1;i++) if (top-y[i]>=FALL && y[i]-y[i+1]<EVEN*STEP) return i+1;
  return -1;
}

/** streets: the network's edges, over: lines of the bridges, height(x,z): the survey. -> [{line:[[x,z,y]], half}] the cuts to dig */
export function planUnderpasses(edges,over,height) {
  const streets=edges.filter(e=>!e.bridge && !e.tunnel && !e.foot && e.points?.length>1 && e.half>=2),out=[];
  for (const e of streets) for (const line of over) {
    if (!overlaps(e.box,line.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),2)) continue;
    for (const s of meets(e.points,line)) {
      const a=walk(onward(e,s,-1,streets)),b=walk(onward(e,s,1,streets)),ya=a.map(p=>height(p[0],p[1])),yb=b.map(p=>height(p[0],p[1]));
      if (a.length<4 || b.length<4) continue;
      const top=Math.max(...ya.slice(0,4),...yb.slice(0,4)),i=foot(ya,top),j=foot(yb,top);
      if (i<0 || j<0) continue;
      // An even grade from foot to foot; a bank lower than a car is no bridge's.
      const path=[...a.slice(0,i+1).reverse(),...b.slice(1,j+1)],y0=ya[i],y1=yb[j],n=path.length-1,mid=y0+(y1-y0)*i/n;
      if (top-mid<BUMP || Math.abs(y1-y0)>EVEN*STEP*n) continue;
      out.push({half:e.half+(e.curbed?2.6:1.2),line:path.map(([x,z],k)=>[x,z,y0+(y1-y0)*k/n])});
    }
  }
  return out;
}
/** Lowers the lattice itself, so that everything planned on the survey finds the street where it is. */
export function digUnderpasses(cuts,{bounds:[w,n],side,step,heights}) {
  for (const {half,line} of cuts) {
    const m=half+5,xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
    const i0=Math.max(0,Math.ceil((Math.min(...xs)-m-w)/step)),i1=Math.min(side-1,Math.floor((Math.max(...xs)+m-w)/step)),j0=Math.max(0,Math.ceil((Math.min(...zs)-m-n)/step)),j1=Math.min(side-1,Math.floor((Math.max(...zs)+m-n)/step));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const x=w+i*step,z=n+j*step;
      let best=m,y=0;
      for (let k=1;k<line.length;k++) {
        const [ax,az,ay]=line[k-1],[bx,bz,by]=line[k],ex=bx-ax,ez=bz-az,t=((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez || 1);
        if (k===1 && t<0 || k===line.length-1 && t>1) continue;
        const u=Math.max(0,Math.min(1,t)),d=Math.hypot(x-ax-ex*u,z-az-ez*u);
        if (d<best) {best=d;y=ay+(by-ay)*u;}
      }
      if (best>=m) continue;
      const o=j*side+i,most=y+Math.max(0,best-half)*SIDE;
      if (heights[o]>most) heights[o]=most;
    }
  }
}
