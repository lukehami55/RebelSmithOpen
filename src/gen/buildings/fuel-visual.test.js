import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from './mesh.js';
import {DISPENSER,island} from './fuel.js';

test('rotated twin dispensers keep their own mesh, hose clearance and shell/detail budgets',()=>{
  const i={x:118,z:-84,angle:1.91,length:11,width:1.2,pumps:[-3.52,3.52],bin:1.07};
  const sink=new Sink(),c=Math.cos(i.angle),s=Math.sin(i.angle);
  sink.own('b:roof','metal');
  island(sink,i,{height:()=>14},null,'b:roof:p0',3,9);
  const {colliders,meshes}=sink.output();
  assert.equal(meshes.length,4);
  for (const k of [0,1]) {
    const id='b:roof:p0'+k,pump=colliders.find(q=>q.id===id && q.kind==='pump');
    assert.ok(pump && pump.fuel);
    const counts={all:0,near:0},sides=new Set();
    for (const m of meshes) {
      const part=m.parts.find(p=>p.id===id);
      assert.ok(part);
      counts[m.lod]+=part.count/3;
      for (const j of m.index.subarray(part.start,part.start+part.count)) {
        const dx=m.position[3*j]-pump.x,dz=m.position[3*j+2]-pump.z;
        const u=c*dx+s*dz,v=-s*dx+c*dz,h=m.position[3*j+1]-pump.y0;
        assert.ok(h>=-.001 && h<=DISPENSER.high+.001);
        assert.ok(Math.abs(v)<i.width/2);
        if (m.lod==='near') {
          assert.equal(m.extra.aTrim.array[2*j+1],m.fade[1]);
          if (Math.abs(u)>.7 && h<.55) sides.add(Math.sign(v));
        }
      }
    }
    assert.equal(sides.size,2);
    // Original smallest variant: 54 shell triangles, two glyphs per digit and 412 detail triangles.
    assert.ok(counts.all<=54+4*String(9+k).length);
    assert.ok(counts.near<=412);
  }
});
