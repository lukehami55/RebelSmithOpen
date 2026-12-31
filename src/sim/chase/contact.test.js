import test from 'node:test';
import assert from 'node:assert/strict';
import {contact} from './contact.js';
import {createPursuit} from './pursuit.js';
import {routeFrom} from './route.js';

const route=routeFrom([{x:0,z:0,width:10},{x:0,z:1000,width:10}]);
function scene(extra={}) {
  const events=[];
  const game=createPursuit({route,random:()=>.5,emit:(type,e)=>events.push({type,...e}),...extra});
  game.update(2);
  const police=game.focus;
  game.cars.length=0;
  game.cars.push(police);
  Object.assign(police,{x:0,z:12,s:12,side:0,yaw:0,speed:32,vz:32,vx:0});
  const sedan={...police,kind:'civilian',bodyType:'sedan',speed:9,vz:9,s:17.1,z:17.1,brake:.8,cruise:9};
  return {game,police,sedan,events};
}

test('bumper, side, roof and overpass clearance use the actual model and pose',()=>{
  const {police,sedan}=scene();
  assert.equal(contact(police,sedan),null);
  sedan.z=16.8;
  assert.ok(contact(police,sedan).closing>20);
  sedan.yaw=Math.PI/2;
  assert.equal(contact(police,sedan),null);
  sedan.z=12;sedan.x=3;
  assert.ok(contact(police,sedan).nx>.99);
  sedan.y=5;
  assert.equal(contact(police,sedan),null);
  sedan.y=0;police.lift=3;
  assert.equal(contact(police,sedan),null);
});

test('a cruiser hitting slow traffic transfers momentum and vaults once, even at low frame rates',()=>{
  for (const dt of [1/120,.1]) {
    const {game,police,sedan,events}=scene();
    game.cars.push(sedan);
    let peak=0;
    for (let i=0;i<3/dt;i++) {
      game.update(dt);
      if (i===Math.ceil(.1/dt)) assert.ok(sedan.vz>9 && police.vz<32);
      peak=Math.max(peak,police.lift ?? 0);
      assert.ok(!contact(police,sedan));
    }
    assert.ok(peak>2.8 && police.vault && police.pitch>6 && police.landed);
    assert.equal(game.stats.civilians,1);
    const chain=events.find(e=>e.type==='collision' && e.other===police);
    assert.ok(chain && chain.car!==police && chain.car.tumbling);
    assert.equal(game.score,2);
    for (const type of ['collision','roll','landing'])
      assert.equal(events.filter(e=>e.type===type && e.car===police).length,1);
  }
});

test('a stopped sideways wreck blocks the next unit without awarding duplicate points',()=>{
  const {game,police,sedan,events}=scene();
  Object.assign(sedan,{yaw:Math.PI/2,z:16,s:16,wreck:true,crashed:true,speed:0,vx:0,vz:0});
  game.cars.unshift(sedan);
  game.update(.4);
  assert.ok(police.wreck && police.tumbling && police.z<sedan.z);
  assert.equal(game.score,1);
  assert.equal(game.stats.civilians,0);
  assert.equal(events.filter(e=>e.type==='collision').length,1);
});

test('a low-speed rub separates two patrol cars without disabling either',()=>{
  const {game,police,events}=scene();
  const other={...police,variant:'suv',x:1.9,side:-1.9,z:13,s:13,flank:-1,cooldown:1};
  game.cars.push(other);
  for (let i=0;i<20;i++) {
    game.update(1/60);
    assert.ok(!contact(police,other));
  }
  assert.ok(!police.wreck && !other.wreck);
  assert.equal(events.filter(e=>e.type==='collision').length,0);
});

test('a blast rolls a second cruiser once and shoves traffic without hitting other decks or the pickup',()=>{
  const {game,police,sedan,events}=scene();
  Object.assign(sedan,{x:-3,side:3});
  const below={...sedan,z:6,s:6,y:-7};
  const distant={...sedan,z:27,s:27};
  game.cars.push(sedan,below,distant);
  const e={car:{kind:'police'},x:0,y:0,z:6};
  game.blast(e);game.blast(e);
  game.update(1/60);
  assert.ok(police.chain && police.wreck && !police.exploded);
  assert.ok(!sedan.wreck && sedan.recovery>0 && !below.recovery && !distant.recovery);
  assert.equal(events.filter(e=>e.type==='buffet').length,2);
  assert.equal(game.score,1);
  assert.equal(game.stats.hits,0);
  assert.equal(game.stats.civilians,0);
  assert.equal(game.health,100);
  game.update(.25);
  assert.ok(police.tumbling && police.lift>0);
});

test('a bold second unit commits to the open side while the lead cruiser is still attacking',()=>{
  const {game,police}=scene();
  game.update(2.7);
  const s=game.truck.s-17;
  Object.assign(police,{s,z:s,x:-1.6,side:1.6,speed:20,cooldown:0});
  const second={...police,s:s-10,z:s-10,flanking:true,boldness:1.15,side:0,x:0};
  game.cars.splice(0,game.cars.length,police,second);
  game.update(.35);
  assert.ok(second.attacking && second.passing===-1 && second.side<-.8);
  assert.ok(!contact(police,second));
});

test('hitting a parked vehicle can launch a cruiser before it has been spiked',()=>{
  const parked={x:0,y:0,z:17.2,yaw:0,bodyType:'sedan'};
  let present=false;
  const {game,police,events}=scene({parked:car=>{
    const h=present && contact(car,parked);
    return h && {...h,f:parked};
  }});
  present=true;
  game.update(.15);
  assert.ok(police.wreck && police.vault && police.vz<12);
  assert.equal(events.filter(e=>e.parked===parked).length,1);
  assert.equal(game.stats.hits,0);
});

test('tight bends keep active drivers separated through passing, rams and recovery',()=>{
  const route=routeFrom([[0,0],[0,170],[120,170],[120,350],[-400,350],[-400,150]]
    .map(([x,z])=>({x,z,width:5})));
  let seed=102;
  for (let n=0;n<3;n++) {
    const game=createPursuit({route,random:()=>((seed=seed*16807%2147483647)/2147483647)});
    for (let i=0;i<6500 && !game.result;i++) {
      if (n && i%50===0 && game.focus && game.ready && game.truck.s-game.focus.s<20) game.throwStrip();
      game.update(1/60);
      const bodies=[game.truck,...game.cars];
      for (let j=1;j<bodies.length;j++) for (let k=0;k<j;k++) {
        const h=contact(bodies[j],bodies[k]);
        assert.ok(!h || Math.min(h.depth,h.vertical)<.05);
      }
    }
    assert.ok(game.result);
  }
});
