import test from 'node:test';
import assert from 'node:assert/strict';
import {createInput,mapInput,readPad,stick,controls,unlatch} from './input.js';
import {familyOf,pickPad,standard} from '../ui/device.js';

const raw=(keys=[],pressed=[],extra={})=>({keys:new Set(keys),pressed:new Set(pressed),look:[0,0],...extra});
const pad=(buttons={},axes=[0,0,0,0],previous=[])=>readPad({buttons:Array.from({length:17},(_,i)=>({value:buttons[i] ?? 0})),axes},previous);

test('repair is an edge, rear view is held and both are driving only',()=>{
  const sample=pad({1:1,10:1});
  for (const a of [raw(['KeyC'],['KeyR']),raw([],[],{pad:sample})]) {
    const d=mapInput(a,'drive');
    assert.ok(d.right && d.lookBack && !d.boost && !d.handbrake && !d.view);
    for (const mode of ['walk','fly']) {
      const m=mapInput(a,mode);
      assert.ok(!m.right && !m.lookBack);
    }
  }
  const held=mapInput(raw([],[],{pad:pad({1:1,10:1},undefined,sample.held)}),'drive');
  assert.ok(!held.right && held.lookBack);
  assert.ok(mapInput(raw([],[],{pad:sample}),'walk').crouch);
  assert.ok(mapInput(raw([],[],{pad:pad({5:1})}),'drive').boost);
  assert.ok(mapInput(raw([],['KeyR']),'walk').reload);
});

test('driving keys',()=>{
  const m=mapInput(raw(['KeyW','KeyD','ShiftLeft','Space']),'drive');
  assert.deepEqual([m.throttle,m.steer,m.boost,m.handbrake],[1,1,true,true]);
  assert.equal(mapInput(raw(['ArrowDown']),'drive').throttle,-1);
  assert.equal(mapInput(raw(['KeyW','KeyS']),'drive').throttle,0);
});
test('shoulder checks are held, cancel in pairs and only exist when driving',()=>{
  const q=raw(['KeyQ','KeyW','KeyD']);
  for (const m of ['fly','walk']) assert.equal(mapInput(q,m).glance,undefined);
  const drive=mapInput(q,'drive');
  assert.deepEqual([drive.glance,drive.throttle,drive.steer],[1,1,1]);
  assert.equal(mapInput(raw(['KeyZ']),'drive').glance,-1);
  assert.equal(mapInput(raw(['KeyQ','KeyZ']),'drive').glance,0);
  assert.equal(mapInput(raw([],['KeyQ']),'drive').glance,0);
  assert.ok(controls.some(([group,,key])=>group==='Driving' && key==='key:Q Z'));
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
test('only C crouches on foot and descends in flight among these keys',()=>{
  for (const code of ['ControlLeft','ControlRight','KeyC']) {
    assert.equal(mapInput(raw([code]),'walk').crouch,code==='KeyC',code);
    assert.equal(mapInput(raw([code]),'fly').rise,code==='KeyC'?-1:0,code);
  }
});
test('browser shortcuts pass through without adding held game keys',t=>{
  const {win,input,send}=rig(t);
  for (const code of ['ControlLeft','ControlRight','KeyW','KeyS','KeyD','KeyC']) {
    assert.equal(send(win,'keydown',{code,ctrlKey:true}),true,code);
  }
  assert.equal(input.raw.keys.size,0);
  assert.equal(input.raw.pressed.size,0);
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

function rig(t) {
  const win=globalThis.window=new EventTarget(),doc=globalThis.document=new EventTarget(),dom=new EventTarget();
  doc.documentElement={dataset:{}};
  const controller={index:0,id:'Test',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array(17).fill(0)};
  const state={lost:0,pads:[controller]};
  const input=createInput(dom,{getGamepads:()=>state.pads,onLost:()=>state.lost++});
  const send=(to,type,p={})=>to.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),p));
  const key=(code,repeat=false)=>send(win,'keydown',{code,repeat});
  t.after(()=>{input.dispose();delete globalThis.window;delete globalThis.document;});
  return {win,doc,dom,controller,input,state,send,key};
}

test('blur, tab changes and pause drop camera edges, held keys, drags and wheel deltas',t=>{
  const {win,doc,dom,input,send,key}=rig(t);
  for (const reason of ['blur','visibility','pause']) {
    key('KeyZ');key('KeyV');
    assert.equal(input.poll().view,true);
    assert.equal(input.poll().glance,-1);
    send(dom,'pointerdown',{button:0,pointerId:5,clientX:10,clientY:10});
    send(dom,'wheel',{deltaY:50});
    key('KeyV');
    if (reason==='blur') send(win,'blur');
    if (reason==='visibility') {doc.hidden=true;send(doc,'visibilitychange');}
    if (reason==='pause') input.setEnabled(false);
    key('KeyQ');key('KeyV');
    assert.equal(input.poll().view,false);
    send(win,'focus');doc.hidden=false;send(doc,'visibilitychange');input.setEnabled(true);
    send(dom,'pointermove',{pointerId:5,clientX:90,clientY:60});
    key('KeyZ',true);
    const i=input.poll();
    assert.deepEqual([i.view,i.glance,i.lookX,i.lookY,i.wheel],[false,0,0,0,0]);
  }
  input.dispose();key('KeyQ');assert.equal(input.poll().glance,0);
});

test('a locked mouse can fire and release while aim stays held',t=>{
  const {dom,doc,input,send}=rig(t);
  input.setMode('walk');doc.pointerLockElement=dom;
  send(dom,'pointerdown',{pointerType:'mouse',button:2,buttons:2});
  send(dom,'mousedown',{button:0,buttons:3});
  const shot=input.poll();
  assert.ok(shot.fire && shot.firePressed && shot.aim);
  send(dom,'mouseup',{button:0,buttons:2});
  const aimed=input.poll();
  assert.ok(!aimed.fire && aimed.aim);
  send(dom,'pointerup',{pointerType:'mouse',button:2,buttons:0});
  assert.equal(input.poll().aim,false);
});

test('analog controls and camera click rearm independently after pause and same-slot reconnect',t=>{
  const {controller:c,input,state,win,send}=rig(t);
  const sample=()=>{const i=input.poll();return [i.steer,i.stickY,i.view,i.throttle];};
  c.axes=[1,0,0,-1];c.buttons[11]=1;c.buttons[7]=.23;
  assert.ok(input.poll().throttle>0);
  input.setEnabled(false);
  assert.deepEqual(sample(),[0,0,false,0]);
  input.setEnabled(true);
  assert.deepEqual(sample(),[0,0,false,0]);
  c.axes[0]=.1;c.buttons[11]=0;c.buttons[7]=.06;
  sample();
  c.axes[0]=1;c.buttons[11]=1;c.buttons[7]=1;
  assert.deepEqual(sample(),[1,0,true,0]);
  c.connected=false;
  send(win,'gamepaddisconnected',{gamepad:c});
  assert.deepEqual(sample(),[0,0,false,0]);
  assert.equal(state.lost,1);
  c.connected=true;
  assert.deepEqual(sample(),[0,0,false,0]);
  c.axes.fill(0);c.buttons.fill(0);sample();
  c.axes[3]=1;c.buttons[11]=1;c.buttons[7]=1;
  assert.deepEqual(sample(),[0,1,true,1]);
  state.pads=[];sample();sample();
  assert.equal(state.lost,2);
});

test('drive, walk, drone and return consume held actions once per press across handoffs',t=>{
  const {controller:c,input,key,dom,send}=rig(t);
  key('KeyQ');key('Space');c.buttons[7]=1;c.buttons[11]=1;
  assert.equal(input.poll().view,true);
  input.setMode('walk');
  let i=input.poll();
  assert.deepEqual([i.view,i.fire,i.jump],[false,false,false]);
  send(dom,'pointerdown',{button:0,pointerType:'touch',pointerId:2,clientX:10,clientY:10});
  send(dom,'pointermove',{pointerId:2,clientX:20,clientY:20});
  input.setMode('fly');
  i=input.poll();
  assert.deepEqual([i.rise,i.view,i.lookX,i.lookY],[0,false,0,0]);
  c.buttons.fill(0);input.poll();
  key('KeyV');assert.equal(input.poll().view,true);
  input.setMode('drive');
  i=input.poll();
  assert.deepEqual([i.throttle,i.view,i.handbrake,i.glance],[0,false,false,0]);
  c.buttons[11]=1;key('KeyQ');
  i=input.poll();
  assert.deepEqual([i.view,i.glance],[true,1]);
});
