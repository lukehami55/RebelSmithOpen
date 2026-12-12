import test from 'node:test';
import assert from 'node:assert/strict';
import {fairwayFinish,turfOutline} from './mowing.js';
import {planGolf} from './plan.js';
import {surfaceAttributes} from '../recreation/assemble.js';
import {meshRegion,surfacePacket,mergePackets} from '../ground/mesh.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {areaOf,boundsOf,circleRing,insideShape,region,cut} from '../recreation/geometry.js';
import {groundOf} from '../../sim/projectiles.js';

const dogleg=[[0,-10],[60,4],[120,-10],[120,10],[60,24],[0,10]];
test('mower follows the dogleg, softens the outer pass and keeps the fairway lie',()=>{
  const finish=fairwayFinish(dogleg);
  const position=[2,0,.47,60,0,14,118,0,.47,60,0,23.9];
  const {uv,color}=surfaceAttributes(finish,4,.4,position);
  for (let i=0;i<4;i++) assert.equal(groundOf('recSurface',uv[i*2]).name,'fairway');
  for (const i of [1,3,5]) assert.ok(Math.abs(uv[i])<.1);
  assert.ok(uv[6]>uv[0]+.2 && color[9]<color[0]);
  const seam=surfaceAttributes(finish,1,.4,position.slice(3,6));
  assert.deepEqual(seam.uv,uv.slice(2,4));
  assert.equal(surfaceAttributes(finish,1).uv[0],15);
});

test('sustained green edge shifts the contour, a shadow or uniform turf does not',()=>{
  const p={outer:circleRing(0,0,11,16)},flat=turfOutline(p,null,true);
  const im={ndvi:()=>.4,color(x,z,c){const t=Math.hypot(x,z)<12.3?155:129;c.fill(t);return c;}};
  const fit=turfOutline(p,im,true);
  assert.ok(areaOf({outer:fit})>areaOf({outer:flat})*1.1);
  const dark={...im,color(x,z,c){c.fill(Math.hypot(x,z)<12.3?155:52);return c;}};
  for (const picture of [dark,{...im,ndvi:()=>null}]) {
    const result=turfOutline(p,picture,true);
    assert.ok(Math.abs(areaOf({outer:result})-areaOf({outer:flat}))<2);
  }
});

test('the cut and semi-rough leave a mapped path and the interior island clear',()=>{
  const hole=[[50,10],[50,15],[55,15],[55,10]];
  const fairways=[{id:'fair',outer:dogleg,holes:[hole],box:boundsOf(dogleg)}];
  const path={box:[30,-50,30,50],points:[[30,-50],[30,50]],width:2.5};
  const tile={padded:[-64,-64,192,192],vectors:{nearBuildings:[],water:[],parking:[],roads:[],paths:[path]}};
  const [r]=planGolf({fairways,greens:[],bunkers:[],tees:[],courses:[],tracks:[],ranges:[]},tile);
  const contains=(x,z)=>r.regions.some(q=>insideShape(x,z,q));
  assert.ok(contains(27,7) && contains(33,7));
  assert.ok(!contains(30,7) && !contains(52,12));
});

test('merged tile triangles preserve distinct lies on either side of the cut',()=>{
  const bounds=[-64,-64,192,192],tile={padded:bounds,vectors:{nearBuildings:[],water:[],parking:[],roads:[],paths:[]}};
  const fairways=[{id:'fair',outer:dogleg,holes:[],box:boundsOf(dogleg)}];
  const [r]=planGolf({fairways,greens:[],bunkers:[],tees:[],courses:[],tracks:[],ranges:[]},tile);
  const [fair,rough]=r.regions;
  const packet=(shape,finish)=>{
    const mesh=surfacePacket(meshRegion(region(shape),bounds,4),'recSurface',{height:()=>0,normal:()=>{}});
    return Object.assign(mesh,surfaceAttributes(finish,mesh.position.length/3,.4,mesh.position));
  };
  const packets=[mergePackets([packet(fair,fair.finish),...cut(rough,fair).map(s=>packet(s,rough.finish))])];
  const index=buildSurfaceIndex(packets,bounds);
  for (const [z,name] of [[14,'fairway'],[24.5,'rough']]) {
    const q=sampleSurface({bounds,packets,index},60,z);
    assert.equal(groundOf(q.surface,q.finish).name,name);
  }
  const rim=surfaceAttributes(rough.finish,1),grass=surfaceAttributes('semi',1);
  assert.equal(rim.uv[0],18);
  assert.equal(grass.uv[0],11);
  assert.deepEqual(rim.color,grass.color);
});
