import test from 'node:test';
import assert from 'node:assert/strict';
import {createCarbine,CARBINE,RELOAD} from './weapon.js';

const run=(c,seconds,input={},extra={})=>{const heard=[];for (let t=0;t<seconds;t+=1/60) {c.update(1/60,typeof input==='function'?input(t):input,extra);heard.push(...c.state.events);}return heard;};
const drawn=()=>{const c=createCarbine();c.toggle();run(c,.4);return c;};
const total=c=>c.state.ammo+c.state.reserve;

test('a tactical reload keeps the chambered round and conserves rounds',()=>{
  const c=drawn();
  run(c,1,{fire:true});
  const before=total(c),fired=CARBINE.magazine+1-c.state.ammo;
  assert.ok(fired>5);
  c.update(1/60,{reload:true});
  const heard=run(c,RELOAD.tactical+.1);
  assert.deepEqual(heard.filter(e=>/mag|bolt/.test(e)),['magOut','magIn']);
  assert.equal(c.state.ammo,CARBINE.magazine+1);
  assert.equal(total(c),before);
  assert.ok(!c.state.reloading);
});

test('an empty reload runs the bolt and ends with a full magazine less the chambered round',()=>{
  const c=drawn();
  run(c,4,t=>({fire:t<3.2}));
  // It reloads itself after the last round.
  const heard=run(c,3);
  assert.equal(c.state.ammo,CARBINE.magazine);
  assert.equal(c.state.chamber,1);
  assert.ok(total(c)===CARBINE.reserve,`${total(c)}`);
  void heard;
});

test('interrupting leaves what is in the rifle',()=>{
  const c=drawn();
  run(c,.5,{fire:true});
  const ammo=c.state.ammo,sum=total(c);
  c.update(1/60,{reload:true});
  run(c,RELOAD.grab);
  c.update(1/60,{fire:true,firePressed:true});
  assert.ok(!c.state.reloading);
  assert.ok(c.state.ammo<=ammo && c.state.ammo>=ammo-1);
  c.update(1/60,{reload:true});
  run(c,RELOAD.out+.1);
  c.holster();
  assert.equal(c.state.magazineIn,false);
  assert.equal(c.state.ammo,1);
  c.toggle();
  run(c,.4);
  const heard=run(c,2,t=>({reload:t===0}));
  assert.ok(!heard.includes('magOut') && heard.includes('magIn'),heard.join());
  assert.ok(total(c)>=sum-1);
});

test('sprinting lowers the rifle and no round leaves until it is up',()=>{
  const c=drawn();
  run(c,.5,{},{sprinting:true});
  assert.equal(c.update(1/60,{fire:true,firePressed:true},{sprinting:true}),0);
  let t=0,fired=0;
  while (!fired && t<1) {fired=c.update(1/60,{fire:true});t+=1/60;}
  assert.ok(t>.1 && t<.4,`${t}`);
});

test('an empty reserve cannot reload',()=>{
  const c=drawn();
  c.state.reserve=0;
  run(c,4,{fire:true});
  run(c,3,{reload:true});
  assert.equal(c.state.ammo,0);
  assert.ok(!c.state.reloading);
  assert.ok(c.resupply());
});
