import {sitesOf} from '../../data/sites.js';
import {area,inside,put,rect,touches} from './layout.js';
import {boundsOf,grow} from '../recreation/geometry.js';
import {groundOf,readFields} from './read-field.js';
import {planField,planPivot} from './plan-field.js';
import {fieldSurface} from './field-surface.js';
import {readCemetery} from './read-cemetery.js';
import {planCemetery} from './plan-cemetery.js';
import {readAir} from './read-air.js';
import {planAir} from './plan-air.js';
import {readShore} from './read-shore.js';
import {planShore} from './plan-shore.js';
import {readMinor,baleDots} from './read-sites.js';
import {planMinor} from './plan-sites.js';
import {minorGround} from './grade.js';
import {assembleRural} from './assemble.js';

function plantedRecipes(tile,fields) {
  return fields.map(o=>{
    const r=planField(o,tile);
    if (o.crop==='hay') for (const [x,z] of baleDots(tile.imagery,o.shape,o.box)) put(r,'roundBale',x,z,o.yaw,{box:[.7,.72],h:1.42,margin:.7});
    return r;
  });
}
const burials=tile=>sitesOf(tile,'cemetery').filter(p=>p.outer && touches(p.box,tile.bounds)).flatMap(p=>readCemetery(tile,p).map(o=>planCemetery({...o,origin:tile.origin})));
export function planRural(tile) {
  const {out:fields,pivots,lanes,yards}=readFields(tile),recipes=[],blocked=new Set();
  tile.fieldSurface=fieldSurface(tile,fields);
  const planted=plantedRecipes(tile,fields);
  fields.forEach((o,i)=>{
    if(planted[i].pieces.length && !blocked.has(o.shape)){
      // Trees along its edges stay; the rows make way for them.
      (tile.kitOutlines??=[]).push(...grow(o.shape,-14).map(q=>({...q,box:boundsOf(q.outer)})));blocked.add(o.shape);
    }
  });
  if (fields.length || lanes.length) {
    tile.ruralFieldDecisions=fields;
    tile.ruralCrops=groundOf({out:fields,lanes});
    tile.ruralYards=yards;
    const ids=new Set((tile.vectors.farmland ?? []).map(p=>p.id));
    // Cover remains a field even on bare ground or where no row centre
    // belongs to this tile. Do not turn a crop into trees at a tile seam.
    tile.ruralFarmland=fields.map(o=>o.shape).filter(p=>p.kind==='orchard' || !ids.has(p.id)).concat(lanes);
    (tile.kitOutlines ??= []).push(...lanes);
  }
  recipes.push(...planted,...pivots.map(p=>planPivot(p)));
  recipes.push(...burials(tile));
  const air=readAir(tile);
  tile.airRecipes=air.map(o=>planAir(o,tile,air));recipes.push(...tile.airRecipes);
  for (const o of readShore(tile)) {
    const r=planShore(o);minorGround(tile,r);recipes.push(r);
    if (r.ramp) (tile.ruralShoreOutlines ??=[]).push(...r.flats.map(f=>f.shape));
  }
  for (const o of readMinor(tile)) {const r=planMinor(o,tile);minorGround(tile,r);recipes.push(r);}
  tile.ruralPlan=recipes.filter(r=>r.pieces.length || r.paint.length || r.ramp || r.flats.length);
}
export function generateRural(tile) {
  const out=assembleRural(tile,tile.ruralPlan ?? []);
  out.meta.fields=(tile.ruralFieldDecisions ?? []).map(o=>o.crop);
  return out;
}
