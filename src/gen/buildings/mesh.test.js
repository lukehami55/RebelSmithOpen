import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink,polygon,post} from './mesh.js';

test('batched trim preserves vertex attributes and ownership across buffer growth',()=>{
  function emit(uv) {
    const sink=new Sink(),b=sink.buf('bldgTrim');
    for (let i=0;i<300;i++) {
      sink.own('house'+Math.floor(i/17));
      polygon(b,[[0,0,i],[2,0,i],[2,1,i],[0,1,i]],[.24,i/300,.7],uv,i%2?[2,45]:null);
    }
    return b.packet();
  }
  // Supplying a UV function forces the general polygon writer.
  assert.deepEqual(emit(null),emit(()=>[0,0]));
});

test('tapered posts share a closed seam and keep an independent flat cap',()=>{
  const b=new Sink().buf('bldgTrim');
  post(b,0,0,0,1,1,.5,8,[1,1,1]);
  const {position,normal,index}=b.packet();
  assert.equal(position.length,24*3);
  assert.deepEqual([...index.slice(42,48)],[14,15,1,14,1,0]);
  for (let i=0;i<24;i++) {
    const j=3*i;
    if (i<16) {
      assert.ok(normal[j]*position[j]+normal[j+2]*position[j+2]>0);
      assert.ok(Math.abs(normal[j+1]/32767-1/Math.sqrt(5))<.0001);
    } else assert.equal(normal[j+1],32767);
  }
});
