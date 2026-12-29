import test from 'node:test';
import assert from 'node:assert/strict';
import {Placer} from './place.js';
import {sidewalkGroups,shopStreet,menuBoards} from './sidewalk.js';
import {diningBay} from '../buildings/frontage.js';
import {frontCuts} from '../buildings/mainstreet.js';
import {ringEdges} from '../buildings/flat.js';
import {coverFrame,coversOf,coveredAt} from '../buildings/covers.js';
import {frame} from '../buildings/poly.js';
import {furnitureKinds} from '../../render/props-furniture.js';
import {splitterMarker} from './signals.js';

test('a splitter panel faces upstream on a raised nose only, outside the pedestrian cut',()=>{
  const i={x:0,z:16,outer:[[-1,12],[1,12],[1,20],[-1,20]],form:'splitter',curb:.14};
  const tile={bounds:[-30,-30,30,30],streetIslands:[i,{form:'roundabout',x:0,z:0}],
    surfaceAt:(x,z)=>Math.abs(x)<1 && z>=12 && z<=20?'court':'road',height:()=>0};
  const put=new Placer(tile),tip=splitterMarker(tile,i,put);
  assert.ok(tip.spot[1]>17 && tip.spot[1]<20);
  assert.equal(tip.yaw,0);
  const surface=tile.surfaceAt;
  tile.surfaceAt=(x,z)=>z>20?'hard':surface(x,z);
  assert.deepEqual(splitterMarker(tile,i,put),tip);
  tile.surfaceAt=(x,z)=>z>20?'ground':surface(x,z);
  assert.deepEqual(splitterMarker(tile,i,put),tip);
  tile.surfaceAt=(x,z)=>z>20?'sidewalk':surface(x,z);
  assert.equal(splitterMarker(tile,i,put),null);
  tile.surfaceAt=surface;
  tile.streetIslands.push({...i,z:24});
  assert.equal(splitterMarker(tile,i,put),null);
  tile.streetIslands.pop();
  tile.surfaceAt=(x,z)=>z>20 || x<-2?'hard':surface(x,z);
  assert.equal(splitterMarker(tile,i,put),null);
  tile.surfaceAt=surface;
  assert.equal(splitterMarker(tile,{...i,paint:true},put),null);
  put.space.claim('queue',{x:0,z:18,r:2});
  assert.equal(splitterMarker(tile,i,put),null);
  tile.streetIslands=[i];
  assert.equal(splitterMarker(tile,i,new Placer(tile)),null);
});

const e=ringEdges([[0,-12],[24,-12],[24,0],[0,0]])[2];
const cafe={food:true,place:{confidence:.85}};
function scene(width=4) {
  const p={apron:[{}]};
  diningBay(p,e,cafe,6,1.8,0,12);
  const tile={surfaceAt:(x,z)=>z>width?'road':z>=0?'sidewalk':'building',height:()=>0,
    bounds:[-20,-20,40,40],vectors:{paths:[]},buildingPlan:{buildings:[p]}};
  return new Placer(tile);
}

test('a dining room needs a supported display and a clear walk beyond both chairs',()=>{
  const put=scene(),p=put.tile.buildingPlan.buildings[0],{x,z}=p.dining[0];
  assert.ok(x-1>7.24 && x+1<12);
  assert.equal(sidewalkGroups(put),1);
  assert.equal(sidewalkGroups(put),0);
  assert.equal(put.rows.packets()[0].kind,'cafe');
  assert.equal(put.colliders[0].type,'prism');
  assert.equal(sidewalkGroups(scene(3.1)),0);
  for (const change of [
    q=>q.tile.vectors.paths.push({points:[[x,-1],[x,5]]}),
    q=>q.tile.landings=[{x,z:3,ux:0,uz:-1}],
    q=>q.tile.walkPlan={pads:[{sign:{x:x+4,z:2}}]},
    q=>q.space.claim('pole',{x,z:z+2,r:.12}),
    q=>q.tile.height=(x,z)=>z*.22,
    q=>q.tile.surfaceAt=(u,v)=>u>x && v>1?'driveway':'sidewalk',
  ]) {
    const q=scene();
    change(q);
    assert.equal(sidewalkGroups(q),0);
  }
  for (const t of [null,{food:false,place:{confidence:1}},{food:true,place:{confidence:.32}}]) {
    const plan={};
    diningBay(plan,e,t,6,1.8,0,12);
    assert.equal(plan.dining,undefined);
  }
  const model=furnitureKinds(g=>g).cafe;
  assert.ok(model.reduce((n,g)=>n+(g.index?.count ?? g.attributes.position.count)/3,0)<=300);
  for (const g of model) {
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(min.x>=-1.03 && max.x<=1.03 && min.z>=-.47 && max.z<=.47 && max.y<=.9);
  }
});

test('corner furniture is all or nothing and keeps the ramp and passing lane open',()=>{
  for (const width of [2.8,4.2]) {
    const put=scene(width);
    put.tile.buildingPlan.buildings=[];
    put.tile.landings=[{x:12,z:0,ux:0,uz:1,line:{edge:{density:4,curbed:true}}}];
    sidewalkGroups(put);
    assert.deepEqual(put.rows.packets().map(p=>p.kind),width<3?[]:['bench','bin']);
    for (const [x,z] of put.taken) assert.ok(Math.abs(x-12)>3 && z<1.2);
  }
});

test('the exposed end takes a larger bay without moving a mapped address',()=>{
  for (const n of [2,3,4,5,6]) {
    const p={front:1,corner:[0],seed:61},edge={len:n*8.4};
    const bounds=frontCuts(p,edge,n);
    assert.ok(bounds[n]-bounds[n-1]>8.4);
    assert.ok(bounds.every((b,i)=>!i || b-bounds[i-1]>=5.9));
    p.biz={tenants:[cafe]};
    assert.ok(frontCuts(p,edge,n).every((b,i)=>Math.abs(b-i*8.4)<1e-6));
  }
});

test('mapped gallery supports move out of the walking route and agree with ground reservations',()=>{
  const p={id:3,b:{kind:'roof',box:[0,0,24,3]},f:{area:72},kind:'canopy',reg:{ring:[[0,0],[24,0],[24,3],[0,3]]}};
  const host={kind:'mainstreet',reg:{ring:[[0,-12],[24,-12],[24,0],[0,0]]},door:{x:8,z:0,dirX:0,dirZ:1}};
  const tile={vectors:{paths:[{points:[[-2,1.5],[26,1.5]]}]}};
  const [cover]=coversOf([host,p],tile);
  assert.ok(cover.posts.length>=2 && cover.posts.every(([x,z])=>z>2.56 && Math.abs(x-8)>1.2));
  assert.deepEqual(cover.posts,coverFrame(p).posts);
  assert.ok(coveredAt(host,e,8));
  const plain={...p,edgePosts:undefined};
  assert.ok(coversOf([plain],tile)[0].posts.every(([,z])=>z===1.5));
});

test('a covered medical drop-off clears the service lane and respects a path-linked door',()=>{
  const roof={id:3,b:{kind:'roof',box:[1,0,12,9]},f:{area:99},kind:'canopy',reg:{ring:[[1,0],[12,0],[12,9],[1,9]]}};
  const host={kind:'office',b:{kind:'hospital'},front:1,reg:{ring:[[0,-12],[24,-12],[24,0],[0,0]],frame:frame(0,0,0)}};
  for (const path of [true,false]) {
    host.door={x:16,z:0,dirX:0,dirZ:1,s:16,path:path?[16,2]:null};
    const [cover]=coversOf([host,roof],{vectors:{roads:[{cls:'service',points:[[0,4.5],[24,4.5]]}]}});
    assert.equal(cover.y,4.6);
    assert.ok(cover.posts.every(([,z])=>Math.abs(z-4.5)>2.5));
    assert.equal(host.door.x===16,path);
  }
});

test('a shop street has seats, bins, plants and racks at the kerb where 1.9 m stay free before the shops, none before homes, none where the map has its own',()=>{
  // The road's middle line is z=10, its half 6: the walk runs from z=4 back to the shops at z=0.
  const town=(kind='mainstreet',walk=4)=>{
    const tile={surfaceAt:(x,z)=>z>4?'road':z<4-walk?'building':'sidewalk',height:()=>0,bounds:[-80,-30,80,40],vectors:{paths:[]},
      buildingPlan:{buildings:[{kind,b:{box:[-80,-30,80,4-walk]}}]}};
    return new Placer(tile);
  },fill=(put,n=14)=>{const at=shopStreet(put);let k=0;for (let i=0;i<n;i++) k+=at({x:-70+i*10,z:10,dx:1,dz:0},6,-1,i)?1:0;return k;};
  const put=town(),k=fill(put);
  assert.ok(k>=9 && k<=12,`${k} of 14`);
  assert.ok(put.rows.packets().length>=3,'of several kinds');
  for (const [,z] of put.taken) assert.ok(z>2.6 && z<3.4,'at the kerb, clear of car doors and of the walking line');
  // A walk drawn on the map may pass close by, but never through a piece.
  for (const [z,some] of [[2,true],[2.9,false]]) {const q=town();q.tile.vectors.paths.push({cls:'footway',points:[[-80,z],[80,z]],box:[-80,z,80,z]});assert.equal(fill(q)>3,some,`walk at ${z}`);}
  for (const [kind,walk] of [['house',4],['apartment',4],['mainstreet',3]]) assert.equal(fill(town(kind,walk)),0,`${kind} ${walk}`);
  const mapped=town();
  mapped.place('bench',[-40,3.2],0,{});
  fill(mapped);
  assert.equal(mapped.rows.packets().find(q=>q.kind==='bench').count,2,'only one more, far from the mapped one');
});

test('a menu board stands beside the door of an eating house, never in it and never in the way',()=>{
  const at=(walk,seed=1,food=true)=>{
    const put=new Placer({surfaceAt:(x,z)=>z>walk?'road':z>=0?'sidewalk':'building',height:()=>0,bounds:[-20,-20,20,20],vectors:{paths:[]},
      buildingPlan:{buildings:[{kind:'mainstreet',seed,door:{x:0,z:0,dirX:0,dirZ:1},biz:{tenants:[{food}]}}]}});
    return [menuBoards(put),put.taken];
  };
  const [n,[[x,z]]]=at(4);
  assert.equal(n,1);
  assert.ok(Math.abs(x)>1.2 && z<1);
  assert.equal(at(2.4)[0],0,'no room to pass');
  assert.equal(at(4,3)[0],0,'not every house');
  assert.equal(at(4,1,false)[0],0);
});
