// Street furniture: signals, signs, lamps, hydrants, mailboxes, utility lines.
// Mapped objects win; the rest follow ordinary local practice.
import {samples,project,pointAt} from '../../core/line.js';
import {Placer,footOf} from './place.js';
import {sidewalkGroups,rackGroup,hydrantOnWalk} from './sidewalk.js';
import {gutterDrain} from './drain.js';
import {roadNames} from './names.js';
import {hashPoint,hashString,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {insideRing} from '../../world/clearance.js';
import {overlaps} from '../../data/geography.js';
import {spatialBins} from '../../data/spatial-bins.js';
import {isMinor} from '../roads/network.js';
import {signalSpan,walkSignals,signalSite,medianMarker,splitterMarker,stopSite} from './signals.js';
import {Sink} from '../buildings/mesh.js';
import {overheadShare,tallOf} from './overhead.js';
import {serviceDrops,conductors,distributionPoles,poleJumpers,relayCabinet,spanClear,transformer} from './distribution.js';
import {contactLines,stationsOf as gridStations} from './contact.js';

// A mast stands on a kerbed street island as on a walk: a slip lane's refuge is often the only corner a far-side mast has (Bass
// Lake/Northwest lost its mast arms so). Islands are laid as flat courts, which the clearance rules keep masts off; a painted island is road.
const ISLAND_ON=['ground','sidewalk','path','hard','gravel','dirt','court'];
export const islandGround=(islands,x,z)=>(islands ?? []).some(i=>!i.paint && (!i.box || overlaps(i.box,[x,z,x,z],.5)) && insideRing(i.outer,x,z))?{on:ISLAND_ON}:{};

// A municipal finish on the dark sleeves and galvanized shafts. The
// controller's independently instanced heads never inherit this tint.
const MAST_FINISH=[[1,1,1],[.78,.9,.94],[.93,.81,.66]];

// A building count for the whole road can include a village well away
// from this post. Do not extend its street lamps across open fields.
export function lampFrontage(edge,p,fields,roofs,served=false) {
  if (edge.facts?.tags?.lit==='no') return false;
  if (served || edge.facts?.tags?.lit==='yes' || edge.curbed && !edge.rural) return true;
  if (edge.rural && edge.rank>=5 && !edge.curbed) return false;
  const point=[p.x,p.z,p.x,p.z];
  return !edge.rural && !fields.some(q=>q.box && overlaps(q.box,point,28)) || roofs.some(q=>q.box && overlaps(q.box,point,38));
}

// A mapped lamp serves a short stretch of kerb, not every street
// in its tile. Check actual placements here and surveyed points
// across seams, including those beyond the clearance grid's margin.
function lighting(put) {
  const {tile,space,own}=put,[w,n,e,s]=tile.bounds;
  const adjacent=(tile.vectors.streetLamps ?? []).filter(([x,z])=>
    !own(x,z) && x>w-36 && x<e+36 && z>n-36 && z<s+36);
  return (x,z,r)=>{
    const close=(a,b)=>(a-x)**2+(b-z)**2<r*r;
    return space.near([x-r,z-r,x+r,z+r],c=>c.kind==='lamp' &&
      (c.id==='lamp.street' || c.id==='lamp.residential' || c.id==='lamp.highway') &&
      close(c.shape.x,c.shape.z)) || adjacent.some(p=>close(p[0],p[1]));
  };
}

const FIXTURES={street_lamp:'lamp.street',bench:'bench',fire_hydrant:'hydrant',waste_basket:'bin',bus_shelter:'shelter',
  bus_stop:'sign.bus',floodlight:'lamp.flood',bicycle_parking:'bikerack',power_tower:'pylon'};
const NUDGES=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);

// Stay at the pin when possible. Search by distance rather than
// accepting a 1.9 m shift before trying 60 cm in the next direction.
function fixtureSpot(put,kind,x,z,ox,oz,yaw,y1) {
  const options=y1?{y1}:{};
  if (put.own(x,z) && put.fits(kind,x,z,yaw,options)) return [x,z];
  for (const d of [.6,1.2,1.9]) for (const [dx,dz] of NUDGES) {
    const a=x+dx*d,b=z+dz*d;
    if (put.own(a,b) && put.fits(kind,a,b,yaw,options)) return [a,b];
  }
  const at=put.settle(kind,x,z,ox,oz,{yaw,max:4,...options});
  return at && put.own(...at)?at:null;
}

// The same road boxes are consulted for every crossing, lamp, stop
// and utility pole. Only build an index where there is enough work
// to repay it. Ties retain the network's original traversal order.
export function roadLookup(tile) {
  const {network,vectors}=tile;
  let bins;
  if (network.edges.length>=96 && vectors.landmarks.length+(vectors.powerPoles?.length ?? 0)>=240) {
    bins=spatialBins(tile.space.area);
    for (const edge of network.edges) if (edge.service!=='driveway') bins.add(edge,edge.box,26);
  }
  return (x,z,r)=>{
    let best=null;
    const box=[x-r,z-r,x+r,z+r];
    const edges=bins && r<=26 && tile.space.known(x,z)?bins.at(x,z):network.edges;
    for (const edge of edges) {
      if (edge.service==='driveway' || !overlaps(edge.box,box)) continue;
      const hit=project(edge.points,x,z);
      if (hit && hit.distance<r && (!best || hit.distance<best.distance)) best={...hit,edge};
    }
    return best;
  };
}

export function generateProps(tile) {
  const {bounds:[w,n,e,s],network,vectors,region}=tile,put=new Placer(tile),{rows,own}=put,names=new Sink(),say=roadNames(tile,names,put);
  const clear=(x,z,r)=>put.clear(x,z,r),place=(...a)=>put.place(...a);
  // ux,uz point away from the carriageway. Keep the ramp and the first
  // two metres of landing clear while nudging masts and signs into place.
  for (const {x,z,ux,uz} of tile.landings ?? []) {
    put.space.claim('queue',{x:x+ux,z:z+uz,ux,uz,hu:1,hv:1.1},{id:'landing',y1:2.2});
  }
  // What stands first is told by name, never by the order a tile happened to read its streets.
  const edges=network.edges.toSorted((a,b)=>a.id<b.id?-1:1),controls=new Map([...tile.controls].sort((a,b)=>a[0]<b[0]?-1:1));

  // Signals as US junctions carry them: for every approach a mast arm from the far-right corner (beyond the leg straight ahead, or
  // across the junction where there is none), one head over each lane and one on the pole; where that corner has no room, a pole
  // with its head on the far-left corner (a median or the far kerb).
  const legs=new Map(),cabinets=new Set(),masts=[];
  const finish=MAST_FINISH[hashString(region?.biome ?? '')%MAST_FINISH.length];
  const nearMast=(x,z,r)=>masts.some(([u,v])=>(x-u)**2+(z-v)**2<r*r);
  for (const plan of controls.values()) {
    if (!legs.has(plan.cluster)) legs.set(plan.cluster,[]);
    for (const arm of plan.arms) legs.get(plan.cluster).push({arm,node:plan.node});
  }
  const mastFits=(x,z)=>put.fits('signal.mast',x,z,0,islandGround(tile.streetIslands,x,z));
  function signal(plan,arm,at) {
    const {edge}=arm;
    if (edge.link) return;
    const p=at(arm.bar ?? arm.trim+1.3),ex=-p.dx,ez=-p.dz,rx=p.dz,rz=-p.dx;
    const site=signalSite(plan,arm,legs.get(plan.cluster),p,mastFits);
    if (!site) return;
    const {pole,distances,reach}=site,corner=distances.length?pole:null;
    const yaw=Math.atan2(p.dx,p.dz),key=hashString(plan.cluster+'|'+edge.id);
    const head=i=>({variant:((key>>>16)+1)*8+i,extra:key&65535});
    const span=signalSpan(edge,site,rx,rz,mastFits,tile.height);
    const mine=place(span?'signal.span':'signal.mast',pole,yaw,{variant:reach,extra:arm.phase,tint:finish},.16,span?7:6);
    if (span) {
      place('signal.span',span.far,yaw,{tint:finish},.16,7);
      masts.push(span.far);
      if (mine) rows.add('wire.span',pole[0],tile.height(...pole)+6.5,pole[1],Math.atan2(-rx,-rz),{sy:span.rise,sz:span.length});
    }
    if (corner) masts.push(corner);
    if (mine && corner && !span) say.mast(plan,arm,corner,yaw,site);
    if (!cabinets.has(plan.cluster) && corner) {
      const spot=put.settle('utility.cabinet',corner[0]+rx*1.6+ex*1.2,corner[1]+rz*1.6+ez*1.2,rx,rz,{yaw,max:4});
      if (spot) {place('utility.cabinet',spot,yaw,{},.45,1.5);cabinets.add(plan.cluster);}
    }
    if (!mine) return;
    const g=tile.height(pole[0],pole[1]);
    distances.forEach((d,i)=>rows.add('signal.head',pole[0]-rx*d,span?span.elevation(d)-.71:g+5.35,pole[1]-rz*d,yaw,head(site.indices[i])));
    // A head on the pole, facing the approach at eye height.
    const side=corner?-.32:.32;
    rows.add('signal.head',pole[0]+rx*side,g+3.3,pole[1]+rz*side,yaw,head(5));
  }

  for (const plan of controls.values()) {
    const {node,arms,type}=plan;
    if (Math.abs(node.x-(w+e)/2)>190 || Math.abs(node.z-(n+s)/2)>190) continue;
    for (const arm of arms) {
      if (arm.inner || !arm.enters) continue;
      const points=arm.out?arm.edge.points:arm.edge.points.toReversed(),edge=arm.edge;
      const at=d=>pointAt(points,Math.min(edge.length,d));
      if (arm.control==='stop' && !(edge.rank<=1)) {
        const site=stopSite(arm,at,put);
        if (site) place('sign.stop',site.spot,site.yaw,{},.05,2.3);
      }
      if (arm.control==='signal') signal(plan,arm,at);
    }
    // One-way signs where a one-way street leaves a crossing.
    for (const arm of arms) {
      const {edge}=arm;
      if (arm.inner || !edge.oneway || edge.link || edge.freeway || edge.rank<2 || edge.density<.6) continue;
      const points=arm.out?edge.points:edge.points.toReversed(),p=pointAt(points,Math.min(edge.length,arm.trim+2.5));
      const down=arm.enters?-1:1,side=arm.enters?-1:1,rx=-p.dz*side,rz=p.dx*side;
      const spot=put.settle('sign.oneway',p.x+rx*(edge.half+.7),p.z+rz*(edge.half+.7),rx,rz,{max:2.4});
      // The plate faces the cross street; its arrow runs to the reader's right.
      if (spot && clear(spot[0],spot[1],1.2)) place('sign.oneway',spot,Math.atan2(-p.dz*down,p.dx*down),{},.04,2.4);
    }
    if (type==='stop' || type==='signal') {
      const named=[...new Set(arms.map(a=>a.edge.name).filter(Boolean))];
      const a=arms[0],points=a.out?a.edge.points:a.edge.points.toReversed(),p=pointAt(points,a.trim+1);
      const spot=type==='stop' && named.length?put.settle('sign.street',p.x-p.dz*(a.edge.half+1.2),p.z+p.dx*(a.edge.half+1.2),-p.dz,p.dx):null;
      if (spot && place('sign.street',spot,Math.atan2(p.dx,p.dz),{},.04,2.8)) {
        const along=a.edge.name || named[0];
        say.blades(spot,Math.atan2(p.dx,p.dz),named.find(q=>q!==along) ?? along,along);
      }
    }
  }

  walkSignals(tile,put,controls);
  if (tile.medianPlan?.bodies?.length) for (const plan of controls.values()) {
    if (plan.type!=='stop' && plan.type!=='signal') continue;
    for (const arm of plan.arms) {
      const tip=medianMarker(tile,arm,put);
      if (tip) say.keepRight(tip.spot,tip.yaw);
    }
  }
  for (const i of tile.streetIslands ?? []) {
    const tip=splitterMarker(tile,i,put);
    if (tip) say.keepRight(tip.spot,tip.yaw);
  }
  // Mapped fixtures.
  const nearestRoad=roadLookup(tile);
  say.routes(edges);
  // Give-way points, and crossings of busy streets that no signal guards.
  for (const s of vectors.stops) if (s.kind==='give_way') {
    const [x,z]=s.point,road=nearestRoad(x,z,9);
    if (!road || !own(x,z)) continue;
    const c=[...controls.values()].map(q=>({q,d:Math.hypot(q.node.x-x,q.node.z-z)})).sort((a,b)=>a.d-b.d)[0];
    if (!c || c.d>40) continue;
    const dx=(c.q.node.x-x)/(c.d || 1),dz=(c.q.node.z-z)/(c.d || 1),rx=-dz,rz=dx,spot=put.settle('sign.yield',x+rx*(road.edge.half+.6),z+rz*(road.edge.half+.6),rx,rz,{max:3});
    if (spot && clear(spot[0],spot[1],2)) place('sign.yield',spot,Math.atan2(-dx,-dz),{},.05,2.3);
  }
  for (const q of vectors.paths) {
    if (!q.crosswalk || q.points.length<2) continue;
    const a=q.points[0],b=q.points.at(-1),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,road=nearestRoad(mx,mz,8);
    if (!road || road.edge.rank<4 || road.edge.freeway || isMinor(road.edge)) continue;
    if ([...controls.values()].some(c=>c.type!=='none' && Math.hypot(c.node.x-mx,c.node.z-mz)<32)) continue;
    const p=road.edge.points,hit=project(p,mx,mz),l=samples(p,4).reduce((best,s)=>Math.hypot(s.x-hit.x,s.z-hit.z)<Math.hypot(best.x-hit.x,best.z-hit.z)?s:best);
    for (const side of road.edge.oneway?[1]:[1,-1]) {
      const rx=-l.dz*side,rz=l.dx*side,spot=put.settle('sign.crossing',mx-l.dx*side*2.6+rx*(road.edge.half+.8),mz-l.dz*side*2.6+rz*(road.edge.half+.8),rx,rz,{max:2.6});
      if (spot && clear(spot[0],spot[1],2)) place('sign.crossing',spot,Math.atan2(-l.dx*side,-l.dz*side),{},.05,2.4);
    }
  }
  // Wires run over lots and streets, never through or over a building, nor through a lamp or mast that stands as tall as they hang.
  const roofs=tile.vectors.nearBuildings ?? tile.vectors.buildings ?? [];
  const hitsRoof=(q,a,b)=>q.box[0]<Math.max(a[0],b[0])+1 && q.box[2]>Math.min(a[0],b[0])-1 && q.box[1]<Math.max(a[1],b[1])+1 && q.box[3]>Math.min(a[1],b[1])-1 &&
    Array.from({length:25},(_,k)=>k/24).some(t=>insideRing(q.outer,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));
  const throughRoof=(a,b)=>roofs.some(q=>hitsRoof(q,a,b));
  const tallUnder=(a,b)=>{
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]),box=[Math.min(a[0],b[0])-1,Math.min(a[1],b[1])-1,Math.max(a[0],b[0])+1,Math.max(a[1],b[1])+1];
    // The wire sags .75 m at mid-span; what reaches within .3 m of it stands in its way.
    return Boolean(put.space.near(box,c=>c.y1>8.2 && c.kind!=='pole' && c.kind!=='building' && c.shape.x!==undefined && (()=>{
      const t=Math.max(0,Math.min(1,((c.shape.x-a[0])*(b[0]-a[0])+(c.shape.z-a[1])*(b[1]-a[1]))/(d*d || 1)));
      return c.y1>9-3*t*(1-t) && Math.hypot(c.shape.x-a[0]-(b[0]-a[0])*t,c.shape.z-a[1]-(b[1]-a[1])*t)<(c.shape.r ?? 1)+.5;})()));
  };
  // What the street runs past: towers, the homes' age, an alley behind.
  const towers=roofs.filter(q=>(tallOf(q) ?? 0)>20),alleys=network.edges.filter(q=>q.service==='alley');
  const nearLine=(points,x,z,r)=>project(points,x,z).distance<r;
  const fields=[...(vectors.farmland ?? []),...(tile.ruralFarmland ?? []),...(tile.cropBoundaries ?? [])];
  const setting=edge=>{
    const mid=pointAt(edge.points,edge.length/2),year=tile.housing?.year(mid.x,mid.z) ?? null;
    const tall=towers.filter(q=>overlaps(q.box,edge.box,40) && nearLine(edge.points,(q.box[0]+q.box[2])/2,(q.box[1]+q.box[3])/2,40+Math.max(q.box[2]-q.box[0],q.box[3]-q.box[1])/2)).length;
    const alley=edge.service!=='alley' && [.25,.5,.75].some(f=>{
      const p=pointAt(edge.points,edge.length*f);
      return alleys.some(q=>{if (!overlaps(q.box,[p.x-70,p.z-70,p.x+70,p.z+70])) return false;const h=project(q.points,p.x,p.z),l=samples(q.points,4).find(s=>Math.hypot(s.x-h.x,s.z-h.z)<4.5);
        return h.distance>12 && h.distance<70 && l && Math.abs(l.dx*p.dx+l.dz*p.dz)>.85;});
    });
    // How much of the frontage, 5 to 20 m back from the kerb on both sides, is under a roof: a street wall is a core.
    const beside=roofs.filter(q=>overlaps(q.box,edge.box,edge.half+22));
    let n=0,hit=0;
    for (const p of samples(edge.points,8)) for (const side of [1,-1]) for (const o of [5,12,20]) {
      const d=(edge.half+o)*side,x=p.x-p.dz*d,z=p.z+p.dx*d;
      n++;
      if (beside.some(q=>x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3] && insideRing(q.outer,x,z))) hit++;
    }
    // Fields beside it (mapped farmland, or the crop survey's whole fields, bare or sown): a country road, its farmsteads strung along it.
    const farm=fields.some(q=>q.box && overlaps(q.box,edge.box,60));
    return {biome:region.biome,year,tall,alley,farm,cover:n?hit/n:0};
  };
  const mappedPoles=distributionPoles(tile,put,nearestRoad);
  const illuminated=lighting(put);
  // Stop pins can share one landing. Use the pad's position for tile
  // ownership, even when its original pin sits across the seam.
  const busPads=new Set();
  for (const pad of tile.walkPlan?.pads ?? []) {
    let shelter=false,stop=false;
    for (const p of pad.stops ?? []) if (p.kind==='bus_stop' || p.kind==='bus_shelter') {
      busPads.add(p.x+','+p.z);
      stop=true;
      if (p.kind==='bus_shelter') shelter=true;
    }
    if (!stop) continue;
    const {sign,side}=pad,at=pad.shelter;
    if (shelter && at && pad.coverId==null) place('shelter',[at.x,at.z],at.yaw,{},0,1.2);
    const road=at?null:nearestRoad(sign.x,sign.z,26);
    const yaw=at?.yaw ?? (road?Math.atan2(road.dz*(side ?? road.side),-road.dx*(side ?? road.side)):0);
    place('sign.bus',[sign.x,sign.z],yaw,{},.1,1.2);
  }
  for (const f of vectors.landmarks) {
    if (!f.point) continue;
    const [x,z]=f.point;
    // A surveyed post can guard the mouth of a path. Moving it
    // onto a nearby verge would lose the opening it actually marks.
    if (f.kind==='bollard') {
      if (put.fits('lot.bollard',x,z) && !put.space.standing('lotFixture',{x,z,r:.15},{gap:.35})) {
        const h=f.height>=.55 && f.height<=1.32?f.height:1.05;
        place('lot.bollard',[x,z],0,{sy:h/1.05},.1,h);
      }
      continue;
    }
    let kind=FIXTURES[f.kind];
    if (!kind) continue;
    if ((kind==='shelter' || kind==='sign.bus') && busPads.has(x+','+z)) continue;
    const road=nearestRoad(x,z,26);
    // A lamp mapped on a bridge stands on its deck, which is not ground here: never beneath it with its pole through the deck.
    if (kind==='lamp.street' && road?.edge.bridge && road.distance<road.edge.half+3) continue;
    const ox=road?(x-road.x)/(road.distance || 1):0,oz=road?(z-road.z)/(road.distance || 1):1;
    let yaw=road?Math.atan2(-ox,-oz):hashPoint(...fixedOf(x,z,tile.origin))%628/100;
    if (kind==='lamp.street' && f.height>=3.5 && f.height<=15) {
      if (f.height<6.7) kind='lamp.residential';
      else if (f.height>10.5) kind='lamp.highway';
    }
    let throw_=0;
    // A floodlight looks at the middle of the nearest pitch, not at the road.
    if (kind==='lamp.flood') {
      let best=null;
      for (const p of vectors.pitches ?? []) {
        const cx=(p.box[0]+p.box[2])/2,cz=(p.box[1]+p.box[3])/2,d=Math.hypot(cx-x,cz-z);
        if (d<160 && (!best || d<best.d)) best={d,cx,cz};
      }
      if (best && best.d>4) {yaw=Math.atan2(best.cx-x,best.cz-z);throw_=Math.max(18,Math.min(95,best.d));}
    }
    // Mapped directions are clockwise from north. A bench faces
    // along its local +z, as do the lamp arm and the shelter opening.
    if (Number.isFinite(f.orientation) && f.orientation>=0 && f.orientation<=360 &&
        (kind==='bench' || kind==='shelter' || kind==='lamp.street' || kind==='lamp.highway' || kind==='lamp.flood'))
      yaw=Math.PI-f.orientation*Math.PI/180;
    // A seat faces the open, never a wall at arm's length.
    const walled=a=>[1,2,2.8].some(d=>tile.surfaceAt(x+Math.sin(a)*d,z+Math.cos(a)*d)==='building');
    if (kind==='bench' && walled(yaw)) {const other=[Math.PI,Math.PI/2,-Math.PI/2].map(d=>yaw+d).find(a=>!walled(a));if (other!==undefined) yaw=other;}
    if (kind==='bikerack' && rackGroup(put,x,z,yaw,f.capacity)) continue;
    if (kind==='hydrant' && road && hydrantOnWalk(put,x,z,yaw)) continue;
    const base=kind.startsWith('lamp.')?footOf(kind)[2]:null;
    const height=base && f.height>=base*.62 && f.height<=base*1.35?f.height:base;
    const spot=fixtureSpot(put,kind,x,z,ox,oz,yaw,height);
    place(kind,spot,yaw,base?{sy:height/base,extra:throw_}:{},{bench:.4,shelter:0,pylon:1.5}[kind] ?? .1,height ?? 1.2);
  }

  // Utility poles along one side of the street, or down the alley; none where the line is buried. A line belongs to its road, not to
  // the piece between two drives: whether it has one, and on which side, is decided once by the road's name or way, and its spans run on
  // across nodes. Poles stand where the road crosses the world's 38 m grid lines, the same from every tile.
  const lines=new Map();
  /** What the survey says of a line along this edge: {side, poles} where mapped poles, mapped distribution lines or the LiDAR's wires
   *  run beside it, else null. */
  const wires=tile.lidar?.wires ?? [],mappedLines=vectors.utilityLines ?? [];
  const surveyed=(x,z)=>x>=tile.bounds[0] && x<tile.bounds[2] && z>=tile.bounds[1] && z<tile.bounds[3]; // data/lidar/wires.js keeps the tile's own cells
  function evidence(edge) {
    const score={'-1':0,'1':0},poles={'-1':[],'1':[]},box=[edge.box[0]-edge.half-14,edge.box[1]-edge.half-14,edge.box[2]+edge.half+14,edge.box[3]+edge.half+14];
    const beside=(x,z,weight,pole,seen=null)=>{
      if (x<box[0] || x>box[2] || z<box[1] || z>box[3]) return;
      const q=project(edge.points,x,z),out=q.distance-edge.half;
      if (out<-1 || out>12 || q.s<1 || q.s>edge.length-1) return;
      // A side counts only where the other side was looked at too: a street along a tile's edge has one side in each tile's survey,
      // and each tile would find the line on its own side.
      if (seen && !seen(2*q.x-x,2*q.z-z)) return;
      score[q.side]+=weight;
      if (pole) poles[q.side].push(pole);
    };
    for (const [x,z] of wires) beside(x,z,1,null,surveyed);
    for (const l of mappedLines) if (overlaps(l.box,box)) for (const p of samples(l.points,2)) beside(p.x,p.z,1);
    for (const pole of mappedPoles) beside(...pole.spot,4,pole);
    const side=score['1']>=score['-1']?1:-1,need=Math.max(6,Math.min(16,edge.length*.12));
    return score[side]>=need?{side,poles:poles[side]}:null;
  }
  function utility(edge) {
    const lane=edge.service==='alley',key=`${edge.cls}|${edge.name || edge.osm || edge.id}`,h=hashString(key);
    if (edge.freeway || isMinor(edge) && !lane) return;
    // Evidence beats the odds: a line the survey shows stands on its side, whatever the setting would say. Only where it is silent does the roll decide.
    const seen=evidence(edge);
    if (!seen && (edge.oneway && !lane || (h%1000)/1000>=overheadShare(edge,setting(edge)))) return;
    const pref=(h>>>10)%360*Math.PI/180,mid=pointAt(edge.points,edge.length/2),side=seen?.side ?? (-mid.dz*Math.sin(pref)-mid.dx*Math.cos(pref)>=0?1:-1);
    // An alley's line just off the pavement, the arms over it; a street's behind the kerb.
    const off=edge.half+(lane?.35:1.6),step=lane?34:38;
    if (!lines.has(key)) lines.set(key,[]);
    // Mapped poles are the line's own (drawn already with the mapped fixtures); stations near one give way to it.
    const supports=(seen?.poles ?? []).map(({spot,yaw})=>({spot,yaw,p:project(edge.points,...spot),mapped:true})).sort((a,b)=>a.p.s-b.p.s);
    lines.get(key).push(...supports);
    for (const st of gridStations(edge.points,step)) {
      if (supports.some(({p},i)=>i && supports[i-1].p.s<st.s && st.s<p.s && p.s-supports[i-1].p.s<=48)) continue;
      if (mappedPoles.some(({spot:[x,z]})=>Math.hypot(x-st.x,z-st.z)<14)) continue;
      // Where a drive or a gate is in the way, a step along the line.
      for (const shift of [0,2.5,-2.5,5,-5]) {
        const d=st.s+shift;
        if (d<.5 || d>edge.length-.5) continue;
        const p=pointAt(edge.points,d),rx=-p.dz*side,rz=p.dx*side,spot=put.settle('pole.utility',p.x+rx*off,p.z+rz*off,rx,rz,{max:lane?1.6:3,...lane?{road:.1}:{}});
        if (spot && clear(spot[0],spot[1],2)) {put.reserve('pole.utility',spot);lines.get(key).push({spot,p,yaw:Math.atan2(p.dx,p.dz)});break;}
      }
    }
  }
  /** Each pole strung to the nearest pole of its line ahead of it, across nodes; a pole stands only where it carries a span. */
  function stringLines() {
    const joined=new Set(),supports=new Map();
    for (const poles of lines.values()) {
      const spans=new Map();
      for (const a of poles) {
        let best=null;
        for (const b of poles) {
          if (b===a) continue;
          const dx=b.spot[0]-a.spot[0],dz=b.spot[1]-a.spot[1],d=Math.hypot(dx,dz);
          if (d<6 || d>48 || dx*a.p.dx+dz*a.p.dz<d*.5) continue;
          if (!best || d<best.d) best={b,d};
        }
        if (!best) continue;
        const b=best.b,p=a.spot,q=b.spot,key=[p.join(),q.join()].sort().join('|');
        if (joined.has(key)) continue;
        const line=conductors(a,b),ya=tile.height(...p)+9.3,yb=tile.height(...q)+9.3;
        if (!spanClear(tile,p,q,ya,yb) || line.runs.some(([u,v])=>throughRoof(u,v) || tallUnder(u,v))) continue;
        joined.add(key);
        spans.set(key,[a,b,line,ya,yb]);
      }
      const carried=new Set([...spans.values()].flatMap(([a,b])=>[a,b]));
      for (const {spot,yaw,mapped} of carried) {
        supports.set(spot.join(),spot);
        if (mapped || !own(...spot)) continue;
        // Only some stations carry a transformer and a streetlight. The
        // intermediate poles keep the identical crossarm sockets.
        const [u,v]=fixedOf(...spot,tile.origin);
        const kind=hashPoint(Math.round(u),Math.round(v),37)%3?'pole.line':'pole.utility';
        rows.add(kind,spot[0],tile.height(...spot),spot[1],yaw);
        put.pole(spot[0],spot[1],.15,10,kind);
      }
      for (const [{spot:a},,line,ya,yb] of spans.values()) {
        if (!own(...a)) continue;
        rows.add('wire',a[0],ya,a[1],line.yaw,{sy:yb-ya,sz:line.length});
        poleJumpers(names,line.jumpers,ya,yb);
      }
    }
    serviceDrops(tile,rows,[...supports.values()],roofs);
  }

  contactLines(tile,put,edges.filter(e=>overlaps(e.box,tile.bounds,40)));
  for (const edge of edges) {
    if (edge.bridge || edge.link || !overlaps(edge.box,tile.bounds,20)) continue;
    utility(edge);
    if (isMinor(edge)) continue;
    const urban=edge.density>=.6,major=edge.rank>=5;
    const seed=hashPoint(...fixedOf(edge.a.x,edge.a.z,tile.origin),5);
    const along=(every,phase,f)=>{for (let d=every*phase;d<edge.length-6;d+=every) if (d>edge.trimA+7 && d<edge.length-edge.trimB-7) f(pointAt(edge.points,d),d);};
    // Lamps: staggered on arterials, sparse on residential streets. Skip where the map already has them.
    const lit=edge.facts?.tags?.lit==='yes';
    if ((urban || lit) && !edge.freeway) {
      const gap=major?44:edge.density>2.5?52:78;
      let k=0;
      along(gap,.5,(p,d)=>{
        const side=major && !edge.oneway?(k%2?1:-1):seed%2?1:-1;
        k++;
        const kind=major?'lamp.street':'lamp.residential',off=edge.half+.75;
        const served=nearMast(p.x,p.z,28);
        if (!lampFrontage(edge,p,fields,roofs,served)) return;
        // Move an inferred post clear of the signal shoe without
        // deleting its night pool. Keep the original slot if space is tight.
        const shift=d<edge.length/2?7:-7;
        const move=served && nearMast(p.x-p.dz*side*off,p.z+p.dx*side*off,10) &&
          d+shift>edge.trimA+7 && d+shift<edge.length-edge.trimB-7;
        for (const q of move?[pointAt(edge.points,d+shift),p]:[p]) {
          const rx=-q.dz*side,rz=q.dx*side;
          const spot=put.settle(kind,q.x+rx*off,q.z+rz*off,rx,rz,{max:2.6});
          if (!spot || !clear(...spot,1.5) || q!==p && nearMast(...spot,8) || illuminated(...spot,Math.min(32,gap*.58))) continue;
          place(kind,spot,Math.atan2(-rx,-rz),{},.1,8);
          break;
        }
      });
    }
    if (edge.freeway && (urban || lit)) along(70,.4,p=>{
      if (!lampFrontage(edge,p,fields,roofs)) return;
      const rx=-p.dz,rz=p.dx,spot=put.settle('lamp.highway',p.x+rx*(edge.half+2),p.z+rz*(edge.half+2),rx,rz,{max:5,road:.8});
      if (spot && !illuminated(...spot,32)) place('lamp.highway',spot,Math.atan2(-rx,-rz),{},.14,10);
    });
    if (urban && edge.curbed && !edge.link && !edge.roundabout) along(64,.38,(p,s)=>{
      if (s<edge.trimA+14 || edge.length-s<edge.trimB+14) return;
      for (const side of edge.oneway?[1]:[-1,1]) gutterDrain(tile,names,edge,p,s,side);
    });
    // Hydrants.
    if (urban && edge.curbed) along(118,(seed%70)/100+.15,p=>{
      const side=seed%3===0?1:-1,rx=-p.dz*side,rz=p.dx*side;
      const spot=put.settle('hydrant',p.x+rx*(edge.half+.55),p.z+rz*(edge.half+.55),rx,rz,{max:2});
      if (spot && clear(spot[0],spot[1],2.5) && !put.space.near([spot[0]-28,spot[1]-28,spot[0]+28,spot[1]+28],
        c=>c.kind==='hydrant' && Math.hypot(c.shape.x-spot[0],c.shape.z-spot[1])<28))
        place('hydrant',spot,Math.atan2(-rx,-rz),{},.16,.8);
    });
    // Covers in the roadway, and what stands on a downtown sidewalk.
    if (urban && !edge.freeway) along(74,(seed%53)/100+.2,p=>{
      const o=edge.half*(seed%2?.3:-.3),x=p.x-p.dz*o,z=p.z+p.dx*o;
      if (own(x,z) && tile.surfaceAt(x,z)==='road') rows.add('utility.cover',x,tile.height(x,z)+.004,z,0);
    });
    if (edge.density>3 && edge.curbed && !edge.freeway) {
      let k=0;
      along(23,.37,p=>{
        const side=k%2?1:-1,kind=['bin','planter','bikerack','planter','bin','bikerack','planter','newspaper'][(seed+k)%8];
        k++;
        const rx=-p.dz*side,rz=p.dx*side,x=p.x+rx*(edge.half+1.05),z=p.z+rz*(edge.half+1.05),yaw=Math.atan2(-rx,-rz);
        if (tile.surfaceAt(x,z)!=='sidewalk' || !clear(x,z,2.4) || !put.fits(kind,x,z,yaw)) return;
        place(kind,[x,z],yaw,{},kind==='bikerack'?.2:.3,1);
      });
    }
    if (major && urban && edge.length>160) {
      const d=edge.length*.42;
      for (const side of edge.oneway?[1]:[1,-1]) {
        const p=pointAt(edge.points,d),rx=-p.dz*side,rz=p.dx*side,spot=put.settle('sign.speed',p.x+rx*(edge.half+1),p.z+rz*(edge.half+1),rx,rz,{max:2});
        if (spot) place('sign.speed',spot,Math.atan2(-p.dx*side,-p.dz*side),{variant:Math.round(edge.speed*2.237/5)*5},.04,2.3);
      }
    }
  }

  stringLines();
  for (const crossing of tile.railPlan?.crossings ?? []) relayCabinet(put,crossing);
  // Mailboxes at the mouth of residential drives.
  const posted=new Set();
  for (const d of tile.drivePlan?.drives ?? []) {
    if (!d.home || posted.has(d.id) || d.edge?.cls!=='residential') continue;
    posted.add(d.id);
    const m=d.mouth,random=rng(hashPoint(...fixedOf(m.x,m.z,tile.origin),9)),side=random()<.5?1:-1,shift=(m.width/2+.9)*side;
    // Just behind the curb: the mouth looks down the drive to the street.
    for (const k of [side,-side]) {
      const s=Math.abs(shift)*k,spot=put.settle('mailbox',m.x+m.dirX*.45-m.dirZ*s,m.z+m.dirZ*.45+m.dirX*s,-m.dirX,-m.dirZ,{max:1.6});
      if (spot && clear(spot[0],spot[1],.8)) {place('mailbox',spot,Math.atan2(m.dirX,m.dirZ),{variant:Math.floor(random()*3)},.08,1.2);break;}
    }
    if (d.edge.curbed && !d.edge.rural && hashPoint(...fixedOf(m.x,m.z,tile.origin),61)%6===0) transformer(put,d,side);
  }
  sidewalkGroups(put);
  // Apartments collect their mail in one place.
  for (const f of tile.buildingPlan?.frontage ?? []) {
    if (f.kind!=='apartment' || !f.door || hashString(String(f.id))%3) continue;
    const {x,z,dirX,dirZ}=f.door,spot=put.settle('mailbox.cluster',x+dirX*3-dirZ*2.6,z+dirZ*3+dirX*2.6,-dirZ,dirX,{yaw:Math.atan2(dirX,dirZ),max:4});
    if (spot && clear(spot[0],spot[1],1.5)) place('mailbox.cluster',spot,Math.atan2(dirX,dirZ),{},.35,1.4);
  }
  // An aisle mapped through a lot takes the lamp that stood in it.
  for (const lamp of tile.parking.lamps) if (own(lamp.x,lamp.z) && tile.surfaceAt(lamp.x,lamp.z)!=='road') {
    rows.add('lamp.lot',lamp.x,tile.height(lamp.x,lamp.z),lamp.z,lamp.yaw);
    put.pole(lamp.x,lamp.z,.25,8,'lamp');
  }
  // Furniture of lots, drive-throughs and forecourts.
  for (const f of tile.parking.furniture ?? []) {
    if (!own(f.x,f.z)) continue;
    rows.add(f.kind,f.x,tile.height(f.x,f.z),f.z,f.yaw,{variant:f.variant ?? 0});
    if (!f.solid) continue;
    if (f.kind==='lot.corral') {
      const c=Math.cos(f.yaw),s=Math.sin(f.yaw),y=tile.height(f.x,f.z);
      put.colliders.push({type:'prism',kind:f.kind,y0:y-.2,y1:y+1.1,ring:[[-1.25,-2.4],[1.25,-2.4],[1.25,2.45],[-1.25,2.45]].map(([a,b])=>[f.x+a*c+b*s,f.z-a*s+b*c]),instance:{kind:f.kind}});
    } else put.pole(f.x,f.z,f.radius ?? .08,f.height ?? 2,f.kind);
  }
  // A stop sign where a busy lot leaves onto a street.
  for (const q of tile.parking.signs ?? []) {
    const spot=put.settle('sign.stop',q.x,q.z,q.ox,q.oz,{max:2.4});
    if (spot && clear(spot[0],spot[1],3)) place('sign.stop',spot,q.yaw,{},.05,2.3);
  }
  names.own('');
  // Keep just the driving stations. The planning records also reference
  // source roads and their neighbourhood, which stay in the worker.
  const pickup=[];
  for (const {id,points,order,waiting,window,total,bypass} of tile.parking.plan?.service?.lanes ?? []) {
    const p=pointAt(points,window);
    if (own(p.x,p.z)) pickup.push({id,points,order,waiting,window,total,bypass});
  }
  // Indices use the same tile ownership as packStalls. Exclude accessible
  // bays, corrals, trailers and every other dedicated space from turnover.
  const bays=[],uses=new Map();
  let ordinal=0;
  for (const p of tile.parking.stalls ?? []) if (own(p.x,p.z)) {
    if ((!p.kind || p.kind==='car') && p.pitch>=2.5 && p.depth>=4.8 && p.depth<7 && !p.slant && !p.angled) bays.push(ordinal);
    if (p.use) uses.set(Math.floor(p.x/32)+','+Math.floor(p.z/32),[p.x,p.z,p.use]);
    ordinal++;
  }
  return {meshes:names.output().meshes,instances:rows.packets(),colliders:[...put.colliders,...names.colliders],meta:{pickup,bays:Uint32Array.from(bays),uses:[...uses.values()]}};
}
