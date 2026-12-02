// Ground stage: street network, regions, height field, surface meshes, curbs,
// markings, lots and decks. Adds height/surfaceAt/clearance/network to the tile.
import {buildNetwork} from '../roads/network.js';
import {planControls} from '../roads/control.js';
import {buildLanes} from '../roads/lanes.js';
import {buildMarkings,WHITE,YELLOW} from '../roads/markings.js';
import {overlaps} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import * as clip from './clip.js';
import {buildRegions} from './regions.js';
import {curbStalls,drivewayStalls,planParking,paintStalls,parkCars} from './parking.js';
import {buildDecks} from './decks.js';
import {curbPacket} from './curbs.js';
import {buildBase,createField} from './field.js';
import {meshRegion,mergePackets,skirtPacket,surfacePacket} from './mesh.js';
import {blur,cellAt,createGrid,distanceTo,fillPolygon,sampler} from './raster.js';
import {splineSampler} from './field.js';
import {signedDistance} from './distance.js';
import {readCover,weightMaps} from './cover.js';
import {chooseDrives,readFinishes} from './finish.js';
import {packCover} from '../horizon.js';
import {recreationPads,recreationRegions} from '../recreation/index.js';
import {surfaceAttributes} from '../recreation/assemble.js';
import {yardPads,yardRegions} from '../yards/index.js';

const RASTER=.5,RIM=16,COVER_PAD=4,COVER_SIZE=264;
export const SURFACES=['ground','road','sidewalk','driveway','parking','path','water','building','curb','court','pool'];
const CODE=Object.fromEntries(SURFACES.map((name,i)=>[name,i]));

function waterBodies(tile) {
  const [w,n]=tile.dem.bounds,{side,step,heights}=tile.dem,out=[];
  for (const body of tile.vectors.water) {
    if (!overlaps(body.box,tile.padded)) continue;
    const values=[],grid=createGrid([w,n,w+side*step,n+side*step],step,Uint8Array);
    fillPolygon(grid,[body.outer,...body.holes],1);
    for (let i=0;i<grid.data.length;i++) if (grid.data[i]) values.push(heights[i]);
    if (values.length<3) continue;
    values.sort((a,b)=>a-b);
    const q=f=>values[Math.floor((values.length-1)*f)];
    const flat=q(.9)-q(.1)<1.6;
    const inside=distanceTo(grid,v=>v===1),outside=distanceTo(grid,v=>v===0);
    const a=sampler(inside),b=sampler(outside),box=body.box;
    out.push({body,level:Math.round(q(.35)*20)/20,flat,grid,
      distance:(x,z)=>x<box[0]-10 || x>box[2]+10 || z<box[1]-10 || z>box[3]+10?99:a(x+step/2,z+step/2)-b(x+step/2,z+step/2)});
  }
  return out;
}

// Footways a tile owns (by midpoint), for pedestrians.
function ownedWalks(paths,[w,n,e,s]) {
  return paths.filter(p=>!p.bridge && !p.crosswalk && p.cls!=='steps').filter(p=>{
    const [x,z]=p.points[p.points.length>>1];
    return x>=w && x<e && z>=n && z<s;
  }).map(p=>samples(p.points,6).map(q=>[q.x,q.z]));
}

export function generateGround(tile) {
  const {bounds,padded,vectors,imagery}=tile;
  const network=buildNetwork(vectors.roads,imagery,vectors.built);
  const controls=planControls(network,vectors);
  const regions=buildRegions(tile,network,tile.buildingPlan?.frontage ?? null,{recreation:recreationRegions(tile),yards:yardRegions(tile)});
  const water=waterBodies(tile);
  const drives=regions.drives;
  regions.drives=chooseDrives(drives,imagery,tile.region);

  const block=createGrid(padded,1,Uint8Array);
  const fill=(region,grid,value)=>{if (region.length) fillPolygon(grid,region.map(clip.fromRing),value);};
  for (const region of [regions.street,regions.road,regions.water,regions.footprints]) fill(region,block,1);
  const lotMask=createGrid(padded,1,Uint8Array);
  fill(regions.lots,lotMask,1);
  const parking=planParking(tile,network,cellAt(block),cellAt(lotMask));
  if (parking.islands.length) {
    const islands=clip.polygonRegion(parking.islands.map(i=>({outer:i.ring})));
    regions.lots=clip.subtract(regions.lots,islands);
    regions.curbed=clip.subtract(regions.curbed,islands);
    regions.ground=clip.union(regions.ground,clip.subtract(islands,regions.street,regions.road,drives,regions.walk,regions.trail,regions.water));
  }

  // Distance rasters drive the curb step, shoulder easing and clearances.
  const area=bounds.map((v,i)=>i<2?v-RIM:v+RIM);
  const codes=createGrid(area,RASTER,Uint8Array);
  fill(regions.water,codes,CODE.water);
  for (const g of regions.flats) fill(g.region,codes,g.kind==='pool'?CODE.pool:CODE.court);
  fill(regions.trail,codes,CODE.path);
  fill(regions.walk,codes,CODE.sidewalk);
  fill(drives,codes,CODE.driveway);
  fill(regions.lots,codes,CODE.parking);
  fill(regions.road,codes,CODE.road);
  fill(regions.street,codes,CODE.road);
  const curbed=createGrid(area,1,Uint8Array),openings=createGrid(area,1,Uint8Array);
  fill(regions.curbed,curbed,1);
  fill(regions.openings,openings,1);
  const outside=sampler(distanceTo(curbed,v=>v===1)),inside=sampler(distanceTo(curbed,v=>v===0)),open=sampler(distanceTo(openings,v=>v===1));
  const near=(x,z)=>{const o=outside(x,z);return o>1.2?o-.5:o-inside(x,z);};
  const signed=signedDistance(regions.curbed,area,4,near);
  const opening=signedDistance(regions.openings,area,2.5,(x,z)=>{const o=open(x,z);return o>.6?o-.5:-.2;});
  const coarse=createGrid(padded,1,Uint8Array);
  for (const region of [regions.street,regions.road,regions.lots]) fill(region,coarse,1);
  const roadDistance=sampler(distanceTo(coarse,v=>v===1));
  const base=buildBase(tile.dem,roadDistance,water.filter(b=>b.flat),[...recreationPads(tile),...yardPads(tile)]);
  const field=createField(base,{curb:signed,open:opening});

  const paved=createGrid(area,RASTER,Uint8Array);
  for (let i=0;i<codes.data.length;i++) paved.data[i]=codes.data[i]?1:0;
  const clearance=sampler(distanceTo(paved,v=>v===1));
  const footprint=createGrid(area,RASTER,Uint8Array);
  fill(regions.footprints,footprint,1);
  const code=cellAt(codes),built=cellAt(footprint);
  const surfaceAt=(x,z)=>built(x,z)?'building':SURFACES[code(x,z)];
  const roadway=(x,z)=>{const c=code(x,z);return c===CODE.road || c===CODE.parking;};
  Object.assign(tile,{network,controls,regions,field,surfaceAt,parking,
    height:(x,z)=>field.height(x,z,roadway(x,z)),clearance:(x,z)=>Math.min(12,clearance(x,z)),
    buildingDistance:sampler(distanceTo(footprint,v=>v===1))});

  const meshes=[];
  const push=packet=>{if (packet) meshes.push(packet);};
  const within=region=>clip.intersect(region,clip.rectRegion(bounds));
  // [region, material, cell, on roadway level]
  const gutter=clip.subtract(regions.street,clip.offset(clip.union(regions.street,regions.lots),-.48));
  const layers=[
    [clip.subtract(regions.street,gutter),'street',2,true],[gutter,'gutter',2,true],[regions.road,'street',2,false],
    [regions.lots,'lot',4,true],[regions.drives.asphalt,'driveAsphalt',2,false],[regions.drives.concrete,'driveConcrete',2,false],[regions.walk,'sidewalk',2,false],[regions.trail,'trail',2,false],
    [regions.ground,'ground',4,false]];
  const triangles={};
  for (const [region,material,cell,level] of layers) {
    const local=within(region);
    if (!local.length) continue;
    const packet=surfacePacket(meshRegion(local,bounds,cell),material,field,{roadway:level});
    push(packet);
    triangles[material]=(triangles[material] ?? 0)+(packet?packet.index.length/3:0);
    if (material==='ground' || material==='street' && !level) push(skirtPacket(local,bounds,cell,'ground',field,{depth:material==='ground'?.4:.25}));
    // Two tiles can read slightly different surveys: their shared edge is closed from below.
    else push(skirtPacket(local,bounds,cell,material,field,{depth:.6,roadway:level,rim:true}));
  }
  // Courts, play surfaces, pool decks and patios: one mesh, a finish per region.
  const flats=[];
  for (const g of regions.flats) {
    if (g.kind==='pool') continue;
    const packet=surfacePacket(meshRegion(within(g.region),bounds,4),'recSurface',field);
    if (packet) flats.push(Object.assign(packet,surfaceAttributes(g.finish,packet.position.length/3,(tile.seed%97)/97)));
  }
  if (flats.length) push(mergePackets(flats));
  for (const body of water) {
    const polygon=within(clip.polygonRegion([body.body]));
    if (!polygon.length) continue;
    const smooth=body.flat?null:splineSampler({...tile.dem,heights:blur(tile.dem.heights,tile.dem.side,3)});
    push(surfacePacket(meshRegion(polygon,bounds,body.flat?32:8),'water',field,{heightAt:body.flat?()=>body.level:(x,z)=>smooth(x,z)+.05}));
    if (body.flat) push(surfacePacket(meshRegion(polygon,bounds,8),'bed',field,{roadway:true}));
  }
  push(curbPacket(regions.curbed,bounds,field,'curb',(x,z)=>code(x,z)===CODE.water));
  const paint=buildMarkings(network,controls,vectors,bounds,field,surfaceAt);
  paintStalls(paint,parking.stalls,tile.seed%5===0?YELLOW:WHITE);
  push(paint.packet());
  const decks=buildDecks(tile,regions.decks,field);
  meshes.push(...decks.meshes);
  const onDrive=(x,z)=>code(x,z)===CODE.driveway;
  const extra=[...drivewayStalls(tile.buildingPlan?.frontage,onDrive),
    ...curbStalls(network.edges,bounds,(ox,oz,x,z)=>code(x,z)!==CODE.road || code(ox,oz)===CODE.driveway || code(ox,oz)===CODE.parking || code(ox,oz)===CODE.road)];
  const cars=parkCars([...parking.stalls,...extra],bounds,tile.height,.46);
  const {lanes,links}=buildLanes(network,controls,bounds);
  const coverBounds=bounds.map((v,i)=>i<2?v-COVER_PAD:v+COVER_PAD);
  const read=readCover(tile,area,1,{taken:(x,z)=>code(x,z)>0 || built(x,z)>0,isRoad:(x,z)=>code(x,z)===CODE.road});
  tile.coverAt=cellAt(read.grid);
  const finishes=readFinishes(imagery,coverBounds,COVER_SIZE,surfaceAt);
  const bare=new Uint8Array(COVER_SIZE*COVER_SIZE);
  for (let r=0;r<COVER_SIZE;r++) for (let k=0;k<COVER_SIZE;k++) {
    const x=coverBounds[0]+k+.5,z=coverBounds[1]+r+.5;
    bare[r*COVER_SIZE+k]=code(x,z) || built(x,z)?0:255;
  }
  const cover={...packCover(weightMaps(read,coverBounds,COVER_SIZE),finishes.age,bare),bounds:coverBounds};
  return {cover,meshes,instances:cars.instances,colliders:[...decks.colliders,...cars.colliders],
    meta:{lanes,links,walks:ownedWalks(vectors.paths,bounds),triangles,water:water.map(b=>b.level),stalls:parking.stalls.length}};
}
