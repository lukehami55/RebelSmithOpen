// Global shader changes, applied once before any material compiles:
//  - one sun drawn through three texel-stable shadow cascades
//  - haze in linear light whose colour follows the sky in that direction
//  - lamps after dark, read from one map (light-field.js)
import {ShaderChunk} from 'three';
import {filmGLSL} from './camera-look.js';
import {look} from '../core/look.js';
import {BOUNCE} from './bounce-field.js';
import {LAMP_LIGHT} from './light-field.js';
import {SEASON_APPLY,SEASON_PARS} from './season-shade.js';
import {HANG,HANGS,OVERLAP,WINDOW} from './sun.js';
import {SHADE} from './sky-shade.js';

// Near-ground aerosols pick out successive blocks and tree lines. Keep
// the extra optical depth bounded at long range, and share the expression
// between the impostors and the detailed geometry during their handoff.
// Dry haze scatters blue out first; the drops of rain and mist are far too big to care, and grey everything alike.
const DROPS='mix( vec3( .76, .98, 1.32 ), vec3( 1.0 ), smoothstep( .0003, .0013, fogDensity ) )';
// Air thins with height over the lower of the two ends of a look: up from a street or straight down from a drone it is the same air.
const THICK='fogDensity * d * ( abs( climb ) < 1.0 ? 1.0 : ( 1.0 - exp( -abs( climb ) / 620.0 ) ) * 620.0 / abs( climb ) )';
// Haze throws most light onward and little back: seen from above, with the light behind one, it is far darker than at the horizon.
const FROM_ABOVE='mix( 1.0, .42, smoothstep( .03, .55, -dir.y ) )';
const STREET_AIR=/* glsl */`
  // Forward scattering through the warm layer at sunrise and sunset.
  // The horizon chroma follows the weather and fades away under cloud.
  float warmth = smoothstep(.18,.98,toward.r-toward.b);
  float scatter = max(0.,dot(dir.xz,sun));
  scatter *= scatter;
  scatter *= scatter;
  // On a clean day a street's length of air is nothing: trees at two hundred metres are as dark as the near ones.
  float air = mix( .4, 1.77, smoothstep( .0001, .00017, fogDensity ) ) + 5.3 * warmth * scatter * scatter;
  thick += min(fogDensity,.00016) * d * air / (1. + .0036*d + .014*abs(climb));
`;

const CASCADES=/* glsl */`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  {
    DirectionalLight directionalLight = directionalLights[ 0 ];
    getDirectionalLightInfo( directionalLight, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
      if ( receiveShadow ) directLight.color *= cascadedShadow();
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif
`;

/**
 * ?look=flecks: a chink in a crown ten to twenty metres up throws a picture of the sun, ten to twenty centimetres wide. So what hangs above is asked of
 * the coarser map over a disc of that width, wider the higher it hangs, and of the finest one only where an edge is crisp.
 */
const TALL=7,TALLER=(HANGS[1]*TALL/(HANG-OVERLAP)).toFixed(6);
const SUN_DISC=`float sharp = steadyShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, high );
      // One look at the coarser map first: where neither map has anything overhead there is no edge near, and nothing more to read.
      vec4 wide = vDirectionalShadowCoord[ 1 ];
      wide.z -= ${HANGS[1].toFixed(6)} * wide.w;
      vec3 w = wide.xyz / wide.w;
      w.z += directionalLightShadows[ 1 ].shadowBias;
      if ( sharp < 1.0 || textureLod( directionalShadowMap[ 1 ], w, 0.0 ) < 1.0 ) {
        vec2 t = 1.0 / directionalLightShadows[ 1 ].shadowMapSize;
        // Does more than TALL metres up the ray hang something hereabouts? Asked a step and a half away on three sides, or every chink would say no.
        float tall = 0.0;
        ${[0,1,2].map(i=>`tall += 1.0 - textureLod( directionalShadowMap[ 1 ], vec3( w.xy + t * vec2( ${(Math.cos(i*2.0944+.4)*17).toFixed(1)}, ${(Math.sin(i*2.0944+.4)*17).toFixed(1)} ), w.z - ${TALLER} ), 0.0 );`).join('\n        ')}
        tall = min( 1.0, tall * .6 );
        // The light from up there has come a long way: every chink throws a round and fainter picture of the sun. The coarser map's own filter closes the
        // gaps between the looks; between those of the finer one the smallest chinks stood as dots.
        t *= mix( .8, 2.15, tall );
        float disc = 0.0;
        ${[...Array(12)].map((_,i)=>{const a=i*2.39996,r=Math.sqrt((i+.5)/12)*1.02;return `disc += textureLod( directionalShadowMap[ 1 ], vec3( w.xy + t * vec2( ${(Math.cos(a)*r).toFixed(3)}, ${(Math.sin(a)*r).toFixed(3)} ), w.z ), 0.0 );`;}).join('\n        ')}
        s0 = mix( disc / 12.0, sharp, .3 - .28 * tall ) * ( 1.0 - clamp( sharp - s0, 0.0, 1.0 ) );
      }`;
const FINEST='steadyShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ] )';
const CASCADE_PARS=/* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
  // Fixed 3x3 tent over hardware-filtered taps: no per-pixel noise, so nothing crawls. The maps have no mip levels: taps at level 0 read
  // the same, and with no screen derivative in them the branches below are real (only the maps a pixel needs are read).
  float steadyShadow( sampler2DShadow map, vec2 size, float bias, vec4 coord ) {
    vec3 p = coord.xyz / coord.w;
    p.z += bias;
    if ( p.z > 1.0 ) return 1.0;
    vec2 t = 1.0 / size;
    float s = 0.0;
    s += textureLod( map, vec3( p.xy + t * vec2( -.95, -.95 ), p.z ), 0.0 ) + textureLod( map, vec3( p.xy + t * vec2( .95, -.95 ), p.z ), 0.0 );
    s += textureLod( map, vec3( p.xy + t * vec2( -.95, .95 ), p.z ), 0.0 ) + textureLod( map, vec3( p.xy + t * vec2( .95, .95 ), p.z ), 0.0 );
    s += 2.0 * textureLod( map, p, 0.0 );
    return s / 6.0;
  }
  float cascadeInset( vec4 c ) {
    vec2 q = abs( c.xy / c.w * 2.0 - 1.0 );
    return max( q.x, q.y );
  }
  float cascadedShadow() {
    float a = cascadeInset( vDirectionalShadowCoord[ 0 ] );
    vec2 offset = vec2( directionalLightShadows[ 1 ].shadowRadius, directionalLightShadows[ 2 ].shadowRadius ) - 1.0;
    vec4 middle = vDirectionalShadowCoord[ 1 ];
    middle.xy -= offset * ( .5 * middle.w );
    float b = cascadeInset( middle );
    float c = cascadeInset( vDirectionalShadowCoord[ 2 ] );
    // At most 1/32 off centre. Keep the filter inside the map and
    // the entire .79 inner square (caster-change.js) at full strength.
    float near = smoothstep( .80, .97, a ), mid = smoothstep( .825, .96, b ), far = smoothstep( .72, .97, c );
    // Past a map's depth (away from the sun: sun.js keeps it one box deep) the next map answers.
    near = max( near, smoothstep( .955, .995, vDirectionalShadowCoord[ 0 ].z / vDirectionalShadowCoord[ 0 ].w ) );
    mid = max( mid, smoothstep( .955, .995, vDirectionalShadowCoord[ 1 ].z / vDirectionalShadowCoord[ 1 ].w ) );
    float s0 = 1.0, s1 = 1.0, s2 = 1.0;
    ${look.has('flecks')?`if ( near < 1.0 ) s0 = ${FINEST};`:''}
    // The sun is half a degree wide: a kerb's shadow has a sharp edge, a crown's or an eave's a soft one. What hangs well above is
    // asked of the coarser map, whose own filter is as wide as that edge; the finer one says what stands close.
    if ( near < 1.0 ) {
      vec4 high = vDirectionalShadowCoord[ 0 ]${look.has('flecks')?'':', wide = vDirectionalShadowCoord[ 1 ]'};
      high.z -= ${HANGS[0].toFixed(6)} * high.w;
      // Where the player's own shadow falls the finer map answers for all of him (sun.js, which sends his place and the depth of the top of him).
      vec2 figure = ( high.xy / high.w - vec2( directionalLightShadows[ 0 ].shadowRadius, directionalLightShadows[ 1 ].shadowIntensity ) ) * vec2( ${WINDOW.map(q=>q.toFixed(1)).join(', ')} );
      if ( dot( figure, figure ) < 1.0 ) high.z = min( high.z, directionalLightShadows[ 2 ].shadowIntensity * high.w );
      ${look.has('flecks')?SUN_DISC:`wide.z -= ${HANGS[1].toFixed(6)} * wide.w;
      s0 = steadyShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, wide );
      // Where what hangs high hides the sun altogether the finer map has nothing to add; where nothing at all is in the way nothing is above
      // HANG either: in full sun it is not asked a second time.
      if ( s0 > 0.0 ) {
        float fine = ${FINEST};
        if ( fine < 1.0 ) s0 *= 1.0 - clamp( steadyShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, high ) - fine, 0.0, 1.0 );
      }`}
    }
    if ( near > 0.0 && mid < 1.0 ) s1 = steadyShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] );
    if ( near > 0.0 && mid > 0.0 && far < 1.0 ) s2 = steadyShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, directionalLightShadows[ 2 ].shadowBias, vDirectionalShadowCoord[ 2 ] );
    return mix( s0, mix( s1, mix( s2, 1.0, far ), mid ), near );
  }
#endif
`;

/**
 * The area lights carry values in their colour and are no lights (light-field.js). three would also turn the place and the two half sides
 * of all ten into the eye's own space, anew with every turn of the head, and send them to each program: two thousand calls a frame for
 * numbers nothing reads. What is not declared is not sent.
 */
const CARRIER='struct RectAreaLight { vec3 color; };';
/** three's own words changed; a new three whose words are others is told at once, not by a black picture. */
function reword(chunk,from,to) {
  if (!from.test(ShaderChunk[chunk])) throw new Error(`three's ${chunk} is not as expected`);
  ShaderChunk[chunk]=ShaderChunk[chunk].replace(from,()=>to);
}

/**
 * The haze below (hazeOver) worked out per vertex, for a material whose faces are small against the air between them and the eye
 * (tree impostor quads): it is all but linear across one, so the picture is the same to a level or two and a pixel pays one multiply-add.
 * HAZE_VERTEX_PARS after the vertex shader's declarations, HAZE_VERTEX after <fog_vertex>, HAZE_FRAGMENT_PARS in place of <fog_pars_fragment>.
 */
export const HAZE_VERTEX_PARS=/* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  #if NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    uniform vec3 ambientLightColor;
    ${CARRIER}
    uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
  #endif
#endif
`;
export const HAZE_VERTEX=/* glsl */`
#ifdef USE_FOG
{
  #if NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    vec3 toward = ambientLightColor, highAway = rectAreaLights[ 0 ].color, highToward = rectAreaLights[ 1 ].color;
    vec2 sun = vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) );
  #else
    vec3 toward = fogColor, highAway = fogColor, highToward = fogColor;
    vec2 sun = vec2( 1.0, 0.0 );
  #endif
  float d = length( mvPosition.xyz );
  vec3 dir = ( vec4( mvPosition.xyz / max( d, 1e-4 ), 0.0 ) * viewMatrix ).xyz;
  float climb = dir.y * d;
  float thick = ${THICK};
  ${STREET_AIR}
  vec3 through = exp( -max( 0.0, thick ) * ${DROPS} ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
  float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
  facing *= facing;
  vHazeKeep = through;
  vHazeAdd = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) ) * ( 1.0 - through ) * ${FROM_ABOVE};
}
#endif
`;
export const HAZE_FRAGMENT_PARS=/* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) { return colour * vHazeKeep + vHazeAdd; }
#endif
`;

export function installChunks() {
  if (ShaderChunk.userInstalled) return;
  ShaderChunk.userInstalled=true;
  const lights=ShaderChunk.lights_fragment_begin,start=lights.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const end=lights.indexOf('#pragma unroll_loop_end',start);
  const close=lights.indexOf('#endif',end)+6;
  ShaderChunk.lights_fragment_begin=lights.slice(0,start)+CASCADES+lights.slice(close);
  ShaderChunk.shadowmap_pars_fragment+=CASCADE_PARS;

  reword('lights_pars_begin',/struct RectAreaLight \{[^}]*\};/,CARRIER);
  // The one function that reads the rest of such a light; its caller goes below.
  reword('lights_physical_pars_fragment',/#if NUM_RECT_AREA_LIGHTS > 0(?=\s+void RE_Direct_RectArea_Physical)/,'#if 0');

  // Ambient diffuse comes from one spherical-harmonics probe; the environment map
  // is only for reflections. Cheaper, smooth, and identical for every material.
  ShaderChunk.lights_fragment_begin=ShaderChunk.lights_fragment_begin.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );','vec3 irradiance = vec3( 0.0 );')
    .replace('irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );',`irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
		#if NUM_RECT_AREA_LIGHTS > 9
			irradiance = streetLight( irradiance, geometryPosition, geometryNormal );
		#endif`);
  ShaderChunk.lights_pars_begin+=`\n#define HAS_SUN\n${LAMP_LIGHT}${BOUNCE}${SEASON_PARS}`;
  ShaderChunk.lights_physical_fragment=SEASON_APPLY(true)+ShaderChunk.lights_physical_fragment;
  ShaderChunk.lights_lambert_fragment=SEASON_APPLY(false)+ShaderChunk.lights_lambert_fragment;
  ShaderChunk.lights_fragment_end='#if defined( SEASON ) && defined( SEASON_LIVE )\nreflectedLight.directDiffuse*=1.+snGlint;\n#endif\n'+ShaderChunk.lights_fragment_end;
  // Those lights are no lights: their loop gives way to the lamps.
  const area=ShaderChunk.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),after=ShaderChunk.lights_fragment_begin.indexOf('#if defined( RE_IndirectDiffuse )');
  ShaderChunk.lights_fragment_begin=ShaderChunk.lights_fragment_begin.slice(0,area)+`
#if NUM_RECT_AREA_LIGHTS > 3 && defined( RE_Direct )
  // Bare metal scatters no light of its own colour: lit by the whole of it, chrome shone like white paint under a lamp.
  #ifdef STANDARD
    #define LAMP_DIFFUSE material.diffuseContribution
  #else
    #define LAMP_DIFFUSE material.diffuseColor
  #endif
  if ( rectAreaLights[ 3 ].color.x > 0.0 ) reflectedLight.directDiffuse += lampLight( geometryPosition, geometryNormal, BRDF_Lambert( LAMP_DIFFUSE ) );
#endif
`+ShaderChunk.lights_fragment_begin.slice(after);
  ShaderChunk.lights_fragment_maps=ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')+`
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && NUM_RECT_AREA_LIGHTS > 9
  radiance = streetSeen( radiance, reflect( - geometryViewDir, geometryNormal ), material.roughness );
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = streetSeen( clearcoatRadiance, reflect( - geometryViewDir, geometryClearcoatNormal ), material.clearcoatRoughness );
  #endif
#endif
`;

  if (look.has('shade')) ShaderChunk.aomap_fragment+=SHADE;
  else if (look.has('deep')) ShaderChunk.aomap_fragment+=`\n#ifdef SHADE_CROWN${SHADE}#endif\n`;

  // The camera's own curve in place of ACES, in every tier alike (camera-look.js).
  {
    const from=ShaderChunk.tonemapping_pars_fragment.indexOf('vec3 ACESFilmicToneMapping('),to=ShaderChunk.tonemapping_pars_fragment.indexOf('\n}',from)+2;
    ShaderChunk.tonemapping_pars_fragment=ShaderChunk.tonemapping_pars_fragment.slice(0,from)+filmGLSL()+ShaderChunk.tonemapping_pars_fragment.slice(to);
  }

  ShaderChunk.fog_pars_vertex='\n#ifdef USE_FOG\n varying vec3 vHaze;\n#endif\n';
  ShaderChunk.fog_vertex='\n#ifdef USE_FOG\n vHaze = mvPosition.xyz;\n#endif\n';
  ShaderChunk.fog_pars_fragment=/* glsl */`
#ifdef USE_FOG
  varying vec3 vHaze;
  uniform vec3 fogColor;
  uniform float fogDensity;
  // Air takes blue out of what lies behind it and puts the light of the sky in that direction in its place: far hills
  // turn to the sky they stand before, never past it.
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) {
    float d = length( vHaze );
    vec3 dir = ( vec4( vHaze / max( d, 1e-4 ), 0.0 ) * viewMatrix ).xyz;
    float climb = dir.y * d;
    float thick = ${THICK};
    ${STREET_AIR}
    // Where the drawn country ends the air closes over it.
    vec3 through = exp( -max( 0.0, thick ) * ${DROPS} ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
    float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
    facing *= facing;
    vec3 haze = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) );
    return colour * through + haze * ( 1.0 - through ) * ${FROM_ABOVE};
  }
#endif
`;
  ShaderChunk.fog_fragment='';
  // One pixel that is no number (the root of something a hair below nothing) the glow would spread over half the screen, black.
  ShaderChunk.opaque_fragment=ShaderChunk.opaque_fragment.replace('vec4( outgoingLight,','vec4( clamp( outgoingLight, 0.0, 6e4 ),');
  ShaderChunk.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, rectAreaLights[ 0 ].color, rectAreaLights[ 1 ].color, vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) ) );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, fogColor, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`;
}
