// Plans whose parts stand at different angles.
import {area,inside} from './poly.js';
/**
 * Wings of a plan whose parts stand at different angles: the largest rectangles that
 * fit inside it, one orientation at a time, snapped to the walls they run along.
 * `holes` are courts, which no wing lies over and which are no part of what is to be covered.
 * -> {wings:[{rect, rot, parent}], coverage} in the building frame, or null.
 */
export function decomposeSkew(ring,{cell=.5,maxWings=5,holes=[]}={}) {
  const angles=directions(ring);
  if (!angles.length) return null;
  const total=Math.abs(area(ring))-holes.reduce((s,h)=>s+Math.abs(area(h)),0),wings=[],court=(u,v)=>holes.some(h=>inside(u,v,h));
  let left=total;
  const covered=(u,v)=>wings.some(w=>{
    const p=u*w.c+v*w.s,q=-u*w.s+v*w.c,[a,b,c,d]=w.rect;
    return p>a && p<c && q>b && q<d;
  });
  while (wings.length<maxWings && left>Math.max(5,total*.05)) {
    let best=null;
    for (const rot of angles) {
      const c=Math.cos(rot),s=Math.sin(rot),local=ring.map(([u,v])=>[u*c+v*s,-u*s+v*c]);
      const r=largestRect(local,cell,(p,q)=>!covered(p*c-q*s,p*s+q*c) && !(holes.length && court(p*c-q*s,p*s+q*c)));
      if (!r) continue;
      const snapped=snapRect(r,local,.75),w=snapped[2]-snapped[0],d=snapped[3]-snapped[1],short=Math.min(w,d);
      if (short<2.2) continue;
      const score=w*d*Math.min(1,.5+short/14);
      if (!best || score>best.score) best={score,rect:snapped,rot,c,s,local,area:w*d};
    }
    if (!best || best.area<Math.max(6,total*.05)) break;
    wings.push(best);
    left=uncovered(ring,covered,cell,total,court);
  }
  if (!wings.length) return null;
  // Too much of the rectangles outside the outline means they misread it.
  let out=0,n=0;
  for (const w of wings) for (let i=0;i<12;i++) for (let j=0;j<12;j++) {
    const p=w.rect[0]+(w.rect[2]-w.rect[0])*(i+.5)/12,q=w.rect[1]+(w.rect[3]-w.rect[1])*(j+.5)/12;
    n++;
    if (!inside(p,q,w.local)) out+=1;
  }
  if (out/n>.06) return null;
  wings.forEach((w,k)=>{
    w.parent=-1;
    if (k) reachBack(w,wings,k);
  });
  return {wings:wings.map(({rect,rot,parent,side})=>({rect,rot,parent,side,core:rect.slice()})),coverage:1-left/total,total};
}
// Distinct wall directions modulo 90 degrees, strongest first.
function directions(ring) {
  const Q=Math.PI/2,found=[];
  let sum=0;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<1.2) continue;
    sum+=l;
    let t=Math.atan2(b[1]-a[1],b[0]-a[0])%Q;
    if (t<0) t+=Q;
    const near=found.find(f=>{const d=Math.abs(f.t-t);return Math.min(d,Q-d)<.13;});
    if (near) {
      let d=t-near.t;
      if (d>Q/2) d-=Q;if (d<-Q/2) d+=Q;
      near.t=(near.t+d*l/(near.l+l)+Q)%Q;near.l+=l;
    } else found.push({t,l});
  }
  return found.filter(f=>f.l>sum*.14).sort((a,b)=>b.l-a.l).slice(0,3).map(f=>f.t>Q/2?f.t-Q:f.t);
}
// Largest rectangle of free cells (histogram method).
function largestRect(local,cell,free) {
  let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
  for (const [u,v] of local) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const nu=Math.ceil((u1-u0)/cell),nv=Math.ceil((v1-v0)/cell);
  if (nu*nv>16000 || nu<3 || nv<3) return null;
  const h=new Int32Array(nu+1);
  let best=null;
  for (let j=0;j<nv;j++) {
    for (let i=0;i<nu;i++) {
      const u=u0+(i+.5)*cell,v=v0+(j+.5)*cell;
      h[i]=inside(u,v,local) && free(u,v)?h[i]+1:0;
    }
    const stack=[];
    for (let i=0;i<=nu;i++) {
      let start=i;
      while (stack.length && stack.at(-1)[1]>=h[i]) {
        const [s,height]=stack.pop(),A=height*(i-s);
        if (!best || A>best.A) best={A,i0:s,i1:i,j0:j+1-height,j1:j+1};
        start=s;
      }
      stack.push([start,h[i]]);
    }
  }
  return best && [u0+best.i0*cell,v0+best.j0*cell,u0+best.i1*cell,v0+best.j1*cell];
}
function snapRect(r,local,reach) {
  const out=r.slice();
  [[0,1],[1,0],[2,1],[3,0]].forEach(([k,across])=>{
    const i=k%2,lo=r[across===1?1:0],hi=r[across===1?3:2];
    let best=null;
    for (let m=0;m<local.length;m++) {
      const a=local[m],b=local[(m+1)%local.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (len<1.2 || Math.abs(b[i]-a[i])>len*.14) continue;
      const at=(a[i]+b[i])/2,o0=Math.min(a[1-i],b[1-i]),o1=Math.max(a[1-i],b[1-i]),share=Math.min(o1,hi)-Math.max(o0,lo);
      if (share<1 || Math.abs(at-r[k])>reach) continue;
      if (!best || share-Math.abs(at-r[k])>best.s) best={s:share-Math.abs(at-r[k]),at};
    }
    if (best) out[k]=best.at;
  });
  return out;
}
function uncovered(ring,covered,cell,total,court) {
  let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity,n=0,free=0;
  for (const [u,v] of ring) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  for (let v=v0+cell/2;v<v1;v+=cell) for (let u=u0+cell/2;u<u1;u+=cell) if (inside(u,v,ring) && !court(u,v)) {n++;if (!covered(u,v)) free++;}
  return n?total*free/n:0;
}
// Lengthen a wing into the one it touches so their roofs run together.
function reachBack(w,wings,k) {
  const test=(p,q)=>{
    const u=p*w.c-q*w.s,v=p*w.s+q*w.c;
    for (let i=0;i<k;i++) {
      const o=wings[i],x=u*o.c+v*o.s,y=-u*o.s+v*o.c;
      if (x>o.rect[0]-.2 && x<o.rect[2]+.2 && y>o.rect[1]-.2 && y<o.rect[3]+.2) return i;
    }
    return -1;
  };
  const [a,b,c,d]=w.rect;
  let best=null;
  for (let side=0;side<4;side++) {
    const hits=new Map();
    for (let t=.1;t<1;t+=.2) {
      const p=side===0?c+.4:side===2?a-.4:a+(c-a)*t,q=side===1?d+.4:side===3?b-.4:b+(d-b)*t,i=test(p,q);
      if (i>=0) hits.set(i,(hits.get(i) ?? 0)+1);
    }
    for (const [i,n] of hits) if (!best || n>best.n) best={n,i,side};
  }
  if (!best) return;
  const o=wings[best.i],full=Math.min(o.rect[2]-o.rect[0],o.rect[3]-o.rect[1])*.55,held=(p,q)=>{
    const u=p*w.c-q*w.s,v=p*w.s+q*w.c,x=u*o.c+v*o.s,y=-u*o.s+v*o.c;
    return x>o.rect[0]-.1 && x<o.rect[2]+.1 && y>o.rect[1]-.1 && y<o.rect[3]+.1;
  };
  for (const k of [1,.8,.6,.4,.25,.12]) {
    const r=w.rect.slice(),reach=full*k;
    if (best.side===0) r[2]+=reach;else if (best.side===1) r[3]+=reach;else if (best.side===2) r[0]-=reach;else r[1]-=reach;
    const far=best.side%2?best.side===1?[[r[0],r[3]],[r[2],r[3]]]:[[r[0],r[1]],[r[2],r[1]]]:best.side===0?[[r[2],r[1]],[r[2],r[3]]]:[[r[0],r[1]],[r[0],r[3]]];
    if (!far.every(p=>held(...p)) && k>.12) continue;
    w.rect=r;
    break;
  }
  w.parent=best.i;
  w.side=(best.side+2)%4;
}
