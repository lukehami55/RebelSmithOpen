import {sitesOf} from '../../data/sites.js';
import {area,boxRing,inside,owns,put,rect,touches} from './layout.js';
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

export function planRural(tile) {
  const start=performance.now(),{out:fields,pivots}=readFields(tile),recipes=[],blocked=new Set();
  const planted=fields.map(o=>{
    const r=planField(o,tile);
    if (r.pieces.length && !blocked.has(o.shape)) {
      if (!o.cdlOnly) {(tile.kitOutlines ??=[]).push(o.shape);blocked.add(o.shape);}
    }
    if (o.cdlOnly && r.pieces.length) (tile.kitOutlines ??=[]).push(area(boxRing(o.box)));
    if (o.crop==='hay') for (const [x,z] of baleDots(tile.imagery,o.shape,o.box)) put(r,'roundBale',x,z,o.yaw,{box:[.70,.72],h:1.42,margin:.7});
    return r;
  });
  if (fields.length) {
    tile.ruralCrops=fields;
    const ids=new Set((tile.vectors.farmland ?? []).map(p=>p.id));
    tile.ruralFarmland=[...blocked].filter(p=>!ids.has(p.id)).concat(fields.filter(o=>o.cdlOnly).map(o=>area(boxRing(o.box))));
  }
  recipes.push(...planted,...pivots.map(p=>planPivot(p)));
  const graves=[];
  for (const p of sitesOf(tile,'cemetery')) if (p.outer && touches(p.box,tile.bounds)) for (const o of readCemetery(tile,p)) graves.push(planCemetery(o));
  recipes.push(...graves);
  tile.ruralAircraftMs=0;
  const air=readAir(tile);if (air.length) airGround(tile,air);
  for (const o of air) recipes.push(planAir(o,tile,air));
  for (const o of readShore(tile)) {
    const r=planShore(o);minorGround(tile,r);recipes.push(r);
    if (o.kind==='jetty') for (const q of o.strips) (tile.ruralShoreOutlines ??=[]).push(area(rect(q.x,q.z,q.yaw,q.width+2,q.length+1)));
    if (r.ramp) (tile.ruralShoreOutlines ??=[]).push(...r.flats.map(f=>f.shape));
  }
  for (const o of readMinor(tile)) {const r=planMinor(o,tile);minorGround(tile,r);recipes.push(r);}
  tile.ruralPlan=recipes.filter(r=>r.pieces.length || r.paint.length || r.ramp || r.flats.length);
  tile.ruralPlanMs=performance.now()-start;
}
export function generateRural(tile) {
  const out=assembleRural(tile,tile.ruralPlan ?? []);
  if (tile.airGround?.length && tile.surfaceAt) {
    const base=tile.surfaceAt;
    tile.surfaceAt=(x,z)=>{const surface=base(x,z);return surface==='court'?(tile.airGround.find(s=>inside(s,x,z))?.use ?? surface):surface;};
  }
  out.meta.planMs=+Number(tile.ruralPlanMs ?? 0).toFixed(2);
  if (tile.ruralAircraftMs) out.meta.aircraftMs=+tile.ruralAircraftMs.toFixed(2);
  return out;
}
