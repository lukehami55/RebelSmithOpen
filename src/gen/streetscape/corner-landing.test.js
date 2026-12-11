import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from '../ground/clip.js';
import {planLandings} from './landings.js';

const trail=points=>({kind:'path',half:1.4,points});
const area=(region,box)=>clip.areaOf(clip.intersect(region,clip.rectRegion(box)));

test('perpendicular ramps share the trail edge as the carriageway widens',()=>{
  const walk=trail([[-25,-8],[25,-8]]);
  for (const north of [-4,-6.5]) {
    const pave=clip.fillet(clip.union(clip.rectRegion([-30,north,30,5]),clip.rectRegion([-3,-25,3,0])),3);
    const lines=[
      {x:8,z:0,dx:1,dz:0,left:-north,right:5},
      {x:0,z:-8,dx:0,dz:-1,left:3,right:3}
    ];
    const corner=(cs,path)=>clip.union(...planLandings(cs,pave,[],[path]).walks);
    const region=corner(lines,walk);
    const target=clip.subtract(clip.rectRegion([3,-9.35,13,north]),pave);
    assert.ok(clip.areaOf(clip.subtract(target,region))<.01);
    if (north===-4) assert.equal(area(region,[13.9,-5.6,14.1,north]),0);
    assert.equal(area(region,[15,-10,20,north]),0);
    assert.deepEqual(region,corner(lines.toReversed(),trail(walk.points.toReversed())));
    assert.equal(area(corner(lines,{...walk,crossing:true}),[11,-9,13,-8]),0);
  }
});

test('a pinched verge closes along both ends of a slip landing, a detached trail retains its verge',()=>{
  const pave=clip.rectRegion([-25,-3,25,3]);
  const line={x:0,z:0,dx:1,dz:0,left:3,right:3,edge:{link:true,oneway:true}};
  const landing=points=>clip.union(...planLandings([line],pave,[],[trail(points)]).walks);
  const close=landing([[-9,5],[0,6.4],[9,5.4]]);
  assert.ok(area(close,[-7.9,3,7.9,4])>15.79);
  assert.equal(area(close,[9,3,11,5]),0);
  const detached=landing([[-10,6.5],[10,6.5]]);
  assert.equal(area(detached,[3,3,7,4]),0);
  assert.ok(area(detached,[-1,3,1,4])>1.99);
});
