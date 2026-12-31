// Partitions the window into non-overlapping ground regions. Order of ownership:
// water, streets, through walks, lots, driveways, other walks, courts, then open ground.
import {roadLook} from '../../core/roadlook.js';
import {metres} from '../../data/road-facts.js';
import {samples,slice,lengthOf,pointAt,project} from '../../core/line.js';
import {overlaps,insidePolygon,extent} from '../../data/geography.js';
import {accessCorridor,reserveDrives} from '../roads/approaches.js';
import {heading,isMinor} from '../roads/network.js';
import {busBays} from '../streetscape/bays.js';
import {transitStrips} from '../streetscape/transit.js';
import {medianBodies} from '../streetscape/medians.js';
import {accessApron} from '../streetscape/access.js';
import {pairedAccess} from '../streetscape/paired-access.js';
import {oppositeDrive} from '../roads/access-routes.js';
import {BAY_REACH} from '../streetscape/access-bays.js';
import {approachIslands} from '../streetscape/approach-islands.js';
import {junctionIslands} from '../streetscape/splitters.js';
import {roundaboutIslands} from '../streetscape/roundabouts.js';
import {planIslands,mappedRefuges,junctionPavement,raisedPart} from '../streetscape/islands.js';
import {protectedLanes} from '../streetscape/lane-space.js';
import {planWalks} from '../streetscape/walks.js';
import {layFronts} from '../streetscape/fronts.js';
import {planLandings} from '../streetscape/landings.js';
import {crossingLines,medianCuts} from '../streetscape/crossings.js';
import {dividedCrossings} from '../streetscape/divided-crossings.js';
import {planControls} from '../roads/control.js';
import {flaredMouth} from '../roads/flare.js';
import {isLoose,roadFinish} from '../roads/surface.js';
import {tapers} from '../roads/gores.js';
import {medianPavement} from '../roads/medians.js';
import {jointPavement} from '../roads/joints.js';
import * as clip from './clip.js';
import {openRuns} from '../roads/indoors.js';
import {createGrid,fillRegion} from './raster.js';
import {pavementSteps} from './pavement.js';
import {doorWalks,garageDrives} from './drives.js';
import {Outline} from './drives/apron.js';
import {frontWalks} from '../buildings/frontwalk.js';
import {doorWays,doorWayRegions} from '../streetscape/door-ways.js';
import {waterRegion} from '../water/region.js';
import {HARD,readHardGround,TURN} from './hard.js';
import {flares,walkStrip} from './foot-flares.js';
import {footPaving} from './foot-paving.js';
import {engineJunctions} from '../streets2/junctions.js';
import {frontageWalks} from '../streets/kerbs.js';
// (roads-y3 islands) Street concrete is the walks' concrete, not a court's.
// An island the photograph reads pale (streetscape/islands.js readIsland) is poured like the walks too: the court's concrete renders as
// dark as the asphalt beside it, so a refuge the photograph shows standing out read as road (Bass Lake/Northwest east slip, int2 audit).
const poured=(fill,pale)=>fill==='concrete' && (pale || roadLook('islands'))?'kerb-concrete':fill;

const {union,subtract,intersect,corridor,polygonRegion,fillet,circle,clean,dropSmall,rectRegion,offset}=clip;

// A dead end gets a turning bulb when the pixels around it are paved. The pixels say whether and which way it lies, never
// how big: it is built at the ordinary local-street turnaround (about 42 ft to the kerb), whatever the photograph's sharpness.
const BULB=13;
const BEHIND=.9;   // metres of verge kept between a street's kerb and paved ground no map outlines
function bulb(node,edge,imagery,buildings=[],height=null) {
  if (!imagery || edge.cls!=='residential' || edge.length<14) return null;
  const [dx,dz]=heading(edge,edge.a===node?'a':'b');
  for (const r of [13,11,9.5]) {
    // Straight ahead first, then bulbs swung to one side.
    for (const [back,aside] of [[.35,0],[0,0],[.7,0],[.35,.45],[.35,-.45]]) {
      const at=k=>[node.x+(dx*back-dz*aside)*k,node.z+(dz*back+dx*aside)*k],[x,z]=at(r);
      let paved=0,total=0;
      for (let k=0;k<20;k++) for (const f of [.55,.85]) {
        const a=k/20*Math.PI*2,v=imagery.ndvi(x+Math.cos(a)*r*f,z+Math.sin(a)*r*f);
        if (v==null) continue;
        total++;
        if (v<.12) paved++;
      }
      if (total>20 && paved/total>.74) {
        // Smaller only where a mapped building stands closer: kerb, walk and a step of yard before its wall.
        const [cx,cz]=at(BULB),R=Math.max(9.5,Math.min(BULB,wallGap(buildings,cx,cz,BULB+6)-4.5)),fits=Math.min(R,levelRoom(height,...at(R),R));
        return fits<edge.half+1.2?null:circle(...at(fits),fits,40);
      }
    }
  }
  return null;
}

// Where a street of homes turns a square corner its outer side is often rounded out, so that the lots there have a front: an eyebrow.
// The photograph says only whether it is there; it is the standard piece, its kerb 14 m out from the corner and its near side on the
// inner kerbs. Of 12 joins of two streets it finds 6 of the 7 that have one (in 5 places it was not set on) and no other. The corner is where
// two mapped streets join (eyebrow) or a bend inside one (bends, bendBrow): of 47 of those in random places it was not set on 42 come out right, 2 are
// invented (both in car parks the map does not mark) and 3 missed; with none drawn 38 were right.
const BROW={kerb:14,from:8,to:13,paved:.74,least:8.5,homes:4,arm:20};
const sharp=dot=>dot>=-.62 && dot<=.5;
export function eyebrow(node,arms,imagery,buildings=[],height=null) {
  if (!imagery || arms.length!==2 || !arms.every(({edge})=>homely(edge))) return null;
  // Over twenty metres: nearer the corner the line is drawn as a curve.
  const ways=arms.map(({edge,out})=>{const p=(out?slice(edge.points,0,BROW.arm):slice(edge.points,Math.max(0,edge.length-BROW.arm),edge.length)).at(out?-1:0),x=p[0]-node.x,z=p[1]-node.z,l=Math.hypot(x,z) || 1;return [x/l,z/l];});
  return browAt(node,ways,Math.max(...arms.map(({edge})=>edge.half)),imagery,buildings,height);
}
const homely=edge=>edge.cls==='residential' && edge.curbed && !edge.bridge;

// The next stretch of a street past its end, away from it: where the map splits it with nothing else meeting there.
const onward=(edge,node)=>{
  const o=node?.edges.length===2 && node.edges.find(q=>q.edge!==edge);
  if (!o || o.edge.cls!==edge.cls || o.edge.bridge) return [];
  const {points,length}=o.edge;
  return o.out?slice(points,0,Math.min(length,BROW.arm)):slice(points,Math.max(0,length-BROW.arm),length).reverse();
};
/** The square corners inside one mapped street: [{x,z,s,ways}], ways: where the street comes from and goes to. Its very ends are joins, not bends. */
export function bends(edge) {
  const {arm}=BROW,list=[],before=onward(edge,edge.a).reverse(),line=[...before.slice(0,-1),...edge.points,...onward(edge,edge.b).slice(1)],L=lengthOf(line),past=before.length?lengthOf(before):0;
  let best=null;
  for (let s=arm;s<=L-arm;s+=2) {
    const p=pointAt(line,s),ways=[s-arm,s+arm].map(t=>{const q=pointAt(line,t),x=q.x-p.x,z=q.z-p.z,l=Math.hypot(x,z) || 1;return [x/l,z/l];}),dot=ways[0][0]*ways[1][0]+ways[0][1]*ways[1][1];
    if (dot<-.62) {if (best) list.push(best);best=null;}
    else if (!best || dot>best.dot) best={x:p.x,z:p.z,s,ways,dot};
  }
  if (best) list.push(best);
  // Still turning where the reading begins or stops, its corner lies nearer an end than an arm's length: not told.
  return list.filter(b=>sharp(b.dot) && b.s>arm+1 && b.s<L-arm-2).map(b=>({...b,s:b.s-past}));
}
export const bendBrow=(edge,bend,imagery,buildings=[],height=null)=>imagery && homely(edge)?browAt(bend,bend.ways,edge.half,imagery,buildings,height):null;

function browAt(node,[u,v],half,imagery,buildings,height) {
  const dot=u[0]*v[0]+u[1]*v[1];
  if (!sharp(dot)) return null;
  const l=Math.hypot(u[0]+v[0],u[1]+v[1]),dx=-(u[0]+v[0])/l,dz=-(u[1]+v[1])/l;
  let paved=0,total=0;
  for (let r=BROW.from;r<=BROW.to;r++) for (let k=-3;k<=3;k++) {
    const c=Math.cos(k*.3),s=Math.sin(k*.3),q=imagery.ndvi(node.x+(dx*c-dz*s)*r,node.z+(dz*c+dx*s)*r);
    if (q==null) continue;
    total++;if (q<.12) paved++;
  }
  if (total<20 || paved/total<BROW.paved || pavementOut(imagery,node,[u,v],dx,dz)<BROW.least) return null;
  let homes=0;
  for (const b of buildings) if (Math.abs((b.box[0]+b.box[2])/2-node.x)<45 && Math.abs((b.box[1]+b.box[3])/2-node.z)<45) {const a=Math.abs(b.outer.reduce((t,p,i)=>{const q=b.outer[(i+1)%b.outer.length];return t+p[0]*q[1]-q[0]*p[1];},0))/2;if (a>60 && a<650) homes++;}
  if (homes<BROW.homes) return null;
  const inner=half/Math.sqrt((1-dot)/2),out=(BROW.kerb-inner)/2,x=node.x+dx*out,z=node.z+dz*out;
  const radius=levelRoom(height,x,z,Math.min((BROW.kerb+inner)/2,wallGap(buildings,x,z,20)-4.5));
  return radius<8?null:{x,z,radius};
}

const mid=list=>list.sort((a,b)=>a-b)[list.length>>1];
/** How far out from a corner the ground goes on in the street's own colour (metres, the middle of nine rays): bare earth is as little green as pavement, but another colour. */
function pavementOut(imagery,{x,z},ways,dx,dz) {
  if (!imagery.color) return Infinity;
  const tones=[[],[],[]],c=[0,0,0];
  for (const [ux,uz] of ways) for (let r=0;r<=18;r+=2) for (const o of [-1.5,0,1.5]) if (imagery.color(x+ux*r-uz*o,z+uz*r+ux*o,c)) for (const k of [0,1,2]) tones[k].push(c[k]);
  if (tones[0].length<30) return 0;
  const tone=tones.map(mid),out=[];
  // Lighter or darker, or (which tells more) of another hue.
  const off=(px,pz)=>{
    if (!imagery.color(px,pz,c)) return Infinity;
    const q=c.map((v,k)=>v-tone[k]),l=(q[0]+q[1]+q[2])/3;
    return Math.hypot(l,1.5*Math.max(...q.map(v=>Math.abs(v-l))));
  };
  for (let k=-4;k<=4;k++) {
    const a=k*.175,s=Math.sin(a),e=Math.cos(a),vx=dx*e-dz*s,vz=dz*e+dx*s;
    let r=2;
    while (r<24 && !(off(x+vx*r,z+vz*r)>24 && off(x+vx*(r+1),z+vz*(r+1))>20)) r+=.5;
    out.push(r);
  }
  return mid(out);
}

/** How far round a place the ground is a street's: up to the first drop or bank steeper than one (.55 over two metres), at most R. */
function levelRoom(height,x,z,R) {
  if (!height) return R;
  let room=R;
  for (let k=0;k<24;k++) {
    const u=Math.cos(k/12*Math.PI),v=Math.sin(k/12*Math.PI);
    for (let r=2;r<room;r+=.5) if (Math.abs(height(x+u*(r+1),z+v*(r+1))-height(x+u*(r-1),z+v*(r-1)))>1.1) {room=r;break;}
  }
  return room;
}

/** Metres from a point to the nearest mapped wall within reach (reach where none). */
function wallGap(buildings,x,z,reach) {
  let best=reach;
  for (const q of buildings) {
    if (x<q.box[0]-reach || x>q.box[2]+reach || z<q.box[1]-reach || z>q.box[3]+reach) continue;
    if (insidePolygon(x,z,{outer:q.outer,holes:q.holes ?? []})) return 0;
    const r=q.outer;
    for (let i=0,j=r.length-1;i<r.length;j=i++) {
      const [ax,az]=r[j],dx=r[i][0]-ax,dz=r[i][1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
    }
  }
  return best;
}

// Access across the curb belongs to the lot. Rounding an aisle into a through road
// creates a second, wider junction on top of the street planner's lane transition.
export function junctionArms(here) {
  const arms=here.filter(({edge})=>edge.service!=='driveway' && edge.cls!=='unknown');
  return arms.some(({edge})=>!isMinor(edge))?arms.filter(({edge})=>edge.service!=='parking_aisle'):arms;
}

// At the ring itself the outside return needs room to sweep from the
// approach into circulation. Leave narrow forks at the splitter nose alone.
// Clipper samples the circular return to 2 cm; the walk uses this same cut.
export function roundReturn(streets) {
  const ring=streets.find(q=>q.edge.roundabout)?.edge;
  if (!ring || streets.length!==3 || streets.filter(q=>q.edge.roundabout).length!==2) return 1.55;
  const arm=streets.find(q=>!q.edge.roundabout).edge;
  if (arm.link || isMinor(arm) || arm.rank<5) return 1.55;
  return Math.max(1.55,Math.min(4.5,ring.half*1.35,arm.half*1.3,arm.length*.2));
}

// The pin locates a standard bulb. A loop retains a central island and a 5.5 m circulating lane.
// An explicitly drawn loop already has its own corridor.
export function turnaround(node,edge,pins,buildings,height=null) {
  if (edge.bridge || edge.link || edge.service==='driveway' || edge.service==='parking_aisle' ||
      !/^(residential|living_street|service|unclassified|tertiary|track)$/.test(edge.cls)) return null;
  let pin=null,near=5;
  for (const p of pins) {
    const d=Math.hypot(node.x-p.x,node.z-p.z);
    if (d<near) {near=d;pin=p;}
  }
  if (!pin) return null;
  const {x,z,tags}=pin,loop=tags.highway==='turning_loop';
  const normal=isMinor(edge)?8:edge.cls==='living_street'?9.5:edge.cls==='tertiary'?15:12.8;
  const wanted=metres(tags.diameter)/2 || (loop?Math.max(11,normal):normal);
  const most=Math.min(19,wanted,wallGap(buildings,x,z,22)-1.5),radius=levelRoom(height,x,z,most);
  if (radius<Math.max(edge.half+1.2,5)) return null;
  // A very short stub cannot fit a lane approach to an island.
  return {x,z,radius,island:loop && radius>=7.5 && edge.length>radius+near+3?radius-5.5:0};
}

function streetCorridors(edges,nodes,imagery,box,buildings,through,survey,height) {
  const pins=(survey?.nodes ?? []).filter(p=>/^turning_(circle|loop)$/.test(p.tags.highway)),centres=[];
  const curbed=[],open=[],lots=[],drives=[];
  for (const edge of edges) {
    if (!overlaps(edge.box,box,20) || edge.bridge) continue;
    const target=edge.service==='driveway' || edge.cls==='unknown'?drives:isMinor(edge)?lots:edge.curbed?curbed:open;
    for (const end of ['a','b']) if (end==='a'?edge.flareA:edge.flareB) target.push(polygonRegion([{outer:flaredMouth(edge,end)}]));
    // Nothing is paved where it runs on inside a building.
    const ends=target===curbed || target===open?[edge.a,edge.b].map(n=>n.edges.some(q=>q.edge.bridge) && n.edges.filter(q=>!q.edge.bridge && !isMinor(q.edge)).length===1):[false,false];
    if (!edge.indoor && (ends[0] || ends[1])) {
      // Pavement stops where its deck begins.
      target.push(corridor(edge.points,edge.half,{cap:'butt'}),...[edge.a,edge.b].filter((n,k)=>!ends[k]).map(n=>circle(n.x,n.z,edge.half,32)));
      continue;
    }
    for (const [a,b] of openRuns(edge,0,edge.length)) target.push(edge.accessShape && !edge.indoor?accessCorridor(edge):corridor(edge.indoor?slice(edge.points,a,b):edge.points,edge.half,{cap:target===drives || target===lots?'butt':'round'}));
  }
  for (const node of nodes.values()) {
    if (node.x<box[0]-20 || node.x>box[2]+20 || node.z<box[1]-20 || node.z>box[3]+20) continue;
    const here=node.edges.filter(({edge})=>!edge.bridge);
    if (node.edges.length===1 && here.length===1) {
      const edge=here[0].edge,end=turnaround(node,edge,pins,buildings,height);
      if (end) {
        node.bulb=end;
        const {x,z,radius,island}=end,reach=Math.min(edge.length,radius+12);
        const stem=edge.a===node?slice(edge.points,0,reach):slice(edge.points,edge.length-reach,edge.length);
        const shape=fillet(union(circle(x,z,radius,48),corridor(stem,edge.half)),Math.min(5,radius*.35));
        (isMinor(edge)?lots:edge.curbed?curbed:open).push(shape);
        if (island) {
          centres.push(circle(x,z,island,36));
          node.loop=end;
        }
        continue;
      }
      const shape=bulb(node,edge,imagery,buildings,height);
      if (shape) (here[0].edge.curbed?curbed:open).push(fillet(union(shape,corridor(here[0].edge.points,here[0].edge.half)),6));
      continue;
    }
    if (here.length<2 || node.gore) continue;
    const streets=junctionArms(here),brow=here.length===2 && node.edges.length===2?eyebrow(node,here,imagery,buildings,height):null;
    if (brow) {
      node.bulb=brow;
      const arm=({edge,out})=>corridor(out?slice(edge.points,0,Math.min(edge.length,32)):slice(edge.points,Math.max(0,edge.length-32),edge.length),edge.half);
      curbed.push(fillet(union(circle(brow.x,brow.z,brow.radius,48),...here.map(arm)),6));
      continue;
    }
    if (streets.length<3 && !(streets.length===2 && sharpTurn(streets))) continue;
    const ranks=streets.map(({edge})=>edge.rank).sort((a,b)=>b-a);
    const minor=streets.some(({edge})=>isMinor(edge));
    const radius=streets.some(q=>q.edge.roundabout || q.edge.roundApproach)?roundReturn(streets):minor?(node.accessRadius ?? 4.2):ranks[0]>=6 && ranks[2]>=5?10.5:ranks[0]>=5?8:6;
    const widest=Math.max(...streets.map(({edge})=>edge.half));
    const reach=node.accessRadius?widest+radius+1:widest*1.6+radius*2.4;
    const arm=({edge,out})=>corridor(out?slice(edge.points,0,reach+12):slice(edge.points,edge.length-reach-12,edge.length),edge.half,{cap:'round'});
    // Slip lanes (links) are not rounded into the corner: the fillet would pave the island between a carriageway and its slip lane.
    const kerbed=streets.filter(q=>!q.edge.link),slips=kerbed.length>=2?streets.filter(q=>q.edge.link):[];
    const joined=intersect(union(fillet(union(...(slips.length?kerbed:streets).map(arm)),radius),...slips.map(arm)),circle(node.x,node.z,reach,36));
    const main=streets.reduce((best,s)=>s.edge.rank>best.edge.rank?s:best,streets[0]).edge;
    // At a service entrance the fillet includes the aisle itself. Let the through
    // walk own its strip of that apron. The main carriageway has its own uncut
    // corridor above, including any width transition added below.
    const target=isMinor(main)?lots:main.curbed?curbed:open;
    const entrance=minor && target!==lots && streets.filter(q=>!isMinor(q.edge)).length<=2;
    const paved=entrance && through.length?subtract(joined,through):joined;
    // Where loose stone meets a sealed street, only the sealed arms' own corners are kerbed: the corners rounded off for the loose arm
    // are its own surface, with no kerb return running round on to it.
    if (target!==lots && streets.some(q=>isLoose(q.edge) && !isMinor(q.edge))) {
      const sealed=(slips.length?kerbed:streets).filter(q=>!isLoose(q.edge));
      const own=sealed.length?intersect(fillet(union(...sealed.map(arm)),radius),paved):[];
      node.looseCorners=own.length?subtract(paved,own):paved;
      open.push(node.looseCorners);
      const lead=sealed.reduce((best,s)=>!best || s.edge.rank>best.rank?s.edge:best,null);
      if (own.length) (isMinor(lead)?lots:lead.curbed?curbed:open).push(own);
    } else target.push(paved);
  }
  for (const edge of edges) {
    edge.brows=[];
    if (!homely(edge) || edge.indoor) continue;
    for (const bend of bends(edge)) {
      const brow=bend.x>box[0]-20 && bend.x<box[2]+20 && bend.z>box[1]-20 && bend.z<box[3]+20 && bendBrow(edge,bend,imagery,buildings,height);
      // Close to a join that is itself rounded out, it is the same corner.
      if (!brow || [edge.a,edge.b].some(n=>n.bulb && Math.hypot(n.x-bend.x,n.z-bend.z)<BROW.kerb)) continue;
      edge.brows.push(brow);
      curbed.push(fillet(union(circle(brow.x,brow.z,brow.radius,48),corridor(slice(edge.points,Math.max(0,bend.s-32),Math.min(edge.length,bend.s+32)),edge.half),
        ...[edge.a,edge.b].filter((n,k)=>n.edges.length===2 && (k?edge.length-bend.s:bend.s)<32).flatMap(n=>n.edges.filter(q=>q.edge!==edge && homely(q.edge)).map(({edge:o,out})=>corridor(out?slice(o.points,0,Math.min(o.length,32)):slice(o.points,Math.max(0,o.length-32),o.length),o.half)))),6));
    }
  }
  for (const {edge,ring} of tapers(nodes)) if (!edge.bridge && overlaps(edge.box,box,20)) (edge.curbed?curbed:open).push(polygonRegion([{outer:ring}]));
  return {curbed:clip.joined(...curbed),open:clip.joined(...open),lots,drives,centres};
}
/** Where a sealed street of homes ends or turns a square corner: cars turn there, on its own pavement ({x,z,make}). */
export function turningPlaces(edges,box) {
  const out=[],add=(edge,{x,z})=>{if (x>box[0]-TURN && x<box[2]+TURN && z>box[1]-TURN && z<box[3]+TURN) out.push({x,z,make:roadFinish(edge)===3?'concrete':'asphalt'});};
  for (const edge of edges) if (/^(residential|living_street)$/.test(edge.cls) && !edge.rural && !edge.bridge && !isLoose(edge)) {
    for (const node of [edge.a,edge.b]) if (node && (node.edges.length===1 || node.edges.length===2 && node.edges[0].edge===edge && sharpTurn(node.edges))) add(edge,node);
    for (const bend of bends(edge)) add(edge,bend);
  }
  return out;
}
/** The ground of the gravel and dirt streets, less the sealed streets they meet. */
export function looseRoads(edges,nodes,box) {
  const loose=[],sealed=[];
  for (const e of edges) if (!isMinor(e) && !e.bridge && overlaps(e.box,box,e.half+2)) {
    if (isLoose(e)) loose.push(e);else sealed.push(e);
  }
  if (!loose.length) return [];
  const near=sealed.filter(e=>loose.some(o=>overlaps(o.box,e.box,30)));
  const corners=[...nodes.values()].map(n=>n.looseCorners).filter(r=>r?.length);
  return subtract(union(...loose.map(e=>corridor(e.points,e.half+.3,{cap:'round'})),...corners),...near.map(e=>corridor(e.points,e.half,{cap:'butt'})));
}
function sharpTurn([a,b]) {
  const u=heading(a.edge,a.out?'a':'b'),v=heading(b.edge,b.out?'a':'b');
  return u[0]*v[0]+u[1]*v[1]>-.5;
}

// An open field beside one corner can make a divided urban approach
// look rural. Use the two divided legs around a signal and the fitted
// turn, all available beyond the tile. The refuge mesh itself might
// only exist on the neighbouring tile.
export function turnKerbs(edges,controls,box) {
  const mask=[];
  for (const e of edges) {
    if (!e.turnFit || !overlaps(e.box,box,100)) continue;
    const first=e.a.edges.find(q=>q.out && !q.edge.link)?.edge;
    const from=e.b.edges.find(q=>!q.out && !q.edge.link)?.edge;
    // A short feeder beside a long slip may end where the left lane
    // opens. Follow that surveyed split to the signal, never a fork.
    let into=first;
    if (first?.turnAlongside && first.length<36 && first.b.edges.length===2 &&
        first.b!==from?.a) into=first.b.edges.find(q=>q.out && q.edge.turnAlongside &&
          q.edge.name===first.name && q.edge!==first)?.edge;
    if (!into?.divided || !from?.divided || into.b!==from.a || into.lanes[0]<2 || from.lanes[0]<2 ||
        !controls.get(into.b.key)?.arms.some(a=>a.control==='signal')) continue;
    const arms=[into,...[...e.a.edges,...e.b.edges].map(q=>q.edge)];
    for (const road of new Set(arms)) {
      if (road.curbed || road.bridge || road.freeway || road!==e && !road.divided ||
          road.streetTags?.shoulder==='yes' || road.streetTags?.kerb==='no') continue;
      const end=road.b===e.a || road.b===e.b;
      // Limit the change to the junction and adjacent approach. Keep the
      // remainder of a long rural segment on its measured shoulder.
      const points=road===e || road===first || road===into || road===from?road.points:
        slice(end?road.points.toReversed():road.points,0,80);
      mask.push(corridor(points,road.half+2,{cap:'round'}));
    }
  }
  return union(...mask);
}


/**
 * frontage: [{id,garage,door}] from the building plan (optional).
 * site: {recreation,yards,rails}, track bed region and flat surfaces other kits planned: [{kind,outer,holes,finish}].
 */
export function buildRegions(tile,network,frontage=null,site={recreation:[],yards:[]}) {
  const steps=regionSteps(tile,network,frontage,site);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}
/** The same in pieces. */
export function* regionSteps(tile,network,frontage,site) {
  const {padded,vectors,imagery}=tile,{edges,nodes}=network;
  const window=rectRegion(padded);
  const plan=planWalks(tile,network);
  const through=union(...plan.lines.filter(l=>l.beside || l.crossing).map(l=>corridor(l.points,l.half,{cap:'round'})));
  const streets=streetCorridors(edges,nodes,imagery,padded,vectors.nearBuildings ?? [],through,vectors.surveyed,tile.rawHeight);
  // The street engine's junction outlines (gen/streets2, when it plans the streets) close what lies between the arms' corners.
  const held=engineJunctions(tile,edges,padded);
  if (held.length) for (const curbed of [true,false]) {
    const rings=held.filter(j=>j.curbed===curbed).map(j=>({outer:j.ring}));
    if (rings.length) streets[curbed?'curbed':'open']=union(streets[curbed?'curbed':'open'],polygonRegion(rings));
  }
  // The paved middle of a freeway carries its barrier.
  streets.open=union(streets.open,medianPavement(tile.medians,padded));
  for (const {region,curbed} of tile.joints?jointPavement(tile.joints,padded):[]) {if (curbed) streets.curbed=union(streets.curbed,region);else streets.open=union(streets.open,region);}
  tile.streetTransit=transitStrips(tile,edges);
  if (tile.streetTransit.length) streets.curbed=union(streets.curbed,...tile.streetTransit.map(s=>corridor(s.points,s.width/2+.1)));
  const bays=busBays(tile,edges);
  if (bays.length) streets.curbed=union(streets.curbed,...bays);
  const approaches=approachIslands(tile,network).filter(i=>!(vectors.rails ?? []).some(r=>r.kind==='tram' && overlaps(r.box,i.box,2) && project(r.points,i.x,i.z).distance<2.5));
  const onTram=i=>(vectors.rails ?? []).some(r=>r.kind==='tram' && overlaps(r.box,i.box,2) && project(r.points,i.x,i.z).distance<3.4);
  // All street pavement as it stands, joined once however often it is asked for between changes.
  let known=[];
  const travelled=()=>{
    if (known[0]!==streets.curbed || known[1]!==streets.open) known=[streets.curbed,streets.open,clip.joined(streets.curbed,streets.open)];
    return known[2];
  };
  const pavementRings=travelled(),junctions=junctionPavement(tile,network,pavementRings);
  if (junctions.length) streets.curbed=union(streets.curbed,polygonRegion(junctions));
  // Between the carriageways of a divided street: one body each stretch, kerb to kerb (streetscape/medians.js).
  const median=tile.medianPlan=medianBodies(tile,network,union(pavementRings,...streets.lots));
  const entries=[];
  for (const e of edges) if (e.service==='driveway' && overlaps(e.box,padded,BAY_REACH)) {
    const entry=accessApron(e,imagery);
    if (!entry) continue;
    const box=extent(entry.outer);
    if (vectors.nearBuildings.some(b=>overlaps(b.box,box))) continue;
    if ([...entry.bays,...entry.islands].some(shape=>{
      const bounds=extent(shape.outer);
      return vectors.nearBuildings.some(b=>overlaps(b.box,bounds) &&
        intersect(polygonRegion([b]),polygonRegion([shape])).length);
    })) continue;
    entries.push(entry);
    entry.main.accessGuide=entry;
    for (const {merge} of entry.bays) if (merge) merge.edge.accessExit=merge.gap;
  }
  const pairs=[];
  for (const edge of edges) if (edge.length<=14 && overlaps(edge.box,padded,54)) {
    const pair=pairedAccess(edge,imagery,plan.lines);
    if (!pair) continue;
    const box=extent(pair.outer);
    if (vectors.nearBuildings.some(b=>overlaps(b.box,box) &&
        intersect(polygonRegion([b]),polygonRegion([pair])).length)) continue;
    pairs.push(pair);
  }
  if (pairs.length) streets.curbed=union(streets.curbed,polygonRegion(pairs));
  const accesses=[...entries,...pairs];
  const accessWalks=polygonRegion(accesses.flatMap(e=>e.walks));
  const accessIslands=accesses.flatMap(e=>e.islands),accessBeds=polygonRegion(accessIslands);
  if (entries.length) {
    // The matching parking connector at a two-sided opening carries traffic
    // through the walk in the same way as the main entrance.
    const opposite=entries.map(e=>oppositeDrive(e.main)).filter(Boolean).map(drive=>{
      const node=drive.a.medianAccess?drive.a:drive.b;
      const street=node.edges.filter(({edge:e})=>!isMinor(e) && !e.bridge).map(({edge:e,out})=>
        corridor(slice(out?e.points:e.points.toReversed(),0,18),e.half));
      const lane=corridor(drive.points,drive.half,{cap:'butt'});
      const mouth=intersect(circle(node.x,node.z,14),fillet(union(lane,...street),3));
      // Add only the two returns. The adjacent median and pocket retain
      // their fitted widths even when the routing line is off centre.
      return union(lane,subtract(mouth,...street));
    });
    streets.curbed=union(streets.curbed,polygonRegion(entries.flatMap(e=>[e,...e.bays])),...opposite);
  }
  // Left-turn bays cut into a median are kerbed street (streetscape/medians.js bayStrips).
  if (median.bays?.length) streets.curbed=union(streets.curbed,subtract(median.bays,pavementRings));
  if (median.restored?.length) streets.curbed=subtract(streets.curbed,median.restored);
  // A continuous refuge survives the pavement fillets at both slip forks.
  // Trim it once at the crossing, not once for each carriageway segment.
  for (const node of network.nodes.values()) if (node.divider && overlaps(extent(node.divider),padded,8)) {
    const strip=corridor(node.divider,.75,{cap:'round'}),joint=corridor(node.divider,1.2,{cap:'round'});
    const mouth=corridor([[node.x,node.z],node.divider[0]],1.3,{cap:'round'});
    const replace=union(joint,mouth);
    median.bodies=median.bodies.flatMap(b=>!overlaps(b.box,extent(node.divider),16)?[b]:
      clip.toPolygons(subtract(polygonRegion([b]),replace)).map(p=>{
        const outer=clip.fromRing(p.outer);return {...b,outer,holes:p.holes.map(clip.fromRing),box:extent(outer)};
      }));
    for (const p of clip.toPolygons(strip)) {
      const outer=clip.fromRing(p.outer);median.bodies.push({outer,holes:[],box:extent(outer),fill:'concrete'});
    }
    median.whole=union(subtract(median.whole,replace),strip);
    streets.curbed=subtract(union(streets.curbed,replace),strip);
    streets.open=subtract(streets.open,strip);
  }
  // Crossings cut through it at grade; what that leaves too small to plant is poured.
  const controls=tile.earlyControls=planControls(network,vectors,tile.origin,tile.imagery);
  const {crossings,pavement:mouthsPaved}=dividedCrossings(crossingLines(controls,vectors.crossings ?? []),median,streets,imagery);
  if (mouthsPaved.length) streets.curbed=union(streets.curbed,mouthsPaved);
  median.cuts=medianCuts(crossings,vectors.paths,subtract(median.whole,mouthsPaved));
  const cuts=mouthsPaved.length?union(mouthsPaved,median.cuts):median.cuts;
  if (cuts.length) {
    median.whole=subtract(median.whole,cuts);
    median.bodies=median.bodies.flatMap(b=>clip.toPolygons(subtract(polygonRegion([b]),cuts)).map(p=>{const outer=clip.fromRing(p.outer),area=clip.areaOf([p.outer]);return {...b,outer,holes:p.holes.map(clip.fromRing),fill:area<4?'concrete':b.fill};}));
  }
  const inMedian=i=>median.bodies.some(b=>overlaps(b.box,i.box) && insidePolygon(i.x,i.z,b));
  const islands=planIslands(tile,network,pavementRings).filter(i=>i.form!=='median' && !inMedian(i) && !junctions.some(p=>insidePolygon(i.x,i.z,p))).filter(i=>!onTram(i) && !approaches.some(a=>insidePolygon(a.x,a.z,i) || insidePolygon(i.x,i.z,a)));
  for (const round of roundaboutIslands(tile,network)) {
    const old=islands.findIndex(i=>insidePolygon(i.x,i.z,round));
    if (old>=0) islands.splice(old,1);
    const cut=polygonRegion([round]);
    if (round.surveyRim) {
      // Backfill the rounded corners with pavement, so shrinking the
      // island cannot leave triangular gaps between it and the road.
      const rim=polygonRegion([{outer:round.surveyRim}]);
      streets.curbed=union(streets.curbed,rim);
      delete round.surveyRim;
    }
    streets.curbed=subtract(streets.curbed,cut);streets.open=subtract(streets.open,cut);
    islands.push(round);
  }
  for (const pocket of [...approaches,...junctionIslands(tile,network).filter(p=>p.form!=='splitter')]) {
    if (islands.some(i=>insidePolygon(pocket.x,pocket.z,i))) continue;
    const cut=polygonRegion([pocket]);
    streets.curbed=subtract(streets.curbed,cut);streets.open=subtract(streets.open,cut);
    islands.push(pocket);
  }
  for (const refuge of mappedRefuges(tile,network)) {
    // A mapped island that is a divided street's median is that median's (its body and finish are the median kit's).
    if (islands.some(i=>Math.hypot(i.x-refuge.x,i.z-refuge.z)<2) || inMedian(refuge)) continue;
    const lanes=[];
    for (const edge of edges) if (!edge.bridge && overlaps(edge.box,refuge.box,edge.half)) {
      lanes.push(...protectedLanes(edge));
    }
    const free=subtract(polygonRegion([refuge]),...lanes);
    for (const p of clip.toPolygons(free)) {
      if (clip.areaOf([p.outer])<2) continue;
      islands.push({...refuge,outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)});
    }
    streets.curbed=subtract(streets.curbed,free);streets.open=subtract(streets.open,free);
  }
  if (roadLook('junctions')) for (let k=islands.length-1;k>=0;k--) {
    const island=islands[k];
    if (island.form!=='channelising' || island.paint) continue;
    const parts=raisedPart(tile,island);
    if (!parts) continue;
    streets.open=union(streets.open,subtract(polygonRegion([island]),...(parts.length?[polygonRegion(parts)]:[])));
    islands.splice(k,1,...parts);
  }
  if (accessBeds.length) {
    streets.curbed=subtract(streets.curbed,accessBeds);
    streets.open=subtract(streets.open,accessBeds);
    islands.push(...accessIslands);
  }
  if (streets.centres.length) {
    const core=union(...streets.centres);
    streets.curbed=subtract(streets.curbed,core);
    streets.open=subtract(streets.open,core);
    streets.lots=streets.lots.map(lot=>subtract(lot,core));
  }
  const kerbs=turnKerbs(edges,controls,padded);
  if (kerbs.length) {
    streets.curbed=union(streets.curbed,intersect(kerbs,streets.open));
    streets.open=subtract(streets.open,kerbs);
  }
  // Whatever else was laid along a gravel or dirt road (tapers, junction outlines, bays), it has no kerb: it all counts as open road.
  const loose=looseRoads(edges,nodes,padded);
  if (loose.length) {
    streets.open=union(streets.open,intersect(streets.curbed,loose));
    streets.curbed=subtract(streets.curbed,loose);
  }
  // Crosswalk landings (streetscape/landings.js): each end lands behind its kerb; facing landings join through their refuge (cut at grade)
  // or corner, and the rest join the nearest walk.
  const landed=planLandings(crossings,travelled(),islands,plan.lines,imagery);
  islands.splice(0,islands.length,...landed.islands);
  tile.landings=landed.landings;
  // Only send the fitted axes to the main thread. Keep graph references in the worker.
  const [x0,z0,x1,z1]=tile.bounds;
  tile.crossingAxes=crossings.filter(({x,z})=>x>=x0 && x<x1 && z>=z0 && z<z1)
    .map(({x,z,dx,dz,left,right,k=0})=>({x,z,dx,dz,left,right,k}));
  tile.streetIslands=islands;
  for (const island of islands) {
    if (island.paint) {
      streets.open=union(streets.open,polygonRegion([island]));
      continue;
    }
    (tile.kitOutlines ??= []).push(island);
    // A kerbed island is ground at kerb height, finished; only a roundabout's mountable apron rises on its own.
    if (island.form==='roundabout') site.recreation.push({...island,kind:'island',finish:island.fill});
    else if (island.fill!=='semi') site.recreation.push({...island,kind:'flat',finish:poured(island.fill,island.pale)});
  }
  for (const b of median.bodies) if (b.fill!=='grass') site.recreation.push({...b,kind:'flat',finish:poured(b.fill)});
  // Water gives way to every street on the ground: those cross on a bank.
  const water=waterRegion(tile,streets.lots.length?union(travelled(),...streets.lots):travelled());
  const parking=polygonRegion(vectors.parking.filter(p=>overlaps(p.box,padded)));
  // Roofs on posts shelter pavement: they are no walls.
  const covers=new Set([...(tile.buildingPlan?.covers ?? []).map(c=>c.id),...(tile.streetPlan?.claimed ?? [])]);
  for (const pad of plan.pads) if (pad.coverId!=null) covers.add(pad.coverId);
  const footprints=polygonRegion(vectors.nearBuildings.filter(b=>b.minHeight<2 && !covers.has(b.id)).flatMap(b=>b.grounds ?? [b]));
  const all=travelled();
  // Aisles and lot streets share one pavement with the lots they serve, mapped or seen.
  const mapped=union(parking,...streets.lots);
  const fill=(regions,grid)=>{for (const region of regions) if (region.length) fillRegion(grid,region,1);return grid;};
  const planned=polygonRegion([...site.recreation,...site.yards]);
  // Under a deck or along a freeway the picture shows the structure or its gravel, not a lot.
  const spans=edges.filter(e=>(e.bridge || e.freeway || e.link) && overlaps(e.box,padded,e.half+9)).map(e=>corridor(e.points,e.half+(e.bridge?1.5:8)));
  for (const r of vectors.rails ?? []) if (r.bridge && overlaps(r.box,padded,5)) spans.push(corridor(r.points,4));
  const track=site.rails?.length?subtract(intersect(site.rails,window),all,...streets.lots):[];
  // Sand is as pale and dead as a lot.
  const sand=polygonRegion((vectors.sand ?? []).filter(p=>overlaps(p.box,padded)));
  // Nor do the poured walks of a campus lead a car park on over the lawns, pale as they are.
  const paces=plan.lines.filter(l=>l.whole && !l.crossing).map(l=>corridor(l.points,l.half,{cap:'butt'})),own0=paces.length?subtract(union(...paces),mapped):[];
  const blocked=fill([all,water,footprints,planned,track,accessBeds,own0,sand.length?subtract(sand,mapped):sand,...spans],createGrid(padded,1,Uint8Array));
  yield;
  const seen=yield* pavementSteps(tile,blocked,fill([mapped],createGrid(padded,1,Uint8Array)),fill([all],createGrid(padded,1,Uint8Array)));
  yield;
  // A walk beside a street runs on across a lot's frontage and a drive's mouth (AASHTO 4.17.1): the lot or drive stops at the walk and
  // resumes behind it, and where an aisle or a drive crosses the walk the kerbs either side of it are lowered (openings, below).
  const pads=polygonRegion(plan.pads.flatMap(p=>p.rings).map(outer=>({outer})));
  const verge=polygonRegion(plan.verges.map(outer=>({outer}))),pavedVerge=polygonRegion(plan.pavedVerges.map(outer=>({outer})));
  const front=union(through,pads,pavedVerge,accessWalks,...landed.walks);
  const paved0=dropSmall(subtract(clean(fillet(union(mapped,reserveDrives(own0.length?subtract(offset(seen,.3),own0):offset(seen,.3),edges,padded)),1.8)),all,water,track,median.whole),2);
  // Stop a lot at the back of the verge. Only an actual aisle can carry its pavement
  // across the planting strip. A lot polygon touching the street is not a driveway.
  const buffer=verge.length?subtract(offset(verge,.18),...streets.lots):[];
  // A front: the strip between the kerb and what is paved behind it, open only where an entrance is mapped or seen (streetscape/fronts.js).
  const laid=tile.fronts?layFronts(edges,tile.fronts,padded):null,rings=list=>polygonRegion(list.map(outer=>({outer})));
  const gaps=laid?union(rings(laid.gaps.map(g=>g.ring)),...laid.stubs.map(q=>corridor(q.points,q.half,{cap:'butt'}))):[];
  // Of the aisles, only those that come near a strip are cut from it.
  const along=laid?laid.strips.map(boxOf):[],beside=streets.lots.filter(r=>r.some(q=>{const b=boxOf(q.map(p=>[p.X/clip.SCALE,p.Y/clip.SCALE]));return along.some(a=>overlaps(a,b));}));
  // Cut as they are, all wound one way: joining them first would only be done again by the cut.
  const wound=list=>list.map(ring=>{const r=clip.toRing(ring);return clip.areaOf([r])<0?r.reverse():r;});
  const bed=(strips,cores)=>strips.length?union(subtract(wound(strips),gaps,...beside),subtract(wound(cores),gaps)):[];
  const beds=laid?bed(laid.strips,laid.cores):[],seenGaps=laid?rings(laid.gaps.filter(g=>!g.map && g.yard).map(g=>g.ring)):[];
  let lots=front.length || beds.length || accessBeds.length || streets.centres.length?dropSmall(subtract(paved0,front,buffer,beds,accessBeds,...streets.centres),2):paved0;
  const own=garageDrives(tile,edges,union(all,lots));
  const drives0=dropSmall(subtract(intersect(union(...streets.drives,...own),window),
    all,lots,water,accessBeds,offset(footprints,-.15)),2);
  let drives=front.length?dropSmall(subtract(drives0,front),2):drives0;
  const mouths=front.length?offset(intersect(front,union(...streets.lots,drives0,seenGaps.length?intersect(seenGaps,paved0):[])),.6):[];
  yield;
  const decks=edges.filter(e=>e.bridge && overlaps(e.box,padded));
  const walks=[accessWalks],trails=[],ramps=[],boards=[];
  if (tile.railPlan?.railOpenings?.length) ramps.push(tile.railPlan.railOpenings);
  // A trailer crosses the car park perimeter here. Cut the actual kerb instead
  // of raising a second slab over it. Include the flare at the approach.
  for (const r of tile.ruralPlan ?? []) if (r.ramp) {
    const pad=r.flats.find(f=>f.ramp);
    if (pad) ramps.push(offset(clip.polygonRegion([pad.shape]),1.25));
  }
  // A mapped crossing is ramped wherever it meets a kerb: one line drawn round a junction crosses several streets, and its corners each.
  const kerbLine=new Outline(all);
  for (const path of vectors.paths) {
    if (path.bridge || !overlaps(path.box,padded,4) || !path.crosswalk) continue;
    for (const line of [path.points,path.points.toReversed()]) {
      let hits=0;
      for (let i=1;i<line.length;i++) {
        const hit=kerbLine.enter(line[i-1],line[i]);
        if (hit) {hits++;ramps.push(circle(hit.x,hit.z,1.5,12));}
      }
      if (!hits) ramps.push(circle(line[0][0],line[0][1],1.5,12));
    }
  }
  // Walks and paths as planned along their streets (streetscape/walks.js); one that crosses a street is ramped at both kerbs.
  for (const planned of plan.lines) {
    const {path,points,half,kind}=planned;
    if (overlaps(path.box,padded,2)) for (const line of [points,points.toReversed()]) for (let i=1;i<line.length;i++) {
      const hit=kerbLine.enter(line[i-1],line[i]);
      if (hit) ramps.push(circle(hit.x,hit.z,Math.max(1.2,half+.4),12));
    }
    if (/wood|boards|metal_grid|composite/.test(path.surface) && !path.sidewalk) {boards.push(...boardwalk(path));continue;}
    (kind==='walk'?walks:trails).push(walkStrip(planned,plan.lines));
  }
  walks.push(...landed.walks,...doorWalks(tile,edges),...frontWalks(tile));
  // The main doors of schools, churches, halls and shops: out to the walk, the lot or the street before them.
  let carRoom=null,shut=null; // most tiles have homes alone, and need neither
  const ways=doorWays((tile.buildingPlan?.frontage ?? []).filter(f=>f.door && overlaps([f.door.x,f.door.z,f.door.x,f.door.z],padded,32)),{lines:plan.lines.map(l=>({points:l.points,half:l.half,box:l.path.box})),floors:{enter:(a,b)=>(carRoom??=new Outline([...all,...lots,...drives])).enter(a,b)},streets:kerbLine,walls:{enter:(a,b)=>(shut??=new Outline([...footprints,...water])).enter(a,b)},height:tile.rawHeight,ringOf:f=>tile.buildingPlan.byId?.get(f.id)?.reg?.ring});
  (tile.frontLines ??= []).push(...ways);
  walks.push(...doorWayRegions(ways),median.cuts,pads,pavedVerge,polygonRegion(frontageWalks(network.edges,padded)));
  yield;
  // Courts and play surfaces give way to pavement only; patios and decks to everything.
  const inset=offset(footprints,-.05); // asked three times below; the same each time (s4)
  const ballast=site.rails?.length?dropSmall(subtract(intersect(site.rails,window),all,lots,drives,water,inset),.5):[];
  const solid=clip.joined(all,lots,drives,water,ballast);
  const recreation=cut(site.recreation,solid),courts=union(...recreation.map(r=>r.region));
  let paved=clip.joined(solid,courts,inset);
  // What is left of a path beside another surface too thin to walk is let go: no sliver strips along a walk or a kerb.
  const webs=flares(plan.lines,tile.bounds);
  walks.push(...webs);
  let walk=dropSmall(clip.open(subtract(clean(fillet(union(...walks),.9)),paved,median.whole),.3),.6);
  // A drive or a lot stopped at such a strip runs on to the kerb: left as ground it was an open slit along the lowered kerb.
  const spare=front.length?clip.open(subtract(intersect(front,union(drives0,paved0)),walk,paved,beds,buffer),.01):[];
  if (spare.length) {
    // A crumb given to a lot would only put a jog in its kerb.
    const own=intersect(spare,drives0),rest=dropSmall(clip.open(subtract(spare,drives0),.1),1);
    if (own.length) drives=union(drives,own);
    if (rest.length) lots=union(lots,rest);
    paved=clip.joined(paved,own,rest);
  }
  // These masks can include every street and walk in the halo. Only
  // build one when there is actually a surface to cut against it.
  const planks=boards.length?apart(cut(boards,union(paved,walk))):[];
  const planked=union(...planks.map(r=>r.region)),trail=dropSmall(clip.open(subtract(clean(fillet(union(...trails),.9)),paved,walk,planked,median.whole),.35),.6);
  const yards=site.yards.length?cut(site.yards,union(solid,walk,trail,courts,planked)):[];
  const flats=[...recreation,...yards,...planks],flat=union(courts,planked,...yards.map(r=>r.region));
  // Sub-millimetre cracks between fitted bays and the arterial can close
  // into tiny rings. Remove those before assigning the underlying ground,
  // or an imperceptible hole grows a full curb in the travelling lane.
  const sealed=dropSmall(streets.curbed,.01);
  const street=subtract(sealed,water),road=subtract(streets.open,sealed,water);
  // One outline around all travelled pavement; a curb stands on the parts that are curbed (see index.js).
  // A median stands behind a kerb, whatever the carriageways beside it are.
  // Keep the very same edge as the street and ground meshes. Cleaning
  // consecutive nearly collinear points can turn a long shallow bend into
  // a chord behind the ground skirt. The curb sweep bounds its own error.
  // Gravel lanes and gravel lots are travelled too, but nobody pours a kerb round loose stone.
  const stone=[...edges.filter(e=>isMinor(e) && !e.bridge && e.service!=='driveway' && isLoose(e) && overlaps(e.box,padded,e.half)).map(e=>corridor(e.points,e.half+.3,{cap:'butt'})),
    ...vectors.parking.filter(p=>isLoose(p) && overlaps(p.box,padded)).map(p=>polygonRegion([p]))];
  const unkerbed=stone.length?intersect(union(...stone),lots):[];
  const curbed=union(street,unkerbed.length?subtract(lots,unkerbed):lots,median.whole.length?intersect(offset(median.whole,.8),road):[]);
  // Ground no map outlines, seen to be paved or yarded: level with the pavement it meets, and no curb between.
  const over=spans.length?union(...spans):[],taken=[street,road,lots,drives,walk,trail,water,ballast,flat,inset,over,median.whole,verge,accessBeds];
  yield;
  const seenHard=tile.imagery?readHardGround(tile,{taken,paved:[street,road,lots,drives],built:[footprints],lots:[lots],streets:[street,road],turns:turningPlaces(edges,padded)}):null;
  // An entrance only seen, if wider than a driveway, lowers the kerb only as far as paving a car can use lies behind it: a broad walk or a
  // roof beside the street looks open as well.
  const seenOnes=laid?laid.gaps.filter(g=>g.back && g.yard):[],long=seenOnes.filter(g=>g.s1-g.s0>DOOR),led=long.length?intersect(rings(long.map(g=>g.back)),union(lots,drives,seenHard?.all ?? [])):[];
  const entrances=[...rings(seenOnes.filter(g=>g.s1-g.s0<=DOOR).map(g=>g.ring)),...(led.length?intersect(rings(long.map(g=>g.ring)),offset(led,LED)):[])];
  const openings=union(offset(median.cuts,.3),mouths,...streets.drives.map(r=>intersect(r,window)),...tile.drivePlan.drives.map(d=>d.opening ?? d.region),entrances,...ramps);
  if (seenHard && (street.length || laid?.broad.length)) {
    // The kerb of a street runs on past such ground, with a strip of verge behind it: it opens at a drive, an entrance or a ramp,
    // not wherever a picture reads as paved.
    const behind=intersect(offset(street,BEHIND),seenHard.all),wide=laid?.broad.length?intersect(subtract(wound(laid.broad),gaps),seenHard.all):[];
    const shut=behind.length || wide.length?subtract(union(behind,wide),offset(openings,.3)):[];
    if (shut.length) {
      for (const make of HARD) if (seenHard[make].length) seenHard[make]=subtract(seenHard[make],shut);
      seenHard.all=subtract(seenHard.all,shut);
    }
  }
  // Squares, malls and forecourts are floors for people, laid with the walks.
  const feet=footPaving(tile,{hard:seenHard,walk,cars:[lots,drives],streets:[street,road],webs});
  walk=feet.walk;
  const hard=seenHard?seenHard.all:[];
  tile.hard=seenHard;
  // The hair itself goes to the lot: left as ground it would stand up as a blade of grass at the height of the strips beside it.
  const across=gaps.length?acrossEntrances(gaps,[...lots,...hard]):[],served=across.length?[...lots,...subtract(across,street,road,lots,drives,walk,trail,water,flat,ballast,hard)]:lots;
  // Ground left as a sliver between hard pieces (under 12 cm across) stands at its own height beside them: a step underfoot. The walk it touches takes it.
  let ground=subtract(window,street,road,served,drives,walk,trail,water,flat,ballast,hard,across),walked=walk;
  // With no walk there is nothing for a sliver to join: the cut is not made (s4: an intersection with nothing is empty).
  const thin=walk.length?intersect(subtract(ground,clip.open(ground,.06)),offset(walk,.1)):[];
  if (thin.length) {walked=union(walk,thin);ground=subtract(ground,thin);}
  return {window,street,road,lots:served,drives,walk:walked,trail,water,ballast,footprints,curbed,unkerbed,pavement:clip.joined(street,served,road,hard,across),flats,flat,hard,hardGround:seenHard,laid:feet.laid,
    openings,decks,
    ground};
}
/** An entrance is open from the street to what lies behind it: the hair's breadth that rounding leaves between the two would carry the kerb across. */
export const acrossEntrances=(gaps,behind)=>behind.length?intersect(gaps,offset(intersect(gaps,behind),.03)):[];
const boxOf=ring=>{const b=[Infinity,Infinity,-Infinity,-Infinity];for (const [x,z] of ring) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}return b;};
const DOOR=12,LED=5; // metres: the widest driveway; from the ground behind an entrance out to the kerb
// Stretches that meet do not lie over one another.
function apart(groups) {
  let used=[];
  for (const g of groups) {g.region=subtract(g.region,used);used=union(used,g.region);}
  return groups.filter(g=>g.region.length);
}
/** A walk of boards, in stretches that each lie one way. */
function boardwalk(path) {
  const half=path.width?Math.min(6,path.width/2):path.cls==='pedestrian'?4:1.5,out=[],list=samples(path.points,10);
  for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],deg=Math.round(Math.atan2(b.z-a.z,b.x-a.x)*180/Math.PI/5)*5;
    for (const ring of toShapes(corridor([[a.x,a.z],[b.x,b.z]],half,{cap:'round'}))) out.push({kind:'flat',finish:`woodDeck@${deg}`,...ring});
  }
  return out;
}
const toShapes=region=>clip.toPolygons(region).map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)}));

/** Planned surfaces grouped by finish, less what outranks them. */
function cut(surfaces,over) {
  const groups=new Map();
  for (const s of surfaces) {
    const kind=['pool','bowl','island','pump'].includes(s.kind)?s.kind:'flat',key=kind+'|'+s.finish;
    if (!groups.has(key)) groups.set(key,{kind,finish:s.finish,shapes:[]});
    groups.get(key).shapes.push(s);
  }
  return [...groups.values()].map(({kind,finish,shapes})=>({kind,finish,region:dropSmall(clean(subtract(polygonRegion(shapes),over)),.3)})).filter(g=>g.region.length);
}

/** Lots with their own polygon, for striping. */
export function parkingLots(tile) {
  return tile.vectors.parking.filter(p=>overlaps(p.box,tile.bounds));
}

export {samples,lengthOf,insidePolygon};
