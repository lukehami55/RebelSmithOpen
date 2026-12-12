import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createCameraRig} from './camera.js';

test('a fresh drive starts in third person and the view control cycles back to chase',()=>{
  const rig=createCameraRig(new PerspectiveCamera(),{});
  rig.setMode('drive');
  assert.equal(rig.driveView,'chase');
  assert.equal(rig.inCar,false);
  for (const view of ['hood','cockpit','chase']) {
    rig.toggleView();
    assert.equal(rig.driveView,view);
    assert.equal(rig.inCar,view!=='chase');
  }
});

test('walking and drone views leave the chosen driving camera alone',()=>{
  const rig=createCameraRig(new PerspectiveCamera(),{});
  for (const view of ['chase','cockpit','hood']) {
    rig.setView(view);
    rig.setMode('walk');
    rig.toggleView();
    rig.setMode('fly');
    rig.toggleView();
    rig.setMode('drive');
    assert.equal(rig.driveView,view);
  }
});
