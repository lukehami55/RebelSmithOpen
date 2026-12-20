// One material for all of it. The pictures carry colour, shape, roughness, how much sky a place sees and where the heat lies; this adds
// what changes in play: how hot it burns, what stands open, where it was struck. Places are told by the bind pose, which never moves.
import * as THREE from 'three';
import {env} from '../../../render/environment.js';

export const SCARS=10;
// The places that can open, in the bind pose, and how far their glow reaches (tools/creature/parts.py WEAK).
export const WEAK=[
  {id:'chest',at:[0,39.6,8.2],way:[0,.05,1],r:3.4,glow:4.6,bone:'chest'},
  {id:'throat',at:[0,44.3,9.6],way:[0,-.55,.85],r:2.4,glow:3.2,bone:'neck1'},
  {id:'kneeL',at:[8.2,12.9,5.8],way:[0,0,1],r:2.6,glow:3.1,bone:'shinL'},
  {id:'kneeR',at:[-8.2,12.9,5.8],way:[0,0,1],r:2.6,glow:3.1,bone:'shinR'},
  {id:'back',at:[0,37,-8.8],way:[0,.1,-1],r:3.2,glow:4.4,bone:'chest'},
];

const PARS=/* glsl */`
  uniform vec4 uEmber;      // how hot the seams are, breath in the throat, time, how dark it is
  uniform float uOpen[ 5 ];
  uniform vec4 uWeak[ 5 ];
  uniform vec4 uScar[ ${SCARS} ];
  uniform vec2 uScarLook[ ${SCARS} ]; // how black, how hot
  varying vec3 vBind;
  float gScorch, gWound;
  vec3 emberOf( float h ) {
    vec3 c = mix( vec3( .20, .006, .0 ), vec3( 1.0, .17, .012 ), smoothstep( .0, .55, h ) );
    return mix( c, vec3( 1.0, .58, .16 ), smoothstep( .6, 1.5, h ) ) * h;
  }
`;

export function createCreatureMaterial(source,{still=false}={}) {
  const uniforms={
    uEmber:{value:new THREE.Vector4(.3,0,0,0)},uOpen:{value:[0,0,0,0,0]},uWeak:{value:WEAK.map(w=>new THREE.Vector4(...w.at,w.glow))},
    uScar:{value:Array.from({length:SCARS},()=>new THREE.Vector4(0,-999,0,1))},uScarLook:{value:Array.from({length:SCARS},()=>new THREE.Vector2())},
  };
  const material=new THREE.MeshStandardMaterial({map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,metalnessMap:source.metalnessMap,aoMap:source.aoMap,metalness:0,roughness:1,aoMapIntensity:.85,emissive:0xffffff});
  material.name=still?'creature.rock':'creature';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvBind = ${still?'vec3( 0.0, -900.0, 0.0 )':'position'};`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+PARS)
      .replace('#include <map_fragment>',/* glsl */`#include <map_fragment>
      diffuseColor.rgb *= 1.5;
      gScorch = 0.0; gWound = 0.0;
      ${still?'':`for ( int i = 0; i < ${SCARS}; i ++ ) {
        if ( uScarLook[ i ].x <= 0.0 ) continue;
        vec3 q = vBind - uScar[ i ].xyz;
        float r = uScar[ i ].w, ragged = 1.0 + .35 * sin( q.x * 3.1 + q.y * 2.3 ) * sin( q.y * 2.7 - q.z * 3.7 );
        float n = length( q ) / r * ragged;
        gScorch = max( gScorch, ( 1.0 - smoothstep( .25, 1.0, n ) ) * uScarLook[ i ].x );
        gWound = max( gWound, ( 1.0 - smoothstep( .05, .5, n ) ) * uScarLook[ i ].y );
      }
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( .2, .17, .16 ), gScorch );`}`)
      .replace('#include <emissivemap_fragment>',/* glsl */`
      {
        float heat = smoothstep( .16, 1.0, texture2D( metalnessMap, vMetalnessMapUv ).b );
        float burn = uEmber.x * ( .86 + .14 * sin( uEmber.z * 1.1 + vBind.y * .35 + vBind.x * .5 ) );
        ${still?'burn *= .6;':`for ( int i = 0; i < 5; i ++ ) {
          float near = 1.0 - smoothstep( uWeak[ i ].w * .55, uWeak[ i ].w * 1.15, distance( vBind, uWeak[ i ].xyz ) );
          burn = mix( burn, uOpen[ i ], near );
        }
        // breath on its way up: chest, throat, mouth
        float way = smoothstep( 9.0, 2.0, distance( vBind, vec3( 0.0, 45.5, 11.5 ) ) );
        burn += max( 0.0, uEmber.y ) * way * 2.6;`}
        float h = heat * burn + gWound * ( .5 + heat );
        totalEmissiveRadiance = emberOf( h ) * mix( 5.2, 1.5, uEmber.w );
        // by night the streets light it from below, warm at the feet and fading to the crown
        ${still?'':`float under = .55 - .45 * inverseTransformDirection( normal, viewMatrix ).y;
        totalEmissiveRadiance += diffuseColor.rgb * mix( vec3( 1.0, .7, .45 ), vec3( .52, .54, .66 ), smoothstep( 4.0, 46.0, vBind.y ) ) * under * exp( - max( 0.0, vBind.y ) / 48.0 ) * uEmber.w * .21;`}
      }`);
  };
  material.customProgramCacheKey=()=>'creature'+(still?'.still':'')+SCARS;
  material.userData.uniforms=uniforms;
  return material;
}

/** Each frame: how dark it is outside decides how bright an ember has to be to be seen. */
export function tickMaterial(uniforms,time,ember,stream) {uniforms.uEmber.value.set(ember,stream,time,env.uNight.value);}
