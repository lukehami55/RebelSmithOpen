import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSettings,saveSetting,SETTINGS} from './settings.js';

function visit(t,{saved='{}',still=false}={}) {
  const data=new Map([['rebelsmith-openworld',saved]]);
  for (const [k,value] of Object.entries({localStorage:{getItem:q=>data.get(q) ?? null,setItem:(q,v)=>data.set(q,v)},matchMedia:()=>({matches:still}),document:{createElement:()=>({getContext:()=>null})}})) {
    const was=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{value,configurable:true});
    t.after(()=>{if (was) Object.defineProperty(globalThis,k,was);else delete globalThis[k];});
  }
  return ()=>loadSettings(new URLSearchParams());
}
test('sound, look and shake settings survive a reload',t=>{
  const load=visit(t),want={volume:35,engine:20,around:60,look:150,invert:'on',shake:40};
  assert.equal(load().volume,80);
  for (const [k,v] of Object.entries(want)) saveSetting(k,v);
  const again=load();
  for (const [k,v] of Object.entries(want)) assert.equal(again[k],v,k);
});
test('a system set to less motion has no camera shake until the player asks for it',t=>{
  const load=visit(t,{still:true});
  assert.equal(load().shake,0);
  saveSetting('shake',50);
  assert.equal(load().shake,50);
});
test('a saved number out of its range or no number at all is put right',t=>{
  const out=visit(t,{saved:'{"volume":900,"look":"fast","shake":null,"fov":10,"invert":3}'})();
  assert.deepEqual([out.volume,out.look,out.shake,out.fov,out.invert],[100,100,100,50,'off']);
  for (const s of SETTINGS) if (s.min!==undefined) assert.ok(out[s.key]>=s.min && out[s.key]<=s.max);
});
