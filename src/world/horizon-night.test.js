import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import {Horizon} from './horizon.js';
import {WINDOW_LIGHT} from '../gen/buildings/shaders/common.js';
import {env} from '../render/environment.js';

test('distant windows follow tenant hours without changing the road shader',()=>{
  const h=Object.assign(Object.create(Horizon.prototype),{uniforms:{}});
  for (const attribute of ['color','shade']) {
    const m=h.plain(0,attribute),p={...ShaderLib.lambert,uniforms:{}};
    m.onBeforeCompile(p);
    assert.equal(p.fragmentShader.includes(WINDOW_LIGHT),attribute==='color');
    if (attribute==='color') {
      assert.equal(p.uniforms.uHour,env.uHour);
      assert.ok(p.fragmentShader.includes('tenantLight(bHash(room),home)'));
      assert.ok(p.fragmentShader.includes('diffuseColor.a=1.'));
    }
    m.dispose();
  }
});
