// The sign by the road: one for a lone business, one for a centre. It stands on open ground between the
// building and its street, out of the way of drives, and only where there is a name to put on it.
import {recipeById} from './catalogue.js';
import {siteSign} from './pieces.js';
import {ownName} from '../buildings/signs.js';

const INK='#1f2022',PALE='#e9e6de';
const line=t=>{
  const r=t.brand?recipeById(t.brand):null;
  return r?{text:r.text || t.text,ink:r.ink,panel:r.panel ?? r.panel2 ?? '#33363a'}:{text:t.text,ink:INK,panel:PALE};
};

/** What the sign says: lines, the top one largest; or null. */
export function siteLines(p) {
  const biz=p.biz;
  if (!biz) return p.kind==='school' || p.kind==='civic' || p.kind==='church'?named(p):null;
  if (biz.centre) return [{text:biz.centre,ink:PALE,panel:'#3a3f46'},...biz.tenants.slice(0,4).map(line)];
  if (biz.anchor) return [line(biz.anchor)];
  if (biz.tenants.length>2) return biz.tenants.slice(0,5).map(line);
  return named(p);
}
function named(p) {
  const text=ownName(p);
  return text?[{text,ink:PALE,panel:'#3a3f46'}]:null;
}

export function placeSiteSign(sink,p,tile,ctx) {
  const lines=siteLines(p);
  if (!lines || !ctx || p.f.area<110 || p.kind==='canopy') return;
  const r=p.biz?.anchor?.brand?recipeById(p.biz.anchor.brand):null,[cx,cz]=p.center,size=Math.max(p.f.len,20)/2;
  const roads=ctx.roadsNear(cx,cz,size+85).filter(q=>q.road.cls!=='service' && q.weight>=.35 && q.d>size*.4);
  const big=roads.sort((a,b)=>a.d/a.weight-b.d/b.weight)[0];
  if (!big) return;
  const l=Math.hypot(big.x-cx,big.z-cz) || 1,ux=(big.x-cx)/l,uz=(big.z-cz)/l;
  // Along the street edge nearest the building, the first spot of open ground with room round it.
  for (const back of [6.5,8.5,11,14,18]) for (const k of [0,1,-1,2,-2,3,-3,4,-4]) {
    const x=big.x-ux*back+big.tx*k*5,z=big.z-uz*back+big.tz*k*5;
    if (x<tile.bounds[0]-30 || z<tile.bounds[1]-30 || x>tile.bounds[2]+30 || z>tile.bounds[3]+30) continue;
    if (tile.surfaceAt(x,z)!=='ground' || tile.clearance(x,z)<1.1) continue;
    if ([...ctx.nearBuildings(x,z,9)].some(b=>x>b.box[0]-5 && x<b.box[2]+5 && z>b.box[1]-5 && z<b.box[3]+5)) continue;
    if (tile.lidar?.canopies?.some(c=>Math.hypot(c.x-x,c.z-z)<Math.max(2.2,c.radius*.8))) continue;
    if (sink.siteSigns?.some(q=>Math.hypot(q[0]-x,q[1]-z)<22)) return;
    (sink.siteSigns ??=[]).push([x,z]);
    const form=r?.site ?? (lines.length>2 || p.kind==='bigbox'?'pylon':'monument');
    // Cabinets face along the street.
    siteSign(sink,{x,z,ground:tile.height(x,z),dir:[-big.tz,big.tx]},form==='pylon' && big.weight<.5 && lines.length<2?'monument':form,lines,{price:Boolean(p.biz?.fuel),seed:p.seed});
    return;
  }
}
