import {contains,insidePolygon} from './geography.js';
import {spatialBins} from './spatial-bins.js';

const kinds=new Map([
  ['bare_rock','rock'],['rock','rock'],['scree','scree'],['shingle','scree'],
  ['sand','sand'],['dune','sand'],['beach','sand'],
  ['desert','desert'],['scrub','scrub'],['heath','scrub'],['shrub','scrub'],
]);

export const naturalGroundColors={
  rock:'#8a8175',scree:'#a3917d',sand:'#c5b28d',desert:'#ad9270',scrub:'#817b56',
};

export function naturalGroundKind(tags,raw={}) {
  const kind=[raw.natural,tags.class,tags.subtype].find(value=>kinds.has(value));
  if (kind==='beach' && ['gravel','shingle','pebbles','stone'].includes(raw.surface ?? tags.surface)) return 'scree';
  return kinds.get(kind) ?? null;
}

export const mineralGround=kind=>kind==='rock' || kind==='scree' || kind==='sand';

function rank(feature) {
  const type={rock:0,scree:1,sand:2,scrub:3,desert:4}[feature.kind];
  return type*2+Number(feature.source==='OpenFreeMap');
}

export function naturalGroundAt(features,bounds) {
  if (!features?.length) return ()=>undefined;
  const index=spatialBins(bounds);
  for (const f of features.toSorted((a,b)=>rank(a)-rank(b))) index.add(f,f.box);
  return (x,z)=>index.at(x,z).find(f=>contains(f.box,x,z) && insidePolygon(x,z,f))?.kind;
}
