// Where water is: mapped polygons and surveyed stream channels, less every street
// and railway that is not on a bridge (those cross on a bank, over a culvert).
import {overlaps} from '../../data/geography.js';
import * as clip from '../ground/clip.js';
import {cellAt,createGrid,fillPolygon} from '../ground/raster.js';
import {KINDS,SHAPE,kindOf} from './kinds.js';
import {streamRegions} from './lines.js';
import {evidenceOf} from '../../world/feature-evidence.js';

const SHOULDER=1.3,cache=new WeakMap();

/** {byKind: Map(kind -> region), all} of one tile. streets: region of pavement on the ground. */
export function waterRegions(tile,streets=[]) {
  if (cache.has(tile)) return cache.get(tile);
  const window=clip.rectRegion(tile.padded),byKind=new Map(),rails=(tile.vectors.rails ?? []).filter(r=>!r.bridge && overlaps(r.box,tile.padded,4));
  const groups=new Map();
  for (const f of tile.vectors.water) {
    if (!overlaps(f.box,tile.padded)) continue;
    // Of the whole body: a piece cut at a map tile's border must not be a pond beside its own lake.
    const kind=kindOf({...f,box:evidenceOf(tile).shape(f).box});
    if (!groups.has(kind)) groups.set(kind,[]);
    groups.get(kind).push(f);
  }
  const mapped=createGrid(tile.padded,2,Uint8Array);
  for (const list of groups.values()) for (const f of list) fillPolygon(mapped,[f.outer,...f.holes],1);
  const streams=streamRegions(tile,cellAt(mapped)),taken=[];
  if (streams.length) groups.set('stream',[...(groups.get('stream') ?? []),{lines:streams}]);
  const keep=groups.size && (streets.length || rails.length)?clip.union(clip.offset(streets,SHOULDER),...rails.map(r=>clip.corridor(r.points,3.2))):[];
  // Where kinds overlap (a river mapped through a lake) the stiller, larger water wins.
  for (const kind of ['ocean','bay','lake','pond','basin','canal','river','stream']) {
    const list=groups.get(kind);
    if (!list) continue;
    let region=clip.intersect(clip.union(clip.polygonRegion(list.filter(f=>f.outer)),...list.filter(f=>f.lines).flatMap(f=>f.lines)),window);
    const r=SHAPE[kind].round;
    // Mapped outlines are cut corners; water rounds them.
    if (r>1) region=clip.offset(clip.offset(clip.offset(region,-r*.6),r*1.2),-r*.6);
    region=clip.dropSmall(clip.subtract(region,keep,...taken),kind==='stream'?4:10);
    if (!region.length) continue;
    byKind.set(kind,clip.clean(region,.015));
    taken.push(region);
  }
  const out={byKind,all:clip.union(...[...byKind.values()])};
  cache.set(tile,out);
  return out;
}

/** Region the ground stage cuts out of everything else. */
export const waterRegion=(tile,streets)=>waterRegions(tile,streets).all;
export const kindsOf=regions=>[...regions.byKind.keys()].map(k=>KINDS.indexOf(k));
