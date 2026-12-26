// Lot planner. Each lot is planned whole, once (lots/grid.js: one axis, slant, pitch, phase, and the bands of its rows),
// and laid on the ground this tile sees (lots/lay-grid.js): every stall is a slot of its lot's grid, rows are runs of whole
// stalls between real obstacles, islands stand where the photograph shows planting. The photograph chooses the plan's
// parameters. On open paving, require an observed row before filling a run.
import {pointAt,project,samples} from '../../../core/line.js';
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {hashPoint} from '../../../core/rng.js';
import {fixedOf} from '../../../core/fixed.js';
import {isMinor} from '../../roads/network.js';
import {Bins,StallSet,collide,comesNear,corners} from './stalls.js';
import {readEvidence} from '../evidence.js';
import {dressForecourt,dressLane,planService} from './service.js';
import {planExits,planFireLanes} from './marks.js';
import {rigLots} from './trucks.js';
import {mappedLots,seenLots} from './whole.js';
import {AISLE as GRID_AISLE,PITCH as GRID_PITCH,insideAny,planGrid,spanOf,outlineAxis} from './grid.js';
import {occupied,parkedAt} from './read-lot.js';
import {PIECE,aisleGroups,canopyRows,driveRows,stripedRun} from './loose.js';
import {fitCaps,layGrid} from './lay-grid.js';
import {pocketBorders} from './pockets.js';
import {lotInterfaces} from './row-ends.js';
import {flushApproach,rectangle,reserved as overlapsWalk} from './storefront.js';
import {inventoryRows} from './inventory.js';
import {entranceBeds} from './entrance-beds.js';
import {entranceRows} from './entrance-rows.js';
import {shopFrontages} from './frontage.js';
import {bankCaps} from './bank-caps.js';
import {mappedBend} from './radial.js';
import {aisleBays} from './aisle-bays.js';
import {angledBanks} from './bands.js';
import {edgeRows,wallRows} from './edges.js';
import {arcFamilies} from './arcs.js';
import {decide} from '../../../world/feature-evidence.js';
import * as clip from '../clip.js';
import {cellAt,createGrid,fillRegion} from '../raster.js';

export const PITCH=GRID_PITCH,AISLE=GRID_AISLE;
/** Math.hypot(...)<r, with the root left out where it is plain. */
const within=(p,x,z,r)=>{const dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;return d<r*r*.999999 || d<r*r*1.000001 && Math.hypot(dx,dz)<r;};

/**
 * Plans one window. blocked(x,z): through roads, buildings, water. paved(x,z): lot pavement. region: all lot paving
 * (clip region); building(x,z): footprints.
 */
export function planLots(tile,network,blocked,paved,{region=null,building=null,hard=null}={}) {
  const evidence=readEvidence(tile),through=[],aisles=[];
  for (const e of network.edges) {
    if (!isMinor(e) || e.bridge || !overlaps(e.box,tile.padded,12)) continue;
    if (e.service==='parking_aisle') aisles.push(e);
    else if (e.service!=='driveway' && e.cls!=='unknown' && e.cls!=='track') through.push(e);
  }
  const service=planService(tile);
  for (const l of service.lanes) through.push({points:l.points,half:l.half,box:l.box,service:'lane',cls:'service'});
  const edgeBins=new Bins(16);
  for (const e of [...through,...aisles]) for (const p of samples(e.points,4)) edgeBins.add({x:p.x,z:p.z,e});
  const nearEdges=(x,z,r)=>{const out=new Set();for (const p of edgeBins.near(x,z,r+4)) if (within(p,x,z,r+4)) out.add(p.e);return out;};
  const open=(x,z)=>paved(x,z) && !blocked(x,z);
  // A stall's own ground (lay-grid.js judge) is the lot paving grown 0.75 m, on a quarter-metre raster: maps trace a lot
  // at the paint ends, and the 1 m paving raster's cell centres drop the outline's last half metre. Streets, roads, water
  // and buildings (blocked) refuse as before.
  let edge=null;
  if (region?.length) {const g=createGrid(tile.padded,.25,Uint8Array);fillRegion(g,clip.offset(region,.75),1);edge=cellAt(g);}
  const roofed=(x,z)=>service.forecourts.some(c=>insidePolygon(x,z,{outer:c.outer,holes:[]}));
  // Rows along mapped aisles and drives may stand on any paving: a lot the map does not outline is often read as paved ground.
  const anyPaving=hard?(x,z)=>(paved(x,z) || hard(x,z)) && !blocked(x,z):open;
  const stand=edge?(x,z)=>(paved(x,z) || edge(x,z)) && !blocked(x,z):open;
  const standAny=edge && hard?(x,z)=>(paved(x,z) || hard(x,z) || edge(x,z)) && !blocked(x,z):hard?anyPaving:stand;
  const inTraffic=travelSpace(network.edges,tile.padded);
  const {stalls,islands:offered,rows,grids,hatches,walks,borders,aprons,mapped}=layLots(tile,{open,blocked,anyPaving,stand,standAny,region,building:building ?? blocked,evidence,service,roofed,inTraffic});
  const set=new StallSet(stalls);
  // The car spacing check shrinks bays by 22 cm. A raised island must
  // respect the paint itself, including the splayed end of a radial bay.
  const clear=(ring,x,z)=>{
    let reach=0;
    for (const [a,b] of ring) reach=Math.max(reach,Math.hypot(a-x,b-z));
    return !set.bins.some(x,z,reach+8,p=>Math.hypot(p.x-x,p.z-z)<reach+p.reach+.1 && collide(ring,corners(p,.015)));
  };
  const islands=fitCaps(offered,clear);
  for (const p of stalls) p.occupied=occupied(p,evidence,tile.imagery);
  const marks=planExits(tile,network,paved),furniture=[];
  marks.hatches=hatches;
  marks.walks=walks;
  marks.aprons=aprons;
  for (const a of aprons) if (a.front) {
    for (const k of [-1,1]) {
      const offset=k*(a.wide/2-.45);
      const x=a.x+a.fx*.55-a.fz*offset,z=a.z+a.fz*.55+a.fx*offset;
      if (Math.hypot(x-a.door.x,z-a.door.z)>2.2)
        furniture.push({kind:'lot.bollard',x,z,yaw:0,solid:true,radius:.1,height:1});
    }
  }
  for (const lane of service.lanes) {
    const free=(ring,x,z,r)=>clear(ring,x,z) && !islands.some(i=>Math.hypot(i.x-x,i.z-z)<r+4 && collide(i.ring,ring));
    const crossings=[...(tile.vectors.roads ?? []),...(tile.vectors.paths ?? [])].filter(q=>
      q!==lane.way && q!==lane.entry && !q.bridge && !q.tunnel && overlaps(q.box,lane.box,8));
    const reserved=[...hatches,...(walks ?? []),...aprons];
    const clearSite=(x,z)=>!crossings.some(q=>comesNear(q.points,x,z,q.cls==='service'?2.7:1.4)) &&
      !reserved.some(q=>insidePolygon(x,z,{outer:q.ring,holes:[]}));
    const dress=dressLane(lane,open,free,clearSite);
    if (dress.edge.length>=2) (marks.queues??=[]).push(dress.edge);
    islands.push(...dress.islands);furniture.push(...dress.furniture);marks.arrows.push(...dress.arrows);marks.words.push(...dress.words);
  }
  for (const court of service.forecourts) {
    const roads=tile.vectors.roads.filter(r=>!r.bridge && !r.tunnel && r.cls==='service');
    const addNose=q=>{
      if (!q.ring.every(([x,z])=>open(x,z)) || !clear(q.ring,q.x,q.z) ||
          roads.some(r=>comesNear(r.points,q.x,q.z,2.8)) ||
          overlapsWalk(q,[...court.approaches,...aprons,...hatches,...(walks ?? [])]) ||
          islands.some(i=>collide(i.ring,q.ring))) return false;
      islands.push(q);
      return true;
    };
    furniture.push(...dressForecourt(court,open,(x,z)=>open(x,z)?'parking':blocked(x,z)?'blocked':'ground',addNose));
  }
  marks.words.push(...planFireLanes(tile,open).filter(q=>{let n=0;for (const s of set.bins.near(q.x,q.z,30)) if (!s.gone && ++n>7) return true;return false;}).filter(q=>set.free([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q.x+a,q.z+b]),q.x,q.z,6)));
  return {stalls,islands,set,open,nearEdges,marks,furniture,service,rows,grids,borders,aprons,mapped};
}

/** Lines a row may not run across: service roads, footways, and aisles that cross the rows. Streets are paving of their own (blocked). */
function linesOf(tile) {
  const out=new Bins(16);
  for (const r of tile.vectors.roads ?? []) {
    if (r.bridge || r.tunnel || r.cls!=='service' || !overlaps(r.box,tile.padded,20)) continue;
    const aisle=r.cls==='service' && (r.service==='parking_aisle' || !r.service);
    // Half the paved width a service way keeps clear: its own where mapped, else what that kind usually is.
    const half=r.width?Math.max(1.4,Math.min(4,r.width/2)):{alley:1.8,driveway:1.6,'drive-through':1.8,emergency_access:2,parking_aisle:2.6}[r.service] ?? 2.6;
    segs(r.points,q=>out.add({...q,half,aisle}));
  }
  for (const p of tile.vectors.paths ?? []) if (!p.bridge && !p.tunnel && !p.crosswalk && overlaps(p.box,tile.padded,4) && /footway|path|pedestrian|cycleway/.test(p.cls ?? p.kind ?? 'footway')) segs(p.points,q=>out.add({...q,half:.9,aisle:false}));
  return out;
}
function segs(points,add) {
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
    const n=Math.max(1,Math.ceil(l/8));
    for (let k=0;k<n;k++) {const a=k/n,b=(k+1)/n;add({ax:ax+(bx-ax)*a,az:az+(bz-az)*a,bx:ax+(bx-ax)*b,bz:az+(bz-az)*b,x:ax+(bx-ax)*(a+b)/2,z:az+(bz-az)*(a+b)/2,l:l/n});}
  }
}
const segDistance=({ax,az,bx,bz},x,z)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));return Math.hypot(ax+dx*t-x,az+dz*t-z);};
function stripOf(q,half) {
  const a=half*(q.bz-q.az)/q.l,b=half*(q.bx-q.ax)/q.l;
  return [[q.ax-a,q.az+b],[q.bx-a,q.bz+b],[q.bx+a,q.bz-b],[q.ax+a,q.az-b]];
}

// Service drives share the parking surface, so the street raster does
// not exclude them. Protect the smoothed travel lanes at bends and
// junctions too. A parallel bay needs a shoulder outside the carriageway.
export function travelSpace(edges,box) {
  const bins=new Bins(16);
  const street=node=>node?.edges?.some(({edge})=>!isMinor(edge) && !edge.bridge && !edge.tunnel);
  for (const e of edges) {
    if (e.cls!=='service' || e.bridge || e.tunnel || !(e.half>0) || !overlaps(e.box,box,12)) continue;
    // The aerial width of a parking aisle often includes the mouths
    // of the bays. Its mapped centre can drift from their painted line.
    // Through drives need the full two-way clearance.
    const half=Math.min(e.half,e.oneway || e.service==='parking_aisle' || e.service==='driveway'?1.65:2.6);
    const entrance=street(e.a) || street(e.b),wide=e.half>=4;
    if (!entrance && !wide) continue;
    segs(e.points,q=>{
      if (q.l<.01) return;
      bins.add({...q,half,wideHalf:e.half,road:entrance && stripOf(q,half),shoulder:wide && stripOf(q,e.half)});
    });
  }
  return p=>{
    const parallel=p.kind==='parallel';
    let ring;
    return bins.some(p.x,p.z,16,q=>{
      // Internal aisles already have a centreline cut. A wider drive
      // can fit another travel lane where a parallel row was inferred,
      // including beyond a split at the first junction.
      const strip=parallel?q.shoulder:q.road;
      if (!strip || parallel && Math.abs((q.bx-q.ax)*p.fx+(q.bz-q.az)*p.fz)<=.82*q.l) return false;
      const half=parallel?q.wideHalf:q.half;
      if (!within(q,p.x,p.z,half+p.depth/2+p.pitch/2+4) ||
          segDistance(q,p.x,p.z)>half+p.depth/2+p.pitch/2) return false;
      ring??=corners(p,parallel?.05:.28);
      return collide(ring,strip);
    });
  };
}

// A trailer reverses toward the water. Reserve the dry apron and two
// combinations behind it before accepting paint or survey detections.
export function launchApproaches(recipes) {
  const turns=[];
  for (const {ramp} of recipes ?? []) {
    if (!(ramp?.l>0 && ramp.w>0)) continue;
    const {x,z,yaw,l,w}=ramp,dx=Math.sin(yaw),dz=Math.cos(yaw);
    const reach=l*.66+26;
    turns.push(rectangle(x-dx*reach/2,z-dz*reach/2,dx,dz,reach,w+4));
  }
  return turns;
}

/** Every lot reaching the window, planned whole and laid on what the window shows. */
function layLots(tile,{open,blocked,anyPaving,stand=open,standAny=anyPaving,region,building,evidence,service,roofed,inTraffic}) {
  const mapped=mappedLots(tile),courts=service.forecourts.length?clip.polygonRegion(service.forecourts.map(c=>({outer:c.outer}))):[];
  const lots=[...mapped,...seenLots(tile,region,mapped,courts.length?[courts]:[])];
  const lines=linesOf(tile),place=tile.origin && !tile.degraded?.length?`${tile.origin.centerLat},${tile.origin.centerLon}`:null;
  // Reserve the swept lane before fitting either a rectangular grid or
  // individual rows. A stall centre alone misses the corners at a bend.
  const queue=new Bins(12);
  for (const lane of service.lanes) {
    // At the merge the car's nose has travelled half a body past the
    // centreline endpoint. A perpendicular bay can otherwise close it.
    const end=pointAt(lane.points,lane.total);
    const through=[...lane.points,[end.x+end.dx*2.5,end.z+end.dz*2.5]];
    segs(through,q=>{
      if (q.l>.01) queue.add({...q,ring:stripOf(q,lane.half)});
    });
  }
  for (const c of service.forecourts) for (const q of c.approaches) queue.add(q);
  const circulation=service.lanes.length || service.forecourts.length;
  const inQueue=(x,z,ring)=>queue.some(x,z,19,q=>collide(q.ring,ring));
  // Planting is green on the block's own scale and green in itself: pale concrete can read half green on the first alone.
  const green=(x,z)=>(evidence?.veg(x,z) ?? 0)>.42 && (tile.imagery?.ndvi(x,z) ?? 1)>.02;
  // A planter at the photograph's own resolution (a row's end cap, lay-grid.js): rock, mulch or leaves, not grey paving. Asphalt
  // and concrete are grey (saturation under 0.17; NDVI to about 0.13 on a weathered desert lot); tan rock and shrubs are not.
  const rgb=[0,0,0],planter=tile.imagery?(x,z)=>{
    const c=tile.imagery.color(x,z,rgb),n=tile.imagery.ndvi(x,z);
    // A crown is dark (under 80): it overhangs stalls and aisles alike, and says nothing of where the kerb runs.
    if (!c || c[0]+c[1]+c[2]<240) return false;
    const hi=Math.max(c[0],c[1],c[2]);
    return (n ?? 0)>.2 || (hi-Math.min(c[0],c[1],c[2]))/Math.max(40,hi)>.17;
  }:null;
  // The photograph at a point, for mulch and gravel ends (lay-grid.js): its saturation and NDVI, whether it is warm (brown, tan
  // or leafy: no bluer than green, no greener than red by much) and whether it is dark (a crown or its shade). -> or null
  const photo=tile.imagery && ((x,z)=>{
    const c=tile.imagery.color(x,z,rgb);
    if (!c) return null;
    const hi=Math.max(c[0],c[1],c[2]);
    return {L:(c[0]+c[1]+c[2])/3,sat:(hi-Math.min(c[0],c[1],c[2]))/Math.max(40,hi),ndvi:tile.imagery.ndvi(x,z) ?? 0,warm:c[1]>=c[2] && c[0]>=c[1]-12,dark:c[0]+c[1]+c[2]<240};
  });
  // The trees standing in the lot: LiDAR tops over 4 m that the photograph shows leafy, as K2 round 3's tree tops (so a lamp or a
  // box truck is no tree), each with its crown's reach (lay-grid.js: a crowned cap keeps the trunk's ground; under the crown the
  // photograph says nothing of the kerb). Leafy against the paving round it: mean NDVI on a 2 m disc 0.05 over the median of a
  // ring 6-8 m out, or over 0.05 outright. The NAIP surveys the game is served differ in their NDVI scale (asphalt reads -0.15
  // in one and -0.4 in another), so a bar fixed on one misses the trees of the other.
  const ndviAt=(x,z)=>tile.imagery.ndvi(x,z);
  const tops=(tile.lidar?.canopies ?? []).filter(t=>t.height>4 && tile.imagery && (()=>{
    let n=0,sum=0;
    for (const [a,b] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4],[1,1],[1,-1],[-1,1],[-1,-1]]) {const v=ndviAt(t.x+a,t.z+b);if (v!=null) {n++;sum+=v;}}
    if (!n) return false;
    const ring=[];
    for (let k=0;k<16;k++) for (const r of [6,8]) {const v=ndviAt(t.x+r*Math.cos(k*Math.PI/8),t.z+r*Math.sin(k*Math.PI/8));if (v!=null) ring.push(v);}
    ring.sort((a,b)=>a-b);
    return sum/n>.05 || ring.length>4 && sum/n>ring[ring.length>>1]+.05;
  })()).map(t=>({x:t.x,z:t.z,radius:t.radius ?? 2}));
  const forRigs=rigLots(tile),solid=(tile.vectors.nearBuildings ?? []).filter(b=>b.outer);
  const nearBuilding=(x,z,r)=>solid.some(b=>x>b.box[0]-r && x<b.box[2]+r && z>b.box[1]-r && z<b.box[3]+r);
  const stalls=[],islands=[],rows=[],grids=new Map(),placed=new Bins(12),hatches=[];
  // A hatched no-parking end (lay-grid.js hatchedEnd) is flush paint: no stall of a later grid stands on it, and no island.
  const hatched=(x,z)=>hatches.some(q=>Math.hypot(q.x-x,q.z-z)<(q.long+q.wide)/2 && insidePolygon(x,z,{outer:q.ring,holes:[]}));
  const lanes=storefrontLanes(tile,open);
  const {banks,aprons}=shopFrontages(tile,service,photo,anyPaving);
  const turns=[...launchApproaches(tile.ruralPlan),...banks.flatMap(b=>b.turns ?? [])];
  // The canopy shadow and pump markings can resemble a short bank.
  // Leave a full vehicle length beyond the ends of the covered area.
  const pumpEnds=service.forecourts.filter(c=>c.islands.length).map(c=>[...c.outer,c.outer[0]]);
  const inTurn=p=>overlapsWalk(p,turns) || pumpEnds.some(line=>comesNear(line,p.x,p.z,5.2));
  // A stall stands in the lane where its middle does (a whole-stall test cost Denver a real stall at a band's edge).
  const inLane=p=>lanes.some(l=>p.x>l.box[0] && p.x<l.box[2] && p.z>l.box[1] && p.z<l.box[3] && insidePolygon(p.x,p.z,l));
  // A surveyed tree stands on an island. Check the trunk in the stall
  // frame, not the canopy radius (a crown can shade a parked car).
  const trunks=new Bins(8),reserved=new Bins(12);
  for (const t of tops) trunks.add(t);
  const onIsland=p=>trunks.some(p.x,p.z,p.kind==='tow'?9:5,t=>{
    const dx=t.x-p.x,dz=t.z-p.z,sin=Math.abs(p.fx*p.uz-p.fz*p.ux);
    return Math.abs(dx*p.uz-dz*p.ux)<=p.depth*.51*sin && Math.abs(dx*p.fz-dz*p.fx)<=p.pitch*.54*sin;
  });
  const localFor=(lot,grid,claims,ground,near=null,stood=ground)=>{
    const rig=forRigs.some(l=>`m:${l.id}`===lot.key);
    const cut=(x,z,r)=>{
      for (const q of lines.near(x,z,r+12)) {
        // Aisles along the rows lie in the bands between them; a drive a row is laid along is its aisle.
        // Under a canopy the roof says where the stalls are: no lane drawn along it cuts them.
        const along=Math.abs(((q.bx-q.ax)*grid.c+(q.bz-q.az)*grid.s)/Math.hypot(q.bx-q.ax,q.bz-q.az) || 0);
        if ((q.aisle || grid.source==='drive') && along>.97 || grid.source==='canopy' && along>.96) continue;
        if (segDistance(q,x,z)<q.half+r+.3) return true;
      }
      return false;
    };
    const fenced=(x,z)=>!rig || nearBuilding(x,z,30);
    return {window:tile.padded,open:(x,z)=>ground(x,z) && !roofed(x,z),stand:(x,z)=>stood(x,z) && !roofed(x,z),green,planter,photo,tops,building,cut,
      claims:(x,z)=>claims(x,z) && fenced(x,z),near:near && ((x,z)=>near(x,z) && fenced(x,z))};
  };
  const lay=(lot,grid,claims,confirm=null,ground=open,near=null)=>{
    grids.set(grid.key ?? lot.key,grid);
    const laid=layGrid(grid,lot,localFor(lot,grid,claims,ground,near,ground===open?stand:ground===anyPaving?standAny:ground));
    for (const row of laid.rows) {
      const approach=flushApproach(row,grid,laid.hatches);
      // Where two grids meet, the one laid first keeps its stalls.
      let keep=row.stalls.filter(p=>{
        if (confirm && !confirm(p,row)) return false;
        if (grid.pocket && parkedAt(tile.lidar?.vehicles,p.x,p.z,p.fx,p.fz,p.ux,p.uz)?.tall) return false;
        const h=grid.halves[row.half];
        // Keep a car obscuring the last separator. Resolve these end
        // reservations after the broad hatch and cap planners saw the row.
        if ((p.k<h.first && approach!==-1 || p.k>h.last && approach!==1) && !occupied(p,true,tile.imagery)) return false;
        if (!lot.mapped && grid.source!=='canopy' && onIsland(p)) return false;
        if (hatched(p.x,p.z) || inTraffic(p) || inTurn(p)) return false;
        if (aprons.length && overlapsWalk(p,aprons)) return false;
        const ring=corners(p,.2);
        if (circulation && inQueue(p.x,p.z,corners(p))) return false;
        return !placed.some(p.x,p.z,12,q=>collide(ring,q.ring));
      });
      // A store front's drive lane (storefrontLanes: only where the photograph shows the lane bare) holds no stall, unless this run
      // shows parking there itself: cars in more than one of its stalls in five (read-lot.js occupied), or stripes along it.
      const lane=keep.filter(inLane);
      if (lane.length) {
        const us=lane.map(p=>p.x*grid.c+p.z*grid.s),h=grid.halves[row.half];
        const cars=lane.reduce((n,p)=>n+(occupied({...p,depth:p.depth ?? grid.depth},true,tile.imagery) ? 1 : 0),0);
        if (cars*5<=lane.length && !(h && stripedRun(grid,h,Math.min(...us)-grid.pitch/2,Math.max(...us)+grid.pitch/2,tile.imagery))) keep=keep.filter(p=>!inLane(p));
      }
      for (const part of splitRuns(row,keep)) {
        if (!lot.mapped && tile.imagery && (grid.source==='drive' || grid.source==='photo')) {
          const h=grid.halves[row.half],u=part.stalls.map(p=>p.x*grid.c+p.z*grid.s);
          const cars=part.stalls.filter(p=>{
            const survey=parkedAt(tile.lidar?.vehicles,p.x,p.z,p.fx,p.fz,p.ux,p.uz);
            if (survey?.car) return true;
            if (!occupied(p,true,tile.imagery)) return false;
            // A uniform building shadow or a pale concrete walk has no
            // glass/body contrast down the length of the stall.
            const L=[-1.75,-1,0,1,1.75].map(f=>photo(p.x+p.fx*f,p.z+p.fz*f)?.L);
            if (!(Math.max(...L)-Math.min(...L)>42)) return false;
            return [-1,0,1].some(f=>{
              const x=p.x+p.fx*f,z=p.z+p.fz*f;
              return Math.abs(photo(x,z)?.L-(photo(x-p.ux,z-p.uz)?.L+photo(x+p.ux,z+p.uz)?.L)/2)>20;
            });
          });
          if (grid.source==='drive' && part.stalls.every(p=>nearBuilding(p.x,p.z,6)) && cars.length<part.stalls.length*.4) continue;
          if (grid.source==='photo' && part.stalls.length<=9 && part.stalls.some(p=>reserved.some(p.x,p.z,12,q=>
            Math.hypot(q.x-p.x,q.z-p.z)<12 && Math.abs(p.ux*q.ux+p.uz*q.uz)<.6)) && cars.length<part.stalls.length*.6) continue;
          if (cars.length<Math.max(2,part.stalls.length*.25) && !stripedRun(grid,h,Math.min(...u)-grid.pitch/2,Math.max(...u)+grid.pitch/2,tile.imagery)) continue;
        }
        part.grid=grid;part.lot=grid.key ?? lot.key;
        rows.push(part);
        for (const p of part.stalls) {p.row=part;p.lot=part.lot;p.style=grid.style;stalls.push(p);}
      }
    }
    for (const row of rows) if (row.grid===grid) for (const p of row.stalls) placed.add({x:p.x,z:p.z,ring:corners(p,.2)});
    hatches.push(...laid.hatches.filter(q=>!hatched(q.x,q.z)));
    // An island closes a row: where every row of its module has gone, so has it.
    islands.push(...laid.islands.filter(i=>rows.some(r=>r.grid===grid && r.stalls.some(p=>Math.hypot(p.x-i.x,p.z-i.z)<i.width/2+p.pitch*1.5+i.depth/2))));
  };
  const inMapped=(x,z)=>mapped.some(l=>x>=l.box[0] && x<=l.box[2] && z>=l.box[1] && z<=l.box[3] && insideAny(l.polys,x,z));
  const span=(key,grid,u0,u1)=>{
    const v=grid.halves.reduce((m,h)=>m+(h.v0+h.v1)/2,0)/grid.halves.length,[a,b]=[u0,u1].map(u=>[u*grid.c-v*grid.s,u*grid.s+v*grid.c]);
    return {key,mapped:false,polys:[{outer:[a,b],holes:[],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]}],box:[0,0,0,0]};
  };
  const within=(grid,u0,u1)=>(x,z)=>{const u=x*grid.c+z*grid.s;return u>u0 && u<u1;};
  // Under parking canopies first: their roofs hide the paint, and say where the stalls are.
  for (const q of canopyRows(tile.buildingPlan?.covers)) {
    let g=q.grid;
    const lo=Math.min(...g.halves.map(h=>h.v0))-1,hi=Math.max(...g.halves.map(h=>h.v1))+1,lot=span(q.key,g,q.u0,q.u1);
    const under=(x,z)=>{const u=x*g.c+z*g.s,v=-x*g.s+z*g.c;return u>q.u0-.5 && u<q.u1+.5 && v>lo && v<hi;};
    // One row beneath a narrow roof: it faces whichever side its stalls can be reached from.
    if (q.single) {
      const fits=t=>layGrid(t,lot,localFor(lot,t,under,open)).rows.reduce((m,r)=>m+r.stalls.length,0);
      const [a,b]=[0,1].map(i=>({...g,halves:[g.halves[i]]}));
      g=fits(b)>fits(a)?b:a;
    }
    lay(lot,g,under);
  }
  // Fit open paving between mapped lots. Keep both halves of an arc ahead of
  // tangent extensions. A later, weaker grid cannot occupy the spaces between
  // the rows, or fill a break that a tree or a crossing drive made.
  const inFitted=(x,z)=>reserved.some(x,z,5,q=>Math.hypot(q.x-x,q.z-z)<4.6);
  const groups=aisleGroups(tile.vectors.roads,tile.padded,inMapped,tile.imagery,tile.lidar?.vehicles,tile.bounds);
  const layFitted=()=>{
    const args=[tile.vectors.roads,tile.padded,inMapped,tile.imagery];
    const curves=arcFamilies(...args),edges=edgeRows(...args);
    edges.push(...wallRows(solid,...args));
    for (const {key,grid,u0,u1} of groups) {
      const h=grid.halves;
      if (grid.strength || !h.some((q,i)=>i && q.v0-h[i-1].v1>9)) continue;
      const rows=angledBanks(tile.imagery,grid.theta,u0,u1,h[0].v0-2,h.at(-1).v1+2);
      if (rows.length) edges.push({key:'b:'+key,rows});
    }
    for (const lot of lots) if (lot.whole && !lot.mapped && lot.area>700 && lot.area<6500) {
      const axis=outlineAxis(lot.polys);
      const [u0,v0,u1,v1]=spanOf(lot.polys,axis);
      // Only a compact, largely rectangular apron supplies its own axes.
      // A crescent between drives belongs to the curved family instead.
      if (lot.area<(u1-u0)*(v1-v0)*.65) continue;
      for (const theta of [axis,axis+Math.PI/2]) {
        const [a,b,c,d]=spanOf(lot.polys,theta);
        const rows=angledBanks(tile.imagery,theta,a,c,b,d);
        if (rows.length) {
          for (const row of rows) row.boundary=lot.polys;
          edges.push({key:'b:'+lot.key,rows});break;
        }
      }
    }
    const candidates=edges.flatMap(f=>f.rows.map(row=>({key:f.key,rows:[row]})));
    candidates.sort((a,b)=>b.rows[0].score-a.rows[0].score || (a.key<b.key?-1:a.key>b.key?1:0));
    for (const f of [...curves,...candidates]) placeRows(f,inMapped);
  };
  const placeRows=(f,excluded,alongAisle=false)=>{
    for (const row of f.rows) {
      const keep=row.stalls.filter(p=>{
        if (excluded(p.x,p.z) || hatched(p.x,p.z) || roofed(p.x,p.z) || blocked(p.x,p.z) || inTraffic(p) || inTurn(p)) return false;
        if (aprons.length && overlapsWalk(p,aprons)) return false;
        if (circulation && inQueue(p.x,p.z,corners(p))) return false;
        const ring=corners(p,.45);
        if (ring.some(([x,z])=>blocked(x,z))) return false;
        if (alongAisle && (ring.some(([x,z])=>!standAny(x,z)) || !anyPaving(p.x-p.fx*p.depth/2,p.z-p.fz*p.depth/2))) return false;
        if (row.boundary && ring.some(([x,z])=>!insideAny(row.boundary,x,z))) return false;
        // Tree cover often hides the head kerb from the paving classifier.
        // Never extend the mouth or the approach off a hard surface.
        if (row.parallel) {
          if (!anyPaving(p.x-p.ux*2,p.z-p.uz*2)) return false;
        } else if (ring.filter(([x,z])=>standAny(x,z)).length<3 || !anyPaving(p.x,p.z)) {
          if (row.score<.045 || (!p.shade && !row.inset && !standAny(p.x-p.fx*2.1,p.z-p.fz*2.1)) || !anyPaving(p.x-p.fx*4,p.z-p.fz*4)) return false;
        }
        if (!f.C && !row.wall && nearBuilding(p.x,p.z,3) && !p.support) return false;
        if (onIsland(p)) {
          // A canopy peak can be several metres off the trunk. Only
          // bridge it inside a row confirmed on both sides, with bare
          // ground returns throughout the middle of the bay.
          const survey=p.shade && !p.support && parkedAt(tile.lidar?.vehicles,p.x,p.z,p.fx,p.fz,p.ux,p.uz);
          if (!survey || survey.c || survey.t) return false;
        }
        if (placed.some(p.x,p.z,12,q=>collide(corners(p,.18),q.ring))) return false;
        const paint=alongAisle && corners(p,.05);
        for (const q of lines.near(p.x,p.z,14)) {
          if (paint && q.l>.01 && collide(paint,stripOf(q,q.half))) return false;
          const across=Math.abs(((q.bx-q.ax)*p.ux+(q.bz-q.az)*p.uz)/(q.l || 1))<.8;
          if (segDistance(q,p.x,p.z)<q.half+(row.parallel?1:across?1.2:q.aisle && p.angled ? .9 : 1.45)) return false;
        }
        return true;
      });
      if (row.pairedAccess && keep.length!==row.stalls.length) continue;
      for (const part of splitRuns({aisle:f.key,arc:!!f.C,head:row.head,stalls:row.stalls},keep)) {
        if (row.pairedAccess) part.pairedAccess=true;
        if (part.stalls.filter(p=>p.support).length<Math.max(2,part.stalls.length*.42)) continue;
        if (part.stalls.length<(row.inset?2:3) || f.C && part.stalls.length<5 && row.score<.055) continue;
        if (row.inset) part.inset=true;
        part.stalls=part.stalls.map(p=>({...p}));
        for (const p of part.stalls) {
          p.row=part;p.lot=f.key;p.style='single';stalls.push(p);
          placed.add({x:p.x,z:p.z,ring:corners(p,.2)});
          reserved.add(p);
        }
        rows.push(part);
      }
    }
  };
  for (const bank of banks) placeRows(bank,inMapped,true);
  lots.forEach((lot,index)=>{
    if (!lot.mapped && index===lots.findIndex(l=>!l.mapped)) layFitted();
    const earlier=lots.slice(0,index).filter(l=>l.mapped && overlaps(l.box,lot.box,2)),parts=[...lot.polys,...(lot.more ?? [])];
    const grid=lot.mapped || lot.whole?planGrid(lot,{roads:tile.vectors.roads,imagery:tile.imagery,evidence,place}):null;
    if (!grid) return;
    decide(tile,'lot',lot.key,`${grid.source} ${grid.theta.toFixed(4)} ${grid.alpha.toFixed(3)} ${grid.pitch.toFixed(3)} ${grid.phase.toFixed(2)} ${grid.halves.length}`);
    const owns=(x,z)=>insideAny(parts,x,z) && !earlier.some(l=>insideAny(l.polys,x,z));
    const bend=mappedBend(grid,lot,tile.vectors.roads,tile.imagery);
    if (bend) placeRows(bend,(x,z)=>!owns(x,z));
    else if (lot.mapped) {
      const bays=aisleBays(tile,lot);
      if (bays) {
        placeRows(bays,(x,z)=>!owns(x,z),true);
        if (bays.tow && rows.some(r=>r.aisle===bays.key)) return;
      }
    }
    const claims=(x,z)=>owns(x,z) && (lot.mapped?!bend?.covers(x,z):!inFitted(x,z));
    // A row drawn a little past the outline (its stalls' centres within 1.5 m outside) is the lot's where no other lot
    // holds that ground and the whole stall stands on paving (lay-grid.js judge).
    const grown=lot.mapped?grow(parts,1.5):null;
    for (const pocket of grid.pockets) lay(lot,pocket,claims);
    lay(lot,grid,claims,null,open,grown && ((x,z)=>insideAny(grown,x,z) && !inMapped(x,z)));
    // Sections that run another way, along their own aisles.
    // Rows along an aisle reach the paving beside the lot's drawn edge too, where no other lot holds it.
    for (const {run,grid:g} of grid.runs ?? []) lay(lot,g,(x,z)=>{const u=x*g.c+z*g.s;return u>run.u0-1 && u<run.u1+1 && (claims(x,z) || !inMapped(x,z));},null,anyPaving);
  });
  if (!lots.some(l=>!l.mapped)) layFitted();
  // Paving no outline holds: along its mapped parking aisles (one plan for aisles side by side), then along its drives.
  const shown=q=>(p,row)=>{
    const set=q.pieces?.get(row.half),u=p.x*q.grid.c+p.z*q.grid.s,range=q.ranges?.get(row.half),i=Math.floor(u/PIECE);
    // Stalls only the survey's cars admit: drawn by this tile alone (tools check that no neighbour is asked to agree).
    if (set?.byCars?.has(i)) p.byCars=true;
    return (!set || set.has(i)) && (!range || u>range[0] && u<range[1]);
  };
  for (const q of groups) {
    lay(span(q.key,q.grid,q.u0,q.u1),q.grid,(x,z)=>within(q.grid,q.u0,q.u1)(x,z) && !inMapped(x,z) && !inFitted(x,z),shown(q),anyPaving);
  }
  for (const q of driveRows(tile.vectors.roads,tile.padded,inMapped,tile.imagery,tile.lidar?.vehicles,tile.bounds)) lay(span(q.key,q.grid,q.u0,q.u1),q.grid,(x,z)=>within(q.grid,q.u0-1,q.u1+1)(x,z) && !inMapped(x,z) && !inFitted(x,z),shown(q),anyPaving);
  // Recover short painted banks only after the mapped and surveyed rows.
  const served=(x,z,r)=>placed.some(x,z,r,p=>Math.hypot(p.x-x,p.z-z)<r);
  for (const bank of entranceRows(tile,anyPaving,served)) placeRows(bank,()=>false,true);
  for (const bank of inventoryRows(tile,anyPaving)) placeRows(bank,()=>false,true);
  // A mulch or gravel end stands clear of every stall, whichever grid laid it.
  const clear=islands.filter(i=>(!i.mulch || !placed.near(i.x,i.z,i.width+i.depth).some(q=>collide(i.ring,q.ring))) && !hatches.some(q=>Math.hypot(q.x-i.x,q.z-i.z)<q.long+q.wide+i.width+i.depth && collide(i.ring,q.ring)));
  const clearBed=(x,z)=>!blocked(x,z) && !roofed(x,z) &&
    !lines.some(x,z,10,q=>segDistance(q,x,z)<q.half);
  const plan=lotInterfaces(tile,{stalls,islands:clear,rows,grids,hatches},{open,photo,tops,clearBed});
  plan.mapped=mapped.filter(l=>l.accessible!=null || l.lit==='no');
  plan.islands.push(...bankCaps(plan,mapped,tile.vectors.paths ?? [],open,clearBed));
  if (circulation) {
    plan.islands=plan.islands.filter(i=>!inQueue(i.x,i.z,i.ring));
    plan.hatches=plan.hatches.filter(h=>!inQueue(h.x,h.z,h.ring));
    if (plan.walks) plan.walks=plan.walks.filter(w=>!inQueue(w.x,w.z,w.ring));
  }
  entranceBeds(tile,anyPaving,building,bed=>{
    if (inTurn(bed) || inQueue(bed.x,bed.z,bed.ring)) return false;
    if ([...plan.islands,...plan.hatches,...(plan.walks ?? []),...aprons].some(p=>collide(bed.ring,p.ring))) return false;
    if (placed.some(bed.x,bed.z,14,p=>collide(bed.ring,p.ring))) return false;
    for (let d=-bed.depth/2;d<=bed.depth/2;d+=.5) for (const w of [-.9,0,.9]) {
      if (!clearBed(bed.x+d*bed.fx-w*bed.fz,bed.z+d*bed.fz+w*bed.fx)) return false;
    }
    plan.islands.push(bed);
    return true;
  });
  plan.borders=pocketBorders(plan.rows,planter,clearBed);
  plan.aprons=aprons;
  if (aprons.length) {
    plan.islands=plan.islands.filter(i=>!overlapsWalk(i,aprons));
    plan.hatches=plan.hatches.filter(i=>!overlapsWalk(i,aprons));
  }
  return plan;
}
/**
 * The drive lane along a large store's front (a fire lane: no stall stands in it). For each lot-facing wall of a shop over
 * 2500 m2 with a door, facing the way its door does: the band from the wall to the far edge of the first drive aisle along it,
 * past the walk (to where the lot's paving begins, or where the photograph's pale walk meets the lot's darker paving),
 * the mapped service or parking aisle beyond the walk where there is one (its half width, or 3.65 m), and at least a 7.3 m
 * two-way aisle past the walk (at least 1.5 m). Only bands the photograph shows bare (below). -> [{outer,holes,box}]
 */
export function storefrontLanes(tile,open) {
  const plan=tile.buildingPlan,out=[],rgb=[0,0,0];
  if (!plan?.frontage?.length) return out;
  const L=tile.imagery?(x,z)=>{const c=tile.imagery.color(x,z,rgb);return c?(c[0]+c[1]+c[2])/3:null;}:null;
  const kinds=new Map((plan.buildings ?? []).map(b=>[b.id,b])),byId=new Map();
  for (const b of [...(tile.vectors.nearBuildings ?? []),...(tile.vectors.built ?? [])]) if (b.outer && !byId.has(b.id)) byId.set(b.id,b);
  const aisles=(tile.vectors.roads ?? []).filter(r=>r.cls==='service' && !/^(driveway|drive-through)$/.test(r.service ?? '') && !r.bridge && !r.tunnel);
  for (const f of plan.frontage) {
    if (!f.door || !/^(retail|bigbox|strip|pad|mainstreet)$/.test(f.kind) || (kinds.get(f.id)?.f?.area ?? 0)<=2500) continue;
    const b=byId.get(f.id),ring=b?.outer;
    if (!ring || ring.length<3) continue;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],c=ring[(i+1)%ring.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);
      if (l<4) continue;
      const tx=dx/l,tz=dz/l;
      // Outward: the side away from the footprint.
      let nx=-tz,nz=tx;
      const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;
      if (insidePolygon(mx+nx*.5,mz+nz*.5,{outer:ring,holes:[]})) {nx=-nx;nz=-nz;}
      if (nx*f.door.dirX+nz*f.door.dirZ<Math.cos(25*Math.PI/180)) continue;
      // The walk: from the wall to where the lot's paving begins (the map's wall may stand metres behind a canopy), at a quarter,
      // half and three quarters along; at least 1.5 m. No paving within 12 m: the wall faces no lot.
      const walks=[.25,.5,.75].map(q=>{for (let d=.5;d<=12;d+=.5) if (open(a[0]+dx*q+nx*d,a[1]+dz*q+nz*d)) return d;return Infinity;}).sort((p,q)=>p-q);
      if (!(walks[1]<=12)) continue;
      // ... or, where the lot's outline takes in the walk, to where the photograph's pale walk gives way to the lot's own darker
      // paving (its median 10-30 m out): two readings in a row within 20 levels of it.
      let seen=0;
      if (L) {
        const lot=[];
        for (const q of [.25,.5,.75]) for (let d=10;d<=30;d+=2) {const v=L(a[0]+dx*q+nx*d,a[1]+dz*q+nz*d);if (v!==null) lot.push(v);}
        lot.sort((p,q)=>p-q);
        const base=lot.length>=12?lot[lot.length>>1]:null;
        if (base!==null) seen=[.25,.5,.75].map(q=>{
          let low=0;
          for (let d=.5;d<=12;d+=.5) {const v=L(a[0]+dx*q+nx*d,a[1]+dz*q+nz*d);if (v!==null && v<=base+20) {if (++low===2) return d-1;} else low=0;}
          return 0;
        }).sort((p,q)=>p-q)[1];
      }
      const walk=Math.max(1.5,walks[1]-.5,seen);
      // The first aisle along this wall: a mapped one running with it, beyond the walk, over its length; never less than a 7.3 m
      // two-way aisle past the walk (a storefront aisle is often drawn along the walk itself).
      let depth=Infinity;
      for (const r of aisles) for (let k=1;k<r.points.length;k++) {
        const [px,pz]=r.points[k-1],[qx,qz]=r.points[k],sl=Math.hypot(qx-px,qz-pz);
        if (sl<4 || Math.abs(((qx-px)*tx+(qz-pz)*tz)/sl)<.97) continue;
        const t=((px+qx)/2-a[0])*nx+((pz+qz)/2-a[1])*nz,s0=(px-a[0])*tx+(pz-a[1])*tz,s1=(qx-a[0])*tx+(qz-a[1])*tz;
        if (t<walk+1 || t>walk+12 || Math.max(s0,s1)<0 || Math.min(s0,s1)>l) continue;
        depth=Math.min(depth,t+(r.width?r.width/2:3.65));
      }
      depth=depth===Infinity?walk+7.3:Math.max(walk+7.3,depth);
      // Bare in the photograph: car-sized probes laid along the lane past the walk, every 3 m and 2.5 m apart across it
      // (read-lot.js occupied); a car in no more than one probe in five. A band the photograph shows parked is left to the lot.
      let cars=0,probes=0;
      for (let s=2;s<=l-2;s+=3) for (let d=walk+1.5;d<=depth-1;d+=2.5) {
        const v=occupied({x:a[0]+tx*s+nx*d,z:a[1]+tz*s+nz*d,fx:tx,fz:tz,ux:nx,uz:nz,depth:5},true,tile.imagery);
        if (v!==null) {probes++;cars+=v;}
      }
      if (probes<6 || cars*5>probes) continue;
      const outer=[a,c,[c[0]+nx*depth,c[1]+nz*depth],[a[0]+nx*depth,a[1]+nz*depth]],xs=outer.map(q=>q[0]),zs=outer.map(q=>q[1]);
      out.push({outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
    }
  }
  return out;
}

/** Polygons grown by m metres: [{outer,holes,box}]. */
function grow(parts,m) {
  return clip.toPolygons(clip.offset(clip.polygonRegion(parts.map(p=>({outer:p.outer,holes:p.holes ?? []}))),m)).map(q=>{
    const outer=clip.fromRing(q.outer),xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
    return {outer,holes:q.holes.map(clip.fromRing),box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
  });
}
/** Runs left of a row once some stalls have gone: whole runs of three or more. */
function splitRuns(row,keep) {
  if (keep.length===row.stalls.length) return [row];
  const out=[];
  let part=null;
  for (const p of keep) {
    if (part && p.k===part.k1+1) {part.k1=p.k;part.stalls.push(p);}
    else {if (part) out.push(part);part={...row,k0:p.k,k1:p.k,stalls:[p],open0:p.k===row.k0 && row.open0,open1:false};}
  }
  if (part) {part.open1=part.k1===row.k1 && row.open1;out.push(part);}
  return out.filter(r=>r.stalls.length>=3);
}

/** How many accessible stalls a lot of n stalls must have (ADA 2010, table 208.2). */
export function accessibleCount(n) {
  if (n<=0) return 0;
  if (n<=100) return Math.ceil(n/25);
  if (n<=150) return 5;
  if (n<=200) return 6;
  if (n<=500) return 6+Math.ceil((n-200)/100);
  if (n<=1000) return Math.ceil(n*.02);
  return 20+Math.ceil((n-1000)/100);
}

// A recorded count belongs to a single outline, even where several
// adjacent lots serve the same block. Retain observed paint, then place
// only the missing bays in complete rows facing nearby entrances.
function mappedAccess(plan,doors) {
  const lots=plan.mapped?.filter(l=>l.whole && Number.isInteger(l.accessible) && l.accessible>=0 &&
    (!l.capacity || l.accessible<=l.capacity));
  if (!lots?.length) return null;
  const held=new Set(),{set}=plan;
  for (const lot of lots) {
    const [w,n,e,s]=lot.box,range=Math.max(e-w,s-n)*.5;
    const stalls=range>200?set.list():set.bins.near((w+e)/2,(n+s)/2,range);
    const own=stalls.filter(p=>!p.gone && !held.has(p) && insideAny(lot.polys,p.x,p.z));
    for (const p of own) held.add(p);
    let left=lot.accessible-own.filter(p=>p.kind==='accessible').length;
    if (left<=0 || !doors.length) continue;
    const near=doors.filter(d=>d.x>w-d.reach && d.x<e+d.reach && d.z>n-d.reach && d.z<s+d.reach);
    const candidates=[];
    for (const p of own) if (!p.kind && !p.angled) {
      let dist=Infinity;
      for (const d of near) {
        const l=Math.hypot(p.x-d.x,p.z-d.z);
        if (l<d.reach && l<dist) dist=l;
      }
      if (dist<Infinity) candidates.push({p,dist});
    }
    const bank=new Set(own);
    for (const {p} of candidates.sort((a,b)=>a.dist-b.dist || a.p.x-b.p.x || a.p.z-b.p.z)) {
      if (p.kind || left<=0) continue;
      const next=[set.beside(p,-1),set.beside(p,1)].filter(q=>bank.has(q) && !q.kind && !q.angled);
      if (!next.length) continue;
      p.kind='hatch';
      for (const q of next) {q.kind='accessible';left--;if (left===0) break;}
    }
  }
  return held;
}

/**
 * Accessible stalls by the doors: as many as the lot's size asks, nearest the entrances, two to each hatched access
 * aisle, the first of every six beside an aisle wide enough for a van.
 */
export function planAccessible(plan,doors) {
  const {set}=plan,held=mappedAccess(plan,doors);
  // Reserve a pair at the receiving walk before a neighbouring shop
  // can claim this bank. A full pitch already fits the shared access aisle.
  for (const row of plan.rows ?? []) {
    const door=row.stalls[0]?.frontage;
    if (!door || row.stalls.length<3) continue;
    const choices=row.stalls.slice(1,-1).filter(p=>!p.kind && !p.gone);
    const dist=p=>Math.hypot(p.x-door.x,p.z-door.z);
    const h=choices.sort((a,b)=>dist(a)-dist(b))[0];
    if (!h || dist(h)>12) continue;
    const i=row.stalls.indexOf(h),a=row.stalls[i-1],b=row.stalls[i+1];
    if (a.gone || b.gone || a.kind || b.kind || held?.has(h) || held?.has(a) || held?.has(b)) continue;
    h.kind='hatch';a.kind=b.kind='accessible';
  }
  for (const d of doors) {
    if (set.bins.some(d.x,d.z,26,p=>!p.gone && !held?.has(p) && p.kind==='accessible' && within(p,d.x,d.z,26))) continue;
    let lot=0,have=0;
    for (const p of set.bins.near(d.x,d.z,d.reach*2.5)) if (!p.gone && !held?.has(p) && within(p,d.x,d.z,d.reach*2.5)) {lot++;if (p.kind==='accessible') have++;}
    // One count for the lot, shared by its doors: what the doors nearby already have counts.
    // A large store may have a single inferred door midway between two
    // entrances. Distribute pairs among observed walks, on their receiving
    // side. Pairs serving another shop in the same lot don't cover a walk.
    const walks=d.large?(plan.marks?.walks ?? []).filter(w=>Math.hypot(w.x-d.x,w.z-d.z)<d.reach*.75):[];
    const want=Math.max(Math.min(d.large?12:6,accessibleCount(lot))-have,Math.min(12,walks.length*2));
    const served=new Map();
    let made=0,vans=0;
    const nearby=want>0?set.bins.near(d.x,d.z,d.reach):[];
    while (made+1<want || made===0 && want>0) {
      let best=null;
      for (const p of nearby) {
        // Stripes across a second drive do not imply a receiving walk.
        // Recorded access and signed bays have already been handled.
        if (p.gone || p.kind || p.angled || p.remoteBank || held?.has(p)) continue;
        const l=Math.hypot(p.x-d.x,p.z-d.z),a=set.beside(p,1),b=set.beside(p,-1);
        if (l>=d.reach || !a || !b || a.kind || b.kind || held?.has(a) || held?.has(b)) continue;
        let score=l,walk;
        for (const w of walks) {
          const dx=p.x-w.x,dz=p.z-w.z,along=dx*w.fx+dz*w.fz-w.long/2,across=Math.abs(dx*w.fz-dz*w.fx);
          if (along<0 || along>24 || across>w.wide/2+3 || Math.abs(p.ux*w.fx+p.uz*w.fz)<.95) continue;
          const cost=along+across+(served.get(w) ?? 0)*30-d.reach;
          if (cost<score) {score=cost;walk=w;}
        }
        if (!best || score<best.score) best={score,p,a,b,walk};
      }
      if (!best) break;
      if (best.walk) served.set(best.walk,(served.get(best.walk) ?? 0)+1);
      best.p.kind='hatch';best.a.kind='accessible';best.b.kind='accessible';made+=2;
      // A van needs a wider aisle: a second hatched stall beside the first pair.
      if (made>=2 && vans*6<made) {
        const h=set.beside(best.a,1)===best.p?set.beside(best.a,-1):set.beside(best.a,1);
        if (h && !h.kind && !held?.has(h)) {h.kind='hatch';vans++;}
      }
    }
  }
}

/**
 * Cart corrals in shopping lots: one at an end of a long row, at the end by an island where there is one, in every other
 * double row or so. Decided by the row's own grid slot, so every tile agrees.
 */
export function planCorrals(plan,shop) {
  const islands=new Bins(12);
  for (const i of plan.islands) islands.add(i);
  for (const row of plan.rows ?? []) {
    // One per module end at most: the half whose heads face up the lot takes them.
    if (row.stalls.length<8 || row.head<0 || row.stalls[0].angled) continue;
    const near=p=>islands.some(p.x,p.z,p.pitch+4,i=>Math.hypot(i.x-p.x,i.z-p.z)<p.pitch+2.4);
    for (const [at,cut] of [[row.stalls[0],row.open0],[row.stalls.at(-1),row.open1]]) {
      if (cut || at.kind || !shop(at.x,at.z)) continue;
      // An inferred curb can split a continuous arc. Preserve the observed
      // bays beside it instead of turning each new end into a cart corral.
      if (row.arc && (at.support || at.occupied)) continue;
      const roll=hashPoint(...fixedOf(at.x,at.z,plan.origin).map(v=>Math.round(v*4)),61)%100;
      if (roll<(near(at)?55:22)) at.kind='corral';
    }
  }
}

/**
 * Lamps stand on planted islands, on the spine where two rows meet nose to nose, or behind the curb at the heads of a row: never
 * where a car drives or stands. Of those that could, each keeps its place unless a better one is near, so every tile agrees.
 */
export function planLamps(plan) {
  const unlit=plan.mapped?.filter(l=>l.lit==='no') ?? [];
  const dark=(x,z)=>unlit.some(l=>insideAny(l.polys,x,z));
  const list=[],bins=new Bins(24),add=(x,z,yaw,rank)=>{const l={x,z,yaw,key:rank+(hashPoint(...fixedOf(x,z,plan.origin),83)%1000)/1000};list.push(l);bins.add(l);};
  // An island kept for a standing tree (the lot kit's tree caps and wells) gives the trunk its room: no lamp.
  for (const i of plan.islands) if (i.planted && !i.wall && !i.tree && !i.queue && !dark(i.x,i.z)) add(i.x,i.z,Math.atan2(i.fx,i.fz),i.depth>8?3:2);
  for (const p of plan.stalls) {
    if (hashPoint(...fixedOf(p.x,p.z,plan.origin),84)%3 || dark(p.x,p.z)) continue;
    // On the line between two stalls, past their noses.
    const x=p.x+p.fx*(p.depth/2+.75)+p.ux*p.pitch/2,z=p.z+p.fz*(p.depth/2+.75)+p.uz*p.pitch/2;
    if (!plan.open(x,z) && !plan.open(x+p.fx*.5,z+p.fz*.5)) add(x,z,Math.atan2(p.fx,p.fz),1);
    else {
      const sx=p.x+p.fx*(p.depth/2+.02)+p.ux*p.pitch/2,sz=p.z+p.fz*(p.depth/2+.02)+p.uz*p.pitch/2;
      for (const q of plan.set.bins.near(p.x+p.fx*p.depth,p.z+p.fz*p.depth,2)) if (!q.gone && p.fx*q.fx+p.fz*q.fz<-.95 && Math.hypot(q.x-p.x-p.fx*p.depth,q.z-p.z-p.fz*p.depth)<.5) {add(sx,sz,Math.atan2(p.fx,p.fz),0);break;}
    }
  }
  const stands=l=>{
    for (const e of plan.nearEdges(l.x,l.z,4)) if (project(e.points,l.x,l.z).distance<(e.half ?? 3)*.8) return false;
    const foot=[[-.16,-.16],[.16,-.16],[.16,.16],[-.16,.16]].map(([a,b])=>[l.x+a,l.z+b]);
    if (plan.aprons?.some(a=>collide(a.ring,foot)) || plan.marks?.walks?.some(w=>collide(w.ring,foot))) return false;
    for (const q of plan.set.bins.near(l.x,l.z,5)) if (!q.gone && collide(corners(q,.2),foot)) return false;
    return true;
  };
  const fit=list.filter(stands),ok=new Set(fit);
  // One post for a small lot, and 27 m between posts of a large one.
  return fit.filter(l=>{
    for (const o of bins.near(l.x,l.z,27)) if (o!==l && ok.has(o) && Math.hypot(o.x-l.x,o.z-l.z)<27 && (o.key>l.key || o.key===l.key && (o.x<l.x || o.x===l.x && o.z<l.z))) return false;
    let stalls=0;
    for (const q of plan.set.bins.near(l.x,l.z,30)) if (!q.gone && ++stalls>7) return true;
    return false;
  });
}
export {insidePolygon};
