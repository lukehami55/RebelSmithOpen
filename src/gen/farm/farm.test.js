import test from 'node:test';
import assert from 'node:assert/strict';
import {farmFences,joined,postsAlong} from './plan.js';
import {buildFarmFence} from './build.js';
import {fencedShare,kindOf,landOf} from './land.js';
import {Build,Fabric} from '../recreation/builder.js';
import {countryMouths} from '../props/post-boxes.js';

const road=(o={})=>{const e={id:'r',cls:'tertiary',rural:true,curbed:false,half:3.5,length:600,...o};e.points??=[[-172,128],[428,128]];
  const xs=e.points.map(p=>p[0]),zs=e.points.map(p=>p[1]);e.box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];return e;};
const tileOf=({edges=[road()],land=()=>176,at=0,buildings=[],surface=()=>'ground',biome='midwest'}={})=>({key:`${at},0`,bounds:[at*256,0,at*256+256,256],origin:{},region:{biome},land,
  network:{edges},vectors:{nearBuildings:buildings},drivePlan:{drives:[]},height:()=>0,surfaceAt:(x,z)=>Math.abs(z-128)<3.5?'road':surface(x,z)});
const length=(tile,fences)=>fences.flatMap(f=>f.spans).filter(q=>{const x=(q.a[0]+q.b[0])/2;return x>=tile.bounds[0] && x<tile.bounds[2];}).reduce((n,q)=>n+Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),0);

test('pasture is mostly fenced, ploughed ground hardly, a built-up class never',()=>{
  assert.deepEqual([176,1,36,142,122,152,66].map(landOf),['pasture','crop','hay','woods','built','range','grove']);
  for (const b of ['midwest','texas','south','plains']) assert.ok(fencedShare('pasture',b)>.5 && fencedShare('crop',b)<.25 && fencedShare('built',b)===0,b);
  assert.ok(!/board|split|pipe/.test(Array.from({length:50},(_,k)=>kindOf('south',k/50,'woods')).join()),'no paling through a wood');
});
test('posts stand at the same places from both ends of a line',()=>{
  const line=Array.from({length:60},(_,k)=>[k*2+.7,Math.sin(k/14)*9]),key=l=>postsAlong(l,4,{}).map(p=>`${p.x.toFixed(2)},${p.z.toFixed(2)}`).sort();
  assert.deepEqual(key(line),key(line.toReversed()));
});
test('two tiles set the same posts at their border',()=>{
  let met=0;
  for (let k=0;k<12;k++) {
    const e=road({points:[[-172,128+k*.1],[428,128+k*.1]]}),shift=x=>x+k*1000,m={mPerDegLat:111000,mPerDegLon:85000,centerLat:40,centerLon:-90+k*.01};
    void shift;
    const near=[0,1].map(at=>{const t=tileOf({edges:[e],at});t.origin=m;return farmFences(t).flatMap(f=>f.posts).filter(p=>p.x>252 && p.x<260).map(p=>`${p.x.toFixed(2)},${p.z.toFixed(2)}`).sort();});
    assert.deepEqual(near[0],near[1]);met+=near[0].length;
  }
  assert.ok(met>8,'some of them are fenced');
});
test('a fence stops for a home, turns in there, and leaves a drive open',()=>{
  const drive={id:'d',cls:'track',half:1.5,points:[[60,128],[60,40]],box:[60,40,60,128]},home={kind:'house',outer:[[150,96],[164,96],[164,106],[150,106]],box:[150,96,164,106],area:140};
  let seen=0;
  for (let k=0;k<14;k++) {
    const t=tileOf({edges:[road(),drive],buildings:[home]});t.origin={mPerDegLat:111000,mPerDegLon:85000,centerLat:40+k*.01,centerLon:-90};
    const spans=farmFences(t).flatMap(f=>f.spans);
    if (!spans.length) continue;
    seen++;
    assert.ok(!spans.some(q=>!q.gate && q.a[1]<128 && Math.min(q.a[0],q.b[0])<59 && Math.max(q.a[0],q.b[0])>61 && Math.max(q.a[1],q.b[1])>100),'nothing across the track but its gate');
    assert.ok(!spans.some(q=>[q.a,q.b].some(([x,z])=>x>126 && x<188 && z>80 && z<124)),'the yard is open');
  }
  assert.ok(seen>5);
});
test('no fence beside a kerbed street, in water or over an unknown land',()=>{
  assert.equal(farmFences(tileOf({edges:[road({curbed:true,rural:false})]})).length,0);
  assert.equal(farmFences(tileOf({land:()=>-1})).length,0);
  assert.equal(length(tileOf(),farmFences(tileOf({surface:()=>'water'}))),0);
});
test('stretches of one road join, and two that meet at a corner',()=>{
  const l=(points,start,end)=>({kind:'steel',points,start,end,first:[0,1],last:[0,1]});
  assert.equal(joined([l([[0,0],[2,0]],'land',null),l([[2,0],[4,0]],null,'land')]).length,1);
  const [c]=joined([l([[0,0],[2,0]],'land','road'),l([[4,8],[4,2]],'yard','road')]);
  assert.equal(c.points.filter(p=>p[2]).length,1);assert.equal(c.end,'yard');
});
test('a panel is one thing with its collider, its wire goes by the netting pattern',()=>{
  const build=new Build(),fabric=new Fabric(),solid=[],fence={kind:'steel',land:'pasture',seed:7,turn:1,posts:[{x:1,z:1,stout:true},{x:5,z:1,h:3},{x:9,z:1,stout:true}],spans:[{a:[1,1],b:[5,1],h:3},{a:[5,1],b:[9,1],gate:'open'}]};
  buildFarmFence(fence,{build,fabric,tile:{height:()=>0},own:()=>true,collide:(q,id)=>solid.push({...q,id})},{owner:'r:farm:0',index:0});
  assert.deepEqual(solid.map(q=>q.id),['0:0','0:1']);assert.equal(solid[0].material,'net');
  assert.ok(build.packet().parts.some(p=>p.id==='r:farm:0:0:0') && fabric.packet().parts[0].id==='r:farm:0:0:0');
  assert.ok(fabric.k.every(k=>k===8));
});
test('a long drive to a home has its box by the country road, a field track has none',()=>{
  const r=road(),node={x:60,z:128,edges:[]},drive={id:'d',service:'driveway',half:1.5,points:[[60,128],[60,40]],a:node,b:{x:60,z:40,edges:[]}};
  node.edges.push({edge:r},{edge:drive});
  const home={kind:'house',outer:[[50,20],[66,20],[66,32],[50,32]],box:[50,20,66,32],area:190};
  const [m]=countryMouths(tileOf({edges:[r,drive],buildings:[home]}),[r,drive]);
  assert.ok(Math.abs(m.z-(128-4.2))<.01 && m.dirZ===1);
  assert.equal(countryMouths(tileOf({edges:[r,drive]}),[r,drive]).length,0);
});
