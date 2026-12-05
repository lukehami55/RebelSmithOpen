import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBody,SPECS,TYPES,wheelsOf} from './bodies.js';
import {buildWheel} from './wheel.js';

/** Rays at the body from all round: how many go through it without meeting a face turned toward them. */
function leaks(s,spec,n=24) {
  const P=s.p,I=s.i,c=[0,spec.height/2,(spec.front+spec.end)/2],r=Math.max(spec.front-spec.end,spec.height)*.75;
  let bad=0,count=0;
  for (let a=0;a<n;a++) for (let b=1;b<n/2;b++) for (const [ox,oy] of [[.013,.007],[.25,.1],[-.3,-.15]]) {
    const th=a/n*Math.PI*2,ph=b/(n/2)*Math.PI-Math.PI/2,d=[-Math.cos(ph)*Math.sin(th),-Math.sin(ph),-Math.cos(ph)*Math.cos(th)];
    const o=[c[0]-d[0]*12+ox*spec.width,c[1]-d[1]*12+oy*spec.height,c[2]-d[2]*12+ox*r];
    let front=false,back=false;
    for (let t=0;t<I.length;t+=3) {
      const A=I[t]*3,B=I[t+1]*3,C=I[t+2]*3,e1=[P[B]-P[A],P[B+1]-P[A+1],P[B+2]-P[A+2]],e2=[P[C]-P[A],P[C+1]-P[A+1],P[C+2]-P[A+2]];
      const h=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];
      if (Math.abs(det)<1e-12) continue;
      const f=1/det,sv=[o[0]-P[A],o[1]-P[A+1],o[2]-P[A+2]],u=f*(sv[0]*h[0]+sv[1]*h[1]+sv[2]*h[2]);
      if (u<0 || u>1) continue;
      const q=[sv[1]*e1[2]-sv[2]*e1[1],sv[2]*e1[0]-sv[0]*e1[2],sv[0]*e1[1]-sv[1]*e1[0]],v=f*(d[0]*q[0]+d[1]*q[1]+d[2]*q[2]);
      if (v<0 || u+v>1 || f*(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])<0) continue;
      if (det>0) front=true; else back=true;
    }
    count++;
    if (back && !front) {bad++;if (process.env.LEAK) console.log(JSON.stringify({th:+th.toFixed(2),ph:+ph.toFixed(2),ox,oy}));}
  }
  return bad/count;
}

for (const type of TYPES) test(`${type}: tiers have bounded size, match in extent, and cannot be seen through`,()=>{
  const spec=SPECS[type],near=buildBody(type,'near'),far=buildBody(type,'mid'),low=buildBody(type,'low'),wheel=buildWheel(spec);
  const total=near.triangles+wheel.triangles*wheelsOf(spec).length*2;
  assert.ok(total<9000,`near ${total}`);
  assert.ok(far.triangles<2600 && low.triangles<900,`far ${far.triangles} low ${low.triangles}`);
  for (const s of [near,far,low]) {
    assert.ok(s.p.every(Number.isFinite) && s.n.every(Number.isFinite));
    for (let v=0;v<s.count;v++) {const l=Math.hypot(s.n[v*3],s.n[v*3+1],s.n[v*3+2]);assert.ok(l>.9 && l<1.1,`normal ${l}`);}
  }
  const ext=s=>[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for (let v=k;v<s.p.length;v+=3) {a=Math.min(a,s.p[v]);b=Math.max(b,s.p[v]);}return [a,b];});
  for (const tier of [far,low]) {
    const a=ext(near),b=ext(tier);
    for (const [k,e] of [[2,0],[2,1],[1,1]]) assert.ok(Math.abs(a[k][e]-b[k][e])<.14,`axis ${k} ${a[k]} ${b[k]}`);
  }
  for (const [name,s] of [['near',near],['mid',far],['low',low]]) {const k=leaks(s,spec,name==='near'?16:20);assert.ok(k<.002,`${name}: ${(k*100).toFixed(1)}% of looks pass through`);}
});

for (const type of TYPES) test(`${type}: the far body is the low one with less, the same size, and closed`,()=>{
  const spec=SPECS[type],low=buildBody(type,'low'),far=buildBody(type,'far');
  assert.ok(far.triangles<=low.triangles && (spec.trailer || far.triangles<low.triangles*.9),`far ${far.triangles} low ${low.triangles}`);
  assert.ok(far.p.every(Number.isFinite) && far.n.every(Number.isFinite));
  const ext=s=>[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for (let v=k;v<s.p.length;v+=3) {a=Math.min(a,s.p[v]);b=Math.max(b,s.p[v]);}return [a,b];});
  const a=ext(low),b=ext(far);
  for (let k=0;k<3;k++) for (let e=0;e<2;e++) assert.ok(Math.abs(a[k][e]-b[k][e])<.06,`axis ${k} ${a[k]} ${b[k]}`);
  assert.ok(leaks(far,spec,20)<.002);
});
