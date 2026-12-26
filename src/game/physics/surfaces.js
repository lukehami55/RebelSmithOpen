// What each ground surface does to tyres, feet and sound.
//   grip   tyre friction relative to dry asphalt      drag  extra rolling deceleration, m/s2 per m/s up to 12 m/s
//   rough  suspension shake 0..1                      step  footstep family
const table={
  road:{grip:1,drag:0,rough:0,step:'hard',dust:0},
  parking:{grip:1,drag:0,rough:.02,step:'hard',dust:0},
  driveway:{grip:.98,drag:0,rough:.04,step:'hard',dust:0},
  curb:{grip:.95,drag:0,rough:.05,step:'hard',dust:0},
  sidewalk:{grip:.96,drag:0,rough:.05,step:'hard',dust:0},
  path:{grip:.86,drag:.02,rough:.12,step:'hard',dust:.1},
  deck:{grip:.9,drag:0,rough:.1,step:'wood',dust:0},
  gravel:{grip:.66,drag:.12,rough:.4,step:'gravel',dust:1},
  rock:{grip:.82,drag:.1,rough:.6,step:'hard',dust:.3},
  sand:{grip:.5,drag:.2,rough:.25,step:'gravel',dust:.8},
  dirt:{grip:.64,drag:.14,rough:.35,step:'gravel',dust:.9},
  ground:{grip:.6,drag:.28,rough:.35,step:'grass',dust:.35},
  grass:{grip:.6,drag:.28,rough:.35,step:'grass',dust:.3},
  water:{grip:.4,drag:.6,rough:.2,step:'water',dust:0},
  building:{grip:.95,drag:0,rough:0,step:'hard',dust:0},
  rubble:{grip:.58,drag:.3,rough:.85,step:'gravel',dust:.8},
  ice:{grip:.14,drag:0,rough:0,step:'hard',dust:0},
};
/** The season on the ground (set from env each frame by vehicle.js): snow lying 0..1, ice and pavement moisture 0..1. */
export const weather={snow:0,ice:0,wet:0};
/** Grip of a surface as the season leaves it: plowed pavement loses a little, open ground more, black ice the most. */
export function gripOf(name,wear=0) {
  const s=table[name] ?? table.ground,paved=s.grip>=.94;
  // Water affects exposed pavement. Snow already accounts for the covered
  // fraction. Polished wheel tracks lose slightly more grip when wet.
  const wet=paved?weather.wet*(1-weather.snow)*(.13+.04*wear):0;
  return s.grip*(1-(paved?.22:.3)*weather.snow-(paved?.18:.1)*weather.ice*weather.snow-wet);
}
export const surfaceOf=name=>table[name] ?? table.ground;
export const isPaved=name=>{const s=table[name];return !!s && s.grip>=.94;};
