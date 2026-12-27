// Where rock stands bare, on the survey's own lattice: ground steeper than loose earth lies, over more height than a bank or a
// kerb has, wide enough to be a face, with no green on it. Nothing here asks the map for a cliff. Every figure at a node comes from
// the few nodes about it, so two tiles that share a face agree on it.
import {pixelReader} from '../ground/pixels.js';
import {blur} from '../ground/raster.js';
import {rockAt} from '../../core/bedrock.js';
import {anchorOf,toAnchor} from '../../core/anchor.js';
import {overlaps} from '../../data/geography.js';
import {ROCKS} from './kinds.js';

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const RISE=[2.6,4.2],REACH=3,LEAST=[5,11]; // metres of height within 6 m; nodes of 49 that must be steep
// The same between houses, how high it stands there within 6 m, and how near in metres the houses are: a cut behind a sidewalk three strides
// deep and up to three floors high is a bank or a wall; the side of a gorge is neither.
const TOWN=[[18,28],[11,14],30,46];
const SQUARE=32,GENTLE=.55; // tangent under which no rock in the list shows

const LAYERED=/^(limestone|shale)$/;
/** The rock a face at x,z would be of; lava stands in columns where it is young, in the West. */
export function kindAt(origin,x,z) {
  if (!origin?.mPerDegLat) return null;
  const lon=origin.centerLon+x/origin.mPerDegLon,kind=rockAt(origin.centerLat-z/origin.mPerDegLat,lon);
  return kind==='basalt' && lon>-104?'trap':kind;
}
/** The same, the line between two kinds wandering with the country rather than along the map's cells. a: anchorOf(origin). */
export function countryRock(origin,a,x,z) {
  const [u,v]=toAnchor(x,z,a);
  return kindAt(origin,x+260*Math.sin(v/170)+110*Math.sin(u/61),z+260*Math.sin(u/190)+110*Math.sin(v/67));
}
/**
 * The rock of every 32 m square of the world: kind(x,z), a name or null. Squares, not tiles, decide, so neighbours agree. Where the picture shows the steep ground red, then of the
 * layered rocks mapped together it is the sandstone.
 */
export function kindMap(tile) {
  const {origin,dem:{heights,side,step,bounds:[w,n]}}=tile,px=tile.imagery?pixelReader(tile.imagery):null,held=new Map(),a=anchorOf(origin);
  const red=(i,j)=>{
    if (!px) return false;
    let r=0,all=0;
    const c0=Math.max(1,Math.ceil(((i-1)*SQUARE-w)/step)),c1=Math.min(side-2,((i+2)*SQUARE-w)/step),r0=Math.max(1,Math.ceil(((j-1)*SQUARE-n)/step)),r1=Math.min(side-2,((j+2)*SQUARE-n)/step);
    for (let q=r0;q<=r1;q+=2) for (let c=c0;c<=c1;c+=2) {
      const o=q*side+c;
      if (Math.hypot(heights[o+1]-heights[o-1],heights[o+side]-heights[o-side])/(2*step)<GENTLE+.1 || !px.at(w+c*step,n+q*step) || px.v>.15) continue;
      const u=px.r**2.2,v=px.g**2.2,t=px.b**2.2;r+=u;all+=u+v+t;
    }
    return all>0 && r/all>.44;
  };
  return (x,z)=>{
    const i=Math.floor(x/SQUARE),j=Math.floor(z/SQUARE),key=i*65536+j;
    if (held.has(key)) return held.get(key);
    const cx=(i+.5)*SQUARE,cz=(j+.5)*SQUARE;
    let kind=countryRock(origin,a,cx,cz);
    if (kind && LAYERED.test(kind) && red(i,j)) kind='sandstone';
    held.set(key,kind);
    return kind;
  };
}
/** Sums over a square of (2r+1) nodes. */
function around(data,side,r) {
  const sum=new Float64Array((side+1)*(side+1)),out=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0,row=0;i<side;i++) {row+=data[j*side+i];sum[(j+1)*(side+1)+i+1]=sum[j*(side+1)+i+1]+row;}
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const a=Math.max(0,i-r),b=Math.min(side,i+r+1),c=Math.max(0,j-r)*(side+1),d=Math.min(side,j+r+1)*(side+1);
    out[j*side+i]=sum[d+b]-sum[c+b]-sum[d+a]+sum[c+a];
  }
  return out;
}
/** tile: dem, region, origin, imagery. keepOff(x,z,sure): 0 on and by what people built .. 1 clear of it; sure 0..1: how certain it is that no road can lie here. -> null | {kind(x,z), bare (0..1 per node), side, step, bounds, area} */
export function findRock(tile,keepOff=()=>1) {
  const {heights:h,side,step,bounds:[w,n]}=tile.dem,slope=new Float32Array(side*side);
  let steep=0;
  for (let j=1;j<side-1;j++) for (let i=1;i<side-1;i++) {
    const o=j*side+i,g=Math.hypot(h[o+1]-h[o-1],h[o+side]-h[o-side])/(2*step);
    slope[o]=g;
    if (g>GENTLE) steep++;
  }
  if (steep<LEAST[0]) return null;
  const px=tile.imagery?pixelReader(tile.imagery):null;
  const kind=kindMap(tile),score=new Float32Array(side*side),tall=new Float32Array(side*side);
  for (let j=REACH;j<side-REACH;j++) for (let i=REACH;i<side-REACH;i++) {
    const o=j*side+i;
    if (slope[o]<=GENTLE) continue;
    let lo=Infinity,hi=-Infinity;
    for (let r=-REACH;r<=REACH;r++) for (let c=-REACH;c<=REACH;c++) {const y=h[o+r*side+c];if (y<lo) lo=y;if (y>hi) hi=y;}
    const rise=ramp(tall[o]=hi-lo,...RISE);
    if (!rise) continue;
    const rock=ROCKS[kind(w+i*step,n+j*step)];
    if (!rock) continue;
    // A bare slope is rock from a gentler angle in dry country, where nothing else keeps grass away; under leaves only a real wall is.
    const green=px?.at(w+i*step,n+j*step) && Number.isFinite(px.v)?ramp(px.v,.08,.3):.4;
    const from=rock.stand-(tile.region.arid?3:1)+green*(tile.region.arid?7:11);
    score[o]=ramp(Math.atan(slope[o])*180/Math.PI,from-6,from+4)*rise;
  }
  const wide=around(score.map(v=>v>.25?1:0),side,3);
  const homes=(tile.vectors?.nearBuildings ?? []).filter(b=>b.box).map(b=>b.box);
  const town=(x,z)=>{
    let d=TOWN[3];
    for (const b of homes) if (overlaps(b,[x,z,x,z],d)) d=Math.min(d,Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3])));
    return 1-ramp(d,TOWN[2],TOWN[3]);
  };
  for (let o=0;o<score.length;o++) if (score[o]) {
    const t=wide[o]<TOWN[0][1] || tall[o]<TOWN[1][1]?town(w+o%side*step,n+Math.floor(o/side)*step):0;
    score[o]*=ramp(wide[o],LEAST[0]+(TOWN[0][0]-LEAST[0])*t,LEAST[1]+(TOWN[0][1]-LEAST[1])*t)*(1-t*(1-ramp(tall[o],...TOWN[1])));
  }
  // A green or gentler spot with rock nearly all round it is a ledge of the face with a bush on it, not a lawn hung between two walls.
  const about=around(score.map(v=>v>.5?1:0),side,3);
  for (let o=0;o<score.length;o++) if (slope[o]>GENTLE*.8 && about[o]>9) score[o]=Math.max(score[o],ramp(about[o]*Math.min(1.6,slope[o]),9,22));
  // The nodes beside a face are its rim: it ends in the ground there, not at a node.
  const soft=blur(score,side,.85),bare=new Float32Array(side*side);
  let area=0;
  for (let o=0;o<bare.length;o++) {
    const v=ramp(soft[o],.08,.46);
    if (v) bare[o]=v*keepOff(w+o%side*step,n+Math.floor(o/side)*step);
  }
  // A wall within a face is the face, even where a road's line, as mapped, runs a step too near and over it.
  const kept=around(bare.map(v=>v>.5?1:0),side,2);
  for (let o=0;o<bare.length;o++) {
    let v=bare[o];
    if (slope[o]>1.1 && kept[o]>4 && soft[o]>.08) bare[o]=v=Math.max(v,ramp(soft[o],.08,.46)*keepOff(w+o%side*step,n+Math.floor(o/side)*step,ramp(slope[o],1.1,1.5)));
    if (v>.5) area+=step*step;
  }
  return area<LEAST[0]*step*step?null:{kind,bare,side,step,bounds:tile.dem.bounds,area};
}
