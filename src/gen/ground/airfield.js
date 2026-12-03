// Airfields and squares the map knows: aprons, pads, runways and taxiways as pavement, with the marks that make them so.
import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt} from '../../core/line.js';
import {decide,evidenceOf} from '../../world/feature-evidence.js';
import * as clip from './clip.js';

const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11];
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

/** Runway and taxiway paint. */
export function paintAirfield(paint,tile) {
  for (const a of tile.vectors.airways ?? []) {
    if (!overlaps(a.box,tile.bounds,30) || /grass|turf|dirt|gravel/.test(a.surface)) continue;
    const half=airwayHalf(a),l=lengthOf(a.points);
    if (a.kind!=='runway') {paint.ribbon(a.points,0,.3,YELLOW);continue;}
    if (l<250) continue;
    paint.dashes(a.points,0,half>18?.9:.45,WHITE,36,24,70,l-70);
    if (half>12) for (const s of [-1,1]) paint.ribbon(a.points,s*(half-.9),.9,WHITE,6,l-6);
    // Threshold bars, and the aiming marks of a long one.
    for (const [from,sign] of [[6,1],[l-6,-1]]) {
      const p=pointAt(a.points,from),dx=p.dx*sign,dz=p.dz*sign,n=half>18?4:2;
      for (let k=1;k<=n;k++) for (const s of [-1,1]) {const r=s*half*(k+.25)/(n+1.2);paint.polygon([p.x,p.z],dx,dz,[[0,r-.9],[30,r-.9],[30,r+.9],[0,r+.9]],WHITE);}
      if (l>1200) {const q=pointAt(a.points,from+sign*300);for (const s of [-1,1]) {const r=s*half*.45;paint.polygon([q.x,q.z],dx,dz,[[0,r-3],[40,r-3],[40,r+3],[0,r+3]],WHITE);}}
    }
  }
}
