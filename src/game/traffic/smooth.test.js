import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex,tangentsOf} from './lanes.js';

test('a heading eased from vertex to vertex turns smoothly through a bend',()=>{
  const index=createLaneIndex(),pts=[[0,0,0],[10,0,0],[10,0,0],[20,0,3],[30,0,8]];
  const lane=index.prepare({id:'l',points:pts,speed:12,next:[]}),out={};
  let last=null,worst=0;
  for (let s=0;s<=lane.length;s+=.05) {
    index.smoothAt(lane,s,out);
    assert.ok(Math.abs(Math.hypot(out.dx,out.dz)-1)<1e-9);
    const h=Math.atan2(out.dz,out.dx);
    if (last!==null) worst=Math.max(worst,Math.abs(h-last));
    last=h;
  }
  // The segment headings jump by 16.7 and 9.9 degrees; eased, no 5 cm step turns more than half a degree.
  assert.ok(worst<.5*Math.PI/180,`step ${worst*180/Math.PI} deg`);
  // Positions are the lane's own.
  index.at(lane,15,out);const x=out.x,z=out.z;
  index.smoothAt(lane,15,out);
  assert.equal(out.x,x);assert.equal(out.z,z);
});

test('a vertex between segments of no length takes the nearest heading',()=>{
  const T=tangentsOf([[0,0,0],[0,0,0],[0,0,0],[5,0,0]]);
  for (let i=0;i<4;i++) {assert.ok(Math.abs(T[i*2]-1)<1e-12);assert.ok(Math.abs(T[i*2+1])<1e-12);}
});
