// Fit the cut locally, so a tree shadow or a missing photograph cannot move
// the whole green. Keep the map's lobes and never extrapolate past a short edge.
import {areaOf,rectFrame,ringArea} from '../recreation/geometry.js';
import {simplify,soften} from './outline.js';

function edgeShift(im,x,z,nx,nz,putting) {
  const c=[0,0,0],light=[];
  for (let k=-7;k<=7;k++) {
    const a=x+nx*k*.5,b=z+nz*k*.5;
    if (!(im.ndvi(a,b)>.12) || !im.color(a,b,c)) light.push(NaN);
    else light.push(c[0]*.21+c[1]*.72+c[2]*.07);
  }
  let best=putting?7:4,shift=0;
  for (let k=3;k<=11;k++) {
    const a=light[k-3],b=light[k-1],c=light[k+1],d=light[k+3];
    // Pale, uniform grass on the inside and a sustained step to the rough.
    const gain=Math.min(a,b)-Math.max(c,d);
    if (!(gain>0 && gain<46 && Math.min(c,d)>64 && Math.abs(a-b)<12 && Math.abs(c-d)<15)) continue;
    const score=gain-Math.abs(k-7)*.8;
    if (score>best) {best=score;shift=(k-7)*.5;}
  }
  return shift;
}

export function turfOutline(p,im,putting,height) {
  if (p.seen) return p.outer;
  // Chaikin on one long edge can erase a whole approach. Limit corner cuts
  // by the shorter incident edge, then sample the intervening straight.
  const ring=p.outer,side=Math.sign(ringArea(ring)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  if (!side || ring.length>160 || areaOf(p)<65) return ring;
  const rounded=ring.flatMap((q,i)=>{
    const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length],la=dist(a,q),lb=dist(b,q);
    const r=Math.min(putting?2.6:3.5,Math.min(la,lb)*.3);
    if (r<.15 || (a[0]-q[0])*(b[0]-q[0])+(a[1]-q[1])*(b[1]-q[1])>.1*la*lb) return [q];
    return [a,b].map((o,k)=>[q[0]+(o[0]-q[0])*r/(k?lb:la),q[1]+(o[1]-q[1])*r/(k?lb:la)]);
  });
  const base=putting?soften(rounded,1):rounded;
  if ((!im && !height) || p.holes?.length) return simplify(base,.12);
  const dense=base.flatMap((a,i)=>{
    const b=base[(i+1)%base.length],n=Math.ceil(dist(a,b)/(putting?2.2:5));
    return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
  });
  const n=dense.length;
  if (n<7 || n>300) return simplify(base,.12);
  const readings=dense.map(([x,z],i)=>{
    const a=dense[(i+n-1)%n],b=dense[(i+1)%n],l=dist(a,b) || 1,nx=side*(b[1]-a[1])/l,nz=side*(a[0]-b[0])/l;
    // A cross-slope break stops the mower short of the bank. A constant
    // uphill run is still playable, even when the whole hole is steep.
    const bend=height?Math.abs(height(x+3*nx,z+3*nz)+height(x-3*nx,z-3*nz)-2*height(x,z)):0;
    const setback=Number.isFinite(bend)?Math.max(0,Math.min(1.4,(bend-.18)*1.8)):0;
    return {nx,nz,d:(im?edgeShift(im,x,z,nx,nz,putting):0)-setback};
  });
  const supported=readings.map(({d},i)=>d*readings[(i+n-1)%n].d>0 || d*readings[(i+1)%n].d>0?d:0);
  const limit=Math.min(putting?1.1:2,rectFrame(base).hv*.12);
  const fitted=dense.map(([x,z],i)=>{
    const {nx,nz}=readings[i];
    const d=(supported[(i+n-1)%n]+2*supported[i]+supported[(i+1)%n])*.25;
    const shift=Math.min(limit,Math.max(-limit,d));
    return [x+nx*shift,z+nz*shift];
  });
  const result=simplify(fitted,.15);
  return Math.abs(ringArea(result)/ringArea(base)-1)<.24?result:simplify(base,.12);
}

// Record the two sides of a fairway at evenly spaced stations on its long
// axis. This compact finish key survives the ground stage's batching and
// clipping. Two disjoint spans at a station aren't a single mowing run.
export function fairwayFinish(outer) {
  const f=rectFrame(outer),angle=Math.atan2(f.uz,f.ux),deg=angle*180/Math.PI;
  const simple='fairway@'+Math.round(deg);
  if (f.hu<20 || f.hu<1.6*f.hv) return simple;
  const local=outer.map(p=>f.local(...p)),n=Math.min(36,Math.max(4,Math.ceil(f.hu*2/12)));
  const step=(f.hu*2-4)/n,first=2-f.hu,profile=[];
  for (let j=0;j<=n;j++) {
    const u=first+j*step,hits=[];
    for (let i=0;i<local.length;i++) {
      const [a,b]=local[i],[c,d]=local[(i+1)%local.length];
      if ((a>u)!==(c>u)) hits.push(b+(d-b)*(u-a)/(c-a));
    }
    if (hits.length!==2) return simple;
    profile.push(Math.min(...hits),Math.max(...hits));
  }
  return ['fairway',deg,f.x,f.z,first,step,...profile].join('@');
}

// One interpolated distance across the bend per vertex. Fade stripes and
// tint towards the intermediate cut in the last few metres at either side.
export function stripeCoordinates(args,position,uv,color,semi) {
  const [angle,x,z,first,step,...banks]=args.map(Number),c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
  const end=banks.length/2-1;
  for (let k=0;k<position.length/3;k++) {
    const dx=position[k*3]-x,dz=position[k*3+2]-z,v=dz*c-dx*s;
    const j=Math.max(0,Math.min(end,(dx*c+dz*s-first)/step)),i=Math.min(end-1,Math.floor(j)),t=j-i;
    const lo=banks[2*i]*(1-t)+banks[2*i+2]*t,hi=banks[2*i+1]*(1-t)+banks[2*i+3]*t;
    const edge=Math.max(0,Math.min(1,1-Math.min(v-lo,hi-v)/3));
    // Surface lookup rounds this component to 15 (fairway) for ball physics.
    uv[k*2]=15.1+.3*edge;
    uv[k*2+1]=v-(lo+hi)*.5;
    for (let q=0;q<3;q++) color[3*k+q]=Math.round(color[3*k+q]*(1-edge*.72)+Math.sqrt(semi[q])*255*edge*.72);
  }
}
