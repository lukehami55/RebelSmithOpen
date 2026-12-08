import test from 'node:test';
import assert from 'node:assert/strict';
import {between,settle,sized,TIMES} from './banner.js';
import {clock,dollars,KINDS,priced} from './tally.js';
import {COUPLED,massOf,shape,through} from './size.js';
import {PROJECTILES} from '../projectiles.js';

test('the size counts up fast at first and settles into its end, by ratio', () => {
  assert.equal(settle(0),0);assert.equal(settle(1),1);
  assert.ok(settle(.2)>=.49,'half the way in the first fifth');
  for (let t=0;t<1;t+=.05) assert.ok(settle(t+.05)>=settle(t));
  // As a ratio: from 1 to 4 is at 2 half way.
  assert.ok(Math.abs(between(1,4,.5)-2)<1e-9);
  assert.ok(TIMES.broken>TIMES.count && TIMES.grow>0);
});
test('one unit for the whole count, chosen by the larger', () => {
  assert.deepEqual(sized(.27),['10.6','in']);
  assert.deepEqual(sized(.5,1.2),['1.6','ft']);
  assert.deepEqual(sized(3.05),['10.0','ft']);
  assert.deepEqual(sized(20.1),['65.9','ft']);
  assert.deepEqual(sized(40),['131','ft']);
});
test('every broken thing finds its line and a rough cost; field stones are not counted', () => {
  assert.equal(priced({type:'loose',kind:'stone'}),null);
  assert.equal(priced({type:'car'})[0],'cars');
  assert.equal(priced({type:'building',kind:'building',b:{area:150,floors:2}})[0],'houses');
  assert.equal(priced({type:'building',kind:'building',b:{area:2400,floors:4}})[0],'buildings');
  assert.equal(priced({type:'building',kind:'tank',b:{area:80,floors:1}})[0],'towers');
  assert.equal(priced({type:'tree',tall:12})[0],'trees');
  assert.equal(priced({type:'fence',kind:'fence'})[0],'fences');
  assert.equal(priced({type:'piece',kind:'lamp.residential'})[0],'lights');
  assert.equal(priced({type:'piece',kind:'pole.utility'})[0],'poles');
  assert.equal(priced({type:'piece',kind:'hydrant'})[0],'hydrants');
  assert.equal(priced({type:'piece',kind:'signal.head'})[0],'signals');
  assert.equal(priced({type:'piece',kind:'bench'})[0],'furniture');
  assert.equal(priced({type:'piece',kind:'mailbox'})[0],'mailboxes');
  assert.equal(priced({type:'building',kind:'building',b:{area:30,floors:1}})[0],'sheds');
  assert.equal(priced({type:'part',kind:'porch'})[0],'porches');
  // No line called other: every kind that can be broken has a line of its own in the list.
  for (const k of ['bench','grill','cabinet.utility','play.swing','yard.chair','industry.dryVan','bin','zzz']) assert.ok(KINDS.some(([id])=>id===priced({type:'piece',kind:k})[0]),k);
  assert.equal(dollars(840),'$840');assert.equal(dollars(12400),'$12.4K');assert.equal(dollars(1240000),'$1.24M');assert.equal(dollars(3.1e9),'$3.10B');
  assert.equal(clock(65),'1:05');assert.equal(clock(3725),'1:02:05');
});
test('breaking through something heavy takes the disc\'s way along the line to its middle: square a lot, glancing little', () => {
  const M=140000,house=massOf({type:'building',b:{area:150,floors:1,material:'wood'}});
  const square=through(M,house,COUPLED.building,40,0,1,0),glance=through(M,house,COUPLED.building,40,0,.2,1);
  assert.ok(square.vx<36 && square.vx>28,`square ${square.vx}`);
  assert.ok(Math.hypot(glance.vx,glance.vz)>38,'a glancing blow keeps most of it');
  // A car hardly checks a giant, and stops one hardly heavier than itself.
  assert.ok(through(M,1500,COUPLED.car,40,0,1,0).vx>39.5);
  assert.ok(through(140,1500,COUPLED.car,10,0,1,0).vx<2);
  // Moving away from it: nothing taken.
  assert.equal(through(M,house,.5,-5,0,1,0).vx,-5);
});
test('a thrown projectile waits and leaves the hand one metre up, whatever its size', () => {
  const p=PROJECTILES.frisbee,small=shape({...p},p,.27),big=shape({...p},p,25);
  assert.equal(small.hover,1);
  assert.equal(big.hover,1);
  const {football,golf,soccer}=PROJECTILES;
  assert.equal(shape({...football},football,.27).hover,1);
  assert.equal(shape({...football},football,25).hover,1);
  assert.equal(shape({...golf},golf,.27).hover,0);
  assert.equal(shape({...soccer},soccer,.27).hover,0);
  assert.ok(big.plough>small.plough && small.plough===1,'a heavy one ploughs as it slides');
});
