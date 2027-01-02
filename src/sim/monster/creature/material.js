// One material for all of it. The pictures carry colour and heat, the lie of the surface, shade and roughness; this adds the grain they are
// too coarse for, cuts the molten rock out of the heat, and shows what changes in play: how hot it burns, what stands open, where it was
// struck. Places are told by the bind pose, which never moves.
import * as THREE from 'three';
import {env} from '../../../render/environment.js';
import {createGrain} from './grain.js';

export const SCARS=10,DRY=-1e6; // DRY: no water about it
const TILE=1.7; // metres one tile of grain covers
// The places that can open, in the bind pose, and how far their glow reaches (tools/creature/rig.py WEAK).
export const WEAK=[
  {id:'chest',at:[0,38.4,10.2],way:[0,-.05,1],r:3.6,glow:4.8,bone:'chest'},
  {id:'throat',at:[0,42.3,12.9],way:[0,-.62,.78],r:2.4,glow:3.2,bone:'neck1'},
  {id:'kneeL',at:[9.5,12.9,5.8],way:[0,0,1],r:2.6,glow:3.1,bone:'shinL'},
  {id:'kneeR',at:[-9.5,12.9,5.8],way:[0,0,1],r:2.6,glow:3.1,bone:'shinR'},
  {id:'back',at:[0,37,-8.8],way:[0,.1,-1],r:3.2,glow:4.4,bone:'chest'},
];

const PARS=/* glsl */`
  uniform vec4 uEmber;      // how hot the seams are, breath in the throat, time, how dark it is
  uniform vec2 uOpen[ 5 ];  // how hot a place burns, how far it stands open
  uniform vec4 uWeak[ 5 ];
  uniform vec3 uWay[ 5 ];
  uniform vec4 uScar[ ${SCARS} ];
  uniform vec2 uScarLook[ ${SCARS} ]; // how black, how hot
  uniform sampler2D uGrain;
  uniform float uTiles, uFill;
  varying vec3 vBind;
  float gScorch, gWound, gHeat, gDull, gGrit;
  vec4 gFine, gBroad;
  vec3 emberOf( float h ) {
    vec3 c = mix( vec3( .32, .006, .0 ), vec3( 1.0, .15, .010 ), smoothstep( .0, .5, h ) );
    return mix( c, vec3( 1.0, .60, .18 ), smoothstep( .6, 1.5, h ) ) * h;
  }
`;

/** Where the giant's eyes are, how large, and where its breath glows through: another kind brings its own. */
const EYE=[2.96,49.76,18.55,.8],GULLET=[0,43.6,14.5],FACE=[24,47,-4,12];
const glsl=v=>v.map(n=>(+n).toFixed(3)).join(', ');

export function createCreatureMaterial(source,{still=false,grain=createGrain(),kind={}}={}) {
  const {weak:places=WEAK,eye=EYE,gullet=GULLET,face=FACE}=kind;
  const uniforms={
    uEmber:{value:new THREE.Vector4(.3,0,0,0)},uOpen:{value:places.map(()=>new THREE.Vector2())},uWeak:{value:places.map(w=>new THREE.Vector4(...w.at,w.glow))},uWay:{value:places.map(w=>new THREE.Vector3(...w.way).normalize().multiplyScalar(1.6))},
    uScar:{value:Array.from({length:SCARS},()=>new THREE.Vector4(0,-999,0,1))},uScarLook:{value:Array.from({length:SCARS},()=>new THREE.Vector2())},
    uGrain:{value:grain},uTiles:{value:source.userData.metres/TILE},uFill:{value:0},uSea:{value:new THREE.Vector2(DRY,NaN)},uWet:env.uWet,
  };
  const material=new THREE.MeshStandardMaterial({map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,aoMap:source.aoMap,metalness:0,roughness:1,aoMapIntensity:.9,emissive:0xffffff});
  material.name=still?'creature.rock':'creature';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBind;\nuniform vec2 uSea;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvBind = ${still?'vec3( 0.0, -900.0, 0.0 )':'position'};`)
      // What is far under water is not drawn: the sheet is thin by the shore, and it would show through as a ghost. A corner that is no number drops its triangle.
      .replace('#include <project_vertex>',`#include <project_vertex>\nif ( ( modelMatrix * vec4( transformed, 1.0 ) ).y < uSea.x ) gl_Position = vec4( uSea.y );`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uWet;\n'+PARS)
      .replace('#include <map_fragment>',/* glsl */`
      {
        vec4 sheet = texture2D( map, vMapUv );
        gHeat = sheet.a;
        gDull = texture2D( roughnessMap, vRoughnessMapUv ).a;
        gFine = texture2D( uGrain, vMapUv * uTiles ) - .5;
        gBroad = texture2D( uGrain, vMapUv * uTiles * .19 + .37 ) - .5;
        // stone is gritty, hide less so, what is wet not at all
        gGrit = smoothstep( .2, .42, gDull ) * mix( .5, 1.0, smoothstep( .6, .85, gDull ) );
        diffuseColor.rgb *= sheet.rgb * 1.9 * ( 1.0 + gGrit * ( gFine.b * .9 + gBroad.b * .55 ) );
      }
      gScorch = 0.0; gWound = 0.0;
      ${still?'':`for ( int i = 0; i < ${SCARS}; i ++ ) {
        if ( uScarLook[ i ].x <= 0.0 ) continue;
        vec3 q = vBind - uScar[ i ].xyz;
        float n = length( q ) / uScar[ i ].w * ( 1.0 + .3 * sin( q.x * 3.1 + q.y * 2.3 ) * sin( q.y * 2.7 - q.z * 3.7 ) ) + gBroad.b * .5 + gFine.b * .2;
        gScorch = max( gScorch, ( 1.0 - smoothstep( .3, 1.0, n ) ) * uScarLook[ i ].x );
        gWound = max( gWound, ( 1.0 - smoothstep( .0, .55, n ) ) * uScarLook[ i ].y );
      }
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( .16, .14, .13 ), gScorch );`}`)
      .replace('#include <roughnessmap_fragment>',/* glsl */`
      float roughnessFactor = roughness * clamp( gDull - gGrit * gFine.b * .35, .04, 1.0 );
      roughnessFactor = mix( roughnessFactor, 1.0, gScorch * .6 ) * ( 1.0 - .45 * uWet );`)
      .replace('#include <normal_fragment_maps>',/* glsl */`
      {
        vec2 lie = texture2D( normalMap, vNormalMapUv ).ra * 2.0 - 1.0;
        float up = sqrt( max( .04, 1.0 - dot( lie, lie ) ) );
        normal = normalize( tbn * vec3( lie + gGrit * ( gFine.rg * .95 + gBroad.rg * .6 ), up ) );
      }`)
      .replace('#include <emissivemap_fragment>',/* glsl */`
      {
        float burn = uEmber.x * ( .86 + .14 * sin( uEmber.z * 1.1 + vBind.y * .35 + vBind.x * .5 ) ), shed = 0.0, bare = 0.0;
        ${still?'burn *= .6;':`vec3 face = normalize( cross( dFdx( vBind ), dFdy( vBind ) ) );
        for ( int i = 0; i < 5; i ++ ) {
          float d = distance( vBind, uWeak[ i ].xyz ) / uWeak[ i ].w, near = 1.0 - smoothstep( .55, 1.15, d );
          burn = mix( burn, uOpen[ i ].x, near );
          bare = max( bare, near * uOpen[ i ].y );
          shed += uOpen[ i ].y * exp( - d * d * .5 ) * ( .12 + .88 * max( 0.0, dot( face, normalize( uWeak[ i ].xyz + uWay[ i ] - vBind ) ) ) );
        }
        // breath on its way up: chest, throat, mouth
        burn += max( 0.0, uEmber.y ) * smoothstep( 11.0, 3.0, distance( vBind, vec3( ${glsl(gullet)} ) ) ) * 2.6;`}
        // the rim of the molten part lies where the heat passes one half; a slow cloud gnaws at it and lets crusts drift over it
        float churn = texture2D( uGrain, vMapUv * uTiles * .33 + uEmber.z * vec2( .010, - .007 ) ).a - .5;
        float heat = max( gHeat + bare * .22 * smoothstep( .1, .4, gHeat ), gWound * .9 );
        float f = heat + ( churn * .5 + gFine.b * .28 ) * smoothstep( .04, .3, heat ), w = fwidth( f ) * .8 + .015;
        float pool = smoothstep( .5 - w, .58 + w, f ), core = smoothstep( .58, 1.0, f );
        float crust = smoothstep( .06, .46, churn - gBroad.b * .6 + gFine.b * .5 ) * ( 1.0 - core * .45 );
        float h = ( pool * ( .55 + .65 * core ) * ( 1.0 - .85 * crust ) + smoothstep( .12, .6, heat ) * .10 ) * ( burn + gWound );
        ${still?'':`vec3 eye = vec3( abs( vBind.x ), vBind.yz ) - vec3( ${glsl(eye.slice(0,3))} );
        if ( dot( eye, eye ) < ${eye[3].toFixed(3)} ) h = gHeat * ( .5 + burn );`}
        diffuseColor.rgb *= 1.0 - .8 * pool;
        totalEmissiveRadiance = emberOf( h ) * mix( 5.2, 1.5, uEmber.w );
        ${still?'':`// an open place lights the stone about it
        totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, .27, .04 ) * shed * mix( 6.0, 2.0, uEmber.w );
        // by night the streets light it from below, warm at the feet and fading to the crown
        float under = .55 - .45 * inverseTransformDirection( normal, viewMatrix ).y;
        totalEmissiveRadiance += diffuseColor.rgb * mix( vec3( 1.0, .7, .45 ), vec3( .52, .54, .66 ), smoothstep( 4.0, 46.0, vBind.y ) ) * under * exp( - max( 0.0, vBind.y ) / 48.0 ) * uEmber.w * .21;
        // a light of its own for the game to ask for: the sky on its edges, and a soft one on the face, so that a shaded street does not black it out
        if ( uFill > 0.0 ) {
          float edge = 1.0 - max( 0.0, dot( normal, normalize( vViewPosition ) ) ), rim = edge * edge * edge, face = smoothstep( ${glsl(face.slice(0,2))}, vBind.y ) * smoothstep( ${glsl(face.slice(2))}, vBind.z );
          totalEmissiveRadiance += diffuseColor.rgb * uFill * ( vec3( .80, .86, 1.0 ) * rim * 2.6 + vec3( 1.0, .95, .88 ) * ( .22 + .78 * face ) * ( 1.0 - edge * .6 ) * .9 ) * mix( 1.0, .4, uEmber.w );
          if ( dot( eye, eye ) < ${eye[3].toFixed(3)} ) totalEmissiveRadiance *= 1.0 + uFill;
        }`}
      }`);
  };
  material.customProgramCacheKey=()=>'creature'+(still?'.still':'')+SCARS+(kind.file ?? '');
  material.userData.uniforms=uniforms;
  return material;
}

/** Each frame: how dark it is outside decides how bright an ember has to be to be seen. */
export function tickMaterial(uniforms,time,ember,stream) {uniforms.uEmber.value.set(ember,stream,time,env.uNight.value);}
