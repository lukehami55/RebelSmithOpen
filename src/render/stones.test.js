import test from 'node:test';
import assert from 'node:assert/strict';
import {STONES,layStones} from './stones.js';
const lay=n=>{const work=layStones(n);let step=work.next();while (!step.done) step=work.next();return step.value;};
// What a pixel sees of the road at six metres is some 6 by 40 millimetres: the spread and the lean of that is what makes a road of it.
const seen=(p,n)=>{const o=[];
  for (let j=0;j<n;j+=20) for (let i=0;i<n;i+=3) {let a=0;for (let b=0;b<20;b++) for (let c=0;c<3;c++) {const k=((j+b)%n*n+(i+c)%n)*4;a+=1+(p[k]/64-1)*1.05+(p[k+3]/255-STONES.glint)*2.8;}o.push(a/60);}
  const m=o.reduce((a,b)=>a+b)/o.length,s=Math.sqrt(o.reduce((a,b)=>a+(b-m)**2,0)/o.length);return {mean:m,spread:s,skew:o.reduce((a,b)=>a+(b-m)**3,0)/o.length/s**3};};
test('the stones neither darken nor lighten a road, and vary as real ones do',()=>{
  const n=256,p=lay(n),sum=[0,0,0,0];
  for (let i=0;i<p.length;i++) sum[i&3]+=p[i]/n/n;
  assert.ok(Math.abs(sum[0]-64)<1,`mean light ${sum[0]}`);
  assert.ok(Math.abs(sum[1]-128)<1 && Math.abs(sum[2]-128)<1,'the ground leans no way on the whole');
  assert.ok(Math.abs(sum[3]/255/STONES.glint-1)<.15,`glints ${sum[3]/255}`);
  const {mean,spread,skew}=seen(p,n);
  assert.ok(Math.abs(mean-1)<.03,`${mean}`);
  assert.ok(spread>.13 && spread<.3,`spread ${spread}`);
  assert.ok(skew>.4,`a few bright specks, not salt and pepper: ${skew}`);
});
test('the picture lies beside itself without a seam',()=>{
  const n=256,p=lay(n);
  const step=(a,b)=>{let s=0;for (let j=0;j<n;j++) s+=Math.abs(p[(j*n+a)*4]-p[(j*n+b)*4]);return s/n;};
  let inside=0;for (let i=10;i<30;i++) inside+=step(i,i+1)/20;
  assert.ok(step(n-1,0)<inside*1.35,`${step(n-1,0)} against ${inside}`);
});
