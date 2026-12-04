// Which nearby businesses and landmarks answer what was typed: by name, by brand, or by what they are. Pure.
import {words} from './place-rank.js';

// What people type for a kind of place, and the Overture categories (or a part of one) that answer it.
const KINDS=[
  [['gas','fuel','petrol','gas station'],['gas_station','fuel','truck_stop','ev_charging']],
  [['coffee','cafe','espresso'],['coffee','cafe','tea']],
  [['food','restaurant','eat','dinner','lunch'],['restaurant','diner','food']],
  [['fast food','burger','burgers'],['fast_food','burger']],
  [['pizza'],['pizza']],
  [['bar','pub','beer','brewery'],['bar','pub','brewery','beer']],
  [['grocery','groceries','supermarket','food store'],['grocery','supermarket']],
  [['pharmacy','drugstore','drug store'],['pharmacy','drugstore']],
  [['hotel','motel','lodging','inn'],['hotel','motel','lodging','inn','resort']],
  [['bank','atm'],['bank','atm','credit_union']],
  [['hospital','er','emergency'],['hospital','emergency']],
  [['school'],['school']],
  [['park','playground'],['park','playground']],
  [['golf','driving range'],['golf','driving_range']],
  [['gym','fitness'],['gym','fitness']],
  [['parking','garage'],['parking']],
  [['church'],['church','place_of_worship']],
  [['airport'],['airport']],
  [['mall','shopping'],['shopping_center','mall','department_store']],
  [['library'],['library']],
  [['museum'],['museum']],
  [['stadium','arena'],['stadium','arena']],
  [['police'],['police']],
  [['post office'],['post_office']],
  [['car wash'],['car_wash']],
  [['ice cream'],['ice_cream']],
];
const SAID=new Map();
for (const [said,cats] of KINDS) for (const s of said) SAID.set(s,cats);

/** The categories a query asks for, if it names a kind of place: ['gas_station',...] or null. */
export function kindOf(query) {
  const q=words(query).join(' ');
  return SAID.get(q) ?? (q.endsWith('s') ? SAID.get(q.slice(0,-1)) : null) ?? null;
}

/** Text of a record as words, kept once: name, brand, category (underscores as spaces). */
export function wordsOf(r) {
  return r.w ??=words(`${r.n} ${r.b ?? ''}`);
}

/**
 * How well a record answers, 0..1. Every word typed must start a word of the name or brand (a last word may be cut short);
 * a kind of place matches its categories. r: {n name, b brand, c category}.
 */
export function score(query,r,kind=kindOf(query)) {
  if (kind) return kind.some(k=>r.c?.includes(k))?.82:0;
  const q=words(query),have=wordsOf(r);
  if (!q.length) return 0;
  let sum=0;
  for (const [i,w] of q.entries()) {
    let best=0;
    for (const h of have) {
      if (h===w) {best=1;break;}
      if (h.startsWith(w) && (i===q.length-1 || w.length>2)) best=Math.max(best,.7+.3*w.length/h.length);
    }
    // Words run together ("topgolf", "top golf").
    if (!best && have.join('').includes(w) && w.length>3) best=.75;
    if (!best) return 0;
    sum+=best;
  }
  const own=words(r.n),whole=own.length && own.every(h=>q.includes(h))?.1:0;
  return Math.min(1,sum/q.length*.9+whole);
}
