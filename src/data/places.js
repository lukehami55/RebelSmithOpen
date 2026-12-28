// Business places and street addresses: names, brands and which street a building answers to.
// Phones, e-mails and social links in the source are never read.
import {reaches,toWorld} from './geography.js';

const parse=value=>{
  if (!value || typeof value==='object') return value ?? {};
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
const within=([x,z],[w,n,e,s])=>x>=w && x<=e && z>=n && z<=s;

/** [{id,name,brand,wikidata,category,kinds,confidence,x,z}] open businesses, surest first. */
export function readPlaces(tiles,bounds,origin,wanted=null) {
  const out=new Map();
  for (const tile of tiles) for (const f of tile.place ?? []) {
    const t=f.tags;
    if (f.type!==1 || !reaches(f,bounds,origin,1) || wanted && !wanted(t)) continue;
    if ( !t['@name'] || /closed/.test(t.operating_status ?? '') || Number(t.confidence)<.4) continue;
    const [x,z]=toWorld(f.geom[0][0],f.geom[0][1],origin);
    if (!within([x,z],bounds) || out.has(t.id)) continue;
    const taxonomy=parse(t.taxonomy),brand=parse(t.brand);
    out.set(t.id,{id:t.id,name:t['@name'],brand:brand.names?.primary ?? '',wikidata:brand.wikidata ?? '',category:taxonomy.primary ?? t.basic_category ?? '',
      kinds:taxonomy.hierarchy ?? [],confidence:Number(t.confidence) || 0,x,z});
  }
  return [...out.values()].sort((a,b)=>b.confidence-a.confidence || (a.id<b.id?-1:1));
}

/** Independent positions for shop names. They cannot create a business. */
export function readShopPoints(tiles,bounds,origin) {
  const out=[];
  for (const tile of tiles) for (const f of tile.poi ?? []) {
    if (f.type!==1 || !f.tags.name || !reaches(f,bounds,origin,1)) continue;
    const [x,z]=toWorld(f.geom[0][0],f.geom[0][1],origin);
    if (within([x,z],bounds)) out.push({name:f.tags.name,x,z});
  }
  return out;
}

/** [{id,number,street,unit,x,z}] */
export function readAddresses(tiles,bounds,origin) {
  const out=new Map();
  for (const tile of tiles) for (const f of tile.addressPoints ?? []) {
    if (f.type!==1 || !f.tags.street || !reaches(f,bounds,origin,1)) continue;
    const [x,z]=toWorld(f.geom[0][0],f.geom[0][1],origin);
    if (within([x,z],bounds) && !out.has(f.tags.id)) out.set(f.tags.id,{id:f.tags.id,number:String(f.tags.number ?? ''),street:f.tags.street,unit:f.tags.unit ?? '',x,z});
  }
  return [...out.values()];
}
