// One tile's water: its regions, level, distance to shore, shore classes and the
// bank and bed it shapes into the ground. Everything else in the kit reads this.
import * as clip from '../ground/clip.js';
import {createGrid,distanceTo,fillPolygon,sampler} from '../ground/raster.js';
import {signedDistance} from '../ground/distance.js';
import {boundsOf} from '../recreation/geometry.js';
import {CODE,KINDS,SALT,SHAPE,MOVING,seaLevel} from './kinds.js';
import {waterLevels} from './levels.js';
import {flowLines} from './lines.js';
import {waterRegions} from './region.js';
import {waterRim} from './rim.js';
import {readShores,SHORE} from './shore.js';

const EASE=10,smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * null where the window is dry. Otherwise
 *   regions {byKind,all}, distance(x,z) metres outside the waterline (negative in the water, trusted to about 55 m),
 *   level(x,z), kindAt(x,z) code, shore, flow(x,z,out[2]) m/s, steep(x,z), carve(x,z,y,roadDistance) -> ground height
 */
export function planWater(tile) {
  tile.waterMeta={pools:[]};
  const regions=waterRegions(tile);
  if (!regions.all.length) return null;
  const {dem,padded:[w,n]}=tile,{side,step}=dem,size=side*step,box=[w-step/2,n-step/2,w-step/2+size,n-step/2+size];
  const mask=createGrid(box,step,Uint8Array);
  for (const [kind,region] of regions.byKind) fillPolygon(mask,region.map(clip.fromRing),CODE[kind]);
  const inside=distanceTo(mask,v=>v===0),outside=distanceTo(mask,v=>v>0),core=new Uint8Array(mask.data.length);
  for (let i=0;i<core.length;i++) core[i]=inside.data[i]>3.1?1:0;
  const a=sampler(inside),b=sampler(outside),rough=(x,z)=>{const o=b(x,z),q=a(x,z);return o>q?o-step/2:step/2-q;};
  const distance=signedDistance(regions.all,tile.padded,EASE,rough);
  const codes=spreadCodes(mask,8);
  const kindAt=(x,z)=>{const i=Math.round((x-w)/step),j=Math.round((z-n)/step);return i<0 || j<0 || i>=side || j>=side?0:codes[j*side+i];};
  const flats=clip.toPolygons(clip.union(...[...regions.byKind].filter(([k])=>!MOVING.has(k) && !SALT.has(k)).map(([,r])=>r)))
    .map(p=>({outer:p.outer.map(q=>[q.X/clip.SCALE,q.Y/clip.SCALE]),holes:p.holes.map(h=>h.map(q=>[q.X/clip.SCALE,q.Y/clip.SCALE]))}))
    .map(p=>({...p,box:boundsOf(p.outer)})).filter(p=>p.box[2]-p.box[0]<54 && p.box[3]-p.box[1]<54 && p.box[0]>w+1 && p.box[1]>n+1 && p.box[2]<tile.padded[2]-1 && p.box[3]<tile.padded[3]-1);
  const salt=new Set([...SALT].map(k=>CODE[k])),levels=waterLevels(dem,mask.data,core,{flats,sea:seaLevel(tile.region.lon),salt});
  const shore=readShores(tile,{distance,kindAt:(x,z)=>KINDS[kindAt(x,z)]});
  const lines=flowLines(tile),moving=new Set([...MOVING].map(k=>CODE[k]));
  const flow=(x,z,out)=>{
    out[0]=out[1]=0;
    const code=kindAt(x,z);
    if (!moving.has(code)) return out;
    const [gx,gz]=levels.steep(x,z),fall=Math.hypot(gx,gz),dir=lines?.(x,z) ?? (fall>.002?[-gx/fall,-gz/fall]:null);
    if (!dir) return out;
    // Slack along the banks, quicker down the middle and where the bed falls.
    const speed=(code===CODE.canal?.12:code===CODE.stream?.45:.6+Math.min(2,fall*70))*smooth(0,code===CODE.stream?.8:7,-distance(x,z));
    out[0]=dir[0]*speed;out[1]=dir[1]*speed;
    return out;
  };
  const deep=(x,z)=>SHAPE[KINDS[kindAt(x,z)]].deep;
  const carve=(x,z,y,road)=>{
    const d=distance(x,z);
    if (d>=EASE) return y;
    const level=levels.sample(x,z);
    if (Number.isNaN(level)) return y;
    const slope=shore.slope(x,z),wall=SHORE[shore.at(x,z)]==='wall';
    let target;
    if (d>=0) {
      const bank=level+(wall?.72*smooth(.2,1.4,d):0)+slope*d,k=1-smooth(1.8,EASE,d);
      target=Math.max(y*(1-k)+bank*k,level+slope*d*.4+(wall?.5*smooth(.2,1.4,d):0));
    } else {
      const most=deep(x,z),s=wall?.9:slope;
      target=level-most*(1-Math.exp(s*Math.max(-40,d)/most));
    }
    // Pavement keeps its own grade: a street beside water stands on its bank.
    return y+(target-y)*smooth(.3,3.4,road);
  };
  let rim;
  const hasSalt=[...regions.byKind.keys()].some(k=>SALT.has(k)),nine=new Float32Array(9),rimAt=()=>rim===undefined?rim=waterRim(tile,hasSalt):rim;
  // Mean open water in eight directions, metres.
  const fetch=(x,z)=>rimAt()?rimAt()(x,z,nine)[8]:40;
  const plan={fetch,rim:rimAt,hasSalt,regions,distance,level:levels.sample,steep:levels.steep,kindAt,shore,flow,carve,deep};
  tile.water=plan;
  tile.waterLevel=levels.sample;
  return plan;
}

// Kind codes carried a few cells ashore, so banks know their water.
function spreadCodes(grid,passes) {
  const {cols,rows}=grid;
  let src=grid.data.slice();
  for (let p=0;p<passes;p++) {
    const out=src.slice();
    for (let r=1;r<rows-1;r++) for (let c=1;c<cols-1;c++) {
      const o=r*cols+c;
      if (src[o]) continue;
      out[o]=src[o-1] || src[o+1] || src[o-cols] || src[o+cols];
    }
    src=out;
  }
  return src;
}
