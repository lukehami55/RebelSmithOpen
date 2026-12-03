import {sitesOf} from '../../data/sites.js';
import {area,inside,put,rect,subset,touches} from './layout.js';
import {readFields} from './read-field.js';
import {planField,planPivot} from './plan-field.js';
import {readCemetery} from './read-cemetery.js';
import {planCemetery} from './plan-cemetery.js';
import {readAir} from './read-air.js';
import {planAir} from './plan-air.js';
import {readShore} from './read-shore.js';
import {planShore} from './plan-shore.js';
import {readMinor,baleDots} from './read-sites.js';
import {planMinor} from './plan-sites.js';
import {airGround,minorGround} from './grade.js';
import {assembleRural} from './assemble.js';

// Row geometry depends on the surveyed parcels and obstacles. Retain only a
// few warm tiles per worker. The ground still grades each instance at assembly.
const fieldPlans=new Map(),burialPlans=new Map(),imageIds=new WeakMap();
let nextImage=1;
function imageId(block){
  if(!block)return 0;
  if(!imageIds.has(block))imageIds.set(block,nextImage++);
  return imageIds.get(block);
}
function plantedRecipes(tile,fields) {
  const v=tile.vectors,blocks=tile.imageBlocks,owner=tile.imageryBlock;
  let key,stamp;
  if(owner&&blocks&&fields.length){
    key=[tile.origin?.centerLat,tile.origin?.centerLon,...tile.bounds].join(',');
    const outlines=p=>[p.id,p.outer,p.holes];
    stamp=JSON.stringify([blocks.map(imageId).sort((a,b)=>a-b),fields.map(o=>[outlines(o.shape),o.shape.raw,o.shape.photo,o.other.map(outlines),
      o.crop,o.yaw,o.across,o.along,o.growth,o.phase,o.ndvi,o.dormant,o.tint,o.circle]),v.roads,v.paths,
      ...[v.woods,v.nearBuildings,v.water,v.parking,v.golf].map(group=>group?.map(outlines)),tile.cdl?.photoFields?.map(p=>p.id)]);
    const old=fieldPlans.get(key);
    if(old?.stamp===stamp)return old.recipes;
  }
  const recipes=fields.map(o=>{
    const r=planField(o,tile);
    if(o.crop==='hay')for(const [x,z] of baleDots(tile.imagery,o.shape,o.box))
      put(r,'roundBale',x,z,o.yaw,{box:[.70,.72],h:1.42,margin:.7});
    return r;
  });
  if(key){
    if(fieldPlans.size>=6)fieldPlans.delete(fieldPlans.keys().next().value);
    fieldPlans.set(key,{stamp,recipes});
  }
  return recipes;
}
function burials(tile) {
  const plots=sitesOf(tile,'cemetery').filter(p=>p.outer && touches(p.box,tile.bounds));
  if(!plots.length)return [];
  const {paths,roads,water,woods}=tile.vectors;
  let key,stamp;
  if(tile.imageryBlock && tile.imageBlocks){
    key=[tile.origin?.centerLat,tile.origin?.centerLon,...tile.bounds].join(',');
    stamp=JSON.stringify([tile.imageBlocks.map(imageId).sort((a,b)=>a-b),plots,paths,roads?.filter(p=>p.cls==='service'),water,woods]);
    const old=burialPlans.get(key);if(old?.stamp===stamp)return old.recipes;
  }
  const recipes=plots.flatMap(p=>readCemetery(tile,p).map(o=>planCemetery(o)));
  if(key){
    if(burialPlans.size>=6)burialPlans.delete(burialPlans.keys().next().value);
    burialPlans.set(key,{stamp,recipes});
  }
  return recipes;
}
export function planRural(tile) {
  const start=performance.now(),{out:fields,pivots,lanes}=readFields(tile),recipes=[],blocked=new Set();
  const timings={},mark=k=>{const now=performance.now();timings[k]=+(now-last).toFixed(2);last=now;};
  let last=start;mark('fields');
  const planted=plantedRecipes(tile,fields);
  fields.forEach((o,i)=>{
    if(planted[i].pieces.length && !blocked.has(o.shape)){
      (tile.kitOutlines??=[]).push(o.shape);blocked.add(o.shape);
    }
  });
  if (fields.length || lanes.length) {
    tile.ruralFieldDecisions=fields;
    tile.ruralCrops=fields.slice().reverse().map(o=>({...o,crop:o.dormant && !['orchard','grain','hay'].includes(o.crop)?'bare':o.crop,box:subset(o.shape.box,tile.padded??tile.bounds)}));
    const ids=new Set((tile.vectors.farmland ?? []).map(p=>p.id));
    tile.ruralFarmland=[...blocked].filter(p=>!ids.has(p.id)).concat(lanes);
    for(const shape of lanes){
      tile.ruralCrops.push({crop:shape.bare?'bare':'vegetable',shape,box:shape.box});
      (tile.kitOutlines??=[]).push(shape);
    }
  }
  recipes.push(...planted,...pivots.map(p=>planPivot(p)));
  mark('rows');
  recipes.push(...burials(tile));
  mark('burials');tile.ruralAircraftMs=0;
  const air=readAir(tile);mark('airRead');if (air.length) airGround(tile,air);mark('airGrade');
  for (const o of air) recipes.push(planAir(o,tile,air));
  mark('markings');
  for (const o of readShore(tile)) {
    const r=planShore(o);minorGround(tile,r);recipes.push(r);
    if (o.kind==='jetty') for (const q of o.strips) (tile.ruralShoreOutlines ??=[]).push(area(rect(q.x,q.z,q.yaw,q.width+2,q.length+1)));
    if (r.ramp) (tile.ruralShoreOutlines ??=[]).push(...r.flats.map(f=>f.shape));
  }
  mark('shore');
  for (const o of readMinor(tile)) {const r=planMinor(o,tile);minorGround(tile,r);recipes.push(r);}
  tile.ruralPlan=recipes.filter(r=>r.pieces.length || r.paint.length || r.ramp || r.flats.length);
  mark('sites');tile.ruralStages=timings;tile.ruralPlanMs=performance.now()-start;
}
export function generateRural(tile) {
  const out=assembleRural(tile,tile.ruralPlan ?? []);
  if (tile.airGround?.length && tile.surfaceAt) {
    const base=tile.surfaceAt;
    tile.surfaceAt=(x,z)=>{const surface=base(x,z);return surface==='court'?(tile.airGround.find(s=>inside(s,x,z))?.use ?? surface):surface;};
  }
  out.meta.planning=tile.ruralStages;
  out.meta.planMs=+Number(tile.ruralPlanMs ?? 0).toFixed(2);
  if (tile.ruralFieldDecisions?.length) out.meta.fields=tile.ruralFieldDecisions.map(({id,crop,yaw,across,phase,dormant,growth,tint,shape,other,circle})=>({
    id,crop,pivot:circle?[circle.x,circle.z]:undefined,bearing:+((180-yaw*180/Math.PI)%180).toFixed(2),spacing:across,phase,dormant,growth,tint,
    unsownCorners:[[0,1],[2,1],[0,3],[2,3]].map(([a,b])=>other.some(p=>p.headland && inside(p,tile.bounds[a]+(a===0?.01:-.01),tile.bounds[b]+(b===1?.01:-.01)))),
    atCorners:[[0,1],[2,1],[0,3],[2,3]].map(([a,b])=>{
      const x=tile.bounds[a]+(a===0?.01:-.01),z=tile.bounds[b]+(b===1?.01:-.01);
      return inside(shape,x,z) && !other.some(p=>!p.headland && inside(p,x,z));
    })
  }));
  if (tile.ruralAircraftMs) out.meta.aircraftMs=+tile.ruralAircraftMs.toFixed(2);
  return out;
}
