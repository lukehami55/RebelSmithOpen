import {planFlat,planGarage} from '../garages/plan.js';
import {sitesOf} from '../../data/sites.js';
import {hydrate} from '../buildings/plan.js';
import {frame,centroid,area,orientedBox} from '../buildings/poly.js';
import {contains,fits,bounds,rectangle,clamp,overlapsRect,photographed} from './geometry.js';
import {readRoofObjects,sunny} from './read.js';
import {onRoof} from './beds.js';
import {parkingArrays} from './parking.js';
import {skylightGrid} from './skylights.js';
import {readSolarBlocks} from './logistics.js';
import {readCanopy,canopyPieces,lotCanopies} from './canopies.js';
import {hospitalMark} from './read-helipad.js';
import {roofPieces} from './plan-roof.js';
import {planSites,glassBays,nurseryRoof} from './sites.js';
import {assembleRooftop,groundPieces} from './assemble.js';
import {greenhouse,piece} from './recipe.js';
import {spaceOf} from '../../world/clearance.js';
import {claimedByRanges} from '../ranges/read.js';

const photoCache=new WeakMap(),blockIds=new WeakMap();
let serial=0;
// A worker can rebuild a tile with a fresh sampler for the same decoded photos.
// Include every intersecting block, so a newly loaded span invalidates old gaps.
function evidenceCache(tile,p) {
  if (p.id==null || !tile.imagery) return null;
  const [w,n,e,s]=p.b.box;
  const blocks=tile.imageBlocks?.filter(b=>b && b.bounds[2]>w-6 && b.bounds[0]<e+6 && b.bounds[3]>n-6 && b.bounds[1]<s+6);
  const ids=blocks?.map(b=>{
    if (!blockIds.has(b)) blockIds.set(b,++serial);
    return blockIds.get(b);
  }).sort((a,b)=>a-b);
  const owner=blocks?.length?blocks.find(b=>blockIds.get(b)===ids[0]):tile.imagery;
  let cache=photoCache.get(owner);
  if (!cache) photoCache.set(owner,cache=new Map());
  const key=[p.id,p.kind,Boolean(p.flat || p.design),p.reg.angle,p.reg.ring,p.b.holes,ids].join('/');
  if (!cache.has(key)) {
    if (cache.size>=1024) cache.delete(cache.keys().next().value);
    cache.set(key,{solar:new Map()});
  }
  return cache.get(key);
}
const usable=new Set(['warehouse','office','hotel','midrise','tower','apartment','civic','school','strip','pad','retail','bigbox','mainstreet','canopy','parking']);
const centre=s=>s.point ?? (s.outer?centroid(s.outer):null);
function marks(tile,p,records,entry) {
  const out=[],ring=p.reg.ring,holes=p.b.holes ?? [];
  let seen;
  for (const {site,at} of records) {
    const box=p.b.box;
    if (box && (at[0]<box[0]-1 || at[0]>box[2]+1 || at[1]<box[1]-1 || at[1]>box[3]+1)) continue;
    if (!contains(ring,holes,...at)) continue;
    let [x,z]=at,angle=p.reg.angle;
    const isAir=site.kind==='air',location=site.raw?.location;
    if (/^(ground|surface|land|outdoor_ground|wall|facade|water|floating)$/.test(location)) continue;
    if (!isAir && site.outer && p.b.area>2400 && Math.abs(area(site.outer))>850) {
      seen??=new Set();
      const key=site.box.map(Math.round).join(',');
      if (!seen.has(key) && tile.imagery) {
        const id=[site.id,site.outer,site.holes].join('/');
        let rows=entry?.solar.get(id);
        if (!rows) {rows=readSolarBlocks(tile.imagery,site,p);entry?.solar.set(id,rows);}
        out.push(...rows);
      }
      seen.add(key);continue;
    }
    // Thin photovoltaic banks are often turned relative to the building.
    // Boxing them in the building frame filled the access aisles with
    // modules. Keep exact surveyed rectangles even across imagery gaps.
    let width=isAir?16:5.6,depth=isAir?16:3.8,mapped=/^(roof|rooftop)$/.test(location);
    if (site.outer) {
      if (site.holes?.length) continue;
      const box=site.outer.length<=48?orientedBox(site.outer):null;
      if (box && box.area>0 && Math.abs(area(site.outer))>=box.area*(isAir?.68:.94)) {
        ({cx:x,cz:z,w:width,d:depth,angle}=box);
        mapped=true;
      } else {
        const f=frame(x,z,angle),[u,v,a,b]=bounds(site.outer.map(q=>f.local(...q)));
        width=a-u;depth=b-v;
        mapped=false;
      }
    }
    const w=isAir?clamp(Math.min(width,depth),8,25):width,d=isAir?w:depth;
    if ((mapped || photographed(tile.imagery,{x,z,w,d,angle})) && fits(x,z,w,d,angle,ring,holes,.3))
      out.push({type:isAir?'helipad':'solar',x,z,w,d,angle,confidence:1,blue:false,mapped});
  }
  return out;
}
function terrace(tile,p,obs) {
  if (!obs.some(q=>q.type==='pool' || q.type==='green')) return null;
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
// On a house the shadow of a higher part, a chimney or a tree is as dark and as straight as a small array. Where roofs are low and
// the sun is the rule (or the map says so) the reading stands; elsewhere only what is plainly blue and lighter than shade.
function shaded(tile,p,q) {
  if (!p.design && !p.flat || sunny(tile)) return false;
  if (!q.blue) return true;
  const c=tile.imagery?.color(q.x,q.z);
  return !c || c[0]*.3+c[1]*.59+c[2]*.11<60;
}
export function planRooftop(tile) {
  if (tile.rooftopPlan) return tile.rooftopPlan;
  const air=sitesOf(tile,'air').filter(q=>q.cls==='helipad' || q.raw?.aeroway==='helipad'),solar=sitesOf(tile,'solar');
  const marksOnTile=[...air,...solar].map(site=>({site,at:centre(site)})).filter(q=>q.at);
  const sites=planSites(tile),buildings=tile.buildingPlan?.buildings ?? [];
  const farms=[...sitesOf(tile,'nursery','farm').filter(q=>q.outer),...(tile.vectors.farmland ?? [])];
  for (const p of buildings) {
    // A building another kit puts up (gen/ranges) has a roof of that kit's.
    if (p.owned===false || claimedByRanges(tile,p.id)) continue;
    if (p.kind==='greenhouse' || p.b.kind==='greenhouse' || nurseryRoof(tile,p,farms,buildings)) {
      p.glassBays=glassBays(p,tile.imagery);
      if (p.glassBays.length && p.kind!=='greenhouse') {
        p.kind='greenhouse';p.door=null;p.garage=null;
        const f=tile.buildingPlan.frontage.find(q=>q.id===p.id);
        if (f) Object.assign(f,{kind:p.kind,door:null,garage:null,doors:undefined,garages:undefined});
      }
      for (const o of p.glassBays) {
        const outer=rectangle(o.x,o.z,o.width*o.bays,o.length,o.angle),s={outer,holes:[],box:bounds(outer)};
        (tile.kitOutlines ??=[]).push(s);
      }
      continue;
    }
    if (!p.flat && !p.design && !p.parts && !usable.has(p.kind)) continue;
    // An open garage's roof is its top deck (gen/garages): nothing stands on it.
    if (p.kind==='parking' && (planGarage(p.reg.local,{levels:p.massing?.storeys}) || planFlat(p.reg.local))) continue;
    const entry=evidenceCache(tile,p),observed=marksOnTile.length?marks(tile,p,marksOnTile,entry):[];
    if (p.kind==='canopy') {
      const rows=readCanopy(tile,p,solar);
      if (rows.length) {
        p.panelBays=rows;p.fuel=false;
        const height=p.b.height || (p.f.area>60?3.42:2.92);
        p.panelTop=Math.max(...p.reg.ring.map(q=>tile.rawHeight(...q)))+clamp(height,2.8,9);
      }
      continue;
    }
    if (!observed.some(q=>q.block)) {
      // Fixture heights depend on the small, low-pitch survey planes. A
      // regenerated building plan can contain fresh copies of the same survey.
      const survey=p.design || p.flat || !p.obs?.planes?.length?'':JSON.stringify([p.obs.eave,
        p.obs.planes.filter(q=>q.pitch<14 && q.area<60).map(q=>[q.a,q.b,q.c,q.poly])]);
      let objects=entry?.objects;
      if (!objects || entry.survey!==survey) {
        const grid={};objects=readRoofObjects(tile,p,grid);
        objects.push(...skylightGrid(tile,p,objects,grid));
        if (entry) Object.assign(entry,{objects,survey});
      }
      const amenities=p.kind==='hotel' || p.kind==='apartment' || p.kind==='parking' || p.b.kind==='apartments' || p.finish.residential || p.parts?.style==='tower' || p.kind==='tower';
      observed.push(...objects.filter(q=>(q.type!=='pool' || amenities) && (q.type!=='solar' || !shaded(tile,p,q)) && (q.type!=='green' || onRoof(q,tile,p))));
    }
    if (!observed.some(q=>q.type==='helipad')) {const mark=hospitalMark(tile,p);if (mark) observed.push(mark);}
    const patio=terrace(tile,p,observed);if (patio) observed.push(patio);
    if (observed.length || p.parts?.style==='tower' && p.parts.top>=65) p.roofObjects=observed;
  }
  tile.rooftopPlan=sites;
  return sites;
}
// Continue a shop division into the rear service apron only where a
// short screen still leaves a full traffic lane behind both businesses.
export function rearScreens(tile,p) {
  if (p.kind!=='mainstreet' || p.f?.courts || !p.f?.roofBreaks || !tile.surfaceAt) return [];
  const space=spaceOf(tile),out=[],front=p.reg.angle+p.front*Math.PI/2;
  for (const q of p.f.roofBreaks) {
    const dot=Math.cos(q.angle-front);
    if (Math.abs(dot)<.92) continue;
    const angle=q.angle+(dot>0?Math.PI:0),ux=Math.cos(angle),uz=Math.sin(angle);
    const at=t=>[q.x+ux*(q.w/2+.275+t),q.z+uz*(q.w/2+.275+t)];
    const [x,z]=at(2.15);
    if (!['hard','gravel'].includes(tile.surfaceAt(x,z))) continue;
    if (space.blocker('fence',{x,z,ux,uz,hu:1.55,hv:.16},{gap:.6,y1:1.6})) continue;
    if ([4,5.5,7,8.5].some(t=>!['hard','gravel','driveway','road'].includes(tile.surfaceAt(...at(t))))) continue;
    const a=tile.height(...at(.6)),b=tile.height(...at(3.7));
    if (Math.abs(a-b)>.14) continue;
    out.push(piece('fence',x,z,3.1,1.45,.15,angle,{base:true,y:Math.min(a,b)}));
  }
  return out;
}
export function generateRooftop(tile) {
  if (!tile.rooftopPlan) planRooftop(tile);
  const pieces=groundPieces(tile,tile.rooftopPlan);
  for (const p of tile.buildingPlan?.buildings ?? []) {
    if (p.owned===false) continue;
    const start=pieces.length;
    if (p.f?.roofBreaks) pieces.push(...rearScreens(tile,p));
    if (p.panelBays) pieces.push(...canopyPieces(tile,p.panelBays,p.panelTop));
    // Its ground is left as it lies (only this tile knows the house): the frame stands on the lowest corner.
    if (p.glassBays?.length) for (const o of p.glassBays) {
      const y=Math.min(...rectangle(o.x,o.z,o.width*o.bays,o.length,o.angle).map(q=>tile.height(...q)));
      pieces.push(...greenhouse(o.x,o.z,o).map(q=>({...q,y:y+(q.lift ?? 0)})));
    }
    if (p.roofObjects) pieces.push(...(p.roofPieces ?? roofPieces(tile,hydrate(p))));
    for (let i=start;i<pieces.length;i++) pieces[i].owner='b:'+p.id;
  }
  const solar=sitesOf(tile,'solar'),covered=lotCanopies(tile,solar);
  pieces.push(...covered.pieces,...parkingArrays(tile,solar,covered.shapes));
  return assembleRooftop(tile,pieces);
}
