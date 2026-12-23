import test from 'node:test';
import assert from 'node:assert/strict';
import {CELL,frameOf,surveyKey} from './frame.js';
import {toWorld} from './geography.js';
import {anchorOf} from '../core/anchor.js';

const near=(a,b,t=1e-6)=>Math.abs(a-b)<=t;

test('starts in one cell give one world; home is the address', () => {
  const a=frameOf(41.7508,-88.1535),b=frameOf(41.7511,-88.1532);
  assert.deepEqual(a.origin,b.origin);
  for (const [s,f] of [[[41.7508,-88.1535],a],[[41.7511,-88.1532],b]]) {
    const [x,z]=toWorld(...s,f.origin);
    assert.ok(near(x,f.home.x) && near(z,f.home.z));
    assert.ok(Math.abs(f.home.x)<=CELL/2+1e-6 && Math.abs(f.home.z)<=CELL/2+1e-6);
  }
});

test('starts in other cells of a band lay every grid on the same ground', () => {
  const p=[44.9812,-93.2711],starts=[[44.9778,-93.2650],[44.93,-93.2],[44.1,-93.9],[44.99,-92.6]];
  const seen=starts.map(s=>{const {origin}=frameOf(...s);return toWorld(...p,origin);});
  for (const q of seen) for (const i of [0,1]) {
    const d=(q[i]-seen[0][i])/CELL;
    assert.ok(near(d,Math.round(d),1e-9),`${q[i]} vs ${seen[0][i]}`);
  }
});

test('the anchored frame is the world frame moved', () => {
  for (const s of [[25.3,-80.2],[42.021,-93.453],[45.999,-93.4],[49.2,-122.9]]) {
    const {origin}=frameOf(...s),a=anchorOf(origin);
    assert.ok(near(a.sx,1,1e-12) && near(a.sz,1,1e-12));
    assert.ok(near(a.ox/CELL,Math.round(a.ox/CELL),1e-9) && near(a.oz/CELL,Math.round(a.oz/CELL),1e-9));
  }
});

test('tile indices of the origin are whole', () => {
  const {origin}=frameOf(37.77,-122.42);
  for (const v of origin.tile0) assert.equal(v,Math.round(v));
});

test('the same survey block is shared across aligned frames only',()=>{
  const a=frameOf(41.4,-88.2).origin,b=frameOf(41.7,-87.9).origin;
  for (const m of [512,1024]) {
    const [x,z]=a.tile0.map((v,i)=>(v-b.tile0[i])*256/m);
    assert.notEqual(x,0);
    assert.equal(surveyKey(a,2,-1,m),surveyKey(b,2+x,-1+z,m));
    assert.notEqual(surveyKey(a,2,-1,m),surveyKey(b,2,-1,m));
    assert.notEqual(surveyKey(a,2,-1,m),surveyKey({...a,band:a.band+1},2,-1,m));
    assert.notEqual(surveyKey(a,2,-1,m),surveyKey({...a,tile0:null},2,-1,m));
  }
});
