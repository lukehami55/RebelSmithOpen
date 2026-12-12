import test from 'node:test';
import assert from 'node:assert/strict';
import {fairwayFinish,turfOutline} from './mowing.js';
import {planGolf} from './plan.js';
import {surfaceAttributes} from '../recreation/assemble.js';
import {meshRegion,surfacePacket,mergePackets} from '../ground/mesh.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {areaOf,boundsOf,circleRing,insideShape,region,cut} from '../recreation/geometry.js';
import {groundOf} from '../../sim/projectiles.js';
import {planRecreation} from '../recreation/plan.js';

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

test('the mower backs away from a break in slope but keeps a constant hillside',()=>{
  const q={outer:[[-30,-10],[30,-10],[30,10],[-30,10]]};
  for (const putting of [true,false]) {
    const hill=turfOutline(q,null,putting,(x,z)=>z*.16);
    const lip=turfOutline(q,null,putting,(x,z)=>Math.max(0,z-10)*.35);
    assert.ok(insideShape(0,9.6,{outer:hill}));
    assert.ok(!insideShape(0,9.6,{outer:lip}) && insideShape(0,-9.6,{outer:lip}));
  }
});

test('pond fringe follows vegetation, leaves the shore and path open and plays as drawn across tiles',()=>{
  const shape=outer=>({outer,holes:[],box:boundsOf(outer)});
  const rect=(w,n,e,s)=>shape([[w,n],[e,n],[e,s],[w,s]]);
  const pond=rect(-40,-20,40,0),fairway=rect(-32,-1,32,24),course=rect(-60,-60,60,60);
  const golf={courses:[course],fairways:[fairway],tracks:[],bunkers:[],greens:[],tees:[],ranges:[]};
  const paths=[{box:[18,-10,18,30],points:[[18,-10],[18,30]],width:2.4}];
  const tile={bounds:[-64,-64,64,64],padded:[-80,-80,80,80],vectors:{water:[pond],parking:[],nearBuildings:[],roads:[],paths,pitches:[],playgrounds:[],pools:[],landmarks:[],golf:[]},
    rawHeight:()=>1,imagery:{ndvi:x=>x<0?.5:.16,color:()=>null}};
  const input={golf,pads:[],diamonds:[],fields:[],tracks:[],rinks:[],skates:[],pools:[],playgrounds:[]};
  const regions=planRecreation(input,tile).recipes.flatMap(r=>r.regions);
  assert.ok(regions.some(g=>g.finish==='golf-bank'));
  for (const [x,z] of [[0,1],[0,-4],[18,2.5],[18,6]]) assert.ok(!regions.some(g=>insideShape(x,z,g)));
  for (const bounds of [[-64,-64,0,64],[0,-64,64,64]]) {
    const packets=regions.flatMap(g=>{
      const mesh=meshRegion(region(g),bounds,4);
      if (!mesh.i.length) return [];
      const p=surfacePacket(mesh,'recSurface',{height:()=>1,normal:()=>{}});
      return [Object.assign(p,surfaceAttributes(g.finish,p.position.length/3,.4,p.position))];
    });
    const index=buildSurfaceIndex(packets,bounds);
    for (const x of bounds[0]?[-10,-.1]:[.1,10]) for (const z of [2,3.6,5]) {
      const q=sampleSurface({bounds,packets,index},x,z);
      const expected=regions.find(g=>insideShape(x,z,g)).finish==='golf-bank'?'rough':'fairway';
      assert.equal(groundOf(q.surface,q.finish).name,expected);
      if (Math.abs(x)>1) assert.equal(expected,z<3 || x<0 && z<4?'rough':'fairway');
    }
  }
});
