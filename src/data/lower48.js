// Census shoreline and borders, including the coastal margin. See tools/lower48.py.
import deltas from './lower48.json' with {type:'json'};

export const mapBounds=[[-135,17],[-55,56]];
export const outsideMessage='Outside the lower 48';

let polygons,bands;
function decode(ring) {
  const points=[];
  let x=0,y=0;
  for (let i=0;i<ring.length;i+=2) {
    x+=ring[i];y+=ring[i+1];
    points.push([x/10000,y/10000]);
  }
  points.push(points[0]);
  return points;
}
export function lower48Polygons() {
  return polygons ??=deltas.map(p=>p.map(decode));
}

// Index by tenths of a degree so even a dense block of nearby businesses
// needs only a handful of edge tests per address.
function indexEdges() {
  const rows=[];
  for (const polygon of lower48Polygons()) for (const ring of polygon) {
    for (let i=1;i<ring.length;i++) {
      const [x,y]=ring[i-1],[u,v]=ring[i];
      if (y===v) continue;
      const edge={x,y,v,slope:(u-x)/(v-y)};
      for (let j=Math.floor(Math.min(y,v)*10);j<=Math.floor(Math.max(y,v)*10);j++) (rows[j]??=[]).push(edge);
    }
  }
  return rows;
}
export function withinLower48(lat,lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat<24.2 || lat>49.6 || lon< -125.5 || lon> -66.4) return false;
  bands ??=indexEdges();
  let inside=false;
  for (const {x,y,v,slope} of bands[Math.floor(lat*10)] ?? []) {
    if ((y>lat)!==(v>lat) && lon<x+(lat-y)*slope) inside=!inside;
  }
  return inside;
}
