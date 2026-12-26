// Business places and street addresses: names, brands and which street a building answers to.
// Phones, e-mails and social links in the source are never read.
import {reaches,toWorld} from './geography.js';
import {nearby,only} from './nearby.js';

const parse=value=>{
  if (!value || typeof value==='object') return value ?? {};
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
const within=([x,z],[w,n,e,s])=>x>=w && x<=e && z>=n && z<=s;

/** [{id,name,brand,wikidata,category,kinds,confidence,x,z}] open businesses, surest first. wanted: {name, test(tags)}, for some of them only. */
export function readPlaces(tiles,bounds,origin,wanted=null) {
  const out=new Map();
  for (const tile of tiles) for (const f of nearby(wanted?only(tile.place,wanted.name,f=>wanted.test(f.tags)):tile.place,bounds,origin,1)) {
    const t=f.tags;
    if (f.type!==1 || !reaches(f,bounds,origin,1)) continue;
    if ( !t['@name'] || /closed/.test(t.operating_status ?? '') || Number(t.confidence)<.4) continue;
    const [x,z]=toWorld(f.geom[0][0],f.geom[0][1],origin);
    if (!within([x,z],bounds) || out.has(t.id)) continue;
    const taxonomy=parse(t.taxonomy),brand=parse(t.brand);
    out.set(t.id,{id:t.id,name:t['@name'],brand:brand.names?.primary ?? '',wikidata:brand.wikidata ?? '',category:taxonomy.primary ?? t.basic_category ?? '',
      kinds:taxonomy.hierarchy ?? [],confidence:Number(t.confidence) || 0,x,z});
  }
  return [...out.values()].sort((a,b)=>b.confidence-a.confidence || (a.id<b.id?-1:1));
}

/** [{id,number,street,unit,x,z}] */
export function readAddresses(tiles,bounds,origin) {
  const out=new Map();
  for (const tile of tiles) for (const f of nearby(tile.addressPoints,bounds,origin,1)) {
    if (f.type!==1 || !f.tags.street || !reaches(f,bounds,origin,1)) continue;
    const [x,z]=toWorld(f.geom[0][0],f.geom[0][1],origin);
    if (within([x,z],bounds) && !out.has(f.tags.id)) out.set(f.tags.id,{id:f.tags.id,number:String(f.tags.number ?? ''),street:f.tags.street,unit:f.tags.unit ?? '',x,z});
  }
  return [...out.values()];
}
