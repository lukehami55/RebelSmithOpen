import {withinLower48} from './lower48.js';
export {withinLower48,withinLower48 as withinUsCoverage};
export {computeWorldOrigin} from './upstream-geo.js';

export function wrapLongitude(longitude) {
  if (longitude>=-180 && longitude<180) return longitude;
  return ((longitude+180)%360+360)%360-180;
}

export const toWorld = (lat, lon, origin) => [
  wrapLongitude(lon-origin.centerLon) * origin.mPerDegLon,
  (origin.centerLat - lat) * origin.mPerDegLat,
];

export const toGeo = (x, z, origin) => [
  origin.centerLat - z / origin.mPerDegLat,
  origin.centerLon + x / origin.mPerDegLon,
];

export function geoBounds([west, north, east, south], origin) {
  const [maxLat, minLon] = toGeo(west, north, origin);
  const [minLat, maxLon] = toGeo(east, south, origin);
  return [minLon, minLat, maxLon, maxLat];
}

export function canonicalBoxes([west,south,east,north]) {
  const left=wrapLongitude(west), right=left+(east-west);
  return right<=180 ? [[left,south,right,north]] :
    [[left,south,180,north],[-180,south,right-360,north]];
}

// World Explorer's coordinate syntax and Photon → Nominatim lookup.
export async function searchAddress(query, signal, onOutside) {
  const q = query.trim();
  const coordinates = q.match(/^\s*([-+]?\d+(?:\.\d+)?)\s*[,;\s]\s*([-+]?\d+(?:\.\d+)?)\s*$/);
  if (coordinates) {
    const [lat, lon] = coordinates.slice(1).map(Number);
    if (withinLower48(lat,lon)) {
      return [{lat, lon, name:`${lat.toFixed(5)}, ${lon.toFixed(5)}`}];
    }
    throw new Error('Outside the lower 48. Enter coordinates in the contiguous U.S.');
  }
  const escaped=encodeURIComponent(q);
  const number=q.match(/^([0-9]+[A-Za-z]?)\s/)?.[1]?.toLowerCase();
  let approximate=[];
  let providerResponded=false,first=true;
  const sources = [
    [`https://photon.komoot.io/api/?q=${escaped}&limit=5&countrycode=US`, data => (data.features ?? []).map(({geometry, properties:p}) => ({
      lon:geometry.coordinates[0], lat:geometry.coordinates[1], country:p.countrycode, houseNumber:p.housenumber,
      name:[p.street ? [p.housenumber,p.street].filter(Boolean).join(' ') : p.name, p.city ?? p.county, p.state].filter(Boolean).join(', '),
    }))],
    [`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us&limit=5&q=${escaped}`,
      data=>data.map(p=>({lat:+p.lat,lon:+p.lon,name:p.display_name,country:p.address?.country_code,houseNumber:p.address?.house_number}))],
  ];
  for (const [url, decode] of sources) {
    try {
      const response = await fetch(url, {signal:AbortSignal.any([signal, AbortSignal.timeout(5200)])});
      if (response.ok) {
        const hits=decode(await response.json()).filter(r=>Number.isFinite(r.lat) && Number.isFinite(r.lon));
        const results=hits.filter(r=>r.country?.toUpperCase()==='US' && withinLower48(r.lat,r.lon));
        if (first && hits.length) {
          first=false;
          if (hits[0]!==results[0]) onOutside?.(hits[0].name || q);
        }
        providerResponded=true;
        if (!number && results.length) return results;
        const exact=results.filter(r=>String(r.houseNumber ?? '').toLowerCase()===number);
        if (exact.length) return exact;
        if (!approximate.length) approximate=results.map(r=>({...r,approximate:true}));
      }
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  if (!providerResponded) throw new Error('Address lookup is temporarily unavailable. Try coordinates.');
  return approximate;
}

export function surfaceHeight(data, x, z) {
  const {bounds:[west,north,east,south], heights, side} = data;
  const u = Math.max(0, Math.min(side - 1, (x - west) / (east - west) * (side - 1)));
  const v = Math.max(0, Math.min(side - 1, (z - north) / (south - north) * (side - 1)));
  const i = Math.min(side - 2, Math.floor(u)), j = Math.min(side - 2, Math.floor(v));
  const a = u - i, b = v - j, offset = j * side + i;
  const h00 = heights[offset], h10 = heights[offset + 1], h01 = heights[offset + side], h11 = heights[offset + side + 1];
  // Match the terrain triangles, including their shared diagonal.
  return a + b <= 1 ? h00 + a * (h10 - h00) + b * (h01 - h00) :
    h11 + (1 - a) * (h01 - h11) + (1 - b) * (h10 - h11);
}

export function inside(x, z, ring) {
  let result = false;
  for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
    const [ax,az] = ring[i], [bx,bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) result = !result;
  }
  return result;
}
export const insidePolygon = (x,z,p) => inside(x,z,p.outer) && !p.holes.some(r => inside(x,z,r));

export function extent(ring) {
  const output = [Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of ring) {
    output[0] = Math.min(output[0],x); output[1] = Math.min(output[1],z);
    output[2] = Math.max(output[2],x); output[3] = Math.max(output[3],z);
  }
  return output;
}
export const overlaps = (a,b,pad=0) => a[0]<b[2]+pad && a[1]<b[3]+pad && a[2]>b[0]-pad && a[3]>b[1]-pad;
/** Might a map feature reach into bounds? Answers from its box alone; see upstream-geo.js. */
export function reaches(f,bounds,origin,pad=0) {
  const g=f.geo;
  if (!g) return true;
  const [w,s]=toWorld(g[0],g[1],origin),[e,n]=toWorld(g[2],g[3],origin);
  return w<bounds[2]+pad && n<bounds[3]+pad && e>bounds[0]-pad && s>bounds[1]-pad;
}
export const contains = (b,x,z) => x>=b[0] && z>=b[1] && x<b[2] && z<b[3];
