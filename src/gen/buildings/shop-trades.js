// Which mapped business stands in which opening of a shop front. An opening nobody is mapped in keeps a bare front: no name and no
// trade is made up for it.
const WORDS={nail_salon:'MANICURE|PEDICURE',barber_salon:'HAIRCUTS|SHAVES',hair_salon:'CUT|COLOR|STYLE',beauty_salon:'WALK-INS WELCOME',pizza_restaurant:'SLICES|SUBS|WINGS',
  deli_restaurant:'HOT SANDWICHES|COFFEE',chinese_restaurant:'LUNCH SPECIALS|TAKE OUT',mexican_restaurant:'TACOS|BURRITOS',japanese_restaurant:'LUNCH|DINNER',thai_restaurant:'DINE IN|TAKE OUT',
  donuts:'FRESH DAILY|COFFEE',bakery:'BREAD|CAKES',cafe:'ESPRESSO|BREAKFAST',coffee_shop:'ESPRESSO|PASTRIES',bar:'GAMES TONIGHT',
  ice_cream_shop:'CONES|SHAKES',dry_cleaning:'SAME DAY|ALTERATIONS',tailor:'TAILOR|REPAIRS',laundromat:'OPEN 7 DAYS|WASH & FOLD',liquor_store:'BEER|WINE|SPIRITS',
  convenience_store:'ATM|COLD DRINKS',tobacco_shop:'CIGARS|VAPES',insurance_agency:'AUTO|HOME|LIFE',accountant:'WALK-INS WELCOME',real_estate_agency:'HOMES FOR SALE',
  dentist:'NEW PATIENTS WELCOME',chiropractor:'NEW PATIENTS WELCOME',optometrist:'EYE EXAMS|GLASSES',massage_therapy:'WALK-INS WELCOME',tanning_salon:'WALK-INS WELCOME',
  mobile_phone_store:'SCREENS|BATTERIES',martial_arts_club:'KIDS CLASSES',dance_school:'NOW ENROLLING',gym:'JOIN TODAY',yoga_studio:'CLASSES DAILY',
  pet_groomer:'DOGS|CATS',pet_store:'FOOD|TOYS',florist:'WEDDINGS|DELIVERY',jewelry_store:'WATCH REPAIR|WE BUY GOLD',gift_shop:'CARDS|CANDLES',
  antique_store:'BUY|SELL',bookstore:'NEW|USED',hardware_store:'PAINT|KEYS CUT',shoe_repair:'WHILE YOU WAIT',thrift_store:'DONATIONS WELCOME',
  boutique:'NEW ARRIVALS',art_gallery:'CUSTOM FRAMING',tattoo_and_piercing:'PIERCING|WALK-INS',printing_services:'BANNERS|CARDS',mattress_store:'SALE',
  flooring_store:'FREE ESTIMATES',pharmacy:'PRESCRIPTIONS',bridal_shop:'BY APPOINTMENT',music_school:'GUITAR|PIANO|DRUMS',tutoring_center:'NOW ENROLLING',
  furniture_store:'SALE',grocery_store:'FRESH PRODUCE',discount_store:'OPEN DAILY',bowling_alley:'OPEN BOWLING',appliance_store:'SALE'};

/** Which words go on the glass of a shop, by what the map says it sells. */
export function glassWords(t) {
  const c=t?.place?.category;
  if (!c) return [];
  return WORDS[c]?.split('|') ?? (t.food?['DINE IN','TAKE OUT']:[]);
}

const SHOPS=/^(strip|retail|mainstreet|bigbox|pad|office|midrise|tower)$/;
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
 * Fills openings of a shop front. held: Map of opening -> tenant, as tenantsOn gives it. A business the records put inside this building
 * but on no wall takes the nearest free one. away: names that stand on another wall of it.
 */
export function fillShops(p,e,bays,held,away=null) {
  if (!SHOPS.test(p.kind) || p.wharf || p.clinic || p.brand && p.kind!=='mainstreet') return held;
  if (bays[0]?.tenant) return new Map(bays.map((b,i)=>[i,b.tenant]));
  const out=new Map(held),shown=new Set([...held.values()].filter(Boolean).map(t=>t.text)),free=i=>!out.get(i);
  for (const t of p.biz?.tenants ?? []) {
    if (!t.text || shown.has(t.text) || away?.has(t.text) || !(t.place?.confidence>=.65)) continue;
    const s=(t.x-e.b[0])*e.rx+(t.z-e.b[1])*e.rz,d=(t.x-e.b[0])*e.nx+(t.z-e.b[1])*e.nz;
    // Pins are often set on the walk or in the street before the door: the matcher has settled whose they are.
    if (d>9 || d<-60 || s<(d>0?-3:0) || s>e.len+(d>0?3:0)) continue;
    let to=-1,near=11;
    bays.forEach((b,i)=>{const q=Math.abs((b.s0+b.s1)/2-s);if (free(i) && q<near) {near=q;to=i;}});
    if (to>=0) {out.set(to,t);shown.add(t.text);}
  }
  // Keep every ordinary assignment. If its bay is already occupied,
  // put a corroborated name in the closest vacancy on this wall before
  // ordering the occupied slots.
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
  if (!p.biz?.fuel) orderShops(p,e,bays,out);
  return out;
}
