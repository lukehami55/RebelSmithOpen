// Distant country, rebuilt from the same evidence as the near field with fewer
// pieces: terrain under cover-class materials, streets as ribbons, buildings as
// blocks with palette finishes, and canopy points for far trees.
// Near ring patches are 1024 m; the far ring is 4096 m of terrain and massing.
import {groundOf,readFields} from './rural/read-field.js';
import {triangles} from './buildings/parts-roof.js';
import {area} from './buildings/poly.js';
import {cityMasses,lowHouses} from './buildings/city-masses.js';
import {garageTop} from './garages/plan.js';
import {worshipSites} from './buildings/worship.js';
import {horizonTops,massesOf} from './buildings/parts-horizon.js';
import {extent,geoBounds,overlaps,toGeo,toWorld,wrapLongitude} from '../data/geography.js';
import {terrariumHeights} from '../data/terrarium.js';
import {basemap,pseudoInfrared} from '../data/imagery.js';
import {agreedMosaic} from '../data/imagery-store.js';
import {loadVectors} from '../data/vectors.js';
import {RANK} from '../data/net.js';
import {regionAt} from '../core/region.js';
import {hashPoint} from '../core/rng.js';
import {fixedOf} from '../core/fixed.js';
import {anchorOf,toAnchor,fromAnchor} from '../core/anchor.js';
import {readCover,weightMaps,CLASS} from './ground/cover.js';
import {createGrid,fillPolygon} from './ground/raster.js';
import {corridor,fromRing,polygonRegion} from './ground/clip.js';
import {samples} from '../core/line.js';
import {bridgeBox,bridgeLattice,farBridges} from './roads/far-bridges.js';
import {farTrees} from './vegetation/index.js';
import {kindOf} from './water/kinds.js';
import {FALLBACK} from './water/tone.js';
import {waterField} from './water/field.js';
import {farWater} from './water/far.js';
import {wetAt} from './water/around.js';
import {farHard} from './ground/hard-far.js';
import {readBody} from './water/bodies.js';
import {FINISHES,colourClass,courtFinish} from './recreation/palette.js';
import {createEvidence} from '../world/feature-evidence.js';
import {createGroundTone} from '../world/evidence-ground.js';

export const PATCH=[1024,4096];
const ZOOM=[16,14],STEP=[4,16],CELLS=[72,64],COVER=[256,256];
const HALF={motorway:8,trunk:7,primary:7,secondary:6.5,tertiary:5.4,residential:4.5,unclassified:4.2,service:3};

/** allow: the stated limit has passed, so a patch may be made without what did not answer. */
export async function loadHorizon({level,px,pz,origin,allow=false,layer,ground},source,signal) {
  const size=PATCH[level],bounds=[px*size,pz*size,(px+1)*size,(pz+1)*size],context={signal,count(){},allow,rank:level?RANK.far:RANK.near},spare=value=>error=>{signal.throwIfAborted();if (!allow) throw error;return value;};
  const n=65,geo=geoBounds(bounds,origin);
  // Optional scenery runs as its own job, using the installed terrain. Neither
  // an unavailable map nor a slow skyline may hold up the ground underneath.
  if (layer) {
    const heightAt=sampleHeight(bounds,size,ground,n);
    if (layer==='houses') return {layer,houses:await lowHouses(source.map,geo,bounds,origin,context,heightAt)};
    const city=await cityMasses(source.map,geo,bounds,origin,context);
    return {layer,blocks:blocks(city,heightAt,origin)};
  }
  const coords=new Float64Array(n*n*2);
  for (let r=0;r<n;r++) for (let c=0;c<n;c++) {
    const [lat,lon]=toGeo(bounds[0]+size*c/(n-1),bounds[1]+size*r/(n-1),origin);
    coords[(r*n+c)*2]=wrapLongitude(lon);coords[(r*n+c)*2+1]=lat;
  }
  const imageSize=Math.round(size/STEP[level])*2;
  // Fields take the crop their tiles will give them; the far ring only says what the map and the picture do.
  const [heights,image,[vectors,crops],coarse]=await Promise.all([
    terrariumHeights(coords,level===0?14:12,signal),
    // The picture is evidence, never a reason for a void: settled once a visit (imagery-store.js), so a patch made again after the
    // service returns reads as the one that stood.
    agreedMosaic(`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},horizon,${level},${px},${pz}`,()=>basemap(bounds,origin,imageSize,ZOOM[level],signal),signal).catch(spare(null)),
    // Crops are an extra: their failing is no reason to lose the map.
    level===0?loadVectors(source.map,bounds,bounds,origin,geo,{...context,whole:true}).then(async v=>[v,await source.crops.evidence({bounds,origin,vectors:v},signal).catch(()=>{signal.throwIfAborted();return null;})]).catch(spare([null,null])):far(source,bounds,origin,context).then(v=>[v,null]),
    // The near field judges open ground by the same mosaic, so a lawn keeps its tone when its tile arrives.
    level===0?source.features.start(bounds,origin,signal).catch(spare(new Map())):new Map(),
  ]);
  const held=level===0 && vectors?await source.features.gather({vectors,padded:bounds,origin,started:coarse,signal,kinds:['water']}).catch(spare({coarse,shapes:new Map()})):{coarse,shapes:new Map()};
  held.spans=level===0?await spansOver(vectors,bounds,origin,signal,source).catch(spare(null)):null;
  const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
  const region=regionAt(lat,lon);
  let fields=null;
  if (vectors && crops) {
    for (const [k,b] of crops.coarse) if (!held.coarse.has(k)) held.coarse.set(k,b);
    const survey={origin,bounds,vectors,region,horizon:true,cdl:crops.cdl,cropBoundaries:crops.boundaries,wholeFields:crops.whole,evidence:createEvidence({imagery:null,height:null,...held})};
    fields=groundOf(readFields(survey));
  }
  return {...build(level,bounds,heights,n,image,imageSize,vectors,region,fields,held,origin),pictured:Boolean(image)};
}

// Bridges over the patch, with the heights under the whole of each.
async function spansOver(vectors,bounds,origin,signal,source=null) {
  const found=bridgeBox(vectors,bounds);
  if (!found) return null;
  // The streets beneath take the widths and lane counts their tiles will give them (road facts), so a bridge's spans and bents are planned
  // alike near and far: without them a freeway reads a lane wider here and its rail bridge turned into a truss until its tile came.
  const under=vectors.roads.filter(r=>overlaps(r.box,found.box));
  if (source?.roadFacts && under.length) await source.roadFacts.join(under,origin,signal).catch(()=>signal.throwIfAborted());
  const {points,over}=bridgeLattice(found),coords=new Float64Array(points.length);
  for (let k=0;k<points.length;k+=2) {const [lat,lon]=toGeo(points[k],points[k+1],origin);coords[k]=wrapLongitude(lon);coords[k+1]=lat;}
  return {found,far:over(await terrariumHeights(coords,14,signal))};
}

// The outer ring reads the same water classes; never collapse a river or an ocean into a pond.
async function far(source,bounds,origin,context) {
  const halo=geoBounds(bounds.map((v,i)=>v+(i<2?-8:8)),origin);
  const base=await source.map.theme('base',halo,context).catch(error=>{
    context.signal.throwIfAborted();
    if (!context.allow) throw error;
    return {tiles:[]};
  });
  const empty={water:[],woods:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  for (const tile of base.tiles) for (const [list,target] of [[tile.water,'water'],[tile.land,'woods'],[tile.land_use,'woods']]) for (const f of list ?? []) {
    if (f.type!==3 || target==='woods' && !/^(wood|forest)$/.test(f.tags.class)) continue;
    if (target==='water' && /wetland|swimming_pool/.test(f.tags.class)) continue;
    for (const p of f.geom) {
      const outer=p.outer.map(([a,b])=>toWorld(a,b,origin)),box=extent(outer);
      if (overlaps(box,bounds,8)) empty[target].push({outer,holes:p.holes.map(h=>h.map(([a,b])=>toWorld(a,b,origin))),box,kind:f.tags.class});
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

function sampleHeight([w,nz],size,heights,n) {
  return (x,z)=>{
    const u=Math.min(n-1.001,Math.max(0,(x-w)/size*(n-1))),v=Math.min(n-1.001,Math.max(0,(z-nz)/size*(n-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*n+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+n]*(1-a)+heights[o+n+1]*a)*b;
  };
}

function build(level,bounds,heights,n,image,imageSize,vectors,region,ruralCrops,held,origin=null) {
  const size=PATCH[level],[w,nz]=bounds;
  const heightAt=sampleHeight(bounds,size,heights,n);
  const v=vectors ?? {water:[],woods:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  const taken=createGrid(bounds,STEP[level],Uint8Array),road=createGrid(bounds,STEP[level],Uint8Array);
  for (const p of v.water) fillPolygon(taken,[p.outer,...p.holes],1);
  const at=grid=>(x,z)=>{const i=Math.floor((x-w)/grid.step),j=Math.floor((z-nz)/grid.step);return i<0 || j<0 || i>=grid.cols || j>=grid.rows?0:grid.data[j*grid.cols+i];};
  for (const r of v.roads) if (HALF[r.cls]) fillPolygon(road,corridor(r.points,HALF[r.cls]).map(fromRing),1);
  const evidence=held.coarse.size?createEvidence({imagery:null,height:null,...held}):null,tile={imagery:sampler(image,imageSize,bounds),vectors:v,region,ruralCrops,evidence,origin};
  if (evidence) tile.groundTone=createGroundTone(mosaic(evidence.coarseColor),{stride:8});
  const cover=readCover(tile,bounds,STEP[level],{taken:at(taken),isRoad:at(road)});
  const wet=farWater(v.water,bounds,heightAt,{lon:region.lon,step:STEP[level],tone:bodyTone(evidence,held.around?.water ?? v.water)});
  // What lies under a sheet of water is never lawn.
  cover.grid.data.forEach((c,i)=>{if (!c && taken.data[i]) cover.grid.data[i]=CLASS.forest;});
  const maps=weightMaps(cover,bounds,COVER[level]);
  const wooded=createGrid(bounds,8,Uint8Array),homes=createGrid(bounds,8,Uint8Array);
  if (level===0) {
    for (const p of v.woods) fillPolygon(wooded,[p.outer,...p.holes],1);
    // Keep a surveyed windbreak through a coarse crop cell in the near ring.
    for (const row of v.treeRows ?? []) if (row.length>1) fillPolygon(wooded,corridor(row,4).map(fromRing),1);
    for (const b of v.nearBuildings) {const [x0,z0,x1,z1]=b.box;fillPolygon(homes,[[[x0-28,z0-28],[x1+28,z0-28],[x1+28,z1+28],[x0-28,z1+28]]],1);}
    for (const p of v.farmland) fillPolygon(homes,[p.outer,...p.holes],1);
  }
  const crowns=level===0?canopyPoints(tile,bounds,at(taken),at(road),heightAt,at(wooded),at(homes)):null;
  // Forest reads as massing in the far ring.
  const relief=level===1?forestRelief(cover.grid,taken,v):()=>0;
  const lots=createGrid(bounds,STEP[level],Uint8Array);
  for (const p of v.parking) fillPolygon(lots,[p.outer,...p.holes],1);
  const wetNow=at(taken),roadNow=at(road),lotNow=at(lots);
  tile.yards=evidence?shade=>farHard({imagery:mosaic(evidence.coarseColor),groundTone:tile.groundTone,vectors:v,region,evidence},bounds,{shade,taken:(x,z)=>wetNow(x,z)?1:roadNow(x,z) || lotNow(x,z)?2:0}):null;
  const spans=held.spans?farBridges(v,bounds,held.spans.found,held.spans.far,heightAt,origin):null;
  // Triangles in order of the cell that hides them (a near tile for the near ring, a near-ring patch for the far one): the page draws only
  // the cells still open, not fragments the shader would throw away (world/horizon.js).
  const cell=level?PATCH[0]:TILE;
  // One shell supplies the arrival model, provisional collision and distant
  // rendering. Per-opening recipes belong only to the finished 256 m tile.
  const masses=blocks(v.buildings,heightAt,origin,v.places);
  return {level,bounds,bridges:spans?.parts ?? [],cover:packCover(maps),terrain:byCell(terrain(level,bounds,heightAt,relief,wet.sink),cell),ribbons:byCell(ribbons(v,bounds,heightAt,tile,spans?.decks),cell),
    water:byCell(wet.sheet,cell),blocks:masses,trees:crowns?farTrees(crowns,region,origin):[]};
}

const TILE=256;
/** part {position, index}: the index reordered, triangles wholly inside one cell (size m, edges included) together; part.cells =
 *  [cx, cz, start, count, ...] in index units after the first part.mixed indices, which span cells and are always drawn. */
export function byCell(part,size) {
  if (!part?.index?.length) return part;
  // A patch has thousands of triangles but usually just sixteen owners.
  // Count each owner, sort only the occupied cells, then scatter in input order.
  const {position:P,index:I}=part,n=I.length/3,owner=new Uint32Array(n),bins=new Map(),e=.01;
  let mixed=0;
  for (let t=0;t<n;t++) {
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (let k=0;k<3;k++) {const v=I[t*3+k],x=P[v*3],z=P[v*3+2];if (x<x0) x0=x;if (x>x1) x1=x;if (z<z0) z0=z;if (z>z1) z1=z;}
    const cx=Math.floor((x0+x1)/2/size),cz=Math.floor((z0+z1)/2/size);
    const whole=x0>=cx*size-e && x1<=(cx+1)*size+e && z0>=cz*size-e && z1<=(cz+1)*size+e;
    if (!whole) {mixed+=3;continue;}
    const key=cz*1e6+cx;
    let bin=bins.get(key);
    if (!bin) {
      bin={cx,cz,id:bins.size+1,count:0};
      bins.set(key,bin);
    }
    bin.count+=3;
    owner[t]=bin.id;
  }
  const out=new (I.constructor)(I.length),cells=[],next=new Uint32Array(bins.size+1);
  let start=mixed;
  for (const {cx,cz,id,count} of [...bins.values()].sort((a,b)=>a.cz-b.cz || a.cx-b.cx)) {
    cells.push(cx,cz,start,count);
    next[id]=start;
    start+=count;
  }
  for (let t=0;t<n;t++) {
    const id=owner[t],i=next[id],j=t*3;
    out[i]=I[j];out[i+1]=I[j+1];out[i+2]=I[j+2];
    next[id]+=3;
  }
  return {...part,index:out,mixed,cells:new Int32Array(cells)};
}

export function packCover({a,b,condition,lie=null,size},age=null,open=null,shore=null) {
  const out=new Uint8Array(size*size*4*3);
  out.set(a,0);out.set(b,size*size*4);
  for (let i=0;i<size*size;i++) {const o=size*size*8+i*4;out[o]=condition[i];out[o+1]=lie && b[i*4+3]>100?lie[i]:age?age[i]:120;out[o+2]=open?open[i]:255;out[o+3]=shore?shore[i]:255;}
  return {data:out,size};
}

// At a shared vertex both patches consult the same world cell, including on
// their east and south sides where indexing the local grid would wrap a row.
export function forestRelief(grid,taken,v) {
  const [w,n,e,s]=grid.bounds,woods=wetAt(v.woods),water=wetAt(v.water);
  return (x,z)=>{
    if (x===w || z===n || x===e || z===s) return woods(x,z) && !water(x,z)?9:0;
    const i=Math.floor((z-n)/grid.step)*grid.cols+Math.floor((x-w)/grid.step);
    return grid.data[i]===CLASS.forest && !taken.data[i]?9:0;
  };
}

function terrain(level,bounds,heightAt,relief,sink) {
  const cells=CELLS[level],side=cells+1,size=PATCH[level],[w,n]=bounds,position=[],index=[],normal=[],e=size/cells;
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const x=w+size*c/cells,z=n+size*r/cells;
    position.push(x,sink(x,z,heightAt(x,z)+relief(x,z),e*1.05),z);
  }
  for (let r=0;r<cells;r++) for (let c=0;c<cells;c++) {const a=r*side+c,b=a+1,d=a+side,e=d+1;if ((r+c)%2) index.push(a,d,b,b,d,e);else index.push(a,d,e,a,e,b);}
  // Slopes of the ground alone: a skirt folded into them would darken every patch's edge.
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const at=(j,i)=>position[(Math.min(cells,Math.max(0,j))*side+Math.min(cells,Math.max(0,i)))*3+1],wide=c===0 || c===cells?e:2*e,deep=r===0 || r===cells?e:2*e;
    const gx=(at(r,c+1)-at(r,c-1))/wide,gz=(at(r+1,c)-at(r-1,c))/deep,k=127/Math.hypot(gx,1,gz);
    normal.push(Math.round(-gx*k),Math.round(k),Math.round(-gz*k),0);
  }
  const rim=[];
  for (let c=0;c<side;c++) rim.push(c);
  for (let r=1;r<side;r++) rim.push(r*side+side-1);
  for (let c=side-2;c>=0;c--) rim.push((side-1)*side+c);
  for (let r=side-2;r>0;r--) rim.push(r*side);
  const base=side*side;
  rim.forEach(v=>{position.push(position[v*3],position[v*3+1]-(level?90:25),position[v*3+2]);normal.push(...normal.slice(v*4,v*4+4));});
  rim.forEach((v,i)=>{const j=(i+1)%rim.length;index.push(v,rim[j],base+i,rim[j],base+j,base+i);});
  return {position:new Float32Array(position),index:new Uint32Array(index),normal:new Int8Array(normal)};
}

// Streets, lots and courts as flat strips in the colours the near field gives them.
function ribbons(v,[w,n,e,s],heightAt,tile,decks=null) {
  const position=[],shade=[],index=[],{evidence,groundTone}=tile,q={},q3=[0,0,0],middle=list=>list.sort((a,b)=>a-b)[list.length>>1];
  const inside=(x,z)=>x>=w && x<e && z>=n && z<s,ramp=t=>{t=Math.max(0,Math.min(1,(t-.1)/.8));return t*t*(3-2*t);};
  // The same scale the pavement shader uses (render/ground-materials.js).
  const worn=(l,lo,hi)=>{const t=lo+(hi-lo)*ramp(Math.max(.1,Math.min(.9,(l-72)/100)));return [t,t*.982,t*.95];};
  const street=(x,z)=>groundTone?worn(groundTone(x,z,q).pave,.058,.2):[.085,.084,.081],put=(x,y,z,c)=>{position.push(x,y,z);shade.push(c[0],c[1],c[2]);};
  for (const r of v.roads) {
    const half=HALF[r.cls];
    if (!half || r.service==='driveway' || r.bridge && decks) continue;
    const list=samples(r.points,14),seen=[];
    // One tone a street, read along it as the near field does.
    if (evidence && r.cls!=='service') for (const p of list) if (evidence.coarseColor(p.x,p.z,q3) && Math.max(...q3)-Math.min(...q3)<Math.max(...q3)*.2) {const l=q3[0]*.3+q3[1]*.59+q3[2]*.11;if (l>55) seen.push(l);}
    const own=seen.length>5?worn(middle(seen),.058,.2):null,first=list[0],last=list.at(-1),span=last.s-first.s || 1;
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
  // Decks lie where the near tiles will lay them.
  for (const {half,list,rail,foot} of decks ?? []) for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],o=position.length/3;
    if (!inside((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    for (const p of [a,b]) {const c=rail?[.1,.096,.09]:foot?[.3,.29,.27]:street(p.x,p.z);for (const t of [-half,half]) put(p.x-p.dz*t,p.y+.02,p.z+p.dx*t,c);}
    index.push(o,o+1,o+2,o+1,o+3,o+2);
  }
  for (const p of v.parking) {
    if (p.holes.length || p.outer.length>40) continue;
    const list=(evidence?.samples(p) ?? []).filter(c=>c.l>50).map(c=>c.l),tone=list.length>8?worn(middle(list),.064,.19):street(p.outer[0][0],p.outer[0][1]);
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
// One part per 256 m tile, flat shaded, so whole tiles can be skipped.
export function blocks(buildings,heightAt,origin=null,places=[]) {
  const parts=new Map(),sites=worshipSites(buildings,places);
  for (const building of buildings) for (const b of massesOf(building)) {
    const worship=b.at?null:sites.get(building);
    if (b.area<45 || b.minHeight>2) continue;
    let best=0,ax=1,az=0;
    b.outer.forEach(([x,z],i)=>{const [p,q]=b.outer[(i+1)%b.outer.length],l=Math.hypot(p-x,q-z);if (l>best) {best=l;ax=(p-x)/l;az=(q-z)/l;}});
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of b.outer) {const u=x*ax+z*az,q=-x*az+z*ax;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,q);v1=Math.max(v1,q);}
    const f=Math.sqrt(Math.max(.55,Math.min(1,b.area/((u1-u0)*(v1-v0))))),cu=(u0+u1)/2,cv=(v0+v1)/2;
    let hu=(u1-u0)/2*f,hv=(v1-v0)/2*f;
    const cx=cu*ax-cv*az,cz=cu*az+cv*ax,tx=Math.floor((building.box[0]+building.box[2])/512),tz=Math.floor((building.box[1]+building.box[3])/512),key=`${tx},${tz}`;
    if (!parts.has(key)) parts.set(key,{tx,tz,position:[],normal:[],color:[],solid:[]});
    const {position,normal,color}=parts.get(key),y=heightAt(cx,cz),seed=hashPoint(...fixedOf(...(b.at ?? [cx,cz]),origin),3),house=worship?['cross','spire','none'].includes(worship.top) && b.area<=2200 && b.roofShape!=='flat' && !b.holes?.length:
      b.area<420 && (b.height || 5)<10 && !b.foot && b.roofShape!=='flat' && !b.holes?.length;
    const h=worship?(house?Math.max(4.2,Math.min(8,(b.height || 7)*.62)):Math.max(5,Math.min(20,b.height || 7))):Math.max(house?2.8:4,Math.min(320,(b.kind==='parking' && b.area>1200?garageTop(b)+Math.min(...b.outer.map(([x,z])=>heightAt(x,z)))-y:b.height || 5.4)-(house?1.6:0))),wall=WALLS[seed%WALLS.length],roof=house?ROOFS[(seed>>>4)%ROOFS.length]:FLAT[(seed>>>4)%FLAT.length];
    const at=(s,t,up)=>[cx+s*hu*ax-t*hv*az,y+up,cz+s*hu*az+t*hv*ax];
    // What is drawn can be run into: cx,cz, axis, half sizes, foot and top.
    parts.get(key).solid.push(cx,cz,ax,az,hu,hv,y+(b.foot || -2),y+h);
    // On an opaque wall the spare alpha byte stores a floor coordinate
    // (1 = base, 0 = unglazed). The high bit selects household lighting.
    const home=house || /^(residential|apartments|house|detached)$/.test(b.kind);
    const base=home?129:1,floors=Math.min(110,Math.max(1,Math.round((h-(b.foot || 0))/(home?3:3.5))));
    const glazed=!worship && !/^(industrial|garage|parking|warehouse|shed|roof|city)$/.test(b.kind);
    const face=(list,c)=>{
      const [p,q,r]=list,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const k=127/(Math.hypot(nx,ny,nz) || 1);
      nx=Math.round(nx*k);ny=Math.round(ny*k);nz=Math.round(nz*k);
      // Quantize once per face. Uint8Array.from with a mapper boxes every
      // channel of every vertex again when packing the packet.
      const red=Math.round(c[0]*255),green=Math.round(c[1]*255),blue=Math.round(c[2]*255);
      const windows=glazed && c===wall && list.length===4;
      for (let i=2;i<list.length;i++) for (const v of [list[0],list[i-1],list[i]]) {
        position.push(v[0],v[1],v[2]);normal.push(nx,ny,nz,0);
        color.push(red,green,blue,windows?base+(v[1]===y+h?floors:0):0);
      }
    };
    // Preserve courts and major setbacks on flat roofs. Bound the extra
    // sides per mass so a detailed survey cannot dominate a horizon job.
    if (!house && !worship && b.kind!=='city' && (b.holes?.length || f<.96) &&
        b.outer.length+(b.holes ?? []).reduce((n,r)=>n+r.length,0)<=20) {
      const top=triangles(b.outer,b.holes);
      if (top.length) {
        for (const tri of top) face(tri.reverse().map(([x,z])=>[x,y+h,z]),roof);
        for (const ring of [b.outer,...(b.holes ?? [])]) {
          const reverse=(area(ring)<0)===(ring===b.outer);
          for (let i=0;i<ring.length;i++) {
            const [x,z]=ring[i],[p,q]=ring[(i+1)%ring.length],bottom=y+(b.foot || -2);
            const side=[[x,bottom,z],[x,y+h,z],[p,y+h,q],[p,bottom,q]];
            face(reverse?side.reverse():side,wall);
          }
        }
        continue;
      }
    }
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]];
    ring.forEach(([s,t],i)=>{const [p,q]=ring[(i+1)%4];face([at(s,t,b.foot || -2),at(s,t,h),at(p,q,h),at(p,q,b.foot || -2)],wall);});
    if (house) {
      const ridge=h+(worship?Math.min(7,Math.min(hu,hv)*.95):Math.min(hu,hv)*.62),long=hu>=hv;
      if (long) {face([at(-1,-1,h),at(-1,0,ridge),at(1,0,ridge),at(1,-1,h)],roof);face([at(1,1,h),at(1,0,ridge),at(-1,0,ridge),at(-1,1,h)],roof);
        face([at(-1,1,h),at(-1,0,ridge),at(-1,-1,h)],wall);face([at(1,-1,h),at(1,0,ridge),at(1,1,h)],wall);}
      else {face([at(1,-1,h),at(0,-1,ridge),at(0,1,ridge),at(1,1,h)],roof);face([at(-1,1,h),at(0,1,ridge),at(0,-1,ridge),at(-1,-1,h)],roof);
        face([at(-1,-1,h),at(0,-1,ridge),at(1,-1,h)],wall);face([at(1,1,h),at(0,1,ridge),at(-1,1,h)],wall);}
    } else face([at(-1,1,h),at(1,1,h),at(1,-1,h),at(-1,-1,h)],roof);
    if (worship) horizonTops(face,building,worship.top,y,h,house?Math.min(7,Math.min(hu,hv)*.95):0);
  }
  return [...parts.values()].map(p=>({tx:p.tx,tz:p.tz,position:new Float32Array(p.position),normal:new Int8Array(p.normal),color:new Uint8Array(p.color),solid:new Float32Array(p.solid)}));
}

// Tree positions where the picture shows crowns.
export function canopyPoints(tile,[w,n,e,s],taken,road,heightAt,woods,homes) {
  const out=[],im=tile.imagery;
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
    const closed=wood?green>-.02:green>.12 && l>bright*.5 && l<bright*1.3 && !homes(px,pz) && rough(px,pz,l)>.085;
    if (closed?(h>>>17)%100>44:green<.1 || l>bright*.86) continue;
    out.push({x:px,y:heightAt(px,pz),z:pz,radius:(closed?3.7:2.6)+((h>>>5)%100)/100*2.4,wooded:closed || green>.2,conifer:l<bright*.5 && (h>>>3)%3===0?.9:.2});
  }
  return out;
}
