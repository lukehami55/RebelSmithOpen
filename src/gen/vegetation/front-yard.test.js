import test from 'node:test';
import assert from 'node:assert/strict';
import {regionAt} from '../../core/region.js';
import {planFrontYards,rowOf} from './front-yard.js';
import {FORM_SIZE} from './species.js';
import {planHomeFront} from './foundation.js';

// A street with its walk along z=100..112, homes fourteen metres back from it, their drives beside them.
const homes=Array.from({length:12},(_,k)=>({cx:20+k*18,cz:77,ring:[[13+k*18,72],[27+k*18,72],[27+k*18,82],[13+k*18,82]]}));
const surface=(x,z)=>z>=100 && z<112?'road':z>=97 && z<100?'sidewalk':z>=72 && z<82 && homes.some(h=>x>h.ring[0][0] && x<h.ring[1][0])?'building':z>=82 && z<97 && (x+7)%18<3?'driveway':'ground';
const ring2=(x,z)=>Math.min(...homes.map(h=>Math.hypot(Math.max(h.ring[0][0]-x,0,x-h.ring[1][0]),Math.max(72-z,0,z-82))));
const site={free:(x,z,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>surface(x+a,z+b)==='ground'),open:(x,z)=>surface(x,z)==='ground',roofAt:ring2};
function tile(rise=null) {
  const buildings=homes.map((reg,id)=>({id,kind:'house',reg}));
  return {bounds:[0,0,256,256],region:regionAt(40,-83),surfaceAt:surface,vectors:{trees:[],roads:[],nearBuildings:homes.map(h=>({box:[h.ring[0][0],72,h.ring[1][0],82],area:140}))},
    housing:{at:()=>({year:1972})},buildingPlan:{byId:new Map(buildings.map(b=>[b.id,b])),frontage:buildings.map(b=>({id:b.id,door:{x:b.reg.cx,z:82,dirX:0,dirZ:1}}))},
    ...(rise?{lidar:{stats:{density:4},vehicles:rise}}:null)};
}
const plan=(rise,crowns=[])=>planFrontYards(tile(rise),{site,canopy:null,crowns});

test('front yards are planted alike every time, and never on a drive or a walk',()=>{
  const a=plan(),b=plan(),all=[...a.crowns.map(c=>[c.x,c.z]),...a.pieces.map(p=>[p[1],p[2]])];
  assert.deepEqual(a,b);
  assert.ok(all.length>=6);
  for (const [x,z] of all) assert.equal(surface(x,z),'ground');
});
test('what the laser met is planted where it stood and as high, and not again under a crown already known',()=>{
  const cells={bounds:[0,0,256,256],cols:256,rows:256,brush:new Uint8Array(65536),car:new Uint8Array(65536),rise:new Uint8Array(65536)};
  for (const [x,z] of [[56,90],[57,90],[56,91],[57,91]]) {cells.rise[z*256+x]=20;cells.brush[z*256+x]=3;}
  const near=o=>o.pieces.filter(p=>Math.hypot(p[1]-57,p[2]-91)<.6);
  assert.equal(near(plan(cells)).length,1);
  assert.equal(near(plan(cells,[{x:57,z:91,radius:3,height:5}])).length,0);
});
test('hedge, fence and clump are told apart',()=>{
  const line=(n,rows,h=1.3)=>Array.from({length:n*rows},(_,k)=>[k%n+.5,Math.floor(k/n)+.5,h]);
  assert.ok(rowOf(line(12,2)).hedge);
  assert.ok(rowOf(line(12,1)).thin);
  assert.equal(rowOf(line(4,4)),null);
});
test('the gutter along a wall is no hedge, and a hedge before windows stays under the sill',()=>{
  const row=h=>{const cells={bounds:[0,0,256,256],cols:256,rows:256,brush:new Uint8Array(65536),car:new Uint8Array(65536),rise:new Uint8Array(65536)};for (let x=32;x<44;x++) for (const z of [84,85]) {cells.rise[z*256+x]=h;cells.brush[z*256+x]=3;}return plan(cells).pieces.filter(p=>p[0]==='hedge');};
  assert.equal(row(23).length,0);
  const low=row(13);
  assert.ok(low.length>5 && low.every(p=>p[3].sy*FORM_SIZE.hedge[0]<1.05));
});
test('shrubs before low windows end at the sill or stay away, however low it is',()=>{
  const places=[regionAt(40,-83),regionAt(33,-84),regionAt(28,-81),regionAt(37,-122)],top=(q,sill)=>q[3].sy*(FORM_SIZE[q[0]]?.[0] ?? 0)>Math.max(.45,sill)*1.6;
  const planted=(sill,region,dx,year)=>{
    const out=[],home={cx:60+dx,cz:77},ring=[[53+dx,72],[67+dx,72],[67+dx,82],[53+dx,82]],b={id:'a',box:[53+dx,72,67+dx,82],area:140,outer:ring};
    const t={bounds:[0,0,256,256],region,surfaceAt:null,origin:null,housing:{at:()=>({year})},buildingPlan:{byId:new Map([['a',{id:'a',kind:'house',reg:{ring,...home}}]])}};
    planHomeFront(t,{free:()=>true,open:()=>true,roofAt:()=>9,sill:()=>sill},b,(form,x,z,o)=>out.push([form,x,z,o]),[],{id:'a',door:{x:60+dx,z:82,dirX:0,dirZ:1}},()=>null);
    return out;
  };
  let bare=0,low=0;
  for (const region of places) for (let k=0;k<40;k++) for (const year of [1925,1965,2005]) {
    bare+=planted(Infinity,region,k*3.7,year).length;
    for (const sill of [.27,.4,.6,.9]) {const list=planted(sill,region,k*3.7,year);low+=list.length;assert.ok(!list.some(q=>top(q,sill)),`a shrub far above a sill of ${sill}`);}
  }
  assert.ok(bare>200 && low>200);
});
