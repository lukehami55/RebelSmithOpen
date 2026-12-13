// A visit can opt into market day. Only mapped public squares provide a
// boundary, and the finished ground, access routes and permanent kit win.
import {contains,overlaps} from '../../data/geography.js';
import {gapTo,meets,spaceOf} from '../../world/clearance.js';
import {lineBoxes} from '../../world/clearance-base.js';
import {areaOf,boxesOverlap,rectFrame} from './geometry.js';
import {planMarket} from './plan-market.js';

export function marketRecipes(tile,furniture) {
  const v=tile.vectors;
  if (!v.marketSites?.length || !tile.surfaceAt) return [];
  const space=spaceOf(tile),out=[],seen=new Set();
  const openings=(tile.buildingPlan?.frontage ?? []).flatMap(q=>[q.garage,...q.garages ?? []]).filter(Boolean);
  const fixtures=furniture.pieces.map(p=>({x:p.x,z:p.z,ux:Math.cos(p.yaw ?? 0),uz:-Math.sin(p.yaw ?? 0),
    hu:p.box?.[0] ?? .5,hv:p.box?.[1] ?? .5}));
  for (const q of [...tile.streetPlan?.stands ?? [],...tile.streetPlan?.shade ?? []])
    fixtures.push({...q,hu:q.width/2,hv:q.depth/2});
  // Some tiles carry two copies of the same outline. Keep the version
  // with holes first so that a second, plain ring cannot fill a fountain.
  const sites=v.marketSites.filter(p=>overlaps(p.box,tile.bounds,5))
    .sort((a,b)=>b.holes.length-a.holes.length || String(a.id).localeCompare(String(b.id)));
  for (const plaza of sites) {
    const key=plaza.box.map(x=>Math.round(x*2)).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    const f=rectFrame(plaza.outer),market=plaza.designation==='marketplace';
    // An area tagged pedestrian may just be a widened sidewalk, an
    // entrance apron or a patio. Require an actual square to host stalls.
    if (f.hv<6 || f.hu>f.hv*3.5 || plaza.designation==='pedestrian' &&
        (f.hv<8 || areaOf(plaza)<Math.max(260,4*f.hu*f.hv*.44) || /\b(entrance|patio|steps|terrace)\b/i.test(plaza.name))) continue;
    const paths=(v.paths ?? []).filter(p=>!p.bridge && !p.tunnel && overlaps(p.box,plaza.box,4))
      .flatMap(p=>lineBoxes(p.points,Math.max(1.25,(p.width ?? 2)/2+.5)));
    const walls=(v.nearBuildings ?? []).filter(p=>p.outer && overlaps(p.box,plaza.box,3));
    const [w,n,e,b]=plaza.box;
    const points=v.marketFixtures?.filter(([x,z])=>x>w-2 && x<e+2 && z>n-2 && z<b+2);
    const id=plaza.id+':'+key,accepted=[],on=market?['ground','hard','gravel']:['hard','gravel'];
    const recipe=planMarket({id,plaza,frame:f,active:true,clear(s) {
      // Keep a continuous strip beside walls even where a recessed door
      // was not mapped. Service shutters need additional loading depth.
      if (!space.known(s.x,s.z) || paths.some(q=>boxesOverlap(q,s)) || fixtures.some(q=>boxesOverlap(q,s,.9)) ||
          points?.some(([x,z])=>gapTo(s,x,z)<1.5) || tile.landings?.some(p=>gapTo(s,p.x,p.z)<2)) return false;
      const centre=[s.x,s.z,s.x,s.z];
      if (walls.some(q=>overlaps(q.box,centre,6) && meets(s,{ring:q.outer},2.4)) ||
          openings.some(q=>gapTo(s,q.x,q.z)<4+(q.width ?? 3)/2) ||
          space.blocker('market',s,{on,soft:.35,road:1.5,gap:1,y1:4.3})) return false;
      const y=tile.height(s.x,s.z);
      for (const u of [-2.1,2.1]) for (const w of [-2.1,2.1])
        if (!(Math.abs(tile.height(...s.at(u,w))-y)<.08)) return false;
      accepted.push(s);
      return true;
    }});
    if (!recipe) continue;
    // Reserve across the seam for subsequent kits. Only the tile owning
    // the centre emits a canopy, its counter and its four post colliders.
    for (const s of accepted) space.claim('stand',s,{id,y1:4.3});
    if (accepted.some(s=>contains(tile.bounds,s.x,s.z))) out.push(recipe);
  }
  return out;
}
