import test from 'node:test';
import assert from 'node:assert/strict';
import {contact} from './contact.js';
import {createPursuit} from './pursuit.js';
import {routeFrom} from './route.js';
import {readShot} from '../shot.js';

const route={length:2000,at:s=>({x:0,z:s,dx:0,dz:1,width:9})};
const chase=options=>createPursuit({route,random:()=>.45,...options});

test('the truck passes slower traffic, takes a hit, regains its heading, and can be stopped',()=>{
  const impacts=[],game=chase({emit:(event,data)=>{if (event==='ram') impacts.push(data);}}),{truck}=game;
  assert.equal(game.focus,null);
  assert.ok(truck.speed>0);
  game.update(1);
  assert.ok(truck.s>10 && game.focus && game.focus.s>=0);
  game.update(3.7);
  const passing=game.cars.find(c=>c.kind==='civilian' && Math.abs(c.s-truck.s)<2);
  assert.ok(passing.yielding && passing.side-truck.side>2.2 && passing.speed<passing.cruise);
  assert.equal(game.cars.filter(c=>c.kind==='police').length,2);
  const speed=truck.speed;
  for (let i=0;i<120 && game.health===100;i++) game.update(.05);
  game.update(.1);
  assert.equal(game.health,100-impacts[0].damage);
  assert.ok(impacts[0].strength>0 && impacts[0].strength<=1);
  assert.ok(Math.abs(truck.yaw)>.3 && truck.speed<speed && truck.recovery>0);
  game.update(2.5);
  assert.ok(truck.recovery===0 && Math.abs(truck.slip)<.01 && truck.speed>=speed-.2);
  game.update(55);
  assert.ok(new Set(impacts.map(e=>e.damage)).size>1);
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
  game.update(1.85);
  assert.equal(game.score,1);
  assert.deepEqual(game.stats,{throws:1,hits:1,civilians:0,streak:1});
  assert.ok(car.wreck && car.crashed && game.focus!==car);
  assert.equal(game.strips.length,0);
  const action=events.filter(e=>e.type!=='horn');
  assert.deepEqual(action.map(e=>e.type),['throw','deploy','spike','roll','crash','strike']);
  assert.equal(action[4].hit,wall);
  assert.ok(action[4].speed>12);
  game.update(2);
  assert.equal(events.filter(e=>e.type==='landing').length,1);
  assert.ok(car.settled && car.lift===0 && Math.abs(car.roll)>=2*Math.PI);
});

test('a passing civilian can hit a strip and skid without adding a cruiser to the score',()=>{
  const hits=[],game=chase({emit:(type,e)=>{if (type==='spike') hits.push(e.car);}});
  game.update(5.1);
  const civilian=game.cars.find(c=>c.kind==='civilian' && c.s<game.truck.s);
  assert.ok(civilian && !civilian.wreck);
  game.throwStrip({x:.1});
  game.update(1.5);
  assert.deepEqual(hits,[civilian]);
  assert.ok(civilian.wreck && Math.abs(civilian.yaw)>.5);
  assert.equal(game.score,0);
  assert.deepEqual(game.stats,{throws:1,hits:0,civilians:1,streak:0});
  assert.ok(!game.focus.wreck);
});

test('a wide throw can miss, and every throw is a strip however close together they come',()=>{
  const game=chase();
  game.update(4);
  game.throwStrip({x:0,y:.5,speed:12});
  assert.ok(game.strips[0].end.x<game.focus.x-2);
  game.update(2);
  assert.equal(game.score,0);
  for (let i=0;i<10;i++) {
    const n=game.strips.length;
    assert.ok(game.throwStrip({x:.3}) && game.throwStrip({x:.7}));
    assert.equal(game.strips.length,n+2);
    game.update(i%2?1/60:.4);
  }
  assert.equal(game.stats.throws,21);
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
    assert.ok(cars.filter(c=>c.kind==='police' && c.variant!=='motorcycle' && !c.wreck).length<=2);
    assert.ok(cars.length<18);
    assert.ok(Math.hypot(truck.x-p.x,truck.z-p.z)<p.width/2-1);
    assert.equal(truck.y,.05*truck.z);
    if (Math.abs(truck.s-180)<2) assert.ok(truck.speed<13);
  }
  assert.ok(game.score>0);
  assert.equal(game.result,'won');
  assert.equal(game.progress,1);
  assert.ok(game.finale && game.intensity===1 && !game.ready);
});

test('a sprint leaves time to react after the rolling intro, but can be lost without throwing',()=>{
  const short={...route,length:200},idle=chase({route:short}),player=chase({route:short});
  idle.update(4);
  assert.equal(idle.health,100);
  idle.update(10);
  assert.equal(idle.result,'lost');
  player.update(2.2);
  for (let i=0;i<900 && !player.result;i++) {
    const gap=player.truck.s-player.focus?.s;
    if (gap>12 && gap<20 && player.ready) player.throwStrip();
    player.update(1/60);
  }
  assert.equal(player.result,'won');
  assert.ok(player.stats.streak>=2 && player.stats.streak<=player.stats.hits);
});

test('the pursuit cycles through distinct vehicle types and builds to maximum intensity',()=>{
  const game=chase(),types=new Set();
  let low=1,high=0;
  for (let i=0,last=0;i<7200 && !game.result;i++) {
    game.update(1/60);
    const units=game.cars.filter(c=>c.kind==='police' && !c.wreck);
    assert.ok(units.filter(c=>c.variant!=='motorcycle').length<=2 && units.length<=4);
    for (const c of units) types.add(c.variant);
    if (!game.finale) {
      low=Math.min(low,game.intensity);
      high=Math.max(high,game.intensity);
    } else assert.equal(game.intensity,1);
    const gap=game.truck.s-game.focus?.s;
    if (gap>13 && gap<20 && i-last>48) {game.throwStrip();last=i;}
  }
  assert.equal(game.result,'won');
  assert.deepEqual(types,new Set(['patrol','suv','interceptor','pickup','unmarked','motorcycle']));
  assert.ok(low>=0 && high-low>.4 && high<1);
});

test('screen placement and velocity affect the landing point independently',()=>{
  function landing(shot) {
    const game=chase();
    game.update(2.4);
    game.throwStrip(shot);
    return game.strips[0];
  }
  const centre=landing({}),left=landing({x:.2}),fast=landing({speed:20}),high=landing({y:.9});
  assert.ok(left.side>centre.side && left.s===centre.s);
  assert.ok(fast.s<centre.s && fast.side===centre.side);
  assert.ok(high.flight>centre.flight);
});

test('after the getaway everybody comes to rest: nobody drives into the truck, and nothing slides without rolling',()=>{
  const route={length:900,lead:100,tail:100,run:700,at:s=>({x:0,z:Math.max(0,Math.min(900,s)),dx:0,dz:1,width:9})};
  let ends=0;
  for (let seed=1;seed<=60;seed++) {
    let r=seed*7919>>>0;const random=()=>{r=Math.imul(r^r>>>15,2246822519)+0x9E3779B9>>>0;return r/4294967296;};
    const game=createPursuit({route,lead:100,random}),{truck}=game;truck.s=690;
    for (let i=0;i<4000 && !game.result;i++) game.update(1/60);
    if (game.result!=='won') continue;
    ends++;
    for (let i=0;i<60*11;i++) {
      const {x,z,yaw}=truck;game.aftermath(1/60);
      const dx=truck.x-x,dz=truck.z-z,s=Math.sin(yaw),c=Math.cos(yaw),along=(dx*s+dz*c)*60,across=Math.abs(dx*c-dz*s)*60;
      assert.ok(across<Math.abs(along)*.6+.8,`run ${seed}, ${(i/60).toFixed(1)} s: ${across.toFixed(1)} m/s sideways at ${along.toFixed(1)}`);
      if (i>120) for (const car of game.cars) if (car.kind==='civilian' && !car.wreck) assert.ok(!(contact(truck,car)?.depth>.05),`run ${seed}, ${(i/60).toFixed(1)} s: into a civilian`);
    }
    assert.ok(truck.speed<.6,`still at ${truck.speed.toFixed(1)} m/s`);
  }
  assert.ok(ends>30);
});

test('on a bridge that was built narrower than its road, and with a seam in it, nobody ends up in the river',()=>{
  // From 260 to 620 m the road is a bridge that climbs and falls; its deck reaches 2.1 m to the left and 6 m to the right; at 400 m a slit across it.
  // The river is no lower than a car may drop from one place to the next: whoever looks for the deck from the wrong height finds the water.
  const top=z=>z>=260 && z<=620?6*Math.sin((z-260)/360*Math.PI):0;
  const route={length:1500,at:s=>({x:0,z:s,dx:0,dz:1,width:12.4,bridge:s>=260 && s<=620})};
  const ground=(x,z,y)=>{
    if (z<260 || z>620) return 0;
    const deck=-x>-2.1 && -x<6 && !(z>400 && z<402);
    return deck && (y===undefined || top(z)<=y+1.6)?top(z):-.9;
  };
  let left=0;
  for (let seed=1;seed<=12;seed++) {
    let r=seed*7919>>>0;const random=()=>{r=Math.imul(r^r>>>15,2246822519)+0x9E3779B9>>>0;return r/4294967296;};
    const game=createPursuit({route,ground,random});
    for (let i=0;i<60*60 && !game.result && game.truck.s<700;i++) {
      if (i%90===45) game.throwStrip(readShot({type:'shot',x:.5,y:.4,speed:11}));
      const before=game.truck.y,side=game.truck.side;
      game.update(1/60);
      for (const car of [game.truck,...game.cars]) if (!car.wreck) assert.ok(car.y>-.3 && (car.s<262 || car.s>618 || Math.abs(car.y-top(car.s))<.8),`run ${seed}: ${car.kind} ${car.variant ?? ''} in the river at ${car.s.toFixed(0)} m, side ${car.side.toFixed(1)}`);
      assert.ok(Math.abs(game.truck.y-before)<.3 && Math.abs(game.truck.side-side)<.35,`run ${seed}: jumps at ${game.truck.s.toFixed(0)} m`);
      if (game.truck.s>262 && game.truck.s<618) left=Math.min(left,game.truck.side);
    }
  }
  assert.ok(left<-.4 && left>-1.3,`it still makes use of what there is: ${left.toFixed(2)} m`);
});

test('where a bridge was built with a step in it, or stands a step above its road, the cars take it as a slope and go on at the right height',()=>{
  // The road lies at 0, the bridge begins at 1.7 m, drops from 6 to 3.8 m on the way and comes down again; the river is at -4.
  const top=z=>z<260?0:z<440?1.7+(z-260)*4.3/180:z<620?3.8*(620-z)/180:0;
  const route={length:1500,at:s=>({x:0,z:s,dx:0,dz:1,width:12.4,bridge:s>=260 && s<=620})};
  const ground=(x,z,y)=>y===undefined || top(z)<=y+1.6?top(z):z>=260 && z<620?-4:0;
  for (let seed=1;seed<=8;seed++) {
    let r=seed*7919>>>0;const random=()=>{r=Math.imul(r^r>>>15,2246822519)+0x9E3779B9>>>0;return r/4294967296;};
    const game=createPursuit({route,ground,random}),{truck}=game;
    for (let i=0;i<60*60 && !game.result && truck.s<700;i++) {
      const {y,s}=truck;game.update(1/60);
      assert.ok(Math.abs(truck.y-y)<.02+(truck.s-s)*.35,`run ${seed}: leaps ${(truck.y-y).toFixed(2)} m at ${truck.s.toFixed(0)} m`);
      for (const car of [truck,...game.cars]) if (!car.wreck) {const over=car.y-top(car.z);assert.ok(over>-.45 && over<2.3,`run ${seed}: ${car.kind} ${over.toFixed(2)} m over the road at ${car.s.toFixed(0)} m`);}
      if (truck.s>475 && truck.s<618 || truck.s>262 && truck.s<437) assert.ok(Math.abs(truck.y-top(truck.z))<.2,`run ${seed}: ${(truck.y-top(truck.z)).toFixed(2)} m off at ${truck.s.toFixed(0)} m`);
    }
  }
});
