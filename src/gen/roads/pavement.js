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
const luck=(text,salt)=>(hashString(`${salt}|${text}`)>>>0)/4294967296;
/** Of a bell curve with spread 1: the sum of three draws. */
const bell=(text,salt)=>2*(luck(text,salt)+luck(text,salt+'b')+luck(text,salt+'c')-1.5);

const read=new WeakMap();
const grey=(r,g,b)=>{const max=Math.max(r,g,b);return (max-Math.min(r,g,b))/Math.max(30,max)<.2;};
/** The middle brightness (0..255) of a road's own readings along `stretch`, null where trees or shade hide it, undefined where this tile holds no photograph. */
function brightness(imagery,stretch) {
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
  if (bare>all*.25) l=undefined;
  else if (n>8) {l=0;for (let k=n>>1;k>=counts[l];l++) k-=counts[l];}
  held.set(key,l);
  return l;
}

/**
 * Bare concrete? The survey's share for such a street is the opening bet, and its log-odds carry just the weight they were found
 * to have in 280 street photographs (1.02). An aerial 25 shades lighter than 150 nearly doubles the odds, on local streets a quarter
 * more: the photographs would bear half as much again, but then one street in ten changed its stone at a crossing for a shade.
 * Streets of one name were poured together: they share their luck.
 */
export function concreteOdds({state=0,rural=false,cls,name='',light=null}) {
  const row=CONCRETE_SHARE[state] ?? CONCRETE_SHARE[0],share=clamp(row[(CLASS[cls] ?? 5)+(rural?6:0)]/100,.004,.97);
  return .6+1.02*Math.log(share/(1-share))+((CLASS[cls] ?? 5)<5?.6:.25)*(clamp(light ?? 160,70,215)-150)/25+(name?.55*bell(name,'pour'):0);
}

/**
 * How worn and pale asphalt looks, 0 (laid this year) to 1 (bleached). Of 248 asphalt streets seen from the ground the stone of the region
 * tells most (rank correlation .55 in one half of them, .58 in the other). An aerial tells next to nothing more, held against the paint, the
 * grass or the brightest things in the same picture (.06 at best): it is older than the coat. The year of the last works moves it where the
 * inventory has one; the rest is each street's own. How great the road is does not come in here: the shader says that, and a way may
 * change its class where its pavement runs on.
 */
export function asphaltLevel({state=0,name='',light=null,pave=null}) {
  const stone=DARK.has(state)?-.14:DUSKY.has(state)?-.07:PALE.has(state)?.12:SUN.has(state)?.1:0;
  if (name && !pave?.year && luck(name,'seal')<.06) return .03+.1*luck(name,'sealed');
  // Works of the last three years: near black. After ten the binder is off the stones; after that a road only pales slowly.
  const since=pave?.year?clamp((2025-pave.year)/14,0,1):null,known=since==null?0:.5*(Math.sqrt(since)-.72)+(pave.worn?.06:0);
  // Of the streets an aerial shows pale one in four is dark from the ground, of the middling ones three in five; more it does not tell.
  const seen=light==null?.03:.08*clamp((light-155)/20,0,1);
  // What nothing tells is a name's luck. Short of new black no street is taken for much darker than its region's.
  const level=.47+stone+known+seen+(name?(since==null?.17:.12)*bell(name,'year'):0);
  return clamp(level,since!=null && since<.3?.02:.2,.98);
}
/** What a level gives back of the light (render/ground-materials.js has the same line). */
export const asphaltTone=level=>.045+.255*level**1.3;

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
  for (const edge of edges) if (edge.bridge) edge.deckAge=asphaltLevel(knownOf(tile.housing,edge,middle(edge.reading ?? edge.points)));
  if (!imagery?.color) return;
  for (const edge of edges) {
    if (CLASS[edge.cls]===undefined || edge.bridge || roadFinish(edge) || edge.likelySurface) continue;
    const stretch=edge.reading,known=knownOf(tile.housing,edge,middle(stretch));
    if (known.rural && !edge.curbed && !edge.freeway && !edge.link && mayBeChips(edge) && chipped(known)) {edge.likelySurface='chipseal';decide(tile,'pavement',edge.id,CHIPS);continue;}
    if (!unnamed(edge)) continue;
    const light=brightness(imagery,stretch);
    // A street beyond this tile's photographs is not laid here either: the tiles that lay it hold them.
    if (light===undefined) continue;
    // Under a roof of trees the photograph says nothing, and the odds speak alone.
    if (concreteOdds({...known,light})>0) edge.likelySurface='concrete';
    decide(tile,'pavement',edge.id,edge.likelySurface==='concrete'?1:0);
  }
}
const knownOf=(housing,road,p)=>({state:place(housing,p),rural:country(housing,p,road.rural),cls:road.cls,name:road.name,way:road.osm,aadt:road.aadt,pave:road.facts?.pave});
const says=(road,may)=>[road.facts?.surface,road.streetTags?.surface,road.surface].every(tag=>!tag || may.test(tag));
/** Nobody has said what it is made of: neither the map nor the inventory. */
const unnamed=road=>!road.facts?.pave?.stone && says(road,/^paved$/);
// Whoever maps or counts roads calls chip seal asphalt.
const mayBeChips=road=>says(road,/^(paved|asphalt)$/);

/** The level (0..1) of a mapped road, noted for the seams tool; null where nothing can be read of it. */
export function pavementLevel(tile,road) {
  const stretch=readingStretch(road.read ?? road.points),light=brightness(tile.imagery,stretch);
  if (light==null) return null;
  return decide(tile,'age',`${road.id}:${Math.round(road.box[0])},${Math.round(road.box[1])}`,
    asphaltLevel({state:place(tile.housing,middle(stretch)),name:road.name,light,pave:road.facts?.pave}));
}

/** Linear colour of a street seen from afar, as render/ground-materials.js mixes it close up. */
export function farPavement(housing,road,light) {
  const p=middle(road.points),known={...knownOf(housing,road,p),light},finish=roadFinish(road);
  const slab=CLASS[road.cls]!==undefined && (finish===3 || unnamed(road) && !finish && concreteOdds(known)>0);
  const level=asphaltLevel(known),great=CLASS[road.cls]<2?.87:1,tone=slab?.215+.06*level:asphaltTone(level)*great;
  return slab?[tone,tone*.965,tone*.89]:[tone,tone*(.992-.012*level),tone*(.985-.075*level)];
}
