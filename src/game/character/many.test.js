import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,MeshBasicMaterial,OrthographicCamera,PerspectiveCamera} from 'three';
import {Many,createLedger,createRuns} from './many.js';

const camera=(x,z,yaw)=>{const c=new PerspectiveCamera(60,16/9,.1,1000);c.position.set(x,1.7,z);c.rotation.y=yaw;c.updateMatrixWorld();return c;};

test('each run says whose it is, and the ledger hands out room until it is full',()=>{
  const ledger=createLedger([8,6]),list=createRuns(ledger,ledger.first[1],6);
  assert.deepEqual(ledger.first,[0,2]);
  ledger.begin();list.begin();
  const a=ledger.room(10),b=ledger.room(10);
  assert.equal(a,4);assert.equal(b,14);
  list.add(a,0,1,0,1,[0,30,90,12]);list.add(b,5,1,0,1,[300,6]);
  assert.deepEqual([...ledger.data.subarray(8,11)],[a,a,b]);
  assert.deepEqual([...list.starts.subarray(0,3)],[0,360,1200]);
  // No room for all of somebody: none of them.
  list.add(b,5,1,0,1,[0,3,9,3,30,3,60,3]);
  assert.equal(list.n,3);assert.equal(list.bodies,2);
  let n=0;while (ledger.room(10)>=0) n++;
  assert.ok(n>100 && n<600);
  ledger.begin();assert.equal(ledger.room(10),a);
});

test('a pass draws only who is in it, the picture and the shadow maps each their own list',()=>{
  const ledger=createLedger([16,16]),picture=createRuns(ledger,ledger.first[0],16),shade=createRuns(ledger,ledger.first[1],16),mesh=new Many(new BufferGeometry(),new MeshBasicMaterial(),picture,shade);
  ledger.begin();picture.begin();shade.begin();
  picture.add(8,0,1,-10,1,[0,30,60,30]);picture.add(18,0,1,10,1,[120,9]);picture.add(28,.5,1,-20,1,[150,12]);
  shade.add(8,0,1,-10,1,[600,3]);shade.add(18,0,1,10,1,[700,6]);
  mesh.onBeforeRender(null,null,camera(0,0,0));
  assert.equal(mesh._multiDrawStarts,picture.starts);
  assert.equal(mesh._multiDrawCount,4);assert.deepEqual([...mesh._multiDrawCounts.subarray(0,4)],[30,30,0,12]);
  // Looking the other way: the list ends with the last one seen.
  mesh.onBeforeRender(null,null,camera(0,0,Math.PI));
  assert.equal(mesh._multiDrawCount,3);assert.deepEqual([...mesh._multiDrawCounts.subarray(0,3)],[0,0,9]);
  // At the edge of the view a shoulder still counts.
  mesh.onBeforeRender(null,null,camera(-20*Math.tan(Math.PI/6)*16/9-.5,0,0));
  assert.equal(mesh._multiDrawCounts[3],12);
  const sun=new OrthographicCamera(-5,5,5,-5,1,100);sun.position.set(0,50,10);sun.rotation.x=-Math.PI/2;sun.updateMatrixWorld();
  mesh.onBeforeShadow(null,mesh,null,sun);
  assert.equal(mesh._multiDrawStarts,shade.starts);assert.equal(mesh._multiDrawCount,2);assert.deepEqual([...mesh._multiDrawCounts.subarray(0,2)],[0,6]);
});
