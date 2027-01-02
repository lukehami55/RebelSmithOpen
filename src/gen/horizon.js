// Distant country, rebuilt from the same evidence as the near field with fewer
// pieces: terrain under cover-class materials, streets as ribbons, buildings as
// blocks with palette finishes, and canopy points for far trees.
// Near ring patches are 1024 m; the far ring is 4096 m of terrain and massing.
import {groundOf,readFields} from './rural/read-field.js';
import {garageTop} from './garages/plan.js';
import {worshipSites} from './buildings/worship.js';
import {horizonTops,massesOf} from './buildings/parts-horizon.js';
import {standIns} from './buildings/stand-in.js';
import {TALL as HIGH} from './buildings/lot-line.js';
import {outlined,rooftop} from './buildings/far-outline.js';
import {unplanned,wallBytes} from './buildings/far-face.js';
import {extent,geoBounds,overlaps,toGeo,toWorld,wrapLongitude} from '../data/geography.js';
import {terrariumHeights} from '../data/terrarium.js';
import {basemap,imagerySampler,pseudoInfrared,widePhoto} from '../data/imagery.js';
import {UNKNOWN,agreedMosaic} from '../data/imagery-store.js';
import {loadVectors} from '../data/vectors.js';
import {selectBuildings} from '../data/building-footprints.js';
import {RANK} from '../data/net.js';
import {regionAt} from '../core/region.js';
import {hashPoint} from '../core/rng.js';
import {fixedOf} from '../core/fixed.js';
import {anchorOf,toAnchor,fromAnchor} from '../core/anchor.js';
import {lushField,readCover,weightMaps,CLASS} from './ground/cover.js';
import {createGrid,fillPolygon} from './ground/raster.js';
import {corridor,fromRing,polygonRegion} from './ground/clip.js';
import {samples} from '../core/line.js';
import {asphaltTone,farPavement} from './roads/pavement.js';
import {measured} from '../core/albedo.js';
import {concrete} from './ground/lots/finish.js';
import {farWalks} from './ground/foot-far.js';
import {homesIn,housingFor} from '../data/housing.js';
import {bridgeBox,bridgeLattice,farBridges} from './roads/far-bridges.js';
import {farTrees} from './vegetation/index.js';
import {kindOf} from './water/kinds.js';
import {FALLBACK} from './water/tone.js';
import {waterField} from './water/field.js';
import {farWater} from './water/far.js';
import {wetAt} from './water/around.js';
import {YARD_CONCRETE,farHard} from './ground/hard-far.js';
import {dropLots} from './ground/hillside.js';
import {rockCountry} from './rock/country.js';
import {readBody} from './water/bodies.js';
import {FINISHES,colourClass,courtFinish} from './recreation/palette.js';
import {createEvidence} from '../world/feature-evidence.js';
import {createGroundTone} from '../world/evidence-ground.js';

export const PATCH=[1024,4096];
const ZOOM=[16,14],STEP=[4,16],CELLS=[72,64],COVER=[256,256];
const HALF={motorway:8,trunk:7,primary:7,secondary:6.5,tertiary:5.4,residential:4.5,unclassified:4.2,service:3};

/** allow: the stated limit has passed, so a patch may be made without what did not answer. complete: nothing it reads was wanting, so it may
 *  be kept for the next visit (world/finished-tiles.js). nearly: only the crops of its fields were. again: made once more for the store, so
 *  the crops are waited for longer. plain: somebody waits for it: made of the mosaic, without the photograph and the tiles' own judgement of
 *  houses and yards, which would hold the first picture up. Kept like any other, so a place looks the same at every visit. */
export async function loadHorizon({level,px,pz,origin,allow=false,plain=false,again=false,facades=false},source,signal) {
  const size=PATCH[level],bounds=[px*size,pz*size,(px+1)*size,(pz+1)*size],rank=level?RANK.far:RANK.near,spare=value=>error=>{signal.throwIfAborted();if (!allow) throw error;return value;};
  let complete=!allow,cropless=false;
  const without=()=>{signal.throwIfAborted();complete=false;return null;};
  const n=65,coords=latticeOf(bounds,n,origin),geo=geoBounds(bounds,origin),context={signal,count(){},allow,rank,forGeo:geo};
  const imageSize=Math.round(size/STEP[level])*2;
  // Fields take the crop their tiles will give them; the far ring only says what the map and the picture do.
  const [heights,image,[vectors,crops],coarse]=await Promise.all([
    terrariumHeights(coords,level===0?14:12,signal),
    // The picture is evidence, never a reason for a void: settled once a visit (imagery-store.js), so a patch made again after the
    // service returns reads as the one that stood. The near ring reads the photograph its tiles read, and the mosaic only without it.
    (level===0 && !plain?widePhoto(bounds,origin,signal).catch(without):Promise.resolve(null)).then(photo=>photo ?? agreedMosaic(`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},horizon,${level},${px},${pz}`,()=>basemap(bounds,origin,imageSize,ZOOM[level],signal),signal).then(v=>v===UNKNOWN?without():v)).catch(spare(null)),
    // Crops are an extra: their failing is no reason to lose the map.
    level===0?loadVectors(source.map,bounds,bounds,origin,geo,{...context,whole:true}).then(async v=>[v,await source.crops.evidence({bounds,origin,vectors:v},signal,again).catch(()=>{signal.throwIfAborted();cropless=true;return null;})]).catch(spare([null,null])):far(source,geo,bounds,origin,context).then(v=>[v,null]),
    // The near field judges open ground by the same mosaic, so a lawn keeps its tone when its tile arrives.
    level===0?source.features.start(bounds,origin,signal).catch(spare(new Map())):new Map(),
  ]);
  const held=level===0 && vectors?await source.features.gather({vectors,padded:bounds,origin,started:coarse,signal,kinds:['water'],rank}).catch(spare({coarse,shapes:new Map()})):{coarse,shapes:new Map()};
  held.spans=level===0?await spansOver(vectors,bounds,origin,signal,source,without).catch(spare(null)):null;
  // The state names what its roads are made of (roads/pavement.js).
  if (level===0 && vectors?.roads.length) [held.housing]=await Promise.all([homesIn(housingFor(bounds,origin,signal),signal,{again:true}).catch(spare(null)),
    source.roadFacts?.stones(vectors.roads,origin,signal).catch(without)]);
  const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
  const region=regionAt(lat,lon,heights[(n*n-1)/2]);
  let fields=null;
  if (vectors && crops) {
    for (const [k,b] of crops.coarse) if (!held.coarse.has(k)) held.coarse.set(k,b);
    const survey={origin,bounds,vectors,region,horizon:true,cdl:crops.cdl,cropBoundaries:crops.boundaries,wholeFields:crops.whole,evidence:createEvidence({imagery:null,height:null,...held})};
    fields=groundOf(readFields(survey));
  }
  if (coarse.lost || held.lost || vectors?.errors?.length) complete=false;
  if (crops?.lost) cropless=true;
  return {...build(level,bounds,heights,n,image,imageSize,vectors,region,fields,held,origin,crops?.evergreen,plain,facades),pictured:Boolean(image),complete:complete && !cropless,nearly:complete && cropless};
}

/**
 * Ground heights and the blocks on it alone, of a near patch: all that says what hides what (world/sight.js), of three small sources and
 * long before the patch itself. {heights, blocks:[{tx,tz,solid}]}; orders work, and nothing is drawn or decided by it.
 */
export async function sketchHorizon({px,pz,origin},source,signal) {
  const size=PATCH[0],bounds=[px*size,pz*size,(px+1)*size,(pz+1)*size],context={signal,count(){},rank:RANK.near},geo=geoBounds(bounds,origin);
  const [heights,built,open]=await Promise.all([terrariumHeights(latticeOf(bounds,65,origin),14,signal),source.map.theme('buildings',geo,context),source.map.theme('open',geo,context)]);
  return {heights,blocks:blocks(selectBuildings(built.tiles,open.tiles,bounds,origin).buildings,heightsOver(heights,65,bounds),origin).map(({tx,tz,solid})=>({tx,tz,solid}))};
}
function latticeOf(bounds,n,origin) {
  const coords=new Float64Array(n*n*2),size=bounds[2]-bounds[0];
  for (let r=0;r<n;r++) for (let c=0;c<n;c++) {
    const [lat,lon]=toGeo(bounds[0]+size*c/(n-1),bounds[1]+size*r/(n-1),origin);
    coords[(r*n+c)*2]=wrapLongitude(lon);coords[(r*n+c)*2+1]=lat;
  }
  return coords;
}
/** Height between the points of an n by n lattice over bounds. */
const heightsOver=(heights,n,[w,north,e])=>(x,z)=>{
  const size=e-w,u=Math.min(n-1.001,Math.max(0,(x-w)/size*(n-1))),v=Math.min(n-1.001,Math.max(0,(z-north)/size*(n-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*n+i;
  return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+n]*(1-a)+heights[o+n+1]*a)*b;
};

// Bridges over the patch, with the heights under the whole of each.
async function spansOver(vectors,bounds,origin,signal,source=null,without=()=>signal.throwIfAborted()) {
  const found=bridgeBox(vectors,bounds);
  if (!found) return null;
  // The streets beneath take the widths and lane counts their tiles will give them (road facts), so a bridge's spans and bents are planned
  // alike near and far: without them a freeway reads a lane wider here and its rail bridge turned into a truss until its tile came.
  const under=vectors.roads.filter(r=>overlaps(r.box,found.box));
  if (source?.roadFacts && under.length) if ((await source.roadFacts.join(under,origin,signal)).includes('road facts')) without();
  const {points,over}=bridgeLattice(found),coords=new Float64Array(points.length);
  for (let k=0;k<points.length;k+=2) {const [lat,lon]=toGeo(points[k],points[k+1],origin);coords[k]=wrapLongitude(lon);coords[k+1]=lat;}
  return {found,far:over(await terrariumHeights(coords,14,signal))};
}

// The far ring needs only water and tall buildings.
async function far(source,geo,bounds,origin,context) {
  const [base]=await Promise.allSettled([source.map.theme('base',geo,context)]);
  if (base.status!=='fulfilled' && !context.allow) throw base.reason;
  const empty={water:[],woods:[],canopy:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  if (base.status!=='fulfilled') return empty;
  for (const tile of base.value.tiles) for (const [list,target] of [[tile.water,'water'],[tile.land,'woods'],[tile.land_cover,'canopy']]) for (const f of list ?? []) {
    if (f.type!==3 || target==='woods' && !/^(wood|forest)$/.test(f.tags.class) || target==='canopy' && f.tags.subtype!=='forest') continue;
    for (const p of f.geom) {
      const outer=p.outer.map(([a,b])=>toWorld(a,b,origin)),box=extent(outer);
      if (overlaps(box,bounds)) empty[target].push({outer,holes:p.holes.map(h=>h.map(([a,b])=>toWorld(a,b,origin))),box,kind:target});
    }
  }
  return empty;
}

const sampler=(image,size,bounds)=>{
  if (!image) return null;
  const cir=pseudoInfrared(image),[w,n,e,s]=bounds;
  const at=(data,x,z,out)=>{
    const i=Math.max(0,Math.min(size-1,Math.floor((x-w)/(e-w)*size))),j=Math.max(0,Math.min(size-1,Math.floor((z-n)/(s-n)*size))),o=(j*size+i)*4;
    for (let k=0;k<3;k++) out[k]=data[o+k];
    return out;
  };
  const t=[0,0,0];
  return {color:(x,z,out=[0,0,0])=>at(image,x,z,out),ndvi:(x,z)=>{const c=at(cir,x,z,t);return (c[0]-c[1])/(c[0]+c[1]+1);},nir:()=>null};
};

// The coarse mosaic read as a photograph without infrared.
const mosaic=color=>{
  const t=new Uint8ClampedArray(4),c=[0,0,0],ndvi=(x,z)=>{
    if (!color(x,z,c)) return null;
    t[0]=c[0];t[1]=c[1];t[2]=c[2];
    const q=pseudoInfrared(t);
    return (q[0]-q[1])/(q[0]+q[1]+1);
  };
  return {color,ndvi,nir:()=>null};
};

function build(level,bounds,heights,n,image,imageSize,vectors,region,ruralCrops,held,origin=null,evergreen=null,plain=false,facades=false) {
  const [w,nz]=bounds,heightAt=heightsOver(heights,n,bounds);
  const v=vectors ?? {water:[],woods:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  dropLots(v,heightAt);
  const taken=createGrid(bounds,STEP[level],Uint8Array),road=createGrid(bounds,STEP[level],Uint8Array);
  for (const p of v.water) fillPolygon(taken,[p.outer,...p.holes],1);
  const at=grid=>(x,z)=>{const i=Math.floor((x-w)/grid.step),j=Math.floor((z-nz)/grid.step);return i<0 || j<0 || i>=grid.cols || j>=grid.rows?0:grid.data[j*grid.cols+i];};
  for (const r of v.roads) if (HALF[r.cls]) fillPolygon(road,corridor(r.points,HALF[r.cls]).map(fromRing),1);
  const evidence=held.coarse.size?createEvidence({imagery:null,height:null,...held}):null,tile={plain,rawHeight:heightAt,imagery:Array.isArray(image)?imagerySampler(image):sampler(image,imageSize,bounds),vectors:v,region,ruralCrops,evidence,origin,evergreen};
  tile.housing=held.housing ?? null;
  // The tiles' own photograph is judged by its own figures, as the tiles judge it; the coarse mosaic, which has no infrared, by its.
  const photo=Array.isArray(image) && tile.imagery;
  if (photo || evidence) tile.groundTone=photo?createGroundTone(photo,{stride:4}):createGroundTone(mosaic(evidence.coarseColor),{stride:8});
  const cover=readCover(tile,bounds,STEP[level],{taken:at(taken),isRoad:at(road)});
  const wet=farWater(v.water,bounds,heightAt,{lon:region.lon,step:STEP[level],tone:bodyTone(evidence,held.around?.water ?? v.water)});
  // What lies under a sheet of water is never lawn.
  cover.grid.data.forEach((c,i)=>{if (!c && taken.data[i]) cover.grid.data[i]=CLASS.forest;});
  // The coarse picture seldom tells the dark needles of a far hill from its bare side, and few of the West's woods are drawn on the map: there
  // the land cover the satellites read says where trees stand.
  if (v.canopy?.length) {
    const crowned=createGrid(bounds,STEP[level],Uint8Array);
    for (const p of v.canopy) fillPolygon(crowned,[p.outer,...p.holes],1);
    cover.grid.data.forEach((c,i)=>{if (crowned.data[i] && !taken.data[i] && OPEN.has(c)) cover.grid.data[i]=CLASS.forest;});
  }
  const maps=weightMaps(cover,bounds,COVER[level]);
  const wooded=createGrid(bounds,8,Uint8Array),homes=createGrid(bounds,8,Uint8Array);
  if (level===0) {
    // Woods whose leaves the map names say so (canopyPoints).
    for (const p of v.woods) fillPolygon(wooded,[p.outer,...p.holes],LEAF[p.leafType] ?? 1);
    // Keep a surveyed windbreak through a coarse crop cell in the near ring.
    for (const row of v.treeRows ?? []) if (row.length>1) fillPolygon(wooded,corridor(row,4).map(fromRing),1);
    const about=(by,value)=>{for (const {box:[x0,z0,x1,z1]} of v.nearBuildings) fillPolygon(homes,[[[x0-by,z0-by],[x1+by,z0-by],[x1+by,z1+by],[x0-by,z1+by]]],value);};
    about(28,1);
    for (const p of v.farmland) fillPolygon(homes,[p.outer,...p.holes],1);
    // As far from a roof as the near trees count as planted (plan-trees.js managed).
    about(15,2);
    for (const b of v.nearBuildings) if (b.outer) fillPolygon(homes,[b.outer,...(b.holes ?? [])],3);
  }
  const crowns=level===0?canopyPoints(tile,bounds,at(taken),at(road),heightAt,at(wooded),at(homes)):null;
  // Forest reads as massing in the far ring.
  const relief=level===1?(x,z)=>{const i=Math.floor((x-w)/STEP[1]),j=Math.floor((z-nz)/STEP[1]),q=cover.grid.data[j*cover.grid.cols+i];return q===CLASS.forest && !taken.data[j*cover.grid.cols+i]?9:0;}:()=>0;
  // How high whatever stands there reaches, a quarter of a metre a step: the page has the sun cast its shade on the far ground (world/horizon.js).
  const tall=level===0?standing(bounds,v.buildings,crowns):null;
  const lots=createGrid(bounds,STEP[level],Uint8Array);
  for (const p of v.parking) fillPolygon(lots,[p.outer,...p.holes],1);
  const wetNow=at(taken),roadNow=at(road),lotNow=at(lots);
  tile.yards=evidence?shade=>farHard({imagery:photo || mosaic(evidence.coarseColor),rawHeight:heightAt,groundTone:tile.groundTone,vectors:v,region,evidence},bounds,{shade,fine:Boolean(photo),taken:(x,z)=>wetNow(x,z)?1:roadNow(x,z)?3:lotNow(x,z)?2:0}):null;
  // A house keeps its walls and its roof when its tile comes: the tile's planner says here what they are.
  // In haste only what stands tall is asked about: seen from afar, and few. Else a tower of stone would turn to glass when the finer patch comes.
  const some=plain?b=>(b.height || 0)>=HIGH:null;let looks=null;
  if (level===0 && (some?v.buildings.some(some):!plain && v.buildings.length)) try {looks=standIns(tile,bounds,heightAt,some);} catch (error) {console.warn('Far houses keep plain colours:',error);}
  const spans=held.spans?farBridges(v,bounds,held.spans.found,held.spans.far,heightAt,origin):null;
  // Triangles in order of the cell that hides them (a near tile for the near ring, a near-ring patch for the far one): the page draws only
  // the cells still open, not fragments the shader would throw away (world/horizon.js).
  const cell=level?PATCH[0]:TILE;
  return {level,bounds,bridges:spans?.parts ?? [],cover:withRock(packCover(maps,lushField(maps,PATCH[level]/COVER[level]),null,tall ?? new Uint8Array(COVER[level]**2)),rockCountry({height:heightAt,color:evidence?evidence.coarseColor:tile.imagery?.color,origin},bounds,COVER[level])),terrain:byCell(terrain(level,bounds,heightAt,relief,wet.sink),cell),ribbons:byCell(ribbons(v,bounds,heightAt,tile,spans?.decks),cell),
    water:byCell(wet.sheet,cell),blocks:blocks(v.buildings,heightAt,origin,v.places,looks,facades?Math.hypot((w+bounds[2])/2,(nz+bounds[3])/2)<OUTLINED?2:1:0,region),trees:crowns?farTrees(crowns,region,origin):[]};
}

const TILE=256,OPEN=new Set([CLASS.lawn,CLASS.dry,CLASS.rough,CLASS.soil,CLASS.gravel]);
/** part {position, index}: the index reordered, triangles wholly inside one cell (size m, edges included) together; part.cells =
 *  [cx, cz, start, count, ...] in index units after the first part.mixed indices, which span cells and are always drawn. */
export function byCell(part,size) {
  if (!part?.index?.length) return part;
  const {position:P,index:I}=part,n=I.length/3,key=new Float64Array(n),order=new Uint32Array(n),e=.01;
  for (let t=0;t<n;t++) {
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (let k=0;k<3;k++) {const v=I[t*3+k],x=P[v*3],z=P[v*3+2];if (x<x0) x0=x;if (x>x1) x1=x;if (z<z0) z0=z;if (z>z1) z1=z;}
    const cx=Math.floor((x0+x1)/2/size),cz=Math.floor((z0+z1)/2/size);
    const whole=x0>=cx*size-e && x1<=(cx+1)*size+e && z0>=cz*size-e && z1<=(cz+1)*size+e;
    // Mixed first (-Infinity), then by cell.
    key[t]=whole?(cz+5e5)*1e6+(cx+5e5):-Infinity;order[t]=t;
  }
  order.sort((a,b)=>key[a]-key[b] || a-b);
  const out=new (I.constructor)(I.length),cells=[];
  let mixed=0,last=null;
  order.forEach((t,j)=>{
    out.set(I.subarray(t*3,t*3+3),j*3);
    const k=key[t];
    if (k===-Infinity) {mixed+=3;return;}
    if (k!==last) {last=k;cells.push(Math.round(k%1e6)-5e5,Math.floor(k/1e6)-5e5,j*3,0);}
    cells[cells.length-1]+=3;
  });
  return {...part,index:out,mixed,cells:new Int32Array(cells)};
}

export function packCover({a,b,condition,lie=null,size},age=null,open=null,shore=null) {
  const out=new Uint8Array(size*size*4*3);
  out.set(a,0);out.set(b,size*size*4);
  for (let i=0;i<size*size;i++) {const o=size*size*8+i*4;out[o]=condition[i];out[o+1]=lie && b[i*4+3]>100?lie[i]:age?age[i]:120;out[o+2]=open?open[i]:255;out[o+3]=shore?shore[i]:255;}
  return {data:out,size};
}

/** Trees and houses from above, COVER[0] cells a side: heights in quarters of a metre. */
export function standing(bounds,buildings,crowns) {
  const n=COVER[0],[w,z0,e]=bounds,cell=(e-w)/n,grid=createGrid(bounds,cell,Uint8Array),{data}=grid;
  for (const b of buildings) fillPolygon(grid,[b.outer,...(b.holes ?? [])],Math.min(255,Math.max(12,(b.height || 5)*4)));
  for (const p of [...(crowns ?? []),...(crowns?.close ?? [])]) {
    const top=Math.min(100,(p.radius*2.2+2)*4),r=p.radius+.6,x=(p.x-w)/cell-.5,z=(p.z-z0)/cell-.5,R=r/cell;
    for (let j=Math.max(0,Math.ceil(z-R));j<=Math.min(n-1,z+R);j++) for (let i=Math.max(0,Math.ceil(x-R));i<=Math.min(n-1,x+R);i++) {
      const q=((i-x)**2+(j-z)**2)/(R*R);
      if (q<1 && data[j*n+i]<top) data[j*n+i]=Math.max(data[j*n+i],top*Math.sqrt(1-q*.6));
    }
  }
  return data;
}

/** One more layer, where the patch has any ground in its rock's colour. */
function withRock(cover,rock) {
  if (!rock) return cover;
  const data=new Uint8Array(cover.data.length+rock.length);
  data.set(cover.data);data.set(rock,cover.data.length);
  return {...cover,data};
}

export function terrain(level,bounds,heightAt,relief,sink) {
  const cells=CELLS[level],side=cells+1,size=PATCH[level],[w,n]=bounds,position=[],index=[],normal=[],e=size/cells;
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const x=w+size*c/cells,z=n+size*r/cells,edge=r===0 || c===0 || r===cells || c===cells;
    position.push(x,sink(x,z,heightAt(x,z)+(edge?0:relief(x,z)),e*1.05),z);
  }
  for (let r=0;r<cells;r++) for (let c=0;c<cells;c++) {const a=r*side+c,b=a+1,d=a+side,e=d+1;if ((r+c)%2) index.push(a,d,b,b,d,e);else index.push(a,d,e,a,e,b);}
  // Slopes of the ground alone: a skirt folded into them would darken every patch's edge.
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const at=(j,i)=>position[(Math.min(cells,Math.max(0,j))*side+Math.min(cells,Math.max(0,i)))*3+1],wide=c===0 || c===cells?e:2*e,deep=r===0 || r===cells?e:2*e;
    const gx=(at(r,c+1)-at(r,c-1))/wide,gz=(at(r+1,c)-at(r-1,c))/deep,k=127/Math.hypot(gx,1,gz);
    normal.push(Math.round(-gx*k),Math.round(k),Math.round(-gz*k),0);
  }
  // Every cell that is hidden by itself closes itself downwards on all four sides. Where one is hidden, the ground beside it often starts
  // higher than the finished tile ends, and on a slope that goes on up nothing but sky lay behind the opening. The walls stand a hair
  // inside their own cell, so that they go with it. They reach below any quarry or gorge the finished tile knows and the coarse heights
  // do not; everywhere else that is under the ground. Where such a wall does stand open it is the side of the pit: the shorter slope at
  // its foot tells the page how deep below its edge each point lies (WALL in world/horizon.js).
  const per=cells*(level?PATCH[0]:TILE)/size,inset=.05,deep=300;
  for (let R=0;R<cells;R+=per) for (let C=0;C<cells;C+=per) for (const [r0,c0,dr,dc] of [[R,C,0,1],[R,C+per,1,0],[R+per,C+per,0,-1],[R+per,C,-1,0]]) {
    // Clockwise about the cell: inwards is to the right.
    const first=position.length/3;
    for (let i=0;i<=per;i++) {
      const v=(r0+dr*i)*side+c0+dc*i,x=position[v*3]-dr*inset,z=position[v*3+2]+dc*inset;
      for (const drop of [0,deep]) {position.push(x,position[v*3+1]-drop,z);normal.push(...normal.slice(v*4,v*4+4).map(q=>drop?Math.round(q*.2):q));}
      if (i) {const a=first+i*2-2;index.push(a,a+2,a+1,a+2,a+3,a+1);}
    }
  }
  return {position:new Float32Array(position),index:new Uint32Array(index),normal:new Int8Array(normal)};
}

// Kinds of ground in the distant strips, told apart by how red they are (render/ground-materials.js farToned).
const GRAVEL=[.22,.205,.18],EARTH=[.2,.15,.1];
// Streets, lots and courts as flat strips in the colours the near field gives them.
function ribbons(v,[w,n,e,s],heightAt,tile,decks=null) {
  const position=[],shade=[],index=[],{evidence,groundTone}=tile,q={},q3=[0,0,0],middle=list=>list.sort((a,b)=>a-b)[list.length>>1];
  const inside=(x,z)=>x>=w && x<e && z>=n && z<s,ramp=t=>{t=Math.max(0,Math.min(1,(t-.1)/.8));return t*t*(3-2*t);};
  // The same scale the pavement shader uses (render/ground-materials.js).
  const worn=(l,lo,hi)=>{const t=lo+(hi-lo)*ramp(Math.max(.1,Math.min(.9,(l-72)/100)));return [t,t*.982,t*.95];};
  const [low,high,lots]=measured('road')?[asphaltTone(.39),asphaltTone(.62),[asphaltTone(.14),asphaltTone(.86)]]:[.1,.185,[.1,.195]],street=(x,z)=>groundTone?worn(groundTone(x,z,q).pave,low,high):[.085,.084,.081],put=(x,y,z,c)=>{position.push(x,y,z);shade.push(c[0],c[1],c[2]);};
  for (const r of v.roads) {
    const half=HALF[r.cls];
    if (!half || r.service==='driveway' || r.bridge && decks) continue;
    const list=samples(r.points,14),seen=[];
    // One tone a street, read along it as the near field does.
    if (evidence && r.cls!=='service') for (const p of list) if (evidence.coarseColor(p.x,p.z,q3) && Math.max(...q3)-Math.min(...q3)<Math.max(...q3)*.2) {const l=q3[0]*.3+q3[1]*.59+q3[2]*.11;if (l>55) seen.push(l);}
    const own=seen.length>5?farPavement(tile.housing,r,middle(seen),seen[Math.floor(seen.length*.8)]-seen[Math.floor(seen.length*.2)]):null,first=list[0],last=list.at(-1),span=last.s-first.s || 1;
    // A bridge runs from bank to bank, not along what it crosses.
    const deck=r.bridge?(h0=>(h1=>p=>h0+(h1-h0)*(p.s-first.s)/span+.9)(heightAt(last.x,last.z)))(heightAt(first.x,first.z)):null;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (!inside((a.x+b.x)/2,(a.z+b.z)/2)) continue;
      const o=position.length/3;
      for (const p of [a,b]) {const c=own ?? street(p.x,p.z);for (const t of [-half,half]) {const x=p.x-p.dz*t,z=p.z+p.dx*t;put(x,deck?deck(p):heightAt(x,z)+.5,z,c);}}
      index.push(o,o+1,o+2,o+1,o+3,o+2);
    }
  }
  // The walks and squares of a campus, a hospital or a park are there from afar as well.
  for (const {points:list,half,ring,tone} of evidence?farWalks(v,[w,n,e,s]):[]) {
    if (ring) {fan(ring,tone,.47);continue;}
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],o=position.length/3;
      if (!inside((a.x+b.x)/2,(a.z+b.z)/2)) continue;
      for (const p of [a,b]) for (const t of [-half,half]) {const x=p.x-p.dz*t,z=p.z+p.dx*t;put(x,heightAt(x,z)+.48,z,tone);}
      index.push(o,o+1,o+2,o+1,o+3,o+2);
    }
  }
  // Decks lie where the near tiles will lay them.
  for (const {half,list,rail,foot} of decks ?? []) for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],o=position.length/3;
    if (!inside((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    for (const p of [a,b]) {const c=rail?[.1,.096,.09]:foot?[.3,.29,.27]:street(p.x,p.z);for (const t of [-half,half]) put(p.x-p.dz*t,p.y+.02,p.z+p.dx*t,c);}
    index.push(o,o+1,o+2,o+1,o+3,o+2);
  }
  for (const p of v.parking) {
    if (p.holes.length || p.outer.length>40) continue;
    // What it is laid with by the tile's own rule (ground/lots/finish.js); the page gives gravel and earth the region's colours.
    const loose=/^(gravel|fine_gravel|compacted|pebblestone|unpaved)$/.test(p.surface ?? '')?GRAVEL:/^(ground|dirt|earth|mud|sand)$/.test(p.surface ?? '')?EARTH:!tile.plain && evidence && concrete(p,evidence,tile)?YARD_CONCRETE:null;
    const list=loose?[]:(evidence?.samples(p) ?? []).filter(c=>c.l>50).map(c=>c.l),tone=loose ?? (list.length>8?worn(middle(list),...lots):street(p.outer[0][0],p.outer[0][1]));
    for (const ring of polygonRegion([p])) fan(ring.map(k=>[k.X/1000,k.Y/1000]),tone);
  }
  for (const p of v.pitches ?? []) {
    if (p.outer.length>12 || !/tennis|pickleball|basketball|netball|volleyball|multi/.test(p.sport ?? '') || /beach/.test(p.sport)) continue;
    const look=evidence?.polygon(p);
    if (look) fan(p.outer,FINISHES[courtFinish(colourClass(look.rgb),look.light.p50)].rgb,.55);
  }
  const yards=tile.yards?.(street);
  if (yards) {
    const o=position.length/3;
    yards.rgb.forEach((c,k)=>{const x=yards.points[k*2],z=yards.points[k*2+1];put(x,heightAt(x,z)+.4,z,c);});
    for (const i of yards.index) index.push(o+i);
  }
  function fan(ring,tone,lift=.45) {
    let cx=0,cz=0;
    for (const [x,z] of ring) {cx+=x;cz+=z;}
    cx/=ring.length;cz/=ring.length;
    if (!inside(cx,cz)) return;
    const o=position.length/3;
    put(cx,heightAt(cx,cz)+lift,cz,tone);
    for (const [x,z] of ring) put(x,heightAt(x,z)+lift,z,tone);
    for (let i=0;i<ring.length;i++) index.push(o,o+1+(i+1)%ring.length,o+1+i);
  }
  return {position:new Float32Array(position),shade:new Float32Array(shade),index:new Uint32Array(index)};
}

// Each body in its own colour where the whole of it was read, else in the field the near tiles use; the far ring in its kind's.
function bodyTone(evidence,around) {
  const bodies=new Map(),wet=evidence && wetAt(around),field=evidence && waterField(evidence.coarseColor,wet);
  return (p,x,z,out)=>{
    if (!bodies.has(p)) bodies.set(p,evidence?readBody(evidence,p):null);
    const body=bodies.get(p);
    if (body?.tone) {out[0]=body.tone[0];out[1]=body.tone[1];}
    else if (field) field(x,z,kindOf(p),out);
    else {const f=FALLBACK[kindOf(p)] ?? FALLBACK.lake;out[0]=f[0];out[1]=f[1];}
    out[2]=(body?.algae.amount ?? 0)*60;
  };
}

const WALLS=[[.42,.39,.34],[.5,.48,.44],[.3,.2,.15],[.36,.35,.34],[.28,.3,.32],[.46,.4,.31]],ROOFS=[[.075,.07,.066],[.11,.1,.095],[.13,.1,.08],[.06,.062,.066]],FLAT=[[.42,.41,.39],[.2,.2,.2],[.3,.29,.27]];
/** Metres about the middle of the place within which the far houses have their own outlines. */
const OUTLINED=1500;
/** What is tall is concrete, stone and metal; the browns and brick are for what is low. */
const TALL=[WALLS[0],WALLS[1],WALLS[3],WALLS[4]];
// One part per 256 m tile, flat shaded, so whole tiles can be skipped. looks: building id -> its walls and roof (buildings/stand-in.js).
// facades 1: every wall says where on it a point lies ({face}: along it, below its top, its breadth and height, decimetres), so that the page can
// draw its windows (world/horizon.js); 2: and larger buildings stand on their own outline, with what stands on their roofs. Without: the walls of large
// buildings say how they are opened ({bays}: far-face.js), from the plan of their tile (looks) or, where nobody has planned, from the same draw.
export function blocks(buildings,heightAt,origin=null,places=[],looks=null,facades=0,region=null) {
  const parts=new Map(),sites=worshipSites(buildings,places);
  for (const building of buildings) for (const b of massesOf(building)) {
    const worship=b.at?null:sites.get(building),look=looks?.get(building.id),top=b.at?undefined:look?.top;
    if (b.area<45 || b.minHeight>2) continue;
    let best=0,ax=1,az=0;
    b.outer.forEach(([x,z],i)=>{const [p,q]=b.outer[(i+1)%b.outer.length],l=Math.hypot(p-x,q-z);if (l>best) {best=l;ax=(p-x)/l;az=(q-z)/l;}});
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of b.outer) {const u=x*ax+z*az,q=-x*az+z*ax;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,q);v1=Math.max(v1,q);}
    const f=Math.sqrt(Math.max(.55,Math.min(1,b.area/((u1-u0)*(v1-v0))))),cu=(u0+u1)/2,cv=(v0+v1)/2;
    let hu=(u1-u0)/2*f,hv=(v1-v0)/2*f;
    const cx=cu*ax-cv*az,cz=cu*az+cv*ax,tx=Math.floor((b.box[0]+b.box[2])/512),tz=Math.floor((b.box[1]+b.box[3])/512),key=`${tx},${tz}`;
    if (!parts.has(key)) parts.set(key,{tx,tz,position:[],normal:[],color:[],solid:[],...(facades?{face:[]}:{bays:[]})});
    const {position,normal,color,face:lie,bays}=parts.get(key),y=heightAt(cx,cz),seed=hashPoint(...fixedOf(...(b.at ?? [cx,cz]),origin),3),house=!worship && look && top!==undefined?Boolean(top):worship?['cross','spire','none'].includes(worship.top) && b.area<=2200 && b.roofShape!=='flat' && !b.holes?.length:
      b.area<420 && (b.height || 5)<10 && !b.foot;
    const h=worship?(house?Math.max(4.2,Math.min(8,(b.height || 7)*.62)):Math.max(5,Math.min(20,b.height || 7))):Math.max(house?2.8:4,Math.min(320,(b.kind==='parking' && b.area>1200?garageTop(b)+Math.min(...b.outer.map(([x,z])=>heightAt(x,z)))-y:!worship && top?top.eave+.2:(b.height || 5.4)-(house?1.6:0)))),guess=facades || house || worship || look?null:unplanned(b,region),open=worship || house && h<14?null:look?look.face:guess?.face,wall=look?.wall ?? guess?.wall ?? (facades && (b.height || 0)>26?TALL[seed%TALL.length]:WALLS[seed%WALLS.length]),roof=look?.roof ?? (house?ROOFS[(seed>>>4)%ROOFS.length]:FLAT[(seed>>>4)%FLAT.length]);
    const at=(s,t,up)=>[cx+s*hu*ax-t*hv*az,y+up,cz+s*hu*az+t*hv*ax];
    // What is drawn can be run into: cx,cz, axis, half sizes, foot and top.
    parts.get(key).solid.push(cx,cz,ax,az,hu,hv,y+(b.foot || -2),y+h);
    // Opaque colour's spare alpha byte distinguishes home and office hours.
    const home=house || /^(residential|apartments|house|detached)$/.test(b.kind);
    // wall: its height; the corners of a wall go up its near side and down its far one.
    const face=(list,c,wall=0)=>{
      const [p,q,r]=list,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const k=127/(Math.hypot(nx,ny,nz) || 1);
      nx=Math.round(nx*k);ny=Math.round(ny*k);nz=Math.round(nz*k);
      for (let i=2;i<list.length;i++) for (const v of [list[0],list[i-1],list[i]]) {position.push(v[0],v[1],v[2]);normal.push(nx,ny,nz,0);color.push(c[0]*255,c[1]*255,c[2]*255,home?128:255);}
      if (bays) {
        const four=wall && open?wallBytes(open,Math.hypot(list[3][0]-p[0],list[3][2]-p[2]),wall,h):null;
        for (let i=2;i<list.length;i++) for (const k of [0,i-1,i]) if (four) bays.push(...four[k]);else bays.push(0,0,0,0);
      }
      if (!lie) return;
      const broad=wall?Math.round(Math.hypot(list[3][0]-p[0],list[3][2]-p[2])*10):0,high=Math.round(wall*10),four=[[0,high],[0,0],[broad,0],[broad,high]];
      for (let i=2;i<list.length;i++) for (const k of [0,i-1,i]) if (wall) lie.push(...four[k],broad,high);else lie.push(0,0,0,0);
    };
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]],foot=b.foot || -2;
    const own=facades===2 && !house && !worship && b.area>160?outlined(b):null;
    if (own) {
      for (const [[ax,az],[bx,bz]] of own.walls) face([[ax,y+foot,az],[ax,y+h,az],[bx,y+h,bz],[bx,y+foot,bz]],wall,h-foot);
      for (const t of own.roof) face(t.map(([x,z])=>[x,y+h,z]),roof);
      for (const q of rooftop(b,own,h,seed)) {
        const on=(s,t,up)=>[q.x+s*q.u*ax-t*q.v*az,y+h+up,q.z+s*q.u*az+t*q.v*ax];
        ring.forEach(([s,t],i)=>{const [m,n]=ring[(i+1)%4];face([on(s,t,-.1),on(s,t,q.h),on(m,n,q.h),on(m,n,-.1)],q.tone ?? wall);});
        face([on(-1,1,q.h),on(1,1,q.h),on(1,-1,q.h),on(-1,-1,q.h)],q.tone ?? roof);
      }
      continue;
    }
    ring.forEach(([s,t],i)=>{const [p,q]=ring[(i+1)%4];face([at(s,t,foot),at(s,t,h),at(p,q,h),at(p,q,foot)],wall,h-foot);});
    if (house) {
      // The ridge runs as the plan has it, else along the house; a hipped roof draws it in at both ends.
      const long=top?Math.abs(top.ridge[0]*ax+top.ridge[1]*az)>.707:hu>=hv,half=long?hv:hu,run=long?hu:hv,ridge=h+(worship?Math.min(7,half*.95):top?Math.min(8,half*top.slope):Math.min(hu,hv)*.62);
      const end=top?.hip?Math.max(.03,1-half/run):1,on=(p,q,up)=>long?at(p,q,up):at(-q,p,up),gable=top?.hip?roof:wall;
      face([on(-1,-1,h),on(-end,0,ridge),on(end,0,ridge),on(1,-1,h)],roof);face([on(1,1,h),on(end,0,ridge),on(-end,0,ridge),on(-1,1,h)],roof);
      face([on(-1,1,h),on(-end,0,ridge),on(-1,-1,h)],gable);face([on(1,-1,h),on(end,0,ridge),on(1,1,h)],gable);
    } else face([at(-1,1,h),at(1,1,h),at(1,-1,h),at(-1,-1,h)],roof);
    if (worship) horizonTops(face,building,worship.top,y,h,house?Math.min(7,Math.min(hu,hv)*.95):0);
  }
  return [...parts.values()].map(p=>({tx:p.tx,tz:p.tz,position:new Float32Array(p.position),normal:new Int8Array(p.normal),color:Uint8Array.from(p.color,Math.round),solid:new Float32Array(p.solid),...(p.face?{face:new Int16Array(p.face)}:{}),...(p.bays?.some(Boolean)?{bays:Uint8Array.from(p.bays)}:{})}));
}

const LEAF={broadleaved:2,needleleaved:3};
// Tree positions where the picture shows crowns.
export function canopyPoints(tile,[w,n,e,s],taken,road,heightAt,woods,homes) {
  const out=[],im=tile.imagery,photo=im?.blocks && tile.groundTone,f={};
  if (!im) return out;
  const crops=tile.ruralCrops?.length?createGrid([w,n,e,s],8,Uint8Array):null;
  const freeways=tile.vectors?.roads?.filter(r=>/^(motorway|trunk)$/.test(r.cls) && !r.bridge && !r.tunnel) ?? [];
  const margins=freeways.length?createGrid([w,n,e,s],8,Uint8Array):null;
  for (const r of freeways) fillPolygon(margins,corridor(r.points,50).map(fromRing),1);
  if (crops) for (const {shape,crop} of tile.ruralCrops) if (crop!=='orchard') fillPolygon(crops,[shape.outer,...(shape.holes ?? [])],1);
  const c=[0,0,0],d=[0,0,0],spacing=8.5,lum=[];
  const rough=(x,z,l)=>{let s=0;for (const [a,b] of [[4,0],[-4,0],[0,4],[0,-4]]) {im.color(x+a,z+b,d);s+=Math.abs(d[0]*.3+d[1]*.59+d[2]*.11-l);}return s/4/Math.max(40,l);};
  for (let z=n+6;z<s;z+=24) for (let x=w+6;x<e;x+=24) {im.color(x,z,c);lum.push(c[0]*.3+c[1]*.59+c[2]*.11);}
  lum.sort((a,b)=>a-b);
  const bright=lum[Math.floor(lum.length*.6)] || 120;
  // On the tiles' photograph: does a crown of the finished tile stand here (0..1)? Leafier, darker than the lawns round it and rougher, but bright
  // in infrared, which shade is not. Fitted to 8 500 points of four towns; each town told by the other three is right for 75 to 91 of 100.
  const crown=(x,z,v,l)=>{
    photo(x,z,f);
    const t=l/f.lawn,s=2.41*v/f.full-5.7*t+3.35*Math.min(.8,t)+3.66*(im.nir(x,z) ?? 0)/f.bright+2.64*Math.min(.4,rough(x,z,l))+.86*Math.max(-.2,Math.min(.4,v-f.floor))-2.85;
    return 1/(1+Math.exp(-s));
  };
  const a=anchorOf(tile.origin),[u0,v0]=toAnchor(w,n,a),[u1,v1]=toAnchor(e,s,a);
  for (let v=Math.floor(v0/spacing)*spacing;v<v1;v+=spacing) for (let u=Math.floor(u0/spacing)*spacing;u<u1;u+=spacing) {
    const h=hashPoint(u,v,11),[px,pz]=fromAnchor(u+(h%100)/100*spacing,v+((h>>>8)%100)/100*spacing,a);
    if (px<w || pz<n) continue;
    if (px>=e || pz>=s || taken(px,pz) || road(px,pz)) continue;
    // (Not `v`: that is the row of the loop, and a second one here threw for every patch that had a picture.)
    const green=im.ndvi(px,pz);
    im.color(px,pz,c);
    const l=c[0]*.3+c[1]*.59+c[2]*.11,wood=woods(px,pz);
    if (!wood && crops?.data[Math.floor((pz-n)/8)*crops.cols+Math.floor((px-w)/8)]) continue;
    // The small, bright speckles of a cut verge or a dry wash do not
    // regain full-size crowns as soon as the near tile leaves.
    if (!wood && margins?.data[Math.floor((pz-n)/8)*margins.cols+Math.floor((px-w)/8)] &&
        l>bright*.71 && rough(px,pz,l)<.14) continue;
    if (!wood && tile.region?.arid && green<.16 && l>bright*.6) continue;
    // A wood is crowns from edge to edge, the bright ones too; unmapped it is rough where a field is smooth. Fewer, broader crowns close it.
    const sure=photo?crown(px,pz,green,l):0,open=photo?sure<.5:green<.1 || l>bright*.86;
    const closed=wood?photo?sure>.25:green>-.02:(photo?!open:green>.12 && l>bright*.5 && l<bright*1.3) && !homes(px,pz) && rough(px,pz,l)>.085;
    // On a roof lie its own dirt and shade, not trees.
    if (homes(px,pz)===3) continue;
    if (closed?(h>>>17)%100>44:open) {
      // The crowns that a wood is drawn without still shade its floor.
      if (closed) (out.close ??= []).push({x:px,z:pz,radius:4.6});
      continue;
    }
    // Evergreens are as common in a far wood as in the near one that takes its place: what the land cover says, else the region's share.
    // This picture is too coarse to tell one crown's kind, and a guess of "hardly" would count as evidence against every conifer.
    const stand=wood===LEAF.needleleaved?1:wood===LEAF.broadleaved?0:homes(px,pz)===2?null:tile.evergreen?.(px,pz) ?? null;
    // Crowns as wide as the tiles' own: half of 1 300 between 3.3 and 5.8 m, one in ten over 7.
    out.push({x:px,y:heightAt(px,pz),z:pz,radius:photo?(closed?3.4:2.6)+(((h>>>5)%100)/100)**1.45*4.6:(closed?3.7:2.6)+((h>>>5)%100)/100*2.4,wooded:closed || (photo?sure>.8:green>.2) || stand!=null,stand});
  }
  return out;
}
