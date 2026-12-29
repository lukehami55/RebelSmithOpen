// What stands over a shop whose name no record gives: its trade, as most small shops letter it anyway (NAILS, PIZZA, BARBER
// SHOP). Never a made-up name and never a brand. The choice follows the width of the shop, the age of the building and the
// region, and hangs on the building's id, so that the wall and the sign by the road say the same from every tile.
import {hashString} from '../../core/rng.js';

// [sign, category, weight in a strip, weight on an old main street, least width, most width, words on the glass, from year, to year]
const T=(text,category,strip,main,glass='',{min=0,max=16,from=0,to=9999,food=false}={})=>({text,category,strip,main,glass,min,max,from,to,food});
const COMMON=[
  T('NAILS & SPA','nail_salon',7,3,'MANICURE|PEDICURE',{from:1955}),T('NAILS','nail_salon',4,3,'WALK-INS WELCOME'),
  T('BARBER SHOP','barber_salon',4,7,'HAIRCUTS|SHAVES'),T('HAIR SALON','hair_salon',6,6,'CUT|COLOR|STYLE'),T('HAIR & BEAUTY','beauty_salon',3,4,'WALK-INS WELCOME'),
  T('PIZZA','pizza_restaurant',6,6,'SLICES|SUBS|WINGS',{food:true}),T('DELI','deli_restaurant',2,4,'HOT SANDWICHES|COFFEE',{food:true}),
  T('CHINESE RESTAURANT','chinese_restaurant',5,3,'LUNCH SPECIALS|TAKE OUT',{food:true}),T('MEXICAN RESTAURANT','mexican_restaurant',4,3,'TACOS|BURRITOS',{food:true,min:6}),
  T('SUSHI & HIBACHI','japanese_restaurant',2,1,'LUNCH|DINNER',{food:true,from:1975,min:6}),T('THAI KITCHEN','thai_restaurant',2,2,'DINE IN|TAKE OUT',{food:true}),
  T('DONUTS','donuts',3,2,'FRESH DAILY|COFFEE',{food:true}),T('BAKERY','bakery',2,5,'BREAD|CAKES',{food:true}),T('CAFE','cafe',2,7,'ESPRESSO|BREAKFAST',{food:true}),
  T('COFFEE','coffee_shop',2,5,'ESPRESSO|PASTRIES',{food:true}),T('SPORTS BAR & GRILL','bar',2,2,'GAMES TONIGHT',{food:true,min:8}),T('ICE CREAM','ice_cream_shop',1,3,'CONES|SHAKES',{food:true}),
  T('DRY CLEANERS','dry_cleaning',7,3,'SAME DAY|ALTERATIONS'),T('ALTERATIONS','tailor',2,3,'TAILOR|REPAIRS'),T('LAUNDROMAT','laundromat',4,2,'OPEN 7 DAYS|WASH & FOLD',{min:7}),
  T('LIQUOR','liquor_store',5,3,'BEER|WINE|SPIRITS'),T('CONVENIENCE STORE','convenience_store',3,2,'ATM|COLD DRINKS'),T('SMOKE SHOP','tobacco_shop',4,2,'CIGARS|VAPES'),
  T('INSURANCE','insurance_agency',5,3,'AUTO|HOME|LIFE'),T('TAX SERVICE','accountant',3,2,'WALK-INS WELCOME'),T('REAL ESTATE','real_estate_agency',2,4,'HOMES FOR SALE'),
  T('FAMILY DENTISTRY','dentist',5,2,'NEW PATIENTS WELCOME',{min:6}),T('CHIROPRACTOR','chiropractor',4,2,'NEW PATIENTS WELCOME'),T('EYE CARE','optometrist',2,2,'EYE EXAMS|GLASSES'),
  T('PHYSICAL THERAPY','physical_therapy_clinic',3,1,'',{min:7,from:1970}),T('MASSAGE','massage_therapy',3,2,'WALK-INS WELCOME'),T('TANNING','tanning_salon',1,0,'WALK-INS WELCOME',{from:1980}),
  T('PHONE REPAIR','mobile_phone_store',3,2,'SCREENS|BATTERIES'),T('MARTIAL ARTS','martial_arts_club',3,2,'KIDS CLASSES',{min:8}),T('DANCE STUDIO','dance_school',2,2,'NOW ENROLLING',{min:8}),
  T('FITNESS','gym',3,1,'JOIN TODAY',{min:9,from:1970}),T('YOGA','yoga_studio',1,2,'CLASSES DAILY',{min:6}),T('PET GROOMING','pet_groomer',3,2,'DOGS|CATS'),T('PET SUPPLIES','pet_store',2,1,'FOOD|TOYS',{min:8}),
  T('FLOWERS','florist',2,4,'WEDDINGS|DELIVERY'),T('JEWELERS','jewelry_store',2,4,'WATCH REPAIR|WE BUY GOLD'),T('GIFTS','gift_shop',1,5,'CARDS|CANDLES'),T('ANTIQUES','antique_store',0,6,'BUY|SELL',{to:1960}),
  T('BOOKS','bookstore',0,3,'NEW|USED'),T('HARDWARE','hardware_store',1,3,'PAINT|KEYS CUT',{min:7}),T('SHOE REPAIR','shoe_repair',1,2,'WHILE YOU WAIT'),T('THRIFT STORE','thrift_store',2,2,'DONATIONS WELCOME',{min:8}),
  T('BOUTIQUE','boutique',1,6,'NEW ARRIVALS'),T('GALLERY & FRAMING','art_gallery',1,3,'CUSTOM FRAMING'),T('TATTOO','tattoo_and_piercing',1,3,'PIERCING|WALK-INS'),T('TAVERN','bar',0,4,'COLD BEER',{to:1960,food:true}),
  T('PRINTING & COPIES','printing_services',2,2,'BANNERS|CARDS'),T('MATTRESSES','mattress_store',2,0,'SALE',{min:9,from:1960}),T('CARPET & FLOORING','flooring_store',2,1,'FREE ESTIMATES',{min:9}),T('PHARMACY','pharmacy',1,2,'PRESCRIPTIONS',{min:8}),
  T('BRIDAL','bridal_shop',1,2,'BY APPOINTMENT',{min:7}),T('MUSIC LESSONS','music_school',1,2,'GUITAR|PIANO|DRUMS'),T('LEARNING CENTER','tutoring_center',2,1,'NOW ENROLLING',{from:1970}),
];
const LARGE=[T('FURNITURE','furniture_store',5,4,'SALE',{min:14,max:99}),T('SUPERMARKET','grocery_store',4,1,'FRESH PRODUCE',{min:22,max:99}),T('DISCOUNT STORE','discount_store',4,2,'OPEN DAILY',{min:15,max:99}),
  T('HOME CENTER','home_improvement_store',2,0,'',{min:26,max:99}),T('FITNESS CENTER','gym',4,1,'JOIN TODAY',{min:14,max:99,from:1965}),T('THRIFT STORE','thrift_store',3,2,'DONATIONS WELCOME',{min:14,max:99}),
  T('BOWLING','bowling_alley',1,1,'OPEN BOWLING',{min:28,max:99,to:1990}),T('APPLIANCES','appliance_store',2,1,'SALE',{min:14,max:60})];
const LATIN=[T('TAQUERIA','mexican_restaurant',6,5,'TACOS|TORTAS',{food:true}),T('PANADERIA','bakery',2,2,'PAN DULCE',{food:true}),T('CARNICERIA','butcher_shop',2,2,'CARNES|FRUTAS')];
const LOCAL={
  northeast:[T('PIZZA & SUBS','pizza_restaurant',7,6,'SLICES|CALZONES',{food:true}),T('PACKAGE STORE','liquor_store',4,2,'BEER|WINE'),T('BAGELS','bagel_shop',3,3,'BREAKFAST',{food:true})],
  southeast:[T('BAR-B-Q','barbecue_restaurant',4,3,'RIBS|PULLED PORK',{food:true}),T('WINGS','chicken_restaurant',4,2,'HOT|MILD',{food:true}),T('BEAUTY SUPPLY','beauty_product_supplier',4,2,'WIGS|BRAIDS')],
  texas:[...LATIN,T('BAR-B-Q','barbecue_restaurant',3,3,'BRISKET|RIBS',{food:true}),T('DONUTS & KOLACHES','donuts',3,1,'FRESH DAILY',{food:true}),T('WESTERN WEAR','clothing_store',1,2,'BOOTS|HATS')],
  california:[...LATIN,T('BOBA TEA','bubble_tea',4,3,'SMOOTHIES',{food:true}),T('PHO','vietnamese_restaurant',4,2,'NOODLES',{food:true}),T('ACUPUNCTURE','acupuncture',2,2,'HERBS')],
  desert:[...LATIN,T('SMOOTHIES','smoothie_juice_bar',2,1,'FRESH JUICE',{food:true}),T('POOL SUPPLIES','pool_supply_store',3,0,'WATER TESTING')],
  florida:[T('CUBAN CAFE','cuban_restaurant',4,3,'CAFE CUBANO',{food:true}),T('SEAFOOD','seafood_restaurant',3,3,'FRESH CATCH',{food:true}),T('POOL SUPPLIES','pool_supply_store',3,0,'WATER TESTING'),T('BEACHWEAR','clothing_store',1,3,'SWIM|SUNGLASSES')],
  midwest:[T('BEER WINE SPIRITS','liquor_store',4,3,'COLD BEER'),T('QUILTS & FABRIC','fabric_store',1,2,'CLASSES'),T('FAMILY RESTAURANT','american_restaurant',3,3,'BREAKFAST ALL DAY',{food:true,min:7})],
  northwest:[T('TERIYAKI','japanese_restaurant',6,3,'LUNCH SPECIALS',{food:true}),T('PHO','vietnamese_restaurant',4,3,'NOODLES',{food:true}),T('ESPRESSO','coffee_shop',3,3,'PASTRIES',{food:true})],
  mountain:[T('SKI & BIKE','sporting_goods',1,4,'TUNE UPS|RENTALS'),T('OUTFITTERS','outdoor_gear',1,3,'FLIES|LICENSES'),T('SALOON','bar',0,3,'COLD BEER',{to:1950,food:true})],
  hawaii:[T('POKE','hawaiian_restaurant',5,4,'FRESH DAILY',{food:true}),T('PLATE LUNCH','hawaiian_restaurant',5,3,'TAKE OUT',{food:true}),T('SHAVE ICE','ice_cream_shop',2,3,'',{food:true})],
};
Object.assign(LOCAL,{highdesert:[...LATIN,...LOCAL.mountain],south:LOCAL.southeast,plains:LOCAL.midwest,alaska:LOCAL.mountain});

/** Which words go on the glass of a shop, by what it sells. */
export function glassWords(t) {
  if (t?.glass!=null) return t.glass?t.glass.split('|'):[];
  const c=t?.place?.category;
  if (!c) return [];
  const hit=COMMON.find(q=>q.category===c && q.glass) ?? LARGE.find(q=>q.category===c && q.glass);
  return hit?hit.glass.split('|'):t.food?['DINE IN','TAKE OUT']:[];
}

/** One trade in each opening of widths[], none twice nor one of `taken`; null where the shop stands empty. */
export function tradesOf(id,widths,{year=0,biome='midwest',main=false,taken=[]}={}) {
  const used=new Set(taken.map(t=>t.toUpperCase())),has=q=>[...used].some(t=>t===q.text || t.includes(q.text)) || false;
  const list=[...COMMON,...LARGE,...LOCAL[biome] ?? []],cats=new Set();
  return widths.map((w,i)=>{
    const h=hashString(`trade ${id} ${i}`);
    // Some shops are always between tenants.
    if (h%100<(main?9:6)) return null;
    const fit=list.filter(q=>q[main?'main':'strip']>0 && w>=q.min && w<=q.max && !has(q) && !cats.has(q.category) && (!year || year>=q.from && year<=q.to));
    let r=((h>>>7)%9973)/9973*fit.reduce((s,q)=>s+q[main?'main':'strip'],0);
    const q=fit.find(q=>(r-=q[main?'main':'strip'])<0) ?? fit.at(-1);
    if (!q) return null;
    used.add(q.text);cats.add(q.category);
    return {text:q.text,brand:'',trade:true,food:q.food,glass:q.glass,place:{category:q.category,kinds:[],confidence:1}};
  });
}

// The recorded year, else the usual age of its kind. Not the age read off the houses about it (p.built): that hangs on which houses a
// tile holds, and the shop and its sign by the road may be planned from two tiles.
const yearOf=p=>p.f?.year || (p.kind==='mainstreet'?1925:1985);
const UNNAMED=/^(strip|retail|mainstreet|bigbox|pad|office|midrise|tower)$/;
/**
 * Which building may carry trades nobody recorded. A unit in a row may: one small shop among several looks bare without its word, and is
 * easily believed. A building that stands alone is somebody's in particular, and a made-up trade right across it is plainly wrong: it
 * stays without a name unless it is small and the map itself calls it a shop.
 */
export const inRow=p=>/^(strip|mainstreet|midrise|tower|office)$/.test(p.kind) || Boolean(p.f?.near?.touching) || (p.biz?.tenants?.length ?? 0)>1;
function along(p,e,t) {
  const pin=p.shopOrder?.find(q=>q.edge===e.i && q.id===t.place?.id) ?? t;
  return (pin.x-e.b[0])*e.rx+(pin.z-e.b[1])*e.rz;
}

// On a fully recorded run, place the party walls between adjacent pins.
// Reject the whole layout if it would force a narrow shop, cross an end
// or combine two walls. Sparse rows keep the ordinary opening widths.
export function measuredShops(p,e,n) {
  if (e.role!=='front' || !p.shopOrder || !p.biz?.tenants?.length || n<3 ||
      e.len<5*n || e.len>16*n || p.shopOrder.filter(q=>q.edge===e.i).length<2) return;
  const list=[...p.biz.tenants,...(p.confirmed ?? [])];
  if (list.length!==n || new Set(list.map(t=>t.text)).size!==n) return;
  const row=[];
  for (const t of list) {
    if (!t.text || !(t.place?.confidence>=.65) || t.edge!=null && t.edge!==e.i) return;
    const pin=p.shopOrder.find(q=>q.id===t.place.id);
    if (pin && pin.edge!==e.i) return;
    const s=along(p,e,t),d=((pin ?? t).x-e.b[0])*e.nx+((pin ?? t).z-e.b[1])*e.nz;
    if (!(s>=1.5 && s<=e.len-1.5 && d<=3.5 && d>=-32)) return;
    row.push({t,s});
  }
  row.sort((a,b)=>a.s-b.s);
  let left=0;
  for (const [i,q] of row.entries()) {
    const next=row[i+1];
    if (next && next.s-q.s<3) return;
    const right=next?Math.max(left+5,Math.min(e.len-5*(n-i-1),(q.s+next.s)/2)):e.len;
    if (q.s-left<.5 || right-q.s<.5 || right-left>20) return;
    q.end=right;
    left=right;
  }
  return row;
}

// When two pins compete for an opening the nearest free bay can be on
// the far side of a neighbour. Permute occupied bays only, retaining all
// the original names and never moving one more than a shop from its pin.
function orderShops(p,e,bays,out) {
  if (!/^(strip|retail)$/.test(p.kind) || out.size<2) return;
  const slots=[...out.keys()].sort((a,b)=>a-b);
  const row=slots.map(i=>out.get(i));
  if (row.some(t=>!t?.text || !Number.isFinite(along(p,e,t)))) return;
  row.sort((a,b)=>along(p,e,a)-along(p,e,b));
  for (const [i,t] of row.entries()) {
    if (out.get(slots[i])===t) continue;
    const {s0,s1}=bays[slots[i]],s=along(p,e,t);
    if (Math.max(s0-s,s-s1)>Math.min(10,s1-s0)) return;
  }
  slots.forEach((k,i)=>out.set(k,row[i]));
}

/**
 * Fills the openings of a shop front that no record names. held: Map of opening -> tenant, as tenantsOn gives it. A business the
 * records put inside this building but on no wall comes first; the rest carry their trade. away: names that stand on another wall of it.
 */
export function fillShops(p,e,bays,held,away=null) {
  if (!UNNAMED.test(p.kind) || p.wharf || p.clinic || p.brand && p.kind!=='mainstreet') return held;
  if (bays[0]?.tenant) return new Map(bays.map((b,i)=>[i,b.tenant]));
  const out=new Map(held),shown=new Set([...held.values()].filter(Boolean).map(t=>t.text)),free=i=>!out.get(i);
  for (const t of p.biz?.tenants ?? []) {
    if (!t.text || shown.has(t.text) || away?.has(t.text) || !(t.place?.confidence>=.65)) continue;
    const s=(t.x-e.b[0])*e.rx+(t.z-e.b[1])*e.rz,d=(t.x-e.b[0])*e.nx+(t.z-e.b[1])*e.nz;
    if (d>3.5 || d<-60 || s<0 || s>e.len) continue;
    let to=-1,near=11;
    bays.forEach((b,i)=>{const q=Math.abs((b.s0+b.s1)/2-s);if (free(i) && q<near) {near=q;to=i;}});
    if (to>=0) {out.set(to,t);shown.add(t.text);}
  }
  // Keep every ordinary assignment. If its bay is already occupied,
  // put a corroborated name in the closest vacancy on this wall before
  // ordering the occupied slots and filling the rest with trades.
  for (const t of p.confirmed ?? []) {
    if (t.edge!==e.i || shown.has(t.text) || away?.has(t.text)) continue;
    const s=along(p,e,t);
    let to=-1,near=Infinity;
    bays.forEach(({s0,s1},i)=>{
      const d=Math.max(0,s0-s,s-s1);
      if (free(i) && d<near) {near=d;to=i;}
    });
    if (to<0) continue;
    out.set(to,t);
    shown.add(t.text);
  }
  if (!inRow(p) || p.biz?.fuel) return out;
  orderShops(p,e,bays,out);
  const known=(p.biz?.tenants ?? []).map(t=>t.text ?? ''),names=tradesOf(`${p.id} ${e.i}`,bays.map(b=>b.s1-b.s0),
    {year:yearOf(p),biome:p.f?.region?.biome,main:p.kind==='mainstreet' || p.kind==='tower' || p.kind==='midrise' || p.kind==='office',taken:p.confirmed?[...known,...shown]:known});
  bays.forEach((b,i)=>{if (free(i) && names[i]) out.set(i,names[i]);});
  return out;
}

/** The trade of a small building on its own, with no record and no name; null where it may be no shop at all. */
export function soloTrade(p) {
  if (!/^(pad|retail)$/.test(p.kind) || !(p.f?.area<=230) || p.mall || p.biz || p.brand || p.b?.name || p.wharf || p.clinic) return null;
  if (!/^(retail|shop|store|kiosk)$/.test(p.b?.kind) || hashString(`solo ${p.id}`)%10>7) return null;
  return tradesOf(`${p.id} solo`,[Math.max(6,Math.min(p.f.len,12))],{year:yearOf(p),biome:p.f.region?.biome})[0];
}
