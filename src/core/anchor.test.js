import test from 'node:test';
import assert from 'node:assert/strict';
import {anchorOf,toAnchor,fromAnchor,shaderAnchor} from './anchor.js';
import {computeWorldOrigin,toWorld} from '../data/geography.js';

test('one point of the Earth has one anchored position from any start in its band', () => {
  const p=[41.7548,-88.1372],starts=[[41.7508,-88.1535],[41.7511,-88.1532],[41.7566,-88.1461],[41.98,-87.75]];
  const seen=starts.map(s=>{const o=computeWorldOrigin(...s);return toAnchor(...toWorld(...p,o),anchorOf(o));});
  for (const q of seen) {assert.ok(Math.abs(q[0]-seen[0][0])<1e-6);assert.ok(Math.abs(q[1]-seen[0][1])<1e-6);}
});

test('scales stay near 1 and the map inverts', () => {
  for (const lat of [25.1,33.4,41.99,45.04,49.3]) {
    const o=computeWorldOrigin(lat,-100),a=anchorOf(o);
    assert.ok(Math.abs(a.sx-1)<.02 && Math.abs(a.sz-1)<.001);
    const [x,z]=fromAnchor(...toAnchor(123.4,-567.8,a),a);
    assert.ok(Math.abs(x-123.4)<1e-6 && Math.abs(z+567.8)<1e-6);
  }
});

test('the shader offset is wrapped but agrees modulo its period', () => {
  const a=computeWorldOrigin(41.7508,-88.1535),b=computeWorldOrigin(41.7512,-88.1531),p=[41.7536,-88.1461];
  const n=(o,s)=>{const [x,z]=toWorld(...p,o);return [x*s[0]+s[2],z*s[1]+s[3]];};
  const sa=shaderAnchor(a),sb=shaderAnchor(b),na=n(a,sa),nb=n(b,sb);
  for (const i of [0,1]) {assert.ok(sa[2+i]>=0 && sa[2+i]<8192);assert.ok(Math.abs(((na[i]-nb[i])%8192+8192+1)%8192-1)<1e-6);}
});
