// Is a step in the ground upright? Asked of the laser's own returns (data/lidar/step-points.js): those along a few metres of the step are laid over one
// another by how far across it they lie, and a ramp is fitted between the level below and the level above. A wall's ramp is a hand wide, a mown
// bank's as wide as the bank is high and more. On 97 steps looked up in photographs the ramp's steepness parts the two far better than the 1 m survey does.
const CELL=2,ALONG=2.5,ACROSS=3.2,MOST=60,FEW=10;
const WIDTHS=[.15,.5,.9,1.5,2.5];

/** The returns by cells of 2 m: near(x,z,r,visit(x,z,y)). */
export function laserGround(steps) {
  if (!steps?.x?.length) return null;
  const {bounds:[w,n,e,s],x,z,y}=steps,cols=Math.ceil((e-w)/CELL),rows=Math.ceil((s-n)/CELL),start=new Uint32Array(cols*rows+1),cell=i=>Math.min(rows-1,Math.max(0,Math.floor((z[i]-n)/CELL)))*cols+Math.min(cols-1,Math.max(0,Math.floor((x[i]-w)/CELL)));
  for (let i=0;i<x.length;i++) start[cell(i)+1]++;
  for (let c=0;c<cols*rows;c++) start[c+1]+=start[c];
  const at=start.slice(),order=new Uint32Array(x.length);
  for (let i=0;i<x.length;i++) order[at[cell(i)]++]=i;
  return {bounds:steps.bounds,near(px,pz,r,visit) {
    for (let j=Math.max(0,Math.floor((pz-r-n)/CELL));j<=Math.min(rows-1,Math.floor((pz+r-n)/CELL));j++) {
      const a=Math.max(0,Math.floor((px-r-w)/CELL)),b=Math.min(cols-1,Math.floor((px+r-w)/CELL));
      if (a<=b) for (let k=start[j*cols+a];k<start[j*cols+b+1];k++) {const i=order[k];visit(x[i],z[i],y[i]);}
    }
  }};
}

/**
 * The step across a line at x,z; ux,uz: toward the high side. -> {rise, wide (metres the ramp takes), shift (of its middle toward the high side), before, behind
 * (slopes of the ground on both sides), err (mean misfit, m), n} or null where too few returns say anything.
 */
export function laserStep(laser,x,z,ux,uz) {
  const o=[],t=[],y=[];
  laser.near(x,z,Math.hypot(ALONG,ACROSS),(px,pz,py)=>{
    const a=(px-x)*ux+(pz-z)*uz,b=(pz-z)*ux-(px-x)*uz;
    if (Math.abs(a)<ACROSS && Math.abs(b)<ALONG) {o.push(a);t.push(b);y.push(py);}
  });
  if (o.length<FEW) return null;
  // Of many returns every so-manieth will do.
  const every=Math.ceil(o.length/MOST);
  let N=0;
  for (let i=0;i<o.length;i+=every) {o[N]=o[i];t[N]=t[i];y[N]=y[i];N++;}
  // How the foot runs up along the step: that is the street's slope, not the step's.
  let k=0,st=0,sy=0,stt=0,sty=0,above=0;
  for (let i=0;i<N;i++) {if (o[i]<-.6) {k++;st+=t[i];sy+=y[i];stt+=t[i]*t[i];sty+=t[i]*y[i];} else if (o[i]>.9) above++;}
  if (k<3 || above<3) return null;
  const d=k*stt-st*st;
  let g=k>5 && d>1e-6?(k*sty-st*sy)/d:0;
  if (Math.abs(g)>.25) g=0;
  const low=(sy-g*st)/k;
  for (let i=0;i<N;i++) y[i]-=low+g*t[i];
  // In order across, with running sums: a ramp then costs the same however many returns there are.
  const by=Array.from({length:N},(_,i)=>i).sort((a,b)=>o[a]-o[b]);
  for (let i=0;i<N;i++) {
    const a=O[i]=o[by[i]],h=Y[i]=y[by[i]],q=i*6,r=q+6;
    P[r]=P[q]+1;P[r+1]=P[q+1]+a;P[r+2]=P[q+2]+a*a;P[r+3]=P[q+3]+h;P[r+4]=P[q+4]+a*h;P[r+5]=P[q+5]+h*h;
  }
  // The best place for every width by least squares, then the best width by what is left over once strays count for no more than .4 m.
  let best=null;
  const attempt=q=>{if (q) {q.err=misfit(q,N);if (!best || q.err<best.err*.93-.001) best=q;}}; // the wider ramp has to earn it
  for (const wide of WIDTHS) {
    let first=null;
    for (let shift=-1.6;shift<1.7;shift+=.2) {const q=ramp(N,wide,shift);if (q && (!first || q.left<first.left)) first=q;}
    if (first) for (const by of [-.1,.1]) {const q=ramp(N,wide,first.shift+by);if (q && q.left<first.left) first=q;}
    attempt(first);
  }
  return best && {rise:best.rise,wide:best.wide,shift:best.shift,before:best.before,behind:best.behind,err:best.err,n:o.length};
}

const O=new Float64Array(MOST+1),Y=new Float64Array(MOST+1),P=new Float64Array((MOST+2)*6),M=new Float64Array(20);
const before=(N,v)=>{let a=0,b=N;while (a<b) {const m=a+b>>1;if (O[m]<v) a=m+1;else b=m;}return a;};
/** Least squares of a level, a ramp `wide` across about `shift`, and a slope of its own on either side. */
function ramp(N,wide,shift) {
  const e=shift-wide/2,f=shift+wide/2,i=before(N,e)*6,j=before(N,f)*6,k=N*6,l0=P[i],l1=P[i+1]-e*l0,l2=P[i+2]-2*e*P[i+1]+e*e*l0,ly=P[i+4]-e*P[i+3];
  const h0=P[k]-P[j],h1=P[k+1]-P[j+1]-f*h0,h2=P[k+2]-P[j+2]-2*f*(P[k+1]-P[j+1])+f*f*h0,hy=P[k+3]-P[j+3],hoy=P[k+4]-P[j+4]-f*hy;
  const m0=P[j]-P[i],mo=P[j+1]-P[i+1],my=P[j+3]-P[i+3],r1=(mo-e*m0)/wide,r2=(P[j+2]-P[i+2]-2*e*mo+e*e*m0)/(wide*wide),ry=(P[j+4]-P[i+4]-e*my)/wide;
  M[0]=N;M[1]=M[5]=r1+h0;M[2]=M[10]=l1;M[3]=M[15]=h1;M[6]=r2+h0;M[7]=M[11]=0;M[8]=M[16]=h1;M[12]=l2+.05;M[13]=M[17]=0;M[18]=h2+.05;
  const b0=M[4]=P[k+3],b1=M[9]=ry+hy,b2=M[14]=ly,b3=M[19]=hoy;
  for (let p=0;p<4;p++) {
    if (Math.abs(M[p*6])<1e-9) return null;
    for (let r=p+1;r<4;r++) {const g=M[r*5+p]/M[p*6];if (g) for (let q=p;q<5;q++) M[r*5+q]-=g*M[p*5+q];}
  }
  const c3=M[19]/M[18],c2=(M[14]-M[13]*c3)/M[12],c1=(M[9]-M[8]*c3-M[7]*c2)/M[6],c0=(M[4]-M[3]*c3-M[2]*c2-M[1]*c1)/M[0];
  return {level:c0,rise:c1,wide,shift,before:c2,behind:c3,left:P[k+5]-c0*b0-c1*b1-c2*b2-c3*b3};
}
function misfit({level,rise,wide,shift,before,behind},N) {
  let s=0;
  for (let i=0;i<N;i++) {const a=O[i]-shift;s+=Math.min(.4,Math.abs(Y[i]-level-rise*Math.max(0,Math.min(1,a/wide+.5))-before*Math.min(0,a+wide/2)-behind*Math.max(0,a-wide/2)));}
  return s/N;
}

/**
 * How upright a step is: metres up per metre across, 0 where the ground says nothing plain. The returns do not know a ramp narrower than a foot; a low
 * wall is one all the same where they lie close to it.
 */
export const upright=q=>!q || q.rise<.4 || Math.abs(q.before)>.35 || q.behind>.45 || q.behind<-.35 || q.err>.1+.05*q.rise?0:Math.max(q.rise/Math.max(.3,q.wide),q.wide<.2 && q.rise>=.55 && q.err<.07?3.4:0);
