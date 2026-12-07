import {extent,overlaps,reaches,toWorld} from './geography.js';

const AMPHI=/\bamphitheat(?:er|re)s?\b|\bopen[-_ ]air[-_ ]theat(?:er|re)\b/i;

export function venueRole(tags,raw={}) {
  const type=[tags.class,tags.subclass,tags.subtype,tags.basic_category,raw.amenity,raw.leisure,raw.building,raw.man_made].join(' ');
  const name=tags['@name'] ?? tags.name ?? raw.name ?? '';
  if (/\b(?:parking|trailhead|campground|lot\s*\d*)\b/i.test(name)) return null;
  if (AMPHI.test(type) || AMPHI.test(name) || /\btheat(?:er|re)\b/.test(type) && /^(open_air|amphi|amphitheatre)$/.test(raw['theatre:type'] ?? '')) return 'venue';
  if (/\bperforming_arts_venue\b/.test(type)) return 'candidate';
  if (/\b(?:stage|outdoor_stage|bandshell)\b/.test(type) || /\b(?:stage|bandshell)\s*$/i.test(name)) return 'stage';
  if (/\b(?:bleachers|grandstand|seating|terraced_seating)\b/.test(type)) return 'seating';
  return null;
}

// Reuse the features already brought in for recreation, buildings and places.
export function readVenues(themes,bounds,origin) {
  const seen=new Set(),out=[];
  for (const [source,tiles,layers] of themes) for (const tile of tiles) for (const layer of layers) for (const f of tile[layer] ?? []) {
    if ((f.type!==1 && f.type!==3) || !reaches(f,bounds,origin)) continue;
    const role=venueRole(f.tags,f.raw),name=f.tags['@name'] ?? f.tags.name ?? f.raw?.name ?? '';
    if (!role || f.type===1 && role!=='venue' && role!=='candidate') continue;
    for (const shape of f.geom) {
      const project=([lat,lon])=>toWorld(lat,lon,origin);
      const outer=f.type===3?shape.outer.map(project):null,point=outer?null:project(shape);
      const box=outer?extent(outer):[...point,...point],id=String(f.tags.id ?? f.id ?? '');
      const key=[source,role,id,...box.map(Math.round)].join(':');
      if (seen.has(key) || !overlaps(box,bounds)) continue;
      seen.add(key);
      out.push({id:key,role,name,source,box,point,outer,holes:outer?shape.holes.map(r=>r.map(project)):[]});
    }
  }
  return out;
}
