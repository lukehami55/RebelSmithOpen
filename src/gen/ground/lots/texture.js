// Reads stall rows out of imagery. Painted lines and parked cars repeat every 2.4 to 3.2 m
// along a row, so a row is a strip where an oriented comb answers strongly. Everything here
// looks at most 24 m around a point, so adjoining tiles read the same rows.
export const STEP=.5;
const SPAN=9,HALF_V=2.25,SIGMA_U=4.2,SIGMA_V=1.9,WAVE=2.78,ANGLES=30,LEAN=38*Math.PI/180;

/** Local-contrast brightness on a world-aligned lattice, zero outside the zone. zone: Uint8 1 m grid. */
export function contrastRaster(imagery,zone) {
  const {bounds,step:zs,cols:zc,rows:zr,data:zd}=zone,[w,n]=bounds,k=Math.round(zs/STEP),cols=zc*k,rows=zr*k;
  const lum=new Float32Array(cols*rows),on=new Uint8Array(cols*rows),c=[0,0,0];
  for (let r=0;r<rows;r++) for (let q=0;q<cols;q++) {
    if (!zd[Math.floor(r/k)*zc+Math.floor(q/k)]) continue;
    const i=r*cols+q;
    if (!imagery.color(w+(q+.5)*STEP,n+(r+.5)*STEP,c)) continue;
    lum[i]=(c[0]+c[1]+c[2])/3;on[i]=1;
  }
  const mean=box(lum,on,cols,rows,3),high=new Float32Array(cols*rows),square=new Float32Array(cols*rows);
  for (let i=0;i<high.length;i++) if (on[i]) {high[i]=lum[i]-mean[i];square[i]=high[i]*high[i];}
  const spread=box(square,on,cols,rows,6),out=new Float32Array(cols*rows);
  for (let i=0;i<out.length;i++) if (on[i]) out[i]=Math.max(-2.5,Math.min(2.5,high[i]/(Math.sqrt(spread[i])+3)));
  return {bounds,cols,rows,data:out,on};
}

/** Mean over a square of 2r+1 cells, counting only cells that are on. */
function box(src,on,cols,rows,r) {
  const sum=new Float64Array(cols*rows),count=new Uint16Array(cols*rows),out=new Float32Array(cols*rows);
  for (let y=0;y<rows;y++) {
    let s=0,t=0;
    for (let x=-r;x<cols;x++) {
      if (x+r<cols) {const i=y*cols+x+r;if (on[i]) {s+=src[i];t++;}}
      if (x-r-1>=0) {const i=y*cols+x-r-1;if (on[i]) {s-=src[i];t--;}}
      if (x>=0) {sum[y*cols+x]=s;count[y*cols+x]=t;}
    }
  }
  for (let x=0;x<cols;x++) {
    let s=0,t=0;
    for (let y=-r;y<rows;y++) {
      if (y+r<rows) {const i=(y+r)*cols+x;s+=sum[i];t+=count[i];}
      if (y-r-1>=0) {const i=(y-r-1)*cols+x;s-=sum[i];t-=count[i];}
      if (y>=0) out[y*cols+x]=t?s/t:0;
    }
  }
  return out;
}

const kernels=new Map();
/**
 * Offsets and complex weights of one oriented comb: waves along theta, lines across them. With a lean the
 * comb's long axis follows the row (theta+lean) while its lines stay square to theta.
 */
function kernel(theta,wave,halfV=HALF_V,sigmaV=SIGMA_V,lean=0,span=SPAN,stepV=.75) {
  // Leans are only known to a few degrees; near ones share a comb.
  lean=Math.round(lean*32)/32;
  const key=`${Math.round(theta*2000)}|${wave}|${halfV}|${lean}|${span}`;
  if (kernels.has(key)) return kernels.get(key);
  const rc=Math.cos(theta+lean),rs=Math.sin(theta+lean),c=Math.cos(theta),s=Math.sin(theta),du=[],dv=[],re=[],im=[],weight=[];
  let total=0,mr=0,mi=0;
  for (let u=-span;u<=span;u+=STEP) for (let v=-halfV;v<=halfV+1e-6;v+=stepV) {
    const g=Math.exp(-u*u/(2*SIGMA_U*SIGMA_U)-v*v/(2*sigmaV*sigmaV)),a=2*Math.PI*u*Math.cos(lean)/wave;
    du.push(Math.round((u*rc-v*s)/STEP));dv.push(Math.round((u*rs+v*c)/STEP));
    re.push(g*Math.cos(a));im.push(g*Math.sin(a));weight.push(g);
    total+=g;mr+=g*Math.cos(a);mi+=g*Math.sin(a);
  }
  for (let i=0;i<re.length;i++) {re[i]=(re[i]-weight[i]*mr/total)/total;im[i]=(im[i]-weight[i]*mi/total)/total;}
  const out={du:Int32Array.from(du),dv:Int32Array.from(dv),re:Float32Array.from(re),im:Float32Array.from(im),n:re.length,margin:Math.max(...du.map(Math.abs),...dv.map(Math.abs)),cols:0,flat:null};
  if (kernels.size>6000) kernels.clear();
  kernels.set(key,out);
  return out;
}

/** Response {re,im,a} of a comb at raster cell (q,r). Lines are bright where the phase is zero. */
export function respond(raster,q,r,k) {
  const {cols,rows,data}=raster,m=k.margin,n=k.n,kr=k.re,ki=k.im;
  let re=0,im=0;
  // Away from the edges every sample is inside: walk flat offsets.
  if (q>=m && r>=m && q<cols-m && r<rows-m) {
    if (k.cols!==cols) {k.cols=cols;k.flat=Int32Array.from(k.du,(d,i)=>d+k.dv[i]*cols);}
    const flat=k.flat,base=r*cols+q;
    for (let i=0;i<n;i++) {
      const v=data[base+flat[i]];
      re+=v*kr[i];im+=v*ki[i];
    }
    return {re,im,a:Math.sqrt(re*re+im*im)};
  }
  for (let i=0;i<n;i++) {
    const x=q+k.du[i],y=r+k.dv[i];
    if (x<0 || y<0 || x>=cols || y>=rows) continue;
    const v=data[y*cols+x];
    re+=v*kr[i];im+=v*ki[i];
  }
  return {re,im,a:Math.sqrt(re*re+im*im)};
}
export const cellOf=(raster,x,z)=>[Math.round((x-raster.bounds[0])/STEP-.5),Math.round((z-raster.bounds[1])/STEP-.5)];
export const pointOf=(raster,q,r)=>[raster.bounds[0]+(q+.5)*STEP,raster.bounds[1]+(r+.5)*STEP];
export const combAt=(raster,x,z,theta,wave=WAVE,lean=0)=>respond(raster,...cellOf(raster,x,z),kernel(theta,wave,HALF_V,SIGMA_V,lean));

/**
 * Nodes of stall rows: {x,z,theta (wave direction),wave,phi (row minus wave direction),rho,pitch,width,double,score,phase}.
 * phase is in pitches: a line crosses the row where s/pitch + phase is whole, s measured from the node along rho.
 */
export function readRows(raster,{floor=.23,strong=.29}={}) {
  const {cols,rows,on}=raster,angles=Array.from({length:ANGLES},(_,i)=>i*Math.PI/ANGLES);
  const wide=angles.map(a=>kernel(a,WAVE)),quick=angles.map(a=>kernel(a,WAVE,HALF_V,SIGMA_V,0,9,1.5));
  // 1. A coarse look everywhere, then a fine one near whatever answered.
  const C=8,cc=Math.floor(cols/C),cr=Math.floor(rows/C),coarse=new Float32Array(cc*cr),lead=new Uint8Array(cc*cr);
  for (let j=0;j<cr;j++) for (let i=0;i<cc;i++) {
    const q=i*C+4,r=j*C+4;
    if (!on[r*cols+q]) continue;
    for (let k=0;k<ANGLES;k++) {
      const {a}=respond(raster,q,r,quick[k]);
      if (a>coarse[j*cc+i]) {coarse[j*cc+i]=a;lead[j*cc+i]=k;}
    }
  }
  const F=4,fc=Math.floor(cols/F),fr=Math.floor(rows/F),fine=new Float32Array(fc*fr),best=new Uint8Array(fc*fr),slant=new Int8Array(fc*fr);
  for (let j=0;j<fr;j++) for (let i=0;i<fc;i++) {
    const q=i*F+2,r=j*F+2;
    if (!on[r*cols+q]) continue;
    const ks=new Set();
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
      const x=(i>>1)+a,y=(j>>1)+b;
      if (x<0 || y<0 || x>=cc || y>=cr || coarse[y*cc+x]<floor*.6) continue;
      ks.add(lead[y*cc+x]);
    }
    if (!ks.size) continue;
    const look=k=>{const {a}=respond(raster,q,r,wide[k]);if (a>fine[j*fc+i]) {fine[j*fc+i]=a;best[j*fc+i]=k;}};
    for (const k of ks) look(k);
    const near=best[j*fc+i];
    for (const d of [-1,1]) {const k=(near+d+ANGLES)%ANGLES;if (!ks.has(k)) {ks.add(k);look(k);}}
    // A slanted row is too shallow for a square comb: try ones that lie along it.
    const square=fine[j*fc+i];
    if (square>.1 && square<.245) for (const k of [near,(near+1)%ANGLES,(near+ANGLES-1)%ANGLES]) for (const l of [-1,1]) {
      const {a}=respond(raster,q,r,kernel(angles[k],WAVE,HALF_V,SIGMA_V,l*LEAN));
      if (a>fine[j*fc+i] && a>square*1.12) {fine[j*fc+i]=a;best[j*fc+i]=k;slant[j*fc+i]=l;}
    }
  }
  // 2. Local peaks become nodes: one per 7 m along a row and 3 m across it.
  const peaks=[];
  for (let j=0;j<fr;j++) for (let i=0;i<fc;i++) {
    const a=fine[j*fc+i];
    if (a<floor) continue;
    const t=angles[best[j*fc+i]],lean=slant[j*fc+i]*LEAN,c=Math.cos(t+lean),s=Math.sin(t+lean);
    let top=true;
    for (let y=-4;y<=4 && top;y++) for (let x=-4;x<=4;x++) {
      if (!x && !y) continue;
      const u=Math.abs(x*c+y*s)*2,v=Math.abs(-x*s+y*c)*2;
      if (u>4.5 || v>3) continue;
      const jj=j+y,ii=i+x;
      if (ii<0 || jj<0 || ii>=fc || jj>=fr) continue;
      const b=fine[jj*fc+ii];
      if (b>a || b===a && (y<0 || y===0 && x<0)) {top=false;break;}
    }
    if (top) peaks.push({q:i*F+2,r:j*F+2,theta:t,lean,a});
  }
  const nodes=[];
  for (const p of peaks) {
    const node=refine(raster,p);
    if (node && node.score>=strong*.8) nodes.push(node);
  }
  return nodes;
}

function refine(raster,{q,r,theta,lean:guess}) {
  let [x,z]=pointOf(raster,q,r),wave=WAVE,top={a:0};
  // Spacing, then direction, then spacing again: a short climb to the best comb.
  const start=theta,attempt=(t,w)=>{const v=respond(raster,q,r,kernel(t,w,HALF_V,SIGMA_V,guess));if (v.a>top.a) top={...v,theta:t,wave:w};};
  for (const w of [2.5,2.62,2.74,2.86,2.98,3.1]) attempt(start,w);
  for (let d=-7.5;d<=7.5;d+=1.5) if (d) attempt(start+d*Math.PI/180,top.wave ?? WAVE);
  if (top.a) for (const w of [top.wave-.12,top.wave+.12]) attempt(top.theta,w);
  if (!top.a) return null;
  theta=top.theta;wave=top.wave;
  // 3. Which way does the strip run? The long axis of what answers the same comb around here.
  const reach=f=>{
    let s=0;
    for (const d of [-13,-10,-7,7,10,13]) s+=Math.min(.5,combAt(raster,x+Math.cos(theta+f)*d,z+Math.sin(theta+f)*d,theta,wave,guess).a);
    return s/6;
  };
  let phi=0,w0=0,mx=0,mz=0,xx=0,zz=0,xz=0;
  const cells=[];
  for (let j=-4;j<=4;j++) for (let i=-4;i<=4;i++) {
    const dx=i*3.2,dz=j*3.2,r2=dx*dx+dz*dz;
    if (r2>170) continue;
    const a=Math.max(0,combAt(raster,x+dx,z+dz,theta,wave,guess).a-.13),g=a*a*Math.exp(-r2/160);
    cells.push([dx,dz,g]);w0+=g;mx+=dx*g;mz+=dz*g;
  }
  mx/=w0 || 1;mz/=w0 || 1;
  for (const [dx,dz,g] of cells) {xx+=(dx-mx)**2*g;zz+=(dz-mz)**2*g;xz+=(dx-mx)*(dz-mz)*g;}
  const spin=.5*Math.atan2(2*xz,xx-zz),half=Math.hypot((xx-zz)/2,xz),stretch=((xx+zz)/2+half)/Math.max(1e-9,(xx+zz)/2-half);
  let lean=spin-theta;
  lean-=Math.round(lean/Math.PI)*Math.PI;
  if (stretch>1.45 && Math.abs(lean)>.21 && Math.abs(lean)<1 && reach(lean)>reach(0)*1.04) phi=lean;
  else if (guess && reach(guess)>reach(0)*1.04) phi=guess;
  const rho=theta+phi,c=Math.cos(rho),s=Math.sin(rho);
  // 4. Profile across the strip, averaged along it.
  const raw=[],ct=Math.cos(theta),st=Math.sin(theta);
  for (let v=-10.5;v<=10.5;v+=.5) {
    let re=0,im=0;
    for (const d of [-5,-2.5,0,2.5,5]) {
      const dx=c*d-s*v,dz=s*d+c*v,px=x+dx,pz=z+dz,[q1,r1]=cellOf(raster,px,pz),[ax,az]=pointOf(raster,q1,r1);
      // Turn every reading to the node's own phase before adding.
      const w=respond(raster,q1,r1,kernel(theta,wave,.375,1)),turn=2*Math.PI*((ax-x)*ct+(az-z)*st)/wave;
      re+=w.re*Math.cos(turn)-w.im*Math.sin(turn);im+=w.im*Math.cos(turn)+w.re*Math.sin(turn);
    }
    raw.push(Math.hypot(re,im)/5);
  }
  const values=[];
  for (let i=1;i<raw.length-1;i++) values.push(raw[i]*.5+(raw[i-1]+raw[i+1])*.25);
  const mid=20,peak=Math.max(...values.slice(mid-4,mid+5)),cut=Math.max(.16,peak*.5);
  let lo=mid,hi=mid;
  for (let k=-4;k<=4;k++) if (values[mid+k]===peak) lo=hi=mid+k;
  const ok=i=>values[i]>cut || (values[i-1]>cut && values[i+1]>cut);
  while (lo>1 && ok(lo-1)) lo--;
  while (hi<values.length-2 && ok(hi+1)) hi++;
  const width=(hi-lo+1)*.5,centre=((lo+hi)/2-mid)*.5;
  if (width<3 || width>14.5) return null;
  x-=s*centre;z+=c*centre;
  const at=combAt(raster,x,z,theta,wave,phi);
  const inside=values.slice(lo,hi+1).reduce((a,b)=>a+b,0)/(hi-lo+1);
  const [rx,rz]=pointOf(raster,...cellOf(raster,x,z));
  // Phase at the raster cell the comb was read at, moved to the node.
  const shift=((x-rx)*Math.cos(theta)+(z-rz)*Math.sin(theta))/wave;
  const turn=p=>p-Math.floor(p);
  return {x,z,theta,wave,phi,rho,pitch:wave/Math.cos(phi),width,score:at.a,inside,phase:turn(shift-Math.atan2(at.im,at.re)/(2*Math.PI))};
}
