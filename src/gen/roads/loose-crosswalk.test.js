import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMarkings} from './markings.js';

function markings(points,surfaceAt,street=true) {
  const a={x:-32,z:0,edges:[]},b={x:32,z:0,edges:[]};
  const edge={id:'road',cls:'secondary',a,b,points:[[-32,0],[32,0]],box:[-32,0,32,0],
    half:5.5,length:64,lanes:[1,1],laneWidth:3.5,rank:4,curbed:true};
  a.edges.push({edge,out:true});b.edges.push({edge,out:false});
  const paths=points?[{points,crosswalk:true}]:[];
  return buildMarkings({edges:street?[edge]:[]},new Map(),{paths},[-35,-15,35,15],
    {base:()=>0,normal:()=>{}},surfaceAt).position;
}

test('a crossing path on a refuge neither paints the adjacent road nor cuts its lines',()=>{
  const surface=(x,z)=>z>5.5?'sidewalk':'road';
  const baseline=markings(null,surface);
  assert.ok(baseline.length);
  const path=[[-2,4.5],[0,6.5],[1,9]];
  for (const points of [path,path.toReversed()]) assert.deepEqual(markings(points,surface),baseline);
});

test('a bent crossing follows its actual centreline intersection in either direction',()=>{
  const path=[[0,-6],[0,0],[0,3],[4,6]];
  for (const points of [path,path.toReversed()]) {
    const paint=markings(points,()=>'road'),bars=[];
    for (let i=0;i<paint.length;i+=12) {
      const [x,,z,x1,,z1]=paint.slice(i,i+6);
      if (Math.abs(x1-x-2.75)>.001) continue;
      assert.ok(Math.abs(x+x1)<.001 && Math.abs(z-z1)<.001);
      bars.push(z);
    }
    assert.ok(Math.min(...bars)<-3 && Math.max(...bars)>3);
  }
});

test('a mapped crossing in a parking lot still paints along its own path',()=>{
  assert.ok(markings([[0,-4],[0,4]],()=>'parking',false).length);
});
