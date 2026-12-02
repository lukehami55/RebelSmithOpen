import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inferRoofFinishes,inferRoofRidges} from './roof-evidence.js';
import {buildingsMesh} from './mesh.js';
import {makeMaterials} from './materials.js';
import {buildSurfaceFinishes,showSurfaceFinishes} from './surface-finish-kit.js';

function footprint(x,extra={}) {
  return {
    id:x,area:100,box:[x,0,x+10,10],outer:[[x,0],[x+10,0],[x+10,10],[x,10]],holes:[],height:4.7,
    ...extra,
  };
}
const bounds=[-5,-5,70,20];

test('roof color uses dense interior agreement and preserves known paint or uncertain observations',()=>{
  const buildings=[
    footprint(0),footprint(12),footprint(24,{roofColor:'#98442c'}),footprint(36),
    footprint(48),footprint(60,{part:true}),
  ];
  const color=(x,z)=>x<11?[161,110,81]:x<23?[76,103,141] :
    x<35?[76,103,141] : x<47?[146,145,145] : x<59&&z>5?[144,104,72]:[43,30,22];
  const records=inferRoofFinishes({buildings},bounds,color);
  assert.deepEqual(records,[{index:0,finish:'warm',confidence:1},{index:1,finish:'blue',confidence:1}]);
});

test('image finish changes only the matching roof span and can restore the baseline',()=>{
  const buildings=[footprint(0),footprint(12,{roofColor:'#98442c'})];
  const terrain={bounds,heights:[15,16,15.5,16.5],side:2};
  const kit=buildingsMesh({buildings},terrain,makeMaterials());
  const colors=kit.roof.geometry.getAttribute('color');
  const original=colors.array.slice();
  const estimate=buildSurfaceFinishes('roof',kit.roof,kit.roofSpans,[
    {index:0,finish:'blue',confidence:.93},{index:1,finish:'blue',confidence:1},
  ]);
  assert.equal(estimate.rendered,1);
  const [,end]=kit.roofSpans.get(0);
  showSurfaceFinishes(estimate,true);
  assert.notDeepEqual(colors.array.slice(0,end),original.slice(0,end));
  assert.deepEqual(colors.array.slice(end),original.slice(end));
  showSurfaceFinishes(estimate,false);
  assert.deepEqual(colors.array,original);
});

test('a continuous centerline tone break supports a roof axis and preserves mapped shapes',()=>{
  const house={...footprint(0),kind:'house',height:6.5,area:126,box:[0,0,14,9],outer:[[0,0],[14,0],[14,9],[0,9]]};
  const terrain={bounds,heights:[15,15,15,15],side:2};
  const sample=(x,z)=>x<0 || x>14 ? [62,78,53] : x<7 ? [92,88,85] : [147,143,140];
  const evidence=inferRoofRidges({buildings:[house]},bounds,sample);
  assert.equal(evidence.length,1);
  assert.equal(evidence[0].orientation,'across');
  const refined=buildingsMesh({buildings:[house]},terrain,{},evidence);
  const base=buildingsMesh({buildings:[house]},terrain,{});
  assert.equal(refined.roofDetails.get(0).ridgeEvidence.changed,true);
  const {position}=refined.roof.geometry.attributes;
  const peak=Array.from({length:position.count},(_,i)=>[position.getX(i),position.getY(i),position.getZ(i)])
    .filter(([,y])=>Math.abs(y-21.5)<.001);
  assert.ok(peak.length>=2 && peak.every(([x])=>Math.abs(x-7)<.001));
  assert.equal(refined.roofDetails.get(0).roofHeight,base.roofDetails.get(0).roofHeight);
  assert.equal(refined.facadeDetails.get(0)?.windows,base.facadeDetails.get(0)?.windows);
  const mapped={...house,roofShape:'flat'};
  assert.deepEqual(inferRoofRidges({buildings:[mapped]},bounds,sample),[]);
  const guarded=buildingsMesh({buildings:[mapped]},terrain,{},evidence);
  assert.equal(guarded.roofDetails.get(0)?.ridgeEvidence,undefined);
});

test('short shadows and color changes without matching roof materials do not place a ridge',()=>{
  const buildings=[footprint(0,{kind:'house'})];
  assert.deepEqual(inferRoofRidges({buildings},bounds,(x,z)=>x<4 && z<5?[88,84,80]:[137,133,129]),[]);
  assert.deepEqual(inferRoofRidges({buildings},bounds,(x,z)=>z<5?[132,99,78]:[139,153,172]),[]);
  assert.deepEqual(inferRoofRidges({buildings},bounds,()=>[141,135,128]),[]);
  assert.deepEqual(inferRoofRidges({buildings},bounds,(x,z)=>z<5?[92,88,85]:[147,143,140]),[]);
});
