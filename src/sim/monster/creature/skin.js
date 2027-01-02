// Skin stretched so thin that daylight comes through it: a wing, a sail. One sheet, seen from both sides; what is painted dark (veins, the
// free edge) stays dark against the sun, the rest lights up. The colour picture's last channel says how thin it is (tools/creature/flyer/paint.py).
import * as THREE from 'three';
import {env} from '../../../render/environment.js';

/** look: the body's own uniforms (material.js), so that wounds and the light the game asks for are the same on both. */
export function createSkinMaterial(source,{grain,look}) {
  const material=new THREE.MeshStandardMaterial({map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,metalness:0,roughness:1,side:THREE.DoubleSide,emissive:0xffffff});
  material.name='creature.skin';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uGrain:{value:grain},uTiles:look.uTiles,uFill:look.uFill,uEmber:look.uEmber,uWet:env.uWet});
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D uGrain;
      uniform float uTiles, uFill, uWet;
      uniform vec4 uEmber;
      float gThin, gDull;
      vec4 gFine;`)
      .replace('#include <map_fragment>',/* glsl */`
      {
        vec4 sheet = texture2D( map, vMapUv );
        gThin = sheet.a;
        gDull = texture2D( roughnessMap, vRoughnessMapUv ).a;
        gFine = texture2D( uGrain, vMapUv * uTiles * .8 ) - .5;
        diffuseColor.rgb *= sheet.rgb * 1.8 * ( 1.0 + gFine.b * .22 );
        // underneath it is paler and duller: the hide lies on top
        if ( ! gl_FrontFacing ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .4 ) ) ), .25 ) * 1.08;
      }`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor = clamp( gDull - gFine.b * .2, .2, 1.0 ) * ( 1.0 - .45 * uWet );`)
      .replace('#include <normal_fragment_maps>',/* glsl */`
      {
        vec2 lie = texture2D( normalMap, vNormalMapUv ).ra * 2.0 - 1.0;
        float up = sqrt( max( .04, 1.0 - dot( lie, lie ) ) );
        normal = normalize( tbn * vec3( lie + gFine.rg * .16, up ) );
      }`)
      .replace('#include <lights_fragment_end>',/* glsl */`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        // the sun behind it: what comes through is warmer the thicker it is, and strongest looking toward it
        vec3 sun = directionalLights[ 0 ].direction;
        float behind = max( 0.0, - dot( normal, sun ) ), toward = pow( max( 0.0, dot( normalize( - vViewPosition ), sun ) ), 3.0 );
        vec3 through = pow( clamp( diffuseColor.rgb * 1.5, 0.0, 1.0 ), vec3( .75, 1.1, 1.35 ) );
        reflectedLight.directDiffuse += directionalLights[ 0 ].color * through * gThin * behind * ( .34 + .7 * toward ) * RECIPROCAL_PI;
        // It has a dull sheen and no more: toward a low sun it would shine like lacquer, and in a dark street that is a white hole in the wing.
        float most = .055 * max( 1.0, max( directionalLights[ 0 ].color.r, directionalLights[ 0 ].color.g ) );
        reflectedLight.directSpecular *= most / ( most + max( reflectedLight.directSpecular.r, reflectedLight.directSpecular.g ) );
      }
      #endif`)
      .replace('#include <emissivemap_fragment>',/* glsl */`
      totalEmissiveRadiance = vec3( 0.0 );
      if ( uFill > 0.0 ) totalEmissiveRadiance += diffuseColor.rgb * uFill * .22 * mix( 1.0, .4, uEmber.w );
      totalEmissiveRadiance += diffuseColor.rgb * vec3( .8, .66, .5 ) * uEmber.w * .06;`);
  };
  material.customProgramCacheKey=()=>'creature.skin';
  return material;
}
