// The survey's own ground returns where the ground is steep, for whoever asks whether a step is a wall or a bank (gen/walls/laser.js). The one-metre
// survey was made from them, and smears an upright wall over two metres; the returns themselves do not. Everything else of the cloud stays here.
const CELL=4,STEEP=.17,LOW=.5,OFF=2.6;

/** {bounds, x, z, y (Float32Array)} of last returns from bare ground within a few metres of a steep place in `bounds`; null where the heights could not be tied to the ground's. */
export function stepPoints(points,ground,footprintAt,datum,bounds) {
  if (datum.mode!=='dem' || !ground) return null;
  const [w,n,e,s]=bounds,cols=Math.ceil((e-w)/CELL),rows=Math.ceil((s-n)/CELL),steep=new Uint8Array(cols*rows),lift=new Float32Array((cols*2+1)*(rows*2+1)),wide=cols*2+1;
  for (let j=0;j<=rows*2;j++) for (let i=0;i<wide;i++) lift[j*wide+i]=ground(w+i*CELL/2,n+j*CELL/2);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    let on=false;
    for (let b=0;b<2 && !on;b++) for (let a=0;a<2 && !on;a++) {const k=(j*2+b)*wide+i*2+a;on=Math.hypot(lift[k+1]-lift[k],lift[k+wide]-lift[k])>STEEP*CELL/2;}
    if (on) for (let b=Math.max(0,j-1);b<=Math.min(rows-1,j+1);b++) for (let a=Math.max(0,i-1);a<=Math.min(cols-1,i+1);a++) steep[b*cols+a]=1;
  }
  const keep=[];
  for (let i=0;i<points.n;i++) {
    const x=points.x[i],z=points.z[i],c=points.cls[i],h=points.hag[i];
    if (points.rn[i]!==points.nr[i] || c!==2 && c!==8 && !(c<2 && h<LOW) || Math.abs(h)>OFF || !(x>=w && x<e && z>=n && z<s)) continue;
    if (steep[Math.floor((z-n)/CELL)*cols+Math.floor((x-w)/CELL)] && footprintAt(x,z)<0) keep.push(i);
  }
  const pick=from=>Float32Array.from(keep,i=>from[i]);
  return {bounds,x:pick(points.x),z:pick(points.z),y:pick(points.y)};
}
