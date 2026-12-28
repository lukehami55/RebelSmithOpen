import {inside} from './poly.js';
import {fold} from '../brands/names.js';

// Only the primary trade votes. An office supplying restaurants or a
// clinic with a pharmacy category further up its taxonomy is not a shop.
const GOODS=/(^|_)(shop|store|supermarket|market|boutique|florist|pharmacy|convenience|grocer|bookstore)(_|$)/;
const FOOD=/(^|_)(restaurant|cafe|coffee_shop|bakery|diner|deli|pub|bar|pizzeria|fast_food|ice_cream|smoothie_juice_bar|sandwich_shop)(_|$)/;
const CARE=/^(hair_salon|beauty_salon|nail_salon|barber|barber_shop|hairdresser|laundromat|laundry_service|dry_cleaning)$/;
const EXCLUDE=/consult|wholesale|supply|supplies_wholesale|industrial|contractor|manufactur|online|e_commerce|repair|body_shop|storage|rental|studio|health|medical|dental|professional|office|distribution|supplier|equipment|auto_service|warehouse|garage|service_station|food_bank|farmers_market/;

export function walkIn(q) {
  const c=q.category ?? '';
  return !EXCLUDE.test(c) && (GOODS.test(c) || FOOD.test(c) || CARE.test(c));
}

export function rowShell(r) {
  const {b,f}=r;
  return !b.part && !r.parts && !r.wharf && !r.storage && !r.clinic && !r.premises &&
    /^(|building|yes|commercial|retail|shop)$/.test(b.kind ?? '') &&
    /^(apartment|house|townhouse|office|warehouse|retail|pad|bigbox)$/.test(r.kind) &&
    !f.zone.industrial && !f.zone.medical && !f.zone.education && !f.zone.religious &&
    f.area>=400 && f.area<=18000 && f.len>=27 && f.wid>=9 &&
    !(b.levels>3 || f.levels>3 || b.height>11 || f.height>11);
}

// The denominator is every retained business, including unknown lines of
// work. Listings clustered around a shared address get only one vote.
export function provesRow(r,tenants) {
  const votes=[];
  for (const t of tenants) {
    if (!walkIn(t.place) || t.place.confidence<.7 || !inside(t.x,t.z,r.b.outer) ||
        r.b.holes?.some(h=>inside(t.x,t.z,h)) ||
        votes.some(q=>q.text===t.text || Math.hypot(t.x-q.x,t.z-q.z)<4)) continue;
    votes.push(t);
  }
  if (votes.length<2 || votes.length*2<=tenants.length || !votes.some(t=>t.place.confidence>=.9)) return false;
  const span=Math.max(10,r.f.len*.23);
  return votes.some((a,i)=>votes.some((b,j)=>j<i && Math.hypot(a.x-b.x,a.z-b.z)>=span));
}

// A second business at the same address can be a concession. A coffee
// counter, pharmacy or photo desk does not require another street door.
const COUNTER=/coffee|cafe|pharmacy|optical|optician|optomet|vision|bank|financial|photo|food_court|kiosk|fireworks/;
const MARKET=/^(supermarket|grocery_store|department_store|superstore|warehouse_store)$/;
function counter(anchor,t) {
  const c=t.place.category;
  return t.place.id!==anchor.place.id && (COUNTER.test(c) ||
    MARKET.test(anchor.place.category) && (FOOD.test(c) || c==='convenience_store'));
}
export function keepAnchor(r,tenants,points) {
  const anchor=r.biz?.anchor;
  if (!anchor?.place || !(r.kind==='bigbox' || r.kind==='pad' || MARKET.test(anchor.place.category))) return false;
  const within=t=>inside(t.x,t.z,r.b.outer) && !r.b.holes?.some(h=>inside(t.x,t.z,h));
  const shops=tenants.filter(t=>walkIn(t.place) && t.place.confidence>=.7 && within(t) && !counter(anchor,t));
  // Require separate positions as well as names. A pair alone can be
  // successive occupiers of one pad or box. Ask the other map for both.
  const distinct=[];
  for (const t of shops) if (!distinct.some(q=>q.text===t.text || Math.hypot(t.x-q.x,t.z-q.z)<4)) distinct.push(t);
  if (distinct.length<2) return true;
  const large=r.f.area>2000 && MARKET.test(anchor.place.category);
  if (distinct.length>=3 && !large && r.kind!=='pad') return false;
  const pins=[];
  for (const t of distinct) {
    const key=fold(t.place.name);
    const m=key && points?.find(q=>fold(q.name)===key && within(q));
    if (m && !pins.some(q=>Math.hypot(m.x-q.x,m.z-q.z)<8)) pins.push(m);
  }
  if (pins.length>=2) return false;
  // Several labels for departments inside one mapped store are still
  // one store. Preserve a lone confirmed anchor on a large footprint.
  return distinct.length<3 || r.kind==='pad' ||
    large && pins.length===1 && fold(pins[0].name)===fold(anchor.place.name);
}

export function withoutCounters(biz) {
  return {...biz,tenants:biz.tenants.filter(t=>!counter(biz.anchor,t))};
}
