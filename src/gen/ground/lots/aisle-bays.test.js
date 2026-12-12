import test from 'node:test';
import assert from 'node:assert/strict';
import {aisleBays} from './aisle-bays.js';
import {collide,corners} from './stalls.js';
import {dressLane,planService} from './service.js';
import {paintLot} from './paint.js';
import {extent} from '../../../data/geography.js';

function fixture(outer,points) {
  const box=extent(outer);
  const lot={mapped:true,whole:true,key:'m:lot',area:2000,polys:[{outer,box}],box};
  const road={cls:'service',service:'parking_aisle',points,box:extent(points)};
  return {lot,tile:{vectors:{roads:[road]}}};
}

function bend(shear=0) {
  const arc=r=>Array.from({length:25},(_,i)=>[r*Math.cos(i/24),r*Math.sin(i/24)]);
  const {tile,lot}=fixture([...arc(109),...arc(96).reverse()],arc(100));
  const pitch=2.74*Math.hypot(1,shear);
  tile.imagery={color(x,z,out) {
    const t=105.9*Math.atan2(z,x),u=t-shear*(Math.hypot(x,z)-105.9);
    // Two worn bays in an otherwise empty, striped shoulder.
    return out.fill(110+(t<33 || t>39?12*Math.cos(2*Math.PI*u/pitch):0));
  }};
  return {tile,lot,pitch};
}

test('a single curved row fits empty bays, shares dividers and preserves a short faded run',()=>{
  for (const shear of [0,.58,-.58]) {
    const {tile,lot,pitch}=bend(shear);
    const {rows}=aisleBays(tile,lot);
    assert.equal(rows.length,1);
    const {stalls}=rows[0];
    assert.ok(Math.abs(stalls.length-102/pitch)<2);
    const p=stalls[0],q=stalls[1];
    assert.ok(Math.abs(p.pitch-pitch)<.04);
    assert.ok(Math.abs(p.fx*p.ux+p.fz*p.uz-shear/Math.hypot(1,shear))<.02);
    assert.ok(stalls.every(p=>Math.hypot(p.x,p.z)>105));
    assert.deepEqual(corners(p)[2],corners(q)[1]);
    for (let i=1;i<stalls.length;i++) assert.ok(!collide(corners(stalls[i-1],.01),corners(stalls[i],.01)));
    let count=0;
    paintLot({polygon(){count++;}},stalls);
    assert.equal(count,stalls.length+1);
  }
});

test('bare pavement, a broken outline and multiple parking aisles do not qualify',()=>{
  const {tile,lot}=bend();
  assert.equal(aisleBays(tile,{...lot,whole:false}),null);
  assert.equal(aisleBays({...tile,imagery:{color:(x,z,out)=>out.fill(140)}},lot),null);
  tile.vectors.roads.push({...tile.vectors.roads[0]});
  assert.equal(aisleBays(tile,lot),null);
});

test('a long unmarked stretch ends the painted shoulder',()=>{
  const {tile,lot}=bend(),paint=tile.imagery.color;
  tile.imagery.color=(x,z,out)=>Math.atan2(z,x)<.55?paint(x,z,out):out.fill(110);
  const {rows}=aisleBays(tile,lot);
  assert.ok(rows[0].stalls.every(p=>Math.atan2(p.z,p.x)<.6));
});

test('a launch takes paired angled tow rows with turning space and a through lane',()=>{
  const site=w=>fixture([[0,-w],[90,-w],[90,w],[0,w]],[[0,0],[30,0],[60,0],[90,0]]);
  const {tile,lot}=site(16);
  assert.equal(aisleBays(tile,lot),null);
  tile.ruralPlan=[{ramp:{x:-15,z:0}}];
  assert.equal(aisleBays(tile,site(10).lot),null);
  const {rows}=aisleBays(tile,lot);
  assert.equal(rows.length,2);
  for (const row of rows) {
    assert.equal(row.stalls.length,19);
    for (const p of row.stalls) {
      assert.ok(p.angled && p.depth>12 && p.pitch*Math.abs(p.fz)>3.4);
      assert.ok(corners(p).every(([x,z])=>x>1.8 && x<88.2 && Math.abs(z)>=3.79));
    }
  }
});

test('the queue has a painted exit, a clear crossing and no order furniture on occupied ground',()=>{
  const lane={points:[[0,0],[50,0]],window:28,total:50,source:'mapped'};
  const {islands,edge,furniture}=dressLane(lane,()=>true,()=>true,(x,z)=>z<0 || Math.abs(x-18)>3);
  assert.ok(islands.some(q=>q.planted) && furniture.some(q=>q.kind==='lot.menu'));
  assert.ok(islands.every(q=>q.ring.every(([x,z])=>Math.abs(z)>1.75 && Math.abs(x-18)>3)));
  assert.ok(edge.at(-1)[0]>lane.window+15 && edge.at(-1)[0]<lane.total);
  const blocked=dressLane(lane,()=>true,()=>false);
  assert.equal(blocked.furniture.length+blocked.islands.length,0);
});

test('a mapped pickup lane continues beyond the far corner in either digitization direction',()=>{
  const ring=[[0,-14],[30,-14],[30,0],[0,0]];
  const driveThrough={x:7,z:0,dirX:0,dirZ:1};
  const buildingPlan={buildings:[{id:'shop',reg:{ring}}],frontage:[{id:'shop',driveThrough}]};
  for (const points of [[[-20,3],[45,3]],[[45,3],[-20,3]]]) {
    const roads=[{cls:'service',service:'',points,box:extent(points)}];
    const tile={padded:[-50,-50,50,50],buildingPlan,vectors:{roads,nearBuildings:[]}};
    const [lane]=planService(tile).lanes;
    assert.equal(lane.source,'mapped');
    assert.ok(lane.points[0][0]<0 && lane.points.at(-1)[0]>33);
    assert.ok(lane.total-lane.window>=26);
  }
});
