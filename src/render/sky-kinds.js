// Which sky stands over a place on a day. Same place, same day, same sky; how often each kind comes is what weather stations have seen there.
import {hashPoint} from '../core/rng.js';
import {climateOf,warmth} from './season-climate.js';
import {COVER} from './sky-cover.js';

// direct: what of the sun comes through. more: how much light the sky itself gives beside a bare blue one. veil: how far that light
// has lost its blue. air: how much thicker than on a clean day the air is. wet: rain that has just gone, still lying. relief: how much
// more its cloud is made to tell dark from light than in the picture, whose maker had evened it out. of: whose picture it is, if not its own;
// milk: how far the horizon has gone white in it. relief, milk: on trial (?look=sky) `trial` puts others in their place.
// held: how much light its middle may lay on the film, meter and gain together, however far the meter opens (on trial). A camera in dark woods opens up twofold and
// more; ours then burnt every cloud to blank white, where a phone holds the sky at nearly one brightness and shows the grey undersides. The
// numbers put the middle of each sky where street photographs of its kind have it (a white one stays blank there too).
// neutral: how far the colour of the light its picture was taken in is drawn out of its cloud (on trial): rain cloud is never yellow at noon.
// even: how much of the difference between the sky's bright side and its dark one is taken out (on trial). More relief needs more of it, or the side
// toward the sun burns to blank white: relief lays the wide difference on once more along with the ribs.
// low: how high above the horizon the air still hides the sky, as a sine (on trial). Under cloud that is little: its ribs run down to the trees, and
// a street shows no more of the sky than its lowest fifteen degrees.
// days: the kind as it was on single days, each held to photographs of that day and not to the middle of many, which is a day nobody has seen
// (on trial). share: how many of its days are of this sort; from: whose picture it is, if not the kind's own; the rest as above.
export const SKIES={
  fair:{direct:1.08,more:.95,veil:.05,air:1,wet:0,held:1.63,trial:{milk:.2}},
  clear:{direct:1.18,more:.72,veil:0,air:.9,wet:0,held:2.45,trial:{milk:.15}},
  high:{direct:.98,more:1.08,veil:.25,air:1.15,wet:0,held:1.68,trial:{milk:.2},days:[{share:.5},{share:.5,from:'high2'}]},
  broken:{direct:.93,more:1.24,veil:.3,air:1.2,wet:0,held:1.4,trial:{relief:1.5,milk:.25,low:.09,held:1},days:[{share:.4,from:'broken1',relief:1.35,even:1.1},{share:.6,from:'broken2',even:1.8}]},
  grey:{direct:.045,more:3.2,veil:.92,air:1.5,wet:.22,of:'grey1',relief:1.9,held:1.91,days:[
    {share:.3,relief:2.4,held:1.6,even:0,low:.05}, // heavy, in ribs and rolls
    {share:.3,from:'grey2',direct:.14,relief:2.1,held:.94,even:.5,low:.05,air:1.25,wet:0}, // torn, with bright gaps
    {share:.2,more:3.3,relief:1.6,held:2.9,even:.1,low:.05}, // thin and pale
    {share:.2,more:2.9,relief:1.6,held:.7,even:.1,low:.05}, // low, dull and dark
  ]},
  haze:{direct:.98,more:1.08,veil:.25,air:1.8,wet:0,of:'clear',milk:.45,held:2.33},
  veil:{direct:.74,more:1.4,veil:.5,air:1.35,wet:0,relief:1.45,held:1.07,trial:{relief:1.2,milk:.3},days:[{share:.5,held:1.6,relief:1,even:.25},{share:.5,held:2.95,relief:1,even:.25,milk:.6}]},
  white:{direct:.05,more:3.1,veil:.9,air:1.35,wet:0,relief:2.1,held:3.15},
  rained:{direct:.09,more:3,veil:.85,air:1.6,wet:.9,of:'grey2',relief:1.5,held:1.1,days:[{share:.5,relief:2.1,held:.94,even:.5,low:.05},{share:.5,from:'grey1',relief:1.6,held:2.9,even:.1,low:.05}]},
};
// What each class of the stations' records looks like from the ground. Their instruments see no cloud above 3.7 km, so some of what
// they call clear has high cloud in it; and in damp warm air a cloudless sky is as often white as blue.
const LOOKS=[
  ({damp})=>({clear:.62-.2*damp,high:.2,veil:.06,haze:.04+.16*damp}),
  ({damp})=>({fair:.46,clear:.2-.1*damp,high:.2,haze:.05+.12*damp}),
  ({damp})=>({fair:.5,broken:.25,veil:.17,haze:.05+.07*damp}),
  ({rain})=>({broken:.6,veil:.4,rained:.14*rain}),
  ({rain})=>({white:.55,grey:.27,rained:.1+.12*rain}),
];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** Shares of a day's hours with a clear, few, scattered, broken and overcast sky at a place: the stations about it, nearer ones counting more. */
export function coverAt(lat,lon,day) {
  const k=Math.cos(lat*Math.PI/180),near=COVER.map(([a,o,s])=>({d:(a-lat)**2+((o-lon)*k)**2,s})).sort((a,b)=>a.d-b.d).slice(0,5);
  const at=((day/365*12-.5)%12+12)%12,m=Math.floor(at),f=at-m,out=[0,0,0,0,0];
  let total=0;
  for (const {d,s} of near) {
    const w=1/(d+.6);
    total+=w;
    for (let i=0;i<4;i++) out[i]+=w*(parseInt(s[m*4+i],36)*(1-f)+parseInt(s[(m+1)%12*4+i],36)*f)/35;
  }
  for (let i=0;i<4;i++) out[4]+=out[i]/=total;
  out[4]=Math.max(0,1-out[4]);
  return out;
}

/** How likely each kind of sky is at a place on a day: {name: share}, adding up to one. */
export function oddsAt(lat,lon,day) {
  const climate=climateOf(lat,lon),tempC=warmth(climate,day),air={damp:smooth(1.1,2.1,climate.rain)*smooth(14,25,tempC),rain:smooth(.9,2.4,climate.rain)};
  const odds=Object.fromEntries(Object.keys(SKIES).map(n=>[n,0])),shares=coverAt(lat,lon,day);
  shares.forEach((share,i)=>{
    const look=LOOKS[i](air),sum=Object.values(look).reduce((a,b)=>a+b,0);
    for (const n in look) odds[n]+=share*look[n]/sum;
  });
  return odds;
}

/** {name, mirror, other}: the sky of a place at a time of year (phase 0..1), and which of its kind's days it is. Height is left out: it is learnt late, and the sky must not change then. */
export function skyAt(lat,lon,phase) {
  // Weather is wider than a town: a quarter of a degree shares it, so the next address down the road has the same day.
  const x=Math.round(lat*4),z=Math.round(lon*4),day=Math.round((((phase%1)+1)%1)*365)%365,pick=n=>hashPoint(x,z,n*1009+day)/2**32;
  const odds=Object.entries(oddsAt(x/4,z/4,day));
  let at=pick(1),i=0;
  while (i<odds.length-1 && (at-=odds[i][1])>=0) i++;
  const name=odds[i][0];
  let k=0,left=pick(3);
  const {days=[]}=SKIES[name];
  while (k<days.length-1 && (left-=days[k].share)>=0) k++;
  return {name,mirror:pick(2)<.5?-1:1,other:k};
}
