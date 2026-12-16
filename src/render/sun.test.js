import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createSun} from './sun.js';

test('coincident outer steps keep the wide map and its transform together for at most one frame',()=>{
  const sun=createSun(new T.Scene(),new T.Vector3(0,1,0)),forward=new T.Vector3(0,0,-1);
  const frame=(x,dirty=false)=>{
    for (const c of sun.cascades) c.light.shadow.needsUpdate=false;
    sun.update(new T.Vector3(x,0,0),forward,dirty);
    return sun.cascades.map(c=>Number(c.light.shadow.needsUpdate)).join('');
  };
  assert.equal(frame(8),'111');
  frame(8);frame(8);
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
