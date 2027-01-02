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
 * Seen along the ground under lamps asphalt throws back far more than it scatters by day (the lighting tables, FHWA-HRT-14-051 after IES RP-8,
 * count as much as a matt surface of .21 to .235 would give). How much more is set by what was there: the light of lamps and headlights finds
 * the road as it was before its day tone was mended, neither brighter nor darker, from the newest to the palest. One gain for all roads (2.1)
 * made the dark ones 1.75 times as bright as before, and a car's pool on an unlit street a hard white patch. Whoever lays asphalt says in
 * tarLit how much paler it was; what lies on it that is pale itself (snow, slabs, paint) keeps its own, up to LIT_TOP, the palest road of before.
 */
export const LIT_TOP=.365;
export const lampGain=()=>measured('road') && measured('night')?`float tarLit=1.;\n#define LAMP_GAIN min(tarLit,max(1.,${LIT_TOP}/max(1e-4,max(LAMP_DIFFUSE.r,LAMP_DIFFUSE.g))))\n`:'';
/** GLSL: a surface that gives back `now` by day is under lamps what gave back `was`. */
export const lit=(was,now)=>measured('road') && measured('night')?`tarLit=(${was})/(${now});`:'';
