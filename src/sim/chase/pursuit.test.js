import test from 'node:test';
import assert from 'node:assert/strict';
import {createPursuit} from './pursuit.js';
import {routeFrom} from './route.js';
import {readShot} from '../shot.js';

const route={length:2000,at:s=>({x:0,z:s,dx:0,dz:1,width:9})};
const chase=options=>createPursuit({route,random:()=>.45,...options});

test('the truck passes slower traffic, takes a hit, regains its heading, and can be stopped',()=>{
  const game=chase(),{truck}=game;
  assert.equal(game.focus,null);
  assert.ok(truck.speed>0);
  game.update(1);
  assert.ok(truck.s>10 && game.focus && game.focus.s>=0);
  game.update(4.2);
  assert.ok(game.cars.some(c=>c.kind==='civilian' && Math.abs(c.s-truck.s)<2 && c.side-truck.side>2.2));
  assert.equal(game.cars.filter(c=>c.kind==='police').length,2);
  const speed=truck.speed;
  for (let i=0;i<120 && game.health===100;i++) game.update(.05);
  game.update(.1);
  assert.equal(game.health,80);
  assert.ok(Math.abs(truck.yaw)>.3 && truck.speed<speed);
  game.update(1.2);
  assert.ok(Math.abs(truck.yaw)<.1 && truck.speed>=speed-.2);
  game.update(35);
  assert.equal(game.health,0);
  assert.equal(game.result,'lost');
  const stop=game.progress;
  assert.ok(stop<1);
  assert.equal(game.throwStrip(),false);
  game.update(3);
  assert.equal(game.progress,stop);
});

test('a tracked throw flies, unfolds on the road, disables one officer and sends the wreck into scenery',()=>{
  const wall={kind:'wall'},events=[];
  const game=chase({ground:()=>6,obstacle:x=>Math.abs(x)>5?wall:null,emit:(type,e)=>events.push({type,...e})});
  game.update(2.4);
  const car=game.focus;
  assert.ok(game.throwStrip(readShot('{"type":"shot","x":0.5,"y":0.45,"speed":12}')));
  game.update(.25);
  const [strip]=game.strips;
  assert.ok(!strip.deployed && strip.y>6.5 && strip.z<game.truck.z);
  game.update(.45);
  assert.ok(strip.deployed && strip.width>3 && strip.y<6.1);
  game.update(2);
  assert.equal(game.score,1);
  assert.ok(car.wreck && car.crashed && game.focus!==car);
  assert.equal(game.strips.length,0);
  assert.deepEqual(events.map(e=>e.type),['throw','deploy','spike','crash']);
  assert.equal(events.at(-1).hit,wall);
  assert.ok(events.at(-1).speed>12);
});

test('a passing civilian can hit a strip and skid without adding a cruiser to the score',()=>{
  const hits=[],game=chase({emit:(type,e)=>{if (type==='spike') hits.push(e.car);}});
  game.update(5.8);
  const civilian=game.cars.find(c=>c.kind==='civilian' && c.s<game.truck.s);
  assert.ok(civilian && !civilian.wreck);
  game.throwStrip({x:.1});
  game.update(1.5);
  assert.deepEqual(hits,[civilian]);
  assert.ok(civilian.wreck && Math.abs(civilian.yaw)>.5);
  assert.equal(game.score,0);
  assert.ok(!game.focus.wreck);
});

test('a wide throw can miss and there is no ammunition or reload limit',()=>{
  const game=chase();
  game.update(4);
  game.throwStrip({x:0,y:.5,speed:12});
  assert.ok(game.strips[0].end.x<game.focus.x-3);
  game.update(2);
  assert.equal(game.score,0);
  for (let i=0;i<10;i++) assert.ok(game.throwStrip());
  assert.ok(game.strips.length>=10);
  game.update(10);
  assert.equal(game.strips.length,0);
});

test('automatic aiming and driving finish a winding route with bounded traffic and road offsets',()=>{
  const turns=routeFrom([[0,0],[0,180],[220,180],[220,490],[500,490]].map(([x,z])=>({x,z,width:8})));
  const game=chase({route:turns,ground:(x,z)=>.05*z});
  let last=-10;
  for (let i=0;i<1000 && !game.result;i++) {
    game.update(.1);
    if (game.focus && i-last>=30) {game.throwStrip();last=i;}
    const {truck,cars}=game,p=turns.at(truck.s);
    assert.ok(cars.filter(c=>c.kind==='police' && !c.wreck).length<=2);
    assert.ok(cars.length<18);
    assert.ok(Math.hypot(truck.x-p.x,truck.z-p.z)<p.width/2-1);
    assert.equal(truck.y,.05*truck.z);
    if (Math.abs(truck.s-180)<2) assert.ok(truck.speed<13);
  }
  assert.ok(game.score>0);
  assert.equal(game.result,'won');
  assert.equal(game.progress,1);
});
