// One pavement to a lot. Asphalt, unless the map says concrete or the whole of a mapped lot is as pale and even as poured
// concrete: a car, a worn lane or the sun on one corner never changes what the rest is made of.
import {intersect,polygonRegion,rectRegion,subtract,union} from '../clip.js';
import {overlaps} from '../../../data/geography.js';
import {decide,evidenceOf} from '../../../world/feature-evidence.js';
import {planService} from './service.js';

/** lots region -> {asphalt, concrete} regions. Pads found beside streets count as features of their own. */
export function chooseLots(lots,tile) {
  if (!lots.length) return {asphalt:lots,concrete:[]};
  const pale=[polygonRegion(planService(tile).forecourts)],ev=evidenceOf(tile);
  for (const lot of [...tile.vectors.parking,...(tile.lotRead?.pads ?? [])]) if (overlaps(lot.box,tile.bounds,8) && concrete(lot,ev,tile)) pale.push(polygonRegion([lot]));
  const all=union(...pale.filter(r=>r.length)),found=all.length?intersect(intersect(all,lots),rectRegion(tile.bounds)):[];
  return {asphalt:found.length?subtract(lots,found):lots,concrete:found};
}

export function concrete(lot,ev,tile) {
  const id=lot.id ?? `${Math.round((lot.box[0]+lot.box[2])/2)},${Math.round((lot.box[1]+lot.box[3])/2)}`;
  if (/concrete|cement|paving/.test(lot.surface ?? '')) return decide(tile,'lot',id,'concrete')==='concrete';
  if (/asphalt|gravel|unpaved|dirt/.test(lot.surface ?? '')) return false;
  const f=ev.polygon({id,kind:'parking',outer:lot.outer,holes:lot.holes,box:lot.box},{inset:1.5});
  if (!f) return false;
  // Even and pale against the pavement round about.
  const usual=ev.tone((lot.box[0]+lot.box[2])/2,(lot.box[1]+lot.box[3])/2).pave,pale=f.light.p50>Math.max(180,usual*1.34) && f.light.p25>usual*1.18 && f.chroma<.16;
  return decide(tile,'lot',id,pale?'concrete':'asphalt')==='concrete';
}
