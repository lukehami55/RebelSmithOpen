import test from 'node:test';
import assert from 'node:assert/strict';
import {mapInput,readPad,stick,controls} from './input.js';

const raw=(keys=[],pressed=[],extra={})=>({keys:new Set(keys),pressed:new Set(pressed),look:[0,0],...extra});
const pad=(buttons={},axes=[0,0,0,0],previous=[])=>readPad({buttons:Array.from({length:17},(_,i)=>({value:buttons[i] ?? 0})),axes},previous);

test('driving keys',()=>{
  const m=mapInput(raw(['KeyW','KeyD','ShiftLeft','Space']),'drive');
  assert.deepEqual([m.throttle,m.steer,m.boost,m.handbrake],[1,1,true,true]);
  assert.equal(mapInput(raw(['ArrowDown']),'drive').throttle,-1);
  assert.equal(mapInput(raw(['KeyW','KeyS']),'drive').throttle,0);
});
test('mode, view, attack and map keys are edges',()=>{
  const m=mapInput(raw([],['Digit3','KeyV','KeyF','KeyM','KeyE']),'walk');
  assert.deepEqual([m.mode,m.view,m.attack,m.map,m.enter],['fly',true,true,true,true]);
  assert.equal(mapInput(raw(['Digit3']),'walk').mode,null);
});
test('walking: fire, aim, jump, reload',()=>{
  const m=mapInput(raw(['KeyW'],['Space','KeyR'],{fire:true,aim:true}),'walk');
  assert.ok(m.fire && m.aim && m.jump && m.reload && m.moveY===1);
  assert.ok(!mapInput(raw([],[],{fire:true}),'drive').fire);
});
test('drone rises and descends',()=>{
  assert.equal(mapInput(raw(['Space']),'fly').rise,1);
  assert.equal(mapInput(raw(['KeyC']),'fly').rise,-1);
});
test('targeting turns Enter and Escape into confirm and cancel',()=>{
  const m=mapInput(raw([],['Enter','Escape']),'fly',true);
  assert.ok(m.confirm && m.cancel && !m.pause);
  assert.ok(mapInput(raw([],['Escape']),'fly').pause);
});
test('gamepad: triggers, sticks, buttons and edges',()=>{
  const a=pad({7:1,6:0,2:1,5:1},[.9,0,0,0]);
  const m=mapInput(raw([],[],{pad:a}),'drive');
  assert.ok(m.throttle===1 && m.steer>.85 && m.handbrake && m.boost);
  assert.ok(pad({4:1}).edge(4));
  assert.ok(!pad({4:1},undefined,pad({4:1}).held).edge(4));
  const w=mapInput(raw([],[],{pad:pad({7:.6,6:.6,0:1})}),'walk');
  assert.ok(w.fire && w.aim && w.jump);
  assert.ok(mapInput(raw([],[],{pad:pad({0:1})}),'drive').brake===1);
});
test('dead zone keeps direction and reaches full travel',()=>{
  assert.deepEqual(stick(.1,.1),[0,0]);
  const [x,y]=stick(1,0);
  assert.ok(Math.abs(x-1)<1e-9 && y===0);
  const [p,q]=stick(.5,.5);
  assert.ok(Math.abs(p-q)<1e-9);
});
test('controls table lists every action once',()=>{
  assert.equal(new Set(controls.map(c=>c[0])).size,controls.length);
});
