// Clipper's offsets (see clipper.js): every path is drawn at a distance, then the union tidies what overlaps.
import {NEGATIVE,POSITIVE,RANGE,UNION,addPath,begin,execute,windowCentre} from './clipper.js';
import {rings} from './clipper-out.js';

export const ROUND=0,MITER=1,CLOSED=0,BUTT=1,CAP=2,SQUARE=3;
const TWO_PI=6.28318530717959;
const round=a=>a<0?Math.ceil(a-.5):Math.floor(a+.5);
let xy=new Int32Array(4096),n=0,nx=new Float64Array(512),ny=new Float64Array(512),sx=new Int32Array(512),sy=new Int32Array(512);
let delta=0,sin=0,cos=0,perRad=0,miter=.5,sine=0,wide=false,cx=0,cy=0;

function put(x,y) {
  if (n+2>xy.length) {const b=new Int32Array(xy.length*2);b.set(xy);xy=b;}
  if (Math.abs(x-cx)>RANGE || Math.abs(y-cy)>RANGE) wide=true;
  xy[n++]=x;xy[n++]=y;
}
const area=p=>{
  let a=0;
  for (let i=0,j=p.length-1;i<p.length;j=i++) a+=(p[j].X+p[i].X)*(p[j].Y-p[i].Y);
  return -a*.5;
};

/** paths offset by delta, or null where numbers are too large for this arithmetic. */
export function offsetPaths(paths,by,join,end,miterLimit,arc) {
  delta=by;n=0;wide=false;
  cx=windowCentre(paths[0]?.[0]?.X ?? 0);cy=windowCentre(paths[0]?.[0]?.Y ?? 0);
  // Repeats are dropped first; the lowest point says which way round the outlines run.
  const list=[];
  let lowX=-1,low=null;
  for (const path of paths) {
    let high=path.length-1;
    if (high<0) continue;
    if (Math.abs(path[0].X-cx)>RANGE || Math.abs(path[0].Y-cy)>RANGE) return null;
    if (end===CLOSED) while (high>0 && path[0].X===path[high].X && path[0].Y===path[high].Y) high--;
    const q=[path[0]];
    let k=0;
    for (let i=1;i<=high;i++) {
      const p=path[i],l=q[q.length-1];
      if (Math.abs(p.X-cx)>RANGE || Math.abs(p.Y-cy)>RANGE) return null;
      if (l.X===p.X && l.Y===p.Y) continue;
      q.push(p);
      if (p.Y>q[k].Y || p.Y===q[k].Y && p.X<q[k].X) k=q.length-1;
    }
    if (end===CLOSED && q.length<3) continue;
    list.push(q);
    if (end!==CLOSED) continue;
    if (lowX<0 || q[k].Y>low.Y || q[k].Y===low.Y && q[k].X<low.X) {lowX=list.length-1;low=q[k];}
  }
  if (lowX>=0 && !(area(list[lowX])>=0)) for (const q of list) q.reverse();
  if (Math.abs(delta)<1e-20) return null;
  miter=miterLimit>2?2/(miterLimit*miterLimit):.5;
  const most=Math.abs(delta)*.25,y=arc<=0?.25:arc>most?most:arc,steps=3.14159265358979/Math.acos(1-y/Math.abs(delta));
  sin=Math.sin(TWO_PI/steps);cos=Math.cos(TWO_PI/steps);perRad=steps/TWO_PI;
  if (delta<0) sin=-sin;
  begin();
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,any=false;
  for (const q of list) {
    const len=q.length;
    if (delta<=0 && (len<3 || end!==CLOSED)) continue;
    n=0;
    if (len===1) dot(q[0],join,steps);
    else outline(q,join,end);
    if (wide) return null;
    addPath(xy,0,n>>1,0);
    for (let i=0;i<n;i+=2) {if (xy[i]<x0) x0=xy[i];if (xy[i]>x1) x1=xy[i];if (xy[i+1]<y0) y0=xy[i+1];if (xy[i+1]>y1) y1=xy[i+1];}
    if (n) any=true;
  }
  if (delta>0) {
    execute(UNION,POSITIVE,POSITIVE);
    return rings();
  }
  if (!any) x0=y0=x1=y1=0;
  n=0;
  put(x0-10,y1+10);put(x1+10,y1+10);put(x1+10,y0-10);put(x0-10,y0-10);
  if (wide) return null;
  addPath(xy,0,4,0);
  execute(UNION,NEGATIVE,NEGATIVE,{reversed:true});
  const out=rings();
  out.shift();
  return out;
}

function dot(p,join,steps) {
  if (join===ROUND) {
    let X=1,Y=0;
    for (let j=1;j<=steps;j++) {
      put(round(p.X+X*delta),round(p.Y+Y*delta));
      const t=X;
      X=X*cos-sin*Y;Y=t*sin+Y*cos;
    }
  } else for (const [X,Y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) put(round(p.X+X*delta),round(p.Y+Y*delta));
}
function outline(q,join,end) {
  const len=q.length;
  if (len>nx.length) {const m=len*2;nx=new Float64Array(m);ny=new Float64Array(m);sx=new Int32Array(m);sy=new Int32Array(m);}
  for (let j=0;j<len;j++) {sx[j]=q[j].X;sy[j]=q[j].Y;}
  for (let j=0;j<len;j++) {
    if (j===len-1 && end!==CLOSED) {nx[j]=nx[j-1];ny[j]=ny[j-1];break;}
    const i=j===len-1?0:j+1;
    let a=sx[i]-sx[j],b=sy[i]-sy[j];
    const f=1/Math.sqrt(a*a+b*b);
    a*=f;b*=f;
    nx[j]=b;ny[j]=-a;
  }
  if (end===CLOSED) {
    for (let j=0,k=len-1;j<len;j++) k=point(j,k,join);
    return;
  }
  let k=0;
  for (let j=1;j<len-1;j++) k=point(j,k,join);
  let j=len-1;
  if (end===BUTT) {
    put(round(sx[j]+nx[j]*delta),round(sy[j]+ny[j]*delta));
    put(round(sx[j]-nx[j]*delta),round(sy[j]-ny[j]*delta));
  } else {
    sine=0;
    nx[j]=-nx[j];ny[j]=-ny[j];
    if (end===SQUARE) square(j,len-2);else arcAt(j,len-2);
  }
  for (j=len-1;j>0;j--) {nx[j]=-nx[j-1];ny[j]=-ny[j-1];}
  nx[0]=-nx[1];ny[0]=-ny[1];
  k=len-1;
  for (j=k-1;j>0;j--) k=point(j,k,join);
  if (end===BUTT) {
    put(round(sx[0]-nx[0]*delta),round(sy[0]-ny[0]*delta));
    put(round(sx[0]+nx[0]*delta),round(sy[0]+ny[0]*delta));
  } else {
    sine=0;
    if (end===SQUARE) square(0,1);else arcAt(0,1);
  }
}
function point(j,k,join) {
  const kx=nx[k],ky=ny[k],jx=nx[j],jy=ny[j];
  sine=kx*jy-jx*ky;
  if (Math.abs(sine*delta)<1) {
    if (kx*jx+jy*ky>0) {put(round(sx[j]+kx*delta),round(sy[j]+ky*delta));return k;}
  } else if (sine>1) sine=1;
  else if (sine<-1) sine=-1;
  if (sine*delta<0) {
    put(round(sx[j]+kx*delta),round(sy[j]+ky*delta));
    put(sx[j],sy[j]);
    put(round(sx[j]+jx*delta),round(sy[j]+jy*delta));
  } else if (join===ROUND) arcAt(j,k);
  else {
    const r=1+(jx*kx+jy*ky);
    if (r>=miter) {const q=delta/r;put(round(sx[j]+(kx+jx)*q),round(sy[j]+(ky+jy)*q));}
    else square(j,k);
  }
  return j;
}
function square(j,k) {
  const kx=nx[k],ky=ny[k],jx=nx[j],jy=ny[j],d=Math.tan(Math.atan2(sine,kx*jx+ky*jy)/4);
  put(round(sx[j]+delta*(kx-ky*d)),round(sy[j]+delta*(ky+kx*d)));
  put(round(sx[j]+delta*(jx+jy*d)),round(sy[j]+delta*(jy-jx*d)));
}
function arcAt(j,k) {
  const a=Math.atan2(sine,nx[k]*nx[j]+ny[k]*ny[j]),steps=Math.max(Math.trunc(round(perRad*Math.abs(a))),1);
  let X=nx[k],Y=ny[k];
  for (let i=0;i<steps;i++) {
    put(round(sx[j]+X*delta),round(sy[j]+Y*delta));
    const t=X;
    X=X*cos-sin*Y;Y=t*sin+Y*cos;
  }
  put(round(sx[j]+nx[j]*delta),round(sy[j]+ny[j]*delta));
}

/** Drops points that stand closer than `distance` to others or to the line through their neighbours. */
export function cleanPath(path,distance,foldsOnly=false) {
  let cnt=path.length;
  if (!cnt) return [];
  const next=new Int32Array(cnt),prev=new Int32Array(cnt),done=new Uint8Array(cnt),d2=distance*distance;
  for (let i=0;i<cnt;i++) {next[i]=i+1===cnt?0:i+1;prev[i]=i?i-1:cnt-1;}
  const close=(a,b)=>{const x=a.X-b.X,y=a.Y-b.Y;return x*x+y*y<=d2;};
  const exclude=i=>{const p=prev[i];next[p]=next[i];prev[next[i]]=p;done[p]=0;return p;};
  let i=0;
  while (!done[i] && next[i]!==prev[i]) {
    const p=path[prev[i]],o=path[i],q=path[next[i]];
    if (close(o,p)) {i=exclude(i);cnt--;}
    else if (close(p,q)) {exclude(next[i]);i=exclude(i);cnt-=2;}
    else if ((!foldsOnly || (o.X-p.X)*(q.X-o.X)+(o.Y-p.Y)*(q.Y-o.Y)<0) && nearLine(p,o,q,d2)) {i=exclude(i);cnt--;}
    else {done[i]=1;i=next[i];}
  }
  if (cnt<3) cnt=0;
  const out=new Array(cnt);
  for (let k=0;k<cnt;k++) {out[k]={X:path[i].X,Y:path[i].Y};i=next[i];}
  return out;
}
function nearLine(p,o,q,d2) {
  if (Math.abs(p.X-o.X)>Math.abs(p.Y-o.Y)) {
    if ((p.X>o.X)===(p.X<q.X)) return fromLine(p,o,q)<d2;
    if ((o.X>p.X)===(o.X<q.X)) return fromLine(o,p,q)<d2;
    return fromLine(q,p,o)<d2;
  }
  if ((p.Y>o.Y)===(p.Y<q.Y)) return fromLine(p,o,q)<d2;
  if ((o.Y>p.Y)===(o.Y<q.Y)) return fromLine(o,p,q)<d2;
  return fromLine(q,p,o)<d2;
}
function fromLine(p,a,b) {
  const A=a.Y-b.Y,B=b.X-a.X;
  let C=A*a.X+B*a.Y;
  C=A*p.X+B*p.Y-C;
  return C*C/(A*A+B*B);
}
