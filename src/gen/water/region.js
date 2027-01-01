// Where water is: mapped polygons and surveyed stream channels, less every street
// and railway that is not on a bridge (those cross on a bank, over a culvert).
import {overlaps} from '../../data/geography.js';
import * as clip from '../ground/clip.js';
import {cellAt,createGrid,fillPolygon} from '../ground/raster.js';
import {KINDS,SHAPE,kindOf} from './kinds.js';
import {streamRegions} from './lines.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {segmentDistance} from '../recreation/geometry.js';

const SHOULDER=1.3,cache=new WeakMap();

// Round a surveyed bend locally. Opening and closing the whole polygon can seal
// narrow channels or swallow a spit. Keep hard corners, short returns and works.
export function roundBank(region,tile,radius) {
  const works=[...(tile.vectors.landmarks ?? []),...(tile.vectors.works ?? [])]
    .filter(f=>/pier|dock|wall|breakwater|dam|weir|jetty/.test(f.kind) && (f.points || f.outer));
  const ramps=(tile.ruralPlan ?? []).filter(r=>r.ramp).map(r=>r.ramp);
  const fixed=(x,z)=>ramps.some(r=>Math.hypot(x-r.x,z-r.z)<r.w/2+4) || works.some(f=>{
    if (f.box && !overlaps(f.box,[x,z,x,z],6)) return false;
    const line=f.points ?? f.outer;
    for (let i=f.points?1:0;i<line.length;i++) if (segmentDistance(x,z,line[i-1] ?? line.at(-1),line[i])<6) return true;
    return false;
  });
  const [w,n,e,s]=tile.padded;
  return clip.union(region.map(ring=>{
    const out=[],m=clip.SCALE;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i-1] ?? ring.at(-1),b=ring[i],c=ring[(i+1)%ring.length],x=b.X/m,z=b.Y/m;
      const ax=a.X-b.X,az=a.Y-b.Y,cx=c.X-b.X,cz=c.Y-b.Y,l=Math.hypot(ax,az),r=Math.hypot(cx,cz);
      const dot=(ax*cx+az*cz)/(l*r);
      if (x<w+.01 || x>e-.01 || z<n+.01 || z>s-.01 || Math.min(l,r)<2*m || dot>-.25 || dot<-.998 || fixed(x,z)) {
        out.push(b);continue;
      }
      // Quadratic tangent to both source edges, limited to 1.25 m at its middle.
      const d=Math.min(l*.42,r*.42,radius*m*3.4,5*m/Math.sqrt(2+2*dot));
      for (let j=0;j<=4;j++) {
        const u=(1-j/4)**2*d/l,v=(j/4)**2*d/r;
        out.push({X:Math.round(b.X+ax*u+cx*v),Y:Math.round(b.Y+az*u+cz*v)});
      }
    }
    return out;
  }));
}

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
  for (const [kind,lines] of [['river',streams.broad],['stream',streams.narrow]]) if (lines.length) groups.set(kind,[...(groups.get(kind) ?? []),{lines}]);
  const keep=groups.size && (streets.length || rails.length)?clip.union(clip.offset(streets,SHOULDER),...rails.map(r=>clip.corridor(r.points,3.2))):[];
  // Where kinds overlap (a river mapped through a lake) the stiller, larger water wins.
  for (const kind of ['ocean','bay','lake','pond','basin','canal','river','stream']) {
    const list=groups.get(kind);
    if (!list) continue;
    let region=clip.intersect(clip.union(clip.polygonRegion(list.filter(f=>f.outer)),...list.filter(f=>f.lines).flatMap(f=>f.lines)),window);
    const r=SHAPE[kind].round;
    // Mapped outlines are cut corners; water rounds them.
    if (r>1) region=roundBank(region,tile,r);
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
