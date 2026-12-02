import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBody,SPECS,TYPES} from './bodies.js';
import {buildWheel} from './wheel.js';

for (const type of TYPES) test(`${type}: both tiers have bounded size and match in extent`,()=>{
  const near=buildBody(type,'near'),far=buildBody(type,'mid'),low=buildBody(type,'low'),wheel=buildWheel(SPECS[type]);
  const total=near.triangles+wheel.triangles*4;
  assert.ok(total>2000 && total<6500,`near ${total}`);
  assert.ok(far.triangles<1420 && low.triangles<420,`far ${far.triangles}`);
  for (const s of [near,far,low]) {
    assert.ok(s.p.every(Number.isFinite) && s.n.every(Number.isFinite));
    for (let v=0;v<s.count;v++) if (s.i.includes(v)) {const l=Math.hypot(s.n[v*3],s.n[v*3+1],s.n[v*3+2]);assert.ok(l>.9 && l<1.1,`normal ${l}`);}
  }
  const ext=s=>[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for (let v=k;v<s.p.length;v+=3) {a=Math.min(a,s.p[v]);b=Math.max(b,s.p[v]);}return [a,b];});
  for (const tier of [far,low]) {
  const a=ext(near),b=ext(tier);
  for (const k of [2]) for (const e of [0,1]) assert.ok(Math.abs(a[k][e]-b[k][e])<.12,`axis ${k} ${a[k]} ${b[k]}`);
  }
});
