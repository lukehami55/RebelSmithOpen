import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderChunk} from 'three';
import {HAZE_VERTEX_PARS,installChunks} from './chunks.js';

test('of the lights that only carry values nothing but the colour is declared, so nothing else is sent',()=>{
  installChunks();
  const structs=[HAZE_VERTEX_PARS,...Object.values(ShaderChunk)].flatMap(c=>typeof c==='string'?[...c.matchAll(/struct RectAreaLight\s*\{([^}]*)\}/g)]:[]).map(m=>m[1].trim());
  assert.deepEqual(structs,['vec3 color;','vec3 color;']);
  // What three wrote for real area lights is not compiled, and nobody calls it.
  const pars=ShaderChunk.lights_physical_pars_fragment,at=pars.indexOf('void RE_Direct_RectArea_Physical');
  assert.equal(pars.slice(pars.lastIndexOf('#if',at),at).trim(),'#if 0');
  assert.ok(!/RE_Direct_RectArea\s*\(/.test(ShaderChunk.lights_fragment_begin));
  const live=Object.values(ShaderChunk).join('\n').replace(/#if 0\s[\s\S]*?\n#endif/g,'');
  assert.ok(!/rectAreaLights?(\[[^\]]*\])?\.(position|halfWidth|halfHeight)/.test(live));
});
