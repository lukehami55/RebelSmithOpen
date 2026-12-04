// World metres depend on where the game was opened. A hash that must give a place the same look on every visit
// (a neighbourhood's builders, a block's fences) takes this instead: metres east and south on the Earth itself.
export function fixedOf(x,z,origin) {
  if (!origin?.mPerDegLat) return [x,z];
  const lat=origin.centerLat-z/origin.mPerDegLat,lon=origin.centerLon+x/origin.mPerDegLon;
  return [lon*111320*Math.cos(lat*Math.PI/180),-lat*110574];
}
