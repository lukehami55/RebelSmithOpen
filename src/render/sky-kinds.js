// Which sky stands over a place on a day. Same place, same day, same sky; a nice day is the usual one, and the climate has its say.
import {hashPoint} from '../core/rng.js';
import {climateOf,warmth} from './season-climate.js';

// direct: what of the sun comes through. more: how much light the sky itself gives beside a bare blue one. veil: how far that light
// has lost its blue. often: how common, in a dry climate and in a wet one.
export const SKIES={
  fair:{direct:1,more:1.06,veil:.05,often:[.36,.42]},
  clear:{direct:1,more:.96,veil:0,often:[.42,.14]},
  high:{direct:.94,more:1.16,veil:.25,often:[.14,.2]},
  broken:{direct:.93,more:1.24,veil:.3,often:[.07,.18]},
  grey:{direct:.045,more:2.85,veil:.92,often:[.01,.06]},
};
const NAMES=Object.keys(SKIES),smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** {name, mirror}: the sky of a place at a time of year (phase 0..1). Height is left out: it is learnt late, and the sky must not change then. */
export function skyAt(lat,lon,phase) {
  // Weather is wider than a town: a quarter of a degree shares it, so the next address down the road has the same day.
  const x=Math.round(lat*4),z=Math.round(lon*4),day=Math.round((((phase%1)+1)%1)*365)%365,pick=n=>hashPoint(x,z,n*1009+day)/2**32;
  const climate=climateOf(lat,lon),rain=climate.rain,tempC=warmth(climate,day);
  const wet=smooth(.9,2.2,rain),cold=1-smooth(-4,12,tempC);
  const odds=NAMES.map(n=>{const [dry,rainy]=SKIES[n].often;return (dry+(rainy-dry)*wet)*(n==='grey'?1+cold:1);});
  let at=pick(1)*odds.reduce((a,b)=>a+b,0),i=0;
  while (i<NAMES.length-1 && (at-=odds[i])>=0) i++;
  return {name:NAMES[i],mirror:pick(2)<.5?-1:1};
}
