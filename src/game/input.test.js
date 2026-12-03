import test from 'node:test';
import assert from 'node:assert/strict';
import {mapInput,readPad,stick,controls,unlatch} from './input.js';
import {familyOf,pickPad,standard} from '../ui/device.js';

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
test('controls table lists every action of a group once',()=>{
  assert.equal(new Set(controls.map(c=>c[0]+c[1])).size,controls.length);
});
test('what was held when play resumed counts only after it is let go',()=>{
  const stale=new Set([0,7]),first=pad({0:1,7:1,3:1});
  const a=unlatch(first,stale);
  assert.deepEqual([a.held[0],a.rt,a.held[3],a.edge(3)],[false,0,true,true]);
  unlatch(pad({}),stale);
  assert.equal(stale.size,0);
  assert.equal(unlatch(pad({7:1}),stale).rt,1);
});
test('d-pad: map, waypoint, lights and horn',()=>{
  const m=mapInput(raw([],[],{pad:pad({12:1,13:1,14:1,15:1})}),'drive');
  assert.deepEqual([m.map,m.mark,m.horn,m.lights],[true,true,true,true]);
  assert.ok(mapInput(raw(['KeyX']),'walk').mark);
});
test('pad families and the pad in use',()=>{
  assert.equal(familyOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)'),'xbox');
  assert.equal(familyOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),'playstation');
  assert.equal(familyOf('Pro Controller (Vendor: 057e)'),'nintendo');
  assert.equal(familyOf('Some Stick','') ,'generic');
  const b=(on={})=>Array.from({length:17},(_,i)=>({value:on[i] ?? 0})),idle={id:'a',index:0,mapping:'standard',axes:[0,0,0,0],buttons:b()},busy={id:'b',index:1,mapping:'standard',axes:[0,0,0,0],buttons:b({0:1})};
  assert.equal(pickPad([idle,busy],0).index,1);
  assert.equal(pickPad([idle,null],0).index,0);
  assert.equal(pickPad([{id:'throttle quadrant',index:2,mapping:'',axes:[.7],buttons:b().slice(0,3)}],null),null);
  const raw054c=standard({id:'054c-0ce6-Wireless Controller',index:0,mapping:'',axes:[0,0,.2,-1,-1,.4],buttons:Array.from({length:14},(_,i)=>({value:i===1?1:0}))});
  assert.equal(raw054c.buttons[0],1);
  assert.deepEqual(raw054c.axes,[0,0,.2,.4]);
});
