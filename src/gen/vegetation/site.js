// Where things may stand. Rasterises everything a trunk must avoid, then answers
// point queries; the ground stage's own surfaces are consulted when present.
import {distanceInside,extentOf,fillPolygon,makeGrid,strokeLine} from './raster.js';
import {spaceOf} from '../../world/clearance.js';
import {slice} from '../../core/line.js';
import {courtOf,venuesOf} from '../venues/find.js';

const HALF_WIDTH={motorway:8,trunk:7,primary:6.5,secondary:6,tertiary:5.2,residential:4.3,unclassified:4,living_street:4,service:3,
  unknown:3.5,track:2};
// From PLAY on, nothing the ground stage says can make the place plantable.
export const FREE=0,PAVED=1,CROP=2,PLAY=3,WATER=4,RAIL=5,DECK=6,ROOF=7;
const REACH=24;
/** Surfaces nothing grows from. 'ground' is the only one that does. */
const HARD=new Set(['road','curb','sidewalk','driveway','parking','path','water','building','court','pool']);

const rings=p=>[p.outer,...(p.holes ?? [])].filter(r=>r?.length>2);

export function buildSite(tile,{masksOnly=false}={}) {
  const [w,n,e,s]=tile.bounds,grid=makeGrid([w-REACH,n-REACH,e+REACH,s+REACH],.5),v=tile.vectors;
  const kind=new Uint8Array(grid.size),box=[w-REACH,n-REACH,e+REACH,s+REACH];
  const touches=b=>!b || (b[0]<box[2]+20 && b[2]>box[0]-20 && b[1]<box[3]+20 && b[3]>box[1]-20);
  const polygons=(list,value)=>{for (const p of list ?? []) if (p.outer && touches(p.box)) fillPolygon(grid,kind,rings(p),value);};
  const lines=(list,radius,value)=>{
    for (const l of list ?? []) {
      const points=l.points ?? l;
      if (points.length>1 && touches(l.box ?? extentOf(points))) strokeLine(grid,kind,points,radius(l),value);
    }
  };
  const crop=new Uint8Array(grid.size);
  // Orchards keep their observed crowns unless the rural kit found the
  // spacing and supplied a replacement lattice in ruralFarmland.
  for (const p of v.farmland ?? []) if (p.kind!=='orchard' && touches(p.box)) fillPolygon(grid,crop,rings(p),1);
  for (const p of tile.ruralFarmland ?? []) if (touches(p.box)) fillPolygon(grid,crop,rings(p),1);
  // Generalised crop boundaries can swallow a copse or a windbreak.
  // Restore the actual strip, not a broad buffer round every parcel.
  for (const p of v.woods ?? []) if (touches(p.box)) fillPolygon(grid,crop,rings(p),2);
  for (const line of v.treeRows ?? []) if (touches(extentOf(line))) strokeLine(grid,crop,line,3,2);
  lines(v.paths?.filter(p=>!p.bridge),p=>(p.width ?? 2)/2+.5,PAVED);
  lines(v.roads?.filter(r=>!r.bridge && !r.tunnel),r=>(r.width?r.width/2:HALF_WIDTH[r.cls] ?? 4)+.6,PAVED);
  polygons(v.parking,PAVED);
  polygons(v.pitches,PLAY);
  polygons(venuesOf(tile).map(courtOf),PLAY);
  polygons(v.playgrounds,PLAY);
  polygons((v.golf ?? []).filter(g=>/green|tee|fairway|bunker/.test(g.kind)),PLAY);
  polygons(v.sand,PLAY);
  // Fields, greens and bunkers the recreation kit found in the picture.
  polygons((tile.playOutlines ?? []).filter(p=>touches(p.box)),PLAY);
  lines(v.streams,l=>/river|canal/.test(l.kind)?4:1.2,WATER);
  polygons(v.water,WATER);
  polygons(tile.ruralShoreOutlines,WATER);
  polygons(v.pools,WATER);
  // Ballast and the swept way beside it.
  lines(v.rails?.filter(r=>!r.bridge && !r.tunnel && !/subway|monorail/.test(r.kind ?? '')),()=>3.4,RAIL);
  // Nothing grows up through a deck, and grass fails in its shade.
  const decks=tile.network?.edges?.filter(x=>x.bridge) ?? (v.roads ?? []).filter(r=>r.bridge);
  lines(decks,d=>(d.half ?? (d.width?d.width/2:HALF_WIDTH[d.cls] ?? 4))+1,DECK);
  lines([...(v.paths ?? []),...(v.rails ?? [])].filter(p=>p.bridge),p=>(p.width ?? 3)/2+.8,DECK);
  // Roofs on posts and roofs of parts that start above the ground count as roofs: nothing grows beneath.
  polygons((tile.buildingPlan?.covers ?? []).filter(c=>c.outer),ROOF);
  polygons(v.buildings,ROOF);
  polygons((v.nearBuildings ?? []).flatMap(b=>[b,...(b.grounds ?? [])]),ROOF);
  // Walls as they will be built, where that differs from the map's outline.
  polygons((tile.buildingPlan?.buildings ?? []).filter(b=>b.reg?.ring?.length>2).map(b=>({outer:b.reg.ring})),ROOF);
  // The scout receives only these masks. Sight lines and distances are for
  // placing vegetation later, after the finished ground is available.
  if (masksOnly) return {grid,kind,crop};
  const MINOR=/^(service|unknown|track)$/;
  // Sight lines: no trunk on the verge of the last metres before a junction or a roundabout, where drivers must see across.
  const sight=new Uint8Array(grid.size);
  for (const node of tile.network?.nodes?.values?.() ?? []) {
    const ring=node.edges.some(q=>q.edge.roundabout);
    if (!ring && node.edges.length<3) continue;
    // A lot, garage or alley entry on a street (no more than the street's two pieces are streets) keeps a driveway's clearance along the
    // street, about 3 m past its mouth (US practice for street trees), not a junction's sight triangle.
    const mouth=!ring && node.edges.filter(q=>!MINOR.test(q.edge.cls)).length<=2;
    // Signals give the right of way: drivers need to see the stopped queue, not up the cross street (AASHTO case D), so only the stop line is kept clear.
    const signal=!ring && tile.controls?.get?.(node.key)?.type==='signal';
    // A mouth's clearance is on its own side of the street: the walk across the street from a drive keeps its trees.
    const away=e=>{const p=node===e.a?e.points[1]:e.points.at(-2);return p && [p[0]-node.x,p[1]-node.z];};
    const drives=mouth && !signal?node.edges.filter(q=>MINOR.test(q.edge.cls) && !q.edge.foot).map(q=>away(q.edge)).filter(Boolean):[];
    for (const {edge} of node.edges) {
      if (edge.roundabout || edge.bridge || edge.foot || edge.service==='driveway' || !edge.points?.length) continue;
      const reach=Math.min(edge.length,ring?24:(mouth || signal) && !MINOR.test(edge.cls)?6:Math.max(10,edge.half+7)),pts=node===edge.a?slice(edge.points,0,reach):slice(edge.points,edge.length-reach,edge.length);
      if (pts.length<2 || !touches(extentOf(pts))) continue;
      const wide=edge.half+(ring?5.5:4.5);
      // A round end cap adds the road half-width plus 4.5 m to the
      // intended setback. On short blocks this can erase the whole row.
      // Keep round caps at the junction, on short stubs and on circles.
      const flatEnd=ring || reach>=edge.length?0:node===edge.a?1:-1;
      if (!drives.length || MINOR.test(edge.cls)) {strokeLine(grid,sight,pts,wide,1,flatEnd);continue;}
      // The street either side of the mouth: a band from its middle out past the kerb, on each side a drive leaves from.
      const [ax,az]=pts[0],[bx,bz]=pts.at(-1),l=Math.hypot(bx-ax,bz-az) || 1,nx=-(bz-az)/l,nz=(bx-ax)/l;
      for (const side of new Set(drives.map(([dx,dz])=>Math.sign(dx*nx+dz*nz) || 1))) strokeLine(grid,sight,pts.map(([x,z])=>[x+nx*side*wide/2,z+nz*side*wide/2]),wide/2,1,flatEnd);
    }
  }
  const open=new Uint8Array(grid.size);
  for (let k=0;k<open.length;k++) open[k]=kind[k]===ROOF?0:1;
  const roofDistance=distanceInside(open,grid.width,grid.height,grid.step,16);
  const surface=tile.surfaceAt?.bind(tile) ?? null,clearance=tile.clearance?.bind(tile) ?? null,space=surface && tile.buildingPlan?spaceOf(tile):null;
  // Ways in: a tree pit keeps clear of a door and of the canopy or awning that usually stands over it.
  // Entrance canopies of hotels, offices and shops reach several metres either side of the door.
  const HOME=/^(house|mobilehome|rowhouse|tripledecker|townhouse)$/,doors=(tile.buildingPlan?.frontage ?? []).flatMap(f=>[f.door,...(f.doors ?? [])].filter(d=>d && Number.isFinite(d.x)).map(d=>({x:d.x,z:d.z,r:(d.width ?? 0)/2+(HOME.test(f.kind)?3:/^(tower|highrise|midrise|hotel|office)$/.test(f.kind)?10:6)})));
  // Nearest kerb (roadway or curb) within 2.4 m of a point on a walk: {d, ux, uz} toward it, or null.
  const kerb=(x,z)=>{
    let best=null;
    for (let a=0;a<16;a++) {
      const ux=Math.cos(a*Math.PI/8),uz=Math.sin(a*Math.PI/8);
      for (let d=.25;d<=2.4 && (!best || d<best.d);d+=.25) if (/^(road|curb)$/.test(surface(x+ux*d,z+uz*d))) {best={d,ux,uz};break;}
    }
    return best;
  };
  const site={grid,kind,crop,roofDistance,
    kindAt(x,z) {const k=grid.index(x,z);return k<0?FREE:kind[k];},
    cropAt(x,z) {const k=grid.index(x,z);return k>=0 && crop[k]===1;},
    woodAt(x,z) {return crop[grid.index(x,z)]===2;},
    bankAt(x,z) {return COMPASS.some(([dx,dz])=>site.kindAt(x+dx*6,z+dz*6)===WATER);},
    roofAt(x,z) {const k=grid.index(x,z);return k<0?16:roofDistance[k];},
    /** Playing surfaces found after the ground was read: {outer,holes,box}. Roofs, water and rails keep their own code. */
    addPlay(list) {
      const mark=new Uint8Array(grid.size);
      for (const p of list) if (p.outer?.length>2 && touches(p.box)) fillPolygon(grid,mark,rings(p),1);
      for (let k=0;k<mark.length;k++) if (mark[k] && kind[k]<PLAY) kind[k]=PLAY;
    },
    /** Is this point open ground at all? */
    open(x,z) {
      const k=grid.index(x,z);
      if (k<0) return false;
      return surface?!HARD.has(surface(x,z)) && kind[k]<PLAY:kind[k]===FREE;
    },
    /** May something rooted stand here, `margin` metres from paving and `wall` from a building, clear of whatever else stands there? */
    free(x,z,margin=.5,wall=1,what='plant',sightless=false) {
      if (!site.open(x,z)) return false;
      if (roofDistance[grid.index(x,z)]<wall) return false;
      if (what==='tree' && !sightless && sight[grid.index(x,z)]) return false;
      if (clearance && clearance(x,z)<margin) return false;
      // Blocks the ground stage does not know about (rails, decks, play) keep their own margin.
      for (let a=0;a<8;a++) {
        const q=grid.index(x+Math.cos(a*Math.PI/4)*margin,z+Math.sin(a*Math.PI/4)*margin);
        if (q>=0 && (surface?kind[q]>=PLAY && kind[q]!==ROOF:kind[q]!==FREE && kind[q]!==ROOF)) return false;
      }
      return !space || !space.standing(what,{x,z,r:what==='tree'?.3:.28},{gap:what==='tree'?.45:.12,y1:what==='tree'?4:1,ignore:what==='tree'?null:['view']});
    },
    /** How high a shrub of radius r may stand here: to the sill of the window behind it (clearance.js). */
    sill:(x,z,r)=>space?.sill(x,z,r) ?? Infinity,
    /** Share of a disc that is open ground: small on traffic islands and planting strips. */
    openness(x,z,r) {
      let yes=0,all=0;
      for (let dz=-r;dz<=r;dz+=r/4) for (let dx=-r;dx<=r;dx+=r/4) {
        if (dx*dx+dz*dz>r*r) continue;
        all++;
        yes+=Number(site.open(x+dx,z+dz));
      }
      return yes/all;
    },
    /**
     * A tree pit in a paved walk near (x,z): its centre a metre in from the kerb, a clear walk of 1.5 m left between it and the wall,
     * clear of doors, poles and anything else standing, outside sight lines. {x,z,ux,uz} (toward the kerb) or null.
     */
    pit(x,z,reach,sightless=false) {
      if (!surface) return null;
      for (let r=0;r<=reach;r+=.5) {
        const steps=r?Math.max(8,Math.ceil(r*9)):1;
        for (let a=0;a<steps;a++) {
          const px=x+Math.cos(a/steps*2*Math.PI)*r,pz=z+Math.sin(a/steps*2*Math.PI)*r;
          if (surface(px,pz)!=='sidewalk') continue;
          const k=kerb(px,pz);
          if (!k || k.d<.5) continue;
          const qx=px+k.ux*(k.d-1),qz=pz+k.uz*(k.d-1),q=grid.index(qx,qz);
          if (q<0 || surface(qx,qz)!=='sidewalk' || roofDistance[q]<2.5) continue;
          // A pit is cut in the walk: the walk's own headroom claim does not refuse it (it is on 'sidewalk', so never in a drive).
          if (!sightless && sight[q] || doors.some(d=>Math.hypot(d.x-qx,d.z-qz)<d.r) || space?.standing('tree',{x:qx,z:qz,r:.75},{gap:.6,y1:6,ignore:['way']})) continue;
          return {x:qx,z:qz,ux:k.ux,uz:k.uz};
        }
      }
      return null;
    },
    // Only a surveyed tree on a confirmed transit verge may use the
    // concrete strip. Never accept asphalt or a displaced crossing.
    transitPit(tree) {
      const pit=tile.railPlan?.treePits?.get(tree);
      if (!pit || !surface) return null;
      const {x,z,ux,uz}=pit;
      if (surface(x,z)!=='court' || site.roofAt(x,z)<2.5 ||
          tile.railPlan.signs?.some(s=>Math.hypot(x-s.x,z-s.z)<2) ||
          space?.standing('tree',{x,z,r:.3},{gap:.45,y1:6})) return null;
      for (const d of [-.58,.58]) for (const w of [-.58,.58])
        if (surface(x+d*ux-w*uz,z+d*uz+w*ux)!=='court') return null;
      return pit;
    },
    /** Nearest free spot within `reach` metres, or null. */
    settle(x,z,reach,margin,wall,what='plant',sightless=false) {
      if (site.free(x,z,margin,wall,what,sightless)) return [x,z];
      for (let r=.5;r<=reach;r+=.5) {
        const steps=Math.max(8,Math.ceil(r*9));
        for (let a=0;a<steps;a++) {
          const px=x+Math.cos(a/steps*2*Math.PI)*r,pz=z+Math.sin(a/steps*2*Math.PI)*r;
          if (site.free(px,pz,margin,wall,what,sightless)) return [px,pz];
        }
      }
      return null;
    }};
  return site;
}
const COMPASS=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
