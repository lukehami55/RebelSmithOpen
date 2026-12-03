// Joins row nodes into strips and divides strips into stalls. A stall depends only on the two
// nodes beside it, and a node on 24 m of imagery, so tiles that share an edge lay the same stalls.
import {combAt} from './texture.js';

export const DEPTH=5.5,DOUBLE=8.3,LINK=18,SETTLE=27;
const wrap=a=>{a=(a+Math.PI/2)%Math.PI;if (a<0) a+=Math.PI;return a-Math.PI/2;};

const keyOf=(i,j)=>((i&32767)<<15)|(j&32767);
function bins(list,cell) {
  const map=new Map();
  for (const p of list) {
    const k=keyOf(Math.floor(p.x/cell),Math.floor(p.z/cell)),held=map.get(k);
    if (held) held.push(p);else map.set(k,[p]);
  }
  return (x,z,r)=>{
    const out=[];
    for (let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++) for (let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++) {const held=map.get(keyOf(i,j));if (held) for (let k=0;k<held.length;k++) out.push(held[k]);}
    return out;
  };
}

/** Neighbours of a node on its own row: {o, along, across, turn}. */
function fellows(n,near,reach) {
  const c=Math.cos(n.rho),s=Math.sin(n.rho),out=[];
  for (const o of near(n.x,n.z,reach)) {
    if (o===n) continue;
    const dx=o.x-n.x,dz=o.z-n.z,along=dx*c+dz*s,across=-dx*s+dz*c,turn=wrap(o.rho-n.rho);
    if (Math.abs(along)>reach || Math.abs(along)<.8 || Math.abs(turn)>.3 || Math.abs(wrap(o.theta-n.theta))>.3) continue;
    // A curving row leaves its own tangent by about along^2/2r.
    const bend=across-along*Math.tan(turn)/2;
    if (Math.abs(bend)<1.5+Math.abs(along)*.04) out.push({o,along,across,turn});
  }
  return out;
}

/** Unit line direction (into the stall, across the row) of a node, on the side of its normal. */
export function lineOf(rho,theta) {
  const px=-Math.sin(rho),pz=Math.cos(rho),lx=-Math.sin(theta),lz=Math.cos(theta),cos=lx*px+lz*pz,sign=cos<0?-1:1;
  return {lx:lx*sign,lz:lz*sign,depth:Math.min(7.6,DEPTH/Math.max(.6,Math.abs(cos))),angled:Math.abs(cos)<.97};
}

/** Head-to-head strips become two rows; a single strip is checked for a faint partner on either side. */
export function halves(nodes,raster) {
  const out=[];
  for (const n of nodes) {
    const {lx,lz,depth}=lineOf(n.rho,n.theta),moved=(k,face,score=n.score)=>{
      const dx=lx*depth*k,dz=lz*depth*k;
      // The lines of a slanted row shift along it as it moves across.
      out.push({...n,x:n.x+dx,z:n.z+dz,face,score,phase:n.phase+(dx*Math.cos(n.theta)+dz*Math.sin(n.theta))/n.wave});
    };
    if (n.width>DOUBLE) {moved(.5,-1);moved(-.5,1);continue;}
    const partner=[1,-1].map(k=>combAt(raster,n.x+lx*depth*k,n.z+lz*depth*k,n.theta,n.wave,n.phi).a);
    const k=partner[0]>partner[1]?1:-1,best=Math.max(...partner);
    if (best>.19 && best>n.score*.45) {
      moved(0,k);
      moved(k,-k,Math.max(best,.26));
    } else out.push({...n,face:0});
  }
  return out;
}

/** Weighted fit of a gently curving line through a node's fellows: how far to move across and how much to turn. */
function straighten(list,score) {
  // Unknowns: offset, slope, curvature (held near nothing unless many agree).
  const A=[[score*.6,0,0],[0,60,0],[0,0,1500]],B=[0,0,0];
  for (const f of list) {
    const s=f.along,w=f.o.score*Math.exp(-s*s/290),row=[1,s,s*s];
    // Each fellow also knows its own direction.
    const turn=Math.tan(f.turn),dirs=[0,1,2*s],g=w*14;
    for (let i=0;i<3;i++) {
      for (let j=0;j<3;j++) A[i][j]+=w*row[i]*row[j]+g*dirs[i]*dirs[j]*.4;
      B[i]+=w*row[i]*f.across+g*dirs[i]*turn*.4;
    }
  }
  for (let i=0;i<3;i++) for (let k=i+1;k<3;k++) {const m=A[k][i]/A[i][i];for (let j=i;j<3;j++) A[k][j]-=m*A[i][j];B[k]-=m*B[i];}
  const c=[0,0,0];
  for (let i=2;i>=0;i--) {let v=B[i];for (let j=i+1;j<3;j++) v-=A[i][j]*c[j];c[i]=v/A[i][i];}
  return {shift:Math.max(-1.6,Math.min(1.6,c[0])),bend:Math.atan(Math.max(-.2,Math.min(.2,c[1])))};
}

/** Rows of one lot run alike: each direction moves to what its neighbourhood says. */
function agree(nodes,near) {
  for (const n of nodes) {
    let rho=0,theta=0,w=0,v=0;
    for (const o of near(n.x,n.z,30)) {
      const d2=(o.x-n.x)**2+(o.z-n.z)**2,r=wrap(o.rho-n.rho);
      if (d2>900 || Math.abs(r)>.17) continue;
      const g=o.score*o.score*Math.exp(-d2/420);
      rho+=r*g;w+=g;
      const s=wrap(o.theta-n.theta);
      if (Math.abs(s)<.17 && Boolean(o.phi)===Boolean(n.phi)) {theta+=s*g;v+=g;}
    }
    n.turnRho=rho/w;n.turnTheta=v?theta/v:0;
  }
  for (const n of nodes) {
    n.rho+=n.turnRho;
    n.theta=n.phi?n.theta+n.turnTheta:n.rho;
    n.phi=n.phi?wrap(n.rho-n.theta):0;
    n.pitch=n.wave/Math.cos(n.phi);
  }
}

/** Chooses the nodes that stand and settles their place and direction with neighbours on the row. */
export function joinRows(nodes,{alone=.36,held=.25}={}) {
  let near=bins(nodes,20);
  for (const n of nodes) n.fellows=fellows(n,near,LINK);
  // A weak node needs a stronger one on its row.
  const kept=nodes.filter(n=>n.score>=alone || n.score>=held && n.fellows.some(f=>f.o.score>=alone-.03 && Math.abs(f.along)<14));
  near=bins(kept,20);
  agree(kept,near);
  for (const n of kept) {
    const fit=straighten(fellows(n,near,SETTLE),n.score);
    n.shift=fit.shift;n.bend=fit.bend;
  }
  const out=[],gone=new Set(),seen=new Set();
  near=bins(kept,20);
  for (const n of kept.toSorted((a,b)=>b.score-a.score || a.x-b.x || a.z-b.z)) {
    if (gone.has(n)) continue;
    out.push(n);seen.add(n);
    const c=Math.cos(n.rho),s=Math.sin(n.rho);
    for (const o of near(n.x,n.z,9)) {
      if (gone.has(o) || seen.has(o)) continue;
      const dx=o.x-n.x,dz=o.z-n.z,along=Math.abs(dx*c+dz*s),across=Math.abs(-dx*s+dz*c),turn=Math.abs(wrap(o.rho-n.rho));
      // Crossing rows, or a second reading of this one.
      if (turn<.3?along<4.5 && across<2.6 || along<9 && across>=2.6 && across<3.6:along<5.5 && across<4.2) gone.add(o);
    }
  }
  for (const n of out) {
    n.x-=Math.sin(n.rho)*n.shift;n.z+=Math.cos(n.rho)*n.shift;
    n.phase-=n.shift*Math.sin(n.phi)/n.wave;
    n.rho+=n.bend;
    if (!n.phi) n.theta+=n.bend;else n.phi+=n.bend;
  }
  return out;
}

/** Which side of each row is nosed in. open(x,z): 0..1 drivable. Sets node.face to 1 or -1 along its normal. */
export function settleFacing(nodes,open) {
  const near=bins(nodes,20);
  for (const n of nodes) {
    const {lx,lz,depth}=lineOf(n.rho,n.theta);
    n.lean=n.face*3;
    for (const o of near(n.x,n.z,9)) {
      if (o===n) continue;
      const dx=o.x-n.x,dz=o.z-n.z,along=Math.abs(dx*Math.cos(n.rho)+dz*Math.sin(n.rho)),across=-dx*Math.sin(n.rho)+dz*Math.cos(n.rho);
      // Another row right behind: noses meet.
      if (along<6 && Math.abs(across)>4 && Math.abs(across)<7.2) n.lean+=1.2*Math.sign(across);
    }
    for (const k of [1,-1]) for (const d of [1.2,2.6,4,5.2]) n.lean-=k*.5*open(n.x+lx*k*(depth/2+d),n.z+lz*k*(depth/2+d));
  }
  for (const n of nodes) {
    let sum=n.lean*1.5;
    for (const f of fellows(n,near,LINK*1.6)) sum+=f.o.lean*(Math.cos(f.o.rho-n.rho)<0?-1:1);
    n.facing=sum>0?1:sum<0?-1:(Math.floor(n.x/64)+Math.floor(n.z/64))%2?1:-1;
  }
}

/** The same node read the other way along its row. */
const turned=n=>({...n,rho:n.rho+Math.PI,phase:-n.phase,facing:-n.facing});
const turnOf=p=>p-Math.floor(p);
/** Where the first line at or past the node lies, metres along rho. */
const firstLine=n=>(turnOf(-n.phase))*n.pitch;

/**
 * Lays stalls along the rows and offers each to test(stall,out), which keeps what real pavement carries.
 * Stall: {x,z,fx,fz (into the stall),ux,uz (along the row),pitch,depth,score,angled}.
 */
export function layStalls(nodes,raster,test) {
  const near=bins(nodes,20),out=[],pairs=[];
  for (const n of nodes) {
    n.next=n.last=null;
    for (const f of fellows(n,near,LINK)) {
      if (f.along>0) {if (!n.next || f.along<n.next.along) n.next=f;} else if (!n.last || f.along>n.last.along) n.last=f;
    }
  }
  // Two nodes are joined when each is the other's nearest that way.
  const knows=(o,n)=>o.next?.o===n || o.last?.o===n;
  for (const n of nodes) {
    n.ahead=Boolean(n.next && knows(n.next.o,n));n.back=Boolean(n.last && knows(n.last.o,n));
    if (n.ahead) pairs.push([n,n.next.o]);
    // Directions are only known to half a turn: the same pair may be ahead of both.
    if (n.back && n.last.o.last?.o===n) {if (n.x<n.last.o.x || n.x===n.last.o.x && n.z<n.last.o.z) pairs.push([turned(n),n.last.o]);}
  }
  for (const [a,b] of pairs) if (!(b.next?.o===a && b.ahead && (b.x<a.x || b.x===a.x && b.z<a.z))) between(a,b);
  for (const n of nodes) {
    if (!n.ahead) beyond(n,1);
    if (!n.back) beyond(n,-1);
  }
  return out;

  function between(a,b) {
    const flip=Math.cos(a.rho-b.rho)<0?-1:1,D=Math.hypot(b.x-a.x,b.z-a.z);
    const start=firstLine(a),phaseB=flip>0?firstLine(b):b.pitch-firstLine(b);
    // Lines must fall on both nodes' marks: choose the whole number of stalls that stretches them least.
    const from=start,to=D+phaseB-(phaseB>b.pitch*.5?b.pitch:0),pitch=(a.pitch+b.pitch)/2,count=Math.max(1,Math.round((to-from)/pitch)),step=(to-from)/count;
    for (let k=0;k<=count;k++) {
      const s0=from+step*(k-.5);
      // The middle of a stall belongs to the span it lies in.
      if (s0<0 || s0>=D) continue;
      const t=s0/D;
      place(a,b,t,flip,Math.max(2.35,Math.min(3.4,step)),Math.min(a.score,b.score));
    }
  }
  function place(a,b,t,flip,pitch,score) {
    const rb=a.rho+wrap(b.rho-a.rho),rho=a.rho+(rb-a.rho)*t,theta=a.theta+wrap(b.theta-a.theta)*t;
    // Hermite so that curving rows keep their curve.
    const D=Math.hypot(b.x-a.x,b.z-a.z),h00=2*t**3-3*t*t+1,h10=t**3-2*t*t+t,h01=-2*t**3+3*t*t,h11=t**3-t*t;
    const x=h00*a.x+h10*D*Math.cos(a.rho)+h01*b.x+h11*D*Math.cos(rb),z=h00*a.z+h10*D*Math.sin(a.rho)+h01*b.z+h11*D*Math.sin(rb);
    emit(a,x,z,rho,theta,pitch,score);
  }
  function beyond(n,dir) {
    const c=Math.cos(n.rho),s=Math.sin(n.rho),first=firstLine(n);
    for (let k=0;k<6;k++) {
      const s0=dir>0?first+n.pitch*(k-.5):first-n.pitch*(k+.5);
      if (dir>0?s0<0:s0>=0) {continue;}
      const x=n.x+c*s0,z=n.z+s*s0;
      // The comb is half as strong at the end of a row as inside it.
      if (Math.abs(s0)>3 && combAt(raster,x,z,n.theta,n.wave,n.phi).a<Math.max(.15,n.score*.5)) break;
      emit(n,x,z,n.rho,n.theta,n.pitch,n.score*(1-Math.abs(s0)/60));
    }
  }
  function emit(n,x,z,rho,theta,pitch,score) {
    const {lx,lz,depth,angled}=lineOf(rho,theta);
    test({x,z,fx:lx*n.facing,fz:lz*n.facing,ux:Math.cos(rho),uz:Math.sin(rho),pitch,depth,score,angled},out);
  }
}
