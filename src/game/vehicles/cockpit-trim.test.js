import test from 'node:test';
import assert from 'node:assert/strict';
import {dashTrim,wheelKeys} from './cockpit-trim.js';
import {hideOf,seamAt} from './player-finish.js';

// Every face turned the way its normals say, and enough of it toward the driver.
function facing(S,towards) {
  let seen=0;
  for (let t=0;t<S.i.length;t+=3) {
    const [a,b,c]=[0,1,2].map(k=>S.p.slice(S.i[t+k]*3,S.i[t+k]*3+3)),u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n),m=S.n.slice(S.i[t]*3,S.i[t]*3+3);
    if (l<1e-12) continue;
    assert.ok(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]>0,`triangle ${t/3} is inside out`);
    const g=towards(a);
    if ((n[0]*g[0]+n[1]*g[1]+n[2]*g[2])/l>.7) seen++;
  }
  return seen;
}
test('vents and keys face the driver, alike on both sides, and stay small',()=>{
  const vents=dashTrim(seamAt),keys=wheelKeys();
  assert.ok(facing(vents,p=>[-.56*Math.sign(p[0]),.49,-.66])>100);
  assert.ok(facing(keys,()=>[0,0,-1])>100);
  for (const S of [vents,keys]) {
    assert.ok(S.triangles<1400,`${S.triangles}`);
    const left=S.p.filter((v,i)=>i%3===0 && v>0).length,right=S.p.filter((v,i)=>i%3===0 && v<0).length;
    assert.equal(left,right);
  }
});
test('the seam the shader sews is the one the vents sit on',()=>{
  const text=hideOf(2),[,y,x,k]=text.match(/-\(([\d.]+)\+\(abs\(vWearAt\.x\)-([\d.]+)\)\*([\d.]+)\)/).map(Number);
  assert.ok(Math.abs(y+(.64-x)*k-seamAt(-.64))<1e-9);
  for (const all of [1,3]) assert.doesNotMatch(hideOf(all),/stitch/);
});
