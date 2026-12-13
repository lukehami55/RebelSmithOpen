import assert from 'node:assert/strict';
import test from 'node:test';
import {loadSettings} from '../../settings.js';
import {marketArea} from '../../data/vectors.js';
import {Space} from '../../world/clearance.js';
import {assemble} from './assemble.js';
import {boundsOf,makeFrame,wholeBoxInside} from './geometry.js';
import {generateRecreation} from './index.js';
import {marketRecipes} from './markets.js';

const rect=(...bounds)=>makeFrame(0,0,1,0).rect(...bounds);
const area=(outer,holes=[])=>({outer,holes,id:'square',box:boundsOf(outer),designation:'square'});
const square=area(rect(-13,-8,13,8));
const town=(marketSites=[square],bounds=[-64,-64,64,64])=>({
  key:'0,0',bounds,padded:[-128,-128,128,128],region:{biome:'midwest'},
  height:()=>10,rawHeight:()=>10,surfaceAt:()=>'hard',clearance:()=>6,
  vectors:{marketSites,nearBuildings:[],buildings:[],roads:[],paths:[],rails:[],parking:[],water:[],land:[],
    landmarks:[],pitches:[],playgrounds:[],pools:[],golf:[],trees:[],grounds:[],zones:[],places:[]},
});
const pitches=t=>marketRecipes(t,{pieces:[]}).flatMap(r=>r.pieces);

test('market day is explicit and only reads outdoor pedestrian or market polygons',()=>{
  const setting=q=>loadSettings(new URLSearchParams(q)).markets;
  assert.equal(setting(''),'off');
  assert.equal(setting('markets=on'),'on');
  assert.equal(setting('markets=true'),'off');
  const f={type:3,tags:{class:'pedestrian'}};
  assert.equal(marketArea(f,{area:'yes'}),'pedestrian');
  assert.equal(marketArea(f,{place:'square'}),'square');
  assert.equal(marketArea({...f,tags:{class:'commercial'}},{amenity:'marketplace'}),'marketplace');
  for (const tags of [{access:'private'},{motor_vehicle:'yes'},{location:'indoor'},{building:'yes'},{foot:'no'},{area:'no'},{public_transport:'platform'}])
    assert.equal(marketArea(f,tags),null);
  assert.equal(marketArea({...f,type:2},{}),null);
  assert.equal(marketArea({...f,tags:{class:'retail','@name':'City Market'}},{}),null);
});

test('normal recreation batches temporary pitches, keeps an aisle and claims the full canopy',()=>{
  const off=town([]);
  off.vectors.paved=[{...square,kind:'plaza'}];
  const noEvent=generateRecreation(off);
  assert.ok(!noEvent.meta.market && !noEvent.instances.length);
  const t=town(),out=generateRecreation(t);
  assert.equal(out.meta.market,1);
  assert.equal(out.instances.length,1);
  assert.equal(out.instances[0].kind,'site.canopy');
  assert.equal(out.instances[0].count,8);
  const roofs=out.instances[0].data;
  assert.ok(new Set(roofs.filter((_,i)=>i%12===5)).size>=3);
  assert.equal(out.meshes.length,1);
  assert.ok(out.meshes[0].index.length/3<=8*200);
  assert.ok(out.meshes[0].position.every(Number.isFinite));
  const stands=t.space.claims.filter(s=>s.kind==='stand');
  assert.equal(stands.length,8);
  assert.ok(stands.every(({shape:s})=>Math.abs(s.z)-s.hv>=1.5));
  assert.ok(stands.every(({shape:s})=>Math.abs(s.x)-s.hu>=1));
  assert.equal(out.colliders.filter(c=>c.kind==='post').length,32);
  assert.equal(out.colliders.filter(c=>c.kind==='market').length,8);
  assert.equal(t.space.standing('tree',{x:stands[0].shape.x,z:stands[0].shape.z,r:.5})?.kind,'stand');
});

test('even an unrecorded entrance keeps a clear strip along the wall and a service shutter has loading room',()=>{
  const t=town([area(rect(-13,-16,13,16))]);
  t.vectors.nearBuildings=[area(rect(-14,-23,14,-16))];
  t.buildingPlan={frontage:[{garages:[{x:0,z:16,width:6}]}]};
  const stands=pitches(t);
  assert.ok(stands.some(p=>p.z<0));
  assert.ok(stands.some(p=>p.z>0));
  assert.ok(stands.every(p=>p.z-2.42>=-16+2.4));
  assert.ok(stands.every(p=>Math.hypot(Math.max(0,Math.abs(p.x)-2.45),16-p.z-2.42)>=7));
});

test('a rotated pitch must clear even narrow intrusions and small internal islands',()=>{
  const f=makeFrame(672,-345,.6,.8,2.45,2.42);
  const square=f.rect(-6,-6,6,6);
  assert.ok(wholeBoxInside(f,area(square),.18));
  assert.ok(!wholeBoxInside(f,area(square,[f.rect(.35,.45,.47,.58)]),.18));
  const notch=[...square.slice(0,2),f.at(6,.36),f.at(2.54,.36),f.at(2.54,.58),f.at(6,.58),...square.slice(2)];
  assert.ok(wholeBoxInside(f,area(notch)));
  assert.ok(!wholeBoxInside(f,area(notch),.18));
});

test('pitches stay off roads, walks, ramps, loading routes and steep ground',()=>{
  for (const surface of ['road','sidewalk','driveway','parking','path','court','water','building','ground']) {
    const t=town();
    t.surfaceAt=(_,z)=>z>7?surface:'hard';
    assert.equal(pitches(t).length,4,surface);
  }
  const t=town();
  t.vectors.paths=[{points:[[-20,-5],[20,-5]],box:[-20,-5,20,-5]}];
  t.buildingPlan={frontage:[{id:'entry',door:{x:8.25,z:9,dirX:0,dirZ:-1}}]};
  t.landings=[{x:-8.25,z:5}];
  t.vectors.marketFixtures=[[-2.75,5]];
  const free=pitches(t);
  assert.equal(free.length,1);
  assert.ok(free[0].x>2 && free[0].x<4);
  const hill=town();
  hill.height=x=>.1*x;
  assert.deepEqual(pitches(hill),[]);
});

test('duplicate outlines respect small holes and a split site emits each stand only once',()=>{
  const courtyard=area(square.outer,[rect(-8.4,5.9,-8,6.3)]);
  const make=bounds=>{
    const t=town([square,courtyard],bounds);
    t.space=new Space(t);
    return assemble(marketRecipes(t,{pieces:[]}),t);
  };
  const all=make(),left=make([-64,-64,0,64]),right=make([0,-64,64,64]);
  assert.equal(all.instances[0].count,7);
  assert.deepEqual([...left.colliders,...right.colliders].map(c=>c.id).sort(),all.colliders.map(c=>c.id).sort());
});
