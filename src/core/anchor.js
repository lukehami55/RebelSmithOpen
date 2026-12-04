// A frame fixed on the Earth that differs from world metres only by a scale near 1 and an offset: N = x*sx+ox, z*sz+oz.
// Lattices (fill grids, noise, cells whose corners become positions) laid in N land on the same ground from any start,
// and the GPU gets it as one multiply-add. Scales are those of the origin's whole-degree band of latitude: two starts
// in one band agree exactly (east = longitude times a constant, south = latitude times a constant).
const LAT=lat=>111132.92-559.82*Math.cos(2*lat)+1.175*Math.cos(4*lat),LON=lat=>111412.84*Math.cos(lat)-93.5*Math.cos(3*lat);
const held=new WeakMap();
export function anchorOf(origin) {
  if (!origin?.mPerDegLon) return {sx:1,sz:1,ox:0,oz:0};
  if (held.has(origin)) return held.get(origin);
  const band=(origin.band ?? Math.floor(origin.centerLat)+.5)*Math.PI/180,mx=LON(band),mz=LAT(band);
  const a={sx:mx/origin.mPerDegLon,sz:mz/origin.mPerDegLat,ox:origin.centerLon*mx,oz:-origin.centerLat*mz};
  held.set(origin,a);
  return a;
}
export const toAnchor=(x,z,a)=>[x*a.sx+a.ox,z*a.sz+a.oz];
export const fromAnchor=(u,v,a)=>[(u-a.ox)/a.sx,(v-a.oz)/a.sz];
/** The offset for a shader, wrapped by `period` metres so float32 keeps millimetres: noise at world*s+o is fixed on the Earth. */
export function shaderAnchor(origin,period=8192) {
  const a=anchorOf(origin),wrap=v=>v-Math.floor(v/period)*period;
  return [a.sx,a.sz,wrap(a.ox),wrap(a.oz)];
}
