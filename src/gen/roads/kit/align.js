// Road kit: horizontal alignment from standard elements only - tangents, circular arcs and clothoid spirals.
// Curvature is piecewise linear in station (0 on tangents, constant on arcs, linear on spirals), so the axis and every
// offset edge are G1 everywhere and G2 wherever a spiral joins (AASHTO 3.3.8). The fit chooses element count, radii,
// spiral lengths and break stations from the evidence target; it never copies the target's vertices.
import {minRadius,spiralBounds} from './standards.js';
import {cumlen,along,project,hyp,clamp} from './geom.js';
const ENV=globalThis.process?.env ?? {};

const DS=0.25;

/** An alignment: start point/heading and segments {L, k0, k1} (curvature linear within a segment). */
export class Alignment {
  constructor(x0,z0,th0,segs,s0=0) {
    Object.assign(this,{x0,z0,th0,segs,s0});
    this.build();
  }
  build() {
    const pts=[[this.x0,this.z0]],th=[this.th0],ks=[this.segs.length?this.segs[0].k0:0];
    let x=this.x0,z=this.z0,t=this.th0;
    for (const sg of this.segs) {
      const n=Math.max(1,Math.ceil(sg.L/DS)),h=sg.L/n;
      for (let i=0;i<n;i++) {
        // Simpson on the heading (exact quadratic) over the sub-step
        const k=s=>sg.k0+(sg.k1-sg.k0)*s/sg.L;
        const s0=i*h,thAt=s=>t+sg.k0*(s-s0)+(sg.k1-sg.k0)/sg.L*((s*s-s0*s0)/2);
        const a=thAt(s0),b=thAt(s0+h/2),c=thAt(s0+h);
        x+=h/6*(Math.cos(a)+4*Math.cos(b)+Math.cos(c));
        z+=h/6*(Math.sin(a)+4*Math.sin(b)+Math.sin(c));
        t=c;pts.push([x,z]);th.push(t);ks.push(k(s0+h));
      }
    }
    this.pts=pts;this.th=th;this.k=ks;this.cum=cumlen(pts);this.len=this.cum[this.cum.length-1];
  }
  /** [x, z, tx, tz, curvature] at station s (s measured from this alignment's start; s0 is the world anchor). */
  at(s) {
    const c=this.cum,n=c.length;
    if (s<=0 || s>=this.len) {
      const e=s<=0?0:n-1,th=this.th[e],ds=s<=0?s:s-this.len;
      return [this.pts[e][0]+Math.cos(th)*ds,this.pts[e][1]+Math.sin(th)*ds,Math.cos(th),Math.sin(th),0];
    }
    let i=Math.min(n-1,Math.max(1,Math.ceil(s/DS)));
    while (i<n-1 && c[i]<s) i++;while (i>1 && c[i-1]>s) i--;
    const f=(s-c[i-1])/(c[i]-c[i-1]||1e-9),th=this.th[i-1]+(this.th[i]-this.th[i-1])*f;
    // Hermite on position with exact headings keeps the interpolation G1 between table points
    const a=this.pts[i-1],b=this.pts[i],h=c[i]-c[i-1];
    if (this._ct?.length!==n) {this._ct=Float64Array.from(this.th,Math.cos);this._st=Float64Array.from(this.th,Math.sin);}   // the table's cos/sin, once
    const h00=2*f*f*f-3*f*f+1,h10=f*f*f-2*f*f+f,h01=-2*f*f*f+3*f*f,h11=f*f*f-f*f;
    const x=h00*a[0]+h10*h*this._ct[i-1]+h01*b[0]+h11*h*this._ct[i];
    const z=h00*a[1]+h10*h*this._st[i-1]+h01*b[1]+h11*h*this._st[i];
    return [x,z,Math.cos(th),Math.sin(th),this.k[i-1]+(this.k[i]-this.k[i-1])*f];
  }
  /** Point at station s and lateral offset u (+ right of travel). */
  off(s,u) {const [x,z,tx,tz]=this.at(s);return [x-tz*u,z+tx*u];}
  /** [s, u, distance] of the closest point (global). Beyond the ends, the end tangents are extended. */
  project(q) {
    const r=project(this.pts,this.cum,q);
    if (r[0]<=1e-6 || r[0]>=this.len-1e-6) {
      const e=r[0]<=1e-6?0:this.pts.length-1,th=this.th[e],dx=q[0]-this.pts[e][0],dz=q[1]-this.pts[e][1];
      const ds=dx*Math.cos(th)+dz*Math.sin(th),u=-dx*Math.sin(th)+dz*Math.cos(th);
      if ((e===0 && ds<0) || (e>0 && ds>0)) return [(e===0?0:this.len)+ds,u,Math.abs(u)];
    }
    return r;
  }
  /** Fast projection near a station hint (searches +-win metres of the table). */
  projectNear(q,sHint,win=30) {
    const i0=Math.max(1,Math.floor((sHint-win)/DS)),i1=Math.min(this.pts.length-1,Math.ceil((sHint+win)/DS));
    let best=Infinity,bs=0,bu=0;
    for (let i=i0;i<=i1;i++) {
      const a=this.pts[i-1],b=this.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-12;
      let f=((q[0]-a[0])*dx+(q[1]-a[1])*dz)/L2;f=f<0?0:f>1?1:f;
      const x=a[0]+dx*f,z=a[1]+dz*f,d=(q[0]-x)*(q[0]-x)+(q[1]-z)*(q[1]-z);
      if (d<best) {best=d;const L=Math.sqrt(L2);bs=this.cum[i-1]+f*L;bu=((q[0]-a[0])*(-dz)+(q[1]-a[1])*dx)/L;}
    }
    if (i0<=1 || i1>=this.pts.length-1) return this.project(q);
    return [bs,bu,Math.sqrt(best)];
  }
  /** Elements as a readable list: tangent / arc R / spiral. */
  describe() {
    return this.segs.map(s=>s.k0===0 && s.k1===0?`T ${s.L.toFixed(1)}`:Math.abs(s.k0-s.k1)<1e-9?`A R${(1/s.k0).toFixed(0)} ${s.L.toFixed(1)}`:`S ${s.L.toFixed(1)}`).join(' | ');
  }
  toRecord() {return {x0:+this.x0.toFixed(3),z0:+this.z0.toFixed(3),th0:+this.th0.toFixed(6),s0:this.s0,segs:this.segs.map(s=>[+s.L.toFixed(3),+s.k0.toFixed(7),+s.k1.toFixed(7)])};}
  static fromRecord(r) {return new Alignment(r.x0,r.z0,r.th0,r.segs.map(([L,k0,k1])=>({L,k0,k1})),r.s0);}
}

// --------------------------------------------------------------------------------------------- fitting
function gauss(v,w,sig) {
  const n=v.length,r=Math.ceil(sig*3),out=new Array(n);
  for (let i=0;i<n;i++) {
    let a=0,b=0;
    for (let j=Math.max(0,i-r);j<=Math.min(n-1,i+r);j++) {const g=Math.exp(-((j-i)*(j-i))/(2*sig*sig))*(w?w[j]:1);a+=g*v[j];b+=g;}
    out[i]=b>0?a/b:v[i];
  }
  return out;
}

/** Piecewise-constant segmentation of a curvature profile (1 m stations) by dynamic programming:
 *  cost = sum of squared residuals (weighted) + lambda per segment; segments >= minLen; near-zero means a tangent. */
function segmentCurvature(k,w,lambda,minLen,kTan) {
  const n=k.length,S=[0],SW=[0],SQ=[0];
  for (let i=0;i<n;i++) {S.push(S[i]+w[i]*k[i]);SW.push(SW[i]+w[i]);SQ.push(SQ[i]+w[i]*k[i]*k[i]);}
  const cost=(a,b)=>{ // segment [a,b)
    const sw=SW[b]-SW[a];if (sw<=0) return [0,0];
    const m=(S[b]-S[a])/sw,mm=Math.abs(m)<kTan?0:m;
    return [SQ[b]-SQ[a]-2*mm*(S[b]-S[a])+mm*mm*sw,mm];
  };
  const best=new Array(n+1).fill(Infinity),from=new Array(n+1).fill(-1);best[0]=0;
  for (let b=minLen;b<=n;b++) for (let a=0;a<=b-minLen;a++) {
    if (best[a]===Infinity) continue;
    if (a>0 && a<minLen) continue;
    const c=best[a]+cost(a,b)[0]+lambda;
    if (c<best[b]) {best[b]=c;from[b]=a;}
  }
  if (best[n]===Infinity) return [[0,n,cost(0,n)[1]]];
  const segs=[];let b=n;
  while (b>0) {const a=from[b];segs.unshift([a,b,cost(a,b)[1]]);b=a;}
  // merge neighbours with equal curvature (e.g. two tangents)
  const out=[];
  for (const s of segs) {const l=out[out.length-1];if (l && Math.abs(l[2]-s[2])<1e-9) l[1]=s[1];else out.push(s.slice());}
  return out;
}

/** Fit an alignment to an ordered target polyline (points [x,z], optional weights in 0..1).
 *  opt: {mph, spirals:true|false}. Returns an Alignment covering the target from its first to last point. */
export function fitAlignment(target,weights,opt={}) {
  const mph=opt.mph||35;
  // resample at 1 m
  const cum=cumlen(target),L=cum[cum.length-1],n=Math.max(2,Math.round(L)+1);
  const P=[],W=[];
  for (let i=0;i<n;i++) {
    const s=i*L/(n-1),[x,z]=along(target,cum,s);P.push([x,z]);
    if (weights) {let j=1;while (j<cum.length-1 && cum[j]<s) j++;W.push(weights[j-1]*(1-(s-cum[j-1])/(cum[j]-cum[j-1]||1))+weights[j]*((s-cum[j-1])/(cum[j]-cum[j-1]||1)));}
    else W.push(1);
  }
  const xs=gauss(P.map(p=>p[0]),W,5),zs=gauss(P.map(p=>p[1]),W,5);
  const th=[];for (let i=0;i<n;i++) {const a=Math.max(0,i-1),b=Math.min(n-1,i+1);th.push(Math.atan2(zs[b]-zs[a],xs[b]-xs[a]));}
  for (let i=1;i<n;i++) {while (th[i]-th[i-1]>Math.PI) th[i]-=2*Math.PI;while (th[i]-th[i-1]<-Math.PI) th[i]+=2*Math.PI;}
  const kr=[];for (let i=0;i<n;i++) {const a=Math.max(0,i-2),b=Math.min(n-1,i+2);kr.push((th[b]-th[a])/Math.max(1,b-a));}
  const k=gauss(kr,W,6);
  const Rmin=minRadius(mph),kmax=1/Rmin;
  const kTan=1/2500;
  let segs=segmentCurvature(k.map(v=>clamp(v,-kmax,kmax)),W.map(w=>Math.max(w,0.05)),opt.lambda??6e-4,Math.min(n-1,opt.minLen??25),kTan);
  // initial element list with spirals between pieces of different curvature
  const mk=params=>{
    const segsK=params.k,breaks=params.b;
    const out=[];
    for (let i=0;i<segsK.length;i++) {
      const a=i?breaks[i-1]:0,b=i<segsK.length-1?breaks[i]:L;
      out.push({a,b,k:segsK[i]});
    }
    const el=[];
    for (let i=0;i<out.length;i++) {
      const sp0=i?params.sp[i-1]/2:0,sp1=i<out.length-1?params.sp[i]/2:0;
      const body=Math.max(0.5,(out[i].b-sp1)-(out[i].a+sp0));
      if (i && params.sp[i-1]>0) el.push({L:params.sp[i-1],k0:out[i-1].k,k1:out[i].k});
      el.push({L:body,k0:out[i].k,k1:out[i].k});
    }
    return el;
  };
  const kk=segs.map(s=>s[2]),bb=segs.slice(0,-1).map(s=>s[1]);
  const sp=bb.map((b,i)=>{
    if (opt.spirals===false) return 0;
    const kA=kk[i],kB=kk[i+1],R=1/Math.max(Math.abs(kA),Math.abs(kB),1e-9);
    const [lo,hi]=spiralBounds(R);
    const room=Math.min(segs[i][1]-segs[i][0],segs[i+1][1]-segs[i+1][0])*0.8;
    return room>=lo?Math.min(hi,Math.max(lo,room*0.5)):0;
  });
  const params={x0:xs[0],z0:zs[0],th0:th[0],k:kk,b:bb,sp};
  const free=[];  // indices into a flat vector: x0,z0,th0, arc curvatures, breaks
  const flat=()=>[params.x0,params.z0,params.th0,...params.k.map((v,i)=>v),...params.b];
  const isTan=params.k.map(v=>v===0);
  const apply=v=>{
    params.x0=v[0];params.z0=v[1];params.th0=v[2];
    for (let i=0;i<params.k.length;i++) params.k[i]=isTan[i]?0:clamp(v[3+i],-kmax,kmax);
    for (let i=0;i<params.b.length;i++) params.b[i]=v[3+params.k.length+i];
  };
  const resid=v=>{
    apply(v);
    const A=new Alignment(params.x0,params.z0,params.th0,mk(params));
    const r=[];
    for (let i=0;i<n;i+=2) {const pr=A.projectNear(P[i],i*L/(n-1));r.push(Math.sqrt(W[i])*pr[1]);}
    // pin the ends along the track (a straight fit can otherwise slide along itself)
    const a=A.project(P[0]),b=A.project(P[n-1]);
    r.push(a[0]);r.push(b[0]-A.len);
    return r;
  };
  // rigid (weighted Kabsch) pre-alignment of the integrated initial curve onto the targets
  {
    const A=new Alignment(params.x0,params.z0,params.th0,mk(params));
    let sw=0,ax=0,az=0,bx=0,bz=0;
    const Q=[];for (let i=0;i<n;i++) {const q=A.at(i*L/(n-1));Q.push(q);sw+=W[i];ax+=W[i]*q[0];az+=W[i]*q[1];bx+=W[i]*P[i][0];bz+=W[i]*P[i][1];}
    ax/=sw;az/=sw;bx/=sw;bz/=sw;
    let sxx=0,sxz=0;
    for (let i=0;i<n;i++) {const qx=Q[i][0]-ax,qz=Q[i][1]-az,px=P[i][0]-bx,pz=P[i][1]-bz;sxx+=W[i]*(qx*px+qz*pz);sxz+=W[i]*(qx*pz-qz*px);}
    const phi=Math.atan2(sxz,sxx),c=Math.cos(phi),sn=Math.sin(phi);
    const dx=params.x0-ax,dz=params.z0-az;
    params.x0=bx+c*dx-sn*dz;params.z0=bz+sn*dx+c*dz;params.th0+=phi;
  }
  let v=flat();
  for (let i=0;i<v.length;i++) if (!(i>=3 && i<3+params.k.length && isTan[i-3])) free.push(i);
  // Levenberg-Marquardt with a numerical Jacobian
  let r=resid(v),E=r.reduce((s,x)=>s+x*x,0),mu=1e-3;if (ENV.K1DBG) console.log("LM0",Math.sqrt(E/r.length),params.k,params.b,params.sp);
  for (let it=0;it<40;it++) {
    const J=free.map(j=>{
      const h=j<2?0.01:j===2?1e-5:j<3+params.k.length?1e-7:0.05;
      const v2=v.slice();v2[j]+=h;const r2=resid(v2);return r2.map((x,i)=>(x-r[i])/h);
    });
    resid(v);
    const m=free.length,A=Array.from({length:m},()=>new Array(m).fill(0)),g=new Array(m).fill(0);
    for (let a=0;a<m;a++) {for (let i=0;i<r.length;i++) g[a]+=J[a][i]*r[i];for (let b=0;b<m;b++) {let s=0;for (let i=0;i<r.length;i++) s+=J[a][i]*J[b][i];A[a][b]=s;}}
    let improved=false;
    for (let tries=0;tries<6 && !improved;tries++) {
      const M=A.map((row,a)=>row.map((x,b)=>x+(a===b?mu*(x+1e-9):0)));
      const d=solve(M,g.map(x=>-x));
      if (!d) {mu*=10;continue;}
      const v2=v.slice();free.forEach((j,a)=>{v2[j]+=d[a];});
      // breaks must stay ordered and inside
      let ok=true;const nb=params.b.length,o=3+params.k.length;
      for (let i=0;i<nb;i++) {const lo=(i?v2[o+i-1]:0)+5,hi=(i<nb-1?v2[o+i+1]:L)-5;if (v2[o+i]<lo || v2[o+i]>hi) ok=false;}
      const r2=ok?resid(v2):null,E2=r2?r2.reduce((s,x)=>s+x*x,0):Infinity;
      if (E2<E) {v=v2;r=r2;E=E2;mu=Math.max(1e-7,mu/3);improved=true;} else mu*=10;
    }
    if (!improved) break;
  }
  apply(v);
  // drop slivers (< 3 m elements left by the optimiser at the ends)
  const els=[];
  for (const e of mk(params)) {if (e.L<3 && els.length) els[els.length-1].L+=e.L;else els.push(e);}
  if (els.length>1 && els[0].L<3) {els[1].L+=els[0].L;els.shift();}
  const A=new Alignment(params.x0,params.z0,params.th0,els);
  A.rms=Math.sqrt(E/Math.max(1,r.length));
  return A;
}

function solve(A,b) {
  const n=b.length,M=A.map((r,i)=>r.concat([b[i]]));
  for (let c=0;c<n;c++) {
    let p=c;for (let r=c+1;r<n;r++) if (Math.abs(M[r][c])>Math.abs(M[p][c])) p=r;
    if (Math.abs(M[p][c])<1e-14) return null;
    [M[c],M[p]]=[M[p],M[c]];
    for (let r=0;r<n;r++) if (r!==c) {const f=M[r][c]/M[c][c];for (let k=c;k<=n;k++) M[r][k]-=f*M[c][k];}
  }
  return M.map((r,i)=>r[n]/r[i]);
}

/** Runtime alignment (?roadkit=tiled): the map's polyline filleted at each vertex with a circular arc (G1), the radius the
 *  largest that fits half of each neighbouring tangent, capped at the class's minimum design radius (AASHTO 3.3, where a
 *  single map vertex stands for a whole bend). Every arc depends only on its vertex and the two segments beside it, so
 *  any two windows that hold those agree: no global fit, no window-dependent result. */
export function filletAlignment(pts,mph,open=[false,false]) {   // open: that end is where the window cut the chain (an interior vertex)
  const P=[];for (const q of pts) if (!P.length || hyp(q[0]-P[P.length-1][0],q[1]-P[P.length-1][1])>0.05) P.push(q);
  const n=P.length;
  if (n<2) return Object.assign(new Alignment(P[0][0],P[0][1],0,[{L:0.1,k0:0,k1:0}]),{rms:0});
  const L=[],th=[];
  for (let i=0;i+1<n;i++) {L.push(hyp(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]));th.push(Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]));}
  // mph: one design speed, or one per input vertex (runtime: the class of the way the vertex lies on, so a chain that
  // reaches a higher-class way in one window and not in another still fillets each vertex alike)
  const vm=Array.isArray(mph)?P.map(q=>mph[pts.indexOf(q)]):null;
  const Rc=i=>Math.max(minRadius(vm?vm[i]:mph),15),T=new Float64Array(n),R=new Float64Array(n),D=new Float64Array(n);
  for (let i=1;i<n-1;i++) {
    let d=th[i]-th[i-1];while (d>Math.PI) d-=2*Math.PI;while (d<-Math.PI) d+=2*Math.PI;
    D[i]=d;const ad=Math.abs(d);if (ad<1e-6 || ad>Math.PI*0.97) continue;
    const t=Math.tan(ad/2),avail=Math.min(i===1 && !open[0]?L[0]:L[i-1]/2,i===n-2 && !open[1]?L[n-2]:L[i]/2);
    R[i]=Math.min(Rc(i),avail/t);T[i]=R[i]*t;
  }
  const segs=[];
  for (let i=0;i+1<n;i++) {
    const line=L[i]-T[i]-T[i+1];if (line>1e-9) segs.push({L:line,k0:0,k1:0});
    const j=i+1;if (j<n-1 && T[j]>0) {const k=Math.sign(D[j])/R[j];segs.push({L:R[j]*Math.abs(D[j]),k0:k,k1:k});}
  }
  return Object.assign(new Alignment(P[0][0],P[0][1],th[0],segs),{rms:0});
}

/** World-fixed stations (runtime seams): where the axis crosses the lines of a world lattice (spacing G m; the block
 *  frame is the world minus [X0, Z0], whole metres). Two windows that both hold a stretch find the same crossings, so
 *  stations measured between them sample the road at the same places. Cached on the alignment. */
export function latticeStations(A) {
  if (A._lat) return A._lat;
  const {X0,Z0,G}=A.lattice,P=A.pts,C=A.cum,out=[];
  for (let i=1;i<P.length;i++) {
    const a=P[i-1],b=P[i];
    for (const [d,off] of [[0,X0],[1,Z0]]) {
      const ka=Math.floor((a[d]+off)/G),kb=Math.floor((b[d]+off)/G);
      if (ka===kb) continue;
      for (let k=Math.min(ka,kb)+1;k<=Math.max(ka,kb);k++) {const t=(k*G-off-a[d])/(b[d]-a[d]);out.push(C[i-1]+t*(C[i]-C[i-1]));}
    }
  }
  out.sort((x,y)=>x-y);
  return A._lat=out;
}
/** Stations over [s0, s1]: the lattice crossings, equal steps of at most ds between them, and s0, s1 themselves. */
export function gridStations(A,s0,s1,ds) {
  const L=latticeStations(A),out=[s0];
  const anchors=[-1e9,...L,1e9];
  for (let i=0;i+1<anchors.length;i++) {
    const a=anchors[i],b=anchors[i+1];if (b<=s0 || a>=s1) continue;
    const lo=Math.max(a,L.length?L[0]-Math.ceil((L[0]-s0)/ds)*ds:s0),hi=b;
    // inside a lattice interval: equal steps from its anchors (the open ends step from the nearest anchor)
    if (a>-1e8 && b<1e8) {
      // a closed interval steps by its own sharpest curve: chords within 5 mm, at most 4 ds (world-fixed: the interval's own geometry)
      // the sharpest curvature of the segments that overlap the interval (exact segment ends: a 0.25 m sample grid starts
      // at the chain's origin, so an arc ending just before a would count in one window and not another)
      let km=0,t=A.s0||0;for (const sg of A.segs) {const e=t+sg.L;if (e>a+1e-3 && t<b-1e-3) km=Math.max(km,Math.abs(sg.k0),Math.abs(sg.k1));t=e;if (t>=b) break;}
      const st=Math.min(4*ds,Math.max(ds,km>1e-9?Math.sqrt(0.04/km):4*ds));
      const n=Math.max(1,Math.ceil((b-a)/st));for (let j=0;j<=n;j++) {const s=a+(b-a)*j/n;if (s>s0 && s<s1) out.push(s);}
    }
    else if (a<-1e8 && b<1e8) {for (let s=b;s>s0;s-=ds) if (s<s1) out.push(s);}
    else if (a>-1e8) {for (let s=a;s<s1;s+=ds) if (s>s0) out.push(s);}
    else {const n=Math.max(1,Math.ceil((s1-s0)/ds));for (let j=1;j<n;j++) out.push(s0+(s1-s0)*j/n);}
    void lo;void hi;
  }
  out.push(s1);
  out.sort((x,y)=>x-y);
  return out.filter((s,i)=>!i || s-out[i-1]>1e-6);
}
