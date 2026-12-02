// Broad U.S. character from coordinates alone. Kits use it for plausible
// defaults (species, cladding, lawn, pavement age) where the sources are silent.
const boxes=[
  // biome, west, south, east, north (first match wins)
  ['hawaii',-161,18.5,-154.5,22.6],
  ['alaska',-180,51,-129,72],
  ['florida',-83.4,24.3,-79.8,29.4],
  ['desert',-117.2,31.2,-108.8,37.1],
  ['california',-122.8,32.4,-117.2,38.6],
  ['california',-124.5,36.5,-119.8,40.4],
  ['northwest',-124.9,40.4,-120.6,49.1],
  ['mountain',-120.6,37.1,-104.3,49.1],
  ['highdesert',-108.8,31.2,-103.1,37.1],
  ['texas',-103.1,25.7,-94.6,33.4],
  ['plains',-104.3,33.4,-96.2,49.1],
  ['midwest',-96.2,38.2,-80.6,49.4],
  ['southeast',-94.6,28.8,-75.2,36.6],
  ['south',-96.2,33.4,-80.6,38.2],
  ['northeast',-80.6,36.6,-66.8,47.5],
];
export function regionAt(lat,lon) {
  const biome=boxes.find(([,w,s,e,n])=>lon>=w && lon<=e && lat>=s && lat<=n)?.[0] ?? 'midwest';
  const arid=biome==='desert' || biome==='highdesert';
  return {biome,lat,lon,arid,warm:lat<34,palms:['florida','hawaii','desert','california'].includes(biome),
    snow:lat>39 && !['california','northwest'].includes(biome)};
}
