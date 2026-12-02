// Partitions the window into non-overlapping ground regions. Order of ownership:
// water, streets, lots, driveways, walks, courts, then open ground.
import {samples,slice,lengthOf,project} from '../../core/line.js';
import {overlaps,insidePolygon} from '../../data/geography.js';
import {heading,isMinor} from '../roads/network.js';
import * as clip from './clip.js';
import {createGrid,fillPolygon} from './raster.js';
import {detectPavement} from './pavement.js';

const {union,subtract,intersect,corridor,polygonRegion,fillet,circle,clean,dropSmall,rectRegion,offset}=clip;

// A dead end gets a turning bulb when the pixels around it are paved.
function bulb(node,edge,imagery) {
  if (!imagery || edge.cls!=='residential' || edge.length<45) return null;
  const [dx,dz]=heading(edge,edge.a===node?'a':'b');
  for (const r of [13,11,9.5]) {
    for (const back of [r*.35,0,r*.7]) {
      const x=node.x+dx*back,z=node.z+dz*back;
      let paved=0,total=0;
      for (let k=0;k<20;k++) for (const f of [.55,.85]) {
        const a=k/20*Math.PI*2,v=imagery.ndvi(x+Math.cos(a)*r*f,z+Math.sin(a)*r*f);
        if (v==null) continue;
        total++;
        if (v<.12) paved++;
      }
      if (total>20 && paved/total>.74) return circle(x,z,r,40);
    }
  }
  return null;
}

function streetCorridors(edges,nodes,imagery,box) {
  const curbed=[],open=[],lots=[],drives=[];
  for (const edge of edges) {
    if (!overlaps(edge.box,box,20) || edge.bridge) continue;
    const target=edge.service==='driveway' || edge.cls==='unknown'?drives:isMinor(edge)?lots:edge.curbed?curbed:open;
    target.push(corridor(edge.points,edge.half,{cap:target===drives || target===lots?'butt':'round'}));
  }
  for (const node of nodes.values()) {
    if (node.x<box[0]-20 || node.x>box[2]+20 || node.z<box[1]-20 || node.z>box[3]+20) continue;
    const here=node.edges.filter(({edge})=>!edge.bridge);
    if (node.edges.length===1 && here.length===1) {
      const shape=bulb(node,here[0].edge,imagery);
      if (shape) (here[0].edge.curbed?curbed:open).push(fillet(union(shape,corridor(here[0].edge.points,here[0].edge.half)),6));
      continue;
    }
    if (here.length<2) continue;
    const streets=here.filter(({edge})=>edge.service!=='driveway' && edge.cls!=='unknown');
    if (streets.length<3 && !(streets.length===2 && sharpTurn(streets))) continue;
    const ranks=streets.map(({edge})=>edge.rank).sort((a,b)=>b-a);
    const minor=streets.some(({edge})=>isMinor(edge));
    const radius=minor?4.2:ranks[0]>=6 && ranks[2]>=5?10.5:ranks[0]>=5?8:6;
    const reach=Math.max(...streets.map(({edge})=>edge.half))*1.6+radius*2.4;
    const arms=streets.map(({edge,out})=>corridor(out?slice(edge.points,0,reach+12):slice(edge.points,edge.length-reach-12,edge.length),edge.half,{cap:'round'}));
    const joined=intersect(fillet(union(...arms),radius),circle(node.x,node.z,reach,36));
    const main=streets.reduce((best,s)=>s.edge.rank>best.edge.rank?s:best,streets[0]).edge;
    (isMinor(main)?lots:main.curbed?curbed:open).push(joined);
  }
  return {curbed:union(...curbed),open:union(...open),lots,drives};
}
function sharpTurn([a,b]) {
  const u=heading(a.edge,a.out?'a':'b'),v=heading(b.edge,b.out?'a':'b');
  return u[0]*v[0]+u[1]*v[1]>-.5;
}

const PATH_HALF={footway:.8,cycleway:1.4,path:1.1,pedestrian:2.2,steps:1,bridleway:1.1};

/** Straight or gently bent strips from garages to the street. */
function garageDrives(frontage,edges) {
  const out=[];
  for (const site of frontage ?? []) {
    const g=site.garage;
    if (!g) continue;
    let best=null;
    for (const edge of edges) {
      if (isMinor(edge) && edge.service!=='alley' && edge.service!=='driveway' && edge.cls!=='unknown') continue;
      if (edge.freeway || !overlaps(edge.box,[g.x-55,g.z-55,g.x+55,g.z+55])) continue;
      const hit=project(edge.points,g.x,g.z);
      const facing=((hit.x-g.x)*g.dirX+(hit.z-g.z)*g.dirZ)/(hit.distance || 1);
      const score=hit.distance-facing*9+(edge.cls==='residential'?0:6);
      if (hit.distance<50 && facing>.1 && (!best || score<best.score)) best={...hit,edge,score,facing};
    }
    if (!best) continue;
    const w=Math.max(2.7,g.width+.5),start=[g.x-g.dirX*.4,g.z-g.dirZ*.4];
    // Leave the door square, then meet the street square.
    const lead=Math.min(5.5,best.distance*.4),a=[g.x+g.dirX*lead,g.z+g.dirZ*lead];
    const end=project(best.edge.points,a[0],a[1]);
    const toward=[end.x-a[0],end.z-a[1]],l=Math.hypot(...toward) || 1;
    const points=[start,a,[end.x+toward[0]/l*.1,end.z+toward[1]/l*.1]];
    const throat=Math.min(w/2,best.distance>22?2.1:w/2);
    const strip=union(corridor([start,a],w/2),corridor([a,points[2]],throat),
      circle(a[0],a[1],throat,16));
    // Flare where it crosses the gutter.
    const reach=best.edge.half+1.4,tip=[end.x-toward[0]/l*reach,end.z-toward[1]/l*reach];
    out.push(fillet(union(strip,corridor([tip,points[2]],throat+.55)),1.2));
  }
  return out;
}

/** Front walks: door to the drive, else to the street. */
function doorWalks(frontage,edges) {
  const out=[];
  for (const site of frontage ?? []) {
    const d=site.door,g=site.garage;
    if (!d) continue;
    const a=[d.x+d.dirX*.2,d.z+d.dirZ*.2],b=[d.x+d.dirX*2.2,d.z+d.dirZ*2.2];
    if (g) {
      const t=Math.max(1.6,(b[0]-g.x)*g.dirX+(b[1]-g.z)*g.dirZ),c=[g.x+g.dirX*t,g.z+g.dirZ*t];
      if (Math.hypot(c[0]-b[0],c[1]-b[1])<16) {out.push(corridor([a,b,c],.6,{cap:'round'}));continue;}
    }
    let best=null;
    for (const edge of edges) {
      if (isMinor(edge) || edge.freeway || !overlaps(edge.box,[d.x-30,d.z-30,d.x+30,d.z+30])) continue;
      const hit=project(edge.points,b[0],b[1]);
      if (hit.distance<26 && (!best || hit.distance<best.distance) && (hit.x-b[0])*d.dirX+(hit.z-b[1])*d.dirZ>0) best=hit;
    }
    if (best) out.push(corridor([a,b,[best.x,best.z]],.6,{cap:'round'}));
  }
  return out;
}

/**
 * frontage: [{id,garage,door}] from the building plan (optional).
 * site: {recreation,yards}, flat surfaces other kits planned: [{kind,outer,holes,finish}].
 */
export function buildRegions(tile,network,frontage=null,site={recreation:[],yards:[]}) {
  const {padded,vectors,imagery}=tile,{edges,nodes}=network;
  const window=rectRegion(padded);
  const streets=streetCorridors(edges,nodes,imagery,padded);
  const water=dropSmall(union(polygonRegion(vectors.water.filter(w=>overlaps(w.box,padded)))),12);
  const parking=polygonRegion(vectors.parking.filter(p=>overlaps(p.box,padded)));
  const footprints=polygonRegion(vectors.nearBuildings.filter(b=>b.minHeight<2));
  const all=union(streets.curbed,streets.open);
  // Aisles and lot streets share one pavement with the lots they serve, mapped or seen.
  const mapped=union(parking,...streets.lots);
  const fill=(regions,grid)=>{for (const region of regions) if (region.length) fillPolygon(grid,region.map(clip.fromRing),1);return grid;};
  const planned=polygonRegion([...site.recreation,...site.yards]);
  const blocked=fill([all,water,footprints,planned],createGrid(padded,1,Uint8Array));
  const seen=detectPavement(tile,blocked,fill([mapped],createGrid(padded,1,Uint8Array)),fill([all],createGrid(padded,1,Uint8Array)));
  const lots=dropSmall(subtract(clean(fillet(union(mapped,offset(seen,.3)),1.8)),all,water),2);
  const drives=dropSmall(subtract(intersect(union(...streets.drives,...garageDrives(frontage,edges)),window),
    all,lots,water,offset(footprints,-.15)),2);
  const decks=edges.filter(e=>e.bridge && overlaps(e.box,padded));
  const walks=[],trails=[],ramps=[];
  for (const path of vectors.paths) {
    if (path.bridge || !overlaps(path.box,padded,4)) continue;
    if (path.crosswalk) {
      for (const p of [path.points[0],path.points.at(-1)]) ramps.push(circle(p[0],p[1],1.5,12));
      continue;
    }
    const concrete=path.sidewalk || /concrete|paving/.test(path.surface) || path.cls==='pedestrian' || path.cls==='steps' ||
      path.cls==='footway' && !/asphalt|gravel|dirt|unpaved|ground/.test(path.surface);
    const strip=corridor(path.points,path.width?Math.min(3,path.width/2):PATH_HALF[path.cls] ?? 1,{cap:'round'});
    (concrete?walks:trails).push(strip);
  }
  walks.push(...doorWalks(frontage,edges));
  // Courts and play surfaces give way to pavement only; patios and decks to everything.
  const solid=union(all,lots,drives,water);
  const recreation=cut(site.recreation,solid),courts=union(...recreation.map(r=>r.region));
  const paved=union(solid,courts,offset(footprints,-.05));
  const walk=dropSmall(subtract(clean(fillet(union(...walks),.9)),paved),.6);
  const trail=dropSmall(subtract(clean(fillet(union(...trails),.9)),paved,walk),.6);
  const yards=cut(site.yards,union(solid,walk,trail,courts)),flats=[...recreation,...yards],flat=union(courts,...yards.map(r=>r.region));
  const street=subtract(streets.curbed,water),road=subtract(streets.open,streets.curbed,water);
  const curbed=clean(union(street,lots),.03);
  return {window,street,road,lots,drives,walk,trail,water,footprints,curbed,flats,flat,
    openings:union(drives,...ramps),decks,
    ground:subtract(window,street,road,lots,drives,walk,trail,water,flat)};
}
/** Planned surfaces grouped by finish, less what outranks them. */
function cut(surfaces,over) {
  const groups=new Map();
  for (const s of surfaces) {
    const key=s.kind==='pool'?'pool':s.finish;
    if (!groups.has(key)) groups.set(key,{kind:s.kind==='pool'?'pool':'flat',finish:s.finish,shapes:[]});
    groups.get(key).shapes.push(s);
  }
  return [...groups.values()].map(({kind,finish,shapes})=>({kind,finish,region:dropSmall(clean(subtract(polygonRegion(shapes),over)),.3)})).filter(g=>g.region.length);
}

/** Lots with their own polygon, for striping. */
export function parkingLots(tile) {
  return tile.vectors.parking.filter(p=>overlaps(p.box,tile.bounds));
}

export {samples,lengthOf,insidePolygon};
