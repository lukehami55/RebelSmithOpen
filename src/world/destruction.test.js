import test from 'node:test';
import assert from 'node:assert/strict';
import {belongings,collapse,cut,findTriangles,holePlanes,insidePlanes,keyOf,lift,partTriangles,ringGap,subdivide} from './destruction.js';
import {rng} from '../core/rng.js';

// One wall, 10 m by 4 m in the plane z=0, two triangles.
const wall=()=>({material:'bldgWall',position:new Float32Array([0,0,0,10,0,0,10,4,0,0,4,0]),normal:new Int16Array([0,0,32767,0,0,32767,0,0,32767,0,0,32767]),
  uv:new Float32Array([0,0,10,0,10,4,0,4]),color:new Uint8Array(12).fill(200),index:new Uint16Array([0,1,2,0,2,3]),bounds:[0,0,0,10,4,0],
  extra:{aWall:{array:new Float32Array([4,1,4,1,0,1,0,1]),itemSize:2}},parts:[{id:'b:1',start:0,count:6}]});
const area=p=>{let a=0;for (let t=0;t<p.count;t+=3) {const v=k=>p.data.subarray((t+k)*p.stride,(t+k)*p.stride+3),[a0,b,c]=[v(0),v(1),v(2)];a+=Math.abs((b[0]-a0[0])*(c[1]-a0[1])-(b[1]-a0[1])*(c[0]-a0[0]))/2;}return a;};

test('parts name their triangles and collapse removes them',()=>{
  const w=wall();
  assert.deepEqual(partTriangles(w,'b:1'),[0,1]);
  assert.deepEqual(collapse(w,[1]),[3,6]);
  assert.deepEqual(partTriangles(w,'b:1'),[0]);
  assert.equal(findTriangles(w,[-1,-1,-1,11,5,1],()=>true).length,1);
});

test('a hole conserves the wall: inside plus outside is the whole',()=>{
  const w=wall(),piece=lift(w,[0,1]),hole=holePlanes(5,2,0,0,0,1,1.2,1,.5,rng(3));
  const {inside,outside}=cut(piece,hole.planes);
  assert.ok(Math.abs(area(inside)+area(outside)-40)<1e-3);
  assert.ok(area(inside)>1.4 && area(inside)<3.8,`hole ${area(inside)}`);
  for (let k=0;k<inside.count;k++) assert.ok(insidePlanes(hole.planes.map(p=>[p[0],p[1],p[2],p[3]+1e-4]),inside.data[k*inside.stride],inside.data[k*inside.stride+1],inside.data[k*inside.stride+2]));
  // uv follows position through every cut
  for (let k=0;k<outside.count;k++) {const o=k*outside.stride;assert.ok(Math.abs(outside.data[o]-outside.data[o+6])<1e-4 && Math.abs(outside.data[o+1]-outside.data[o+7])<1e-4);}
});

test('a hole misses a parallel wall behind it',()=>{
  const w=wall();
  for (let k=2;k<12;k+=3) w.position[k]=-6;
  const {inside}=cut(lift(w,[0,1]),holePlanes(5,2,0,0,0,1,1.2,1,.6,rng(3)).planes);
  assert.equal(inside.count,0);
});

test('subdividing keeps the area and bounds the edges',()=>{
  const piece=subdivide(lift(wall(),[0,1]),1.5);
  assert.ok(Math.abs(area(piece)-40)<1e-3);
  for (let t=0;t<piece.count;t+=3) for (let k=0;k<3;k++) {
    const a=(t+k)*piece.stride,b=(t+(k+1)%3)*piece.stride;
    assert.ok(Math.hypot(piece.data[a]-piece.data[b],piece.data[a+1]-piece.data[b+1])<1.51);
  }
});

test('unlabelled triangles are found by footprint and a neighbour keeps its own',()=>{
  const w=wall();
  delete w.parts;
  const tile={packets:[w],colliders:[{type:'prism',kind:'building',ring:[[0,-6],[10,-6],[10,.2],[0,.2]],id:'b:1'}]};
  const mine=belongings(tile,'b:1',{ring:tile.colliders[0].ring,box:[-2,-1,-8,12,8,2]});
  assert.equal(mine.packets[0].triangles.length,2);
  assert.equal(mine.colliders.length,1);
  const theirs=belongings(tile,'b:2',{ring:[[0,.4],[10,.4],[10,8],[0,8]],box:[-2,-1,-8,12,8,9],others:[tile.colliders[0].ring]});
  assert.equal(theirs.packets.length,0);
});

test('keys are stable and gaps are measured',()=>{
  assert.equal(keyOf({kind:'tree',type:'cylinder',x:1.02,z:-3.04}),'tree@1.0,-3.0');
  assert.equal(ringGap([[0,0],[4,0],[4,4],[0,4]],6,2),2);
});
