import {inside} from './poly.js';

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