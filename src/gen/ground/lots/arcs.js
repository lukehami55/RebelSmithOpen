// Curved rows: a lot whose rows bend round a common centre (a lot laid along a curving street), as concentric arcs. A family
// is read from world-fixed inputs only: a mapped drive that curves says where to look, and the photograph's aligned 512 m
// blocks (data/imagery.js) say where the parked cars stand. Every tile within 20 m of the drive holds those blocks
// (data/tile-source.js loads the blocks under every service drive near its window), reads the same pixels over the same
// ground and so plans the same rows: a lot that crosses a tile's edge is planned alike on both sides of it, and no tile's
// own reading of the paving (its outline of the lot, its LiDAR) enters the plan.
import {driveImage,fitRows,rowRead} from './row-fit.js';
import {DEPTH} from './grid.js';
import {onBend} from './stalls.js';
import {extendShade,innerStrip,outerPitch,turnBanks} from './arc-ends.js';

const DEG=Math.PI/180,STEP=1.5,REACH=45,NEAR=20,MODULE={A:7.3,D:DEPTH};
const wrap=a=>{while (a>Math.PI) a-=2*Math.PI;while (a<-Math.PI) a+=2*Math.PI;return a;};
const memo=new Map();

/** The curved stretches of a polyline: runs of at least 30 m turning one way by 12 degrees or more, no vertex over 35. */
export function curvedStretches(points) {
  const P=points.map(q=>[q[0],q[q.length===3?2:1]]),out=[];
  let run=[P[0]],turn=0,sign=0;
  const close=()=>{
    let l=0;for (let i=1;i<run.length;i++) l+=Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]);
    if (l>=30 && Math.abs(turn)>=12*DEG) out.push({points:run,length:l,turn});
  };
  for (let i=1;i<P.length;i++) {
    run.push(P[i]);
    if (i+1>=P.length) break;
    const a=Math.atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0]),b=Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]),d=wrap(b-a);
    if (Math.abs(d)>35*DEG || sign && Math.sign(d)!==sign && Math.abs(d)>2*DEG) {close();run=[P[i]];turn=0;sign=0;continue;}
    turn+=d;if (Math.abs(d)>2*DEG) sign=Math.sign(d);
  }
  close();
  return out;
}

const segDist=(segs,x,z)=>{let d=Infinity;for (const [a,b] of segs) {const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));d=Math.min(d,Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z));}return d;};

/**
 * Concentric families along the curving drives near a window. roads: tile.vectors.roads; padded: the window; about(box, reach):
 * the mapped lots there (lots/whole.js lotsAbout); imagery: tile.imagery.
 * -> [{key, C:[x,z], score, straight, rows:[{r0, r1, head, stalls}]}], best first. Stalls are in world metres in the game's
 * stall frame (x, z, fx, fz toward the head, ux, uz along the row, pitch, depth).
 */
export function arcFamilies(roads,padded,about,imagery) {
  if (!imagery?.blocks) return [];
  const out=[];
  for (const r of roads ?? []) {
    if (r.bridge || r.tunnel || r.cls!=='service' || /^(driveway|drive-through)$/.test(r.service ?? '')) continue;
    const b=r.box;
    if (!b || b[2]-b[0]>=420 || b[3]-b[1]>=420 || b[0]>padded[2]+NEAR || b[2]<padded[0]-NEAR || b[1]>padded[3]+NEAR || b[3]<padded[1]-NEAR) continue;
    // The photograph this tile holds for the drive (its blocks, 12 m round it): the family is read inside them only.
    const image=driveImage(b,imagery);
    if (!image) continue;
    const {key:lots,inLot}=about(b,REACH+STEP);
    for (const q of curvedStretches(r.points)) {
      const key=`a:${r.id ?? r.points[0].join(',')}:${Math.round(q.points[0][0])},${Math.round(q.points[0][1])}`;
      const id=key+'|'+image.signature+'|'+lots+'|'+q.points.join(';');
      if (!memo.has(id)) {
        memo.set(id,family(q,image,(x,z)=>!inLot(x,z)));
        if (memo.size>64) memo.delete(memo.keys().next().value);
      }
      const f=memo.get(id);
      if (f) out.push({key,...f,rows:[...f.rows,...turnBanks(f,roads,imagery)]});
    }
  }
  return out.sort((a,b)=>b.score/b.straight-a.score/a.straight || (a.key<b.key?-1:1));
}

/** The photograph at a point: 1 a car (body, glass or shade), 0 bare paving, -1 planting, null unread. */
function readAt(imagery,x,z,base,rgb) {
  const c=imagery.color(x,z,rgb),n=imagery.ndvi(x,z);
  if (!c || n==null) return null;
  if (n>base.ndvi+.2) return -1;
  const hi=Math.max(c[0],c[1],c[2]),L=(c[0]+c[1]+c[2])/3,sat=(hi-Math.min(c[0],c[1],c[2]))/Math.max(40,hi);
  return Math.abs(L-base.L)>30 || sat>.22?1:0;
}

function family(lead,imagery,open) {
  const rgb=[0,0,0],P=lead.points,segs=P.slice(1).map((p,k)=>[P[k],p]);
  let w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
  for (const [x,z] of P) {w=Math.min(w,x);n=Math.min(n,z);e=Math.max(e,x);s=Math.max(s,z);}
  // The ground read: a world-aligned lattice within REACH of the drive, outside the mapped lots.
  const px=[],pz=[],Ls=[],ns=[];
  for (let z=Math.floor((n-REACH)/STEP)*STEP;z<=s+REACH;z+=STEP) for (let x=Math.floor((w-REACH)/STEP)*STEP;x<=e+REACH;x+=STEP) {
    if (segDist(segs,x,z)>REACH || !open(x,z)) continue;
    const c=imagery.color(x,z,rgb),v=imagery.ndvi(x,z);
    if (!c || v==null) continue;
    px.push(x);pz.push(z);Ls.push((c[0]+c[1]+c[2])/3);ns.push(v);
  }
  if (px.length<300) return null;
  // The paving's own brightness and greenness: of the least green seven tenths.
  const nd=[...ns].sort((a,b)=>a-b)[Math.floor(ns.length*.3)],pave=Ls.filter((_,i)=>ns[i]<nd+.1).sort((a,b)=>a-b);
  const base={L:pave[pave.length>>1],ndvi:nd},X=[],Z=[],V=[];
  for (let i=0;i<px.length;i++) {const v=readAt(imagery,px[i],pz[i],base,rgb);if (v==null || v<0) continue;X.push(px[i]);Z.push(pz[i]);V.push(v);}
  const N=V.length,mean=V.reduce((a,b)=>a+b,0)/N;
  if (N<300 || mean<.08 || mean>.7) return null;
  // The module (an aisle, then two rows nose to nose) repeated across the rows: its score is how many more cars its rows hold
  // than its aisles, at its best phase. Rows bend about the centre where that score is best; straight rows (at any heading)
  // must score clearly worse for a curved family to stand.
  // A quarter of the samples (every fourth) place the centre; all of them settle it.
  const qX=X.filter((_,i)=>!(i&3)),qZ=Z.filter((_,i)=>!(i&3)),qV=V.filter((_,i)=>!(i&3)),D=new Float64Array(N);
  const byLine=t=>{const tx=Math.cos(t),tz=Math.sin(t),n=qV.length;for (let i=0;i<n;i++) D[i]=-qX[i]*tz+qZ[i]*tx;return moduleFit(D.subarray(0,n),qV,mean,MODULE.A,MODULE.D).sc;};
  const byCentre=(C,all)=>{
    const [x,z,v]=all?[X,Z,V]:[qX,qZ,qV],n=v.length;let lo=Infinity;
    for (let i=0;i<n;i++) {const dx=x[i]-C[0],dz=z[i]-C[1],q=dx*dx+dz*dz;D[i]=Math.sqrt(q);if (q<lo) lo=q;}
    return lo<1600?-Infinity:moduleFit(D.subarray(0,n),v,mean,MODULE.A,MODULE.D).sc;
  };
  let straight=-Infinity;for (let a=0;a<180;a+=3) straight=Math.max(straight,byLine(a*DEG));
  let mx=0,mz=0;for (let i=0;i<N;i++) {mx+=X[i];mz+=Z[i];}mx/=N;mz/=N;
  let best=null;
  for (let f=0;f<360;f+=8) for (const rho of [60,80,105,135,175,230,300]) {
    const C=[mx+rho*Math.cos(f*DEG),mz+rho*Math.sin(f*DEG)];
    // Reject centres that cannot follow the mapped turn before projecting
    // thousands of image samples. Leave room for the coarse angle step.
    let lo=Infinity,hi=0;
    for (const [x,z] of P) {
      const r=Math.hypot(x-C[0],z-C[1]);
      lo=Math.min(lo,r);hi=Math.max(hi,r);
    }
    if (hi-lo>Math.max(24,.2*lo)) continue;
    const sc=byCentre(C);
    if (!best || sc>best.sc) best={C,sc};
  }
  // Curved must already beat straight by a margin on the quarter before it is settled on the whole.
  if (!best || !(best.sc>=straight*1.2)) return null;
  for (const [h,all] of [[16,false],[8,false],[4,false],[2,false],[1,true],[.5,true]]) {
    if (all && !best.all) best={...best,sc:byCentre(best.C,true),all:true};
    let moved=true;
    while (moved) {
      moved=false;
      for (const [dx,dz] of [[h,0],[-h,0],[0,h],[0,-h]]) {const C=[best.C[0]+dx,best.C[1]+dz],sc=byCentre(C,all);if (sc>best.sc+1e-9) {best={C,sc,all};moved=true;}}
    }
  }
  straight=-Infinity;
  {for (let a=0;a<180;a+=2) {const c=Math.cos(a*DEG),sn=Math.sin(a*DEG);for (let i=0;i<N;i++) D[i]=-X[i]*sn+Z[i]*c;straight=Math.max(straight,moduleFit(D,V,mean,MODULE.A,MODULE.D).sc);}}
  // The drive is one of the family's aisles: it keeps its distance from the centre.
  const radii=P.map(([x,z])=>Math.hypot(x-best.C[0],z-best.C[1])),spread=Math.max(...radii)-Math.min(...radii);
  // The rows run along the drive: past its ends (12 m on) lies other paving, another lot's.
  const th=P.map(([x,z])=>Math.atan2(z-best.C[1],x-best.C[0])),t0=th[0],sp=th.map(t=>wrap(t-t0)),rr=Math.min(...radii);
  const along={points:P,radius:rr,a0:t0,lo:Math.min(...sp)-12/rr,hi:Math.max(...sp)+12/rr};
  const ok=best.sc>=straight*1.25 && best.sc>=.08 && spread<=Math.max(8,.08*Math.min(...radii)),rows=ok?rowsAbout(best.C,X,Z,V,along,imagery,base):[];
  if (!ok || rows.filter(r=>r.stalls.length>=8).length<2) return null;
  return {C:best.C,score:best.sc,straight,rows,base};
}

/** The module (aisle A, then two rows D deep nose to nose) across distances D[i]: folded onto one module's width, its best
 *  phase and score (the cars its rows hold over those its aisles hold, per sample). */
function moduleFit(dist,V,mean,A,d) {
  const per=A+2*d,nb=Math.round(per*4),na=Math.round(A*4),fold=new Float64Array(nb),wa=-2*d/A,N=V.length;
  let all=0;
  for (let i=0;i<N;i++) {
    const v=V[i]-mean,r=dist[i],b=Math.floor((r-per*Math.floor(r/per))*4);
    fold[b>=nb?0:b]+=v;all+=v;
  }
  // The aisle's window slides round the folded module: score = all + (wa - 1) * (what the window holds).
  let win=0;for (let b=0;b<na;b++) win+=fold[b];
  let best={sc:-Infinity,ph:0};
  for (let k=0;k<nb;k++) {
    const sc=all+(wa-1)*win;
    if (sc>best.sc) best={sc,ph:k/4};
    win+=fold[(k+na)%nb]-fold[k];
  }
  return {sc:best.sc/N,ph:best.ph,A,D:d,P:per};
}

// Centre the family on the common head stripe. In a full lot the cars' bumpers
// can be a metre off the stripe. Score the same radius correction over all
// modules, so one busy half cannot move into the other's aisle.
function settle(C,mid,period,angle,span,imagery,base) {
  const samples=[],rgb=[0,0,0];
  for (let t=-span/2;t<span/2;t+=.006) {
    const rx=Math.cos(angle+t),rz=Math.sin(angle+t);
    for (let j=-1;j<=1;j++) {
      const r=mid+j*period,L=[],weights=[];
      for (let k=-16;k<=16;k++) {
        const x=C[0]+(r+k*.25)*rx,z=C[1]+(r+k*.25)*rz;
        const c=imagery.color(x,z,rgb);
        L.push(c?(c[0]+c[1]+c[2])/3:0);
      }
      for (let i=3;i<L.length-3;i++) {
        const a=L[i-3],b=L[i+3],v=L[i];
        weights.push(v>base.L+8 && v<base.L+70?Math.max(0,Math.min(32,v-Math.max(a,b))):0);
      }
      samples.push({x:r*Math.cos(t),z:r*Math.sin(t),r,weights});
    }
  }
  let best={score:0,dx:0,dz:0,offset:0};
  for (let dx=-40;dx<=80;dx+=5) for (let dz=-12;dz<=12;dz+=1) {
    if (mid-dx<65) continue;
    const sums=new Float64Array(25);
    for (const q of samples) {
      const a=q.x-dx,b=q.z-dz;
      const i=Math.round((q.r-dx-Math.sqrt(a*a+b*b))*4)+1;
      for (let k=Math.max(0,-i);k<Math.min(25,27-i);k++) sums[k]+=q.weights[i+k];
    }
    for (let k=1;k<24;k++) {
      const score=(sums[k]+.5*(sums[k-1]+sums[k+1]))/(1+.001*Math.abs(dx)+.005*Math.abs(dz));
      if (score>best.score) best={score,dx,dz,offset:(k-12)/4};
    }
  }
  const {dx,dz,offset}=best,c=Math.cos(angle),s=Math.sin(angle);
  C[0]+=dx*c-dz*s;C[1]+=dx*s+dz*c;
  return mid-dx+offset;
}

function rowsAbout(C,X,Z,V,along,imagery,base) {
  const rad=X.map((x,i)=>Math.hypot(x-C[0],Z[i]-C[1]));
  const mean=V.reduce((sum,v)=>sum+v,0)/V.length;
  let fit=null;
  for (const A of [4.6,5.5,6.7,7.3,7.9]) for (const d of [5,5.3,5.5,5.8]) {
    const f=moduleFit(rad,V,mean,A,d);
    if (!fit || f.sc/f.P>fit.sc/fit.P) fit=f;
  }
  const {A,D:d,P:per,ph}=fit,angle=along.a0+(along.lo+along.hi)/2,span=along.hi-along.lo;
  const ref=ph+A+d,mid=ref+per*Math.round((along.radius-ref)/per);
  const orig=C.slice(),spine=settle(C,mid,per,angle,span,imagery,base),rows=[];
  // Reproject the two ends of the lead onto the settled centre.
  const ends=[-1,1].map(sign=>{
    const a=angle+sign*span/2;
    return wrap(Math.atan2(orig[1]-C[1]+mid*Math.sin(a),orig[0]-C[0]+mid*Math.cos(a))-angle);
  });
  // At a long straight approach continue at the drive's tangent. Extending
  // the circle all the way to the first vertex cuts across the approach bays.
  const limits=[-Infinity,Infinity],P=along.points;
  for (const [a,b] of [[P[0],P[1]],[P.at(-1),P.at(-2)]]) {
    const dx=b[0]-a[0],dz=b[1]-a[1];
    if (Math.hypot(dx,dz)<32) continue;
    const side=wrap(Math.atan2(a[1]-orig[1],a[0]-orig[0])-angle)<0?0:1;
    const q=wrap(Math.atan2(dz,dx)+(side?1:-1)*Math.PI/2-angle);
    if (q>ends[0] && q<ends[1] && Math.abs(q-ends[side])<span*.7) limits[side]=q;
  }
  if (limits[0]>=limits[1] || ends[1]<=ends[0]) return [];
  for (let j=-2;j<=2;j++) {
    const outer=half(j,-1);
    rows.push(...half(j,1,outer),...outer);
  }
  return rows;

  function half(j,head,outer) {
    const r=spine+j*per-head*2.7;
    if (r<45) return [];
    const frame=t=>{
      const u=Math.max(limits[0],Math.min(limits[1],t/r)),a=angle+u,rx=Math.cos(a),rz=Math.sin(a),v=t-u*r;
      return {x:C[0]+rx*r-rz*v,z:C[1]+rz*r+rx*v,ux:-rz,uz:rx,nx:rx*head,nz:rz*head};
    };
    const strip=rowRead(frame,ends[0]*r,ends[1]*r,imagery,base);
    const cols=outer?innerStrip(strip,frame,outer):strip,runs=[];
    for (const run of fitRows(cols,frame,{arc:true})) if (run.stalls.length>=5 || run.score>.05) {
      if (head<0) outerPitch(run,frame,cols,r,limits);
      extendShade(run,frame,cols);
      if (!run.angle) for (const p of run.stalls) {
        const u=wrap(Math.atan2(p.z-C[1],p.x-C[0])-angle);
        if (u>limits[0] && u<limits[1]) onBend(p,head/r);
      }
      runs.push({...run,head,r0:r-2.7,r1:r+2.7});
    }
    return runs;
  }
}
