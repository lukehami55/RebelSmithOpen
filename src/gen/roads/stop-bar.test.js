import test from 'node:test';
import assert from 'node:assert/strict';
import {Paint,buildMarkings} from './markings.js';

test('a wide, skewed stop bar stays above a crowned road and has a single tile owner',()=>{
  const field={base:(x,z)=>-.0009*z*z,normal:()=>{}};
  const left=new Paint([-16,-20,0,20],field),right=new Paint([0,-20,16,20],field);
  for (const paint of [left,right]) paint.stopBar([0,0],1,0,-6.7,6.7,.2,0,.5);
  assert.equal(left.position.length,0);
  const a=right.position;
  assert.equal(a[2],-6.7);
  assert.equal(a.at(-1),6.7);
  for (let i=0;i<a.length;i+=12) {
    const z=(a[i+2]+a[i+11])/2;
    assert.ok((a[i+1]+a[i+10])/2>field.base(0,z));
    if (i) assert.deepEqual(a.slice(i,i+3),a.slice(i-3,i));
  }
});

test('an untyped service crossing needs visible paint when the aerial resolves the road',()=>{
  const edge={cls:'service',points:[[-24,0],[24,0]],length:48,box:[-24,0,24,0],half:3};
  const path={points:[[0,-7],[0,7]],crosswalk:true,streetTags:{}};
  const draw=color=>buildMarkings({edges:[edge]},new Map(),{paths:[path]},[-30,-30,30,30],
    {base:()=>0,normal:()=>{}},()=>'road',null,{color}).position.length;
  const gray=v=>[v,v,v];
  assert.equal(draw(()=>gray(124)),0);
  assert.ok(draw((x,z)=>gray(Math.abs(x)<1.4 && Math.cos(z*4.8)>.6?228:124)));
  path.streetTags={'crossing:markings':'zebra'};
  assert.ok(draw(()=>gray(124)));
});
