import test from 'node:test';
import assert from 'node:assert/strict';
import {census,survey,treeNear,treesOf,wireNear} from './habitat.js';
import {fleeHeading,makeGround,stepGround,turnTo} from './ground.js';
import {makeBird,roost,stepBird} from './birds.js';
import {butterflyAt,eachButterfly} from './small.js';
import {rng} from '../../core/rng.js';
import {PerspectiveCamera,Scene} from 'three';
import {createWildlife} from './index.js';

const base={trees:30,buildings:10,lawn:.5,rough:.1,paved:.2,water:0,night:0,day:1,east:true,arid:false,warm:false};

test('animals fit their place and hour',()=>{
  const suburb=census(base);
  assert.ok(suburb.squirrel>0 && suburb.songbird>0 && suburb.duck===0 && suburb.deer===0);
  assert.ok(census({...base,water:.4}).duck>0);
  assert.equal(census({...base,arid:true,trees:4}).squirrel,0);
  assert.equal(census({...base,arid:true}).firefly,0);
  assert.equal(census({...base,east:false}).firefly,0);
  assert.ok(census({...base,buildings:0,trees:120,rough:.5}).deer>=1);
  const night=census({...base,day:0,night:1});
  assert.equal(night.squirrel+night.songbird+night.butterfly,0);
});

const packet=(kind,rows)=>({kind,count:rows.length,data:Float32Array.from(rows.flat())});
const oak=(x,z)=>[x,0,z,0,1,1,1,0,1,1,1,0];
const tile={instances:[packet('veg:oak',[oak(10,0),oak(40,0)]),packet('wire',[[0,9.3,20,Math.PI/2,1,0,40,0,1,1,1,0]])],map:{buildings:[]}};
const flat={tiles:new Map([['0,0',tile]]),groundAt:(x,z)=>({y:0,nx:0,ny:1,nz:0,surface:x>60?'road':'ground'}),coverAt:()=>({class:1})};
const ctx=o=>({world:flat,R:rng(5),time:0,flushed:new Map(),threatNear:()=>null,...o});

test('trees and wires are read from the packets',()=>{
  assert.equal(treesOf(tile).length,8);
  assert.equal(treeNear(flat,12,1,9).x,10);
  assert.equal(treeNear(flat,25,60,9),null);
  const p=wireNear(flat,20,20,30,.2,.5);
  assert.ok(p && p.y>8 && p.y<9.4 && Math.abs(p.z-20)<1.3);
  assert.equal(survey(flat,20,20).water,0);
});

test('a frightened squirrel reaches a trunk, climbs it and comes down when it is quiet',()=>{
  const threat={x:20,y:0,z:0,speed:1},a=makeGround('squirrel',15,0,0,rng(3));
  let scared=true;
  const c=ctx({threatNear:()=>scared?threat:null});
  for (let k=0;k<400 && a.state!=='cling';k++) stepGround(a,.03,c);
  assert.equal(a.state,'cling');
  assert.ok(a.y>2 && Math.hypot(a.x-10,a.z)<.4);
  scared=false;
  for (let k=0;k<1500 && a.state!=='idle';k++) stepGround(a,.03,c);
  assert.equal(a.state,'idle');
  assert.ok(a.up===0);
});

test('animals on foot keep off roads',()=>{
  const a=makeGround('rabbit',52,0,30,rng(8)),c=ctx({});
  for (let k=0;k<4000;k++) {stepGround(a,.03,c);assert.ok(a.x<60.5,`${a.x}`);}
  assert.ok(Math.abs(Math.sin(fleeHeading(0,0,{x:1,z:0},()=>true))+1)<1e-6);
  assert.ok(Math.abs(turnTo(3,-3,.1)-3.1)<1e-9);
});

test('a flock flushes together and flies up and away',()=>{
  const R=rng(2),flock=[0,1,2].map(k=>makeBird('songbird',20+k,.05,60,'stand',R,7)),c=ctx({threatNear:x=>x===20?{x:19,y:0,z:60,speed:1}:null});
  for (const b of flock) stepBird(b,.03,c);
  assert.ok(flock.every(b=>b.state==='fly'));
  const start=flock[2].x;
  for (let k=0;k<60;k++) for (const b of flock) stepBird(b,.03,c);
  assert.ok(flock[2].y>2 && flock[2].x>start-1);
});

test('birds settle only where they belong',()=>{
  const R=rng(4),wet={...flat,waterAt:(x,z)=>x<20?{y:-.5,depth:1}:null};
  assert.equal(roost('duck',wet,50,50,R),null);
  assert.equal(roost('duck',wet,10,50,R).state,'swim');
  assert.equal(roost('pigeon',flat,10,50,R),null);
});

test('winter keeps insects dormant and waterfowl off ice, with open water still available',()=>{
  const cold=census({...base,snow:.65,tempC:-4});
  assert.equal(cold.butterfly+cold.firefly,0);
  for (const kind of ['duck','goose']) {
    const at=w=>roost(kind,{...flat,waterAt:()=>({y:0,depth:2,...w})},0,0,rng(9));
    assert.equal(at({ice:.08}),null);
    assert.equal(at({kind:'pool'}),null);
    assert.equal(at({ice:0}).state,'swim');
  }
});

test('a squirrel fleeing toward a real tree cannot cross a road to get to it',()=>{
  const a=makeGround('squirrel',17,0,0,rng(8));
  const world={...flat,groundAt:x=>({surface:x<14 && x>12?'road':'ground',y:0})};
  const c=ctx({world,threatNear:()=>({x:20,z:0})});
  for (let k=0;k<120;k++) {stepGround(a,.05,c);assert.ok(a.x>=14);}
  assert.ok(Math.abs(a.z)>1);
});

test('butterflies are fixed to the world and never leap',()=>{
  const take=camera=>{const out=new Map();eachButterfly(camera,1,()=>true,f=>out.set(`${f.hx},${f.hz}`,f));return out;};
  const a=take({x:0,z:0}),b=take({x:1,z:0});
  assert.ok(a.size>5);
  for (const [k,f] of a) if (b.has(k)) {assert.deepEqual(f.tint,b.get(k).tint);assert.ok(Math.abs(f.fade-b.get(k).fade)<.12);} else assert.ok(f.fade<.1);
  const f=[...a.values()][0],p={},q={};
  for (let t=0;t<20;t+=.05) {butterflyAt(f,t,p);butterflyAt(f,t+.016,q);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.08);}
});

test('dawn, dusk and repeat visits have separate arrivals, stable across a quick turn',()=>{
  const env={uNight:{value:.4},uSun:{value:{x:1}},season:{tempC:19}};
  const world={...flat,region:{lon:-94},groundAt:()=>({surface:'ground',y:0}),
    waterAt:(x,z)=>Math.abs(z)>22?{depth:2,y:0,ice:0}:null};
  const camera=new PerspectiveCamera(67,1.6,.1,300),life=createWildlife({scene:new Scene(),world,env});
  let time=0;
  function step(count) {
    camera.updateMatrixWorld();
    for (let k=0;k<count;k++) life.update(.05,time+=.05,camera);
  }
  const visits=[];
  for (const sun of [1,-1,1,-1]) {
    env.uSun.value.x=sun;
    camera.position.set(0,1.7,0);camera.rotation.y=0;step(80);
    const ducks=life.birds.filter(b=>b.kind==='duck');
    assert.ok(ducks.length>0 && ducks.every(b=>world.waterAt(b.x,b.z)));
    const sizes=new Map();
    for (const b of ducks) sizes.set(b.flock,(sizes.get(b.flock) ?? 0)+1);
    assert.ok(Math.max(...sizes.values())<=3);
    visits.push([life.stats.want.songbird,ducks[0].x]);
    camera.rotation.y=Math.PI;step(2);camera.rotation.y=0;step(2);
    assert.ok(ducks.every(d=>life.birds.includes(d)));
    camera.position.x=500;step(1);
  }
  assert.ok(visits[0][0]>visits[1][0]);
  assert.equal(new Set(visits.map(v=>v[1])).size,4);
  life.dispose();
});

test('a pool or ice is not habitat and a startled swimming goose stays on the water',()=>{
  for (const surface of [{ice:.3},{pool:true}]) {
    assert.equal(survey({...flat,waterAt:()=>({y:0,depth:2,...surface})},0,0).water,0);
  }
  const world={...flat,waterAt:x=>x<2?{y:0,depth:1}:null},b=makeBird('goose',0,0,0,'swim',rng(3),2);
  const c=ctx({world,threatNear:()=>({x:-1,z:0,speed:2})});
  for (let i=0;i<90;i++) stepBird(b,.05,c);
  assert.equal(b.state,'swim');assert.ok(b.x<2);
});

test('flight on foot checks the route through a narrow obstacle, not only its endpoint',()=>{
  const route=fleeHeading(0,0,{x:-1,z:0},(x,z)=>x<1.5 || x>2.5 || Math.abs(z)>1.5);
  assert.ok(Math.abs(Math.cos(route))>.6);
});
