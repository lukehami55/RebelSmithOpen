// The year at a place, from its latitude, longitude and height alone: warmth by season, the snow that gathers and melts by
// degree days, how long leaves hang, how thick ice grows. Pure; everything is a smooth function of the day.
import {onDay,strawYear} from './grass-year.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const DAYS=365,SIGMA=4.6; // how far single days stray from the mean of their date
const normal=x=>Math.exp(-x*x/2)/2.5066,below=x=>{const t=1/(1+.2316419*Math.abs(x)),p=normal(x)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-p:p;};
/** Mean of max(0,T-base) over days of mean t. */
export const degrees=(t,base=0,sigma=SIGMA)=>{const q=(t-base)/sigma;return sigma*(normal(q)+q*below(q));};

const pacificCoast=lat=>lat>40.4?-124.1:lat>34.5?-120.6-(lat-34.5)*.6:-117.3-(lat-32.5)*1.6;
const atlanticCoast=lat=>lat>41?-70.2+(lat-41)*.6:lat>35?-75.6+(lat-35)*.9:lat>30.5?-81.2+(lat-30.5)*1.2:-80.1;
/** {mean,swing,late (days the warmest day comes after the solstice),rain (mm of water a day in winter)} at a height in metres. */
export function climateOf(lat,lon,height=0) {
  const k=Math.cos(lat*Math.PI/180),west=Math.max(0,(lon-pacificCoast(lat))*k),east=Math.max(0,(atlanticCoast(lat)-lon)*k);
  const sea=Math.exp(-((west/3)**1.8)),salt=Math.exp(-((east/1.5)**1.4));
  // Dry basins and the desert run warmer than their height would have it; the high ranges' own cold is in the lapse.
  const basin=ramp(0,3,west)*ramp(-102,-106,lon),desert=basin*ramp(37,33.6,lat),north=ramp(40.5,44,lat);
  const inland=25.4-.8*(lat-25.6)-.22*Math.max(0,lat-43),coast=17.2-.45*(lat-34);
  const mean=inland*(1-sea)+coast*sea+basin*2.6+desert*2.6*(1-ramp(900,2100,height)*1.4)-salt*north*2-height*(.0044+.0012*ramp(1500,2800,height));
  const swing=(4.9+Math.max(0,lat-25.4)*.62-salt*(.6+2.6*ramp(30,40,lat))+desert*1.5-Math.min(2.6,height*.0008))*(1-sea)+(3.4+Math.max(0,lat-33)*.21)*sea;
  // West of the high plains the ocean's air and the chinook keep northern winters far milder than the plains' own.
  const chinook=ramp(-101,-112,lon)*ramp(39,45,lat)*(1-.55*sea);
  return {lat,lon,height,basin,mean:mean+3*chinook,swing:Math.max(2.2,swing-3.4*chinook),late:30+sea*18+salt*6,rain:(1.15+.95*ramp(-96,-84,lon)+.8*salt+3.2*sea*ramp(34,44,lat)-.4*basin)*(1+1.1*ramp(1500,3000,height)*basin)};
}
/** Mean temperature of a day (0 = 1 January). */
export const warmth=(c,day)=>c.mean+c.swing*Math.cos((day-172-c.late)/DAYS*2*Math.PI);
export const declination=phase=>23.44*Math.sin(2*Math.PI*(phase*DAYS-80)/DAYS)*Math.PI/180;
/** Hours the sun is up. */
export function dayLength(lat,phase) {
  const phi=lat*Math.PI/180;
  return 24/Math.PI*Math.acos(clamp(-Math.tan(phi)*Math.tan(declination(phase)),-1,1));
}

const COVERED=9.2,STEP=500,LOW=-1500,LEVELS=17;
// A season comes over weeks, not in the night a mean crosses zero.
function soft(a,reach) {
  const out=new Float32Array(DAYS),g=[];
  let sum=0;
  for (let j=-reach;j<=reach;j+=3) {const v=Math.exp(-j*j*3.1/(reach*reach));g.push(v);sum+=v;}
  for (let i=0;i<DAYS;i++) {let v=0;for (let k=0;k<g.length;k++) v+=a[(i-reach+k*3+DAYS)%DAYS]*g[k];out[i]=v/sum;}
  return out;
}
/** What a year leaves on the ground: {swe: millimetres of water, cover: how likely a white ground is}, by day. The rates are fitted to how
 *  often 67 weather stations across the country have an inch or more lying (NOAA's 1991-2020 daily normals), .08 of a year's days off
 *  on average: a day of the calendar is white only where most such days have been. Warm spells between the cold are why a winter whose
 *  mean is under freezing is bare half the time; they, wind and settling take a share of thin snow every day, and little of a mountain's pack. */
function pack(c) {
  const swe=new Float32Array(DAYS),raw=new Float32Array(DAYS);
  // Thaws come with the lowland's changes of air; the high country hardly knows them.
  const varied=8-3.4*ramp(1800,2800,c.height);
  let lies=0;
  // Two years are run so that the first days know the last.
  for (let i=0;i<DAYS*2;i++) {
    const t=warmth(c,i%DAYS),falls=1.9*c.rain*below((1.1-t)/SIGMA),melts=2.2*degrees(t,.25,varied)+.08*Math.min(lies,21);
    lies=Math.max(0,lies+falls-melts);
    swe[i%DAYS]=lies;
    // Where nothing lasts, as much of it is white as days find it so.
    raw[i%DAYS]=Math.max(1-Math.exp(-lies/COVERED),falls/(falls+melts*.62+.02)*ramp(.15,.5,falls));
  }
  return {swe,cover:soft(raw,30)};
}
/** Log odds of white ground -> how much of it lies, as the shaders have it (season-shade.js): none where fewer than one such day in five is white. */
export const lying=odds=>ramp(.2,.75,1/(1+Math.exp(-odds))),SHED=130;
const logit=s=>{const q=clamp(s,.0025,.9975);return Math.log(q/(1-q));};

/** Everything about a place that a season needs, worked out once: at(phase) -> its state. */
export function yearOf(lat,lon,height=0) {
  const here=climateOf(lat,lon,height),snows=[],ring=d=>((d%DAYS)+DAYS)%DAYS,MID=196;
  for (let k=0;k<LEVELS;k++) snows.push(pack(climateOf(lat,lon,height+LOW+k*STEP)).cover);
  const own=pack(here),hard=new Float32Array(DAYS),frozen=new Float32Array(DAYS);
  // Ice grows by Stefan's rule, slower the thicker it is, and melts from above by degree days, as fast when it is thick: seven millimetres
  // for each, what it takes to melt it. (Against the days the ice went on 95 lakes of the lowland North, NOAA's lake ice records:
  // 5 days off, where counting the frost back day by day was 23, and kept lakes at 3,700 m shut all summer.)
  let deep=0;
  for (let i=0;i<DAYS*2;i++) {
    const t=warmth(here,i%DAYS);
    if (t<-.6) deep=Math.sqrt(deep*deep+.000484*(-t-.6));else if (t>0 && own.swe[i%DAYS]<20) deep=Math.max(0,deep-.007*t); // (the snow on it goes first)
    hard[i%DAYS]=deep;frozen[i%DAYS]=ramp(.015,.16,deep);
  }
  const thick=soft(hard,18),ice=soft(frozen,21);
  // Lawns: cool-season grass dulls to olive and straw slowly, from the days growth slows (under some 10 degrees) to the end of winter, and is
  // green within weeks as the ground warms; where summers are hot and winters mild (warm-season grass) it browns within weeks
  // of the first frosts, half of it only where winters are short (the Gulf coast). Mild wet winters keep a lawn green, and so does a winter that hardly is one. Fitted to the green of the mown grass at airfields
  // across the country, seen from space every 16 days (NASA MODIS, public domain): .24 off at the 26 kept apart from the fit, .32 before.
  const south=ramp(2.3,9,here.mean-here.swing)*ramp(23,26.5,here.mean+here.swing),brown=new Float32Array(DAYS),grows=ramp(2.5,3.3,here.rain);
  let cool=0,hot=0;
  for (let i=0;i<DAYS*2;i++) {
    const t=warmth(here,i%DAYS);
    const rests=.75*ramp(12,6,t)*(1-grows),frosts=ramp(17,6.3,t);
    cool+=(rests-cool)*(rests>cool?.02:.06);hot+=(frosts-hot)*(frosts>hot?.3:.13);
    brown[i%DAYS]=clamp((cool*(1-south)+hot*south-.03)/.97);
  }
  const dormancy=soft(brown,15);
  // Grass nobody mows: its long blades die back sooner than a lawn's, stand tan all winter, and new ones hide them only weeks after the
  // lawns are green. Where winters are the wet season and summers dry (California west of its mountains) it is the other way about: the
  // hills are gold in summer, as the palette has them, and green from the first rains until the spring is over.
  const crest=-117.2-(lat-33.5)*.62,rains=ramp(crest+.2,crest-.6,lon)*ramp(42,39.5,lat)*ramp(0,5,here.mean-here.swing),heat=ramp(24.5,28,here.mean+here.swing),cures=13+heat*(5+4*ramp(1.7,1.25,here.rain)),dead=new Float32Array(DAYS);
  let tall=0;
  for (let i=0;i<DAYS*2;i++) {const t=warmth(here,i%DAYS);tall=clamp(tall+.05*ramp(cures,cures-7,t)-.045*ramp(cures-6,cures+1,t));dead[i%DAYS]=clamp((tall-.04)/.96)*(1-.7*grows)*(1-rains);}
  const cured=soft(dead,15),field=cropYear(here);
  // Grass that nobody waters, beside roads and in pastures, as it is seen to be in this country month by month (grass-year.js); elsewhere what warmth tells.
  // The hills of California are gold from the end of May until the rains, whatever a green spot among them says.
  const usual=strawYear(lat,lon),strawOf=(d,rest)=>{
    const p=usual?ramp(.06,.7,onDay(usual,d)):rest; // (half dead already looks dead: photographs of Texas in August)
    return Math.max(p,.95*rains*ramp(125,165,d)*(1-ramp(300,335,d)));
  };
  // Where winters are mild, trees keep most of their leaf and lawns their green.
  // Mesquite and palo verde in the low desert are never quite bare either.
  const coldest=here.mean-here.swing,arid=ramp(-102,-105,lon)*ramp(-118.5,-116.5,lon)*ramp(37.5,36,lat)*(1-ramp(1600,2300,height)),keep=Math.max(ramp(13,19,coldest),.42*arid*ramp(8.5,11.5,coldest));
  // The days by which half the leaves are out and half are down, colder places first. Turning and falling take a neighbourhood's trees two months and more,
  // not two weeks: the first maples colour early in September in the North, the last oaks stand brown in December. The dates and widths
  // are fitted to 700,000 records of coloured and hanging leaves on street, park and wood trees (USA National Phenology Network, 2019-2023,
  // CC BY 4.0): .24 off in autumn and .22 in spring for a single tree on a single day in the third of the places kept apart.
  const fall=297+2.2*(here.mean-10)+1.95*Math.max(0,coldest-3),green=132-3.1*(here.mean-10)-2.1*Math.max(0,coldest-3);
  const sample=(a,d)=>{const x=ring(d),i=Math.floor(x),f=x-i;return a[i]*(1-f)+a[(i+1)%DAYS]*f;};
  return {climate:here,coldest,keep,
    at(phase) {
      const d=ring(phase*DAYS),t=warmth(here,d),swe=sample(own.swe,d),cover=sample(own.cover,d);
      const late=d>=MID,grow=(a,b)=>ramp(green+a,green+b,late?d-DAYS:d),since=(late?d:d+DAYS)-fall;
      // In one place the leaves come out within weeks, the early kinds first (the records' 76 days hold many places and years); the last
      // hundredths are the weeks they still are fresh and pale (gen/vegetation/glsl.js vegTurn).
      const leaf=1-ramp(-47,47,since)*(1-.96*grow(-36,18)-.04*grow(12,46))*(1-keep);
      const autumn=ramp(-54,19,since)*(1-grow(-66,-34))*(1-keep*.8)*(1-arid*.4);
      // Pears and cherries flower before their leaves and have dropped it all while most trees are still opening.
      const bloom=grow(-54,-28)*(1-grow(-24,6))*(1-keep*.85)*(1-arid*.5);
      // Lying leaves: raked, blown and mown away through the winter.
      const litter=ramp(-42,22,since)*(1-.45*ramp(34,130,since))*(1-grow(-75,-25))*(1-keep)*(1-arid*.6);
      // The height at which half the ground is white, and how fast that changes with height.
      const s=k=>sample(snows[k],d);
      let line=height+LOW+(LEVELS-1)*STEP;
      for (let k=1;k<LEVELS;k++) if (s(k)>.5) {const a=s(k-1);line=height+LOW+(k-1+clamp((.5-a)/Math.max(1e-4,s(k)-a)))*STEP;break;}
      const gap=line-height,base=logit(cover),high=Math.max(line,height+500);
      // The odds of snow change evenly with height near here, and jump at the snow line where that is a mountain away.
      const slope=clamp(-base*gap/(gap*gap+3600)+.004*3600/(gap*gap+3600),0,.02)*(1-ramp(300,900,Math.abs(gap)));
      const snow=lying(base),depth=sample(thick,d),rested=sample(dormancy,d),parch=strawOf(d,rested),
        // A lawn is fed and cut, but it is the same grass: where the roadsides stay green in winter, ryegrass and clover stand in the lawns too.
        dormant=rested*(usual?.45+.55*Math.min(1,onDay(usual,d)/.12):1);
      // Mown grass where nothing says it is watered. While the roadsides stay green all of it grows, whatever it looked like on the day it was
      // photographed from the air (lush). Where they burn (thirst) a lawn is let go straw if winter rain brings it back by itself, as in the
      // Northwest; where it would die of it people water it or have none.
      const awake=1-ramp(.08,.5,dormant),lush=awake*(1-ramp(.05,.4,parch)),thirst=awake*Math.min(1,1.35*ramp(.08,.45,parch)*(.3+.7*grows))*(1-here.basin);
      // As the last banks recede, their runoff still wets the exposed paving.
      const runoff=Math.max(0,lying(logit(sample(own.cover,d-5)))-snow);
      const wet=clamp(ramp(.01,.9,snow)*(.1+.9*ramp(-9,2,t))+.75*runoff*ramp(-2,4,t));
      // What resting grass looks like: a northern lawn is olive going to dull straw, bermuda and its kin pale straw; tall grass is tan, redder
      // in the humid South (broomsedge), and greyer the longer it has stood.
      // The new growth comes up through last year's stems while they still stand.
      const old=ramp(330,440,d<MID?d+DAYS:d),moist=ramp(-97,-92,lon)*ramp(38.5,34,lat),
        // Tall grass is no greener than the short beside it is dry: it cures in the burnt summers of Texas and Montana, and in a green winter new blades hide its stems.
        tan=Math.max(sample(cured,d)*(1-.7*grow(-58,-26))*(usual?.15+.85*Math.min(1,parch/.35):1),usual?.85*ramp(.4,.85,parch)*(1-rains):0),flush=rains*ramp(325,375,d<MID?d+DAYS:d)*(1-(late?0:ramp(105,150,d)));
      const mix3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),rest=mix3(mix3([.172,.16,.1],[.202,.176,.113],ramp(.6,1,dormant)),[.276,.239,.152],south);
      const wild=flush>0?[.11,.135,.074]:mix3(mix3([.25,.205,.136],[.252,.181,.117],moist),[.22,.193,.14],old*.7);
      return {phase,day:d,parch,lush,thirst,since:ring(d-green+150)-150,tempC:t,rest,wild,cured:Math.max(tan,flush),moss:grows*(1-leaf),field:field.at(d),snow,snowDepth:swe*.0042+snow*.04,snowBase:base,snowSlope:slope,snowLine:high,autumn,leaf,bloom,litter,dormant,
        hills:lying(Math.max(base+slope*300,(height+(lon<-102?2000:400)-high)/SHED)),ice:sample(ice,d),iceDepth:depth,
        wet,cold:ramp(3,-2,t)};
    }};
}

/** The year of a field of corn, beans, cotton or the like, by the warmth it takes: sown when days average 15 degrees, as high as it gets some
 *  nine weeks later, ripe after 1650 degree days over ten, off the field a month on. (Iowa: early May, July, mid September, late October;
 *  Mississippi: April, June, July, the end of August. As the USDA's crop progress reports have it, to a week or two.) at(day) -> {grown 0..1, ripe 0..1, stubble 0..1: what the harvest left lying}. */
export function cropYear(climate) {
  const T=d=>warmth(climate,((d%DAYS)+DAYS)%DAYS);
  let sown=60,ripe=0,sum=0;
  while (sown<150 && T(sown)<14.5) sown++;
  for (ripe=sown;ripe<290 && sum<1650 && (ripe<220 || T(ripe)>12.5);ripe++) sum+=Math.min(17,Math.max(0,T(ripe)-10));
  // Midsummer is the fields at their height everywhere: the crops of the Deep South, sown in turn, are not all off by July.
  ripe=Math.max(ripe,212);
  const high=Math.min(sown+66,192),cut=ripe+32;
  return {sown,ripe,cut,at(d) {
    const cutting=ramp(cut-9,cut+9,d),spring=ramp(sown-24,sown-4,d);
    return {grown:ramp(sown+8,high,d)*(1-cutting),ripe:ramp(ripe-24,ripe+14,d),
      // Rain, frost and the plough take the stubble; by sowing time next to none is left.
      stubble:d>=200?cutting*(1-.35*ramp(325,435,d)):(1-.35*ramp(-40,70,d))*(1-spring)};
  }};
}

/** The days a place is at its best: the phase its leaves are most turned and still hang, and the one its trees flower most. null where
 *  hardly any do (palms, evergreens, desert). year: yearOf(). */
export function bestDays(year) {
  const best=(from,to,worth)=>{
    let top=.25,at=null;
    for (let d=from;d<=to;d+=2) {const s=year.at(d/DAYS),v=worth(s)*(1-s.snow);if (v>top) {top=v;at=d/DAYS;}}
    return at;
  };
  return {spring:best(45,165,s=>s.bloom),autumn:best(240,350,s=>s.autumn*s.leaf**1.2)};
}

export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const STARTS=[0,31,59,90,120,151,181,212,243,273,304,334,365];
export function monthOf(phase) {
  const d=((phase%1)+1)%1*DAYS;
  let m=0;
  while (m<11 && STARTS[m+1]<=d) m++;
  return {index:m,name:MONTHS[m],day:Math.floor(d-STARTS[m])+1};
}
/** What people call it. */
export function nameOf(phase) {
  const d=((phase%1)+1)%1*DAYS;
  return d<35?'Midwinter':d<60?'Late winter':d<91?'Early spring':d<121?'Spring':d<152?'Late spring':d<181?'Early summer':d<213?'Midsummer':d<244?'Late summer':d<273?'Early autumn':d<304?'Autumn':d<335?'Late autumn':d<355?'Early winter':'Midwinter';
}
const WORDS={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};
/** '0.3', 'oct', 'October', 'winter' -> phase, or null. */
export function phaseOf(text) {
  if (text===null || text===undefined || text==='') return null;
  const word=String(text).toLowerCase(),n=Number(word);
  if (Number.isFinite(n)) return ((n%1)+1)%1;
  if (word in WORDS) return WORDS[word];
  const m=MONTHS.findIndex(name=>name.toLowerCase().startsWith(word.slice(0,3)));
  return m<0?null:(STARTS[m]+15)/DAYS;
}
