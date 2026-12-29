// One pavement to a lot. Asphalt, unless the map says concrete or the whole of a mapped lot is as pale and even as poured
// concrete: a car, a worn lane or the sun on one corner never changes what the rest is made of.
import {intersect,offset,polygonRegion,rectRegion,subtract,union} from '../clip.js';
import {overlaps} from '../../../data/geography.js';
import {decide,evidenceOf} from '../../../world/feature-evidence.js';
import {paleCourts,paleWays} from '../foot-paving.js';
import {planService} from './service.js';

// A mapped parking area may have no sealed surface at all. Use the same
// footprint for paint exclusion and the material split, respecting holes.
export function looseLots(tile) {
  const gravel=[],dirt=[];
  for (const lot of tile.vectors.parking) {
    const kind=lot.surface;
    if (!kind || !overlaps(lot.box,tile.padded)) continue;
    if (/^(gravel|fine_gravel|compacted|pebblestone|unpaved)$/.test(kind)) gravel.push(lot);
    else if (/^(ground|dirt|earth|mud|sand)$/.test(kind)) dirt.push(lot);
  }
  return {gravel:polygonRegion(gravel),dirt:polygonRegion(dirt)};
}

export function chooseLots(lots,tile,loose=looseLots(tile)) {
  const dirt=loose.dirt.length?intersect(lots,loose.dirt):[];
  const gravel=loose.gravel.length?intersect(lots,subtract(loose.gravel,dirt)):[];
  if (gravel.length || dirt.length) lots=subtract(lots,gravel,dirt);
  if (!lots.length) return {asphalt:lots,concrete:[],gravel,dirt};
  const mapped=[...tile.vectors.parking,...(tile.lotRead?.pads ?? [])].filter(lot=>overlaps(lot.box,tile.bounds,8)),kept=paleCourts(tile,mapped),poured=new Set(kept.lots),ways=paleWays(tile);
  const pale=[polygonRegion(planService(tile).forecourts),...ways,kept.courts],ev=evidenceOf(tile);
  for (const lot of mapped) if (concrete(lot,ev,tile,poured.has(lot))) pale.push(polygonRegion([lot]));
  // A yard and the way into it are poured in one: no strip a car's width across stays black between them.
  let all=union(...pale.filter(r=>r.length));
  if (kept.courts.length || ways.length) all=offset(offset(all,2.2),-2.2);
  const found=all.length?intersect(intersect(all,lots),rectRegion(tile.bounds)):[];
  return {asphalt:found.length?subtract(lots,found):lots,concrete:found,gravel,dirt};
}

/** seen: poured, by the picture's word on the lots of a campus (foot-paving.js paleCourts). */
export function concrete(lot,ev,tile,seen=false) {
  const id=lot.id ?? `${Math.round((lot.box[0]+lot.box[2])/2)},${Math.round((lot.box[1]+lot.box[3])/2)}`;
  if (/concrete|cement|paving/.test(lot.surface ?? '')) return decide(tile,'lot',id,'concrete')==='concrete';
  if (/asphalt|gravel|unpaved|dirt/.test(lot.surface ?? '')) return false;
  if (seen) return decide(tile,'lot',id,'concrete')==='concrete';
  const f=ev.polygon({id,kind:'parking',outer:lot.outer,holes:lot.holes,box:lot.box},{inset:1.5});
  if (!f) return false;
  // Even and pale against the pavement round about.
  const usual=ev.tone((lot.box[0]+lot.box[2])/2,(lot.box[1]+lot.box[3])/2).pave,pale=f.light.p50>Math.max(180,usual*1.34) && f.light.p25>usual*1.18 && f.chroma<.16;
  return decide(tile,'lot',id,pale?'concrete':'asphalt')==='concrete';
}
