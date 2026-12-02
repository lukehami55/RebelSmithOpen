import assert from 'node:assert/strict';
import {test} from 'node:test';
import {extent,surfaceHeight} from './geography.js';
import {makeMaterials} from './materials.js';
import {hasParkingEvidence,planParkingLayout} from './parking-layout.js';
import {prepareRoads,roadPoint,roadSection} from './roads.js';
import {buildTransportation,refineParking} from './scene-kits.js';

const ring=(x,z,e,s)=>[[x,z],[e,z],[e,s],[x,s]];
const polygon=(outer,holes=[])=>({outer,holes,box:extent(outer)});

test('Citygen rounds shallow road kinks within survey tolerance and pins shared nodes',()=>{
  const roads=prepareRoads([
    {kind:'residential',paved:true,points:[[0,0],[15,0],[30,3],[45,3]]},
    {kind:'service',paved:true,points:[[30,3],[30,18]]},
  ]);
  const [street]=roads;
  assert.deepEqual(street.stations[0],[0,0]);
  assert.deepEqual(street.stations.at(-1),[45,3]);
  assert.ok(street.stations.some(([x,z])=>x===30 && z===3));
  const near=street.stations.filter(([x])=>Math.abs(x-15)<2);
  assert.ok(near.length>2 && near.every(([x,z])=>z>=0 && z-Math.max(0,(x-15)/5)<.85));
});

test('Citygen keeps offsets on the near side of a tight inside bend',()=>{
  const [road]=prepareRoads([{kind:'primary',width:12,paved:true,points:[[0,0],[3,0],[6,1.5]]}]);
  const i=road.stations.findIndex((_,i)=>road.folds[i]?.left<4);
  assert.ok(i>0);
  const section=roadSection(road,i);
  const [x,z]=roadPoint(section,6);
  const [,outsideZ]=roadPoint(section,-6);
  assert.ok(Math.hypot(x-section.x,z-section.z)<4);
  assert.ok(outsideZ<section.z-5);
});

test('Citygen bays clear entrances and cutouts and retain their alignment across chunks',()=>{
  const lot=polygon(ring(0,0,80,50),[ring(31,1,42,18)]);
  const points=[[13,-4],[13,26]];
  const features={roads:[{kind:'service',width:6,points,box:extent(points)}]};
  const {lines:plan,islands,lamps}=planParkingLayout(lot,features,lot.box);
  assert.ok(plan.length>15);
  assert.ok(islands.length>0 && lamps.length>0);
  for (const [x,z,e,s] of plan) {
    for (let t=0;t<=1;t+=.05) {
      const a=x+(e-x)*t,b=z+(s-z)*t;
      assert.ok(!(b<26 && Math.abs(a-13)<3.2),'mapped access remains clear');
      assert.ok(!(a>31 && a<42 && b<18),'no stripes across the cutout');
    }
  }
  const {lines:left}=planParkingLayout(lot,features,[0,0,40,50]);
  const {lines:right}=planParkingLayout(lot,features,[40,0,80,50]);
  assert.deepEqual(new Set([...left,...right].map(String)),new Set(plan.map(String)));
  assert.deepEqual(planParkingLayout({...lot,surface:'gravel'},features,lot.box),{lines:[],islands:[],lamps:[],imageryAligned:false});
});

test('Citygen fits coherent aerial rows without rendering individual observations as stripes',()=>{
  const parking=[polygon(ring(0,0,55,34)),polygon(ring(61,0,116,34))];
  const terrain={bounds:[0,0,116,34],side:3,heights:[0,4,8,2,7,11,5,9,14]};
  const materials=makeMaterials(),input={terrain,features:{roads:[],parking},materials};
  const {parkingLayouts}=buildTransportation(input);
  assert.equal(parkingLayouts.size,2);
  const raw=Array.from({length:10},(_,i)=>[15,4+2.55*i,20.5,4+2.55*i,.88]);
  const evidence={lines:[...raw,[11,4,11,9,.96]],islands:[]};
  assert.deepEqual(parking.map(lot=>hasParkingEvidence(lot,evidence)),[true,false]);
  const refined=refineParking(input,evidence);
  assert.deepEqual([...refined.layouts.keys()],[0]);
  assert.ok(refined.layouts.get(0).segments>0);
  assert.equal(refined.layouts.get(0).imageryAligned,true);
  assert.equal(refined.objects.length,refined.layouts.get(0).meshes.length);
  const local=planParkingLayout(parking[0],input.features,terrain.bounds,evidence);
  assert.ok(local.lines.filter(([x,z,u,v])=>Math.abs(Math.hypot(u-x,v-z)-5.2)<.001)
    .every(([x,z,u,v])=>Math.abs(z-v)<.00001 && Math.abs(u-x)>5.19));
  assert.equal(planParkingLayout(parking[0],input.features,[0,0,25,34],evidence).imageryAligned,false);
  assert.ok(refined.layouts.get(0).islands>0);
  assert.ok(refined.layouts.get(0).meshes.some(mesh=>mesh.castShadow));
  for (const {meshes} of parkingLayouts.values()) {
    const mesh=meshes.find(mesh=>mesh.material===materials.courtMarkings);
    const points=mesh.geometry.attributes.position;
    for (let i=0;i<points.count;i++) {
      const y=surfaceHeight(terrain,points.getX(i),points.getZ(i));
      assert.ok(Math.abs(points.getY(i)-y-.113)<1e-5);
    }
  }
});

test('a few detected marks leave the full Citygen grid in place',()=>{
  const lot=polygon(ring(0,0,62,48));
  const baseline=planParkingLayout(lot,{},lot.box);
  const evidence={lines:[[15,8,15,13,.92],[18,8,18,13,.88]],islands:[]};
  const result=planParkingLayout(lot,{},lot.box,evidence);
  assert.ok(baseline.lines.length>24);
  assert.deepEqual(result,baseline);
});
