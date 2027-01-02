// Ground stage: street network, regions, height field, surface meshes, curbs,
// markings, lots and decks. Adds height/surfaceAt/clearance/network to the tile.
import {seenParking} from './lots/seen-parking.js';
import {sureCars} from './lots/car-reader.js';
import {DOUBTFUL,kerbFill} from './lots/street-cars.js';
import {fitStreetLanes} from '../streetscape/read-road.js';
import {buildNetwork} from '../roads/network.js';
import {planner} from '../streets2/block.js';
import {planControls} from '../roads/control.js';
import {planPassing} from '../roads/passing.js';
import {fitToBuildings} from '../roads/indoors.js';
import {finishMasks,finishParts,partsPacket} from '../roads/finish.js';
import {isLoose} from '../roads/surface.js';
import {choosePavement} from '../roads/pavement.js';
import {edgeReader} from '../roads/edge.js';
import {unmappedWalks} from '../streetscape/unmapped-walks.js';
import {LAID,crownOver,laidLines,layOut} from './laid.js';
import {frontReader,frontWalks} from '../streetscape/fronts.js';
import {buildLanes} from '../roads/lanes.js';
import {buildMarkings,railLetters,LIFT,WHITE,YELLOW} from '../roads/markings.js';
import {gradeApproaches,planStructures} from '../roads/structures.js';
import {planUnderpasses,digUnderpasses} from './underpass.js';
import {carveDitches,ditched,levelBeds} from '../roads/ditches.js';
import {footbridges} from '../roads/footbridges.js';
import {roadside} from '../roads/roadside.js';
import {standingWalls} from '../walls/standing.js';
import {medianBarriers} from '../roads/barriers.js';
import {medianDecks,planMedians} from '../roads/medians.js';
import {buildWalls,gradeWalls,planWalls,wallSlits,wallStrips,withWalls} from '../roads/retaining.js';
import {jointGround,planJoints,reachOf} from '../roads/joints.js';
import {planSpans} from '../roads/spans.js';
import {generateRails,paintCrossings,paintRailLeadIns,planRails,railLayers,railWarnings} from '../rails/index.js';
import {overlaps} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import * as clip from './clip.js';
import {regionSteps} from './regions.js';
import {openWalks} from '../roads/walks.js';
import {crossingRamps,warningPads,rampOpenings,rampsOf} from '../roads/ramps.js';
import {markDeckWalks} from '../roads/deck-walks.js';
import {curbAccess,curbStalls,drivewayStalls,kerbsideClass,packStalls,planParking,paintStalls,parkCars,walkLines} from './parking.js';
import {homesOf} from './drives/plan.js';
import {buildDecks,deckRegions} from './decks.js';
import {curbPacket,fromKerb,gutterRegion} from './curbs.js';
import {buildBase,createField,splineSampler} from './field.js';
import {levelWalks} from './level-walks.js';
import {drapeSheet} from '../roads/sheet-drape.js';
import {meshRegion,mergePackets,rimPacket,shareCorners,skirtPacket,stepped,surfacePacket} from './mesh.js';
import {cellAt,createGrid,distanceTo,fillRegion,sampler} from './raster.js';
import {planWater,shoreCode,shoreCover,waterMeshes,waterMeta} from '../water/index.js';
import {signedDistance} from './distance.js';
import {CLASS,MOWN_ROW,lushKnots,readCover,weightMaps,shoulders} from './cover.js';
import {readVerge} from './verge.js';
import {evidenceSteps} from '../vegetation/read.js';
import {chooseDrives,chooseLots} from './finish.js';
import {looseLots} from './lots/finish.js';
import {backFittedRows} from './lots/backing.js';
import {paintAirfield} from '../rural/paint-air.js';
import {pavementAge} from './age.js';
import {repairStrips,sheetAge} from './road-wear.js';
import {workApron} from './work-apron.js';
import {packCover} from '../horizon.js';
import {rockCountry,bareAmong} from '../rock/country.js';
import {fitKerbs,kerbKept,kerbStalls,paintKerbs} from '../streets/kerbs.js';
import {ballparks,recreationPads,recreationRegions,recreationSteps} from '../recreation/index.js';
import {offTurf} from '../ranges/read.js';
import {surfaceAttributes} from '../recreation/assemble.js';
import {yardPads,yardRegions} from '../yards/index.js';
import {planYardWalls} from '../walls/plan.js';
import {gradeYardWalls,withYardWalls,wallFootprints,bladeless} from '../walls/field.js';
import {buildYardWalls} from '../walls/build.js';
import {planRock,standUp,buildRock} from '../rock/index.js';
import {talusOf} from '../rock/talus.js';
import {endAtRim} from './cliff-walks.js';
import {insideRing} from '../../world/clearance.js';

const RASTER=.5,RIM=24,COVER_PAD=4,COVER_SIZE=264;
// How far a tile's outer edge is closed from below, metres. Beyond it may lie the far ground, read from coarser heights: on a slope the two
// part by metres, and the sky showed through.
const EDGE=8;
export const SURFACES=['ground','road','sidewalk','driveway','parking','path','water','building','curb','court','pool','ballast','hard','gravel','dirt','rock'];
const CODE=Object.fromEntries(SURFACES.map((name,i)=>[name,i]));

// Footways a tile owns (by midpoint), for pedestrians: as planned (streetscape/walks.js), crossings as mapped.
function ownedWalks(paths,[w,n,e,s],plan) {
  const lines=[...(plan?.lines ?? []).filter(l=>l.path.cls!=='steps' && !l.crossing).map(l=>l.points),...paths.filter(p=>p.crosswalk && !p.bridge).map(p=>p.points)];
  return lines.filter(points=>{
    const [x,z]=points[points.length>>1];
    return x>=w && x<e && z>=n && z<s;
  }).map(points=>samples(points,6).map(q=>[q.x,q.z]));
}

// What each street of the tile is, for the look tools (gen/streets2 A/B).
const streetEdges=(edges,[w,n,e,s])=>edges.filter(q=>{const m=q.points[q.points.length>>1];return m[0]>=w && m[0]<e && m[1]>=n && m[1]<s && q.service!=='driveway';})
  .map(q=>({id:q.id,cls:q.cls,half:+q.half.toFixed(2),lanes:q.lanes.join(),planned:Boolean(q.planned),counted:q.counted,mid:q.points[q.points.length>>1].map(v=>+v.toFixed(1)),
    ...(q.laneSpec?{spec:q.laneSpec.map(l=>l.kind[0]+(l.to-l.from).toFixed(1)).join(' ')}:{}),...(q.kerb?{kerb:`${q.kerb.left ?? '-'}/${q.kerb.right ?? '-'}`}:{}),...(q.frontage?{front:q.frontage.map(h=>h.length).join('/')}:{}),measured:q.measured,name:q.name}));
// Whole-raster loops, out of the generator below so they run optimised from their first call (s4).
function orInto(out,a,b) {for (let i=0;i<out.length;i++) out[i]=a[i] || b[i];}
function nonZero(out,a) {for (let i=0;i<a.length;i++) out[i]=a[i]?1:0;}
function bareOf(coverBounds,code,built,{condition,lie},aggregate) {
  const bare=new Uint8Array(COVER_SIZE*COVER_SIZE);
  for (let r=0;r<COVER_SIZE;r++) for (let k=0;k<COVER_SIZE;k++) {
    const x=coverBounds[0]+k+.5,z=coverBounds[1]+r+.5;
    const c=code(x,z),i=r*COVER_SIZE+k;
    bare[i]=c || lie[i]===MOWN_ROW || built(x,z)?0:255;
    // The turf moisture byte is unused under asphalt. Keep the physical
    // wear byte separate so aggregate colour never changes tyre grip.
    if (c===CODE.road) condition[i]=aggregate?.data[i] || 128;
  }
  return bare;
}
/** Bare rock is a surface of its own: nothing is planted or put on it. */
function rockCodes({bounds:[w,n],step,cols,rows,data},rock) {
  for (let j=0,o=0;j<rows;j++) for (let i=0;i<cols;i++,o++) if (!data[o] && rock.bare(w+(i+.5)*step,n+(j+.5)*step)>.4) data[o]=CODE.rock;
}
// Whose slabs lie along a line.
const LAID_ON={sidewalk:'walk',driveConcrete:'drive',driveAsphalt:'drive'};
/** Round a face the soil is thin: stony ground, wherever the picture saw grass between the blocks. */
function stonyCover({grid:{bounds:[w,n],step,cols,rows,data}},rock,code,talus) {
  for (let j=0,o=0;j<rows;j++) for (let i=0;i<cols;i++,o++) {
    const x=w+(i+.5)*step,z=n+(j+.5)*step,c=code(x,z);
    if ((!c || c===CODE.rock) && (rock?.bare(x,z)>.06 || talus?.(x,z)>.3)) data[o]=CLASS.scree;
  }
}
/** No mower goes up a slope of one in two: what looked like a lawn there is let grow, and so is the bank behind a walk that no wall holds. */
function bankCover({grid:{bounds:[w,n],step,cols,rows,data}},{bounds:[W,N],side,step:S,heights:y},banks=[]) {
  const steep=(x,z)=>{const i=Math.floor((x-W)/S),j=Math.floor((z-N)/S),o=j*side+i;return i<0 || j<0 || i>=side-1 || j>=side-1?0:Math.hypot(y[o+1]+y[o+side+1]-y[o]-y[o+side],y[o+side]+y[o+side+1]-y[o]-y[o+1])/(2*S);};
  for (let j=0,o=0;j<rows;j++) for (let i=0;i<cols;i++,o++) if (data[o]===CLASS.lawn && steep(w+(i+.5)*step,n+(j+.5)*step)>.52) data[o]=CLASS.rough;
  for (const q of banks) for (const d of [.4,1.2,2]) {
    const i=Math.floor((q.x+q.nx*d-w)/step),j=Math.floor((q.z+q.nz*d-n)/step),o=j*cols+i;
    if (i>=0 && j>=0 && i<cols && j<rows && data[o]===CLASS.lawn && steep(q.x+q.nx*d,q.z+q.nz*d)>.3) data[o]=CLASS.rough;
  }
}
/** The drivable lanes of a tile whose ground stage has run. */
export const laneSet=tile=>buildLanes(tile.network,tile.controls,tile.bounds,{field:tile.field,padded:tile.padded,structures:tile.structures});
export function generateGround(tile) {
  const steps=groundSteps(tile);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}
/** The same in pieces: a worker hears its messages, and a more urgent tile may run, at each yield. */
export function* groundSteps(tile) {
  tile.vectors.roads=offTurf(tile,tile.vectors.roads);
  const {bounds,padded,vectors,imagery}=tile;
  const fields=[...(vectors.farmland ?? []),...(tile.cropBoundaries ?? [])];
  const network=buildNetwork(vectors.roads,imagery,vectors.built,padded,tile.origin,planner(tile),fields,edgeReader({roads:vectors.roads,paths:vectors.paths,imagery,housing:tile.housing,height:tile.far}));
  choosePavement(tile,network.edges);
  fitToBuildings(network,tile);
  fitKerbs(network,tile);
  fitStreetLanes(tile,network);
  const found=unmappedWalks(network.edges);
  tile.fronts=frontReader(tile);
  vectors.paths=[...(vectors.paths ?? []).filter(p=>!p.unmapped),...found,...frontWalks(network.edges,tile.fronts,found,padded)];
  // The lanes above asked for the plan of the walks the map has (streetscape/read-road.js); these are more of them.
  if (vectors.paths.some(p=>p.unmapped)) tile.walkPlan=null;
  tile.medians=planMedians(network,padded,vectors.guards);
  markDeckWalks(vectors.paths,network.edges);
  const structures=planStructures({edges:[...network.edges,...footbridges(vectors.paths,network.edges,padded,(vectors.decks ?? []).filter(d=>d.kind==='pier'))]},tile.far ?? tile.rawHeight,vectors,padded);
  const rails=tile.railPlan=planRails(tile,network),joints=tile.joints=planJoints(structures);
  structures.joints=joints;
  tile.railBridges=rails?.bridges ?? [];
  const buried=tile.dem?planUnderpasses(network.edges,[...tile.railBridges.map(b=>b.line),...network.edges.filter(e=>e.bridge && !e.foot).map(e=>e.points)],tile.rawHeight):[];
  if (buried.length) digUnderpasses(buried,tile.dem);
  tile.spanPlan=planSpans(structures,vectors.bridges);
  const spans=tile.deckRegions=deckRegions(structures,padded,medianDecks(tile.medians,(edge,end)=>{const j=joints.get(edge)?.[end];return 1.4+(j?Math.abs(j.k)*reachOf(edge)*1.3:0);}),joints);
  // Retaining walls where two roads side by side differ more than a bank can take (roads/retaining.js).
  const walls=tile.walls=planWalls(tile,network);
  yield* recreationSteps(tile);
  const recreation=recreationRegions(tile);
  yield;
  const site={recreation:[...recreation,...(tile.kitRegions ?? []),...wallStrips(walls),...(rails?.beds ?? [])],yards:yardRegions(tile),rails:rails?.region};
  yield;
  const regions=yield* regionSteps(tile,network,tile.buildingPlan?.frontage ?? null,site);
  const controls=tile.earlyControls ?? planControls(network,vectors,tile.origin,tile.imagery);
  yield;
  const standing=createGrid(padded,2,Uint8Array);
  for (const region of [regions.street,regions.road,regions.lots,regions.footprints,regions.hard ?? []]) if (region.length) fillRegion(standing,region,1);
  for (const region of [regions.walk,regions.trail]) if (region.length) fillRegion(standing,region,2);
  const water=planWater(tile,{hard:cellAt(standing)});
  const drives=regions.drives;
  regions.drives=chooseDrives(drives,imagery,tile.region,tile,network.edges);

  const block=createGrid(padded,1,Uint8Array);
  const fill=(region,grid,value)=>{if (region.length) fillRegion(grid,region,value);};
  const footprintMask=createGrid(padded,1,Uint8Array);
  fill(regions.footprints,footprintMask,1);
  block.data.set(footprintMask.data);
  for (const region of [regions.street,regions.road,regions.water]) fill(region,block,1);
  const lotMask=createGrid(padded,1,Uint8Array);
  fill(regions.lots,lotMask,1);
  const apron=workApron(tile,network.edges,regions.lots);
  fill(apron,block,1);
  fill(apron,lotMask,0);
  const loose=looseLots(tile);
  for (const area of [loose.gravel,loose.dirt]) {
    fill(area,block,1);
    fill(area,lotMask,0);
  }
  const hardMask=createGrid(padded,1,Uint8Array);
  fill(regions.hard ?? [],hardMask,1);
  yield;
  const parking=planParking(tile,network,cellAt(block),cellAt(lotMask),{region:regions.lots,building:cellAt(footprintMask),hard:cellAt(hardMask)});
  yield;
  backFittedRows(regions,parking);
  if (parking.islands.length) {
    const islands=clip.polygonRegion(parking.islands.map(i=>({outer:i.ring})));
    regions.lots=clip.subtract(regions.lots,islands);
    regions.curbed=clip.subtract(regions.curbed,islands);
    regions.pavement=clip.subtract(regions.pavement,islands);
    regions.ground=clip.union(regions.ground,clip.subtract(islands,regions.street,regions.road,drives,regions.walk,regions.trail,regions.water));
    // a concrete top is its own surface, kept 0.17 m inside the outline so the curb top (curbs.js PROFILE) covers its edge.
    for (const [fill,key] of [['rock','islandRock'],['concrete','islandConcrete']]) {
      const rings=parking.islands.filter(i=>i.fill===fill).map(i=>({outer:i.ring}));
      regions[key]=rings.length?clip.intersect(clip.offset(clip.polygonRegion(rings),-.17),regions.ground):[];
      if (regions[key].length) regions.ground=clip.subtract(regions.ground,regions[key]);
    }
  }

  yield;
  // The final lot and hard-ground unions can also introduce tiny rings.
  // Keep them out of both the height field and the curb profile.
  regions.pavement=clip.dropSmall(clip.trimFolds(regions.pavement),.01);
  // Distance rasters drive the curb step, shoulder easing and clearances.
  const area=bounds.map((v,i)=>i<2?v-RIM:v+RIM);
  const codes=createGrid(area,RASTER,Uint8Array);
  fill(regions.water,codes,CODE.water);
  fill(regions.ballast,codes,CODE.ballast);
  for (const g of regions.flats) fill(g.region,codes,g.kind==='pool'?CODE.pool:CODE.court);
  const hard=regions.hardGround;
  if (hard) {fill(hard.asphalt,codes,CODE.hard);fill(hard.concrete,codes,CODE.hard);fill(hard.gravel,codes,CODE.gravel);fill(hard.dirt,codes,CODE.dirt);}
  fill(regions.trail,codes,CODE.path);
  fill(regions.walk,codes,CODE.sidewalk);
  fill(drives,codes,CODE.driveway);
  fill(regions.lots,codes,CODE.parking);
  const yard=apron.length?clip.intersect(apron,regions.lots):[];
  const lotFinish=chooseLots(yard.length?clip.subtract(regions.lots,yard):regions.lots,tile,loose);
  fill(yard,codes,CODE.hard);
  fill(lotFinish.gravel,codes,CODE.gravel);
  fill(lotFinish.dirt,codes,CODE.dirt);
  fill(regions.road,codes,CODE.road);
  fill(regions.street,codes,CODE.road);
  const curbed=createGrid(area,1,Uint8Array),plain=createGrid(area,1,Uint8Array),openings=createGrid(area,1,Uint8Array);
  fill(regions.curbed,curbed,1);
  fill(regions.road,plain,1);
  const roadOnly=regions.road.length && (regions.hard.length || regions.unkerbed.length)?distanceTo(plain,1):null;
  fill(regions.hard,plain,1);
  fill(regions.unkerbed,plain,1);
  // Use the actual pavement exit for both the lowered kerb and the tactile pad, including flared corners.
  // A density estimate on one arm can miss a kerbed island or a concrete landing on the opposite bank.
  const ramps=tile.landings?crossingRamps(tile.landings,vectors.paths,regions.pavement,area):rampsOf(controls,vectors.crossings ?? []);
  regions.openings=clip.union(regions.openings,...rampOpenings(ramps,area));
  fill(regions.openings,openings,1);
  const toCurbed=distanceTo(curbed,1),toPlain=distanceTo(plain,1),either=createGrid(area,1,Uint8Array);
  orInto(either.data,curbed.data,plain.data);
  // Where uncurbed road runs into curbed pavement the curb tapers away along the outline.
  const kerbed=sampler(toCurbed),plainly=sampler(toPlain),decked=createGrid(area,1,Uint8Array);
  const spanned=spans.size?clip.union(...[...spans.values()].map(d=>d.whole)):[];
  if (spanned.length) fill(clip.offset(spanned,.45),decked,1);
  // No curb runs on beneath a deck.
  const under=cellAt(decked),kerb=(x,z)=>under(x,z)?0:Math.max(0,Math.min(1,(plainly(x,z)-kerbed(x,z)+.4)/2.4));
  // When one class is absent its union with the other has the same distances.
  const exterior=!curbed.data.includes(1)?toPlain:!plain.data.includes(1)?toCurbed:distanceTo(either,1);
  const outside=sampler(exterior),inside=sampler(distanceTo(either,0)),open=sampler(distanceTo(openings,1));
  const near=(x,z)=>{const o=outside(x,z);return o>1.2?o-.5:o-inside(x,z);};
  yield;
  const signed=signedDistance(regions.pavement,area,4,near);
  const opening=signedDistance(regions.openings,area,2.5,(x,z)=>{const o=open(x,z);return o>.6?o-.5:-.2;});
  const coarse=createGrid(padded,1,Uint8Array);
  for (const region of [regions.street,regions.road,regions.lots,regions.hard]) fill(region,coarse,1);
  const roadDistance=sampler(distanceTo(coarse,1)),code=cellAt(codes),atFootprint=cellAt(footprintMask);
  // Near the end of a deck the ground is held to it (gen/roads/joints.js): what stands there belongs to the bridge.
  const joint=jointGround(structures,joints,network.edges,padded),atDeck=(x,z)=>Boolean(joint) && Math.abs(joint(x,z,-9e3)+9e3)>.01;
  let yardWalls=[];
  const base=buildBase(tile.dem,roadDistance,water,[...recreationPads(tile),...yardPads(tile),...(tile.kitPads ?? [])],(out,lattice)=>{
    levelBeds(out,lattice,network.edges);
    if (network.edges.some(ditched)) {
      const kept=createGrid(padded,1,Uint8Array);
      for (const region of [regions.walk,regions.trail,drives,regions.water,regions.lots,regions.hard ?? [],apron]) fill(region,kept,1);
      if (regions.footprints.length) fill(clip.offset(regions.footprints,2.5),kept,1);
      for (const pad of [...recreationPads(tile),...yardPads(tile)]) if (pad.outline) fill(clip.polygonRegion([{outer:pad.outline.outer}]),kept,1);
      carveDitches(out,lattice,network.edges,{roadDistance,away:sampler(distanceTo(kept,1)),arid:tile.region.arid});
    }
    rails?.grade(out,lattice);
    gradeApproaches(out,lattice,structures.approaches,padded,network.edges);
    gradeWalls(walls,out,lattice);
    // Walls that hold a yard or a street on a slope (gen/walls): planned on the ground as graded so far, then it is levelled up to them.
    const about={edges:network.edges,surface:(x,z)=>{const c=code(x,z);return c?SURFACES[c]:'';},built:atFootprint,ground:splineSampler({...lattice,heights:out}),height:tile.rawHeight,area,sides:new Map()};
    levelWalks(out,lattice,about);
    yardWalls=tile.yardWalls=planYardWalls(tile,{...about,held:atDeck,known:walls,lines:[...(tile.frontLines ?? []),...(tile.walkPlan?.lines ?? [])]});
    gradeYardWalls(yardWalls,out,lattice);
  });
  const field=withYardWalls(withWalls(createField(base,{curb:signed,open:opening,kerb,joint}),walls),yardWalls,base);
  if (yardWalls.length) {
    const feet=wallFootprints(yardWalls),stood=clip.polygonRegion(feet.wall),steps=clip.polygonRegion(feet.stairs);
    // Earth between the two levels a wall parts: within it, and in the open where its line runs on beyond the last bay.
    regions.core=clip.intersect(clip.subtract(clip.polygonRegion(feet.line),clip.polygonRegion(feet.flights)),clip.union(regions.ground,regions.walk,regions.trail));
    regions.ground=clip.subtract(regions.ground,stood);
    // (Nor does a walk run through one: its two sides are on two levels.)
    regions.walk=clip.subtract(regions.walk,stood);regions.trail=clip.subtract(regions.trail,stood);
    if (steps.length) {regions.walk=clip.subtract(regions.walk,steps);regions.trail=clip.subtract(regions.trail,steps);}
    // Nothing is planted, parked or put down on a wall.
    const laid=codes.data.slice();
    fill(stood,codes,CODE.curb);
    for (let i=0;i<laid.length;i++) if (laid[i]) codes.data[i]=laid[i];
  }
  // A walk ends where the ground falls away steeper than anybody climbs.
  const cliffs=endAtRim(tile,field,area);
  if (cliffs) {
    const outline=clip.polygonRegion(cliffs),off=clip.union(clip.intersect(regions.walk,outline),clip.intersect(regions.trail,outline)),bare=createGrid(area,RASTER,Uint8Array);
    regions.walk=clip.subtract(regions.walk,outline);regions.trail=clip.subtract(regions.trail,outline);
    regions.ground=clip.union(regions.ground,off);
    fill(off,bare,1);
    for (let i=0;i<bare.data.length;i++) if (bare.data[i] && (codes.data[i]===CODE.sidewalk || codes.data[i]===CODE.path)) codes.data[i]=0;
  }

  yield;
  const paved=createGrid(area,RASTER,Uint8Array);
  nonZero(paved.data,codes.data);
  const clearance=sampler(distanceTo(paved,1));
  const footprint=createGrid(area,RASTER,Uint8Array);
  fill(regions.footprints,footprint,1);
  const built=cellAt(footprint);
  const surfaceAt=(x,z)=>built(x,z)?'building':SURFACES[code(x,z)];
  const roadway=(x,z)=>{const c=code(x,z);return c===CODE.road || c===CODE.parking || c>=CODE.hard && c!==CODE.rock;};
  // Exact near an edge (signed distance to the outline of open ground, less the curb's top where there is one); the raster beyond.
  const soil=signedDistance(regions.ground,area,2.5,(x,z)=>-clearance(x,z)),openGround=(x,z)=>{
    const d=-soil(x,z);
    return d<2.5 && kerb(x,z)>.5?Math.min(d,signed(x,z)-.17):d;
  };
  Object.assign(tile,{network,controls,regions,field,surfaceAt,parking,structures,openGround,
    height:(x,z)=>field.height(x,z,roadway(x,z)),clearance:(x,z)=>{const c=Math.min(12,clearance(x,z));return c<2.5?Math.max(0,openGround(x,z)):c;},
    buildingDistance:sampler(distanceTo(footprint,1))});
  // Bare rock stands clear of what people have built: a steep step there is a wall. (Nor does a face stand up beside a kerb: the strip behind one is made ground.)
  const walled=createGrid(area,1,Uint8Array);
  if (walls.length || spanned.length || yardWalls.length) fill(clip.offset(clip.union(clip.polygonRegion(wallStrips(walls)),spanned,clip.polygonRegion(wallFootprints(yardWalls).wall)),4),walled,1);
  const wall=cellAt(walled);
  const rock=tile.rock=planRock(tile,(x,z,sure=0)=>wall(x,z)?0:Math.min(1,Math.max(0,(clearance(x,z)-(sure?2:1.6))/(sure?2:1.3)))*Math.min(1,Math.max(0,(tile.buildingDistance(x,z)-3)/3)));
  if (rock) {rockCodes(codes,rock);standUp(rock,tile,field.base);}
  // The crown reading may begin elsewhere now (world/remote-canopy.js): what it reads against is settled.
  tile.canopyAsk?.();

  yield;
  const meshes=[];
  const push=packet=>{if (packet) meshes.push(packet);};
  const within=region=>clip.intersect(region,clip.rectRegion(bounds));
  // [region, material, cell, on roadway level]
  const gutter=gutterRegion(regions,ramps),slits=walls.length?clip.polygonRegion(wallSlits(walls)):[];
  const layers=[
    [yard,'apron',4,true],
    [lotFinish.gravel,'gravelYard',4,true],[lotFinish.dirt,'dirtYard',4,true],
    [clip.subtract(regions.street,gutter),'street',2,true],[gutter,'gutter',2,true],[regions.road,'street',2,true],
    [lotFinish.asphalt,'lot',4,true],[lotFinish.concrete,'driveConcrete',4,true],[regions.drives.asphalt,'driveAsphalt',2,false],[regions.drives.concrete,'driveConcrete',2,false],[regions.laid?.length?clip.subtract(regions.walk,...regions.laid.map(l=>l.region)):regions.walk,'sidewalk',2,false],[regions.trail,'trail',2,false],
    ...(hard?[[hard.asphalt,'lot',4,true],[hard.concrete,'apron',4,true],[hard.gravel,'gravelYard',4,true],[hard.dirt,'dirtYard',4,true]]:[]),
    [regions.drives.gravel,'gravelYard',2,false],
    ...railLayers(regions.ballast,rails),[regions.ground,'ground',4,false],[regions.core ?? [],'ground',4,false],
    [regions.islandRock ?? [],'gravelYard',2,false],[regions.islandConcrete ?? [],'concrete',2,false],
    // Courts, play surfaces, pool decks, patios and laid walks: one mesh, a finish per region.
    ...[...regions.flats.filter(g=>g.kind==='flat'),...(regions.laid ?? []).map(l=>({...l,region:clip.intersect(l.region,regions.walk)}))].map(g=>[g.region,'recSurface',4,false,g.finish])];
  const finishes=finishMasks(network.edges,bounds),triangles={},stony=network.edges.filter(e=>isLoose(e) && !e.bridge && overlaps(e.box,bounds,e.half+1));
  // Every piece of ground is cut out before the first is meshed, so that each edge gets the corners of whatever meets it there.
  const pieces=[];
  for (const [region,material,cell,level,finish] of layers) {
    const local=slits.length && (material==='street' || material==='gutter')?clip.subtract(within(region),slits):within(region);
    if (!local.length) continue;
    // Cut along the outline of decks, where the ground bends: flush outside it, falling away beneath.
    const parts=(spanned.length?[clip.subtract(local,spanned),clip.intersect(local,spanned)]:[local]).map(part=>finishParts(part,region===hard?.asphalt?null:finishes[material],region===regions.road));
    pieces.push({region,material,cell,level,finish,rim:{region:local},parts});
  }
  const all=pieces.flatMap(q=>[q.rim,...q.parts.flat()]),shared=shareCorners(all.map(q=>q.region));
  all.forEach((q,k)=>{q.region=shared[k];});
  yield;
  const outlines=spanned.map(clip.fromRing),drop={over:(x,z)=>outlines.reduce((v,ring)=>insideRing(ring,x,z)?!v:v,false),to:(x,z,y)=>structures.below(x,z,y)-.03};
  // The faces that close the ground from below: one packet for each material.
  const hems=new Map(),hem=packet=>{if (packet) hems.set(packet.material,[...(hems.get(packet.material) ?? []),packet]);};
  const flats=[],trackBeds=rails?.reserved?.length?[]:null;
  for (const {region,material,cell,level,finish,rim:{region:local},parts} of pieces) {
    const laid=[],face=finish?'ground':material;
    for (const [k,part] of parts.entries()) {
      if (!part.length) continue;
      const packet=partsPacket(part,piece=>{
        const sheet=meshRegion(piece,bounds,cell,{bent:field.bent});
        if (k || !rock || material!=='ground') return surfacePacket(sheet,material,field,{roadway:level,heightAt:k?(x,z)=>structures.below(x,z,field.height(x,z,level)):null});
        const under=(x,z)=>field.height(x,z,level)-rock.drop(x,z),fine=stepped(sheet,(x,z)=>rock.drop(x,z)>.05,under);
        return surfacePacket(fine,material,field,{heightAt:(x,z,v)=>fine.y.get(v) ?? under(x,z)});
      },stony);
      if (packet && material==='gutter') packet.uv=fromKerb(packet.position,signed);
      if (packet && region===hard?.asphalt) packet.hard=true; // paved ground that is no lot
      if (packet) laid.push(packet);
      if (!finish) push(packet);
      else if (packet) {
        if (trackBeds && (finish==='concrete' || finish==='turf-green')) trackBeds.push(packet);
        flats.push(Object.assign(packet,surfaceAttributes(finish,packet.position.length/3,.4,packet.position)));
        continue;
      }
      triangles[material]=(triangles[material] ?? 0)+(packet?packet.index.length/3:0);
    }
    // Beside and before a deck the ground falls away beneath it: that step has a face of its own.
    if (parts.length>1) for (const {region:piece} of parts[0]) hem(skirtPacket(piece,bounds,cell,face,field,{roadway:level,fall:drop}));
    if (material==='ground' && region!==regions.core) hem(skirtPacket(local,bounds,cell,'ground',rock?{height:(x,z)=>field.height(x,z,level)-rock.drop(x,z),bent:field.bent}:field,{depth:.4})); // it hangs from the ground as let down beneath rock
    // Two tiles can read slightly different surveys: their shared edge is closed from below.
    hem(rimPacket(laid,bounds,EDGE,face));
  }
  yield;
  for (const list of hems.values()) push(mergePackets(list));
  const panel=warningPads(meshes,ramps,vectors.paths,bounds,regions,signed,surfaceAt,vectors.crossings,tile.origin);
  if (panel) flats.push(panel);
  if (flats.length) push(mergePackets(flats));
  if (water) meshes.push(...waterMeshes(tile,water,field));
  push(curbPacket(regions.pavement,bounds,field,'curb',(x,z)=>code(x,z)===CODE.water,surfaceAt));
  const height=tile.sight && (yield tile.sight()) || tile.far || tile.rawHeight;
  planPassing(network,{height,rails:vectors.rails,box:bounds.map((v,i)=>i<2?v-30:v+30)});
  const paint=buildMarkings(network,controls,vectors,bounds,field,surfaceAt,structures,imagery,tile.landings);
  const atKerb=curbAccess(vectors,(ox,oz,x,z)=>{
    const behind=code(ox,oz);
    return code(x,z)!==CODE.road || behind===CODE.driveway || behind===CODE.parking || behind===CODE.road;
  });
  const onDrive=(x,z)=>code(x,z)===CODE.driveway;
  const local=network.edges.filter(e=>!e.kerb),homes=homesOf(tile);
  const bays=kerbStalls(network.edges,tile.readCars?padded:bounds,atKerb,tile.origin);
  // One reading of the photograph: the doubtful cars in it say how full the kerbs stand, the sure ones are set down where they are.
  const legal=tile.readCars?[...bays,...curbStalls(local,padded,atKerb,homes,tile.origin,{all:true})]:null,calls=legal && tile.readCars(tile,legal,DOUBTFUL);
  const stood=calls && kerbFill(tile,legal,calls);
  const onWalk=walkLines(tile.walkPlan?.lines);
  const extra=[...drivewayStalls(tile.drivePlan?.drives,onDrive,tile.origin,(x,z)=>!/^(building|path|sidewalk)$/.test(surfaceAt(x,z)) && !onWalk(x,z)),
    ...bays,...curbStalls(local,bounds,atKerb,homes,tile.origin,{fill:stood})];
  const stalls=[...parking.stalls,...kerbsideClass(extra,tile).filter(kerbKept)];
  // A photograph can occupy a legal bay even when the demand draw left it empty.
  const observed=calls?seenParking(tile,stalls,legal,sureCars(calls)):
    {stalls,seen:[],rows:[]};
  paintStalls(paint,parking,tile,observed.wrong,observed.crosses);
  const k0=paint.index.length;
  paintKerbs(paint,network.edges,bounds,atKerb,WHITE,vectors.places);
  (paint.symbols ??=[]).push([k0,paint.index.length]);
  paintAirfield(paint,tile);
  // A quiet street's no-passing lead-in at a level crossing; before the rails are marked.
  paintRailLeadIns(paint,rails,YELLOW);
  // level-crossing marks (MUTCD 8B.27: stop line, RXR, X and bars) go on top: above the carriageway paint
  const warnings=railWarnings(rails,imagery);
  paintCrossings(paint,rails,WHITE,warnings);
  railLetters(paint,warnings);
  push(paint.packet());
  if (paint.wear) drapeSheet(paint.wear,(x,z)=>field.height(x,z,true),{w:bounds[0],n:bounds[1],lift:LIFT,skip:k=>{const p=paint.wear.position;return Math.abs(p[k*3+1]-LIFT-field.base(p[k*3],p[k*3+2]))>.004;}});
  const sheet=paint.wear?.packet('wear');
  push(sheet);
  const decks=buildDecks(tile,structures,field,{roads:network.edges.filter(e=>!e.bridge && overlaps(e.box,padded,e.half)),rails:(vectors.rails ?? []).filter(r=>!r.bridge),water:water?(x,z)=>water.distance(x,z):null});
  meshes.push(...decks.meshes);
  // A rail bridge's bents keep clear of every street beneath the whole of it, as the distant country's plan of it does (far-bridges.js).
  const railSpans=rails?.bridges ?? [],beneath=e=>overlaps(e.box,padded,e.half) || railSpans.some(b=>overlaps(e.box,b.box,e.half+8));
  const track=generateRails(tile,rails,field,{trackBeds,roads:network.edges.filter(e=>!e.bridge && e.service!=='driveway' && e.cls!=='track' && beneath(e))});
  const barriers=medianBarriers(tile.medians,tile,field,structures),retaining=buildWalls(walls,tile),free=standingWalls(tile,field),held=buildYardWalls([...yardWalls,...free],tile,field);
  if (free.length) tile.yardWalls=[...yardWalls,...free];
  retaining.meshes.push(...held.meshes);retaining.colliders.push(...held.colliders);tile.yardWallCount=held.count;
  const sides=roadside(tile);
  barriers.colliders.push(...sides.colliders);
  meshes.push(...track.meshes,...barriers.meshes,...retaining.meshes,...sides.meshes);
  yield;
  const cars=parkCars(observed.stalls,bounds,tile.height,.46,tile.origin,observed.seen);
  parking.stalls.push(...observed.rows);
  // Lanes are for traffic and walkers near the player: a tile built in stages makes them with its close detail (world/worker.js).
  const {lanes,links}=tile.stage===2?{lanes:[],links:[]}:laneSet(tile);
  yield;
  const coverBounds=bounds.map((v,i)=>i<2?v-COVER_PAD:v+COVER_PAD);
  // The plant kit's crown reading, which the cover reads first, in pieces of its own.
  // Delegated, so a step can hand a promise to the worker and get its answer back (the scout's crown reading).
  if (tile.imagery) yield* evidenceSteps(tile);
  const read=readCover(tile,area,1,{taken:(x,z)=>{const c=code(x,z);return c>0 && c!==CODE.rock || built(x,z)>0;},isRoad:(x,z)=>code(x,z)===CODE.road,lawn:ballparks(tile)});
  // The crowns are known now: which line each slab lies along, and what hangs over it.
  const laid=laidLines(tile,tile.frontLines),crowned=crownOver(tile);
  for (const [i,m] of meshes.entries()) if (LAID_ON[m.material]) meshes[i]=layOut(m,laid.filter(l=>(l.kind===LAID.drive)===(LAID_ON[m.material]==='drive')),tile.origin,crowned);
  tile.talus=talusOf(tile);
  if (rock || tile.talus) stonyCover(read,rock,code,tile.talus);
  bankCover(read,base,tile.yardBanks);
  shoreCover(read,water,tile.origin);
  tile.coverAt=cellAt(read.grid);
  const aggregate=network.edges.some(e=>e.freeway || e.cls==='trunk')?createGrid(coverBounds,1,Uint8Array):null;
  const age=pavementAge(tile,coverBounds,COVER_SIZE,aggregate);
  repairStrips(tile,age,coverBounds,COVER_SIZE);
  const maps=weightMaps(read,coverBounds,COVER_SIZE,water);
  tile.verge=regions.road.length?readVerge(tile,read,roadOnly ?? toPlain):null;
  if (regions.road.length) shoulders(maps,coverBounds,tile,read,roadOnly ?? toPlain,toCurbed,clearance,tile.verge);
  const bare=bareOf(coverBounds,code,built,maps,aggregate);
  const cover={...packCover(maps,age,bare,shoreCode(water,coverBounds,COVER_SIZE)),bounds:coverBounds,lush:lushKnots(tile,tile.bounds)};
  const seen=tile.evidence?.coarseColor;
  if (seen && tile.imagery) cover.rock=bareAmong(rockCountry({height:tile.rawHeight,color:seen,origin:tile.origin},coverBounds,COVER_SIZE),rock,tile.rawHeight,coverBounds,COVER_SIZE);
  sheetAge(sheet,cover);
  tile.cover=cover; // plants add trunk rings, beds and edges to it
  yield;
  const crag=buildRock(tile,rock,field.base);
  meshes.push(...crag.meshes);
  tile.groundSolids=[...decks.colliders,...barriers.colliders,...track.colliders,...retaining.colliders,...crag.colliders];
  return {cover,meshes,instances:[...cars.instances,...track.instances,...crag.instances,...held.instances],colliders:[...decks.colliders,...barriers.colliders,...track.colliders,...retaining.colliders,...crag.colliders,...cars.colliders],
    meta:{...(yardWalls.length?{ledges:bladeless(yardWalls,bounds)}:{}),crossingAxes:tile.crossingAxes,railOps:track.railOps,arrows:paint.placed ?? [],lanes,links,walks:openWalks(ownedWalks(vectors.paths,bounds,tile.walkPlan),surfaceAt),triangles,streets:{...(tile.streetPlan2?{ms:tile.streetPlan2.ms,error:tile.streetPlan2.error}:{}),edges:streetEdges(network.edges,bounds)},waterBodies:waterMeta(tile,water),stalls:parking.stalls.length,lotStalls:packStalls(parking.stalls,bounds),decisions:tile.decisions ??={}}};
}
