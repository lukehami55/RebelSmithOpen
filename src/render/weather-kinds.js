// The weathers a player may pick, what each asks of the sky, the air and the wind, and what comes down in it. What falls is no
// choice: it follows from how warm the day is here (season-climate.js, height included). Pure; no three.
import {hashPoint} from '../core/rng.js';

export const WEATHERS=[['clear','Clear'],['partly','Partly cloudy'],['overcast','Overcast'],['fog','Fog'],['precipitation','Precipitation'],['storm','Storm']];
export const isWeather=name=>WEATHERS.some(([key])=>key===name);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** What each weather comes to once it has settled in. cloud: a front's own dark ceiling. fall: how hard it comes down. mist: fog on the ground.
 *  wind: against a common day's. shade: how much of the sun a passing cloud takes. */
export const GOALS={
  clear:{cloud:0,fall:0,mist:0,wind:1,shade:0},
  partly:{cloud:0,fall:0,mist:0,wind:1.15,shade:.8},
  overcast:{cloud:0,fall:0,mist:0,wind:1,shade:0},
  fog:{cloud:0,fall:0,mist:1,wind:.3,shade:0},
  precipitation:{cloud:.35,fall:.6,mist:0,wind:1.35,shade:0},
  storm:{cloud:1,fall:1,mist:0,wind:2.7,shade:0},
};

// The skies each weather may stand under (sky-kinds.js). A place whose own sky of the day is among them keeps it.
const UNDER={clear:['clear','haze'],partly:['fair','broken'],overcast:['grey','white','rained'],fog:['white'],precipitation:['grey'],storm:['grey']};
const LIKE={clear:'clear',haze:'clear',fair:'partly',broken:'partly',high:'partly',veil:'partly',white:'overcast',grey:'overcast',rained:'overcast'};
/** The weather a sky is, for a player who has picked none. */
export const weatherOf=sky=>LIKE[sky] ?? 'clear';
/** {name,mirror,other}: the sky of a weather over a place whose own sky of the day is `own`. The clouds keep their side of the sun. */
export function skyIn(mode,own,lat,lon) {
  const list=UNDER[mode];
  if (!list || list.includes(own.name) && mode!=='precipitation' && mode!=='storm') return own;
  // Of overcast skies the one with folds in it: an even white one shows nothing at all.
  const pick=mode==='overcast'?['grey']:list;
  return {name:pick[hashPoint(Math.round(lat*4),Math.round(lon*4),77)%pick.length],mirror:own.mirror,other:0};
}

/** How much of what falls is snow, 0..1: all of it at freezing, none of it from three degrees up. */
export const snowShare=tempC=>1-smooth(.1,3,tempC);
/** How much of falling snow stays where it lands. */
export const staysAt=tempC=>1-smooth(-.3,1.9,tempC);
/** What it is now, in a word. */
export function fallName(mode,tempC) {
  const snow=snowShare(tempC);
  if (mode==='storm') return snow>.85?'Snowstorm':snow>.15?'Sleet and wind':'Thunderstorm';
  return snow>.85?'Snow':snow>.15?'Sleet':'Rain';
}
/** Degrees in the units the player reads distances in. */
export const degrees=(tempC,units)=>`${Math.round(units==='metric'?tempC:tempC*1.8+32) || 0} °${units==='metric'?'C':'F'}`.replace('-','−');
/** The small words beside the heading: what comes down, where something does, and how warm it is. */
export const weatherWords=(mode,tempC,units)=>GOALS[mode]?.fall?`${fallName(mode,tempC)} · ${degrees(tempC,units)}`:degrees(tempC,units);
/** Lightning needs a warm storm. */
export const thunders=(mode,tempC)=>mode==='storm' && snowShare(tempC)<.5;
