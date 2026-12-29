// Read worship evidence once per footprint, before either detail tier chooses a roof.
import {edgeDistance,inside} from './poly.js';

export const WORSHIP=/^(church|cathedral|chapel|mosque|synagogue|temple|religious|shrine|monastery|presbytery|place_of_worship|gurdwara|mandir|kingdom_hall)$/;
const key=s=>String(s ?? '').toLowerCase().trim().replace(/['\u2019]/g,'').replace(/[\s-]+/g,'_');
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
  ['christian','cross',/^(christian|church|church_cathedral|cathedral|chapel|(?:roman_)?catholic|baptist|protestant|lutheran|methodist|anglican|episcopal|presbyterian|pentecostal|evangelical)(?:_church)?$/,/\b(church|chapel|tabernacle|cathedral|baptist|catholic|lutheran|methodist|episcopal|presbyterian|pentecostal|christian)\b/],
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
export const spireEvidence=(b,roof)=>!!(roof?.peaks?.length || b.parts?.some(p=>towerPart(p) && p.height>0));
const venue=p=>categories(p).some(s=>/(^|_)place_of_worship$|^(church|church_cathedral|mosque|synagogue|buddhist_temple|hindu_temple|sikh_temple|gurdwara)$/.test(s));

const sanctuary=/\b(church|chapel|cathedral|basilica|tabernacle|parish|synagogue|temple|masjid|mosque|gurdwara|mandir|kingdom hall|meeting house|house of worship|iglesia|baptist|lutheran|presbyterian|methodist|episcopal)\b/i;
const other=/\b(school|academy|campus store|cemetery|office|rectory|parsonage|day ?care|preschool|child care|apartments?|dental|clinic|hospital|bank|hotel|funeral|mortuary|restaurant|chicken|pizza|store|museum|bookshop|schoolhouse|gym|annex|fellowship hall|parish hall|community hall|church (street|road|avenue) (apartments|plaza))\b/i;
const namedHall=name=>name && sanctuary.test(name) && !other.test(name) &&
  !/\b(church|chapel|temple|parish) (street|road|avenue|lane|st|rd|ave)\b/i.test(name);
const insideLot=(x,z,lot)=>inside(x,z,lot.outer) && !lot.holes?.some(h=>inside(x,z,h));
const eligible=b=>generic(b) && b.area>=85 && b.area<8500 && !(b.levels>3 || b.height>20 || b.shop || other.test(b.name));
const middle=b=>[(b.box[0]+b.box[2])*.5,(b.box[1]+b.box[3])*.5];

// A tagged church and a school or rectory often share a parcel. Rank the
// hall once for the parcel, not independently for every building in it.
function campusHalls(zones,buildings,pins,places) {
  const halls=new Map();
  for (const z of zones ?? []) {
    if (z.subtype!=='religious' || /cemetery|grave_yard|monastery/.test(z.kind)) continue;
    const campus=[],local=places.filter(p=>venue(p) && insideLot(p.x,p.z,z));
    let best=null,score=0;
    for (const b of buildings) {
      if (b.part || b.area<85 || !pins.has(b) && !eligible(b)) continue;
      const [x,y]=middle(b),box=z.box;
      if (box && (x<box[0] || y<box[1] || x>box[2] || y>box[3]) || !insideLot(x,y,z)) continue;
      campus.push(b);
      const located=local.some(p=>p.confidence>=.75 && insideLot(p.x,p.z,b));
      const rank=(pins.has(b)?100:0)+(namedHall(b.name)?30:0)+(located?14:0)+Math.sqrt(Math.min(2400,b.area))*.35+
        (/gable|hip/.test(b.roofShape)?3:0);
      if (rank>score || rank===score && b.id<best.id) {score=rank;best=b;}
    }
    if (best) {
      for (const b of campus) halls.set(b,best);
      if (!pins.has(best) && (best.area>=240 || namedHall(z.name) || local.length && best.area>=145))
        pins.set(best,local);
    }
  }
  return halls;
}

// A worship listing is evidence of use, not proof of a spire. Keep the
// building's own class when a congregation rents a suite or meets at home.
export function worshipSites(buildings,places=[],roofs,scout=false,zones) {
  const sites=new Map(),pins=new Map();
  for (const b of buildings) {
    if (b.part || b.area<45) continue;
    if (mapped(b) || generic(b) && (b.religion || b.denomination) || eligible(b) && namedHall(b.name)) pins.set(b,[]);
  }
  const halls=campusHalls(zones,buildings,pins,places);
  for (const p of places) {
    const worship=venue(p),label=namedHall(p.name);
    if (!worship && !((!p.category || p.category==='religious_organization') && (label || named(p.name)))) continue;
    let best=null,gap=Infinity,second=Infinity;
    for (const b of buildings) {
      const [w,n,e,s]=b.box;
      if (b.part || p.x<w-8 || p.x>e+8 || p.z<n-8 || p.z>s+8) continue;
      const d=inside(p.x,p.z,b.outer)?0:edgeDistance(p.x,p.z,b.outer);
      if (d>8 || b.holes?.some(h=>inside(p.x,p.z,h))) continue;
      if (d>gap || d===gap && (b.area>best.area || b.area===best.area && b.id>=best.id)) {
        second=Math.min(second,d);continue;
      }
      second=gap;best=b;gap=d;
    }
    if (!best || halls.has(best) && halls.get(best)!==best && !pins.has(best)) continue;
    if (!pins.has(best)) {
      if (!eligible(best) || !worship && !label) continue;
      const peak=spireEvidence(best,roofs?.[best.id]);
      const located=gap===0 || gap<=3 && second-gap>=2 && p.confidence>=.85;
      if (!located) continue;
      if (places.some(o=>o!==p && o.confidence>=.8 && !venue(o) && !namedHall(o.name) &&
          !/religious|non_profit|community_center/.test(o.category) && insideLot(o.x,o.z,best))) continue;
      const sure=label && p.confidence>=(worship?.63:.9) && (best.area>=145 || p.confidence>=.9 && gap===0);
      if (!sure && !peak && !scout) {
        const top=worshipStyle({places:[p]}).top;
        if (gap || !worship || top==='cross' || top==='spire' || top==='none') continue;
      }
      pins.set(best,[]);
    }
    if (!pins.get(best).includes(p)) pins.get(best).push(p);
  }
  for (const [b,list] of pins) {
    const style={...worshipStyle({...b,places:list})};
    const denomination=[b.denomination,b.name,...list.flatMap(p=>[p.name,p.category])].filter(Boolean).join(' ').replaceAll('_',' ');
    if (/\b(baptist|lutheran|presbyterian|congregational|methodist|episcopal|anglican|united church of christ)\b/i.test(denomination))
      style.parish=true;
    sites.set(b,style);
  }
  return sites;
}
