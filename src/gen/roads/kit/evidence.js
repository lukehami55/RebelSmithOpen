// Road kit: evidence is SAMPLED, never drawn. Rasters on a fixed grid (window metres, 0.15 m) are read along the
// corridor's own station frame and summarised into observations that score piece choices.
//   carr/isl  LiDAR kerb surface (paved carriageway, raised islands)      -> kerb offsets, island presence
//   pL        LiDAR intensity top-hat (paint), pP photo top-hat (paint)    -> line presence, solid vs broken
//   yel       photo yellowness top-hat                                     -> line colour
//   y1*       learned paint probability (soft)                             -> extra paint vote
//   vis       ground visible to the survey (no car/canopy)                 -> unknown is not absent

export class Evidence {
  constructor(meta,layers) {
    this.meta=meta;this.N=meta.N;this.res=meta.res;this.L=layers;this.tier=meta.tier;
    const has=k=>!!layers[k];
    // paint vote weights by what exists (dense LiDAR intensity is the best paint reader at these places)
    this.w=this.tier==='dense'?{pL:0.5,pP:0.2,y1p:0.3}:this.tier==='sparse'?{pL:0.3,pP:0.4,y1p:0.3}:{pL:0,pP:0.7,y1p:0.3};
    if (!has('y1p')) {const t=this.w.y1p;this.w.y1p=0;this.w.pP+=t;}
    if (!has('pL')) {const t=this.w.pL;this.w.pL=0;this.w.pP+=t;}
  }
  /** bilinear sample of a uint8 layer, 0..1 (0 outside) */
  v(k,x,z) {
    const a=this.L[k];if (!a) return 0;
    const N=this.N,px=x/this.res-.5,pz=z/this.res-.5;
    if (px<0 || pz<0 || px>N-1.001 || pz>N-1.001) return 0;
    const i=Math.floor(pz),j=Math.floor(px),fy=pz-i,fx=px-j,o=i*N+j;
    return ((a[o]*(1-fx)+a[o+1]*fx)*(1-fy)+(a[o+N]*(1-fx)+a[o+N+1]*fx)*fy)/255;
  }
  inside(x,z) {const S=this.N*this.res;return x>=0 && z>=0 && x<S && z<S;}
  paint(x,z) {const w=this.w;return w.pL*this.v('pL',x,z)+w.pP*this.v('pP',x,z)+w.y1p*this.v('y1p',x,z);}
  paved(x,z) {return Math.max(this.v('carr',x,z),this.v('isl',x,z));}

  /** Cross profile at station s of alignment A: arrays over u in [u0,u1] step du, paint integrated over +-half m along.
   *  Returns {u, carr, isl, pmax, pmean, yel, vis, inside}. */
  profile(A,s,u0,u1,du=0.1,half=7.5,dsA=0.75) {
    const n=Math.round((u1-u0)/du)+1,P={u:new Float32Array(n),carr:new Float32Array(n),isl:new Float32Array(n),
      pmax:new Float32Array(n),pmean:new Float32Array(n),yel:new Float32Array(n),vis:new Float32Array(n),step:new Float32Array(n),inside:0};
    const m=Math.max(1,Math.round(half/dsA)),frames=[];
    for (let k=-m;k<=m;k++) frames.push(A.at(s+k*dsA));
    const c=frames[m];
    let ins=0;
    for (let i=0;i<n;i++) {
      const u=u0+i*du;P.u[i]=u;
      const x=c[0]-c[3]*u,z=c[1]+c[2]*u;
      if (this.inside(x,z)) ins++;
      P.carr[i]=this.v('carr',x,z);P.isl[i]=this.v('isl',x,z);
      let mx=0,sm=0,yl=0,vs=0,cnt=0,stp=0,ns=0;const vals=this._vals||(this._vals=new Float32Array(64));
      for (let fi=0;fi<frames.length;fi++) {
        const f=frames[fi];
        if (Math.abs(fi-m)*dsA<=2.0) {const X=f[0]-f[3]*u,Z=f[1]+f[2]*u;if (this.inside(X,Z)) {stp+=this.v('step',X,Z);ns++;}}
        const X=f[0]-f[3]*u,Z=f[1]+f[2]*u;
        if (!this.inside(X,Z)) continue;
        const p=this.paint(X,Z);vals[cnt]=p;sm+=p;cnt++;
        yl=Math.max(yl,this.v('yel',X,Z)*Math.min(1,p*3));
        vs+=this.L.vis?this.v('vis',X,Z):1;
      }
      // robust presence: the 4th highest of the along-window samples (a 3 m dash covers ~4 of 21; single-sample noise is not)
      if (cnt) {const v=Array.from(vals.subarray(0,cnt)).sort((a,b)=>b-a);mx=v[Math.min(cnt-1,3)];}
      P.pmax[i]=mx;P.pmean[i]=cnt?sm/cnt:0;P.yel[i]=yl;P.vis[i]=cnt?vs/cnt:0;P.step[i]=ns?stp/ns:0;
    }
    P.inside=ins/n;
    return P;
  }
}

/** Paint peaks of a profile: local maxima of pmax (non-max suppression over 0.5 m). [{u, pres, fill, yel, vis}] */
export function peaks(P,thr=0.28) {
  const out=[],n=P.u.length,r=4;
  for (let i=r;i<n-r;i++) {
    const v=P.pmax[i];if (v<thr) continue;
    let ok=true;for (let j=i-r;j<=i+r;j++) if (P.pmax[j]>v || (P.pmax[j]===v && j<i)) {ok=false;break;}
    if (!ok) continue;
    // fill: fraction of the along-window where the line is lit, from mean/max (solid ~ 0.6-1, broken ~ 0.2-0.35)
    out.push({u:P.u[i],pres:v,fill:Math.min(1,P.pmean[i]/Math.max(v,1e-6)),yel:P.yel[i],vis:P.vis[i]});
  }
  return out;
}

/** Paved run around u=0: [left kerb u, right kerb u] of the contiguous carriageway (+ raised islands) nearest the axis. */
export function kerbs(P,thr=0.5,bridge=true) {
  const n=P.u.length,pv=i=>Math.max(P.carr[i],P.isl[i])>=thr;
  let c=-1,best=1e9;
  for (let i=0;i<n;i++) if (pv(i) && Math.abs(P.u[i])<best) {best=Math.abs(P.u[i]);c=i;}
  if (c<0 || best>8) return null;
  let a=c,b=c;while (a>0 && pv(a-1)) a--;while (b<n-1 && pv(b+1)) b++;
  // bridge a narrow raised median the island layer missed: a gap <= 3 m followed by another carriageway (>= 5.5 m paved)
  const du=P.u[1]-P.u[0],G=Math.round(3.0/du),Wc=Math.round(5.5/du);
  for (let it=0;it<(bridge?2:0);it++) {
    let g=0;while (b+1+g<n && !pv(b+1+g) && g<=G) g++;
    if (g>0 && g<=G) {let e=b+1+g;while (e<n-1 && pv(e+1)) e++;if (e-(b+1+g)+1>=Wc) b=e;}
    g=0;while (a-1-g>=0 && !pv(a-1-g) && g<=G) g++;
    if (g>0 && g<=G) {let e=a-1-g;while (e>0 && pv(e-1)) e--;if ((a-1-g)-e+1>=Wc) a=e;}
  }
  return {kL:P.u[a]-0.05,kR:P.u[b]+0.05,openL:a===0,openR:b===n-1};
}

/** Raised-island runs inside the carriageway: [[u0,u1],...] */
export function islands(P,thr=0.5,minW=0.6) {
  const out=[],n=P.u.length;let a=-1;
  for (let i=0;i<=n;i++) {
    const on=i<n && P.isl[i]>=thr;
    if (on && a<0) a=i;
    if (!on && a>=0) {if (P.u[i-1]-P.u[a]>=minW) out.push([P.u[a],P.u[i-1]]);a=-1;}
  }
  return out;
}

/** Curb-step ridges (LiDAR ground steps of a curb face) inside the profile: [{u, h}] with h ~ step/25 cm. */
export function stepRidges(P,thr=0.3) {
  const out=[],n=P.u.length,r=3;
  for (let i=r;i<n-r;i++) {
    const v=P.step[i];if (v<thr) continue;
    let ok=true;for (let j=i-r;j<=i+r;j++) if (P.step[j]>v || (P.step[j]===v && j<i)) {ok=false;break;}
    if (ok) out.push({u:P.u[i],h:v});
  }
  return out;
}
