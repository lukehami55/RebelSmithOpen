// In mapped lots a set of concentric aisles can locate the rows even on
// pale, empty concrete. Fit one centre to a sustained bend, then require
// other service ways at the spacing of complete parking modules.
import {curvedStretches} from './arcs.js';
import {onBend} from './stalls.js';
import {insideAny} from './grid.js';

const cache=new WeakMap(),TAU=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function circle(points) {
  let x=0,z=0;
  for (const [a,b] of points) {x+=a;z+=b;}
  x/=points.length;z/=points.length;
  let xx=0,xz=0,zz=0,bx=0,bz=0;
  for (const [a,b] of points) {
    const u=a-x,v=b-z,y=(u*u+v*v)/2;
    xx+=u*u;xz+=u*v;zz+=v*v;bx+=u*y;bz+=v*y;
  }
  const det=xx*zz-xz*xz;
  if (det<1) return null;
  x+=(bx*zz-bz*xz)/det;z+=(bz*xx-bx*xz)/det;
  const radii=points.map(([a,b])=>Math.hypot(a-x,b-z));
  const r=radii.reduce((s,r)=>s+r,0)/points.length;
  if (r<28 || r>210 || radii.some(v=>Math.abs(v-r)>2)) return null;
  return {x,z,r};
}

export function concentric(lot,roads) {
  let best=null;
  const [w,n,e,s]=lot.box;
  const drives=roads.filter(r=>r.cls==='service' && !r.bridge && !r.tunnel && r.box &&
    r.box[2]>=w-8 && r.box[3]>=n-8 && r.box[0]<=e+8 && r.box[1]<=s+8);
  for (const drive of drives) for (const q of curvedStretches(drive.points)) {
    if (q.length<45 || Math.abs(q.turn)<.65 || q.points.length<6) continue;
    const C=circle(q.points);
    if (!C) continue;
    const {x,z,r}=C,mid=q.points[q.points.length>>1],origin=Math.atan2(mid[1]-z,mid[0]-x);
    const groups=new Map();
    for (const a of drives) for (let i=1;i<a.points.length;i++) {
      const p=a.points[i-1],b=a.points[i],u=p[0]-x,v=p.at(-1)-z,m=b[0]-x,h=b.at(-1)-z;
      const len=Math.hypot(u-m,v-h),ra=Math.hypot(u,v),rb=Math.hypot(m,h),radius=(ra+rb)/2;
      if (len<2 || Math.abs(ra-rb)>.3*len || !insideAny(lot.polys,x+(u+m)/2,z+(v+h)/2)) continue;
      const k=Math.round((radius-r)/18.5);
      if (Math.abs(k)>4 || Math.abs(radius-r-k*18.5)>3) continue;
      const t=wrap(Math.atan2(v,u)-origin),end=t+wrap(Math.atan2(h,m)-origin-t);
      if (Math.abs(t)>2.4) continue;
      let g=groups.get(k);
      if (!g) groups.set(k,g={lo:Infinity,hi:-Infinity,sum:0,l:0});
      g.lo=Math.min(g.lo,t,end);g.hi=Math.max(g.hi,t,end);g.l+=len;g.sum+=radius*len;
    }
    const modules=[];
    for (const [k,a] of groups) {
      const b=groups.get(k+1);
      if (!b || Math.min(a.l,b.l)<20) continue;
      const lo=Math.max(a.lo,b.lo),hi=Math.min(a.hi,b.hi),inner=a.sum/a.l,outer=b.sum/b.l;
      if (outer-inner<16.3 || outer-inner>21.5 || (hi-lo)*inner<18) continue;
      modules.push({lo,hi,inner,outer});
    }
    const score=modules.reduce((s,m)=>s+(m.hi-m.lo)*m.inner,0);
    if (modules.length>=2 && (!best || best.score<score)) best={C,origin,modules,score};
  }
  return best;
}

// A divider on one side of the spine continues onto the other. Measure
// pitch at the spine, then use the same angular interval on both sides.
function moduleRows(bend,mod,photo,lot) {
  const {C,origin}=bend,{inner,outer,lo,hi,single}=mod;
  const radius=(inner+outer)/2,depth=5.5;
  const rgb=[0,0,0],columns=[],values=[],greens=[];
  const read=(c,s,r)=>{
    const p=photo.color(C.x+c*r,C.z+s*r,rgb);
    return p?(p[0]+p[1]+p[2])/3:NaN;
  };
  for (let t=lo*radius-8;t<hi*radius+8;t+=.25) {
    const angle=origin+t/radius,c=Math.cos(angle),s=Math.sin(angle);
    const col={t,c,s,light:[],green:[]};
    for (let j=-14;j<=14;j++) {
      const r=radius+j*.5,L=read(c,s,r),n=photo.ndvi(C.x+c*r,C.z+s*r);
      col.light.push(L);col.green.push(n);
      if ((!single || single*j<0) && j%4===0 && isFinite(L) && n!=null) {values.push(L);greens.push(n);}
    }
    columns.push(col);
  }
  if (values.length<100) return [];
  values.sort((a,b)=>a-b);greens.sort((a,b)=>a-b);
  const base=values[values.length>>1],green=greens[Math.floor(greens.length*.3)]+.16;
  // Find the shared painted spine within the strip the two lanes allow.
  let peak=0,centre=14;
  for (let j=10;j<=18;j++) {
    let score=0;
    for (const {light:p} of columns) {
      const ridge=p[j]-(p[j-2]+p[j+2])/2;
      if (isFinite(ridge) && Math.abs(p[j]-base)<35) score+=Math.max(-12,Math.min(12,ridge));
    }
    if (score>peak) {peak=score;centre=j;}
  }
  if (single) centre=14;
  else if (peak<columns.length*1.2) return [];
  const spine=radius+(centre-14)*.5;
  for (let i=3;i<columns.length-3;i++) {
    const col=columns[i],a=columns[i-3].light,b=columns[i+3].light;
    let sum=0,plant=0;
    for (const side of single?[-single]:[-1,1]) for (let d=2;d<=10;d+=2) {
      const j=centre+side*d,p=col.light[j];
      if (!isFinite(p) || col.green[j]>green) {plant++;continue;}
      if (isFinite(a[j]+b[j]) && Math.abs(p-base)<32 && Math.abs(a[j]-base)<32 && Math.abs(b[j]-base)<32)
        sum+=Math.max(-15,Math.min(15,p-(a[j]+b[j])/2));
    }
    const at=spine-(single || 0)*depth/2;
    col.on=plant<(single?2:4) && insideAny(lot.polys,C.x+at*col.c,C.z+at*col.s);
    col.signal=sum/(single?5:10);
  }
  const rows=[];
  for (let i=0;i<columns.length;i++) {
    if (!columns[i].on) continue;
    const start=i;
    while (columns[i+1]?.on) i++;
    if (i-start<32) continue;
    let best=null;
    for (let pitch=2.52;pitch<=3.09;pitch+=.01) {
      const k=TAU/pitch*spine/radius;
      let x=0,z=0;
      for (let j=start;j<=i;j++) {
        const {t,signal}=columns[j];
        x+=signal*Math.cos(t*k);z+=signal*Math.sin(t*k);
      }
      const score=Math.hypot(x,z)/(i-start+1)/(1+Math.abs(pitch-2.74));
      if (!best || score>best.score) best={score,pitch,phase:Math.atan2(z,x)/k,step:TAU/k};
    }
    const {score,pitch,phase,step}=best;
    if (score<(single ? .8 : .55)) continue;
    // Allow for one blurred sample at a kerb. A third of a bay on
    // planting, even at the end of a clear sequence, is too much.
    const first=Math.ceil((columns[start].t-phase)/step-.12),last=Math.floor((columns[i].t-phase)/step+.12);
    if (last-first<3) continue;
    for (const head of single?[single]:[-1,1]) {
      const r=spine-head*depth/2,stalls=[];
      for (let k=first;k<last;k++) {
        const angle=origin+(phase+(k+.5)*step)/radius,c=Math.cos(angle),s=Math.sin(angle);
        stalls.push(onBend({x:C.x+c*r,z:C.z+s*r,ux:-s,uz:c,fx:c*head,fz:s*head,k,
          pitch:pitch*r/spine,depth,support:true,paired:!single},head/r));
      }
      rows.push({head,score,stalls});
    }
  }
  return rows;
}

export function mappedBend(grid,lot,roads,imagery) {
  if (!lot.mapped || !imagery?.ndvi || grid.alpha<1.56) return null;
  if (cache.has(grid)) return cache.get(grid);
  const bend=concentric(lot,roads);
  let family=null;
  if (bend) {
    const {C,origin}=bend,rows=[],fitted=[];
    for (const m of bend.modules) {
      const found=moduleRows(bend,m,imagery,lot);
      if (found.length) {rows.push(...found);fitted.push(m);}
    }
    if (fitted.length>=2) for (const single of [-1,1]) {
      const m=fitted.reduce((a,b)=>single*(b.inner-a.inner)>0?b:a);
      const front=single>0?m.outer:m.inner,back=front+single*18;
      const edge={inner:Math.min(front,back),outer:Math.max(front,back),lo:m.lo,hi:m.hi,single};
      const found=moduleRows(bend,edge,imagery,lot);
      if (found.length) {rows.push(...found);fitted.push(edge);}
    }
    if (rows.length>=4) family={C,key:lot.key+'|bend',rows,covers(x,z) {
      const angle=wrap(Math.atan2(z-C.z,x-C.x)-origin),r=Math.hypot(x-C.x,z-C.z);
      return fitted.some(m=>r>=m.inner && r<=m.outer && angle>=m.lo-6/r && angle<=m.hi+6/r);
    }};
  }
  cache.set(grid,family);
  return family;
}
