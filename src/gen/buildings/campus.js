// What a university's building is for and when it was built, told from its name, its tags, its outline and its roof. Pure.
// Public buildings that are put up the same way (city halls, courthouses, theatres, large libraries) are read by the same words.
import {floorHeight,floorsIn,mapHolds,rises} from './floors.js';
import {inside} from './poly.js';
import {isLetter} from './chapter.js';

const fold=s=>String(s ?? '').toLowerCase().replace(/[\u2019']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const LESSONS=/\b(elementary|middle|high|junior|primary|intermediate|grammar|preschool|kindergarten|montessori|charter|day care|daycare|childcare|child care) ?(school|academy|center|centre|campus)?\b/;
// Not this kit's: worship, sport grounds, car parks, shops and homes have kits that know them.
const OTHERS=/\b(chapel|church|cathedral|synagogue|mosque|temple|stadium|arena|coliseum|ball ?park|grandstand|bleachers|press box|parking|garage|ramp|deck|hotel|inn|motel|fire station|hospital|clinic|post office|bus (stop|shelter)|carport|canopy|pavilion|gazebo|restroom|shelter|concessions?|dugout)\b/;
const TAGGED=/^(house|detached|garage|garages|shed|church|chapel|cathedral|parking|roof|canopy|carport|stadium|grandstand|hospital|hotel|fire_station|post_office|supermarket|retail|farm|bungalow|semidetached_house|terrace|kiosk|toilets|hut|silo|storage_tank|bridge|guardhouse|train_station|transportation|hangar)$/;

// The letters of a fraternity or sorority: a large house with a porch of columns, whatever ground it stands on.
const ABOUT=/^(the|house|fraternity|sorority|chapter|frat|of|at|society|foundation|lodge|hall)$/;
const greek=name=>{const w=name.split(' '),n=w.filter(isLetter).length;return n>1 && n<5 && (w.every(q=>isLetter(q) || ABOUT.test(q)) || /\b(fraternity|sorority|chapter|of|at)\b/.test(name));};
const WORKS=/^(retail|commercial|office|parking|garage|shed)$/;
/** The Greek letters in the name of a house, or null. */
export const lettersOf=name=>{const w=fold(name);return greek(w)?w.split(' ').filter(isLetter):null;};
/** A house of brothers or sisters that is no larger than a home, by its outline and what the map or the survey says of its floors. It keeps the look of one. */
export const homeSized=({b,f,obs,parts})=>!b.parts?.length && !(parts?.solids?.length>1 && b.passages?.length) && (f.area<=260 || f.area<=600 && (Number(b.levels)>0?Number(b.levels)<3:obs?.good?obs.eave<7.4:b.height>0 && b.height<10));
/** The houses a directory gives to a fraternity or sorority: Map record -> name. The pin lies in the outline or, on the address, up to 14 m before it;
 *  the nearest house large enough has it, never one in a row of shops. off(r, x, z): how far a point is from the outline of r, 0 inside. */
export function chapters(records,places,off) {
  const out=new Map();
  for (const q of places ?? []) if (q.confidence>=.7 && greek(fold(q.name))) {
    let best=null,least=14;
    for (const r of records) {
      const {b,f}=r;
      if (Math.hypot(f.x-q.x,f.z-q.z)>60 || b.part || b.name || f.downtown || f.near?.touching>1 || f.zone?.commercial || f.zone?.retail || f.area<200 || f.area>2600 || WORKS.test(b.kind) || TAGGED.test(b.kind) && !/^(house|detached)/.test(b.kind)) continue;
      const d=off(r,q.x,q.z);
      if (d<least) {least=d;best=r;}
    }
    if (best && !out.has(best)) out.set(best,q.name);
  }
  return out;
}

// The first that fits decides. Words that say what is done inside come before those that only say it is a building.
const USES=[
  ['bell',/\b(campanile|carillon|(bell|clock) ?tower)\b/],
  ['glass',/\b(green ?houses?|glass ?house|conservatory|hoop ?house)\b/],
  ['plant',/\b(power ?(plant|house|station)|(heating|steam|boiler|chill(er|ed water)?|cooling|utility|utilities|central|physical|energy|cogeneration|water treatment) (plant|house|station)|boiler house|central utilit\w+|chiller|substation|incinerator)\b/],
  ['farm',/\b(barns?|livestock|swine|dairy (unit|barn|farm|cattle)|poultry|sheep|beef|equine|horses?|feed ?(mill|house)|seed ?house|head ?house|machine (shed|storage)|storage( building)?|warehouse|quonset|maintenance (shop|building)|field (lab|house)|motor pool|shops?)\b/],
  ['arts',/\b(performing arts|theat(re|er)s?|auditorium|concert hall|playhouse|opera( house)?|recital hall|amphitheat(re|er)|arts cent(er|re))\b/],
  ['rec',/\b(gym(nasium)?|field ?house|recreation\w*|wellness|fitness|aquatics?|natatorium|athletic\w*|sports?|indoor (practice|track|tennis)|ice (rink|center)|armory|intramural|swimming|pool|tennis|weight room)\b/],
  ['library',/\b(librar(y|ies)|learning commons|archives)\b/],
  ['union',/\b(student (union|cent(er|re)|life|services?|commons)|memorial union|union|(campus|university) cent(er|re)|commons|dining( hall| cent(er|re))?|food ?(service|court)|cafeteria|refectory|book ?store|welcome cent(er|re)|visitors? cent(er|re))\b/],
  ['museum',/\b(museums?|art (building|gallery)|gallery|planetarium|observatory)\b/],
  ['hall',/\b(residence|residential|dorm(itory|itories)?|suites|apartments?|student (housing|living|village)|housing|living (center|learning))\b/],
  ['main',/\b(old main|administration|admin(istrative)?|presidents?|chancellors?|regents|provost|old (capitol|east|west|north|south|well)|(city|town|village) hall|court ?house|municipal|county|state house|capitol)\b/],
  ['lab',/\b(laborator(y|ies)|labs?|sciences?|bio\w*|chem\w*|physics|engineering|research|life|medic(al|ine)|nursing|pharma\w*|veterinary|vet|genom\w*|molecular|materials|agronomy|horticult\w*|plant|animal|food|microbio\w*|nano\w*|technolog(y|ies)|innovation|geolog\w*|metallurg\w*|environmental|computing|kinesiology)\b/],
  ['class',/\b(hall|building|cent(er|re)|school|college|classrooms?|lecture|complex|institute|house|wing|annex|annexe|quad(rangle)?|tower|music)\b/],
];
const PUBLIC=/^(townhall|town_hall|city_hall|courthouse|government|theatre|theater|arts_centre|library|museum|civic|public)$/;
const LEARNED=/^(university|college)$/;

/** What the words of a name say a building is for, or ''. */
export function useOfName(name) {
  const text=fold(name);
  return text?USES.find(([,words])=>words.test(text))?.[0] ?? '':'';
}

/**
 * f: plan features, b: the map's record. -> {use, on (stands on a campus)} or null, when it is none of these.
 * Told by what every tile holds alike, so both sides of a seam agree.
 */
export function campusUse(f,b,town=false) {
  const kind=String(b.kind ?? ''),name=fold(b.name),on=Boolean(f.zone?.campus) || LEARNED.test(kind) || kind==='dormitory';
  if (greek(name)) return b.part || f.area<170 || f.area>2600 || WORKS.test(kind)?null:{use:'hall',on,greek:true,letters:name.split(' ').filter(isLetter)};
  // A bell tower is one wherever it stands, and whatever the map files it under.
  if (!b.part && f.area>8 && f.area<=220 && (b.bell || useOfName(name)==='bell' && !OTHERS.test(name))) return {use:'bell',on};
  // Towers of rooms by the gate of a university, run by others: ten floors of students, no balconies.
  if (town && f.levels>=7 && f.levels<26 && /^(apartments|residential|dormitory|)$/.test(kind) && /\b(towers?|hall|residences?|house)\b/.test(name) && !b.part) return {use:'hall',on};
  if (b.part || f.area<130 || TAGGED.test(kind) || OTHERS.test(name) || f.mobile) return null;
  if (LESSONS.test(name) || !on && /^(school|kindergarten|education)$/.test(kind)) return null;
  let use=useOfName(name);
  if (!on) {
    // Off a campus only the public buildings that say so, and only those of some size: small ones have the town's own fronts.
    if (f.area<700 || !PUBLIC.test(kind) && !/\b(court ?house|city hall|performing arts|art museum|public library)\b/.test(name)) return null;
    if (!use && /townhall|town_hall|city_hall|courthouse/.test(kind)) use='main';
    if (kind==='theatre' || kind==='theater' || kind==='arts_centre') use='arts';
    if (kind==='museum') use='museum';
    if (kind==='library') use='library';
    return /^(main|arts|museum|library)$/.test(use)?{use,on}:null;
  }
  if (kind==='dormitory' && !/^(union|library|plant|rec)$/.test(use)) use='hall';
  if (kind==='library') use='library';
  if (kind==='greenhouse' || kind==='glasshouse') use='glass';
  if (/^(apartments|residential)$/.test(kind)) {
    // Flats for students are flats: the kit for those knows them. A residence hall by name is not.
    if (use!=='hall' || /\bapartments?\b/.test(name)) return null;
  }
  if (/^(industrial|warehouse|service)$/.test(kind) && !/^(plant|glass|lab)$/.test(use)) use='farm';
  // No name: a tall narrow slab houses people, a big low hall is for games or stores, what is left holds classes.
  if (!use) {
    if (!name && f.area<480) return null;
    use='class';
  }
  if (use==='bell') use='class';
  // No barn is as large as an old gymnasium that goes by the name.
  if (use==='farm' && f.area>1800 && /\bbarn\b/.test(name)) use='rec';
  if (use==='class' && f.area<360 && !/\bhall\b/.test(name)) return null;
  return {use,on};
}

/**
 * When it was built, as 'old' (to 1945), 'mid' (to 1985) or 'new', with how sure that is.
 * A mapped year settles it, or what the table of halls says (told: old map sheets, known years; data/housing.js). Else by what each time built: narrow plans under steep roofs and many short wings; long flat slabs and towers of
 * rooms; deep plans, tall storeys and halls for sport, health and research.
 */
export function campusAge(f,b,use,{obs=null,built=0,roll=.5,local=null,vault=null,told=null}={}) {
  if (f.year) return {age:f.year<1946?'old':f.year<1986?'mid':'new',sure:1};
  // Under a pitched roof the table must be sure of a later year (one that is known, not one that is likely), else what the building's own shape says goes first:
  // 50 of 54 such halls with a photograph, old and new, have single windows in a wall of masonry (tools/housing/halls/README.md).
  const slope=obs?.good?!obs.flat && obs.pitch>8:/gabled|hipped|gambrel|mansard/.test(b.roofShape ?? '');
  if (told && !(slope && told.age!=='old' && told.sure<.9)) return {age:told.age,sure:told.sure};
  const name=fold(b.name);
  if (greek(name)) return {age:'old',sure:.6};
  const corners=local?.length ?? 0,twin=corners>7?mirrored(local):0;
  const levels=f.levels || (f.height?f.height/4:0),deep=f.wid>36,slab=f.wid<21 && f.len/Math.max(1,f.wid)>2.6,s={old:0,mid:0,new:0};
  const steep=Boolean(obs?.good && !obs.flat && obs.pitch>21),flat=Boolean(obs?.good && obs.flat);
  if (/\bold (main|capitol|east|west|north|south)\b/.test(name)) s.old+=4;
  if (/\b(wellness|innovation|suites|bioscience|biotech\w*|nano\w*|student success|genom\w*|performance center|living.learning|welcome center|visitors? center|discovery|sustainab\w*)\b/.test(name)) s.new+=2.6;
  // No roof-truss of theirs spans a playing field.
  if (obs?.good && !flat && f.wid>30 && f.area>2600 && !vault) s.new+=1.4;
  else if (steep) s.old+=f.wid<26?1.9:.7;
  if (/gabled|hipped|gambrel|mansard/.test(b.roofShape ?? '')) s.old+=1.2;
  if (flat) {s.mid+=.6;s.new+=.5;}
  if (use==='hall') {
    // Before the war a hall of residence was one house of forty rooms.
    if (f.area<1250 && corners<21 && levels<5.5) s.old+=1.5;
    if (levels>=6.5) s.mid+=2.4;
    else if (slab) s.mid+=.9;
    if (levels>=3.5 && levels<6 && !slab && f.area>2200) s.new+=.4;
    // Halls of suites since the nineties step in and out with every room or two; the slabs of the sixties have a corner where a wing starts.
    if (corners>=26 && corners>f.area*.018 && !steep) s.new+=levels>=2.4 || !levels?1.9:.8;
  } else {
    // Halls drawn on an axis: a middle and two wings that step out alike on both sides.
    if (twin>.85 && corners<48 && f.area<3600) s.old+=1.9;
    if (slab && levels>=2.5) s.mid+=.8;
    if (deep && levels>=3.5) {s.mid+=.5;s.new+=.45;}
    // Light came in by courts before it came from lamps.
    if (b.holes?.length && f.area>1500) s.old+=.9;
    if (deep && levels<3.5 && levels>0) s.mid+=.8;
    if (use==='lab' && f.area>4500 && levels>=3) s.new+=.7;
    if (use==='main') s.old+=1.1;
    if (use==='class' && f.area<1700 && f.wid<27 && levels>=2.5) s.old+=.9;
    if (use==='rec' || use==='union') s.new+=.5;
    // Drill halls and field houses under an arch: from the armouries of the tens to the hangars of the forties.
    if (vault && f.area<5200) s.old+=2.2;
    if (use==='arts' && f.area>5000) s.new+=.9;
  }
  if (f.fill<.8 && !deep && f.area<4000 && !flat) s.old+=.4;
  if (/glass|metal/.test(b.facadeMaterial ?? '')) s.new+=1.5;
  if (built) s[built<1945?'old':built<1985?'mid':'new']+=.35;
  // Half of all campus floor space went up between 1950 and 1980.
  s.old+=.28;s.mid+=.62;s.new+=.34;
  const order=Object.entries(s).sort((a,c)=>c[1]-a[1]),gap=order[0][1]-order[1][1];
  // Too close to call: either of the two, always the same for one building.
  const age=gap<.3 && roll>.6?order[1][0]:order[0][0];
  return told && age!=='old'?{age:told.age,sure:told.sure}:{age,sure:Math.min(.9,.35+gap*.22)};
}

/** How much of an outline is its own mirror image over one of its two axes: the share of the corners with a twin, 0 for a round one. */
export function mirrored(local) {
  let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity,square=0;
  for (const [i,[u,v]] of local.entries()) {
    const [a,b]=local[(i+1)%local.length],l=Math.hypot(a-u,b-v);
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    if (Math.min(Math.abs(a-u),Math.abs(b-v))<l*.12+.2) square++;
  }
  if (square<local.length*.6) return 0;
  return Math.max(...[1,0].map(k=>local.filter(([u,v])=>{const x=k?u0+u1-u:u,y=k?v:v0+v1-v;return local.some(q=>Math.hypot(q[0]-x,q[1]-y)<2);}).length/local.length));
}

/** Storeys and their height. Halls for sport, stages and boilers are one tall room or two. */
/**
 * The height to go by where no survey saw the building: 0 where counting its floors is better. Heights with many decimals are a model's
 * guess from a picture. Against the laser on two campuses they are a third too low for halls of residence and a fifth for the rest, the more
 * so the taller the building; a mapped count of floors is better, and a hall of any size has three.
 */
export function unseenHeight(use,{height=0,levels=0,area=0,greek=false}) {
  if (!height) return 0;
  if (Math.abs(height*10-Math.round(height*10))<1e-6) return levels>1 && (height>levels*6.4 || Math.abs(height/levels-3)<.03) && !/^(rec|arts|plant|museum)$/.test(use)?0:height;
  if (levels>1) return 0;
  // The houses of fraternities stand as high as a map of heights has them (15 of them, their eaves at .7 to 1.6 of it, half under 1.13).
  if (greek) return Math.max(height,6.2);
  return use==='hall'?Math.max(height*1.35,area>1000?10.1:6.2):height*(/^(rec|arts|plant|museum)$/.test(use)?1.1:1.22);
}

/**
 * The roof of an old hall nobody surveyed or mapped: 'gabled', 'hipped' or '' for flat. Where the laser saw such halls, those narrow enough to be lit
 * from both sides had steep roofs, above all the houses students lived in; broad ones and tall ones were flat.
 */
export function unseenRoof(use,age,{wid=0,courts=false,roll=0},n) {
  if (age!=='old' || courts || n>4 || !(wid<(use==='hall'?25:21)) || !/^(hall|class|main|library|lab)$/.test(use) || roll%10>(use==='hall'?7:5)) return '';
  return roll%7<4?'gabled':'hipped';
}

/** The usual storey, m (floors.js). */
export const storey=(use,age,h=0)=>floorHeight('campus',age,h,use).per;
export function campusStoreys(use,age,height,levels,top=0,least=2.7) {
  const fh=storey(use,age,height);
  const open=/^(rec|arts|plant)$/.test(use) || use==='museum' && age!=='old';
  const h=height || (levels || (open?2:use==='hall'?3:2))*fh+.9;
  // What the map counted stays by it: a mass of another height asks again (campusRows).
  if (rises(use,age,h)) {
    const F=floorHeight('campus',age,h,use),held=mapHolds(levels,h,F,least),n=held?levels:floorsIn(h,F,{cap:Math.min(open && levels || 9,Math.floor((h-.9)/least))});
    return {n,h,counted:levels,...(held && {fh:(h-.9)/n})};
  }
  if (open) return {n:Math.max(1,Math.min(levels || 9,Math.round((h-.9)/5.2))),h};
  // No storey is under 2.7 m (least; 2.3 m of wall where a chapter house stands with its lowest floor half in the ground): what was measured wins over the count.
  const floors=f=>Math.max(1,Math.min(Math.round((h-.9)/f),Math.floor((h-.9)/least)));
  // A mapped count is kept where it makes rooms people could stand in.
  // Under the main roof or, where that is a low wing's, under the highest: whichever gives rooms of the usual height; else with one of them in the attic.
  const fits=list=>list.map(([k,y])=>({n:k,fh:(y-.9)/k})).filter(q=>q.n && q.fh>=least && q.fh<=6.6).sort((a,b)=>Math.abs(a.fh-fh)-Math.abs(b.fh-fh))[0];
  const own=levels>1 && (fits([[levels,h],[levels,top]]) ?? fits([[levels-1,h]]));
  // A count that only fits under the highest roof gives the storeys their height; the main walls hold as many as they are high.
  if (own && Math.abs(own.fh*own.n+.9-h)>.05) {const n=floors(own.fh);if (n!==own.n) return {n,h,fh:own.fh,tall:true};}
  return {n:floors(fh),h,...own};
}

/**
 * The way in, where the map has a walk that ends at the wall, or before it on a walk along the wall and heads for it:
 * {i (edge of the ring), s (along it, from its second corner), x, z, nx, nz, more: [the same for other walls and far ends of the same one]} or null.
 * A walk that only passes by has no end there. Of several the side with the most of them is the front.
 */
export function walkEnd(ring,paths,any=false) {
  const {found,late}=walkSpots(ring,paths),spot=(e,s)=>({i:e.i,s,x:e.b[0]+e.rx*s,z:e.b[1]+e.rz*s,nx:e.nx,nz:e.nz});
  if (!any && !found.size && !late.size) return null;
  const worth=wallWorth(ring,paths,found,late),rated=ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1e-6;
    return found.get(i) ?? late.get(i) ?? (any && len>=4?{i,b,len,all:[],nx:(b[1]-a[1])/len,nz:-(b[0]-a[0])/len,rx:(a[0]-b[0])/len,rz:(a[1]-b[1])/len}:null);
  }).filter(Boolean).sort((p,q)=>worth[q.i]-worth[p.i] || p.i-q.i),e=rated[0],order=[...rated.filter(q=>found.has(q.i)),...rated.filter(q=>!found.has(q.i))];
  if (!e) return null;
  // The walk nearest to the middle leads to the main door; the rest, where they reach the wall, to side doors.
  const hold=(q,s)=>Math.max(2,Math.min(q.len-2,s)),s=hold(e,e.all.length?e.all.reduce((p,q)=>Math.abs(q[0]-e.len/2)<Math.abs(p[0]-e.len/2)?q:p)[0]:e.len/2),main=spot(e,s),more=[];
  for (const q of order) for (const [t,w] of q.all) {
    const d=spot(q,hold(q,t));
    if (w===1 && q.len>4.1 && more.length<5 && [main,...more].every(m=>Math.hypot(m.x-d.x,m.z-d.z)>9)) more.push(d);
  }
  return {...main,more};
}
/**
 * How well each wall of an outline suits the main door. Fitted to mapped main doors: the shape of the wall on 2,708 halls of 675 campuses, the walks and the
 * people on them on 105 halls of 52 (tools/housing/halls/README.md). A short piece that steps out or lies back in the middle of a long side, a walk that ends at it, best at
 * its middle, and many places on the walks about it that look at it.
 */
function wallWorth(ring,paths,found,late) {
  const n=ring.length,E=ring.map((a,i)=>{const b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1e-6;return {a,l,rx:(b[0]-a[0])/l,rz:(b[1]-a[1])/l,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,eyes:0};});
  const X=ring.map(q=>q[0]),Z=ring.map(q=>q[1]),x0=Math.min(...X)-45,x1=Math.max(...X)+45,z0=Math.min(...Z)-45,z1=Math.max(...Z)+45;
  for (const {points:P} of paths ?? []) for (let j=1;j<(P?.length ?? 0);j++) {
    const [u,v]=[P[j-1],P[j]],m=Math.max(1,Math.round(Math.hypot(v[0]-u[0],v[1]-u[1])/6));
    if (Math.min(u[0],v[0])>x1 || Math.max(u[0],v[0])<x0 || Math.min(u[1],v[1])>z1 || Math.max(u[1],v[1])<z0) continue;
    for (let c=0;c<m;c++) for (const e of E) {const x=u[0]+(v[0]-u[0])*(c+.5)/m-e.x,z=u[1]+(v[1]-u[1])*(c+.5)/m-e.z,d=Math.hypot(x,z);if (d<45 && x*e.rz-z*e.rx>d*.4) e.eyes++;}
  }
  const most=Math.max(1,...E.map(e=>e.eyes)),turn=i=>E[(i+n-1)%n].rx*E[i%n].rz-E[(i+n-1)%n].rz*E[i%n].rx;
  return E.map((e,i)=>{
    const {a,l,rx,rz}=e,t=ring.map(q=>(q[0]-a[0])*rx+(q[1]-a[1])*rz),o=ring.map(q=>(q[0]-a[0])*rz-(q[1]-a[1])*rx),lo=Math.min(...t),wide=Math.max(...t)-lo,deep=Math.max(...o)-Math.min(...o);
    const p=turn(i)>0,q=turn(i+1)>0,part=p && q && l<wide*.75,mid=Math.abs((l/2-lo)/wide-.5)<.12,f=found.get(i);
    return .16*Math.log(l)+.73*Math.min(1,l/8)+(!p && !q?.70:p && q?0:-.23)+(mid?.90+(part?.40:0):0)+1.87*wide/(wide+deep)+(part && Math.min(E[(i+n-1)%n].l,E[(i+1)%n].l)<6?.59:0)+(l<3?-.81:0)+
      2.36*Math.min(1,f?.n ?? 0)+(f?.all.some(([s])=>Math.abs(s/l-.5)<.12)?.72:0)+(!f && late.has(i)?-.84:0)+1.21*e.eyes/most;
  });
}
/** The walls that walks end at (found), and those that bends, dead ends and meeting places point to (late): Map of edge -> {len, all: [[s, weight]...], n}. */
export function walkSpots(ring,paths) {
  // late: what a bend, a dead end or a meeting place says. It names the main door only where no walk ends at a wall outright.
  const found=new Map(),late=new Map();
  // No end further off than this can meet a wall by what follows: 24 m before it and 11.6 m past it.
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),x0=Math.min(...xs)-27,z0=Math.min(...zs)-27,x1=Math.max(...xs)+27,z1=Math.max(...zs)+27;
  let sides=null;
  const near=q=>q[0]>x0 && q[0]<x1 && q[1]>z0 && q[1]<z1,key=q=>Math.round(q[0]*4)+','+Math.round(q[1]*4),meet=new Map(),loose=[];
  for (const {points:P,bridge,tunnel} of paths ?? []) if (P?.length>1 && !bridge && !tunnel) P.forEach((q,j)=>{if (near(q)) meet.set(key(q),(meet.get(key(q)) ?? 0)+(j && j<P.length-1?100:1));});
  for (const path of paths ?? []) {
    const P=path.points;
    if (!(P?.length>1) || path.bridge || path.tunnel) continue;
    // Its two ends, and the corners where one that came straight at a wall turns to run along it.
    const ends=[[P[0],P[1]],[P[P.length-1],P[P.length-2]]];
    for (let j=1;j<P.length-1;j++) if (near(P[j])) for (const k of [-1,1]) {
      const [a,q,b]=[P[j-k],P[j],P[j+k]],u=[q[0]-a[0],q[1]-a[1]],v=[b[0]-q[0],b[1]-q[1]],l=Math.hypot(...u);
      if (l>12 && u[0]*v[0]+u[1]*v[1]<l*Math.hypot(...v)*.5) ends.push([q,a,true]);
    }
    for (const [end,from,bend] of ends) {
      if (!near(end)) continue;
      const l=Math.hypot(from[0]-end[0],from[1]-end[1]) || 1,hx=(end[0]-from[0])/l,hz=(end[1]-from[1])/l;
      sides??=ring.map((a,i)=>{
        const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        return {i,b,len,nx:(b[1]-a[1])/len,nz:-(b[0]-a[0])/len,rx:(a[0]-b[0])/len,rz:(a[1]-b[1])/len};
      }).filter(q=>!(q.len<4));
      let best=null;
      for (const side of sides) {
        const {i,b,len,nx,nz,rx,rz}=side,dx=end[0]-b[0],dz=end[1]-b[1],o=dx*nx+dz*nz,towards=-(hx*nx+hz*nz);
        // It comes from outside, towards the wall; one that stops short must head straight for it, the longer the further off.
        if (bend && (o>6.5 || towards<.9)) continue;
        if (o<-3 || o>Math.max(16,Math.min(24,l*.4)) || towards<(o>6.5?.9:o>4?.8:.35)) continue;
        const s=dx*rx+dz*rz+(o>4?(hx*rx+hz*rz)*o/towards:0);
        if (s<.8 || s>len-.8 || o>4 && (len<(l>20 || o<6.5?5:14) || l<(o<6.5?5:9))) continue;
        if (!best || Math.abs(o)<Math.abs(best.o)) best={i,s,o,len,nx,nz,rx,rz,b};
      }
      if (!best) {const n=meet.get(key(end));if (!bend && (n===1 || n>2 && n<100)) loose.push(end);continue;}
      const to=bend?late:found,q=to.get(best.i) ?? {...best,all:[],n:0},w=best.o>4 && !bend?.6:1;
      // One that meets the middle of a wall was laid out for the door there.
      q.all.push([best.s,w]);q.n+=w+(Math.abs(best.s-best.len/2)<best.len*.12 && best.len>18?.8:0);to.set(best.i,q);
    }
  }
  // One that stops for good within six metres of a wall, and a place there where three end (none that only passes), lead to a door too, whichever way they come:
  // in the nearest piece wide enough for one, which on a round wall is one of its facets.
  for (const end of loose) {
    let best=null,least=6;
    const gap=q=>{const s=Math.max(0,Math.min(q.len,(end[0]-q.b[0])*q.rx+(end[1]-q.b[1])*q.rz));return [Math.hypot(q.b[0]+q.rx*s-end[0],q.b[1]+q.rz*s-end[1]),s];};
    for (const q of sides) {
      const [l,s]=gap(q);
      if (q.len>4.1 && l<least && (end[0]-q.b[0])*q.nx+(end[1]-q.b[1])*q.nz>l*.5) {least=l;best={...q,s};}
    }
    if (!best) continue;
    const q=late.get(best.i) ?? {...best,all:[],n:0};
    if (!q.all.some(([s])=>Math.abs(s-best.s)<6)) {q.all.push([best.s,1]);q.n+=.6;late.set(best.i,q);}
  }
  return {found,late};
}

/**
 * An arched roof over an outline or over the hall in the middle of it, read from the survey's cells: {rect (frame of reg), along (0 | 1),
 * eave, top, rest (height of the low roofs about it, or null)}, heights over the ground, or null. Told by the shape of its cross-section:
 * highest along the middle, alike on both sides, and rounder than the two straight slopes of a gable.
 */
export function vaultOf(obs,reg,likely=false) {
  const c=obs?.cells,box=reg.box;
  if (!c || Math.min(box[2]-box[0],box[3]-box[1])<13) return null;
  // Most roofs are level: where six in ten cells lie within a hand's breadth there is no arch to look for.
  const all=Float32Array.from(c.y).filter(Number.isFinite).sort(),six=Math.floor(all.length*.6);
  if (all.length<60) return null;
  for (let i=0;i+six<all.length;i++) if (all[i+six]-all[i]<.3) return null;
  const pts=[];
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {
    const y=c.y[j*c.cols+i];
    if (!Number.isFinite(y)) continue;
    const p=reg.frame.local(c.x0+(i+.5)*c.step,c.z0+(j+.5)*c.step);
    if (inside(p[0],p[1],reg.local)) pts.push([p[0],p[1],y-obs.ground]);
  }
  if (pts.length<60) return null;
  const found=[0,1].map(a=>archAcross(pts,box,a,c.step,obs.flat,likely)).filter(Boolean).sort((p,q)=>p.miss-q.miss)[0];
  if (!found) return null;
  const {rect,along,eave,top}=found,low=pts.filter(([u,v])=>u<rect[0]-.5 || u>rect[2]+.5 || v<rect[1]-.5 || v>rect[3]+.5).map(p=>p[2]);
  const rest=low.length>pts.length*.06?at(low,.5):null;
  if (rest!==null && rest>top-1.5) return null;
  return {rect,along,eave:Math.max(rest===null?2.6:rest+.6,eave),top,rest};
}
/** The side of an outline (0..3, frame of reg) that most walks lead along or up to, where one side clearly has them: people come from there. */
export function walkSide(reg,paths) {
  const [u0,v0,u1,v1]=reg.box,[cx,cz]=reg.frame.world((u0+u1)/2,(v0+v1)/2),R=Math.hypot(u1-u0,v1-v0)/2+26,sum=[0,0,0,0];
  for (const p of paths ?? []) {
    const b=p.box,P=p.points;
    if (!(P?.length>1) || p.bridge || p.tunnel || b && (b[0]>cx+R || b[2]<cx-R || b[1]>cz+R || b[3]<cz-R)) continue;
    for (let i=1;i<P.length;i++) {
      const [x0,z0]=P[i-1],[x1,z1]=P[i],l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/8));
      for (let k=0;k<n;k++) {
        const t=(k+.5)/n,[u,v]=reg.frame.local(x0+(x1-x0)*t,z0+(z1-z0)*t),o=[u-u1,v-v1,u0-u,v0-v];
        for (let s=0;s<4;s++) if (o[s]>.5 && o[s]<26 && (s%2?u>u0-3 && u<u1+3:v>v0-3 && v<v1+3)) sum[s]+=l/n*(1-o[s]/40);
      }
    }
  }
  const order=[0,1,2,3].sort((a,b)=>sum[b]-sum[a]);
  return sum[order[0]]>18 && sum[order[0]]>sum[order[1]]*1.35?order[0]:null;
}
/**
 * Doors where people see them: from points every eight metres along the walks about a hall, one of its doors should face most of them. Each further
 * door goes to the wall that shows itself to the most points still without one, up to a number by the length of the walls. A hall no walk
 * ends at has its main door there too. r: a campus record; near: outlines that may stand in front of a wall.
 */
export function walkDoors(r,paths,near=[]) {
  const {campus:c,reg}=r,ring=reg.ring,xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1]),R=45,box=[Math.min(...xs)-R,Math.min(...zs)-R,Math.max(...xs)+R,Math.max(...zs)+R],eyes=[];
  for (const {points:P,box:b,tunnel} of paths ?? []) {
    if (tunnel || !(P?.length>1) || b && (b[0]>box[2] || b[2]<box[0] || b[1]>box[3] || b[3]<box[1])) continue;
    for (let i=1;i<P.length;i++) {
      const [x0,z0]=P[i-1],dx=P[i][0]-x0,dz=P[i][1]-z0,n=Math.max(1,Math.round(Math.hypot(dx,dz)/8));
      for (let k=0;k<n;k++) {const t=(k+.5)/n,x=x0+dx*t,z=z0+dz*t;if (x>box[0] && x<box[2] && z>box[1] && z<box[3]) eyes.push([x,z]);}
    }
  }
  if (eyes.length<4) return;
  if (eyes.length>160) {const n=eyes.length;for (let i=0;i<160;i++) eyes[i]=eyes[Math.floor(i*n/160)];eyes.length=160;}
  let around=0;
  const edges=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1e-6;around+=len;return {a,b,i,len,nx:(b[1]-a[1])/len,nz:-(b[0]-a[0])/len};});
  const hides=(x,z,e,own)=>edges.some(q=>{
    // Into the outline again: only through a wall that faces the point.
    const vx=e[0]-x,vz=e[1]-z;
    if (q.i===own || vx*q.nx+vz*q.nz>=0) return false;
    const ux=q.b[0]-q.a[0],uz=q.b[1]-q.a[1],d=vx*uz-vz*ux,t=((q.a[0]-x)*uz-(q.a[1]-z)*ux)/d,s=((q.a[0]-x)*vz-(q.a[1]-z)*vx)/d;
    return t>0 && t<1 && s>=0 && s<=1;
  });
  const sees=d=>eyes.map(e=>{const dx=e[0]-d.x,dz=e[1]-d.z,l=Math.hypot(dx,dz);return l<70 && dx*d.nx+dz*d.nz>l*.3 && !hides(d.x+d.nx*.3,d.z+d.nz*.3,e,d.i);});
  const spots=edges.filter(e=>e.len>7).map(({a,b,i,len,nx,nz})=>({i,s:len/2,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,nx,nz,len})).filter(d=>!near.some(o=>inside(d.x+d.nx*3.5,d.z+d.nz*3.5,o))).map(d=>({...d,seen:sees(d)}));
  if (!c.way) {
    const worth=d=>{const [u,v]=reg.frame.localDir(d.nx,d.nz);return d.seen.filter(Boolean).length*([u,v,-u,-v][r.front]>.7?1.6:1)*Math.min(1,d.len/16);};
    const {len,seen,...best}=spots.sort((p,q)=>worth(q)-worth(p) || p.i-q.i)[0] ?? {seen:[]};
    if (!seen.some(Boolean)) return;
    const [u,v]=reg.frame.localDir(best.nx,best.nz);
    c.way={...best,more:[]};r.front=Math.abs(u)>Math.abs(v)?(u>0?0:2):v>0?1:3;
  }
  // One that shows itself to a quarter of them is a front of its own, with a canopy and the name; sooner where everybody goes.
  const open=/^(union|library|arts|rec)$/.test(c.use),grand=(n,len)=>n>eyes.length*(open?.12:.25) && len>8;
  const have=[c.way,...c.way.more ??= []],lit=eyes.map(()=>false),light=l=>l.reduce((n,k,i)=>{if (!k || lit[i]) return n;lit[i]=true;return n+1;},0);
  for (const d of have) {const n=light(sees(d));if (d!==c.way) d.grand=grand(n,edges[d.i].len);}
  for (let left=Math.min(open?6:4,1+Math.round(around/70))-have.length;left>0 && lit.filter(Boolean).length<eyes.length*.8;left--) {
    const gain=d=>d.seen.filter((k,i)=>k && !lit[i]).length,{len,seen,...best}=spots.filter(d=>have.every(q=>Math.hypot(q.x-d.x,q.z-d.z)>12)).sort((p,q)=>gain(q)-gain(p) || p.i-q.i)[0] ?? {seen:[]},n=seen.filter((k,i)=>k && !lit[i]).length;
    if (n<Math.max(3,eyes.length*.1)) break;
    const door={...best,grand:grand(n,len)};
    have.push(door);c.way.more.push(door);light(seen);
  }
}
/** Which of the four sides a street runs along, within 42 m of any part of it: they keep their windows, whatever the kit leaves blank elsewhere. */
export function openSides({reg,roads=[]}) {
  const [u0,v0,u1,v1]=reg.box,own=roads.filter(q=>q.road.cls!=='service').map(q=>q.road.points);
  return [[1,0],[0,1],[-1,0],[0,-1]].map(([nu,nv])=>{
    const at=(t,o)=>reg.frame.world(nu?(nu>0?u1:u0)+nu*o:u0+(u1-u0)*t,nv?(nv>0?v1:v0)+nv*o:v0+(v1-v0)*t);
    return [.06,.28,.5,.72,.94].some(t=>{
      const [x,z]=at(t,-2),[X,Z]=at(t,42),dx=X-x,dz=Z-z;
      return own.some(l=>l.some(([bx,bz],k)=>{
        if (!k) return false;
        const [ax,az]=l[k-1],p=dx*(az-z)-dz*(ax-x),q=dx*(bz-z)-dz*(bx-x);
        if (p*q>0 || p===q) return false;
        const f=p/(p-q),h=((ax+(bx-ax)*f-x)*dx+(az+(bz-az)*f-z)*dz)/(dx*dx+dz*dz);
        return h>=0 && h<=1;
      }));
    });
  });
}
/**
 * A street along one side: museums, theatres and the houses of Greek letters open on it whatever walks reach them from the lawns; other halls have a second door there.
 * r: a campus record whose sides have been read.
 */
export function streetDoor(r) {
  const {campus:c,reg}=r,ring=reg.ring,own=c.greek || /^(museum|arts)$/.test(c.use),sides=(r.face?.sides ?? []).map((s,i)=>({s,i})).filter(({s})=>s.street?.weight>.5 && s.street.d<(own?45:28) && s.party<s.len*.3);
  // A mapped walk to a door on a street settles it.
  if (!sides.length || c.way && sides.some(q=>q.i===r.front) || !own && !c.way) return;
  // Of several the long side close to its street, whichever road is the larger.
  const worth=({s})=>s.len*Math.min(1.1,s.street.weight)/(s.street.d+10),{s,i}=sides.sort((p,q)=>worth(q)-worth(p))[0];
  let best=null;
  for (let k=0;k<ring.length;k++) {
    const a=ring[k],b=ring[(k+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len;
    if (len>9 && nx*s.nx+nz*s.nz>.9 && len>(best?.len ?? 0)) best={i:k,s:len/2,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,nx,nz,len};
  }
  if (!best) return;
  const {more=[],...way}=c.way ?? {};
  if (own) {r.front=i;c.way={...best,more:c.way?[way,...more]:[]};}
  else if ([way,...more].every(m=>Math.hypot(m.x-best.x,m.z-best.z)>9)) more.push(best);
}
const at=(list,k)=>list.sort((a,b)=>a-b)[Math.floor(list.length*k)];
/** Heights in N bins of one axis: the k-th part of each, NaN where too few were seen. */
function profile(pts,axis,lo,hi,N,k,least=3) {
  const bins=Array.from({length:N},()=>[]);
  for (const p of pts) {const t=(p[axis]-lo)/(hi-lo);if (t>=0 && t<1) bins[Math.floor(t*N)].push(p[2]);}
  return bins.map(b=>b.length<least?NaN:at(b,k));
}
function archAcross(pts,box,a,step,flat,likely) {
  const b=1-a,lo=box[a],hi=box[a+2],N=Math.max(8,Math.min(48,Math.round((hi-lo)/Math.max(1.6,step)))),B=(hi-lo)/N,all=profile(pts,a,lo,hi,N,.8);
  let m=-1;
  for (let i=0;i<N;i++) if (all[i]>(all[m] ?? -Infinity)) m=i;
  if (m<0) return null;
  // How far the crown runs.
  const crown=pts.filter(p=>Math.abs(p[a]-lo-(m+.5)*B)<B*1.6),M=Math.max(4,Math.round((box[b+2]-box[b])/Math.max(2.5,step*1.5))),line=profile(crown,b,box[b],box[b+2],M,.5,1),D=(box[b+2]-box[b])/M,peak=all[m];
  let best=[0,-1],from=0;
  for (let i=0;i<=M;i++) if (!(line[i]>peak-1.5)) {if (i-from>best[1]-best[0]+1) best=[from,i-1];from=i+1;}
  let q0=box[b]+best[0]*D,q1=box[b]+(best[1]+1)*D;
  if (q1-q0<11) return null;
  // Down both sides to where the roof ends, at a wall or on a lower flat one.
  const h=profile(pts.filter(p=>p[b]>q0+D*.6 && p[b]<q1-D*.6),a,lo,hi,N,.5),side=d=>{
    let i=m;
    while (h[i+d]<=h[i]+.3) {
      const drop=h[i]-h[i+d],next=h[i+d]-h[i+2*d];
      if (peak-h[i]>1.2 && (drop>B*1.5 || Math.abs(drop)<B*.05 && !(next>B*.12))) break;
      i+=d;
    }
    return i;
  };
  let t0=lo+side(-1)*B,t1=lo+(side(1)+1)*B;
  const snap=(v,w)=>Math.abs(v-w)<2.6?w:v;
  t0=snap(t0,lo);t1=snap(t1,hi);q0=snap(q0,box[b]);q1=snap(q1,box[b+2]);
  const mid=pts.filter(p=>p[b]>q0+D*.5 && p[b]<q1-D*.5),put=(l,r)=>{const f=curved(mid,a,l,r,flat,likely);return f && {rect:a?[q0,l,q1,r]:[l,q0,r,q1],along:b,...f};};
  const whole=put(t0,t1);
  if (whole) return whole;
  // A low roof beside the hall falls so gently that it was taken for the foot of the arch: cut such shelves off.
  const foot=Math.min(...h.filter(Number.isFinite))+Math.max(1.2,(peak-Math.min(...h.filter(Number.isFinite)))*.22),shelf=(t,d)=>{const l=[t];for (let k=Math.floor((t-lo)/B+(d>0?.5:-.5));l.length<7 && h[k]<foot;k+=d) l.push(lo+(k+(d>0?1:0))*B);return l;};
  let best2=null;
  for (const l of shelf(t0,1)) for (const r of shelf(t1,-1)) {
    if (l===t0 && r===t1 || r-l<13) continue;
    const f=put(l,r);
    if (f && f.top-f.eave>(r-l)*.12 && !(f.miss>=best2?.miss)) best2=f;
  }
  return best2;
}
/** The cross-section from t0 to t1 as an arch {eave, top, miss}, or null where it is flat, lopsided or a gable. */
function curved(pts,a,t0,t1,flat,likely) {
  const W=t1-t0,n=11;
  if (W<13 || W>90) return null;
  const y=profile(pts,a,t0,t1,n,.5).map((v,i,l)=>Number.isFinite(v)?v:(l[i-1]+l[i+1])/2),x=y.map((_,i)=>(i+.5)/n*2-1),rise=y[n>>1]-(y[0]+y[n-1])/2;
  if (!y.every(Number.isFinite) || rise<Math.max(flat?1.5:1.1,W*(flat?.055:.044))) return null;
  for (let i=0;i<n>>1;i++) if (Math.abs(y[i]-y[n-1-i])>rise*.24+.45) return null;
  // Least squares of height on a curve: miss of an arch against the miss of a gable. A parapet may stand at either edge.
  const e=flat || y[0]<y[1]+.1 && y[n-1]<y[n-2]+.1?0:1,X=x.slice(e,n-e),Y=y.slice(e,n-e),m1=X.length,fit=f=>{
    const g=X.map(f),mg=g.reduce((s,v)=>s+v,0)/m1,my=Y.reduce((s,v)=>s+v,0)/m1,k=g.reduce((s,v,i)=>s+(v-mg)*(Y[i]-my),0)/g.reduce((s,v)=>s+(v-mg)**2,0);
    return {k,b:my-k*mg,miss:Math.sqrt(g.reduce((s,v,i)=>s+(my+k*(v-mg)-Y[i])**2,0)/m1)};
  },arch=[fit(t=>1-t*t),fit(t=>Math.sqrt(1-t*t))].sort((p,q)=>p.miss-q.miss)[0],gable=fit(t=>1-Math.abs(t));
  if (arch.miss>gable.miss*(likely?1:.72) || arch.miss>rise*.12+.2) return null;
  return {eave:arch.b,top:arch.b+arch.k,miss:arch.miss/rise};
}

/** A tower that stands over a pitched roof, from the cells well above its ridge: {x, z, w, top (over the ground)} or null. */
export function towerOver(obs,reg) {
  const c=obs?.cells;
  if (!c || !obs.good || obs.tree>.25) return null;
  const all=[],high=[],box=reg.box,area=c.step*c.step;
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {
    const y=c.y[j*c.cols+i]-obs.ground,x=c.x0+(i+.5)*c.step,z=c.z0+(j+.5)*c.step,[u,v]=reg.frame.local(x,z);
    if (!(y<obs.ridge+32) || !inside(u,v,reg.local)) continue;
    all.push([u,v,y]);
    if (y>obs.ridge+2.2) high.push([x,z,y]);
  }
  if (high.length>=Math.max(3,5/area)) {
    const x=high.reduce((s,q)=>s+q[0],0)/high.length,z=high.reduce((s,q)=>s+q[1],0)/high.length,r=Math.max(...high.map(q=>Math.hypot(q[0]-x,q[1]-z)));
    return r>7.5?null:{x,z,w:Math.max(3.4,Math.min(8.5,Math.sqrt(high.length)*c.step+.6)),top:Math.max(...high.map(q=>q[2]))};
  }
  // At a corner one need not pass the ridge: a pitched roof is low there, so what is high at both walls is a tower.
  let best=null;
  for (const [cu,cv] of reg.local) {
    if (Math.min(Math.abs(cu-box[0]),Math.abs(cu-box[2]))>.6 || Math.min(Math.abs(cv-box[1]),Math.abs(cv-box[3]))>.6) continue;
    const su=cu>(box[0]+box[2])/2?-1:1,sv=cv>(box[1]+box[3])/2?-1:1,line=obs.eave+Math.max(2.4,(obs.ridge-obs.eave)*.6);
    const near=all.map(([u,v,y])=>[(u-cu)*su,(v-cv)*sv,y]).filter(q=>q[0]<9 && q[1]<9),b1=2.6+c.step,at=near.filter(q=>q[0]<b1 && q[1]<b1);
    if (at.length<Math.max(3,5/area) || at.filter(q=>q[2]>line).length<at.length*.75) continue;
    // Its two free sides: how far the height holds along each wall.
    const reach=k=>{let e=0;for (let d=0;d<9;d+=c.step) {const l=near.filter(q=>q[1-k]<b1 && q[k]>=d && q[k]<d+c.step);if (!l.length && !e) continue;if (!l.length || l.filter(q=>q[2]>line).length<l.length*.5) break;e=d+c.step;}return e;},w=(reach(0)+reach(1))/2;
    if (w<2.6 || w>7.2 || Math.abs(reach(0)-reach(1))>3.4 || w>Math.min(box[2]-box[0],box[3]-box[1])*.5) continue;
    const size=Math.max(3.6,Math.min(6.4,w-.3)),top=Math.max(...at.map(q=>q[2])),[x,z]=reg.frame.world(cu+su*(size/2-.35),cv+sv*(size/2-.35));
    if (!best || top>best.top) best={x,z,w:size,top:Math.max(top,obs.ridge+.4),corner:[-su,-sv]};
  }
  return best;
}

