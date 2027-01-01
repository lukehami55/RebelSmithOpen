// What asphalt gives back of the light that falls on it, as published measurements have it (release 21). Each of the two parts can be
// taken back to what it was: ?roadlook=islands,wear,oldroad,oldnight (tile workers and kept tiles hear of it as well).
import {roadLook} from './roadlook.js';
/** part: road, night. */
export const measured=part=>!roadLook(`old${part}`);
/**
 * Asphalt by its level (gen/roads/pavement.js), 0..1. Solar albedo is .04 to .05 new, .12 over five years old, .10 to .20 aged (Berkeley Lab,
 * LBNL-49283); the eye gets less of it than the sun's heat: .72 on old road asphalt (USGS spectral library, GDS376), so .05 to .14. Within that
 * the line is set by pictures: over 1,583 streets of twelve towns the road gives back .21 / .24 / .28 of what its paint does (quarter, middle,
 * quarter), on 14 photographed roads .21 / .24 / .29. Before it was .41 in the middle, as light as worn concrete.
 */
export const ASPHALT=[.065,.095];
/**
 * Under lamps asphalt is seen along the ground, and what it throws that way is far more than it scatters by day: the lighting tables
 * (FHWA-HRT-14-051, after IES RP-8) count .067 to .075 cd/m2 for each lux on it, as a matt surface of .21 to .235 would give, and .10 on concrete,
 * which is what ours has anyway. So lamps and headlights find asphalt this much lighter than the day does. From above it is less; it is left
 * at that, for a road under lamps was as light before.
 */
export const LIT=2.1,LIT_TOP=.365;
/** The line of GLSL that tells render/chunks.js so, up to .365, which is also the palest road of before: snow, gravel, slabs and paint keep their own. when: for which pixels. */
export const lampGain=(when='')=>{
  if (!measured('road') || !measured('night')) return '';
  const gain=`clamp(${LIT_TOP}/max(1e-4,max(LAMP_DIFFUSE.r,LAMP_DIFFUSE.g)),1.,${LIT})`;
  return `#define LAMP_GAIN ${when?`(${when}?${gain}:1.)`:gain}\n`;
};
