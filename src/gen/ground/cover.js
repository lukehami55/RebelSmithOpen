// Reads what covers the open ground. Imagery, infrared and map evidence become a
// class and a condition per cell; kit materials are then laid from the classes.
// No pixel colour leaves this module.
import {createGrid,fillPolygon,distanceTo} from './raster.js';
import {overlaps} from '../../data/geography.js';
import {canopyOf} from '../vegetation/read.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {metres,pixelReader} from './pixels.js';
import {formationFinish,rockLattice,ROCK_COLOURS,ROCK_FINISH_MASK,ROCK_SHARP_EDGE} from './bedrock.js';

export const COVER=['lawn','dry','rough','forest','soil','gravel','sand','crop','mulch','marsh','bedrock'];
export const CLASS=Object.fromEntries(COVER.map((name,i)=>[name,i+1]));
const UNKNOWN=0,SHADE=254,CANOPY=255;

// Far off there is no window to share figures in: these hold for the cached mosaic everywhere.
const FAR={paved:-.02,turf:.2,light:122,cast:0,fresh:0};
/** How lush open ground is before its own pixels have a say: from the smooth greenness of the country round it. */
export function lushness(turf,arid) {
  return arid?.1+.62*ramp(turf,-.045,.075):.3+.52*ramp(turf,-.11,.055);
}

/**
 * tile: needs imagery, vectors, region. taken(x,z): true on pavement, water and buildings.
 * Returns {grid (Uint8 class per metre), condition (Uint8 0 parched .. 255 lush)} over bounds + pad.
 */
export function readCover(tile,bounds,step,{taken,isRoad=()=>false}) {
  const {imagery,vectors,region}=tile;
  const grid=createGrid(bounds,step,Uint8Array),{cols,rows,data}=grid,[w,n]=bounds;
  const condition=new Uint8Array(cols*rows).fill(region.arid?90:150),lie=new Uint8Array(cols*rows).fill(255);
  const base=region.arid?CLASS.gravel:CLASS.lawn;
  const rock=tile.rawHeight || vectors.rocks?.length?new Uint8Array(data.length):null;
  if (rock) for (const p of vectors.rocks ?? []) {
    if (overlaps(p.box,bounds)) fillPolygon({...grid,data:rock},[p.outer,...p.holes],(formationFinish(tile,p)+1)|ROCK_SHARP_EDGE);
  }
  if (!imagery) {
    data.fill(base);mapped(tile,grid,base,condition,lie);
    if (rock) for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
      const i=r*cols+k;
      if (!rock[i]) continue;
      const x=w+(k+.5)*step,z=n+(r+.5)*step;
      if (taken(x,z) || isRoad(x,z) || [CLASS.sand,CLASS.marsh,CLASS.crop].includes(data[i])) {rock[i]=0;continue;}
      data[i]=CLASS.bedrock;
    }
    return {grid,condition,lie,rock};
  }
  const rockAt=rock && tile.rawHeight?rockLattice(tile,bounds):null;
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
  const woods=createGrid(bounds,step,Uint8Array),fields=createGrid(bounds,step,Uint8Array),marsh=createGrid(bounds,step,Uint8Array),beach=createGrid(bounds,step,Uint8Array),homes=createGrid(bounds,step,Uint8Array);
  const fill=(list,target,value=1)=>{for (const p of list) if (overlaps(p.box,bounds)) fillPolygon(target,[p.outer,...p.holes],value);};
  fill(vectors.woods,woods);fill(vectors.farmland,fields);if (tile.ruralFarmland) fill(tile.ruralFarmland,fields);fill(vectors.wetland,marsh);fill(vectors.sand,beach);
  fill(vectors.zones.filter(p=>/residential|commercial|education|medical|recreation|park/.test(p.subtype)),homes);
  // What is grown decides the finish, how green the whole field is its depth, and its rows how they lie.
  const finishes=plantedFields(tile,fields);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step;
    const mappedRock=rock?.[i] ?? 0;
    if (rock) rock[i]=0;
    if (taken(x,z)) {data[i]=UNKNOWN;continue;}
    const v=veg[i],l=lum[i],glow=bright[i];
    if (mappedRock && !isRoad(x,z) && !beach.data[i] && !fields.data[i] && !marsh.data[i]) {
      data[i]=CLASS.bedrock;rock[i]=mappedRock;continue;
    }
    if (Number.isNaN(v) && fields.data[i]<2) {data[i]=base;condition[i]=lush[i]*255;continue;}
    // Watered turf is leafier in infrared and greener than the ground round it; straw is neither. Only so much either way.
    const apart=Math.max(-.24,Math.min(region.arid?.5:.2,(fresh[i]-usual[i])*(region.arid?4.5:2.4)+(v-.8)*.22));
    condition[i]=Math.round(Math.max(region.arid?.02:.16,Math.min(.96,lush[i]+apart))*255);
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
    if (rockAt && paved[i]+v*span[i]<.24 && fresh[i]<.09 && !woods.data[i] && !homes.data[i] && !fields.data[i] && !isRoad(x,z)) {
      const finish=rockAt(x,z);
      if (finish) {data[i]=CLASS.bedrock;rock[i]=finish;continue;}
    }
    if (l<glow*.45) {data[i]=SHADE;continue;}
    if (fields.data[i]) {data[i]=v>.3?CLASS.crop:CLASS.soil;continue;}
    // In dry country only watered ground is lawn; a greyish green yard is stone with brush.
    if (v>(region.arid?.3:.24) && !(region.arid && (v<.4 || fresh[i]<.012))) data[i]=texture[i]>.15 && !homes.data[i] && (!yard || yard(x,z)>16)?CLASS.rough:CLASS.lawn;
    else if (region.arid) data[i]=v>.17?CLASS.dry:warm[i]>.3?CLASS.soil:l>glow*1.25 && warm[i]>.2?CLASS.sand:CLASS.gravel;
    else if (v>.08) data[i]=CLASS.dry;
    // Bare: soil is warm, stone is pale, and a dull patch is turf in poor light.
    else data[i]=warm[i]>.2 && l>70?CLASS.soil:l>glow*1.3?CLASS.gravel:CLASS.dry;
  }
  // Behind a beach bare ground is dune, whatever the region's soil.
  if (vectors.sand.some(p=>overlaps(p.box,bounds))) {
    const r=Math.max(1,Math.round(24/step)),coast=box(box(Float32Array.from(beach.data),cols,rows,r),cols,rows,r);
    for (let i=0;i<data.length;i++) if (coast[i]>.002 && (data[i]===CLASS.soil || data[i]===CLASS.gravel)) data[i]=CLASS.sand;
  }
  margins(grid,region.arid);
  if (!region.arid) patches(grid,homes);
  settle(grid,condition,lush);
  inherit(grid,woods,base);
  majority(grid);
  return {grid,condition,lie,rock};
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

// Pixels beside walls and paving mix both, and a picture is never quite in register: bare readings there are not
// believed unless the ground all round is bare as well.
function margins(grid,arid) {
  const {data,cols,rows,step}=grid;
  if (arid || step>1.01) return;
  const dull=v=>v===CLASS.soil || v===CLASS.gravel || v===CLASS.sand,src=data.slice(),edge=distanceTo(grid,UNKNOWN).data,where=test=>{const out=new Float32Array(src.length);for (let i=0;i<out.length;i++) if (test(src[i])) out[i]=1;return out;};
  const bare=box(where(dull),cols,rows,4),dry=box(where(v=>dull(v) || v===CLASS.dry),cols,rows,3);
  const known=where(v=>v!==UNKNOWN),open=box(known,cols,rows,4),open3=box(known,cols,rows,3);
  for (let i=0;i<src.length;i++) if (edge[i]<3.6) {
    if (dull(src[i]) && bare[i]<Math.max(.42,open[i]*.8)) data[i]=SHADE;
    else if (src[i]===CLASS.dry && edge[i]<2.6 && dry[i]<open3[i]*.7) data[i]=SHADE;
  }
}

// A bare spot is believed where enough of it lies together: more of it among homes, where it is mostly a roof's
// edge, a patio or a parked car.
function patches({data,cols,rows,step},homes) {
  const bare=new Float32Array(data.length);
  let any=false;
  for (let i=0;i<data.length;i++) if (data[i]===CLASS.soil || data[i]===CLASS.gravel) {bare[i]=1;any=true;}
  if (!any) return;
  const share=box(bare,cols,rows,Math.max(1,Math.round(3/step)));
  for (let i=0;i<data.length;i++) if (bare[i] && share[i]<(homes.data[i]?.62:.4)) data[i]=CLASS.dry;
}

// Condition departs from the country's own only where the turf itself is in the light; under crowns, in shade and on
// paving the departure fades out. A patch then has soft, natural edges instead of the photo's.
function settle({data,cols,rows,step},condition,lush) {
  const R=Math.max(1,Math.round(3/step)),n=cols*rows,sum=new Float32Array(n),w=new Float32Array(n);
  for (let i=0;i<n;i++) if (data[i]>0 && data[i]<SHADE) {sum[i]=condition[i]-lush[i]*255;w[i]=1;}
  const a=box(box(sum,cols,rows,R),cols,rows,R),b=box(box(w,cols,rows,R),cols,rows,R);
  for (let i=0;i<n;i++) condition[i]=Math.round(Math.max(0,Math.min(255,lush[i]*255+a[i]/Math.max(.22,b[i]))));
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

// Where no imagery answered, maps still say something.
/** Finish of one planted field: class, how deep its green, and how its rows lie (0..250 for half a turn; 255: farmed, nobody knows with what). */
export function fieldFinish({crop,dormant,yaw=0,depth=.6}) {
  const cls=crop==='bare' || crop==='vineyard' && dormant?CLASS.soil:crop==='grain' || crop==='hay' || dormant?CLASS.dry:crop==='orchard'?CLASS.lawn:CLASS.crop;
  return {cls,depth:Math.round(255*(cls===CLASS.crop?depth:cls===CLASS.dry?.2:.55)),lie:Math.round((yaw/Math.PI%1+1)%1*250)};
}
function plantedFields(tile,fields) {
  const list=[null,null];
  for (const o of tile.ruralCrops ?? []) {
    const f=fieldFinish(o);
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

// Ground under crowns and in shade takes the class around it; deep canopy is forest floor.
function inherit(grid,woods,base) {
  const {cols,rows,data,step}=grid;
  const depth=distanceTo(grid,v=>v!==CANOPY).data;
  const size=data.length,queue=new Int32Array(size);
  let from=0,to=0;
  for (let i=0;i<size;i++) if (data[i]!==UNKNOWN && data[i]<SHADE) queue[to++]=i;
  const reachTo=(j,i)=>{
    if (j<0 || j>=size || data[j]<SHADE || data[i]===CLASS.bedrock) return;
    data[j]=data[j]===CANOPY && (woods.data[j] && depth[j]>2 || depth[j]>3.6)?CLASS.forest:data[i];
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
  for (let i=0;i<data.length;i++) if (data[i]>=SHADE) data[i]=data[i]===CANOPY?CLASS.forest:base;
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
      if (!src[i] || src[i]===CLASS.bedrock) continue;
      if (run[e]>3 && run[e-cols]>3 && run[e+cols]>3 && run[e-2*cols]>3 && run[e+2*cols]>3 && src[e-cols]===src[i] && src[e+cols]===src[i] && src[e-2*cols]===src[i] && src[e+2*cols]===src[i]) continue;
      votes.fill(0);
      let best=src[i];
      for (let j=-2;j<=2;j++) for (let q=-2,o=i+j*cols-2;q<=2;q++,o++) {const v=src[o];if (v) votes[v]++;}
      for (let v=1;v<16;v++) if (v!==CLASS.bedrock && votes[v]>votes[best]) best=v;
      grid.data[i]=best;
    }
  }
}

// Two RGBA weight maps plus condition, softened by a small blur so kits blend.
// A: lawn, dry, rough, forest.  B: soil, gravel, sand, crop.  Mulch and marsh fold into soil/forest+rough.
export function weightMaps({grid,condition,lie,rock},bounds,size) {
  const {bounds:[w,n],step,cols,rows,data}=grid,a=new Uint8Array(size*size*4),b=new Uint8Array(size*size*4),v=new Uint8Array(size*size),turn=new Uint8Array(size*size).fill(255);
  const cell=(bounds[2]-bounds[0])/size,channels=new Float32Array(8),R=2;
  const weight=[1,4,6,4,1];
  const stone=rock?.some(Boolean)?new Uint8Array(a.length):null;
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const x=bounds[0]+(k+.5)*cell,z=bounds[1]+(r+.5)*cell,ci=Math.floor((x-w)/step),cj=Math.floor((z-n)/step);
    channels.fill(0);
    let total=0,wet=0,wt=0,red=0,green=0,blue=0,stoneWeight=0,sharpWeight=0;
    for (let j=-R;j<=R;j++) for (let i=-R;i<=R;i++) {
      const q=ci+i,p=cj+j;
      if (q<0 || p<0 || q>=cols || p>=rows) continue;
      const cls=data[p*cols+q],g=weight[i+R]*weight[j+R];
      wet+=condition[p*cols+q]*g;wt+=g;
      if (!cls) continue;
      total+=g;
      if (cls<=8) channels[cls-1]+=g;
      else if (cls===CLASS.bedrock) {
        const code=rock[p*cols+q],colour=ROCK_COLOURS[(code&ROCK_FINISH_MASK)-1];
        red+=colour[0]*g;green+=colour[1]*g;blue+=colour[2]*g;stoneWeight+=g;
        if (code&ROCK_SHARP_EDGE) sharpWeight+=g;
      } else if (cls===CLASS.mulch) channels[4]+=g;
      else {channels[2]+=g*.7;channels[4]+=g*.3;}
    }
    const o=(r*size+k)*4;
    let exposed=stoneWeight?stoneWeight/total:0,landScale=total?255/total:0;
    const landWeight=total-stoneWeight;
    if (sharpWeight && landWeight) {
      // A supported rock face beside a clear surface gets a narrow fringe.
      // Uncertain rock and mixtures of vegetation and loose ground blend wider.
      const loose=channels[4]+channels[5]+channels[6],dominant=Math.max(loose,landWeight-loose)/landWeight;
      const sharp=ramp(sharpWeight/stoneWeight,.45,.8)*ramp(dominant,.62,.9);
      exposed+=sharp*(ramp(exposed,.25,.75)-exposed);
      landScale=(1-exposed)*255/landWeight;
    }
    if (!total) a[o]=255;
    for (let t=0;t<4;t++) if (total) {a[o+t]=Math.round(channels[t]*landScale);b[o+t]=Math.round(channels[t+4]*landScale);}
    v[r*size+k]=wt?Math.round(wet/wt):150;
    if (lie && ci>=0 && cj>=0 && ci<cols && cj<rows) turn[r*size+k]=lie[cj*cols+ci];
    if (stoneWeight) {
      const scale=exposed*255/stoneWeight;
      stone[o]=Math.round(red*scale);stone[o+1]=Math.round(green*scale);
      stone[o+2]=Math.round(blue*scale);stone[o+3]=Math.round(exposed*255);
    }
  }
  return {a,b,condition:v,lie:turn,stone,size};
}
