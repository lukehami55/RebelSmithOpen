// The time of year. One number, the phase (0 = 1 January), becomes everything that changes with it here: snow, leaf, ice,
// the way of the sun. All of it lives in uniforms (environment.js) and in the colours of lights that shine on nothing
// (light-field.js), so a season turns as the hour does and nothing is made again.
import {env} from './environment.js';
import {carried} from './light-field.js';
import {bestDays,declination,monthOf,nameOf,phaseOf,yearOf} from './season-climate.js';
import {canShow,goFull} from './season-variants.js';

export {declination,phaseOf};
export const SUMMER=.54;
let year=yearOf(45,-93,260),at='',phase=SUMMER,best=null;
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** The snow of the year and what a passing weather has laid on top (weather.js): the ground is as white as the whiter of the two. */
let years={snow:0,snowBase:-9,snowSlope:0,hills:0,height:0},lies=0;
export function lie(k) {lies=k;settle();}
function settle() {
  const {snow,snowBase,snowSlope,hills,height}=years;
  let base=snowBase;
  if (lies>.002) {
    // The shaders know it as odds (season-shade.js snowOpen): turned back from how much is to lie.
    let a=0,b=1;
    for (let i=0;i<18;i++) {const m=(a+b)/2;if (m*m*(3-2*m)<Math.min(.995,lies)) a=m;else b=m;}
    const q=.2+.55*a;
    base=Math.max(snowBase,Math.log(q/(1-q)));
  }
  env.uSnow.value=Math.max(snow,lies);
  carried[4].setRGB(base,snowSlope,height);
  carried[6].r=Math.max(snow,hills,lies)>.002?1:0;
}

/** A new place: latitude, longitude and the height of its ground. */
export function placeSeason(lat,lon,height=0) {
  const key=`${lat.toFixed(2)},${lon.toFixed(2)},${Math.round(height/20)}`;
  env.place.lat=lat;env.place.lon=lon;
  if (key!==at) {at=key;year=yearOf(lat,lon,height);best=null;}
  return setSeason(phase);
}
export function setSeason(next) {
  phase=((next%1)+1)%1;
  const s=year.at(phase),m=monthOf(phase),c=year.climate;
  // Summer's shaders cannot draw this: the full ones, at once (loading, tools). A season picked in play asks seasonReady first (main.js).
  if (!canShow(s)) goFull();
  env.uAutumn.value=s.autumn;env.uLeaf.value=s.leaf;env.uIce.value=s.ice;
  env.uBloom.value=s.bloom;env.uDormant.value=s.dormant;env.uLitter.value=s.litter;
  env.uDay.value=s.since;
  env.uMoss.value=s.moss;env.uRest.value.set(...s.rest,s.parch);env.uTurf.value.set(s.lush,s.thirst);env.uWild.value.set(...s.wild,s.cured);env.uCrop.value.set(s.field.grown,s.field.ripe,s.field.stubble);
  Object.assign(env.season,{phase,month:m.index,label:`${m.name} ${m.day}`,name:nameOf(phase),tempC:s.tempC,height:c.height,rain:c.rain,snowDepth:s.snowDepth,ice:s.iceDepth,snowy:s.snow,warm:year.keep});
  years={snow:s.snow,snowBase:s.snowBase,snowSlope:s.snowSlope,hills:s.hills,height:c.height};
  env.season.lon=c.lon;
  env.season.thaw=s.wet;
  carried[5].g=s.autumn;carried[5].b=s.litter;
  carried[6].setRGB(0,s.snowLine,s.ice);
  settle();
  updateWetness();
  // Outdoor pools are covered while the water would be cold; ice in metres on still water.
  carried[7].setRGB(1-ramp(13,18,s.tempC),s.iceDepth,s.dormant);
  return s;
}
export const season=()=>phase;
/** {spring, autumn}: the phases of this place's best days, or null (season-climate.js). Worked out when first asked for. */
export const seasonBest=()=>best??=bestDays(year);
/** The season's thaw, a storm and the day's own shower (sky-kinds.js) can all wet the ground. None can erase another's share. */
export function updateWetness() {
  // What a shower left behind freezes, or lies under the snow, where there is any.
  const film=Math.max(env.weather.film,env.weather.damp*Math.max(0,1-2*env.uSnow.value));
  carried[5].r=env.uWet.value=env.season.thaw+(1-env.season.thaw)*film;
  env.uPools.value=Math.min(film>0 || env.season.thaw>0?1:0,Math.max(env.weather.pools,.5*Math.min(film,env.weather.damp),.4*env.season.thaw));
}
/** Can this phase be drawn with the materials as they are (summer's lean build, or full)? */
export const seasonReady=next=>canShow(year.at(((next%1)+1)%1));
export const seasonWords=p=>{const m=monthOf(p);return {name:nameOf(p),month:m.name,day:m.day};};

/** How a water freezes, by kind: ice grows from the shore, sooner in shallow and still water. Shared with the water shader. */
export const FREEZE={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15};
/** The same, by the water kit's kind code (none pond lake river stream canal bay ocean pool basin), for the shader. */
export const FREEZE_CODES=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];
/** Metres of ice at a point of water. off: metres from the shore. */
export function iceAt(kind,off=20,depth=2,state=env.season) {
  const k=FREEZE[kind] ?? .8;
  return Math.max(0,(state.ice ?? 0)*k*(1+.12*Math.exp(-Math.max(0,off)/9))-.05*(1-Math.exp(-Math.max(0,off)/30))*Math.min(1.4,depth/3)*(k<1?1.6:1));
}
