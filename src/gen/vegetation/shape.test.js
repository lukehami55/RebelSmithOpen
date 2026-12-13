import test from 'node:test';
import assert from 'node:assert/strict';
import {Shape} from './shape.js';

test('rank runs draw whole sprays in stable order, including repeated ranks',()=>{
  const shape=new Shape(),shade=()=>({normal:[0,1,0],ao:.8});
  for (const rank of [.5,.5,.125,.5]) {
    shape.at=rank;
    shape.card([0,0,0],[0,1,0],[1,0,0],1,1,1,shade,{segments:2});
  }
  const {index,ranks,rank}=shape.arrays();
  assert.deepEqual([...index],[...shape.i.slice(24,36),...shape.i.slice(0,24),...shape.i.slice(36)]);
  for (let i=0;i<index.length;i++) assert.equal(rank[index[i]],ranks[Math.floor(i/3)]);
});

test('flared trunk normals tilt toward the sky and meet at the texture seam',()=>{
  const shape=new Shape();
  shape.tube([[0,0,0],[0,1,0],[0,2,0]],[.6,.25,.25],8,1);
  const {normal,triangles}=shape.arrays();
  assert.equal(triangles,32);
  assert.ok(normal[1]>35 && normal[1]<45);
  assert.equal(normal[55],0);
  for (let i=0;i<3;i++) assert.equal(normal[i],normal[24+i]);
});
