import test from 'node:test';
import assert from 'node:assert/strict';
import {burnOf,dustOf,packWear,PARTS,withBurn,withDust} from './wear.js';
import {createCarDust,dustAt} from './dust.js';

test('dust is packed beside the burn and the panels and leaves both alone',()=>{
  const w=packWear(.62,PARTS.bonnet|PARTS.screen),d=Math.fround(withDust(w,.7));
  assert.ok(Math.abs(burnOf(d)-.62)<1e-3);
  assert.equal(Math.floor(d%256/2),PARTS.bonnet|PARTS.screen);
  assert.ok(Math.abs(dustOf(d)-.7)<.02);
  assert.ok(Math.abs(dustOf(withBurn(d,packWear(1,127)))-.7)<.02);
  assert.equal(withDust(d,0),d%256);
});
test('dust comes down over seconds, thick near the blast, none far off, little in the wet',()=>{
  const near={x:4,y:0,z:0,wear:new Float32Array(4)},mid={x:12,y:0,z:0,wear:new Float32Array(4)},far={x:40,y:0,z:0,wear:new Float32Array(4)},own={dust:0,state:{x:0,y:0,z:6}};
  let drawn=0;
  const dust=createCarDust({cars:(x,z,r,visit)=>[near,mid,far].forEach(visit),own:()=>[own],fleet:{dusted:()=>drawn++}});
  dust.blast(0,0,0,8.5);
  assert.equal(dustOf(near.wear[3]),0,'not in the frame of the blast');
  for (let k=0;k<400;k++) dust.update(1/60);
  assert.ok(dustOf(near.wear[3])>.6 && dustOf(mid.wear[3])<dustOf(near.wear[3]) && dustOf(mid.wear[3])>.1);
  assert.equal(far.wear[3],0);
  assert.ok(own.dust>.5);
  assert.equal(dust.falling,0);
  assert.ok(drawn<=14,'a few stagings, not one a frame: '+drawn);
  const was=dustOf(near.wear[3]);
  dust.blast(0,0,0,8.5);for (let k=0;k<400;k++) dust.update(1/60);
  assert.ok(dustOf(near.wear[3])>was && dustOf(near.wear[3])<=1);
  assert.ok(dustAt(4,8.5,{wet:1})<dustAt(4,8.5)*.2);
});
