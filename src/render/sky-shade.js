/**
 * Haze colours are per frame, not compiled in: fogColor is the horizon away from the sun, the ambient light uniform, which
 * lights nothing here, carries the horizon toward it, and two strengthless lights carry the sky a little above both. The sun's
 * own bearing rides along: after sunset the light in the scene is the moon's, and the glow must stay in the west.
 */
/**
 * ?look=shade: where part of the sky is hidden the light falls off faster than ours does. Traced beside the game (x-look/ladder, vis.py): a wall under
 * a grey sky gets .2 of the light on open ground, ours .4; ground at .5 should have .4; crowns at .35, .2. One curve of the light that is there fits all three,
 * and the open ground keeps what it has. Inside crowns, where leaf hides leaf, it falls further (a third of ours in a sunny wood). It reads nothing: three products and a smoothstep.
 */
export const SHADE=/* glsl */`
#if defined( USE_LIGHT_PROBES ) && defined( RE_IndirectDiffuse ) && ! defined( SHADED )
#define SHADED
{
  float open = dot( shGetIrradianceAt( vec3( 0.0, 1.0, 0.0 ), lightProbe ), vec3( .2126, .7152, .0722 ) ) * RECIPROCAL_PI;
  float here = dot( reflectedLight.indirectDiffuse, vec3( .2126, .7152, .0722 ) ) / max( dot( material.diffuseColor, vec3( .2126, .7152, .0722 ) ), 1e-3 );
  #ifdef SHADE_CROWN
    float hidden = mix( .36, 1.0, smoothstep( .2, 1.1, here / max( open, 1e-4 ) ) );
  #else
    float hidden = mix( .54, 1.0, smoothstep( .25, .88, here / max( open, 1e-4 ) ) );
  #endif
  reflectedLight.indirectDiffuse *= hidden; reflectedLight.indirectSpecular *= mix( hidden, 1.0, .5 );
}
#endif
`;
