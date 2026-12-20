import test from 'node:test';
import assert from 'node:assert/strict';
import {axesOf,edgeAt,roofReach,wallOf} from './edges.js';

const slope={x:0,y:5,z:0,nx:0,ny:Math.cos(.5),nz:Math.sin(.5)};
/** A slope falling toward +z with its eave at z=1.2, its ridge at z=-3 and a gable at x=2. */
const roof=(x,y,z)=>z>1.2 || x>2?0:z<-3?5+3*Math.tan(.5)-(-3-z)*Math.tan(.5):5-z*Math.tan(.5);

test('a patch of fire ends where its roof does',()=>{
  const reach=roofReach(slope,roof),{u,v}=axesOf(slope);
  for (let du=-3;du<=3;du+=.25) for (let dv=-3;dv<=3;dv+=.25) {
    const x=u[0]*du+v[0]*dv,z=u[2]*du+v[2]*dv,e=edgeAt(reach,du,dv);
    if (e<1) assert.ok(x<2.15 && z<1.35 && z>-3.4,`inside at ${x.toFixed(2)},${z.toFixed(2)}`);
  }
  assert.ok(edgeAt(reach,0,0)===0);
  // Not cut short where there is roof to burn.
  assert.ok(roofReach(slope,(x,y,z)=>5-z*Math.tan(.5)).every(r=>r>4));
});

test('the light of a fire ends where its wall ends',()=>{
  const b={ring:[[0,0],[20,0],[20,12],[0,12]],base:2,roof:30};
  // On the wall at z=0, facing -z: +u runs along (nz,-nx)=(-1,0).
  assert.deepEqual(wallOf(b,{x:5,y:10,z:0,nx:0,nz:-1}).map(v=>Math.round(v)),[15,5,8,20]);
  assert.deepEqual(wallOf(b,{x:20,y:10,z:4,nx:1,nz:0}).map(v=>Math.round(v)),[8,4,8,20]);
});
