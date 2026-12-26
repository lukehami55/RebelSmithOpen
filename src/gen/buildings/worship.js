// Read worship evidence once per footprint, before either detail tier chooses a roof.
import {edgeDistance,inside} from './poly.js';

export const WORSHIP=/^(church|cathedral|chapel|mosque|synagogue|temple|religious|shrine|monastery|presbytery|place_of_worship|gurdwara|mandir|kingdom_hall)$/;
const key=s=>String(s ?? '').toLowerCase().trim().replace(/['’]/g,'').replace(/[\s-]+/g,'_');
// Specific traditions precede broad categories. Overture supplies both in the same hierarchy.
const traditions=[
  ['witness','flat',/^(jehovahs?_witness(?:es)?|kingdom_hall)$/,/\b(kingdom hall|jehovahs? witness(?:es)?)\b/],
  ['lds','spire',/^(lds|mormon|latter_day_saints?|(?:the_)?church_of_jesus_christ_of_latter_day_saints)$/,/\b(latter day saints|lds|mormon)\b/],
  ['jewish','flat',/^(jewish|judaism|synagogue|orthodox_jewish)$/,/\b(synagogue|temple beth|jewish|judaism|chabad|congregation beth)\b/],
  ['muslim','dome',/^(islam|islamic|muslim|mosque|masjid|sunni|shia)$/,/\b(masjid|mosque|islamic cent(?:er|re)|muslim)\b/],
  ['hindu','flat',/^(hindu|hinduism|hindu_temple|mandir)$/,/\b(mandir|hindu)\b/],
  ['sikh','flat',/^(sikh|sikhism|sikh_temple|gurdwara)$/,/\b(guru?dwara|sikh)\b/],
  ['buddhist','flat',/^(buddhism|buddhist|buddhist_temple)$/,/\b(buddhist|buddhism)\b/],
  ['orthodox','cone',/^(?:oriental_orthodox|armenian(?:_apostolic|_orthodox)?|(?:coptic|ethiopian|syriac|eritrean)(?:_orthodox)?)(?:_tewahedo)?(?:_christian|_church)?$/,/\b(?:armenian (?:apostolic|orthodox)|(?:oriental|coptic|ethiopian|syriac|eritrean) orthodox)\b/],
  ['orthodox','saucer',/^greek_orthodox(?:_christian|_church)?$/,/\bgreek orthodox\b/],
  ['orthodox','onion',/^(?:(?:(?:eastern|russian|ukrainian|serbian|bulgarian|romanian|georgian)_)?orthodox(?:_christian|_church)?|christian_orthodox)$/,/\borthodox\b/],
  ['christian','cross',/^(christian|church|church_cathedral|cathedral|chapel|(?:roman_)?catholic|baptist|protestant|lutheran|methodist|anglican|episcopal|presbyterian|pentecostal|evangelical)(?:_church)?$/,/\b(church|cathedral|baptist|catholic|lutheran|methodist|episcopal|presbyterian|pentecostal|christian)\b/],
  // A congregation alone could belong to any of several traditions.
  ['unknown','none',/^(multi|multifaith|interfaith|none|other)$/,/\b(congregation|interfaith|multifaith)\b/],
];
const unknown={tradition:'unknown',top:'none',confidence:0};
function match(values) {
  const tags=values.filter(Boolean).map(s=>key(s).replace(/_place_of_worship$/,''));
  return traditions.find(([, ,re])=>tags.some(s=>re.test(s)));
}
function named(name) {
  const words=key(name).replaceAll('_',' ');
  return traditions.find(([, , ,re])=>re.test(words));
}
const result=([tradition,top],confidence)=>({tradition,top,confidence});
const categories=p=>[p.category,...(p.kinds ?? [])];

/** Footprint tags, then associated places, then names. A broad Christian label can be
 * refined by a denomination or a name. An unrecognised explicit religion vetoes a symbol. */
export function worshipStyle(e={}) {
  const places=e.places ?? [],religion=match([e.religion]),denom=match([e.denomination]);
  if (e.religion && !religion) return unknown;
  // An Orthodox umbrella tag or place category can accompany a specific parish name.
  const name=named([e.name,...places.map(p=>p.name)].join(' | '));
  const refine=tag=>tag?.[1]==='onion' && name?.[0]==='orthodox'?name:tag;
  if (religion?.[0]==='orthodox' && denom?.[0]==='orthodox') return result(denom,1);
  if (religion && religion[0]!=='christian') return result(religion,1);
  if (denom) return result(key(e.denomination)==='orthodox'?refine(denom):denom,1);
  const form=match([e.building,e.kind,e.class,e.subtype]),place=match([...categories(e),...places.flatMap(categories)]);
  if (!religion && form && form[0]!=='christian') return result(refine(form),.95);
  if (place && place[0]!=='christian' && (!religion || ['witness','lds','orthodox'].includes(place[0]))) return result(refine(place),.85);
  if (name && name[0]!=='christian' && name[0]!=='unknown') return result(name,.55);
  if (religion) return result(religion,1);
  if (form) return result(refine(form),.95);
  if (place) return result(refine(place),.85);
  return name && name[0]!=='unknown'?result(name,.45):unknown;
}

const mapped=b=>WORSHIP.test(b.kind) || WORSHIP.test(b.building) || WORSHIP.test(b.subtype) || b.amenity==='place_of_worship';
const generic=b=>!b.kind || /^(yes|building|other|unknown)$/.test(b.kind);
export const towerPart=p=>/^(tower|minaret|steeple|bell_tower)$/.test(p.kind) ||
  /^(pyramidal|cone|conical|spire)$/.test(p.roofShape) && p.height>10;
export const spireEvidence=(b,roof)=>!!(roof?.peaks?.length || b.parts?.some(towerPart) ||
  /^(pyramidal|cone|conical|spire)$/.test(b.roofShape));
const venue=p=>categories(p).some(s=>/(^|_)place_of_worship$|^(church|church_cathedral|mosque|synagogue|buddhist_temple|hindu_temple|sikh_temple|gurdwara)$/.test(s));

/** One pin can belong to only one hall. A displaced pin can refine an existing
 * worship footprint within 8 m, never convert a neighbouring home or shop. */
export function worshipSites(buildings,places=[],roofs,scout=false) {
  const sites=new Map(),pins=new Map();
  for (const b of buildings) {
    if (b.part || b.area<45) continue;
    if (mapped(b) || generic(b) && (b.religion || b.denomination)) pins.set(b,[]);
  }
  for (const p of places) {
    const worship=venue(p);
    if (!worship && !((!p.category || p.category==='religious_organization') && p.name && named(p.name))) continue;
    let best=null,gap=Infinity;
    for (const b of buildings) {
      const [w,n,e,s]=b.box;
      if (b.part || p.x<w-8 || p.x>e+8 || p.z<n-8 || p.z>s+8) continue;
      const d=inside(p.x,p.z,b.outer)?0:edgeDistance(p.x,p.z,b.outer);
      if (d>8 || d>gap || b.holes?.some(h=>inside(p.x,p.z,h))) continue;
      if (d===gap && (b.area>best.area || b.area===best.area && b.id>=best.id)) continue;
      best=b;gap=d;
    }
    if (!best) continue;
    // A doubtful listing of a ministry among several sure ones of other trades rents a room there.
    if (!gap && worship && p.confidence<.7 && !mapped(best) && places.filter(o=>o!==p && o.confidence>=.85 && !venue(o) && inside(o.x,o.z,best.outer)).length>1) continue;
    if (!gap && worship && generic(best) && best.area>=80 && best.area<6000 && !(best.levels>3 || best.height>18) && !pins.has(best)) pins.set(best,[]);
    if (pins.has(best)) pins.get(best).push(p);
  }
  for (const [b,list] of pins) {
    const style=worshipStyle({...b,places:list});
    // A venue can occupy an ordinary house. Keep its normal kit and yard
    // unless the structure also supports the proposed steeple.
    if (!scout && !mapped(b) && (style.top==='cross' || style.top==='spire') && !spireEvidence(b,roofs?.[b.id])) continue;
    sites.set(b,style);
  }
  return sites;
}
