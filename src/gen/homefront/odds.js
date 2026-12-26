// How often a home shows each thing on its street side, by the years it was built in and the part of the country. Set by
// eye from about 45 fronts that could be read in open street photographs of streets drawn at random over the country (never in the game
// themselves): dishes on 4, awnings on 3. That few give the order of things and not the second figure; the rest is judgement. Flags were
// counted again on 146 more homes in 18 states and hung on 2 of them.
// Rows: before 1940, 1940 to 59, 1960 to 79, 1980 to 99, 2000 on.
import {hashPoint,rng} from '../../core/rng.js';

export const AGES=[1940,1960,1980,2000];
export const ageOf=year=>{const k=AGES.findIndex(y=>(year ?? 1975)<y);return k<0?4:k;};
export const ODDS={
  //         -1940 40-59 60-79 80-99 2000-
  flag:     [.036, .036, .036, .038, .038],   // half the fronts have a place for one: about 2 homes in 100
  chairs:   [.42, .26, .16, .15, .2],    // of homes with a porch deep enough to sit on
  swing:    [.1,  .05, .02, .03, .04],   // of homes with a wide porch
  pots:     [.34, .28, .24, .27, .3],
  basket:   [.16, .1,  .07, .07, .08],   // of homes with a porch roof
  letters:  [.62, .4,  .12, .04, .02],
  aircon:   [.34, .24, .1,  .02, .01],   // a front window with a unit in it, where summers are short
  dish:     [.1,  .1,  .09, .06, .03],
  hose:     [.1,  .13, .13, .1,  .08],
  bike:     [.05, .05, .05, .05, .05],
  trike:    [.04, .05, .05, .06, .07],
  lamp:     [.03, .07, .1,  .09, .05],
  awning:   [.13, .16, .05, .01, 0],
  wreath:   [.1,  .1,  .1,  .12, .12],
};
const REGION={
  flag:g=>g==='california' || g==='desert'?.6:1,
  letters:g=>g==='northeast'?1.25:g==='midwest'?1.1:g==='california'?.8:.6,
  aircon:g=>g==='northeast'?1.35:g==='midwest'?.7:g==='northwest'?.35:g==='california'?.35:.45,
  awning:g=>g==='northeast'?1.3:g==='midwest'?1:g==='south'?.8:g==='florida'?.9:.3,
  swing:g=>g==='south'?2.2:g==='texas' || g==='midwest'?1:.4,
  basket:g=>g==='desert'?.3:g==='california'?.6:1,
  lamp:g=>g==='northeast'?1.7:g==='midwest' || g==='south'?1:.4,
};
/**
 * What one home has: {flag, chairs, ...} true or false, and `random` for the choices after it. Some homes show half a dozen things and
 * many show none, so one draw a house (how lived-in its front is) stands behind all of them.
 */
export function drawHome({seed,year,group,poor=1}) {
  const random=rng(hashPoint(seed,seed>>>7,4177)),age=ageOf(year),lived=.25+1.5*random()**.9,out={random,age,lived};
  for (const [name,row] of Object.entries(ODDS)) out[name]=random()<row[age]*(REGION[name]?.(group) ?? 1)*lived*(name==='aircon' || name==='dish'?poor:1);
  return out;
}
