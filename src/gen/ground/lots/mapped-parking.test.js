import test from 'node:test';
import assert from 'node:assert/strict';
import {loadVectors} from '../../../data/vectors.js';
import {mappedLots} from './whole.js';
import {planGrid} from './grid.js';
import {layGrid} from './lay-grid.js';
import {planAccessible,planLamps} from './plan.js';
import {StallSet} from './stalls.js';
import {rigLots} from './trucks.js';

const polygon=(x,z,w,h)=>({outer:[[x,z],[x+w,z],[x+w,z+h],[x,z+h]],holes:[],box:[x,z,x+w,z+h]});
const lot=(p,other={})=>({key:'m:4',mapped:true,whole:true,polys:[p],box:p.box,
  area:(p.box[2]-p.box[0])*(p.box[3]-p.box[1]),...other});

test('parking tags survive the wide read and the pavement read at a tile seam',async()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLon:1000,mPerDegLat:1000};
  const feature=(x,id)=>({id,type:3,geom:[{outer:polygon(x,20,30.5,20).outer.map(([x,z])=>[-z/1000,x/1000]),holes:[]}],
    tags:{class:'parking',source_tags:JSON.stringify({capacity:'20',surface:'asphalt','capacity:disabled':'3',lit:'no'})}});
  const base={land_use:[feature(240,4)],infrastructure:[feature(380,5)]};
  const source={theme:async name=>({tiles:name==='base'?[base]:[],errors:[]})};
  const read=async x=>{
    const bounds=[x,0,x+256,256],padded=[x-64,-64,x+320,320];
    const vectors=await loadVectors(source,bounds,padded,origin,[],{signal:new AbortController().signal,allow:true});
    assert.equal(vectors.parkingFar.length,2);
    assert.equal(vectors.parkingFar[1].capacity,20);
    assert.equal(vectors.parkingFar[0],vectors.parking[0]);
    return mappedLots({origin,bounds,padded,vectors})[0];
  };
  const a=await read(0),b=await read(256);
  assert.deepEqual(a,b);
  assert.equal(a.surface,'asphalt');
  assert.equal(a.capacity,20);
  assert.equal(a.accessible,3);
  assert.equal(a.lit,'no');
  const grid=planGrid(a,{roads:[]});
  assert.equal(grid.pitch,3);
  const lay=window=>layGrid(grid,a,{window,open:(x,z)=>x>=240 && x<=270.5 && z>20 && z<40,
    green:()=>false,building:()=>false,cut:()=>false,claims:()=>true}).rows.flatMap(r=>r.stalls.map(p=>[p.x,p.z]));
  const left=lay([-64,-64,320,320]),right=lay([192,-64,576,320]);
  assert.equal(left.length,20);
  assert.deepEqual(left,right);
});

test('capacity can resolve an ambiguous footprint without overriding aisles or incomplete surveys',()=>{
  const a=lot(polygon(0,0,35,21.5)),ctx={roads:[],place:'tagged'};
  const plain=planGrid(a,ctx),tagged=planGrid({...a,capacity:14},ctx);
  assert.ok(Math.abs(tagged.theta-plain.theta)>1.5);
  assert.ok(Math.abs(tagged.pitch-3)<1e-7);
  assert.deepEqual(planGrid({...a,capacity:14,whole:false},ctx),plain);
  assert.deepEqual(planGrid({...a,capacity:500},ctx),plain);
  const roads=[{cls:'service',service:'parking_aisle',points:[[0,10],[35,10]],box:a.box}];
  assert.deepEqual(planGrid({...a,capacity:14},{roads}),planGrid(a,{roads}));
});

test('recorded accessible counts keep painted stalls and reserve the remaining bays at the door',()=>{
  for (const count of [0,1,3,6]) {
    const stalls=Array.from({length:15},(_,i)=>({x:i*2.8,z:10,ux:1,uz:0,fx:0,fz:1,pitch:2.8,depth:5.5}));
    stalls[0].kind='accessible';stalls[1].kind='hatch';
    const mapped=[lot(polygon(-5,0,50,20),{accessible:count,lit:'no'})];
    const plan={stalls,set:new StallSet(stalls),mapped,open:()=>false,nearEdges:()=>[],islands:[]};
    planAccessible(plan,[{x:20,z:17,reach:38}]);
    assert.equal(stalls[0].kind,'accessible');
    assert.equal(stalls.filter(p=>p.kind==='accessible').length,Math.max(1,count));
    assert.deepEqual(planLamps(plan),[]);
    mapped[0].lit='yes';
    assert.ok(planLamps(plan).length>0);
  }
});

test('dedicated rig capacity distinguishes the truck area from a nearby passenger lot',()=>{
  const t={padded:[-10,-10,260,150],vectors:{parking:[{...polygon(0,0,100,65),trucks:24,capacity:25}]}};
  assert.equal(rigLots(t).length,1);
  t.vectors.parking[0].capacity=200;
  assert.equal(rigLots(t).length,0);
  Object.assign(t.vectors.parking[0],{trucks:0,name:'Truck stop guest parking'});
  assert.equal(rigLots(t).length,0);
});

test('a mapped access aisle does not consume an adjacent shop’s inferred allocation',()=>{
  const row=z=>Array.from({length:9},(_,i)=>({x:i*2.8,z,ux:1,uz:0,fx:0,fz:1,pitch:2.8,depth:5.5}));
  const one=row(10),two=row(30),stalls=[...one,...two];
  const mapped=[lot(polygon(-5,0,40,20),{accessible:1})];
  planAccessible({mapped,set:new StallSet(stalls)},[{x:10,z:19,reach:38}]);
  assert.equal(one.filter(p=>p.kind==='accessible').length,1);
  assert.equal(two.filter(p=>p.kind==='accessible').length,2);
});
