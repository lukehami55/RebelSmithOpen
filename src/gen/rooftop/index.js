import {sitesOf} from '../../data/sites.js';
import {hydrate} from '../buildings/plan.js';
import {frame,centroid} from '../buildings/poly.js';
import {contains,fits,hits,bounds,rectangle,clamp,overlapsRect} from './geometry.js';
import {readRoofObjects} from './read.js';
import {parkingArrays} from './parking.js';
import {skylightGrid} from './skylights.js';
import {readSolarBlocks} from './logistics.js';
import {readCanopy,canopyPieces,lotCanopies} from './canopies.js';
import {hospitalMark} from './read-helipad.js';
import {roofPieces} from './plan-roof.js';
import {planSites,glassBays,nurseryRoof} from './sites.js';
import {assembleRooftop,groundPieces} from './assemble.js';
import {greenhouse} from './recipe.js';
import {planeOf} from '../recreation/grade.js';

const usable=new Set(['warehouse','office','hotel','midrise','tower','apartment','civic','school','strip','pad','retail','bigbox','mainstreet','canopy','parking']);
const centre=s=>s.point ?? (s.outer?centroid(s.outer):null);
function marks(tile,p,air,solar) {
  const out=[],angle=p.reg.angle,ring=p.reg.ring,holes=p.b.holes ?? [];
  const seen=new Set();
  for (const site of [...air,...solar]) {
    const at=centre(site);if (!at || !contains(ring,holes,...at)) continue;
    const [x,z]=at,isAir=site.kind==='air';
    if (!isAir && site.outer && p.b.area>2400 && (site.box[2]-site.box[0])*(site.box[3]-site.box[1])>850) {
      const key=site.box.map(Math.round).join(',');
      if (!seen.has(key)) out.push(...readSolarBlocks(tile.imagery,site,p));
      seen.add(key);continue;
    }
    const dims=site.outer?bounds(site.outer.map(q=>frame(x,z,angle).local(...q))):null;
    const width=dims?dims[2]-dims[0]:isAir?16:5.6,depth=dims?dims[3]-dims[1]:isAir?16:3.8;
    const w=isAir?clamp(Math.min(width,depth),8,25):width,d=isAir?w:depth;
    if (fits(x,z,w,d,angle,ring,holes,.3)) out.push({type:isAir?'helipad':'solar',x,z,w,d,angle,confidence:1,blue:false});
  }
  return out;
}
function terrace(tile,p,obs) {
  if (!tile.imagery || p.b.area<450 || !(p.kind==='apartment' || p.b.kind==='apartments' || p.finish.residential || p.kind==='hotel' || obs.some(q=>q.type==='pool'))) return null;
  const f=frame(p.reg.cx,p.reg.cz,p.reg.angle),[u0,v0,u1,v1]=p.reg.box;
  for (let v=v0+4;v<v1-4;v+=5.5) for (let u=u0+5;u<u1-5;u+=6) {
    const [x,z]=f.world(u,v);
    const pool=obs.find(q=>q.type==='pool' && Math.hypot(q.x-x,q.z-z)<Math.max(q.w,q.d)/2+7);
    const near=pool || obs.some(q=>(q.type==='pool' || q.type==='green') && Math.hypot(q.x-x,q.z-z)<12);
    if (!near || pool && overlapsRect(pool,{x,z,w:6,d:4.4,angle:f.angle},.5) || !fits(x,z,6,4.4,f.angle,p.reg.ring,p.b.holes ?? [],.8)) continue;
    let warm=0;
    for (const du of [-2,0,2]) for (const dv of [-1.5,0,1.5]) {
      const c=tile.imagery.color(...f.world(u+du,v+dv));if (c && c[0]>117 && (c[0]>c[1]+4 && c[1]>c[2]+6 && c[0]-c[2]<55 || pool && Math.max(...c)-Math.min(...c)<23)) warm++;
    }
    if (warm>=8) return {x,z,w:6,d:4.4,type:'terrace',angle:f.angle,confidence:.81};
  }
  return null;
}
export function planRooftop(tile) {
  if (tile.rooftopPlan) return tile.rooftopPlan;
  const air=sitesOf(tile,'air').filter(q=>q.cls==='helipad' || q.raw?.aeroway==='helipad'),solar=sitesOf(tile,'solar');
  const sites=planSites(tile),buildings=tile.buildingPlan?.buildings ?? [];
  const farms=[...sitesOf(tile,'nursery','farm').filter(q=>q.outer),...(tile.vectors.farmland ?? [])];
  for (const p of buildings) {
    if (!hits(p.b.box,tile.bounds.map((v,i)=>v+(i<2?-12:12)))) continue;
    if (p.kind==='greenhouse' || p.b.kind==='greenhouse' || nurseryRoof(tile,p,farms,buildings)) {
      p.glassBays=glassBays(p,tile.imagery);
      if (p.glassBays.length && p.kind!=='greenhouse') {
        p.kind='greenhouse';p.door=null;p.garage=null;
        const f=tile.buildingPlan.frontage.find(q=>q.id===p.id);
        if (f) Object.assign(f,{kind:p.kind,door:null,garage:null,doors:undefined,garages:undefined});
      }
      for (const o of p.glassBays) {
        const outer=rectangle(o.x,o.z,o.width*o.bays,o.length,o.angle),s={outer,holes:[],box:bounds(outer)};
        (tile.kitOutlines ??=[]).push(s);(tile.kitPads ??=[]).push({outline:s,plane:planeOf(tile.rawHeight,outer,0),ease:1});
      }
      continue;
    }
    // The building survey returns roof heights only to the footprint's owning tile.
    // A neighbouring recipe can differ by whole storeys. Without its roof datum
    // leave the unverified span bare. Mapped shelter heights depend only on grade.
    if (p.owned===false && !p.obs && p.kind!=='canopy') continue;
    if (!p.flat && !p.design && !p.parts && !usable.has(p.kind)) continue;
    const observed=marks(tile,p,air,solar);
    if (p.kind==='canopy') {
      const rows=readCanopy(tile,p,solar);
      if (rows.length) {
        p.panelBays=rows;p.fuel=false;
        const height=p.b.height || (p.f.area>60?3.42:2.92);
        p.panelTop=Math.max(...p.reg.ring.map(q=>tile.rawHeight(...q)))+clamp(height,2.8,9);
      }
      continue;
    }
    const amenities=p.kind==='hotel' || p.kind==='apartment' || p.kind==='parking' || p.b.kind==='apartments' || p.finish.residential;
    if (!observed.some(q=>q.block)) {
      observed.push(...readRoofObjects(tile,p).filter(q=>q.type!=='pool' || amenities));
      observed.push(...skylightGrid(tile,p,observed));
    }
    if (!observed.some(q=>q.type==='helipad')) {const mark=hospitalMark(tile,p);if (mark) observed.push(mark);}
    const patio=terrace(tile,p,observed);if (patio) observed.push(patio);
    if (observed.length) p.roofObjects=observed;
  }
  tile.rooftopPlan=sites;
  return sites;
}
export function generateRooftop(tile) {
  if (!tile.rooftopPlan) planRooftop(tile);
  const pieces=groundPieces(tile,tile.rooftopPlan);
  for (const p of tile.buildingPlan?.buildings ?? []) {
    const start=pieces.length;
    if (p.panelBays) pieces.push(...canopyPieces(tile,p.panelBays,p.panelTop));
    if (p.glassBays?.length) for (const o of p.glassBays) pieces.push(...greenhouse(o.x,o.z,o));
    if (p.roofObjects) pieces.push(...(p.roofPieces ?? roofPieces(tile,hydrate(p))));
    for (let i=start;i<pieces.length;i++) pieces[i].owner='b:'+p.id;
  }
  const solar=sitesOf(tile,'solar'),covered=lotCanopies(tile,solar);
  pieces.push(...covered.pieces,...parkingArrays(tile,solar,covered.shapes));
  return assembleRooftop(tile,pieces);
}
