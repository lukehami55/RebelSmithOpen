// Reads what covers the open ground. Imagery, infrared and map evidence become a
// class and a condition per cell; kit materials are then laid from the classes.
// No pixel colour leaves this module.
import {fixedOf} from '../../core/fixed.js';
import {aridity,localRegion,treeline} from '../../core/region.js';
import {hashPoint} from '../../core/rng.js';
import {createGrid,fillPolygon,fillRegion,distanceTo} from './raster.js';
import {corridor} from './clip.js';
import {boxSum} from './hard-read.js';
import {S} from '../water/shore.js';
import {overlaps} from '../../data/geography.js';
import {canopyOf} from '../vegetation/read.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {metres,pixelReader} from './pixels.js';
import {plantedVerges} from './planted-verges.js';
import {mownOf} from './mown.js';
import {tendedAt} from './tended.js';
import {landOf} from '../farm/land.js';
import {sownYearly} from '../farm/sown.js';

export const COVER=['lawn','dry','rough','forest','soil','gravel','sand','crop','mulch','marsh','tundra','scree'];
export const CLASS=Object.fromEntries(COVER.map((name,i)=>[name,i+1]));
const UNKNOWN=0,SHADE=254,CANOPY=255;

// Far off there is no window to share figures in: these hold for the cached mosaic everywhere.
const FAR={paved:-.02,turf:.2,light:122,cast:0,fresh:0};
/** How lush open ground is before its own pixels have a say: from the smooth greenness of the country round it. */
export function lushness(turf,arid) {
  return arid?.1+.62*ramp(turf,-.045,.075):.3+.52*ramp(turf,-.11,.055);
}
const KNOT=128,STRIDE=8;
/**
 * The usual condition of the open turf about every knot of the world's 128 m lattice over bounds, row by row; in straight lines between them it is
 * what a place is lush or dry against (render/lawn-shade.js), so that neither the month nor the camera of a picture shows, only what differs
 * within it. Read from the picture alone, 128 m to either side, which all tiles round a knot hold alike: no step where they meet.
 */
export function lushKnots(tile,[w,n,e,s]) {
  const {imagery,region:{arid}}=tile,out=[];
  if (!imagery) {for (let z=n;z<=s;z+=KNOT) for (let x=w;x<=e;x+=KNOT) out.push((arid?90:150)/255);return out;}
  const ground=groundToneOf(imagery),wide=evidenceOf(tile).tone,p=pixelReader(imagery),cal={},mean={},read=new Map();
  const at=(i,j)=>{
    const x=(i+.5)*STRIDE,z=(j+.5)*STRIDE;
    if (!p.at(x,z) || p.v!==p.v) return NaN;
    const {r,g,b,v}=p,l=r*.3+g*.59+b*.11,max=Math.max(r,g,b);
    ground(x,z,cal);
    // Smooth and lit: no crown, no shade, nothing paved.
    const veg=(v-cal.paved)/Math.max(arid?.24:.16,cal.turf-cal.paved),fresh=(g-r)/Math.max(40,max)-cal.cast;
    if (veg<(arid?.3:.24) || l<cal.lawn*.72 || l>225) return NaN;
    for (let k=0;k<4;k++) if (p.colour(x+(k<2?k*2.4-1.2:0),z+(k<2?0:k*2.4-6)) && Math.abs(p.r*.3+p.g*.59+p.b*.11-l)>l*.1+3) return NaN;
    return conditionOf(lushness(wide(x,z,mean).turf,arid),veg,fresh,cal.fresh-cal.cast,(r-b)/Math.max(30,max),v,arid);
  };
  for (let z=n;z<=s;z+=KNOT) for (let x=w;x<=e;x+=KNOT) {
    // Where there is little to go by, what the country says, less what single places fall short of it on the whole.
    let sum=12*(lushness(wide(x,z,mean).turf,arid)-.09),weight=12;
    for (let j=Math.ceil((z-KNOT)/STRIDE);(j+.5)*STRIDE<z+KNOT;j++) for (let i=Math.ceil((x-KNOT)/STRIDE);(i+.5)*STRIDE<x+KNOT;i++) {
      const key=i*65536+j;
      let c=read.get(key);
      if (c===undefined) read.set(key,c=at(i,j));
      if (c!==c) continue;
      const k=(1-Math.abs((i+.5)*STRIDE-x)/KNOT)*(1-Math.abs((j+.5)*STRIDE-z)/KNOT);
      if (k>0) {sum+=c*k;weight+=k;}
    }
    // The smooth and lit samples are the better part of a lawn: .04 over the whole of it, at the middle of eleven towns.
    out.push(sum/weight-.04);
  }
  return out;
}
/** The same for the far country, from its own cover: per cell, 0..255. */
export function lushField({a,condition,size},metres) {
  const sum=new Float32Array(size*size),w=new Float32Array(size*size),r=Math.max(1,Math.round(64/metres));
  for (let i=0;i<w.length;i++) {w[i]=(a[i*4]+a[i*4+1])/255;sum[i]=condition[i]*w[i];}
  const S=box(box(sum,size,size,r),size,size,r),W=box(box(w,size,size,r),size,size,r);
  return condition.map((v,i)=>W[i]>.004?S[i]/W[i]:v);
}

/**
 * tile: needs imagery, vectors, region. taken(x,z): true on pavement, water and buildings; lawn(x,z): kept grass whatever is seen.
 * Returns {grid (Uint8 class per metre), condition (Uint8 0 parched .. 255 lush)} over bounds + pad.
 */
export function readCover(tile,bounds,step,options) {
  const read=classify(tile,bounds,step,options,tile.region);
  if (aridity(tile,bounds)===null) {
    // Changing the arid flag affects the neighbourhood filters as well as
    // individual pixels. Run both classifiers only on the transition strip.
    const other=classify(tile,bounds,step,options,{...tile.region,arid:!tile.region.arid});
    const {cols,rows,bounds:[w,n]}=read.grid;
    for (const key of ['finish','verge']) if (other[key] && !read[key]) read[key]=new Uint8Array(cols*rows);
    const stride=Math.max(1,Math.round(4/step));
    for (let j=0;j<rows;j+=stride) for (let i=0;i<cols;i+=stride) {
      const x=w+(i+.5)*step,z=n+(j+.5)*step;
      if (localRegion(tile,x,z,0).arid===tile.region.arid) continue;
      for (let y=j;y<Math.min(rows,j+stride);y++) for (let u=i;u<Math.min(cols,i+stride);u++) {
        const k=y*cols+u;
        read.grid.data[k]=other.grid.data[k];read.condition[k]=other.condition[k];
        if (read.finish) read.finish[k]=other.finish?.[k] ?? 0;
        if (read.verge) read.verge[k]=other.verge?.[k] ?? 0;
      }
    }
  }
  exposeRock(tile,read);
  return read;
}

// Timberline predicts a change in vegetation, not the presence of stone.
// Anchor the slope probes independently of the extent of the requested halo.
function exposeRock({rawHeight:h,origin:o,region,imagery},read) {
  if (!h || region.epa==null) return;
  const {cols,rows,step,bounds:[w,n],data}=read.grid;
  const stride=Math.max(1,Math.round(4/step)),size=stride*step;
  const px=imagery && pixelReader(imagery);
  // Adjacent slope probes share the same four-metre height lattice.
  // Keep three rows, including a one-sample halo on all four sides.
  const i0=Math.floor(w/size)*stride-Math.round(w/step),j0=Math.floor(n/size)*stride-Math.round(n/step);
  const pitch=Math.ceil((cols-i0)/stride)+2,heights=new Float64Array(3*pitch);
  for (let j=j0-stride,r=0;j<rows+stride;j+=stride,r++) {
    const base=(r%3)*pitch;
    for (let i=i0-stride,k=base;i<cols+stride;i+=stride,k++) heights[k]=h(w+i*step+size*.5,n+j*step+size*.5);
    if (r<2) continue;
    const mid=((r-1)%3)*pitch,prev=((r-2)%3)*pitch;
    const row=j-stride;
    for (let i=i0,k=1;i<cols;i+=stride,k++) {
      const x=w+i*step+size*.5,z=n+row*step+size*.5;
      const dx=heights[mid+k+1]-heights[mid+k-1],dz=heights[base+k]-heights[prev+k];
      const slope2=(dx*dx+dz*dz)/(4*size*size),height=heights[mid+k];
      if (slope2<(region.arid?.17:.36) && height<region.treeline-160) continue;
      const line=o?.mPerDegLat?treeline(o.centerLat-z/o.mPerDegLat,o.centerLon+x/o.mPerDegLon):region.treeline;
      const slope=Math.sqrt(slope2);
      // In dry country a slope that shows no green is the rock itself, from the angle loose ground stops lying at, and all of it.
      const bald=region.arid && px?.at(x,z) && Number.isFinite(px.v)?1-ramp(px.v,.05,.17):0;
      const steep=(slope-.60+.17*bald)/(.36-.28*bald)>hashPoint(x,z,805)/4294967296;
      if (!steep && height<line-12) continue;
      const exposure=ramp(slope,.12,.7);
      const source=imagery?.blocks?.get(Math.floor(x/512)+','+Math.floor(z/512))?.source;
      for (let y=Math.max(0,row);y<Math.min(rows,row+stride);y++) for (let u=Math.max(0,i);u<Math.min(cols,i+stride);u++) {
        const k=y*cols+u,a=w+(u+.5)*step,b=n+(y+.5)*step;
        if (!data[k] || data[k]===CLASS.crop || data[k]===CLASS.marsh) continue;
        if (!steep && h(a,b)<line) continue;
        const valid=px?.at(a,b),light=valid ? .3*px.r+.59*px.g+.11*px.b : 120;
        // A synthetic infrared channel cannot confirm rock. For colour-only
        // surveys use relative greenness just to grade the sedge finish.
        const nir=valid && (source?source==='naip':Number.isFinite(px.nir)) && Number.isFinite(px.v);
        const rock=steep || nir && light>156 && px.v<.09;
        const green=nir?ramp(px.v,-.12,.35):valid?ramp(px.g-px.r,-24,14):.35;
        // Slope exposes loose stone before the whole slope turns to scree.
        // Sparse low-NDVI patches carry more grit than dense sedge.
        if (!rock) {
          read.grit ??= new Uint8Array(data.length);
          const bare=nir?1-ramp(px.v,-.2,.06):0;
          read.grit[k]=Math.round(255*(.72*exposure+.28*bare)*(1-.7*green));
        }
        data[k]=rock?CLASS.scree:CLASS.tundra;
        read.condition[k]=Math.round(255*(rock?ramp(light,62,212):green));
        if (read.finish) read.finish[k]=0;
        if (read.verge) read.verge[k]=0;
      }
    }
  }
}

/**
 * Where it rains no meadow lies bare. A picture taken in winter or in a drought shows pasture, marsh and the floor of a leafless wood as brown as
 * a ploughed field; the survey of what grows there (one class to 30 m) says which it is. -> the ground's class, or 0 where nothing speaks against
 * bare earth. built: the coarse cells the survey counts to the road, in open country. straw: the picture shows no earth, only dry grass; beside
 * a crop that is the weeds of its margin.
 */
export function grownOver(code,{lon,lat},straw=false) {
  const land=landOf(code);
  if (land==='crop') return straw && lon>-97?CLASS.rough:0;
  if (land==='woods') return CLASS.forest;
  if (land==='wet') return CLASS.rough;
  // From Texas to Nebraska the pastures are straw by August.
  return land==='pasture' || land==='hay' || land==='range' || land==='built'?lon<-97 || lon<-94 && lat<34?CLASS.dry:CLASS.rough:0;
}

function classify(tile,bounds,step,{taken,isRoad,lawn=null},region) {
  const {imagery,vectors}=tile;
  const grid=createGrid(bounds,step,Uint8Array),{cols,rows,data}=grid,[w,n]=bounds;
  const condition=new Uint8Array(cols*rows).fill(region.arid?90:150),lie=new Uint8Array(cols*rows).fill(255);
  const base=region.arid?CLASS.gravel:CLASS.lawn;
  const mown=region.arid?null:mownOf(vectors,grid.bounds),rest=i=>mown && mown(w+(i%cols+.5)*step,n+(Math.floor(i/cols)+.5)*step)<=0?CLASS.rough:base;
  if (!imagery) {for (let i=0;i<data.length;i++) data[i]=rest(i);mapped(tile,grid,base,condition,lie);return {grid,condition,lie};}
  // Figures drift with position (world/evidence-ground.js): one lawn is never two colours across a tile edge.
  const near=step<=1.01,ground=near?groundToneOf(imagery):tile.groundTone ?? null,wide=evidenceOf(tile).tone,cal={...FAR},mean={};
  const blank=()=>new Float32Array(cols*rows),paved=blank(),span=blank(),bright=blank(),cast=blank(),usual=blank(),lush=blank();
  // On a lattice fixed to the world, and straight lines between.
  const Q=Math.max(8,step*2),qc=Math.ceil((cols*step)/Q)+2,qr=Math.ceil((rows*step)/Q)+2,w0=Math.floor(w/Q)*Q,n0=Math.floor(n/Q)*Q,nodes=new Float32Array(qc*qr*6);
  for (let j=0;j<qr;j++) for (let i=0;i<qc;i++) {
    const x=w0+i*Q,z=n0+j*Q;
    if (ground) {ground(x,z,cal);wide(x,z,mean);}
    nodes.set([cal.paved,Math.max(region.arid?.24:.16,cal.turf-cal.paved),cal.light,cal.cast,cal.fresh-cal.cast,lushness(ground?mean.turf:0,region.arid)],(j*qc+i)*6);
  }
  [paved,span,bright,cast,usual,lush].forEach((out,t)=>{for (let r=0;r<rows;r++) latticeRow(nodes,t,qc,out,r,cols,w,n,w0,n0,step,Q);});
  // Nearby, every metre of the window has been read already.
  const lum=blank(),veg=blank(),warm=blank(),fresh=blank(),all=step===1 && tile.padded && w>=tile.padded[0] && n>=tile.padded[1] && bounds[2]<=tile.padded[2] && bounds[3]<=tile.padded[3]?metres(imagery,tile.padded):null,px=all?null:pixelReader(imagery);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k;
    let R=0,G=0,B=0,v=0;
    if (all) {
      const q=(r+n-all.n)*all.cols+k+w-all.w;
      v=all.v[q];
      if (!all.known[q] || v!==v) {veg[i]=NaN;continue;}
      R=all.r[q];G=all.g[q];B=all.b[q];
    } else {
      if (!px.at(w+(k+.5)*step,n+(r+.5)*step) || px.v!==px.v) {veg[i]=NaN;continue;}
      v=px.v;R=px.r;G=px.g;B=px.b;
    }
    const max=Math.max(R,G,B);
    lum[i]=R*.3+G*.59+B*.11;
    veg[i]=(v-paved[i])/span[i];
    warm[i]=(R-B)/Math.max(30,max);
    fresh[i]=(G-R)/Math.max(40,max)-cast[i];
  }
  // Local roughness separates mown turf from crowns and meadow.
  const texture=new Float32Array(cols*rows),reach=Math.max(1,Math.round(1.5/step));
  for (let r=reach;r<rows-reach;r++) roughRow(lum,texture,cols,r,reach);
  // Near tiles share the plant kit's crown reading; the coarse far field judges by tone alone.
  const canopy=step<=1.01 && tile.surfaceAt?canopyOf(tile):null,yard=tile.buildingDistance ?? null;
  const woods=createGrid(bounds,step,Uint8Array),fields=createGrid(bounds,step,Uint8Array),marsh=createGrid(bounds,step,Uint8Array),beach=createGrid(bounds,step,Uint8Array),homes=createGrid(bounds,step,Uint8Array),parks=createGrid(bounds,step,Uint8Array);
  const fill=(list,target,value=1)=>{for (const p of list) if (overlaps(p.box,bounds)) fillPolygon(target,[p.outer,...p.holes],value);};
  fill(vectors.woods,woods);fill(vectors.farmland,fields);if (tile.ruralFarmland) fill(tile.ruralFarmland,fields);
  // Yards and verges inside a mapped farm are grass, whatever its outline says; what is planted is painted over below.
  if (tile.ruralYards) fill(tile.ruralYards,fields,0);
  fill(vectors.wetland,marsh);fill(vectors.sand,beach);
  fill(vectors.zones.filter(p=>/residential|commercial|education|medical|recreation|park/.test(p.subtype)),homes);
  fill((vectors.land ?? []).filter(p=>p.kind==='park'),parks);
  const tended=tendedAt(tile,grid);
  // What is grown decides the finish, how green the whole field is its depth, and its rows how they lie.
  const finishes=plantedFields(tile,fields);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step;
    if (taken(x,z)) {data[i]=UNKNOWN;continue;}
    const v=veg[i],l=lum[i],glow=bright[i];
    if (lawn?.(x,z)) {data[i]=CLASS.lawn;condition[i]=Math.max(190,lush[i]*255);continue;}
    if (Number.isNaN(v) && fields.data[i]<2) {data[i]=rest(i);condition[i]=lush[i]*255;continue;}
    // Watered turf is leafier in infrared and greener than the ground round it; straw is neither. Only so much either way.
    const wet=conditionOf(lush[i],v,fresh[i],usual[i],warm[i],v*span[i]+paved[i],region.arid);
    condition[i]=Math.round(wet*255);
    if (beach.data[i]) {data[i]=CLASS.sand;continue;}
    if (marsh.data[i] && v>.2) {data[i]=CLASS.marsh;continue;}
    if (fields.data[i]>1) {const f=finishes[fields.data[i]];data[i]=f.cls;condition[i]=f.depth;lie[i]=f.lie;continue;}
    // Crowns hide what is under them; dark non-green cells are shade.
    if (canopy) {
      const q=canopy.grid.index(x,z);
      if (q>=0 && canopy.seg.mask[q]) {data[i]=CANOPY;continue;}
      // The rim of a crown and the shade it throws tell nothing of the turf.
      if (q>=0 && (canopy.seg.score[q]>.36 || rim(canopy,x,z))) {data[i]=SHADE;continue;}
    } else if (v>.5 && l<glow*.74 && (texture[i]>.1 || l<glow*.6)) {data[i]=CANOPY;continue;}
    if (l<glow*.45) {data[i]=SHADE;continue;}
    // (Brown where nobody ploughs in July: the picture is of another month, read-field.js.)
    if (fields.data[i]) {if (v>.3) data[i]=CLASS.crop;else if (sownYearly('farmland',region)) {data[i]=CLASS.crop;condition[i]=130;} else data[i]=CLASS.soil;continue;}
    // In dry country only watered ground is lawn; a greyish green yard is stone with brush.
    if (v>(region.arid?.3:.24) && !(region.arid && (v<.4 || fresh[i]<.012))) data[i]=texture[i]>.15 && !homes.data[i] && (!yard || yard(x,z)>16) && !(mown && (mown.home(x,z)>2 || mown.town(x,z)>.5 && mown(x,z)>0)) || mown && mown(x,z)<=0 && !(parks.data[i] && texture[i]<.1)?CLASS.rough:CLASS.lawn;
    else if (region.arid) {
      // Dry washes and graded earth often show a small infrared response.
      // Read the redder, smooth stretches as soil before admitting straw.
      const earth=warm[i]>.165 && fresh[i]+cast[i]<-.036 && texture[i]<.12;
      data[i]=v>.17 && !(earth && v<.32)?CLASS.dry:
        l>glow*1.25 && warm[i]>.2?CLASS.sand:earth || warm[i]>.3?CLASS.soil:CLASS.gravel;
    } else {
      // Bare: soil is warm, stone is pale, and a dull patch is turf in poor light.
      data[i]=v>.08?CLASS.dry:warm[i]>.2 && l>70?CLASS.soil:l>glow*1.3?CLASS.gravel:CLASS.dry;
      // (Tracks, pits and yards are paler than the land about them, and people live by them.)
      const grown=tile.land && mown && l<glow*1.3 && !homes.data[i] && !parks.data[i] && mown.town(x,z)<.2 && !(yard && yard(x,z)<16)?grownOver(tile.land(x,z),region,data[i]===CLASS.dry):0;
      if (grown && (data[i]!==CLASS.dry || grown===CLASS.rough && mown(x,z)<=0)) {data[i]=grown;condition[i]=Math.max(condition[i],grown===CLASS.dry?70:120);}
      // The turf of a campus or a town park that has gone dull is short, dull turf, not standing straw.
      if (tended?.[i] && data[i]===CLASS.dry) {data[i]=CLASS.lawn;condition[i]=Math.min(condition[i],DULL);}
    }
    if (tended?.[i] && data[i]===CLASS.rough) data[i]=CLASS.lawn;
  }
  // Behind a beach bare ground is dune, whatever the region's soil.
  if (vectors.sand.some(p=>overlaps(p.box,bounds))) {
    const r=Math.max(1,Math.round(24/step)),coast=box(box(Float32Array.from(beach.data),cols,rows,r),cols,rows,r);
    for (let i=0;i<data.length;i++) if (coast[i]>.002 && (data[i]===CLASS.soil || data[i]===CLASS.gravel)) data[i]=CLASS.sand;
  }
  margins(grid,region.arid);
  if (!region.arid) patches(grid,homes,mown,tended);
  if (tended && !region.arid) for (let i=0;i<data.length;i++) if (tended[i] && data[i]===CLASS.dry) data[i]=CLASS.lawn;
  settle(grid,condition,lush);
  const shadow=step===1 && tile.surfaceAt && !region.arid?data.slice():null;
  // The ground's own green beside the roads (verge.js); crowns and shade hide it.
  if (step===1 && tile.surfaceAt) for (let i=0;i<data.length;i++) if (data[i]===CANOPY || data[i]===SHADE) veg[i]=NaN;
  // (The far ring, 16 m to a cell, has no single trees: there the crowns of a leafy town stand as one mass on what is called forest, horizon.js.)
  // Beside a road through a wood the strip under the crowns is the wood's own floor; in town it is somebody's verge.
  // (And a mapped wood that takes in a house and its yard, or the verge of a street, ends where they mow.)
  const lived=mown && step<=4?i=>{const x=w+(i%cols+.5)*step,z=n+(Math.floor(i/cols)+.5)*step;return mown.home(x,z)>3 || mown.town(x,z)>.5 && mown(x,z)>0;}:()=>false;
  const wild={data:woods.data.map((v,i)=>v && lived(i)?0:v)};
  inherit(grid,wild,rest,i=>{
    if (tended?.[i]) return 3;
    if (step>4 || !mown) return step>4?0:+!!parks.data[i];
    if (parks.data[i]) return 1;
    const x=w+(i%cols+.5)*step,z=n+(Math.floor(i/cols)+.5)*step;
    return mown.home(x,z)>0 || mown.town(x,z)>.5 && mown(x,z)>0?2:0;
  });
  majority(grid);
  // Only the finish uses this evidence. Keep the class grid used for placement intact.
  const verge=region.arid && step===1 && plantedVerges(grid,CLASS,{isRoad,surfaceAt:tile.surfaceAt,
    woods,fields,beach,marsh,veg,span,paved,fresh,lum,bright});
  const finish=step===1 && tile.surfaceAt?openFinish(grid,region.arid,{shadow,lived,fields,woods,beach,marsh,
    warm,lum,veg,span,paved,texture,fresh,cast,condition,surfaceAt:tile.surfaceAt}):null;
  return {grid,condition,lie,verge,finish,green:veg};
}

// Keep coherent differences that a vote on broad land-cover classes loses.
// This is a finish only. Placement still uses the original cover grid.
export function openFinish(grid,arid,q) {
  const {cols,rows,data,bounds:[w,n]}=grid;
  const mask=new Uint8Array(data.length),finish=new Uint8Array(data.length);
  if (arid) {
    // Three grades of smooth mineral ground. A 5 m neighbourhood must agree
    // on the grade and a larger one on the presence of a bare parcel.
    const mineral=new Uint8Array(data.length);
    for (let i=0;i<data.length;i++) {
      if (data[i]!==CLASS.gravel && data[i]!==CLASS.soil || q.fields.data[i] || q.beach.data[i] || q.marsh.data[i] || q.woods.data[i]) continue;
      if (!(q.texture[i]<.085 && q.veg[i]<.36 && q.warm[i]>.065 && q.lum[i]>104 && q.lum[i]<205)) continue;
      mask[i]=q.lum[i]>154 && q.fresh[i]+q.cast[i]<-.04?3:q.lum[i]<143?1:2;
      mineral[i]=1;
    }
    const bare=boxSum(mineral,cols,rows,5);
    for (let z=2;z<rows-2;z++) for (let x=2;x<cols-2;x++) {
      const i=z*cols+x;
      if (!mask[i] || bare[i]<65) continue;
      let same=0,grain=0;
      for (let j=-2;j<=2;j++) for (let k=-2;k<=2;k++) {
        const p=i+j*cols+k;
        if (mask[p]===mask[i]) {same++;grain+=q.texture[p];}
      }
      // A mottled patch at the same brightness as smooth pale sand or
      // compacted earth keeps a granular finish. One speck cannot turn it.
      if (same>=15) finish[i]=grain>same*.062?CLASS.gravel:mask[i]===3?CLASS.sand:mask[i]===1?CLASS.soil:CLASS.gravel;
    }
    return finish;
  }
  // Only foot routes and play surfaces, never roofs, roads or parked cars.
  for (let i=0;i<data.length;i++) if (!data[i]) {
    const kind=q.surfaceAt(w+i%cols+.5,n+Math.floor(i/cols)+.5);
    if (kind==='path' || kind==='sidewalk' || kind==='court') mask[i]=1;
  }
  // Only a worn patch or wooded lawn needs a distance. Four metres is
  // the largest test below, so a local search suffices on the metre grid.
  const foot=mask.includes(1);
  // A large wooded parcel can ask at every cell. Switch to a full
  // transform once the local probes would cost more than one pass.
  let probes=0,distances=null;
  const distance=i=>{
    if (!foot) return Infinity;
    if (!distances && (grid.step!==1 || ++probes>data.length/32)) distances=distanceTo({...grid,data:mask},1).data;
    if (distances) return distances[i];
    const x=i%cols,y=(i-x)/cols;
    let best=17;
    for (let r=Math.max(-y,-4);r<=4 && y+r<rows;r++) {
      if (r*r>=best) continue;
      for (let c=Math.max(-x,-4);c<=4 && x+c<cols;c++) {
        if (mask[i+r*cols+c]) best=Math.min(best,r*r+c*c);
      }
    }
    return Math.fround(Math.sqrt(best));
  };
  // (Between two pavings, and where people live, a bare strip by the walk is the walk itself, a step out of its place in the picture.)
  const open=foot?box(Float32Array.from(data,v=>+(v!==UNKNOWN)),cols,rows,4):null;
  for (let i=0;i<data.length;i++) {
    if (data[i]!==CLASS.lawn || q.fields.data[i] || q.marsh.data[i]) continue;
    if (q.shadow[i]===CANOPY) {
      // A garden tree can stand on mown grass. Leave its shade to the
      // trunk pass, and roughen only the edge of a mapped wood.
      if (q.woods.data[i] && !q.lived?.(i) && distance(i)>3) finish[i]=CLASS.rough;
      continue;
    }
    if (!foot || q.shadow[i]===SHADE || q.lum[i]<115 || q.warm[i]<.12 || q.fresh[i]+q.cast[i]>-.025) continue;
    // Let worn patches advance farther where the verge is uneven and
    // thin. Keep both transitions on the grass side of the path.
    const wear=Math.min(1,q.texture[i]*5+Math.max(0,.36-q.veg[i]));
    const d=distance(i);
    if (d<=3+wear && q.veg[i]<.48 && q.condition[i]<122) finish[i]=CLASS.dry;
    if (d<=1.65+wear && q.veg[i]*q.span[i]+q.paved[i]<.1 && q.warm[i]>.19 && open[i]>.75 && !q.lived?.(i)) finish[i]=CLASS.soil;
  }
  return finish;
}

const RIMX=[1.6,-1.6,0,0,1.1,-1.1,1.1,-1.1],RIMZ=[0,0,1.6,-1.6,1.1,1.1,-1.1,-1.1];
function rim({grid,seg},x,z) {
  for (let k=0;k<8;k++) {const q=grid.index(x+RIMX[k],z+RIMZ[k]);if (q>=0 && seg.mask[q]) return true;}
  return false;
}
/** Local deviation over local mean, along one row. */
function roughRow(lum,out,cols,r,reach) {
  for (let k=reach;k<cols-reach;k++) {
    let m=0,q=0,t=0;
    for (let j=-reach;j<=reach;j++) for (let i=-reach,o=(r+j)*cols+k-reach;i<=reach;i++,o++) {const l=lum[o];m+=l;q+=l*l;t++;}
    out[r*cols+k]=Math.sqrt(Math.max(0,q/t-(m/t)**2))/Math.max(40,m/t);
  }
}
/** Figure t of six on the lattice, with straight lines between, along one row. */
function latticeRow(nodes,t,qc,out,r,cols,w,n,w0,n0,step,Q) {
  const v=(n+(r+.5)*step-n0)/Q,j=Math.floor(v),fz=v-j,b=1-fz;
  for (let k=0,o=r*cols;k<cols;k++,o++) {
    const u=(w+(k+.5)*step-w0)/Q,i=Math.floor(u),fx=u-i,p=(j*qc+i)*6+t,q=p+qc*6,a=1-fx;
    out[o]=(nodes[p]*a+nodes[p+6]*fx)*b+(nodes[q]*a+nodes[q+6]*fx)*fz;
  }
}
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};

const conditionOf=(lush,veg,fresh,usual,warm,ndvi,arid)=>
  turfCondition(lush+Math.max(-.24,Math.min(arid?.5:.2,(fresh-usual)*(arid?4.5:2.4)+(veg-.8)*.22)),fresh,warm,ndvi,arid);

// In a dry spell even straw can be the greenest open ground in the neighbourhood.
// Only lower the turf condition when warmth, lack of green and weak infrared agree.
function turfCondition(wet,green,warm,ndvi,arid) {
  wet=Math.max(arid?.02:.16,Math.min(.96,wet));
  if (arid || green>=.03 || warm<=.06 || ndvi>=.18) return wet;
  const straw=ramp(warm,.06,.22)*ramp(-green,-.03,.055)*ramp(-ndvi,-.18,.015);
  return wet-Math.max(0,wet-.2)*straw;
}

// Pixels beside walls and paving mix both, and a picture is never quite in register: bare readings there are not
// believed unless the ground all round is bare as well.
function margins(grid,arid) {
  const {data,cols,rows,step}=grid;
  if (arid || step>1.01 || !data.includes(UNKNOWN)) return;
  if (!data.includes(CLASS.dry) && !data.includes(CLASS.soil) && !data.includes(CLASS.gravel) && !data.includes(CLASS.sand)) return;
  const dull=v=>v===CLASS.soil || v===CLASS.gravel || v===CLASS.sand,src=data.slice(),edge=distanceTo(grid,UNKNOWN).data,where=test=>{const out=new Float32Array(src.length);for (let i=0;i<out.length;i++) if (test(src[i])) out[i]=1;return out;};
  const bare=box(where(dull),cols,rows,4),dry=box(where(v=>dull(v) || v===CLASS.dry),cols,rows,3);
  const known=where(v=>v!==UNKNOWN),open=box(known,cols,rows,4),open3=box(known,cols,rows,3);
  // (A strip between two pavings is all edge: what is pale there is the walk or the kerb itself, a step off its place in the picture.)
  for (let i=0;i<src.length;i++) if (edge[i]<3.6) {
    if (dull(src[i]) && (open[i]<.6 || bare[i]<Math.max(.42,open[i]*.8))) data[i]=SHADE;
    else if (src[i]===CLASS.dry && edge[i]<2.6 && dry[i]<open3[i]*.7) data[i]=SHADE;
  }
}

// A bare spot is believed where enough of it lies together: more of it among homes, where it is mostly a roof's
// edge, a patio or a parked car.
// Where somebody mows, an island, a verge or the corner of a yard that shows bare is one the picture caught newly laid, or dug up, or a
// step out of its place: by July it is grass again. So is what lies between pavings, whoever keeps it. Only a wide place (PLOT square metres within nine of it) is a building site or a yard.
const PLOT=190;
function patches({data,cols,rows,step,bounds:[w,n]},homes,mown,tended) {
  const bare=new Float32Array(data.length);
  let any=false;
  for (let i=0;i<data.length;i++) if (data[i]===CLASS.soil || data[i]===CLASS.gravel) {bare[i]=1;any=true;}
  if (!any) return;
  const share=box(bare,cols,rows,Math.max(1,Math.round(3/step)));
  for (let i=0;i<data.length;i++) if (bare[i] && share[i]<(homes.data[i]?.62:.4)) data[i]=CLASS.dry;
  if (!mown || step>2) return;
  const near=Math.round(9/step),wide=box(bare,cols,rows,near),open=box(Float32Array.from(data,v=>+(v!==UNKNOWN)),cols,rows,near),most=PLOT/((2*near+1)*step)**2;
  for (let i=0;i<data.length;i++) if (bare[i] && data[i]!==CLASS.dry && wide[i]<most) {
    const x=w+(i%cols+.5)*step,z=n+(Math.floor(i/cols)+.5)*step;
    if (tended?.[i] || open[i]<.7 || mown.home(x,z)>0 || mown.town(x,z)>.5 && mown(x,z)>0) data[i]=CLASS.dry;
  }
}

// Condition departs from the country's own only where the turf itself is in the light; under crowns, in shade and on
// paving the departure fades out. A patch then has soft, natural edges instead of the photo's.
function settle({data,cols,rows,step},condition,lush) {
  const R=Math.max(1,Math.round(3/step)),n=cols*rows,sum=new Float32Array(n),w=new Float32Array(n);
  for (let i=0;i<n;i++) if (data[i]>0 && data[i]<SHADE) {sum[i]=condition[i]-lush[i]*255;w[i]=1;}
  const local=box(sum,cols,rows,R),weight=box(w,cols,rows,R),a=box(local,cols,rows,R),b=box(weight,cols,rows,R);
  for (let i=0;i<n;i++) {
    // Keep the condition of a narrow verge or yard where we can see it. Under a crown fade to the wider estimate.
    const blend=step<=1.01?Math.min(.65,weight[i]*2):0;
    const delta=blend*local[i]/Math.max(.12,weight[i])+(1-blend)*a[i]/Math.max(.22,b[i]);
    condition[i]=Math.round(Math.max(0,Math.min(255,lush[i]*255+delta)));
  }
}
function box(src,cols,rows,r) {
  const tmp=new Float32Array(src.length),out=new Float32Array(src.length),n=2*r+1;
  for (let j=0;j<rows;j++) {
    const o=j*cols;
    let s=0;
    for (let k=-r;k<=r;k++) s+=src[o+Math.min(cols-1,Math.max(0,k))];
    for (let i=0;i<cols;i++) {tmp[o+i]=s/n;s+=src[o+Math.min(cols-1,i+r+1)]-src[o+Math.max(0,i-r)];}
  }
  // A row at a time: every column keeps its own sum.
  const sum=new Float64Array(cols);
  for (let k=-r;k<=r;k++) for (let i=0,o=Math.min(rows-1,Math.max(0,k))*cols;i<cols;i++) sum[i]+=tmp[o+i];
  for (let j=0;j<rows;j++) {
    const o=j*cols,p=Math.min(rows-1,j+r+1)*cols,q=Math.max(0,j-r)*cols;
    for (let i=0;i<cols;i++) {out[o+i]=sum[i]/n;sum[i]+=tmp[p+i]-tmp[q+i];}
  }
  return out;
}

// Reserved lie byte for the mown floor under instanced woody rows.
// Keep its turf colour but omit a second stand of procedural grass.
export const MOWN_ROW=252;
/** Finish of one planted field: class, how deep its green, and how its rows lie (0..250 for half a turn; 255: farmed, nobody knows with what). */
export function fieldFinish({crop,block,dormant,yaw=0,depth=.6},region={}) {
  // (Hay stands like a meadow; in dry country it is watered.)
  if (crop==='hay' && region.arid) return {cls:CLASS.lawn,depth:150,lie:255};
  if (crop==='pasture' || crop==='hay') return {cls:CLASS.rough,depth:Math.round(255*depth),lie:255};
  // The canopy is instanced separately. Use climate and dormancy only
  // if the photo could not resolve the exposed alley between rows.
  if (crop==='vineyard' || crop==='orchard') {
    if (block?.alley==='grass') return {cls:CLASS.lawn,depth:135,lie:MOWN_ROW};
    const bare=block?.alley?block.alley==='soil':dormant || region.arid || region.biome==='california';
    return {cls:bare?CLASS.soil:CLASS.dry,depth:bare?140:40,lie:MOWN_ROW};
  }
  const cls=crop==='bare'?CLASS.soil:crop==='grain' || dormant?CLASS.dry:CLASS.crop;
  return {cls,depth:Math.round(255*(cls===CLASS.crop?depth:cls===CLASS.dry?.2:.55)),lie:Math.round((yaw/Math.PI%1+1)%1*250)};
}
function plantedFields(tile,fields) {
  const list=[null,null];
  for (const o of tile.ruralCrops ?? []) {
    // Use the whole parcel, not the generating tile, to choose the climate.
    const box=o.shape.box;
    const region=box && (o.crop==='vineyard' || o.crop==='orchard')?
      localRegion(tile,(box[0]+box[2])/2,(box[1]+box[3])/2,0):tile.region;
    const f=fieldFinish(o,region);
    let code=list.findIndex(q=>q && q.cls===f.cls && q.depth===f.depth && q.lie===f.lie);
    if (code<0) {if (list.length>250) continue;code=list.push(f)-1;}
    fillPolygon(fields,[o.shape.outer,...(o.shape.holes ?? [])],code);
  }
  return list;
}
function mapped(tile,grid,base,condition,lie) {
  const set=(list,value)=>{for (const p of list) if (overlaps(p.box,grid.bounds)) fillPolygon(grid,[p.outer,...p.holes],value);};
  set(tile.vectors.woods,CLASS.forest);set(tile.vectors.farmland,CLASS.crop);
  const fields=createGrid(grid.bounds,grid.step,Uint8Array),finishes=plantedFields(tile,fields);
  for (let i=0;i<fields.data.length;i++) if (fields.data[i]>1) {const f=finishes[fields.data[i]];grid.data[i]=f.cls;condition[i]=f.depth;lie[i]=f.lie;}
  set(tile.vectors.wetland,CLASS.marsh);set(tile.vectors.sand,CLASS.sand);
}

// Ground under crowns and in shade takes the class around it; deep canopy is forest floor. But where somebody mows, and in parks, crowns are
// a street's or a garden's though they close over it: grass, unless the map says wood or they run on unbroken: nobody mows deep in there.
// kept(i): 3 on tended grounds (tended.js), where old trees close over a whole quad; 2 where somebody mows, 1 where only the map says park.
// Where no open ground is near, a park's crowns are its wood.
const SHADED=9,QUAD=26,DULL=105;
export function inherit(grid,woods,rest,kept=()=>0) {
  const {cols,rows,data,step}=grid;
  const canopy=data.includes(CANOPY);
  if (!canopy && !data.includes(SHADE)) return;
  const depth=canopy?distanceTo(grid,v=>v!==CANOPY).data:null;
  // How well the ground under a crown is kept, 0 past the depth to which that holds.
  const within=i=>{const k=kept(i);return depth[i]<(k>2?QUAD:SHADED)?k:0;};
  const size=data.length,queue=new Int32Array(size);
  let from=0,to=0;
  for (let i=0;i<size;i++) if (data[i]!==UNKNOWN && data[i]<SHADE) queue[to++]=i;
  const reachTo=(j,i)=>{
    if (j<0 || j>=size || data[j]<SHADE) return;
    const deep=data[j]===CANOPY && depth[j]>3.6;
    if (data[j]===CANOPY && woods.data[j] && depth[j]>2 || deep && !(depth[j]<QUAD && within(j))) data[j]=CLASS.forest;
    // A bare spot at the rim (often only dark road edge) says nothing of what is kept further in.
    else data[j]=deep && (data[i]===CLASS.soil || data[i]===CLASS.gravel)?rest(j):data[i];
    queue[to++]=j;
  };
  // Multi-source flood in distance order (cells are unit steps). Not far: what lies deeper in shade is ordinary ground,
  // whichever side it was reached from.
  for (let reach=Math.max(4,Math.round(8/step));from<to && reach>0;reach--) for (const end=to;from<end;from++) {
    const i=queue[from],x=i%cols;
    if (x>0) reachTo(i-1,i);
    if (x<cols-1) reachTo(i+1,i);
    reachTo(i-cols,i);reachTo(i+cols,i);
  }
  for (let i=0;i<data.length;i++) if (data[i]>=SHADE) data[i]=data[i]===CANOPY && (woods.data[i] || within(i)<2)?CLASS.forest:rest(i);
}

// Two rounds of a 5x5 vote remove speckle and give areas a clean outline.
function majority(grid) {
  const {cols,rows}=grid,votes=new Uint8Array(16);
  for (let round=0;round<2;round++) {
    const src=grid.data.slice(),run=new Uint8Array(src.length);
    // How many cells back along the row are alike (up to five): an even patch keeps its class.
    for (let r=0;r<rows;r++) for (let k=1,i=r*cols+1;k<cols;k++,i++) run[i]=src[i]===src[i-1]?Math.min(4,run[i-1]+1):0;
    for (let r=2;r<rows-2;r++) for (let k=2;k<cols-2;k++) {
      const i=r*cols+k,e=i+2;
      if (!src[i]) continue;
      if (run[e]>3 && run[e-cols]>3 && run[e+cols]>3 && run[e-2*cols]>3 && run[e+2*cols]>3 && src[e-cols]===src[i] && src[e+cols]===src[i] && src[e-2*cols]===src[i] && src[e+2*cols]===src[i]) continue;
      votes.fill(0);
      let best=src[i];
      for (let j=-2;j<=2;j++) for (let q=-2,o=i+j*cols-2;q<=2;q++,o++) {const v=src[o];if (v) votes[v]++;}
      for (let v=1;v<16;v++) if (votes[v]>votes[best]) best=v;
      grid.data[i]=best;
    }
  }
}

// Two RGBA weight maps plus condition, softened by a small blur so kits blend.
// A: lawn, dry, rough, forest.  B: soil, gravel, sand, crop.  Mulch and marsh fold into soil/forest+rough.
export function weightMaps({grid,condition,lie,verge,finish,grit},bounds,size,water=null) {
  const {bounds:[w,n],step,cols,rows}=grid,a=new Uint8Array(size*size*4),b=new Uint8Array(size*size*4),v=new Uint8Array(size*size),turn=new Uint8Array(size*size).fill(255);
  let data=grid.data;
  if (finish) {
    // Shore cover has the last word. Extend the rough bank behind a wild
    // waterline, stopping at open lawn on managed or armoured shores.
    data=data.slice();
    for (let i=0;i<data.length;i++) {
      const cls=data[i];
      if (!cls) continue;
      if (cls!==CLASS.lawn && cls!==CLASS.dry && cls!==CLASS.soil && cls!==CLASS.gravel) continue;
      if (water && (cls===CLASS.lawn || cls===CLASS.dry || finish[i])) {
        const x=w+i%cols+.5,z=n+Math.floor(i/cols)+.5,d=water.distance(x,z);
        if (d<5) {
          if (d>0 && (cls===CLASS.lawn || cls===CLASS.dry)) {
            const bank=water.shore.at(x,z);
            if (bank===S.wild || bank===S.marsh) data[i]=CLASS.rough;
          }
          continue;
        }
      }
      if (finish[i]) data[i]=finish[i];
    }
  }
  if (verge) {
    data=data.slice();condition=condition.slice();
    for (let i=0;i<data.length;i++) if (verge[i] && data[i] && data[i]!==CLASS.marsh && data[i]!==CLASS.sand) {
      data[i]=CLASS.lawn;
      condition[i]=Math.max(condition[i],verge[i]);
    }
  }
  const cell=(bounds[2]-bounds[0])/size,channels=new Float32Array(8),R=2;
  const weight=[1,4,6,4,1];
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const x=bounds[0]+(k+.5)*cell,z=bounds[1]+(r+.5)*cell,ci=Math.floor((x-w)/step),cj=Math.floor((z-n)/step);
    channels.fill(0);
    let total=0,wet=0,wt=0;
    for (let j=-R;j<=R;j++) for (let i=-R;i<=R;i++) {
      const q=ci+i,p=cj+j;
      if (q<0 || p<0 || q>=cols || p>=rows) continue;
      const cls=data[p*cols+q],g=weight[i+R]*weight[j+R];
      wet+=condition[p*cols+q]*g;wt+=g;
      if (!cls) continue;
      total+=g;
      if (cls<=8) channels[cls-1]+=g;
      else if (cls===CLASS.tundra) {
        // Grade from exposed brown soil through tan grass to olive sedge.
        const k=p*cols+q,green=condition[k]/255,stone=(grit?.[k] ?? 0)/255;
        const plants=g*(1-stone),straw=1-Math.abs(2*green-1);
        channels[1]+=plants*straw;
        channels[2]+=plants*(1-straw)*green;
        channels[4]+=plants*(1-straw)*(1-green);
        channels[5]+=g*stone;
      } else if (cls===CLASS.scree) {
        // Dark weathered rubble through pale talus. Mix grit and coarse grain.
        const pale=condition[p*cols+q]/255;
        channels[4]+=g*(.66-.57*pale);channels[5]+=g*(.32+.53*pale);channels[6]+=g*(.02+.04*pale);
      } else if (cls===CLASS.mulch) channels[4]+=g;
      else {channels[2]+=g*.7;channels[4]+=g*.3;}
    }
    const o=(r*size+k)*4;
    if (!total) {a[o]=255;total=0;}
    for (let t=0;t<4;t++) {if (total) {a[o+t]=Math.round(channels[t]/total*255);b[o+t]=Math.round(channels[t+4]/total*255);}}
    v[r*size+k]=wt?Math.round(wet/wt):150;
    if (lie && ci>=0 && cj>=0 && ci<cols && cj<rows) turn[r*size+k]=lie[cj*cols+ci];
  }
  return {a,b,condition:v,lie:turn,size};
}

/** Metres the line of the mown grass wanders, in reaches of a few steps; x, z: fixed on the Earth. */
export const wander=(x,z)=>1.1*Math.sin(x*.41+1.7*Math.sin(z*.29))*Math.sin(z*.37+1.3*Math.sin(x*.23+2.))+.5*Math.sin(x*1.13+z*.71)*Math.sin(z*1.31-x*.4);
// Spread crushed stone outside an unkerbed carriageway, then a darker
// swale. Use the finished road outline so the band follows junctions too.
// Only the cover weights change. No new geometry or continuous ditch on
// the height field; the actual survey determines where the low spots are.
export function shoulders({a,b,size,condition},[w,n],tile,{grid,verge},road,curbed,clearance,beside=null) {
  const {cols,bounds,data}=grid,offset=(n-bounds[1])*cols+w-bounds[0];
  const arid=tile.region.arid,h=tile.rawHeight,made=tile.field?.base,mown=arid || !tile.vectors?null:mownOf(tile.vectors,bounds);
  // The mask selects the type of road. Distances still start at the
  // finished pavement, including the extra width of a ramp or merge.
  let highway=null;
  for (const edge of tile.network?.edges ?? []) {
    if (!edge.freeway || edge.bridge || edge.tunnel || edge.curbed || !overlaps(edge.box,bounds,edge.half+15)) continue;
    highway??=createGrid(bounds,1,Uint8Array);
    fillRegion(highway,corridor(edge.points,edge.half+15,{cap:'round'}),1);
  }
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const i=offset+r*cols+k,d=road.data[i];
    let cls=data[i];
    const wide=highway?.data[i];
    if (d<=0 || d>(wide?14:beside?9:6) || d>=curbed.data[i] || !cls || verge?.[i] || cls===CLASS.forest && d>(beside?9:6) || cls>=CLASS.sand && !(beside && (cls===CLASS.crop && d<4 || cls===CLASS.sand && beside.at(w+k+.5,n+r+.5)?.keep>0))) continue;
    const x=w+k+.5,z=n+r+.5;
    // A walk, driveway, lot or other intervening surface ends the shoulder.
    if (clearance(x,z)<=d-1) continue;
    const o=(r*size+k)*4,y=h(x,z),seen=beside?.at(x,z);
    // Nobody ploughs before the fence. Where it rains, what the picture shows there as bare earth or stone is grass that is dry or cut, and a
    // field begins some metres from the paving.
    if (seen && d<seen.keep) {
      const bare=b[o]+b[o+1],rows=d<3.4?b[o+3]:0,left=Math.round(bare*.07);
      if (bare+rows) {a[o+1]+=bare-left+(rows>>1);a[o]+=rows-(rows>>1);b[o]=left;b[o+1]=0;if (rows) b[o+3]=0;}
      if (cls>CLASS.forest && cls!==CLASS.crop) {const rest=b[o+2];b[o+2]=0;a[o+1]+=rest;cls=CLASS.dry;}
      // What runs off the road waters it, and the photograph from the air has the season of its own day: on photographs from the street the strip is
      // green while anything grows. Where and when it is straw the season says (render/grass-year.js).
      if (!arid) {const [X,Z]=fixedOf(x,z,tile.origin);condition[o/4]=Math.max(condition[o/4],Math.round((148+20*wander(X*.31,Z*.31))*(1-ramp(d,seen.keep-2.5,seen.keep))));}
    }
    // As far as the light of the road reaches in, the floor of a wood is grass and weeds.
    if (seen && !arid && a[o+3]) {const v=Math.round(a[o+3]*.9*(1-ramp(d,7.5,9.8)));a[o+3]-=v;a[o+2]+=v;}
    if (d>6 && !wide || cls===CLASS.crop) continue;
    const west=h(x-3,z),east=h(x+3,z),north=h(x,z-3),south=h(x,z+3);
    // The survey's own low places, and the ditches cut beside a country road (roads/ditches.js).
    const fall=Math.max((west+east+north+south)*.25-y,made && !wide?(made(x-3,z)+made(x+3,z)+made(x,z-3)+made(x,z+3))*.25-made(x,z):-1);
    // A low, green field margin is a swale, not a wider gravel
    // shoulder. Keep exposed mineral cuts and access aprons intact.
    const low=ramp(fall,-.06,.18),turf=(!arid || seen?.keep>0) && cls<=CLASS.forest,grassy=turf && !wide;
    // Where people live the turf runs up to the pavement: a hand's breadth is worn. Along a country road wheels keep a strip bare.
    const town=grassy && mown?mown.town(x,z):0,yard=grassy && mown?Math.min(1,Math.max(0,mown.home(x,z)/2)):0,soft=(.7-.25*town)*(1-.6*yard);
    // How wide it lies bare there and how thin the grass behind it stands: verge.js.
    const thin=(seen?.thin ?? .5*Math.exp(-d/2.5))*(1-.5*town)*(1-yard);
    const width=grassy || turf && seen?(1-.25*low)*(1-.6*town)*(1-.9*yard)*(seen?.wide ?? 1):Math.max(1.3,seen?.wide ?? 0)+.65*low;
    // The mower goes along a country road one width of its bar; behind that the grass stands until the autumn, with the weeds.
    if (grassy && mown && town<.4) {
      // (verge.js says how far, or that it never comes; the line it leaves wanders, and what stands behind it runs together in drifts. Where the whole strip is cut it is so under trees too.)
      const mow=seen?.mow ?? 2.5,never=mow<.5,cut=(1-ramp(d+(seen && !never?wander(...fixedOf(x,z,tile.origin)):0),mow,mow+(never?.4:1.2)))*(1-town)*(cls===CLASS.forest && mow<8?.35:1),tall=(1-cut)*(mown.home(x,z)<=0?.85:0)*(1-town),put=(from,to,k)=>{const v=Math.round(a[o+from]*k);a[o+from]-=v;a[o+to]+=v;};
      put(2,0,cut);put(3,0,cut);put(1,0,cut*.8);put(0,2,tall);put(1,2,tall*.6);
    }
    // Salt, grit and the plough: what grows next to the paving is thin and pale, half of it straw.
    if (turf) {
      const v=Math.round(a[o]*Math.min(.85,thin*(seen?.36:.6)+(seen?.34*Math.exp(-Math.max(0,d-.5)/.6)*(1-yard):0)));
      a[o]-=v;a[o+1]+=v;
      condition[o/4]=Math.round(condition[o/4]*(1-.5*thin));
    }
    const grade=Math.hypot(west-east,north-south)/6,strip=ramp(d,1,3)*(1-ramp(d,wide?10:3,wide?14:6));
    // Expose a stony cut only on a steep mineral bank. A grassy slope
    // keeps its vegetation, even where there is a substantial drop.
    const cut=cls===CLASS.gravel || cls===CLASS.soil?strip*ramp(grade,.21,.42)*.67:0;
    // Of a strip narrower than a cell the cell bears its share; the shader draws the first hand of it by itself and heaps the rest against the paving (render/ground-materials.js).
    const strewn=seen && turf?Math.max(0,Math.min(1,width+1-d)):1-ramp(d-.5,width-soft,width+soft),lived=arid?0:Math.min(1,1.6*Math.max(town,yard)),stone=Math.max(cut,strewn*(.92-.4*town)*(1-.7*yard)*(1-.92*lived));
    const bank=strip*(wide?.14+.68*ramp(fall,.005,.19):.18+.45*low);
    const ditch=bank*(1-stone)*(1-lived),earth=turf?(1-stone-ditch)*thin*(seen?.05:.3)*(1-lived)*(1-ramp(d,3,7)):0,keep=1-stone-ditch-earth;
    if (wide && !arid && cls<=CLASS.rough) condition[o/4]=Math.min(255,condition[o/4]+Math.round(ditch*32));
    for (let t=0;t<4;t++) {
      a[o+t]=Math.round(a[o+t]*keep+(!arid && t===2?255*ditch:0));
      b[o+t]=Math.round(b[o+t]*keep+255*(t===1?stone:t===0?(arid?ditch:0)+earth:0));
    }
  }
}
