// One tile's water: its regions, level, distance to shore, shore classes and the
// bank and bed it shapes into the ground. Everything else in the kit reads this.
import * as clip from '../ground/clip.js';
import {createGrid,distanceTo,fillPolygon,sampler} from '../ground/raster.js';
import {signedDistance} from '../ground/distance.js';
import {boundsOf} from '../recreation/geometry.js';
import {CODE,KINDS,SALT,SHAPE,MOVING,seaLevel} from './kinds.js';
import {LATTICE,waterLevels} from './levels.js';
import {holdStill,keyOf} from './still.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {overlaps} from '../../data/geography.js';
import {bedOf,brookLevel,crossings,settle} from './brook.js';
import {acrossRun,flowLines,linedWater} from './lines.js';
import {waterRegions} from './region.js';
import {waterRim} from './rim.js';
import {readShores} from './shore.js';
import {barriers,mappedSteps} from './steps.js';

// WALL, QUAY: least and greatest height of a wall over the water. FOOT: how far out the land's height is held, so that the smooth ground is up by the edge.
// SLIM: a line river narrower than this falls in threads, as a brook does.
const SLIM=12,EASE=10,SHUT=200,WALL=.75,QUAY=4.2,FOOT=1.7,smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * ground: {hard(x,z)} 1 pavement, 2 a walk, already known (optional). null where the window is dry. Otherwise
 *   regions {byKind,all}, distance(x,z) metres outside the waterline (negative in the water, trusted to about 55 m),
 *   level(x,z), kindAt(x,z) code, shore, flow(x,z,out[2]) m/s, steep(x,z), carve(x,z,y,roadDistance) -> ground height
 */
export function planWater(tile,ground={}) {
  tile.waterMeta={pools:[]};
  const regions=waterRegions(tile);
  if (!regions.all.length) return null;
  const {dem,padded:[w,n]}=tile,{side,step}=dem,size=side*step,box=[w-step/2,n-step/2,w-step/2+size,n-step/2+size];
  const mask=createGrid(box,step,Uint8Array);
  for (const [kind,region] of regions.byKind) fillPolygon(mask,region.map(clip.fromRing),CODE[kind]);
  const inside=distanceTo(mask,v=>v===0),outside=distanceTo(mask,v=>v>0),core=new Uint8Array(mask.data.length);
  for (let i=0;i<core.length;i++) core[i]=inside.data[i]>3.1?1:0;
  const a=sampler(inside),b=sampler(outside),rough=(x,z)=>{const o=b(x,z),q=a(x,z);return o>q?o-step/2:step/2-q;};
  // Across the last few metres ease from vector to raster distance. Switching
  // at the bank limit can move the edge by half a DEM cell and cut a ledge.
  const reach=EASE+step*2,exact=signedDistance(regions.all,tile.padded,reach,rough);
  const distance=(x,z)=>{
    const d=exact(x,z),off=Math.abs(d);
    return off<=EASE || off>=reach?d:d+(rough(x,z)-d)*smooth(EASE,reach,off);
  };
  let rim;
  const hasSalt=[...regions.byKind.keys()].some(k=>SALT.has(k)),nine=new Float32Array(9),rimAt=()=>rim===undefined?rim=waterRim(tile,hasSalt):rim;
  // Mean open water in eight directions, metres.
  const fetch=(x,z)=>rimAt()?rimAt()(x,z,nine)[8]:40;
  // Maps call everything to the head of the tide the sea: where land shuts it in it is a bay.
  const codes=spreadCodes(mask,8);
  const kindAt=(x,z)=>{const i=Math.round((x-w)/step),j=Math.round((z-n)/step);const c=i<0 || j<0 || i>=side || j>=side?0:codes[j*side+i];return c===CODE.ocean && fetch(x,z)<SHUT?CODE.bay:c;};
  const flats=clip.toPolygons(clip.union(...[...regions.byKind].filter(([k])=>!MOVING.has(k) && !SALT.has(k)).map(([,r])=>r)))
    .map(p=>({outer:p.outer.map(q=>[q.X/clip.SCALE,q.Y/clip.SCALE]),holes:p.holes.map(h=>h.map(q=>[q.X/clip.SCALE,q.Y/clip.SCALE]))}))
    .map(p=>({...p,box:boundsOf(p.outer)})).filter(p=>p.box[2]-p.box[0]<54 && p.box[3]-p.box[1]<54 && p.box[0]>w+1 && p.box[1]>n+1 && p.box[2]<tile.padded[2]-1 && p.box[3]<tile.padded[3]-1);
  const mapped=barriers(mappedSteps(tile,(x,z)=>x>box[0] && x<box[2] && z>box[1] && z<box[3] && mask.data[Math.floor((z-box[1])/step)*side+Math.floor((x-box[0])/step)]>0));
  const {runs,spare}=linedWater(tile),unmapped=list=>list.filter(l=>l.length && !mapped?.near(...l[l.length>>1][0],36));
  const salt=new Set([...SALT].map(k=>CODE[k])),levels=waterLevels(dem,mask.data,core,{flats,sea:seaLevel(tile.region.lon),salt,rivers:new Set([CODE.river]),still:new Set(['pond','lake','basin'].map(k=>CODE[k])),bars:mapped,falls:new Set([CODE.river,CODE.canal]),spare:unmapped(spare)}),{bars}=levels;
  // Swell reaches a shore that is open to the sea and not shut in by what lies round it.
  const surf=(x,z)=>tile.exposure?tile.exposure(x,z)*smooth(190,290,fetch(x,z)):0;
  if (tile.still?.size) {
    const ev=evidenceOf(tile);
    holdStill(levels,[w,n],LATTICE,tile.vectors.water.flatMap(f=>{const held=overlaps(f.box,tile.padded)?tile.still.get(keyOf(f.id,ev.shape(f).box)):null;return held?[{outer:f.outer,holes:f.holes,box:f.box,level:held.y,firm:held.firm}]:[];}),bars);
  }
  // What is a line on the map stands as high as its own bed.
  const lined=runs.length?brookLevel(runs.map(({run,falls})=>{
    const over=mapped?crossings(run,mapped.lines):[],wild=falls.filter(f=>!mapped?.near(f.x,f.z,14)),from=f=>Math.hypot(f.x-run[f.i-1][0],f.z-run[f.i-1][1]);
    const made=bedOf(run,[...over,...wild].sort((a,b)=>a.i-b.i || from(a)-from(b)),tile.rawHeight);
    levels.found.push(...made.falls.filter(f=>!f.mapped).flatMap(f=>{const slim=run[f.i][2]*2<SLIM?{x:f.x,z:f.z}:null;return acrossRun(run,f).map(p=>Object.assign(p,{slim}));}));
    return settle(made.bed,(x,z)=>{const c=kindAt(x,z);return c && c!==CODE.stream && distance(x,z)<0?levels.sample(x,z):NaN;});
  })):null;
  const ofLine=(x,z)=>{const c=lined?kindAt(x,z):0;return c===CODE.stream || c===CODE.river?c:0;};
  const level=(x,z)=>{const c=ofLine(x,z),y=c?lined.level(x,z,c===CODE.river):NaN;return y===y?y:levels.sample(x,z);},
    steep=(x,z)=>{const c=ofLine(x,z);return c && lined.steep(x,z,c===CODE.river) || levels.steep(x,z);};
  // The bank, launch slab and collision surface all use the settled level.
  fitLaunches(tile,level);
  const shore=readShores(tile,{distance,kindAt:(x,z)=>KINDS[kindAt(x,z)],hard:ground.hard,surf,fetch,level});
  const lines=flowLines(tile),moving=new Set([...MOVING].map(k=>CODE[k]));
  const flow=(x,z,out)=>{
    out.fill(0);
    const code=kindAt(x,z);
    if (!moving.has(code)) return out;
    const [gx,gz]=steep(x,z),fall=Math.hypot(gx,gz),line=lines?.(x,z),dir=line ?? (fall>.002?[-gx/fall,-gz/fall]:null);
    if (!dir) return out;
    // Slack along the banks, quicker down the middle and where the bed falls.
    const speed=(code===CODE.canal?.12:code===CODE.stream?.45:.6+Math.min(2,fall*70))*smooth(0,code===CODE.stream?.8:7,-distance(x,z));
    out[0]=dir[0]*speed;out[1]=dir[1]*speed;
    // How steeply it runs down along its course, for who has room for it: across it the survey holds bars and banks.
    if (out.length>2) {
      out[2]=Math.abs(gx*dir[0]+gz*dir[1]);
      // Far from any mapped course only what it falls along the bank counts.
      if (!line && out[2]>.014 && distance(x,z)>-20) {
        const nx=distance(x+3,z)-distance(x-3,z),nz=distance(x,z+3)-distance(x,z-3),l=Math.hypot(nx,nz);
        if (l>3) out[2]=Math.abs(gx*nz-gz*nx)/l;
      }
    }
    return out;
  };
  // The land's own height some metres behind the edge: the survey rounds the edge off.
  const inland=(x,z,d,y)=>{
    const gx=distance(x+2,z)-distance(x-2,z),gz=distance(x,z+2)-distance(x,z-2),l=Math.hypot(gx,gz);
    return l<.5?y:tile.rawHeight(x+gx/l*Math.max(0,4.5-d),z+gz/l*Math.max(0,4.5-d));
  };
  // Dredged cuts are no deeper than a boat needs.
  // Big lakes are deeper than small ones: open water gives the depth away by its fetch.
  const deep=(x,z)=>{const c=kindAt(x,z),most=SHAPE[KINDS[c]].deep;return c===CODE.bay?Math.min(most,2.6+3.4*smooth(70,190,fetch(x,z))):c===CODE.lake?most+4*smooth(160,650,fetch(x,z)):most;};
  // Still water has a shelf where weeds grow, then drops to its depth; running water keeps its channel.
  const still=c=>c===CODE.lake || c===CODE.pond || c===CODE.bay || c===CODE.ocean || c===CODE.basin;
  const carve=(x,z,y,road)=>{
    const d=distance(x,z);
    if (d>=EASE) return y;
    // A brook lies in its own bed as surveyed: little of the land beside it has to give way.
    const at=level(x,z),slim=ofLine(x,z)===CODE.stream,near=slim?.6:1.8,far=slim?5:EASE;
    if (Number.isNaN(at)) return y;
    const slope=shore.slope(x,z),sheer=shore.sheer(x,z);
    let target;
    if (d>=0) {
      const bank=at+slope*d,k=1-smooth(near,far,d);
      target=y+(bank-y)*k;
      // Ease the minimum bank height back into low floodplains too. A hard
      // floor right up to EASE leaves a second cliff inland of the shore.
      target+=Math.max(0,at+slope*d*.4-target)*(1-smooth(far/2,far,d));
    } else {
      const most=deep(x,z),off=Math.min(40,-d);
      if (still(kindAt(x,z)) && most>2.2) {
        const shelf=Math.min(1.7,most*.4),drop=smooth(7+3*slope,22+6*slope,off);
        target=at-shelf*(1-Math.exp(-slope*off/shelf))-(most-shelf)*drop;
      } else target=at-most*(1-Math.exp(-slope*off/most));
    }
    // Behind a wall the land stands at its own height up to the edge (the wall's cap and face: walls.js).
    const land=sheer>0?inland(x,z,d,y):at;
    // No wall is raised round land that lies under the water's level: below a dam the lattice still holds some of the pool.
    if (sheer>0 && land>at-.6) {
      const most=deep(x,z),top=Math.min(Math.max(land,at+WALL),at+QUAY),up=d>-FOOT?top:at-Math.max(1.1,most*(1-Math.exp(.9*Math.max(-40,d)/most)));
      target+=(up-target)*sheer;
      // It stands where it is drawn, whatever paves it.
      if (d<2) return y+(target-y)*Math.max(sheer,smooth(.3,3.4,road));
    }
    // Pavement keeps its own grade: a street beside water stands on its bank.
    return y+(target-y)*smooth(.3,3.4,road);
  };
  // What is drawn under the water: sheer walls have no bank in front of them.
  const bed=(x,z,y)=>{
    const k=shore.sheer(x,z),d=distance(x,z);
    if (k<.01 || d>.6) return y;
    const at=level(x,z);
    return Number.isNaN(at)?y:y+(Math.min(y,at-Math.min(1.15,deep(x,z)*.6))-y)*smooth(.25,.75,k);
  };
  const plan={origin:tile.origin,mapped,found:levels.found,fetch,surf,bed,rim:rimAt,hasSalt,regions,distance,level,steep,kindAt,shore,flow,carve,deep};
  tile.water=plan;
  tile.waterLevel=level;
  return plan;
}

// The rural plan precedes the water survey. Re-anchor its grading plane before
// ground/field levels the pads, using the median dry approach to reject kerbs.
export function fitLaunches(tile,level) {
  for (const recipe of tile.ruralPlan ?? []) {
    const ramp=recipe.ramp;
    if (!ramp) continue;
    const {x,z,yaw,l,w}=ramp,dx=Math.sin(yaw),dz=Math.cos(yaw),run=l*.66,y=level(x,z);
    const outline=recipe.flats.find(f=>f.ramp)?.shape,pad=tile.kitPads?.find(p=>p.outline===outline);
    if (!pad || !Number.isFinite(y)) continue;
    const approach=[-.34,0,.34].map(u=>tile.rawHeight(x-run*dx+u*w*dz,z-run*dz-u*w*dx)).sort((a,b)=>a-b)[1];
    // The rural plan defaults to .13. A mapped 13% grade also has that value.
    const tagged=tile.vectors?.sites?.some(p=>p.kind==='ramp' && p.id===recipe.id && parseFloat(p.raw?.incline));
    if (!tagged && ramp.slope===.13 && Number.isFinite(approach)) ramp.slope=Math.min(.18,Math.max(.075,(approach-y)/run));
    pad.plane={x,z,y,sx:-dx*ramp.slope,sz:-dz*ramp.slope};
    pad.ease=Math.min(6,3+w*.2);
  }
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
