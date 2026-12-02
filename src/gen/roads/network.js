// Turns mapped centrelines into a connected street network: nodes, edges with a
// cross-section, and junction trims. Purely local: an edge depends on its own
// vertices, the roads touching it and the pixels beside it.
import {dist,lengthOf,roundCorners,samples,slice,tidy} from '../../core/line.js';

const RANK={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,unclassified:4,residential:4,living_street:3,unknown:2,service:1,track:0};
const key=([x,z])=>`${Math.round(x*4)},${Math.round(z*4)}`;
const median=list=>{const s=list.toSorted((a,b)=>a-b);return s[Math.floor(s.length/2)];};
export const isMinor=edge=>edge.cls==='service' || edge.cls==='unknown' || edge.cls==='track';

// Some providers add a second, unclassified copy of a street or parking aisle.
function dropShadows(roads) {
  const strong=roads.filter(r=>r.cls!=='unknown');
  return roads.filter(road=>{
    if (road.cls!=='unknown') return true;
    const pts=samples(road.points,6);
    const close=pts.filter(p=>strong.some(o=>p.x>o.box[0]-5 && p.x<o.box[2]+5 && p.z>o.box[1]-5 && p.z<o.box[3]+5 &&
      o.points.some((a,i)=>i && segmentDistance(p.x,p.z,o.points[i-1],a)<4.5))).length;
    return close<pts.length*.6;
  });
}
function segmentDistance(x,z,[ax,az],[bx,bz]) {
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
}

/** Half width to the visible pavement edge, from infrared contrast. Null when unclear. */
export function measureHalfWidth(points,imagery,min,max) {
  if (!imagery) return null;
  const reach=[[],[]];
  for (const p of samples(points,7).slice(1,-1)) {
    const centre=[-1,0,1].map(o=>imagery.ndvi(p.x-p.dz*o,p.z+p.dx*o));
    if (centre.some(v=>v==null) || Math.min(...centre)>.08) continue;
    const base=Math.min(.06,median(centre));
    for (const [side,list] of [[-1,reach[0]],[1,reach[1]]]) {
      for (let d=Math.max(1.5,min-.8);d<=max+1.5;d+=.25) {
        const v=imagery.ndvi(p.x-p.dz*d*side,p.z+p.dx*d*side);
        if (v==null) break;
        if (v-base>.13) {list.push(d-.2);break;}
      }
    }
  }
  // Crowns overhang the curb and shorten readings, so use the upper half of them.
  const settle=list=>list.length<3?null:list.toSorted((a,b)=>a-b)[Math.floor(list.length*.7)];
  const [a,b]=reach.map(settle);
  if (a==null && b==null) return null;
  const value=a!=null && b!=null?(a+b)/2:a ?? b;
  return value<min-.6 || value>max+1?null:Math.max(min,Math.min(max,value));
}

const DEFAULTS={
  // half width, min, max, speed m/s
  motorway:[7.6,5.2,12.5,29],trunk:[6.2,4.4,11,24],primary:[6.6,4.4,11,18],secondary:[6,4.2,10.5,18],tertiary:[5.4,4,8.5,15],
  unclassified:[4.2,3,7,14],residential:[4.5,3.2,6.2,11],living_street:[3.6,2.6,5.5,7],unknown:[2.6,1.8,4.5,7],
  service:[3,2,5.5,6],track:[1.7,1.3,3,6],
};

function crossSection(edge,imagery,density) {
  const {cls,service,link,oneway}=edge;
  let [half,min,max,speed]=DEFAULTS[cls] ?? DEFAULTS.service;
  if (link) {half=3.6;min=2.8;max=6.5;speed=Math.min(speed,16);}
  if (service==='driveway') {half=1.9;min=1.5;max=3.4;}
  else if (service==='parking_aisle') {half=3.3;min=2.8;max=3.9;}
  else if (service==='alley') {half=2.4;min=1.9;max=3.4;}
  if (oneway && cls==='residential') half=3.4;
  const measured=service==='parking_aisle'?null:measureHalfWidth(edge.points,imagery,min,max);
  if (edge.width) half=Math.max(min,Math.min(max,edge.width/2));
  // Snap to half metres so one street keeps one width from block to block.
  else if (measured) half=Math.max(min,Math.min(max,Math.round(measured*2)/2));
  const pavement=half*2,rural=density<(cls==='residential' || cls==='living_street'?.35:.6);
  const major=RANK[cls]>=5 && !link;
  const freeway=cls==='motorway' || (cls==='trunk' && rural);
  const curbed=!freeway && !(link && rural) && cls!=='track' && (cls==='service'?false:!rural && cls!=='unknown');
  let lanes;
  const laneWidth=freeway?3.65:major?3.45:3.2;
  if (oneway) lanes=[Math.max(1,Math.min(6,Math.round((pavement-(freeway?3.6:major?1.2:1.2))/laneWidth))),0];
  else {
    const each=major?Math.max(1,Math.min(3,Math.floor((pavement-.8)/2/laneWidth))):1;
    lanes=[each,each];
  }
  if (isMinor(edge) || cls==='living_street') lanes=oneway?[1,0]:[1,1];
  return {half,density,measured:Boolean(measured),curbed,rural,freeway,lanes,laneWidth,speed,rank:RANK[cls] ?? 1};
}

function densityAlong(points,buildings) {
  let near=0;
  const box=boxOf(points);
  for (const {area,box:b} of buildings) {
    if (area<45) continue;
    const x=(b[0]+b[2])/2,z=(b[1]+b[3])/2;
    if (x<box[0]-60 || x>box[2]+60 || z<box[1]-60 || z>box[3]+60) continue;
    if (points.some((p,i)=>i && segmentDistance(x,z,points[i-1],p)<60)) near+=Math.min(5,Math.max(1,area/260));
  }
  return near/Math.max(.6,lengthOf(points)/100);
}

/** The middle stretch of a mapped segment: the only part its cross-section is read from. */
export function readingStretch(points) {
  const total=lengthOf(points);
  return total<240?points:slice(points,total/2-120,total/2+120);
}

// A segment's cross-section depends on the segment alone, so tiles built by
// different workers, in any order, agree about it.
function sectionFor(road,imagery,buildings) {
  const stretch=readingStretch(road.points);
  return crossSection({...road,points:stretch},imagery,densityAlong(stretch,buildings));
}

/** roads: loaded with a generous window. Returns {nodes:Map, edges:[]} */
export function buildNetwork(roads,imagery,buildings=[]) {
  const usable=dropShadows(roads).map(road=>({...road,section:sectionFor(road,imagery,buildings)}));
  const counts=new Map();
  for (const road of usable) {
    const seen=new Set();
    road.points.forEach((p,i)=>{
      const k=key(p);
      if (seen.has(k) && i!==road.points.length-1) return;
      seen.add(k);
      const entry=counts.get(k) ?? {p,uses:0,ends:0,ranks:[]};
      entry.uses++;
      if (i===0 || i===road.points.length-1) entry.ends++;
      entry.ranks.push(RANK[road.cls] ?? 1);
      counts.set(k,entry);
    });
  }
  const nodes=new Map();
  const node=p=>{
    const k=key(p);
    if (!nodes.has(k)) nodes.set(k,{key:k,x:p[0],z:p[1],edges:[]});
    return nodes.get(k);
  };
  // Split at every vertex another road also uses.
  let pieces=[];
  for (const road of usable) {
    let run=[road.points[0]];
    for (let i=1;i<road.points.length;i++) {
      run.push(road.points[i]);
      const shared=counts.get(key(road.points[i]));
      if (i===road.points.length-1 || shared.uses>1) {
        if (lengthOf(run)>.3) pieces.push({...road,points:run});
        run=[road.points[i]];
      }
    }
  }
  // Rejoin pieces that continue the same street through a vertex nothing else uses.
  const at=new Map();
  for (const piece of pieces) for (const p of [piece.points[0],piece.points.at(-1)]) {
    const k=key(p);
    if (!at.has(k)) at.set(k,[]);
    at.get(k).push(piece);
  }
  const dead=new Set();
  for (const list of at.values()) {
    const live=[...new Set(list.filter(p=>!dead.has(p)))];
    if (live.length!==2 || list.length!==2) continue;
    const [a,b]=live;
    if (a===b || a.cls!==b.cls || a.link!==b.link || a.oneway!==b.oneway || a.bridge!==b.bridge || a.service!==b.service ||
        Math.abs(a.section.half-b.section.half)>.05 || a.section.curbed!==b.section.curbed) continue;
    const ka=key(a.points.at(-1)),kb=key(b.points[0]),la=key(a.points[0]),lb=key(b.points.at(-1));
    let joined=null;
    if (ka===kb) joined=[...a.points,...b.points.slice(1)];
    else if (lb===la) joined=[...b.points,...a.points.slice(1)];
    else if (!a.oneway && ka===lb) joined=[...a.points,...b.points.toReversed().slice(1)];
    else if (!a.oneway && la===kb) joined=[...a.points.toReversed(),...b.points.slice(1)];
    if (!joined || lengthOf(joined)>900) continue;
    dead.add(b);
    a.points=joined;
    for (const other of at.values()) for (let i=0;i<other.length;i++) if (other[i]===b) other[i]=a;
  }
  pieces=pieces.filter(p=>!dead.has(p));
  const edges=[];
  for (const piece of pieces) {
    let points=piece.oneway===-1?piece.points.toReversed():piece.points;
    const a=node(points[0]),b=node(points.at(-1));
    if (a===b && lengthOf(points)<8) continue;
    points=tidy(points,.28);
    const radius=piece.service==='driveway'?5:piece.cls==='service'?8:piece.cls==='residential'?22:60;
    points=roundCorners(points,radius);
    const edge={id:`${a.key}>${b.key}:${piece.cls}${piece.service ?? ''}`,a,b,cls:piece.cls,service:piece.service ?? '',link:Boolean(piece.link),
      name:piece.name,oneway:Boolean(piece.oneway),bridge:piece.bridge,level:piece.level,surface:piece.surface,width:piece.width,osm:piece.osm,
      points,length:lengthOf(points),box:boxOf(points)};
    Object.assign(edge,piece.section);
    edges.push(edge);
    a.edges.push({edge,out:true});
    b.edges.push({edge,out:false});
  }
  for (const edge of edges) for (const end of ['a','b']) edge[end==='a'?'trimA':'trimB']=trim(edge,end);
  return {nodes,edges};
}

const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** Unit direction leaving the node along an edge. */
export function heading(edge,end) {
  const pts=end==='a'?edge.points:edge.points.toReversed();
  let i=1;
  while (i<pts.length-1 && dist(pts[0],pts[i])<9) i++;
  const l=dist(pts[0],pts[i]) || 1;
  return [(pts[i][0]-pts[0][0])/l,(pts[i][1]-pts[0][1])/l];
}

// Distance from the node at which this edge's own cross-section clears the junction.
function trim(edge,end) {
  const node=edge[end];
  if (node.edges.length<2) return 0;
  const [ux,uz]=heading(edge,end);
  let result=0;
  for (const {edge:other,out} of node.edges) {
    if (other===edge) continue;
    // Driveways and lot entrances do not interrupt a street.
    if (isMinor(other) && !isMinor(edge)) continue;
    const [vx,vz]=heading(other,out?'a':'b');
    const cos=ux*vx+uz*vz,sin=Math.abs(ux*vz-uz*vx);
    if (cos<-.93) continue;
    const reach=sin<.2?other.half+edge.half:(other.half+edge.half*Math.max(0,cos))/sin;
    result=Math.max(result,Math.min(26,reach));
  }
  return Math.min(result,edge.length*.45);
}

/** True when the node interrupts markings and needs right-of-way rules. */
export function isJunction(node) {
  const streets=node.edges.filter(({edge})=>!isMinor(edge));
  return streets.length>=3;
}
