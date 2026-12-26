import test from 'node:test';
import assert from 'node:assert/strict';
import {entranceRows} from './entrance-rows.js';
import {inventoryRows} from './inventory.js';
import {occupied} from './read-lot.js';
import {entranceBeds} from './entrance-beds.js';
import {parkCars,paintStalls,planParking} from '../parking.js';
import {site} from '../../../catalogue/existing/sample-site.js';

function scene(angle=0) {
  const t=site(),c=Math.cos(angle),s=Math.sin(angle);
  const door={x:0,z:0,dirX:c,dirZ:s};
  const front={door,kind:'civic',id:'office'};
  t.buildingPlan={frontage:[front],buildings:[front]};
  const map=(x,z)=>[z*c-x*s,x*c+z*s];
  const light=(u,v)=>Math.abs(u)<=12 && Math.abs(v-8)<2.6 &&
    Math.abs(u-2.75*Math.round(u/2.75))<.18?173:120;
  t.imagery={blocks:new Map(),ndvi:()=>0,color:(x,z,out)=>out.fill(light(...map(x,z)))};
  return {t,front,map};
}
const no=()=>false,yes=()=>true;

test('an unoutlined public lot needs repeated stripes, room to reverse and no existing bank',()=>{
  for (const angle of [0,.7,1.3]) {
    const {t,front,map}=scene(angle);
    const open=(x,z)=>{const [u,v]=map(x,z);return Math.abs(u)<14 && v>3 && v<18;};
    const [a]=entranceRows(t,open,no);
    assert.ok(a);
    const row=a.rows[0].stalls;
    assert.equal(row.length,8);
    for (const p of row) {
      assert.ok(Math.abs(p.pitch-2.75)<.03);
      assert.equal(p.frontage,front.door);
      assert.ok(map(p.x,p.z)[1]>=7 && map(p.x,p.z)[1]<=9);
    }
    assert.deepEqual(entranceRows(t,open,yes),[]);
    assert.deepEqual(entranceRows(t,(x,z)=>Math.abs(map(x,z)[1]-8)<2.7,no),[]);
    front.engineApron={};
    assert.deepEqual(entranceRows(t,open,no),[]);
    delete front.engineApron;
    front.kind='house';
    assert.deepEqual(entranceRows(t,open,no),[]);
  }
});

test('a bare court, isolated kerb, building shadow or missing imagery supplies no bank',()=>{
  const {t}=scene();
  for (const light of [()=>115,(x,z)=>Math.abs(z)<.3?185:115,(x,z)=>z<2?75:135]) {
    t.imagery.color=(x,z,out)=>out.fill(light(x,z));
    assert.deepEqual(entranceRows(t,yes,no),[]);
  }
  t.imagery=null;
  assert.deepEqual(entranceRows(t,yes,no),[]);
});

test('a dealer pin alone supplies neither cars nor paint',()=>{
  const {t,front}=scene();
  front.trade=front.premises='dealer';
  t.imagery.color=(x,z,out)=>out.fill(145);
  assert.deepEqual(inventoryRows(t,yes),[]);
  const p={kind:'stock',x:0,z:0,fx:1,fz:0,ux:0,uz:1,pitch:2.8,depth:5.4,occupancy:1};
  const cars=parkCars([p],t.bounds,t.height,0);
  assert.equal(cars.instances[0].kind,'car.parked');
  assert.equal(cars.colliders.length,1);
  assert.equal(cars.instances[0].count,1);
  let marks=0;
  paintStalls({bounds:t.bounds,polygon(){marks++;}},{stalls:[p]});
  assert.equal(marks,0);
});

test('a worn divider can be bridged inside a bank and the existing access kit still serves it',()=>{
  const {t,front}=scene();
  const color=t.imagery.color;
  t.imagery.color=(x,z,out)=>Math.abs(z)<.3?out.fill(120):color(x,z,out);
  front.b={box:[-20,-15,0,15]};
  const open=(x,z)=>x>3 && x<20 && Math.abs(z)<14;
  const lot=planParking(t,{edges:[],nodes:new Map()},no,no,{hard:open,building:no});
  assert.equal(lot.stalls.length,8);
  assert.equal(lot.stalls.filter(p=>p.kind==='accessible').length,2);
  assert.equal(lot.stalls.filter(p=>p.kind==='hatch').length,1);
  assert.equal(lot.furniture.filter(p=>p.kind==='lot.accessible').length,2);
  const blocked=planParking(t,{edges:[],nodes:new Map()},(x,z)=>Math.abs(z)<5,no,{hard:open,building:no});
  assert.equal(blocked.stalls.length,0);
});

test('stock needs car bodies facing an open aisle and only the small showroom may claim it',()=>{
  const {t,front}=scene();
  front.trade=front.premises='dealer';
  t.imagery.color=(x,z,out)=>out.fill(Math.abs(x-11)<2.2 && Math.abs(z)<12 &&
    Math.abs(z-Math.round(z/2.8)*2.8)<.9?45:154);
  const [bank]=inventoryRows(t,yes);
  assert.ok(bank.rows[0].stalls.length>=7);
  assert.ok(bank.rows[0].stalls.every(p=>p.kind==='stock' && p.occupancy>.9));
  assert.deepEqual(inventoryRows(t,(x,z)=>x>=9 && x<=13),[]);
  delete front.premises;
  assert.deepEqual(inventoryRows(t,yes),[]);
});

test('a planted strip needs a wall behind it and a clear edge to the lane',()=>{
  const {t}=scene();
  const planted=[],accept=b=>planted.push(b);
  t.imagery.ndvi=(x,z)=>z>=5 && z<=12 && x<5?.3:0;
  entranceBeds(t,yes,no,accept);
  entranceBeds(t,no,yes,accept);
  assert.equal(planted.length,0);
  entranceBeds(t,yes,yes,accept);
  assert.equal(planted.length,1);
  assert.ok(planted[0].shrubs>=3);
  assert.ok(planted[0].ring.every(([x,z])=>x>1.5 && x<4 && z>4));
  t.imagery.ndvi=()=>.4;
  entranceBeds(t,yes,yes,accept);
  assert.equal(planted.length,1);
});

test('a detached row across the drive does not sprout access posts in open paving',()=>{
  const {t,front}=scene();
  const color=t.imagery.color;
  t.imagery.color=(x,z,out)=>color(x-20,z,out);
  front.b={box:[-20,-15,0,15]};
  const hard=(x,z)=>x>10 && x<34 && Math.abs(z)<14;
  const lot=planParking(t,{edges:[],nodes:new Map()},no,no,{hard,building:no});
  assert.equal(lot.stalls.length,8);
  assert.ok(lot.stalls.every(p=>p.remoteBank && !p.kind));
  assert.ok(!lot.furniture.some(f=>f.kind==='lot.accessible'));
});

test('blue asphalt along a pale island is not a solid row of parked cars',()=>{
  const p={x:0,z:0,fx:1,fz:0,ux:0,uz:1,depth:5.4,remoteBank:true};
  const image={color:(x,z,out)=>x< -4?out.fill(166):[59,77,96]};
  assert.equal(occupied(p,true,image),0);
  image.color=(x,z,out)=>out.fill(x< -4?136:Math.abs(x)<1?205:48);
  assert.equal(occupied(p,true,image),1);
});

test('both tiles recover the same bank when the entrance is across the seam',()=>{
  for (const dealer of [false,true]) {
    const {t,front}=scene();
    const color=t.imagery.color;
    if (dealer) {
      front.trade=front.premises='dealer';
      t.imagery.color=(x,z,out)=>out.fill(Math.abs(x-25)<2.2 && Math.abs(z)<12 &&
        Math.abs(z-Math.round(z/2.8)*2.8)<.9?45:154);
    } else t.imagery.color=(x,z,out)=>color(x-20,z,out);
    const edge=dealer?25:28;
    const bank=(west)=>{
      t.bounds=[west,-128,west+256,128];
      t.padded=[west-64,-192,west+320,192];
      return dealer?inventoryRows(t,yes):entranceRows(t,yes,no);
    };
    const left=bank(edge-256);
    assert.ok(left.length);
    assert.deepEqual(bank(edge),left);
    assert.deepEqual(bank(edge+256),[]);
  }
});
