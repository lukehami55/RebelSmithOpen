// What the photograph says of a whole lot: which way its painted lines run, how far apart they stand, where they fall,
// and across the lot where rows of stalls stand. Read once over the lot's whole outline on a lattice fixed to the world,
// so every tile that reads it reads the same. Only parameters come out of it: no stall is placed or refused here.

const STEP=.5,MAX_CELLS=700000,KEEP=14000,SLAB=3,BIN=.5;
const TAU=Math.PI*2,DEG=Math.PI/180;

/**
 * Line pixels of a lot: {x,z,w (ridge strength),a (direction of the line, 0..pi)} plus a direction histogram,
 * or null where the photograph does not cover the lot. polys: [{outer,holes,box}]; imagery: {color(x,z,out)}.
 */
export function lineEvidence(polys,imagery,{box=null,blocked=null}={}) {
  if (!imagery) return null;
  let [w,n,e,s]=box ?? polys.reduce((b,p)=>[Math.min(b[0],p.box[0]),Math.min(b[1],p.box[1]),Math.max(b[2],p.box[2]),Math.max(b[3],p.box[3])],[Infinity,Infinity,-Infinity,-Infinity]);
  // A lot larger than the reading's limit is read over a window at its middle, the same window for everyone.
  const side=Math.sqrt(MAX_CELLS)*STEP;
  if ((e-w)*(s-n)>side*side) {
    const cx=(w+e)/2,cz=(n+s)/2,hw=Math.min((e-w)/2,side*side/(s-n)/2),hz=Math.min((s-n)/2,side*side/(e-w)/2);
    [w,n,e,s]=[cx-Math.max(hw,side/2*.6),cz-Math.max(hz,side/2*.6),cx+Math.max(hw,side/2*.6),cz+Math.max(hz,side/2*.6)];
  }
  const i0=Math.floor(w/STEP),j0=Math.floor(n/STEP),W=Math.ceil(e/STEP)-i0,H=Math.ceil(s/STEP)-j0;
  if (W<8 || H<8 || W*H>MAX_CELLS*1.3) return null;
  const mask=new Uint8Array(W*H),lum=new Float32Array(W*H),c=[0,0,0];
  for (const p of polys) for (let j=0;j<H;j++) {
    const z=(j0+j+.5)*STEP;
    if (z<p.box[1] || z>p.box[3]) continue;
    const xs=[];
    for (const ring of [p.outer,...(p.holes ?? [])]) for (let a=0,b=ring.length-1;a<ring.length;b=a++) {
      const [ax,az]=ring[b],[bx,bz]=ring[a];
      if ((az>z)!==(bz>z)) xs.push(ax+(bx-ax)*(z-az)/(bz-az));
    }
    xs.sort((a,b)=>a-b);
    for (let k=0;k+1<xs.length;k+=2) for (let i=Math.max(0,Math.ceil(xs[k]/STEP-.5)-i0);i<W && (i0+i+.5)*STEP<xs[k+1];i++) mask[j*W+i]=1;
  }
  let inside=0,missing=0;
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
    const o=j*W+i;
    if (!mask[o]) continue;
    const x=(i0+i+.5)*STEP,z=(j0+j+.5)*STEP;
    if (blocked?.(x,z)) {mask[o]=0;continue;}
    inside++;
    if (!imagery.color(x,z,c)) {mask[o]=0;missing++;continue;}
    lum[o]=(c[0]+c[1]+c[2])/3;
  }
  if (inside<400 || missing>inside*.12) return null;
  // Thin bright lines: a strongly negative second derivative across, a small one along. The derivatives are pooled over
  // their neighbours (1-2-1), or a line a pixel wide reads as running nearer the lattice's own ways than it does.
  const XX=new Float32Array(W*H),ZZ=new Float32Array(W*H),XZ=new Float32Array(W*H),ok=new Uint8Array(W*H);
  for (let j=2;j<H-2;j++) for (let i=2;i<W-2;i++) {
    const o=j*W+i;
    if (!mask[o] || !mask[o-1] || !mask[o+1] || !mask[o-W] || !mask[o+W] || !mask[o-W-1] || !mask[o-W+1] || !mask[o+W-1] || !mask[o+W+1]) continue;
    const L=lum[o];
    XX[o]=lum[o-1]-2*L+lum[o+1];ZZ[o]=lum[o-W]-2*L+lum[o+W];XZ[o]=(lum[o+W+1]-lum[o-W+1]-lum[o+W-1]+lum[o-W-1])/4;ok[o]=1;
  }
  const list=[];
  for (let j=3;j<H-3;j++) for (let i=3;i<W-3;i++) {
    const o=j*W+i;
    if (!ok[o]) continue;
    let xx=0,zz=0,xz=0,t=0;
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
      const q=o+b*W+a;
      if (!ok[q]) continue;
      const k=(2-Math.abs(a))*(2-Math.abs(b));
      xx+=XX[q]*k;zz+=ZZ[q]*k;xz+=XZ[q]*k;t+=k;
    }
    if (t<12) continue;
    // Strength from the cell's own curvature; direction from the pooled one.
    const ox=XX[o],oz=ZZ[o],oxz=XZ[o],om=(ox+oz)/2,od=Math.sqrt((ox-oz)*(ox-oz)/4+oxz*oxz),l1=om-od,l2=om+od;
    if (l1>-9 || Math.abs(l2)>-l1*.55) continue;
    xx/=t;zz/=t;xz/=t;
    const pm=(xx+zz)/2,pd=Math.sqrt((xx-zz)*(xx-zz)/4+xz*xz),p2=pm+pd;
    let ax=p2-zz,az=xz;
    if (Math.abs(ax)+Math.abs(az)<1e-6) {ax=xz;az=p2-xx;}
    if (Math.abs(ax)+Math.abs(az)<1e-6) {ax=1;az=0;}
    const k=Math.hypot(ax,az);ax/=k;az/=k;
    list.push({x:(i0+i+.5)*STEP,z:(j0+j+.5)*STEP,w:-l1-Math.abs(l2)*.5,a:((Math.atan2(az,ax)%Math.PI)+Math.PI)%Math.PI});
  }
  list.sort((p,q)=>q.w-p.w || p.x-q.x || p.z-q.z);
  const kept=list.slice(0,KEEP),hist=new Float64Array(180);
  for (const p of kept) {const b=Math.round(p.a/DEG)%180;for (let k=-2;k<=2;k++) hist[(b+k+180)%180]+=p.w*(3-Math.abs(k));}
  return {pixels:kept,hist,area:inside*STEP*STEP,cells:{mask,W,H,i0,j0,step:STEP}};
}

/** Directions (radians, 0..pi) where the histogram peaks, strongest first. */
export function peaks(hist,count=3) {
  const out=[];
  for (let k=0;k<180;k++) {
    const v=hist[k];
    if (v>0 && v>=hist[(k+179)%180] && v>hist[(k+1)%180]) {
      const a=hist[(k+179)%180],b=hist[(k+1)%180],d=a-2*v+b,off=d<0?(a-b)/(2*d):0;
      out.push({a:((k+off)*DEG+Math.PI)%Math.PI,w:v});
    }
  }
  return out.sort((p,q)=>q.w-p.w).slice(0,count);
}

const wrap=a=>{a%=Math.PI;return a<0?a+Math.PI:a;};
const turn=(a,b)=>{const d=wrap(a-b);return Math.min(d,Math.PI-d);};

/**
 * Separator pixels for rows running at theta, stalls at slant alpha (pi/2: square): each pixel's lean
 * (+1, -1, 0 for square) and where its line meets v=0 (u'). Pixels along the row are spine lines (lean 2).
 */
export function project(pixels,theta,alpha,tol=10*DEG) {
  const c=Math.cos(theta),s=Math.sin(theta),cot=Math.cos(alpha)/Math.sin(alpha),out=[];
  for (const p of pixels) {
    const d=wrap(p.a-theta),u=p.x*c+p.z*s,v=-p.x*s+p.z*c;
    if (turn(d,0)<tol) {out.push({u,v,w:p.w,lean:2,up:u});continue;}
    let lean=null;
    if (Math.abs(d-alpha)<tol) lean=alpha>Math.PI/2-1e-3?0:1;
    else if (Math.abs(d-(Math.PI-alpha))<tol) lean=-1;
    if (lean===null) continue;
    out.push({u,v,w:p.w,lean,up:u-v*cot*(lean || 0)*1});
  }
  return out;
}

// Coarse pitch ranking only. Rotate from the nearest tabulated angle
// (residual at most pi/1024) instead of two trig calls per pixel per pitch.
const PHASES=1024,ANGLE=TAU/PHASES;
const phaseSin=Float64Array.from({length:PHASES},(_,i)=>Math.sin(i*ANGLE));
function rankPower(slabs,norm,p) {
  let sum=0;
  for (const {samples} of slabs) {
    let re=0,im=0;
    for (let i=0;i<samples.length;i+=2) {
      const t=samples[i]/p,k=Math.floor(t/ANGLE+.5),d=t-k*ANGLE,w=samples[i+1];
      const s=phaseSin[k&1023],c=phaseSin[(k+256)&1023],a=1-d*d*.5;
      re+=w*(c*a-s*d);im+=w*(s*a+c*d);
    }
    sum+=re*re+im*im;
  }
  return sum/norm;
}

// Every trial pitch uses the same pixels and slab membership. Keep the first
// appearance order of slabs and the original addition order inside each one.
function prepareComb(list,slab) {
  const groups=new Map();
  let total=0;
  for (const q of list) {
    if (q.lean===2) continue;
    const k=Math.floor(q.v/slab)*4+(q.lean+1);
    let e=groups.get(k);
    if (!e) groups.set(k,e={samples:[],norm:0});
    e.samples.push(TAU*q.up,q.w);
    e.norm+=q.w*q.w;
    total+=q.w;
  }
  const slabs=[...groups.values()];
  let norm=0,maxCount=0;
  for (const e of slabs) {norm+=e.norm;maxCount=Math.max(maxCount,e.samples.length/2);}
  return {total,maxCount,rank:p=>rankPower(slabs,norm,p),power(p) {
    if (!norm) return 0;
    let power=0;
    for (const {samples} of slabs) {
      let re=0,im=0;
      for (let i=0;i<samples.length;i+=2) {
        const t=samples[i]/p,w=samples[i+1];
        re+=w*Math.cos(t);im+=w*Math.sin(t);
      }
      power+=re*re+im*im;
    }
    return power/norm;
  }};
}

export function comb(list,p,slab=SLAB) {
  const {power,total}=prepareComb(list,slab);
  return {power:power(p),total};
}

/** The best pitch in [lo,hi] (along the row), refined: {pitch, strength (peak over the median of the range)}. */
export function bestPitch(list,lo,hi) {
  const coarse=[],{power,rank,maxCount}=prepareComb(list,SLAB);
  const fast=maxCount>1 && list.length>=64 && lo>=2 && list.every(q=>q.lean===2 || Math.abs(q.up)<300000 && q.w>0);
  for (let p=lo;p<=hi+1e-9;p+=.03) coarse.push([p,fast?rank(p):power(p)]);
  if (!coarse.length) return null;
  // The second-order rotation errs by <6e-9 per component here.
  // Cauchy bounds the squared sum / norm by the largest slab count.
  // Resolve any close ranking with the original arithmetic, including
  // ties at the median. Never return an approximate score or pitch.
  const sorted=coarse.slice().sort((a,b)=>a[1]-b[1]),m=sorted.length>>1;
  if (fast) {
    const tol=5e-8*maxCount,near=i=>i>0 && i<sorted.length && sorted[i][1]-sorted[i-1][1]<=tol;
    if (near(m) || near(m+1) || near(sorted.length-1)) {
      for (const q of coarse) q[1]=power(q[0]);
      sorted.sort((a,b)=>a[1]-b[1]);
    } else {
      // Only these two samples participate in the refinement and score.
      sorted[m][1]=power(sorted[m][0]);
      sorted.at(-1)[1]=power(sorted.at(-1)[0]);
    }
  }
  const median=sorted[m][1] || 1e-9;
  let [p,best]=coarse.reduce((m,q)=>q[1]>m[1]?q:m);
  for (const step of [.01,.0033]) {
    for (const t of [p-step*2,p-step,p+step,p+step*2]) {const v=power(t);if (v>best) {best=v;p=t;}}
  }
  return {pitch:p,strength:best/Math.max(median,1e-9),power:best};
}

/**
 * Across the lot, how much stall-line comb and spine line stands at each v (bins of half a metre):
 * {v0, rows:Float64Array, spines:Float64Array, length:Float64Array (metres of lot along u at each bin)}.
 */
export function across(list,cells,theta,p) {
  const c=Math.cos(theta),s=Math.sin(theta),{mask,W,H,i0,j0,step}=cells;
  let v0=Infinity,v1=-Infinity;
  for (let j=0;j<H;j+=2) for (let i=0;i<W;i+=2) if (mask[j*W+i]) {const x=(i0+i+.5)*step,z=(j0+j+.5)*step,v=-x*s+z*c;if (v<v0) v0=v;if (v>v1) v1=v;}
  if (!(v1>v0)) return null;
  v0=Math.floor(v0/BIN)*BIN;
  const n=Math.ceil((v1-v0)/BIN)+1,length=new Float64Array(n),re=new Float64Array(n),im=new Float64Array(n),spines=new Float64Array(n);
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (mask[j*W+i]) {const x=(i0+i+.5)*step,z=(j0+j+.5)*step,b=Math.floor((-x*s+z*c-v0)/BIN);if (b>=0 && b<n) length[b]+=step*step/BIN;}
  for (const q of list) {
    const b=Math.floor((q.v-v0)/BIN);
    if (b<0 || b>=n) continue;
    if (q.lean===2) {spines[b]+=q.w;continue;}
    const t=TAU*q.up/p;
    re[b]+=q.w*Math.cos(t);im[b]+=q.w*Math.sin(t);
  }
  const rows=new Float64Array(n);
  for (let b=0;b<n;b++) {const l=Math.max(length[b],12);rows[b]=Math.hypot(re[b],im[b])/l;spines[b]/=l;}
  return {v0,bin:BIN,rows,spines,length};
}

/** Phase of the lines (u where one crosses its head line), from every separator pixel moved along its line to the head. */
export function phaseOf(list,p,headOf) {
  let re=0,im=0,all=0;
  for (const q of list) {
    if (q.lean===2) continue;
    const h=headOf(q);
    if (!h) continue;
    const t=TAU*(q.u-(q.v-h.v)*h.cot)/p;
    re+=q.w*Math.cos(t);im+=q.w*Math.sin(t);all+=q.w;
  }
  if (!all) return null;
  return {phase:((Math.atan2(im,re)/TAU*p)%p+p)%p,sure:Math.hypot(re,im)/all};
}
/** Does the picture show a car here? Cars differ from the pavement between and around them. */
export function occupied(p,evidence,imagery) {
  if (!evidence || !imagery) return null;
  const c=[0,0,0],read=(f,u)=>imagery.color(p.x+p.fx*f+p.ux*u,p.z+p.fz*f+p.uz*u,c)?[(c[0]+c[1]+c[2])/3,(Math.max(...c)-Math.min(...c))/Math.max(40,Math.max(...c))]:null;
  const inside=[],around=[];
  for (const f of [-1.3,-.6,0,.6,1.3]) for (const u of [-.4,.4]) {const v=read(f,u);if (v) inside.push(v);}
  for (const f of [p.depth/2+2,p.depth/2+3.2,p.depth/2+4.4]) for (const u of [-1,0,1]) {const v=read(-f,u);if (v) around.push(v[0]);}
  if (inside.length<6 || around.length<5) return null;
  around.sort((a,b)=>a-b);
  const base=around[around.length>>1],mean=inside.reduce((s,v)=>s+v[0],0)/inside.length,colour=inside.reduce((s,v)=>s+v[1],0)/inside.length;
  // Bodies differ from pavement; glass, roof and shade differ from one another.
  const busy=Math.sqrt(inside.reduce((s,v)=>s+(v[0]-mean)**2,0)/inside.length);
  // A remote bank has no surveyed aisle. Its reference strip can land
  // on a pale kerb or planted spine, and blue-grey asphalt can be quite
  // saturated. Require variation across the body itself in these bays.
  if (p.remoteBank && busy<13) return 0;
  return Math.abs(mean-base)/14+busy/13+Math.max(0,colour-.1)/.12>2?1:0;
}


/**
 * Is a car standing in this stall, by the survey's returns (data/lidar vehicleCells)? Over the stall's middle (3.6 m along it,
 * 1.2 m across) car-height returns must be a good share of all returns there (a share: tiles read the survey at different densities). -> true, false, or null where the
 * survey does not cover the stall. Trees are not cars where the survey classifies them; shade and stains have no height.
 */
export function parkedAt(vehicles,x,z,fx,fz,ux,uz) {
  if (!vehicles) return null;
  const {bounds:[w,n],step,cols,rows,car,bare,tall}=vehicles;
  let c=0,b=0,t=0,seen=0;
  for (let f=-1.75;f<=1.75;f+=.5) for (let r=-.6;r<=.6;r+=.6) {
    const k=Math.floor((x+fx*f+ux*r-w)/step),j=Math.floor((z+fz*f+uz*r-n)/step);
    if (k<0 || j<0 || k>=cols || j>=rows) return null;
    const o=j*cols+k;
    c+=car[o];b+=bare[o];t+=tall[o];seen+=car[o]+bare[o]+tall[o]>0?1:0;
  }
  if (seen<8) return null;
  // Shares, not counts: tiles read the survey at different densities.
  const all=c+b+t;
  return all<6?null:{car:c>=2 && c>=all*.35,tall:t>=3 && t>=all*.35,c,t,all};
}
export {wrap,turn,DEG};
