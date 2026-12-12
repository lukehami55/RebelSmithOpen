// The balls the launcher may choose. Sizes and masses are regulation; metres, kilograms, seconds.
//   ground   a ball struck off the floor; false: released from the hand
//   cd(v)    drag on the frontal area           bounce  share of its speed a hard floor gives back; give: how little soft ground matters
//   grip     how firmly a landing takes hold    roll    rolling resistance relative to a ball
export const PROJECTILES={
  golf:{id:'golf',name:'Golf Ball',ground:true,radius:.02135,mass:.0459,area:Math.PI*.02135**2,bounce:.88,grip:.46,roll:1,spin:'back',color:'#ffffff'},
  frisbee:{id:'frisbee',name:'Frisbee',ground:false,release:1.15,radius:.03,width:.135,mass:.175,area:.0568,bounce:.16,grip:.62,roll:3.4,disc:true,color:'#ff6a13'},
  football:{id:'football',name:'Football',ground:false,release:1.85,radius:.085,length:.28,mass:.411,area:Math.PI*.085**2,cd:()=>.16,bounce:.7,give:.35,grip:.5,roll:4,oval:true,color:'#7a3d1d'},
  // Drag falls as the flow round a football goes turbulent, near 12 m/s.
  soccer:{id:'soccer',name:'Soccer Ball',ground:true,radius:.11,mass:.43,area:Math.PI*.11**2,cd:v=>.22+.24/(1+Math.exp((v-11.5)/1.4)),bounce:.86,give:.25,grip:.4,roll:.5,color:'#f2f2f0'},
};
export const DEFAULT_PROJECTILE='golf';

/** Golf Ball, golf-ball, GOLF: the launcher's own names and the ids both find their ball. Anything else is the golf ball. */
export function projectileFrom(value) {
  const key=String(value ?? '').toLowerCase().replace(/[^a-z]/g,'');
  const id=[key,key.replace(/ball$/,'')].find(k=>Object.hasOwn(PROJECTILES,k));
  return PROJECTILES[id ?? DEFAULT_PROJECTILE];
}

/** Ground a ball meets: bounce and grip scale a landing; dig is what soft turf takes from its pace;
 *  drag is the rolling deceleration of a plain ball, m/s2. */
const GROUND={
  hard:{bounce:1,grip:.75,drag:.55,dig:0},
  wood:{bounce:.8,grip:.8,drag:.9,dig:0},
  court:{bounce:.95,grip:.9,drag:.8,dig:0},
  green:{bounce:.4,grip:.95,drag:.5,dig:0.22},
  fairway:{bounce:.44,grip:1,drag:2,dig:0.26},
  turf:{bounce:.4,grip:1.05,drag:2.6,dig:0.3},
  rough:{bounce:.28,grip:1.2,drag:3.4,dig:0.5},
  woods:{bounce:.24,grip:1.2,drag:4,dig:0.45},
  dirt:{bounce:.5,grip:.95,drag:1.3,dig:0.15},
  gravel:{bounce:.4,grip:1.1,drag:2.6,dig:0.3},
  sand:{bounce:.06,grip:1.7,drag:7,dig:1.2},
};
const NAMES={road:'hard',parking:'hard',driveway:'hard',sidewalk:'hard',curb:'hard',concrete:'hard',building:'hard',path:'hard',deck:'wood',ballast:'gravel',gravel:'gravel',sand:'sand',dirt:'dirt',grass:'turf',recSurface:'court',wall:'hard'};
// Pattern codes of made surfaces (recreation/palette.js) that play differently from what they are underfoot.
const FINISH={9:'sand',15:'fairway',16:'green',17:'fairway',18:'rough'};
// Classes of the grass kit: 1 lawn, 2 rough, 3 woodland, 4 desert, 5 crop, 6 dry turf, 7 uncut, 8 edge, 0 bare.
const COVER={0:'dirt',1:'turf',2:'rough',3:'woods',4:'gravel',5:'rough',6:'turf',7:'rough',8:'turf'};
export function groundOf(surface,finish,cover) {
  const name=FINISH[Math.round(finish ?? -1)] ?? (surface==='ground'?COVER[cover] ?? 'turf':NAMES[surface] ?? 'turf');
  return {name,...GROUND[name]};
}
