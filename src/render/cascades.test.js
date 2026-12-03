import test from 'node:test';
import assert from 'node:assert/strict';
import {cascadesNow,innermost,perCascade,setCascades} from './cascades.js';

const maps=[38,150,520].map(half=>({half,x:100,y:0,light:{shadow:{camera:{}}}}));
test('the innermost map that reaches a thing',()=>{
  assert.equal(innermost(0,0,0,1),0,'before there are maps everything is in all');
  setCascades(maps,{x:1,y:0,z:0},{x:0,y:0,z:1});
  assert.equal(innermost(100,0,0,1),0);
  assert.equal(innermost(140,0,0,3),0);
  assert.equal(innermost(142,0,0,3),1);
  assert.equal(innermost(100,0,-400,3),2);
  assert.equal(innermost(900,0,0,3),3);
  maps[0].x=NaN;
  assert.equal(innermost(900,0,0,3),0,'a map that is not placed yet reaches everything');
  maps[0].x=100;
});
test('each map is given its own share of the instances',()=>{
  const mesh={count:50};
  const s={counts:[4,20,45],at:cascadesNow(),room:20};
  perCascade(mesh,()=>s);
  for (const [k,n] of [[0,4],[1,20],[2,45]]) {
    mesh.onBeforeShadow(null,mesh,null,maps[k].light.shadow.camera);
    assert.equal(mesh.count,n);
    mesh.onAfterShadow();
    assert.equal(mesh.count,50);
  }
  mesh.onBeforeShadow(null,mesh,null,{});
  assert.equal(mesh.count,50);
  maps[1].x+=30;
  mesh.onBeforeShadow(null,mesh,null,maps[1].light.shadow.camera);
  assert.equal(mesh.count,50,'a map that has moved on is given them all');
  mesh.onBeforeShadow(null,mesh,null,maps[0].light.shadow.camera);
  assert.equal(mesh.count,4);
  mesh.onAfterShadow();
});
