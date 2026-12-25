import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {HANGS,createSun} from './sun.js';

test('coincident outer steps keep the wide map and its transform together for at most one frame',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(0,1,0)),forward=new T.Vector3(0,0,-1);
  const frame=(x,dirty=false)=>{
    for (const c of sun.cascades) c.light.shadow.needsUpdate=false;
    sun.update(new T.Vector3(x,0,0),forward,dirty);
    return sun.cascades.map(c=>Number(c.light.shadow.needsUpdate)).join('');
  };
  assert.equal(frame(4),'111');
  frame(4);frame(4);
  const far=sun.cascades[2],held=far.light.position.clone();
  assert.equal(frame(9),'110');
  assert.ok(held.equals(far.light.position));
  assert.equal(frame(9),'101');
  assert.ok(!held.equals(far.light.position));
  assert.equal(frame(9),'100');
  assert.equal(frame(0,true),'111');
  assert.equal(frame(90),'111');
  sun.set(new T.Vector3(1,1,0).normalize(),new T.Color(),3);
  assert.equal(frame(90),'111');
  sun.dispose();
});

test('the middle blend follows the eye across cached map steps and still admits dirty casters',()=>{
  for (const quality of ['low','balanced','high']) {
    const sun=createSun(new T.Scene(),new T.Vector3(0,1,0),quality);
    const [,mid,far]=sun.cascades,forward=new T.Vector3(0,0,-1);
    let draws=0;
    for (let x=-60;x<=60;x++) {
      mid.light.shadow.needsUpdate=false;
      const centre=new T.Vector3(x,0,x*.25);
      sun.update(centre,forward);
      draws+=Number(mid.light.shadow.needsUpdate);
      const u=mid.light.shadow.radius-1,v=far.light.shadow.radius-1;
      assert.ok(Math.max(Math.abs(u),Math.abs(v))<=1/32+1e-9);
      assert.ok(Math.abs(mid.x+u*mid.half+x)<1e-8);
      assert.ok(Math.abs(mid.y+v*mid.half-(centre.z-.4*mid.half))<1e-8);
    }
    assert.ok(draws<35);
    mid.light.shadow.needsUpdate=false;
    sun.update(new T.Vector3(60,0,15),forward,[60,0,-80,2]);
    assert.ok(mid.light.shadow.needsUpdate);
    sun.dispose();
  }
});

test('maps rest under a light too faint to cast, only where asked, and are drawn again as it rises',()=>{
  const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,-1),drawn=(sun,x)=>{for (const c of sun.cascades) c.light.shadow.needsUpdate=false;sun.update(new T.Vector3(x,0,0),forward,true);return sun.cascades.map(c=>Number(c.light.shadow.needsUpdate)).join('');};
  for (const rests of [false,true]) {
    const sun=createSun(new T.Scene(),up,'balanced',undefined,undefined,{rests});
    for (const c of sun.cascades) c.light.shadow.map={dispose() {}};
    sun.set(up,new T.Color(),.001);
    assert.equal(drawn(sun,90),rests?'000':'111');
    sun.set(up,new T.Color(),1);
    assert.equal(drawn(sun,91),'111');
    sun.dispose();
  }
});

test('a caster just HANG above is claimed by one of the two maps, whatever their biases and texels',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(0,1,0),'high'),[fine,wide]=sun.cascades,deep=c=>c.light.shadow.camera.far-c.light.shadow.camera.near;
  const out=c=>c.light.shadow.normalBias-c.light.shadow.bias*deep(c)+c.texel;
  assert.ok(HANGS[0]*deep(fine)-HANGS[1]*deep(wide)>out(fine)+out(wide));
  sun.dispose();
});
