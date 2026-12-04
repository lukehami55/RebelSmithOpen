import test from 'node:test';
import assert from 'node:assert/strict';
import {entry,fitEnds,roofRoom} from './skyway-ends.js';

const sq=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
test('a ray enters a ring where it first crosses it, at once when it starts inside',()=>{
  assert.equal(entry(0,0,1,0,sq(5,-1,8,1)),5);
  assert.equal(entry(6,0,1,0,sq(5,-1,8,1)),0);
  assert.equal(entry(0,0,0,1,sq(5,-1,8,1)),Infinity);
});
test('each end is carried to the wall standing across the walk at its height, set-backs and low wings passed by',()=>{
  const masses=[{ring:sq(-40,-20,-12,20),y0:0,y1:30},{ring:sq(-12,-20,-9,20),y0:0,y1:3},{ring:sq(14,-20,40,20),y0:0,y1:60},{ring:sq(10,-20,14,20),y0:9,y1:60}];
  const {points,ends}=fitEnds([[-9,0],[10,0]],2,6,masses);
  assert.ok(Math.abs(points[0][0]+12.35)<1e-6 && Math.abs(points.at(-1)[0]-14.35)<1e-6,JSON.stringify(points));
  assert.ok(ends.every(e=>e.met));
  assert.equal(roofRoom(ends),30);
});
test('an end with no wall in reach stays where the map put it; a wall skewed across the walk takes its far corner',()=>{
  const {points,ends}=fitEnds([[-5,0],[5,0]],2,6,[{ring:sq(-30,-10,-8,10),y0:0,y1:20}]);
  assert.deepEqual(points.at(-1),[5,0]);
  assert.equal(ends[1].met,false);
  const skew=fitEnds([[-5,0],[5,0]],2,6,[{ring:[[8,-10],[30,-10],[30,10],[12,10]],y0:0,y1:20}]);
  assert.ok(skew.points.at(-1)[0]>10.6 && skew.ends[1].met);
});
