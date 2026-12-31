// Which business stands in which building, from place points. Pure and deterministic: every tile that can see a
// building and its surroundings comes to the same answer.
import {BRANDS,commercialType,recipeById} from './catalogue.js';
import {departmentOf,fold,kindWord,sameBusiness,signText,unfit} from './names.js';
import {edgeDistance,inside,orientedBox} from '../buildings/poly.js';

/** The recipe a place record supports, or null. Its own brand speaks first, then its name. */
const recipes=new WeakMap();
export function recipeFor(place) {
  if (!recipes.has(place)) recipes.set(place,findRecipe(place));
  return recipes.get(place);
}
function findRecipe(place) {
  for (const text of [place.brand,place.name]) {
    const t=fold(text);
    if (!t) continue;
    const r=BRANDS.find(q=>q.match.test(t));
    // A name alone must be in the right line of work: "Shell Knob Dental" is no filling station.
    if (r?.id==='caseys' && /bar|pub|cater/.test(place.category)) continue;
    if (r && (text===place.brand || suits(r,place) && t.split(' ').length<6)) return r;
  }
  return recipeById(commercialType(place));
}
const LINES={food:/restaurant|eatery|food|coffee|cafe|bakery|ice_cream|sandwich|burger|pizza|donut|chicken|drive|bar/,fuel:/fuel|gas|convenience|car_wash|truck_stop|service_station|store/,
  shop:/shop|store|retail|grocery|supermarket|pharmacy|market|warehouse|depot|department|hardware|electronics|vehicle|auto|tire|oil|beauty|hair|salon|insurance|mobile|sporting|supply/,
  money:/bank|credit|financ|atm/,post:/post|ship|mail|print/,sport:/gym|fitness|sport|health_club/,desk:/tax|insurance|account|financ/,storage:/storage/,rent:/rental|rent_a|car_dealer|automotive/,stay:/hotel|motel|lodging|inn|accommodation/};
function suits(r,place) {
  const kinds=[place.category,...(place.kinds ?? [])].join(' ');
  if (!kinds.trim()) return true;
  if (r.hotel) return LINES.stay.test(kinds);
  // A convenience store may be indexed under its pizza counter.
  if (r.id==='caseys' && /pizza_restaurant|pizza_delivery_service/.test(kinds)) return true;
  if (r.fuel) return LINES.fuel.test(kinds) || LINES.shop.test(kinds);
  if (r.line) return LINES[r.line].test(kinds);
  return LINES.food.test(kinds) || LINES.shop.test(kinds);
}
export const isFuel=place=>/fueling_station|gas_station|truck_stop/.test([place.category,...(place.kinds ?? [])].join(' ')) || Boolean(recipeFor(place)?.fuel);

const HOMES=new Set(['house','mobilehome','rowhouse','townhouse','tripledecker','garage','shed','strip-garage','apartment']);
const SHARED=new Set(['strip','mainstreet','office','tower','midrise']);
/** How well a line of work suits a kind of building, 0..1. */
function fits(place,kind,area) {
  const k=[place.category,...(place.kinds ?? [])].join(' ');
  if (kind==='bigbox' && /mobile_phone|cellular|wireless/.test(k+' '+(place.name ?? '').toLowerCase())) return 0;
  if (kind==='bigbox') return /department_store|superstore|supermarket|grocery|warehouse_store|home_improvement|hardware_home|furniture|discount|electronics|sporting|wholesale|building_supply|pet_store/.test(k)?1:/restaurant|salon|clinic|eye|optom|pharmacy|coffee|eatery|jewelry/.test(k)?0:.4;
  if (kind==='pad') return /restaurant|eatery|coffee|bank|fuel|gas|convenience|oil|car_wash|pharmacy|tire/.test(k)?1:/flooring|contractor|consult|real_estate|legal|account/.test(k)?.15:.5;
  if (kind==='retail') return /store|shop|restaurant|clinic|veterinar|convenience|bank|auto/.test(k)?.8:.4;
  if (kind==='warehouse') return /manufactur|wholesal|supplier|storage|contractor|b2b|industrial|equipment|auto|moving|distribut/.test(k)?1:.3;
  if (kind==='school') return /school|college|university|education/.test(k)?1:0;
  if (kind==='church') return /worship|church|religio|mosque|synagogue|temple/.test(k)?1:0;
  if (kind==='hotel') return /hotel|motel|lodging|inn/.test(k)?1:0;
  if (kind==='civic') return /government|library|fire|police|community|museum|hospital|clinic|school|worship|recreation|center|medical/.test(k)?.8:.2;
  // Shops and counters have the street bays; desks are upstairs.
  if (/consult|legal|law|real_estate|financial_service|accountant|advert|software|b2b|contractor|staffing|employment|design_service|business_management|counsel|psycholog/.test(k)) return .05;
  if (/restaurant|eatery|store|shop|salon|barber|clinic|dent|bank|gym|fitness|pharmacy|coffee|bar|laundry|veterinar|school|studio/.test(k)) return .8;
  return area>0?.4:0;
}
const CENTRE=/\b(plaza|mall|shopping (center|centre)|town ?cent(er|re)|marketplace|square|commons|crossing|crossings|village|shoppes?|center|office park|professional (building|center)|tower|building|court)\b/i;
/** A name of a place with several businesses, not of one of them. */
export const isCentre=name=>CENTRE.test(name);

// Dense blocks can have hundreds of businesses and outlines. Index each
// expanded footprint in input order so equal-distance ties never change.
function nearbyBuildings(buildings) {
  const bins=new Map(),key=(i,j)=>i*1000003+j;
  for (const b of buildings) {
    const [w,n,e,s]=b.box;
    const i0=Math.floor((w-34)/64),j0=Math.floor((n-34)/64);
    const i1=Math.floor((e+34)/64),j1=Math.floor((s+34)/64);
    // Avoid indexing a very large or invalid multipolygon.
    if (!Number.isFinite(i0+j0+i1+j1) || i1-i0>32 || j1-j0>32) return null;
    for (let i=i0;i<=i1;i++) for (let j=j0;j<=j1;j++) {
      const id=key(i,j),list=bins.get(id);
      if (list) list.push(b);else bins.set(id,[b]);
    }
  }
  return p=>bins.get(key(Math.floor(p.x/64),Math.floor(p.z/64))) ?? [];
}

/**
 * buildings: [{id, ring, box, area, kind, center, name, front:[nx,nz] | null}]
 * -> Map id -> {anchor, tenants:[{text, brand (recipe id or ''), place, x, z, side}], centre:'', fuel:boolean}
 */
export function assignPlaces(buildings,places) {
  const out=new Map(),shops=buildings.filter(b=>!HOMES.has(b.kind) && b.kind!=='tank' && b.kind!=='parking');
  const given=new Map(),fit=places.filter(p=>!unfit(p)),stations=fit.filter(isFuel);
  const nearby=fit.length>24 && fit.length*buildings.length>12500?nearbyBuildings(buildings):null;
  for (const place of fit) {
    let best=null,least=Infinity,next=Infinity;
    for (const b of nearby?nearby(place):buildings) {
      const [w,n,e,s]=b.box;
      if (place.x<w-34 || place.x>e+34 || place.z<n-34 || place.z>s+34) continue;
      const within=inside(place.x,place.z,b.ring),d=within?0:edgeDistance(place.x,place.z,b.ring);
      const home=HOMES.has(b.kind);
      // A business recorded in a house is run from home; it takes the house, not the shop next door.
      if (home && !within) continue;
      if (!home && b.area<28 && !isFuel(place)) continue;
      const cost=d+(b.kind==='canopy' && !isFuel(place)?9:0)+(home?1:0);
      if (d>(b.area>2500?34:26)) continue;
      if (cost<least) {next=least;least=cost;best=b;}
      else next=Math.min(next,cost);
    }
    if (!best || HOMES.has(best.kind) && !best.readTenants) continue;
    // A parking-lot pin or a pin between two shops does not identify
    // the wall. A matching building label is independent support.
    if (!isFuel(place) && (least>4.5 || next-least<.75) && !(best.name && sameBusiness(best,place))) continue;
    if (!given.has(best)) given.set(best,[]);
    given.get(best).push({place,d:least});
  }
  // A filling station is a roof on posts and a shop: whichever holds the record, both belong to it.
  const fuel=new Map();
  for (const b of shops) {
    if (b.kind!=='canopy' || b.area<38 || !stations.length) continue;
    let found=null,lone;
    for (const place of stations) {
      const d=inside(place.x,place.z,b.ring)?0:edgeDistance(place.x,place.z,b.ring);
      // At a truck stop the pin is in the shop, a wide forecourt away from the pumps: it counts where it is the only station about (null: more than one).
      if (d>=46) {if (d<105 && lone!==null) lone=lone===undefined || recipeFor(lone)===recipeFor(place)?lone && lone.confidence>=place.confidence?lone:place:null;continue;}
      // Directly mapped pumps carry their own identity. A neighbouring
      // convenience chain may have a higher place confidence and its own
      // canopy, even when the two stations share an entrance.
      const direct=d<1 && place.confidence>=.75 && /gas_station|fueling_station|truck_stop/.test(place.category);
      const score=rank(place,d)+(direct?.55:0)+(b.name && (sameBusiness(b,place) || recipeFor(place)?.match?.test(fold(b.name)))?.85:0);
      if (!found || score>found.score) found={place,score};
    }
    if (!found && lone && b.area>150 && lone.confidence>=.75 && recipeFor(lone)?.fuel && !shops.some(o=>o!==b && o.kind!=='canopy' && o.area>45 && inside(lone.x,lone.z,o.ring) && HOMES.has(o.kind))) found={place:lone};
    if (found) {
      // An awning or narrow link beside the same shop is not a pump roof.
      const {w,d}=orientedBox(b.ring);
      // One row of pumps has a slim roof, and it stands clear of every wall with the record right by it.
      const slim=()=>d>=5 && w/d<7 && edgeDistance(found.place.x,found.place.z,b.ring)<16 && shops.every(o=>o===b || o.kind==='canopy' || o.box[0]>b.box[2]+4 || o.box[2]<b.box[0]-4 || o.box[1]>b.box[3]+4 || o.box[3]<b.box[1]-4 || Math.min(...o.ring.map(q=>edgeDistance(...q,b.ring)),...b.ring.map(q=>edgeDistance(...q,o.ring)))>3.5);
      if (d>=4.6 && w>=7 && (d>=7 || w/d<4 || slim())) fuel.set(b,found.place);
    }
  }
  // A provisional home still blocks lending a pin to the neighbour. Let
  // the planner see its listings without assigning the home a business.
  const homes=buildings.filter(b=>b.readTenants && HOMES.has(b.kind) && given.has(b));
  for (const b of homes.length?shops.concat(homes):shops) {
    const list=(given.get(b) ?? []).slice(),mapped=fold(b.name);
    const score=({place,d})=>{
      const name=fold(place.name),match=mapped && (name===mapped || (' '+name+' ').includes(` ${mapped} `) || (' '+mapped+' ').includes(` ${name} `))?.7:0;
      return place.confidence+(place.brand?.35:0)+(recipeFor(place)?.match?.25:0)+match+fits(place,b.kind,b.area)*.45-Math.min(.4,d*.016);
    };
    const ranked=list.map(c=>({...c,score:score(c)})).sort((p,q)=>q.score-p.score || (p.place.id<q.place.id?-1:1)).slice(0,60),kept=[];
    for (const c of ranked) {
      if (kept.some(k=>sameBusiness(k.place,c.place) || departmentOf(c.place,k.place) || renamed(k.place,c.place))) continue;
      kept.push(c);
    }
    let centre='';
    for (let i=kept.length-1;i>=0;i--) if (CENTRE.test(kept[i].place.name) && !kept[i].place.brand && /^(|shopping|shopping_center|shopping_mall|real_estate.*|office.*|professional_service|commercial.*)$/.test(kept[i].place.category ?? '') && (kept.length>1 || SHARED.has(b.kind))) {
      centre=signText(kept[i].place);
      kept.splice(i,1);
    }
    const station=fuel.get(b);
    if (b.kind==='canopy') {
      if (station) out.set(b.id,{anchor:tenant(station),tenants:[],centre:'',fuel:true});
      else if (kept.length) out.set(b.id,{anchor:null,tenants:[],centre:'',fuel:false});
      continue;
    }
    // A long, unlabelled pad can hold two shops. Only split when
    // separate, high-confidence interior listings support both units.
    const pair=b.kind==='pad' && !mapped && b.area>380 && kept.length>1 &&
      kept.slice(0,2).every(c=>!c.d && c.place.confidence>=.9 && !isFuel(c.place)) &&
      Math.hypot(kept[0].place.x-kept[1].place.x,kept[0].place.z-kept[1].place.z)>11 &&
      orientedBox(b.ring).w>30;
    const shared=pair || SHARED.has(b.kind) || b.kind==='retail' && kept.length>1 && b.area>380;
    const tenants=kept.map(c=>tenant(c.place)).filter(t=>t.text);
    if (b.readTenants && tenants.length>1) b.readTenants(tenants,centre);
    if (HOMES.has(b.kind) || !tenants.length && !centre) continue;
    let anchor=null;
    if (!shared) anchor=tenants[0] ?? null;
    else if (kept.length===1 && score(kept[0])>1.25) anchor=tenants[0];
    out.set(b.id,{anchor,tenants:shared?tenants:b.kind==='bigbox'?tenants.slice(0,4).filter((t,i)=>!i || t.brand && t.place.confidence>.9 && fits(t.place,'bigbox',b.area)<.5):tenants.slice(0,1),centre,fuel:false});
  }
  onceInARow(shops,out);
  // A place point in the shop is at least as useful as one under the canopy.
  // Do not lend a brand to a nearby shed, school or occupied strip.
  for (const [canopy,place] of fuel) {
    let best=null,least=Infinity,known=null,named=null,host=null;
    const brand=recipeFor(place);
    for (const b of shops) {
      // Between the street and the pumps a low house of shops or desks is the station's own too, if nothing says otherwise.
      const other=/^(mainstreet|office|midrise)$/.test(b.kind) && b.area<650 && !(b.height>9);
      if (!other && !/^(pad|retail|strip|warehouse|commercial|fuel|civic)$/.test(b.kind) || b.area<45 || b.area>1500) continue;
      const biz=out.get(b.id),match=biz?.anchor && sameBusiness(biz.anchor.place,place);
      const [w,n,e,s]=canopy.box;
      // A convenience shop under a name of its own by a brand's pumps keeps its name, and is their shop.
      if (!match && biz?.anchor && b.area<800 && /convenience|gas_station|fueling_station|truck_stop|food_mart/.test(biz.anchor.place.category ?? '') && b.box[0]<e+30 && b.box[2]>w-30 && b.box[1]<s+30 && b.box[3]>n-30) {
        const d=Math.min(...b.ring.map(q=>edgeDistance(...q,canopy.ring)));
        if (d<30 && (!host || d<host.d)) host={biz,d,b};
        // Two records of one station, an old one and the present: the surer names the pumps as well.
        const own=biz.anchor.place,pumps=out.get(canopy.id);
        if (d<30 && pumps && recipeFor(own)?.fuel && /gas_station|fueling_station|truck_stop/.test(own.category) && own.confidence>place.confidence) pumps.anchor=biz.anchor;
      }
      if (!match && (biz || b.kind==='civic')) continue;
      if (b.box[0]>e+46 || b.box[2]<w-46 || b.box[1]>s+46 || b.box[3]<n-46) continue;
      const agrees=b.name && (sameBusiness(b,place) || brand?.text && fold(b.name)===fold(brand.text));
      if (!match && b.name && !agrees) continue;
      const d=Math.min(...b.ring.map(q=>edgeDistance(...q,canopy.ring)),...canopy.ring.map(q=>edgeDistance(...q,b.ring)));
      if (match && d<46 && (!known || d<known.d)) known={biz,d};
      if (agrees && d<34 && (!named || d<named.d)) named={b,d};
      // The shop is the full-size building beside the pumps, not a shelter, a shed or a kiosk that stands a little nearer.
      const cost=d+Math.max(0,240-b.area)*.06+(other?9:0);
      if (!match && d<34 && !(b.height>0 && b.height<2.8) && cost<least) {least=cost;best=b;}
    }
    if (named) best=named.b;
    if (known) known.biz.fuel=true;
    else if (host && !named) {
      const own=host.biz.anchor.place;
      host.biz.fuel=true;
      // Of two brands at one station the surer is on the pumps and over the door, unless the shop has pumps of its own brand.
      if (recipeFor(own)?.fuel && brand?.fuel && !sameBusiness(own,place) && place.confidence>own.confidence && ![...fuel].some(([c,p])=>c!==canopy && sameBusiness(p,own) && Math.min(...host.b.ring.map(q=>edgeDistance(...q,c.ring)))<40)) {
        host.biz.anchor=tenant(place);host.biz.tenants=[host.biz.anchor];
      }
    }
    else if (best) out.set(best.id,{anchor:tenant(place),tenants:[tenant(place)],centre:'',fuel:true});
  }
  return out;
}
const ROW=45;
const close=(x,z,r)=>x*x+z*z<r*r;
const between=(a,b)=>close(a.box[0]+a.box[2]-b.box[0]-b.box[2],a.box[1]+a.box[3]-b.box[1]-b.box[3],ROW*1.2);
/** One business recorded at two doors of a row, or one generic word over several, is lettered once: where it is surest. */
function onceInARow(shops,out) {
  const held=shops.flatMap(b=>b.kind==='canopy'?[]:(out.get(b.id)?.tenants ?? []).map(t=>({b,t,word:!signText(t.place) && !recipeById(t.brand)?.match})));
  held.sort((p,q)=>q.t.place.confidence-p.t.place.confidence || (p.t.place.id<q.t.place.id?-1:1));
  const kept=[];
  for (const h of held) {
    const twin=kept.find(k=>k.b!==h.b && (close(k.t.x-h.t.x,k.t.z-h.t.z,ROW) || between(k.b,h.b)) && (h.word?k.t.text===h.t.text:sameBusiness(k.t.place,h.t.place) || fold(k.t.text)===fold(h.t.text))) ?? (h.word?kept.find(k=>k.b===h.b && k.t.text===h.t.text):null);
    if (!twin) {kept.push(h);continue;}
    const own=out.get(h.b.id);
    if (!own) continue;
    own.tenants=own.tenants.filter(t=>t!==h.t);
    if (own.anchor===h.t) own.anchor=null;
    if (!own.tenants.length && !own.anchor && !own.centre) out.delete(h.b.id);
  }
}
const rank=(p,d)=>p.confidence+(p.brand?.1:0)+(recipeFor(p)?.fuel?.3:0)-d*.008;
/** Two businesses of one trade recorded at one spot: the surer is the one there now. */
const renamed=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<7 && a.category && (a.category===b.category || isFuel(a) && isFuel(b) && a.confidence-b.confidence>.04);
/** A record as the kits take it: what to letter, and whose recipe. */
export function tenant(place) {
  const recipe=recipeFor(place);
  return {text:recipe?.text || signText(place) || recipe?.label || kindWord(place.category),brand:recipe?.id ?? '',place,x:place.x,z:place.z,
    food:/(?:^|[_ ])(?:restaurant|eatery|coffee|coffeeshop|cafe|bakery|bar|pub|bistro|ice_cream|pizzeria|pizza|sandwich|fast_food)(?:[_ ]|$)/.test([place.category,...(place.kinds ?? [])].join(' '))};
}

/**
 * Shares a front between tenants. along: [{item, s}] positions; -> [{item, i}] one bay each, in order along the wall.
 * Points that coincide are spread evenly; the surest keep their places when there are more tenants than bays.
 */
export function shareBays(list,n,length) {
  if (!list.length || n<1) return [];
  const kept=list.slice(0,n).sort((a,b)=>a.s-b.s || (a.item.text<b.item.text?-1:1));
  const want=kept.map(t=>Math.max(0,Math.min(n-1,Math.floor(t.s/length*n))));
  const spread=new Set(kept.map(t=>Math.round(t.s/2.5))).size<=Math.max(1,kept.length*.4);
  if (spread && kept.length>1) return kept.map((t,k)=>({item:t.item,i:Math.min(n-1,Math.floor((k+.5)*n/kept.length))}));
  // Push right, then left, so that order along the wall is kept.
  for (let k=1;k<want.length;k++) want[k]=Math.max(want[k],want[k-1]+1);
  for (let k=want.length-1,top=n-1;k>=0;k--,top=want[k+1]-1) want[k]=Math.min(want[k],top);
  return kept.map((t,k)=>({item:t.item,i:want[k]}));
}
