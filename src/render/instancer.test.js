import test from 'node:test';
import assert from 'node:assert/strict';
import {STRIDE} from '../core/packets.js';
import {cells} from './instancer.js';

test('cells share memory with their packet, so hiding a row in either hides it in both',()=>{
  const data=new Float32Array(6*STRIDE);
  [[10,10],[200,10],[12,14],[130,130],[205,9],[11,80]].forEach(([x,z],k)=>{data[k*STRIDE]=x;data[k*STRIDE+2]=z;data[k*STRIDE+4]=1;data[k*STRIDE+7]=k;});
  const packet={kind:'boat.canoe',count:6,data},parts=cells(packet);
  assert.equal(parts.reduce((s,p)=>s+p.count,0),6);
  for (const p of parts) for (let k=0;k<p.count;k++) {
    assert.equal(Math.floor(p.data[k*STRIDE]/64),Math.floor(p.data[0]/64));
    assert.equal(Math.floor(p.data[k*STRIDE+2]/64),Math.floor(p.data[2]/64));
  }
  assert.deepEqual([...Array(6).keys()].map(k=>data[k*STRIDE+7]).sort(),[0,1,2,3,4,5]);
  for (let k=0;k<6;k++) data[k*STRIDE+4]=0;
  for (const p of parts) for (let k=0;k<p.count;k++) assert.equal(p.data[k*STRIDE+4],0);
});
