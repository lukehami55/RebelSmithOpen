import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival} from './survival.js';
import {createSession} from './session.js';
import {FEEDBACK,NIGHT_NURSE,IRONCLAD,ALL,PRICE,TUNE_TIME,validRadio} from './radio.js';
import {clipRow} from '../character/crowd.js';

const a={x:0,y:0,z:0,yaw:0},hold={...a,help:true};
const terrain={sites:()=>[a,{...a,z:40},{...a,z:90}],visible:()=>true,spawn:()=>null,move(){}};

test('powering A cannot auto-spend, long holds pay once, the deck never repeats or charges beyond three',()=>{
  const run=createSurvival(1,terrain,()=>0),p=run.state.players[0];
  run.tick(1.2,[hold]);
  run.tick(12,[hold]);
  run.tick(4,[hold]);
  assert.deepEqual([p.points,p.perks,p.tuning],[500,0,0]);
  p.points=4*PRICE;
  for(const mask of [FEEDBACK,FEEDBACK|NIGHT_NURSE,ALL,ALL]) {
    run.tick(.05,[a]);
    run.tick(TUNE_TIME,[hold]);
    run.tick(4,[hold]);
    assert.equal(p.perks,mask);
  }
  assert.equal(p.points,PRICE);
  assert.equal(p.armor,25);
  assert.ok(validRadio(p));
  for(const bad of [{tuning:Infinity},{perks:8},{latched:0},{tuning:-1},{charge:3}]) assert.ok(!validRadio({...p,...bad}));
});

test('a blocked signal, distance, a down or a revive interrupts tuning without a charge',()=>{
  let clear=true;
  const run=createSurvival(2,{...terrain,visible:()=>clear});
  run.tick(.05,[a,a]);
  run.state.operation.relay=12;
  const [p,q]=run.state.players;
  p.points=PRICE;
  for(const cancel of ['wall','range','air','revive','down','spent']) {
    run.tick(.1,[a,a]);
    run.tick(.8,[hold,a]);
    assert.equal(p.tuning,.8);
    clear=cancel!=='wall';
    if(cancel==='revive') q.hp=0;
    if(cancel==='down') p.hp=0;
    if(cancel==='spent') p.points=0;
    run.tick(1.1,[{...hold,x:cancel==='range'?4:0,air:cancel==='air'},a]);
    assert.deepEqual([p.perks,p.tuning,p.points],[0,0,cancel==='spent'?0:PRICE]);
    clear=true;p.hp=q.hp=100;q.revive=0;p.points=PRICE;
  }
});

test('two survivors tune simultaneously and both receive the host results, then reset on retry',()=>{
  const h={host:true,send:m=>g.receive(structuredClone(m))},g={host:false,send:m=>h.receive(structuredClone(m))};
  const host=createSession(h,terrain,()=>{}),guest=createSession(g,terrain,()=>{});
  host.ready();guest.ready();
  function frames(p,n) {
    for(let i=0;i<n;i++){guest.update(.05,p);host.update(.05,p);}
  }
  frames(hold,282);
  frames(a,3);
  frames(hold,24);
  assert.ok(guest.player.tuning>0);
  guest.pause(true);frames(hold,24);guest.pause(false);
  assert.equal(guest.player.perks,0);
  frames(hold,24);
  assert.deepEqual(guest.state.players,host.state.players);
  assert.ok(host.player.perks && guest.player.perks);
  assert.equal(host.player.points+guest.player.points,0);
  host.state.over=true;
  host.retry();frames(a,4);
  assert.equal(host.player.perks+guest.player.perks,0);
});

test('Feedback counts direct hits, Night Nurse accelerates healing, Ironclad caps at depot strength',()=>{
  const run=createSurvival(1,{...terrain,spawn:()=>({...a,x:15})}),p=run.state.players[0];
  p.perks=ALL;p.hp=50;p.armor=65;
  run.tick(2.1,[a]);
  assert.ok(p.hp>50);
  run.tick(4,[a]);
  const enemy=run.state.enemies[0];
  enemy.hp=4;
  run.state.left=1;
  run.hit(0,enemy.id);run.hit(0,enemy.id);
  assert.equal(enemy.hp,2);
  run.hit(0,enemy.id);
  assert.deepEqual([p.kills,p.charge,p.armor,run.state.round],[1,0,75,2]);
});

test('both knockdown animations stop on their last frame',()=>{
  for(const clip of ['fall','pitchForward']) {
    const end=clipRow(clip,1);
    assert.equal(end[0],end[1]);
    assert.deepEqual(end,clipRow(clip,2));
    assert.notEqual(end[0],clipRow(clip,0)[0]);
  }
});
