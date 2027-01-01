// What a street wears and how light it is: one answer from the photograph along its whole reading stretch, what its state builds
// with, the stone of the region and the street's own luck. Every tile that holds the street reads the same stretch, so all agree.
import {samples} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {decide} from '../../world/feature-evidence.js';
import {readingStretch} from './network.js';
import {CONCRETE_SHARE} from './pavement-table.js';
import {CHIPS,roadFinish} from './surface.js';

const CLASS={motorway:0,trunk:1,primary:2,secondary:3,tertiary:4,residential:5,unclassified:5,living_street:5};
// Worn asphalt shows its stone. Basalt, trap and greenstone of both coasts' uplands are dark, the limestone and dolomite between the
// Appalachians and the plains pale; in the dry West the sun bleaches the binder. FIPS codes. Seen in 319 street photographs too:
// Virginia, New Jersey and Washington are the darkest, New England and Oregon between those and the rest.
const DARK=new Set([11,15,24,34,42,51,53]),DUSKY=new Set([9,10,16,25,41,44]),PALE=new Set([1,5,12,17,18,19,20,21,29,31,39,40,46,47,48,55]),SUN=new Set([4,8,30,32,35,49,56]);
// Who sprays tar and strews chips on the roads of the country instead of laying new asphalt: of ten such roads about six across the plains, the
// mountains and Texas, one or two in New England and the corn belt's concrete states, four elsewhere. Practice as highway people tell it, not a count.
const CHIPPED=new Set([4,8,16,20,30,31,32,35,38,40,41,46,48,49,53,56]),SELDOM=new Set([9,10,11,12,15,19,23,24,25,33,34,44,50]),QUIET={trunk:.3,primary:.45,secondary:.75};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Stirred once more: 1st, 2nd and 3rd Street, or ways mapped one after the other, else all draw the same.
const luck=(text,salt)=>{let h=hashString(`${salt}|${text}`);h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return ((h^h>>>16)>>>0)/4294967296;};
/** Of a bell curve with spread 1: the sum of three draws. */
const bell=(text,salt)=>2*(luck(text,salt)+luck(text,salt+'b')+luck(text,salt+'c')-1.5);

const read=new WeakMap();
const grey=(r,g,b)=>{const max=Math.max(r,g,b);return (max-Math.min(r,g,b))/Math.max(30,max)<.2;};
/** A road's own readings along `stretch`: {light: their middle brightness (0..255), spread: between the fifth from below and the fifth from
 *  above}, null where trees or shade hide it, undefined where this tile holds no photograph. */
function reading(imagery,stretch) {
  let held=read.get(imagery);
  if (!held) read.set(imagery,held=new Map());
  const a=stretch[0],b=stretch[stretch.length-1],key=`${a[0].toFixed(1)},${a[1].toFixed(1)},${b[0].toFixed(1)},${b[1].toFixed(1)},${stretch.length}`;
  if (held.has(key)) return held.get(key);
  const counts=new Uint16Array(256),c=[0,0,0];
  let n=0,l=null,all=0,bare=0;
  for (const p of samples(stretch,4)) for (let o=-1.5;o<=1.5;o+=1.5) {
    all++;
    if (!imagery.color(p.x-p.dz*o,p.z+p.dx*o,c)) {bare++;continue;}
    const v=c[0]*.3+c[1]*.59+c[2]*.11;
    if (v>55 && grey(c[0],c[1],c[2])) {counts[Math.min(255,v|0)]++;n++;}
  }
  const at=share=>{let v=0;for (let k=Math.floor(n*share);k>=counts[v];v++) k-=counts[v];return v;};
  if (bare>all*.25) l=undefined;
  else if (n>8) l={light:at(.5),spread:at(.8)-at(.2)};
  held.set(key,l);
  return l;
}

const EVEN=170; // brighter than this an aerial shows concrete, bleached stone or glare
/**
 * Bare concrete? The survey's share for such a street is the opening bet, and its log-odds carry just the weight they were found
 * to have in 280 street photographs (1.02). An aerial 25 shades lighter than 150 nearly doubles the odds, on local streets a quarter
 * more: the photographs would bear half as much again, but then one street in ten changed its stone at a crossing for a shade.
 * Streets of one name were poured together: they share their luck, a little. A poured road is even from end to end: of 39 bright and even
 * ones in photographs (spread) ten were concrete, of 15 bright ones that go from light to dark along them one.
 */
export function concreteOdds({state=0,rural=false,cls,name='',light=null,spread=null}) {
  const row=CONCRETE_SHARE[state] ?? CONCRETE_SHARE[0],share=clamp(row[(CLASS[cls] ?? 5)+(rural?6:0)]/100,.004,.97);
  return .6+1.02*Math.log(share/(1-share))+((CLASS[cls] ?? 5)<5?.6:.25)*(clamp(light ?? 160,70,215)-150)/25+(name?.35*bell(name,'pour'):0)+(spread==null || !(light>EVEN)?0:spread<15?.5:spread>50?-.6:0);
}

/**
 * How worn and pale asphalt looks, 0 (laid this year) to 1 (bleached). Of all that is known of a street the country over, one thing told most
 * in 185 street photographs, in the half it was found in and as well in the other (rank correlation .42 and .46): whether it runs through a
 * town or through open country, where it lies in the sun and is laid anew half as often. That is a whole step of five. The stone of the region
 * is worth a fifth of a step, an aerial, held against the brightest things in the same picture, a tenth: it is older than the coat. The year
 * of the last works moves it where the inventory has one; the rest is each street's own. How great the road is does not come in here: the
 * shader says that, and a way may change its class where its pavement runs on.
 */
function weathered({state=0,name='',light=null,pave=null,rural=false},paler=1) {
  const stone=DARK.has(state)?-.08:DUSKY.has(state)?-.04:PALE.has(state)?.06:SUN.has(state)?.02:0,open=rural?.2:0;
  // Not in open country: a road there is laid anew half as often, and black between pale fields it is the first thing one sees when luck is wrong.
  if (name && !rural && !pave?.year && luck(name,'seal')<.04) return .03+.1*luck(name,'sealed');
  // Works of the last three years: near black. After ten the binder is off the stones; after that a road only pales slowly.
  const since=pave?.year?clamp((2025-pave.year)/14,0,1):null,known=since==null?0:.5*(Math.sqrt(since)-.72)+(pave.worn?.06:0);
  // Of the streets an aerial shows pale one in four is dark from the ground, of the middling ones three in five; more it does not tell.
  const seen=light==null?.03:.08*clamp((light-155)/20,0,1);
  // What nothing tells is a name's luck. Short of new black no street is taken for much darker than its region's.
  const own=name?(since==null?.17:.12)*bell(name,'year'):0,level=.48+stone+open+known+seen+own*(own>0?paler:1);
  return clamp(level,since!=null && since<.3?.02:.2,.88);
}
/**
 * The same of asphalt as it is seen. Luck had made one street in four as pale as concrete; of 15 asphalt roads in photographs none gave back half
 * of what its white paint does, the middle one a quarter. So luck makes a street paler by a third of what it makes another darker, and from .55 on the scale is drawn in, so that
 * the palest stand near .65 and still differ. How cracked and how bare of paint a street is was counted on the whole scale and stays there.
 */
export function asphaltLevel(known) {
  const level=weathered(known,1/3);
  return level>.55?.55+.3*(level-.55):level;
}
/** What a level gives back of the light (render/ground-materials.js has the same line). */
export const asphaltTone=level=>.045+.32*level**1.3;

/** How a street has broken up (the lane sheet draws it, render/lane-sheet.js): not at all to speak of, a crack here and there, everywhere and
 *  left open, everywhere and filled with tar. */
export const STATE={sound:0,few:1,broken:2,sealed:3};
// Where the ground freezes deep enough every winter that road crews seal cracks as a matter of course.
const COLD=new Set([8,9,16,17,18,19,23,25,26,27,30,31,33,34,36,38,39,42,44,46,49,50,55,56]);
/**
 * The condition of a street, one job from end to end: new (black, whole), fair (a crack here and there), worn (cracks everywhere, stones coming
 * out), sealed (the same, filled with tar) or patched (cut open for mains and services and closed again many times over). Seen in 187 street
 * photographs: no crack to speak of on two streets of three, plain ones everywhere on one in ten (but on 7 of the 162 that no inventory calls worn), tar on one in fourteen. Of dark streets none had
 * any, of the palest every second; and every one of the nine the inventory calls rough or cracked was. Who looks after a road tells what is
 * done about it: a state seals its freeways and trunk roads (hardly ever an open crack there), and most of all where water freezes in them; a
 * town cuts up its streets for pipes, the more the busier they are. Sealed is not sealed all over: of the thirteen with tar nine had a seam or
 * a line or two of it, none of the fourteen great roads more, and only four of 185 streets wore loop after loop. So most sealed streets
 * count as those with a few cracks, and only the four are drawn as sealed: a net of tar on a smooth road is the first thing one sees.
 * {cracked: STATE, patched, faded: how much of its paint is gone, 0..1, worn: its level}. The same from every tile: no picture is asked.
 */
export function pavementState({state=0,cls,name='',way='',pave=null,rural=false,aadt=0}) {
  const level=weathered({state,name,pave,rural}),great=CLASS[cls]<2,job=name || (way?`way ${way}`:'');
  const any=pave?.worn?1:clamp(.95*level-.12,0,.62)*(pave?.year>2020?.2:1),worst=pave?.worn?.5:.1; // half as many as counted where nobody says so: cracks on a smooth road strike the eye, missing ones do not
  const at=job?luck(job,'cracks'):.5,bad=at<any*worst;
  // What has become of the cracks of a street in a bad way.
  const cold=COLD.has(state),seal=great?(cold?.9:.7):cold?.5:.22,cut=great?0:rural?.12:aadt>4000?.34:.26,fate=job?luck(job,'fate'):.5;
  const cracked=at>=any?STATE.sound:!bad?STATE.few:fate<(great?0:.35)?STATE.sealed:fate<seal?STATE.few:STATE.broken;
  // A town's street that is merely old may have its share of cuts too.
  const patched=cracked===STATE.broken?fate>1-cut:cracked===STATE.few && !great && !rural && fate>.9;
  // The great roads are painted anew every year or two. Nor is paint taken for old where only luck says so: most lines in photographs are
  // sharp. Whole wear is for a road the inventory calls worn.
  const old=pave?.worn || pave?.year && pave.year<2012,faded=clamp(1.1*(level-.42)+(old && cracked===STATE.broken?.3:0)+.5*(name?luck(name,'paint'):.4)-.1,0,1)*(great?.4:1)*(old?1:.45);
  return {cracked,patched,faded,worn:level};
}

/** Is this street of the country chip sealed? known: {state, name, aadt}. */
export const chipped=({state,name='',way='',cls,aadt=0,pave=null})=>CLASS[cls]>0 && !(aadt>6000) && pave?.stone!==4 &&
  luck(name || `way ${way}`,'chips')<(CHIPPED.has(state)?.6:SELDOM.has(state)?.15:.4)*(QUIET[cls] ?? 1);

const place=(housing,[x,z])=>housing?.at?.(x,z)?.state ?? 0;
// The survey counts a street as a town's by the people around, not by the houses along it: a works road is a town street.
const country=(housing,[x,z],thin)=>housing?.town?!housing.town(x,z):Boolean(thin);
const middle=stretch=>stretch[stretch.length>>1];
/** Settles which unnamed pavements of the network are concrete (edge.likelySurface, which roadFinish reads). */
export function choosePavement(tile,edges) {
  const {imagery}=tile;
  // A bridge has no cover of its own to hold how worn it is (ground/age.js): below it lies ground. An aerial is not asked, so all tiles agree.
  // Nor does each tile count the same houses along a street: whether it runs through open country (ditches.js) is told by its people.
  for (const edge of edges) edge.open=country(tile.housing,middle(edge.reading ?? edge.points),edge.rural);
  for (const edge of edges) if (CLASS[edge.cls]!==undefined) Object.assign(edge,pavementState(knownOf(tile.housing,edge,middle(edge.reading ?? edge.points))));
  for (const edge of edges) if (edge.bridge) edge.deckAge=(roadFinish(edge)===3?weathered:asphaltLevel)(knownOf(tile.housing,edge,middle(edge.reading ?? edge.points)));
  if (!imagery?.color) return;
  for (const edge of edges) {
    if (CLASS[edge.cls]===undefined || edge.bridge || roadFinish(edge) || edge.likelySurface) continue;
    const stretch=edge.reading,known=knownOf(tile.housing,edge,middle(stretch));
    if (known.rural && !edge.curbed && !edge.freeway && !edge.link && mayBeChips(edge) && chipped(known)) {edge.likelySurface='chipseal';decide(tile,'pavement',edge.id,CHIPS);continue;}
    if (!unnamed(edge) && !uncovered(edge)) continue;
    const seen=reading(imagery,stretch);
    // A street beyond this tile's photographs is not laid here either: the tiles that lay it hold them.
    if (seen===undefined) continue;
    // Under a roof of trees the photograph says nothing, and the odds speak alone.
    if (poured(edge,{...known,...seen})) edge.likelySurface='concrete';
    decide(tile,'pavement',edge.id,edge.likelySurface==='concrete'?1:0);
  }
}
const knownOf=(housing,road,p)=>({state:place(housing,p),rural:country(housing,p,road.rural),cls:road.cls,name:road.name,way:road.osm,aadt:road.aadt,pave:road.facts?.pave});
const says=(road,may)=>[road.facts?.surface,road.streetTags?.surface,road.surface].every(tag=>!tag || may.test(tag));
/** Nobody has said what it is made of: neither the map nor the inventory. */
const unnamed=road=>!road.facts?.pave?.stone && says(road,/^paved$/);
// Asphalt over concrete, says the inventory: of thirteen such roads in photographs three were bare concrete still, all pale and even in the
// aerial. Works of the last years are taken at their word.
const uncovered=road=>road.facts?.pave?.stone===4 && !(road.facts.pave.year>2020) && says(road,/^paved$/);
const poured=(road,known)=>(unnamed(road) || uncovered(road) && known.light>EVEN && known.spread<15) && concreteOdds(known)>0;
// Whoever maps or counts roads calls chip seal asphalt.
const mayBeChips=road=>says(road,/^(paved|asphalt)$/);
const isSlab=(road,known)=>roadFinish(road)===3 || !roadFinish(road) && poured(road,known);
const slabWays=new WeakMap(),noSlabs=new Set();
/** The mapped ways of a network that were laid in concrete, by their number (0 where it is not known). */
const slabsOf=network=>{
  if (!network) return noSlabs;
  let ways=slabWays.get(network);
  if (!ways) slabWays.set(network,ways=new Set(network.edges.filter(edge=>edge.osm && roadFinish(edge)===3).map(edge=>edge.osm)));
  return ways;
};
/** Concrete, gravel, earth and stone keep the whole scale: only asphalt is drawn in. What was laid on a way (choosePavement) says which it is. */
const isTarred=({network},road)=>!slabsOf(network).has(road.osm) && (roadFinish(road)===0 || roadFinish(road)===CHIPS);

/** The level (0..1) of a mapped road, noted for the seams tool; null where nothing can be read of it. */
export function pavementLevel(tile,road) {
  const stretch=readingStretch(road.read ?? road.points),light=reading(tile.imagery,stretch)?.light;
  if (light==null) return null;
  return decide(tile,'age',`${road.id}:${Math.round(road.box[0])},${Math.round(road.box[1])}`,
    (isTarred(tile,road)?asphaltLevel:weathered)({...knownOf(tile.housing,road,middle(stretch)),light}));
}

/** Linear colour of a street seen from afar, as render/ground-materials.js mixes it close up. */
export function farPavement(housing,road,light,spread=null) {
  const p=middle(road.points),known={...knownOf(housing,road,p),light,spread};
  const slab=CLASS[road.cls]!==undefined && isSlab(road,known),level=(slab?weathered:asphaltLevel)(known),great=CLASS[road.cls]<2?.87:1,tone=slab?.215+.06*level:asphaltTone(level)*great;
  return slab?[tone,tone*.965,tone*.89]:[tone*.967,tone*.992,tone*(.968-.06*level)];
}
