// Global shader changes, applied once before any material compiles:
//  - one sun drawn through three texel-stable shadow cascades
//  - haze in linear light whose colour follows the sky in that direction
import {ShaderChunk} from 'three';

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

const CASCADE_PARS=/* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
  // Fixed 3x3 tent over hardware-filtered taps: no per-pixel noise, so nothing crawls.
  float steadyShadow( sampler2DShadow map, vec2 size, float bias, vec4 coord ) {
    vec3 p = coord.xyz / coord.w;
    p.z += bias;
    if ( p.z > 1.0 ) return 1.0;
    vec2 t = 1.0 / size;
    float s = 0.0;
    s += texture( map, vec3( p.xy + t * vec2( -.95, -.95 ), p.z ) ) + texture( map, vec3( p.xy + t * vec2( .95, -.95 ), p.z ) );
    s += texture( map, vec3( p.xy + t * vec2( -.95, .95 ), p.z ) ) + texture( map, vec3( p.xy + t * vec2( .95, .95 ), p.z ) );
    s += 2.0 * texture( map, p );
    return s / 6.0;
  }
  float cascadeInset( vec4 c ) {
    vec2 q = abs( c.xy / c.w * 2.0 - 1.0 );
    return max( q.x, q.y );
  }
  float cascadedShadow() {
    float a = cascadeInset( vDirectionalShadowCoord[ 0 ] );
    float b = cascadeInset( vDirectionalShadowCoord[ 1 ] );
    float c = cascadeInset( vDirectionalShadowCoord[ 2 ] );
    float near = smoothstep( .80, .97, a ), mid = smoothstep( .82, .97, b ), far = smoothstep( .72, .97, c );
    float s0 = 1.0, s1 = 1.0, s2 = 1.0;
    if ( near < 1.0 ) s0 = steadyShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ] );
    if ( near > 0.0 && mid < 1.0 ) s1 = steadyShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] );
    if ( near > 0.0 && mid > 0.0 && far < 1.0 ) s2 = steadyShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, directionalLightShadows[ 2 ].shadowBias, vDirectionalShadowCoord[ 2 ] );
    return mix( s0, mix( s1, mix( s2, 1.0, far ), mid ), near );
  }
#endif
`;

/**
 * Haze colours are per frame, not compiled in: fogColor is the horizon away from the sun, and the
 * ambient light uniform, which lights nothing here, carries the horizon toward it.
 */
export function installChunks() {
  if (ShaderChunk.userInstalled) return;
  ShaderChunk.userInstalled=true;
  const lights=ShaderChunk.lights_fragment_begin,start=lights.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const end=lights.indexOf('#pragma unroll_loop_end',start);
  const close=lights.indexOf('#endif',end)+6;
  ShaderChunk.lights_fragment_begin=lights.slice(0,start)+CASCADES+lights.slice(close);
  ShaderChunk.shadowmap_pars_fragment+=CASCADE_PARS;

  // Ambient diffuse comes from one spherical-harmonics probe; the environment map
  // is only for reflections. Cheaper, smooth, and identical for every material.
  ShaderChunk.lights_fragment_begin=ShaderChunk.lights_fragment_begin.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );','vec3 irradiance = vec3( 0.0 );');
  ShaderChunk.lights_pars_begin+='\n#define HAS_SUN\n';
  ShaderChunk.lights_fragment_maps=ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','');

  ShaderChunk.fog_pars_vertex='\n#ifdef USE_FOG\n varying vec3 vHaze;\n#endif\n';
  ShaderChunk.fog_vertex='\n#ifdef USE_FOG\n vHaze = mvPosition.xyz;\n#endif\n';
  ShaderChunk.fog_pars_fragment=/* glsl */`
#ifdef USE_FOG
  varying vec3 vHaze;
  uniform vec3 fogColor;
  uniform float fogDensity;
  vec3 hazeOver( vec3 colour, vec3 toward, vec2 sun ) {
    float d = length( vHaze );
    vec3 dir = ( vec4( vHaze / max( d, 1e-4 ), 0.0 ) * viewMatrix ).xyz;
    // Extinction thins with height above the viewer, so flights look out over it.
    float climb = dir.y * d;
    float thick = fogDensity * d * ( abs( climb ) < 1.0 ? 1.0 : ( 1.0 - exp( -climb / 420.0 ) ) * 420.0 / climb );
    float amount = 1.0 - exp( -max( 0.0, thick ) );
    float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
    vec3 haze = mix( fogColor, toward, facing * facing );
    // Distance takes blue first, then pales.
    return mix( colour, haze * mix( vec3( .74, .86, 1.0 ), vec3( 1.0 ), amount ), amount );
  }
#endif
`;
  ShaderChunk.fog_fragment='';
  ShaderChunk.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, ( vec4( directionalLights[ 0 ].direction, 0.0 ) * viewMatrix ).xz );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`;
}
