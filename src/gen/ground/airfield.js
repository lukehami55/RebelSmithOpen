// Airfields and squares the map knows: aprons, pads, runways and taxiways as pavement, with the marks that make them so.
import {overlaps} from '../../data/geography.js';
import {lengthOf} from '../../core/line.js';
import {decide,evidenceOf} from '../../world/feature-evidence.js';
import * as clip from './clip.js';

/** Half width of a runway or taxiway: mapped, or what its length says. */
export function airwayHalf(a) {
  if (a.width>4 && a.width<90) return a.width/2;
  if (a.kind==='runway' || a.kind==='stopway') return lengthOf(a.points)>1800?22.5:lengthOf(a.points)>900?15:9;
  return a.kind==='taxilane'?7:9.5;
}
/** Make of a mapped surface: by its tag, else by how pale the whole of it is. */
function makeOf(tile,id,surface,figures,usual) {
  if (/grass|turf|unpaved|dirt|earth/.test(surface ?? '')) return null;
  if (/gravel/.test(surface ?? '')) return 'gravel';
  if (/concrete/.test(surface ?? '')) return 'concrete';
  if (/asphalt/.test(surface ?? '')) return 'asphalt';
  return decide(tile,'paved',id,(figures?.light.p50 ?? usual)>158?'concrete':'asphalt');
}

/** {asphalt,concrete,gravel} regions of what the map outlines. */
export function mappedPavement(tile) {
  const {vectors:v,padded}=tile,ev=evidenceOf(tile),out={asphalt:[],concrete:[],gravel:[]};
  for (const p of v.paved ?? []) {
    if (!overlaps(p.box,padded)) continue;
    const usual=ev.tone((p.box[0]+p.box[2])/2,(p.box[1]+p.box[3])/2).pave,make=makeOf(tile,p.id,p.surface || (p.kind==='plaza'?'concrete':''),ev.polygon(p,{inset:2}),usual);
    if (make) out[make].push(clip.polygonRegion([p]));
  }
  for (const a of v.airways ?? []) {
    if (!overlaps(a.box,padded,30)) continue;
    const half=airwayHalf(a),m=a.points[a.points.length>>1],make=makeOf(tile,a.id,a.surface || 'asphalt',null,ev.tone(...m).pave);
    if (make) out[make].push(clip.corridor(a.points,half,{cap:a.kind==='runway'?'butt':'round'}));
  }
  for (const k in out) out[k]=out[k].length?clip.union(...out[k]):[];
  // One make to a spot: a taxiway across a concrete apron is concrete.
  if (out.concrete.length) out.asphalt=clip.subtract(out.asphalt,out.concrete);
  if (out.gravel.length) out.gravel=clip.subtract(out.gravel,out.concrete,out.asphalt);
  return out;
}
