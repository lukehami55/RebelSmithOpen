// Street furniture: signals, signs, lamps, hydrants, mailboxes, utility lines.
// Mapped objects win; the rest follow ordinary local practice.
import {samples,project,pointAt} from '../../core/line.js';
import {Placer,footOf} from './place.js';
import {sidewalkGroups,rackGroup,hydrantOnWalk,shopStreet,menuBoards} from './sidewalk.js';
import {gutterDrain} from './drain.js';
import {culverts} from './culverts.js';
import {countryMouths} from './post-boxes.js';
import {ditched} from '../roads/ditches.js';
import {roadNames} from './names.js';
import {hashPoint,hashString,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {insideRing} from '../../world/clearance.js';
import {overlaps} from '../../data/geography.js';
import {spatialBins} from '../../data/spatial-bins.js';
import {isMinor} from '../roads/network.js';
import {signalSpan,walkSignals,signalSite,medianMarker,splitterMarker,stopSite} from './signals.js';
import {Sink} from '../buildings/mesh.js';
import {poleLines} from './pole-lines.js';
import {sideLamps} from './side-lamps.js';
import {distributionPoles,relayCabinet,transformer} from './distribution.js';
import {contactLines} from './contact.js';
import {warningSigns} from './warnings.js';
import {flatsYard} from './flats-yard.js';
import {campusFurniture,walkLamp} from './campus.js';
import {campusGrounds} from './campus-grounds.js';
import {groundsOf} from '../ground/tended.js';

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
  bus_stop:'sign.bus',floodlight:'lamp.flood',bicycle_parking:'bikerack',power_tower:'pylon',fountain:'fountain.round',artwork:'art.plates'};
const METAL=[[1,1,1],[.9,.42,.26],[.36,.34,.33]];                // steel, rusted steel, painted dark
const NUDGES=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);

const ART={'art.figure':.6,'art.plates':.5,'art.stone':.65,'fountain.round':2.65};
/** What stands for a mapped work of art: people as a plain figure, a stone as a stone, everything else as bent metal. */
export function artOf(f) {
  const said=`${f.form ?? ''} ${f.name ?? ''}`.toLowerCase(),of=String(f.surface ?? '').toLowerCase();
  if (/\b(statue|bust|figure|person|people|portrait|memorial|monument)\b/.test(said) && !/animal|bear|horse|bird|fish|dog|cat\b/.test(said)) return {kind:'art.figure',options:{}};
  if (/\b(stone|boulder|rock)\b/.test(said) || /stone|granite|basalt|marble|limestone/.test(of)) return {kind:'art.stone',options:{}};
  const pick=/corten|rust|iron/.test(of)?1:/bronze|copper/.test(of)?2:/steel|alumin/.test(of)?0:hashString(String(f.id))%3;
  return {kind:'art.plates',options:{tint:METAL[pick]}};
}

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

/**
 * Whose letter box stands at the drive. The brick pier belongs to the suburbs of brick and stone since about 1980: in street photographs at every front
 * seen in Texas, on one street in Ohio, nowhere else; where one developer laid a street out the posts are often all of a kind; the rest put up
 * what the hardware store has.
 */
function postKind(tile,drive,group,random) {
  const {x,z}=drive.mouth,year=group?.year ?? 1975,key=group?.key,habit=(key!==undefined?hashPoint(key>>>16,key&65535,417):hashPoint(...fixedOf(x,z,tile.origin).map(v=>Math.floor(v/240)),417))/4294967296;
  const wall=tile.buildingPlan?.byId?.get(drive.id)?.style,mine=random();
  if ((wall?.main==='brick' || wall?.main==='stone') && mine<(tile.region.biome==='texas'?year>=1980?.85:.2:year>=1985?.25:.02)) return wall.main==='stone' || wall.wall[0]>.27?'mailbox.tan':'mailbox.brick';
  if (year>=1985 && habit<.42) return habit<.3?'mailbox.iron':'mailbox.white';
  return mine>.9?'mailbox.iron':mine>.82?'mailbox.white':'mailbox';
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
    if (mine && corner) say.mast(plan,arm,corner,yaw,site,span);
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
  const fields=[...(vectors.farmland ?? []),...(tile.ruralFarmland ?? []),...(tile.cropBoundaries ?? [])];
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
  const groundsAt=groundsOf(vectors);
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
    // On a walk away from any street or lot stands a lamp for people.
    if (kind==='lamp.street' && !(road && road.distance<road.edge.half+6) && !(f.height>6)) {
      const on=groundsAt(x,z);
      if (on && tile.surfaceAt(x,z)!=='parking') kind=walkLamp(on);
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
    if (f.kind==='artwork' || f.kind==='fountain') {
      const art=f.kind==='artwork'?artOf(f):{kind,options:{}},at=fixtureSpot(put,art.kind,x,z,ox,oz,yaw);
      place(art.kind,at,yaw,art.options,ART[art.kind],f.kind==='fountain'?.55:1.6);
      continue;
    }
    const base=kind.startsWith('lamp.')?footOf(kind)[2]:null;
    const height=base && f.height>=base*.62 && f.height<=base*1.35?f.height:base;
    const spot=fixtureSpot(put,kind,x,z,ox,oz,yaw,height);
    place(kind,spot,yaw,base?{sy:height/base,extra:throw_}:{},{bench:.4,shelter:0,pylon:1.5}[kind] ?? .1,height ?? 1.2);
  }

  contactLines(tile,put,edges.filter(e=>overlaps(e.box,tile.bounds,40)));
  const shopWalk=shopStreet(put);
  // The lines before the lamps: a street with poles hangs its lamps on them.
  const lampStreet=edge=>edge.density>=.6 || edge.facts?.tags?.lit==='yes';
  const wants=sideLamps(edges,(x,z)=>tile.housing?.at?.(x,z)?.year ?? null,vectors.built).filter(q=>overlaps([q.p.x,q.p.z,q.p.x,q.p.z],tile.bounds,40) && lampStreet(q.edge));
  // One tile hangs and draws a lamp: the one that holds its place on the street. Its neighbour only keeps the spot free.
  const mine=wants.filter(q=>own(q.p.x,q.p.z)),theirs=wants.filter(q=>!own(q.p.x,q.p.z));
  const {lamps:onPoles,hung}=poleLines(tile,put,{names,mappedPoles,roofs,throughRoof,tallUnder,wants:mine,
    lit:(edge,p,spot)=>edge.density>=.6 && lampFrontage(edge,p,fields,roofs) && !illuminated(...spot,30)});
  // Side streets: at the corners first, before the main street spaces its own past them.
  for (const want of [...mine,...theirs]) {
    if (hung.has(want)) continue;
    const {edge,d,p,side}=want;
    if (!lampFrontage(edge,p,fields,roofs,nearMast(p.x,p.z,28))) continue;
    for (const move of [0,3,-3,6,-6]) {
      const q=pointAt(edge.points,Math.max(1,Math.min(edge.length-1,d+move))),rx=-q.dz*side,rz=q.dx*side;
      const spot=put.settle('lamp.residential',q.x+rx*(edge.half+.75),q.z+rz*(edge.half+.75),rx,rz,{max:2.6});
      if (!spot || !clear(...spot,1.5) || nearMast(...spot,8)) continue;
      if (!own(p.x,p.z)) put.reserve('lamp.residential',spot);
      else if (!illuminated(...spot,30)) put.stand('lamp.residential',spot,Math.atan2(-rx,-rz),{},.1,8);
      break;
    }
  }
  for (const edge of edges) {
    if (edge.bridge || edge.link || !overlaps(edge.box,tile.bounds,20)) continue;
    if (isMinor(edge)) continue;
    const urban=edge.density>=.6,major=edge.rank>=5;
    const seed=hashPoint(...fixedOf(edge.a.x,edge.a.z,tile.origin),5);
    const along=(every,phase,f)=>{for (let d=every*phase;d<edge.length-6;d+=every) if (d>edge.trimA+7 && d<edge.length-edge.trimB-7) f(pointAt(edge.points,d),d);};
    // Lamps of the main streets, staggered. Skip where the map already has them.
    const lit=edge.facts?.tags?.lit==='yes';
    if (major && (urban || lit) && !edge.freeway && !onPoles.has(String(edge.name || edge.osm || edge.id))) {
      const gap=44;
      let k=0;
      along(gap,.5,(p,d)=>{
        const side=!edge.oneway?(k%2?1:-1):seed%2?1:-1;
        k++;
        const kind='lamp.street',off=edge.half+.75;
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
    // Reflector posts: every tenth of a mile of a country freeway, and closer round the outside of a bend of any numbered country road.
    if (!urban && !edge.curbed && (edge.freeway || edge.rank>=5)) {
      const marked=tile.region?.arid || tile.region?.snow;
      const posted=(p,side)=>{
        const rx=-p.dz*side,rz=p.dx*side,off=edge.half+(edge.freeway?.75:1.3),spot=put.settle('sign.delineator',p.x+rx*off,p.z+rz*off,rx,rz,{max:1.5});
        if (spot && clear(spot[0],spot[1],2)) place('sign.delineator',spot,Math.atan2(-p.dx*side,-p.dz*side),{},.05,1.25);
      };
      if (edge.freeway) along(160,.5,p=>posted(p,1));
      if (!edge.freeway && marked) {let k=0;along(200,.3,p=>posted(p,k++%2?1:-1));}
      else along(38,.5,(p,d)=>{
        const a=pointAt(edge.points,Math.max(0,d-30)),b=pointAt(edge.points,Math.min(edge.length,d+30)),turn=a.dx*b.dz-a.dz*b.dx;
        if (Math.abs(turn)>.16) posted(p,turn>0?-1:1);
      });
    }
    // Hydrants.
    if (urban && edge.curbed) along(118,(seed%70)/100+.15,p=>{
      const side=seed%3===0?1:-1,rx=-p.dz*side,rz=p.dx*side;
      const spot=put.settle('hydrant',p.x+rx*(edge.half+.55),p.z+rz*(edge.half+.55),rx,rz,{max:2});
      if (spot && clear(spot[0],spot[1],2.5) && !put.space.near([spot[0]-28,spot[1]-28,spot[0]+28,spot[1]+28],
        c=>c.kind==='hydrant' && Math.hypot(c.shape.x-spot[0],c.shape.z-spot[1])<28))
        place('hydrant',spot,Math.atan2(-rx,-rz),{},.16,.8);
    });
    // Covers in the roadway, and what stands on a downtown sidewalk.
    // (Only where there are sewers: in a town, between kerbs.)
    const piped=urban && edge.curbed && !edge.open && !edge.freeway;
    if (piped) along(104,(seed%53)/100+.2,p=>{
      const o=edge.half*(seed%2?.3:-.3),x=p.x-p.dz*o,z=p.z+p.dx*o;
      if (own(x,z) && tile.surfaceAt(x,z)==='road') rows.add('utility.cover',x,tile.height(x,z)+.001,z,0);
    });
    // A valve lid of the water main where a street leaves a crossing: at one street in four, seldom a second a few strides on.
    const valve=hashPoint(...fixedOf(...(p=>[p.x,p.z])(pointAt(edge.points,edge.length/2)),tile.origin),11);
    if (piped && !(valve%4) && !edge.bridge && edge.a?.edges?.length>2 && edge.length-edge.trimA-edge.trimB>24) {
      const p=pointAt(edge.points,edge.trimA+5+seed%4),side=valve%3?1:-1;
      for (let i=0;i<(valve%7?1:2);i++) {
        const f=i*3.4,o=side*edge.half*(.44+.16*(valve%5)/5),x=p.x+p.dx*f-p.dz*o,z=p.z+p.dz*f+p.dx*o;
        if (own(x,z) && tile.surfaceAt(x,z)==='road') rows.add('utility.cover',x,tile.height(x,z)+.001,z,0,{sx:.36,sz:.36});
      }
    }
    if (edge.density>3 && edge.curbed && !edge.freeway) {
      let k=0;
      along(11,.37,p=>shopWalk(p,edge.half,k%2?1:-1,seed+k++));
    }
    if (major && urban && edge.length>160 && edge.posted!==false) {
      const d=edge.length*.42;
      for (const side of edge.oneway?[1]:[1,-1]) {
        const p=pointAt(edge.points,d),rx=-p.dz*side,rz=p.dx*side,spot=put.settle('sign.speed',p.x+rx*(edge.half+1),p.z+rz*(edge.half+1),rx,rz,{max:2});
        if (spot) place('sign.speed',spot,Math.atan2(-p.dx*side,-p.dz*side),{variant:Math.round(edge.speed*2.237/5)*5},.04,2.3);
      }
    }
  }

  culverts(tile,put,edges);
  warningSigns(put,edges.filter(e=>overlaps(e.box,tile.bounds,20)));
  for (const crossing of tile.railPlan?.crossings ?? []) relayCabinet(put,crossing);
  // Mailboxes at the mouths of drives: of every home in a street, and of nearly every one along a country road.
  const posted=new Set(),boxed=[];
  const letterBox=(m,edge,plain,drive)=>{
    const random=rng(hashPoint(...fixedOf(m.x,m.z,tile.origin),9)),side=random()<.5?1:-1,shift=(m.width/2+.9)*side;
    // Just behind the curb: the mouth looks down the drive to the street.
    // In streets from before the war the post is brought to the door (homefront/odds.js letters).
    const group=tile.housing?.at(m.x,m.z);
    if (!(edge.curbed && group?.year<1950)) for (const k of [side,-side]) {
      const box=plain?'mailbox':postKind(tile,drive,group,random),s=Math.abs(shift)*k,spot=put.settle(box,m.x+m.dirX*.45-m.dirZ*s,m.z+m.dirZ*.45+m.dirX*s,-m.dirX,-m.dirZ,{max:1.6});
      if (spot && clear(spot[0],spot[1],.8)) {place(box,spot,Math.atan2(m.dirX,m.dirZ),plain?{variant:random()*4|0?0:1}:box==='mailbox'?{variant:Math.floor(random()*3)}:{},box==='mailbox.brick' || box==='mailbox.tan'?.32:.08,1.2);break;}
    }
    return side;
  };
  for (const d of tile.drivePlan?.drives ?? []) {
    const country=d.edge && d.edge.cls!=='residential' && ditched(d.edge);
    if (!d.home || posted.has(d.id) || d.edge?.cls!=='residential' && !country) continue;
    posted.add(d.id);boxed.push(d.mouth);
    const m=d.mouth,side=letterBox(m,d.edge,country,d);
    if (d.edge.curbed && !d.edge.rural && hashPoint(...fixedOf(m.x,m.z,tile.origin),61)%6===0) transformer(put,d,side);
  }
  for (const m of countryMouths(tile,edges)) if (!boxed.some(q=>Math.hypot(q.x-m.x,q.z-m.z)<9)) {boxed.push(m);letterBox(m,m.edge,true);}
  sidewalkGroups(put);
  menuBoards(put);
  flatsYard(put);
  campusGrounds(put,names);
  campusFurniture(put,names);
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
