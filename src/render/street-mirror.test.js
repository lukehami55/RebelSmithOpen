import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {env} from './environment.js';
import {streetMirror} from './street-mirror.js';

test('the small picture for wet roads rests while it is dry, but is made and drawn once ahead when asked, with nothing taken for wet',()=>{
  const {soft}=streetMirror(new THREE.PerspectiveCamera(),{texture:null}),did=[];let into=null;
  const renderer={setRenderTarget(t) {into=t;},render(scene) {did.push([scene.children[0].material,into]);}},frame={texture:new THREE.Texture()},wet=env.uWet.value;
  soft.setSize(1600,900);env.uWet.value=0;
  try {
    soft.render(renderer,frame);assert.equal(did.length,0);
    soft.ahead=true;soft.render(renderer,frame);
    assert.deepEqual(did.map(d=>d[0]),[soft.shrink,soft.draw]);
    // Made for the target it will be drawn into.
    for (const [,t] of did) {assert.equal(t.texture.type,THREE.HalfFloatType);assert.equal(t.depthBuffer,false);assert.ok(t.width>1);}
    assert.equal(env.uWet.value,0);
    soft.ahead=false;did.length=0;soft.render(renderer,frame);assert.equal(did.length,0);
    env.uWet.value=.5;soft.render(renderer,frame);assert.equal(did.length,2);
  } finally {env.uWet.value=wet;}
});
