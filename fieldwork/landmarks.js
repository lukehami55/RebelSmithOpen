import {contains, extent, overlaps, toWorld} from './geography.js';
import {playgroundEquipment} from './playground-plan.js';

const surfaces = new Set(['playground','beach','plaza','track']);
const decks = new Set(['pier','dock','boardwalk','footbridge']);
const barriers = new Set(['fence','retaining_wall','wall','guard_rail','seawall','breakwater']);
const fixtures = new Set(['street_lamp','bench','fire_hydrant','water_tower','bollard','bus_shelter',
  'power_tower','power_pole','waste_basket','drinking_water','fountain','bicycle_parking','bus_stop','stop','traffic_signals','floodlight']);
const tagsToCheck = ['playground','man_made','barrier','leisure','highway','amenity','natural'];
const footRoute = /^(footway|pedestrian|path|cycleway|steps|bridleway)$/;

function parseObject(value) {
  if (typeof value!=='string') return value ?? {};
  try { return JSON.parse(value) ?? {}; } catch { return {}; }
}

function metres(value,min,max) {
  const match=String(value ?? '').match(/^([0-9]+(?:\.[0-9]+)?)\s*(m|ft|')?$/);
  if (!match) return null;
  const n=Number(match[1])*(match[2]==='ft' || match[2]==="'" ? .3048 : 1);
  return n>=min && n<=max ? n : null;
}

function classify(tags,raw,type) {
  if (type===2 && (tags.subtype==='bridge' || tags.brunnel==='bridge')) {
    if (decks.has(tags.class)) return [tags.class,'deck'];
    if (footRoute.test(raw.highway ?? '')) return ['footbridge','deck'];
    return null; // Road and rail alignments cannot provide a reliable bridge elevation.
  }
  const equipment=raw.playground ?? tags.playground ?? (tags.subtype==='playground'?tags.class:null);
  if (type===1 && playgroundEquipment.has(equipment)) return [`playground_${equipment}`,'play-equipment',equipment];
  if (type===1 && ['map','board','sign'].includes(raw.information)) return ['information_board','fixture'];
  if (type===1 && (raw.man_made==='lighting' || ['mast','tower'].includes(raw.man_made) && raw['tower:type']==='lighting')) {
    return ['floodlight','fixture'];
  }
  const power=raw.power==='tower' ? 'power_tower' : raw.power==='pole' ? 'power_pole' : null;
  for (const kind of [tags.class,...tagsToCheck.map(key=>raw[key]),tags.subtype,power]) {
    if (type===3 && surfaces.has(kind)) return [kind,'surface'];
    if (type!==1 && decks.has(kind)) return [kind,'deck'];
    if (type!==1 && barriers.has(kind)) return [kind,'barrier'];
    if (type===1 && kind==='bus_stop') {
      if (raw.public_transport==='stop_position') return null;
      return [raw.shelter==='yes'?'bus_shelter':kind,'fixture'];
    }
    if (type===1 && kind==='traffic_signals' && raw.traffic_signals &&
        !['signal','traffic_lights'].includes(raw.traffic_signals)) return null;
    if (type===1 && kind==='bicycle_parking' && raw.bicycle_parking &&
        !['stands','rack','safe_loops','wave','inverted_u'].includes(raw.bicycle_parking)) return null;
    if ((type===1 || type===3 && kind==='water_tower') && fixtures.has(kind)) return [kind,'fixture'];
  }
  return null;
}

function utilityOrientation(point,alignments) {
  let bestDistance=12, orientation;
  const [x,z]=point;
  for (const alignment of alignments) for (let i=1;i<alignment.length;i++) {
    const [sx,sz]=alignment[i-1], [ex,ez]=alignment[i];
    if (x<Math.min(sx,ex)-bestDistance || x>Math.max(sx,ex)+bestDistance ||
        z<Math.min(sz,ez)-bestDistance || z>Math.max(sz,ez)+bestDistance) continue;
    const dx=ex-sx,dz=ez-sz,length=dx*dx+dz*dz;
    if (length<1) continue;
    const along=Math.max(0,Math.min(1,((x-sx)*dx+(z-sz)*dz)/length));
    const distance=Math.hypot(x-sx-dx*along,z-sz-dz*along);
    if (distance>=bestDistance) continue;
    bestDistance=distance;
    orientation=90+Math.atan2(dx,-dz)*180/Math.PI;
  }
  return orientation;
}

const stableID = (tags,f) => {
  const names=parseObject(tags.sources);
  const osm=Array.isArray(names) && names.find(item=>item.provider==='osm')?.record_id;
  return typeof osm==='string' ? osm.split('@')[0] : String(tags.id ?? f.id ?? '');
};

function intersectionLength(a,b) {
  return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])) *
    Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
}

function sameGeometry(a,b) {
  if (a.kind!==b.kind || a.type!==b.type) return false;
  if (a.type===1) return Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1])<1.35;
  if (a.type===2) {
    const [a0,a1]=[a.points[0],a.points.at(-1)], [b0,b1]=[b.points[0],b.points.at(-1)];
    const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    return (gap(a0,b0)<1.6 && gap(a1,b1)<1.6) || (gap(a0,b1)<1.6 && gap(a1,b0)<1.6);
  }
  const area=box=>(box[2]-box[0])*(box[3]-box[1]);
  const intersection=intersectionLength(a.box,b.box);
  return intersection>0 && intersection/(area(a.box)+area(b.box)-intersection)>.7;
}

const dockAlignmentTolerance=.85;

function dockAlignmentCovered(feature,primary) {
  const neighbours=primary.filter(p=>p.type===2 && overlaps(p.box,feature.box,dockAlignmentTolerance));
  if (!neighbours.length) return false;
  return feature.points.slice(1).every((end,i)=>{
    const [x,z]=feature.points[i], dx=end[0]-x,dz=end[1]-z;
    const length=Math.hypot(dx,dz);
    if (length<.04) return true;
    const along=([a,b])=>((a-x)*dx+(b-z)*dz)/length;
    const offset=([a,b])=>((b-z)*dx-(a-x)*dz)/length;
    const intervals=[];
    for (const {points} of neighbours) for (let j=1;j<points.length;j++) {
      const a=points[j-1], b=points[j];
      const start=along(a), finish=along(b), run=finish-start;
      if (Math.abs(run)<Math.hypot(b[0]-a[0],b[1]-a[1])*.97 || Math.abs(run)<.04) continue;
      const lo=Math.max(0,Math.min(start,finish)),hi=Math.min(length,Math.max(start,finish));
      if (hi<=lo) continue;
      const first=offset(a), change=offset(b)-first;
      const lateral=distance=>Math.abs(first+change*(distance-start)/run);
      if (lateral(lo)<=dockAlignmentTolerance && lateral(hi)<=dockAlignmentTolerance) intervals.push([lo,hi]);
    }
    if (!intervals.length) return false;
    intervals.sort((a,b)=>a[0]-b[0]);
    const rounding=Math.min(dockAlignmentTolerance,length*.17);
    let covered=0;
    for (const [lo,hi] of intervals) {
      if (lo>covered+rounding) return false;
      covered=Math.max(covered,hi);
      if (covered>=length-rounding) return true;
    }
    return false;
  });
}

const discoveryLayers={
  Overture:['infrastructure','land_use','land'],
  OpenFreeMap:['landuse','landcover','park','transportation'],
};

export function discoverLandmarks(baseTiles, openTiles, bounds, origin) {
  const features=[], dedup=new Set(), primaryByKind=new Map(), unmodeled=new Map(), trees=[], seenTrees=new Set();
  const utilityAlignments=[];
  let duplicateDockLines=0;
  const pads=[bounds[0]-9,bounds[1]-9,bounds[2]+9,bounds[3]+9];
  const project=([lat,lon])=>toWorld(lat,lon,origin);
  const scan=(tiles,source)=>{
    for (const tile of tiles) for (const layer of discoveryLayers[source]) for (const f of tile[layer] ?? []) {
      const t=f.tags, raw=parseObject(t.source_tags);
      const id=stableID(t,f);
      if (f.type===1 && (t.class==='tree' || t.subtype==='tree' || raw.natural==='tree')) {
        const leafType=t.leaf_type ?? raw.leaf_type;
        const height=metres(t.height ?? raw.height,1.2,120);
        const diameter=metres(t.diameter_crown ?? raw.diameter_crown,.8,46);
        for (const point of f.geom.map(project)) {
          const key=point.map(n=>Math.round(n*2)).join(',');
          if (contains(bounds,...point) && !seenTrees.has(key)) {
            seenTrees.add(key);
            trees.push([point[0],point[1],{leafType,height,radius:diameter ? diameter/2 : null}]);
          }
        }
        continue;
      }
      if (f.type===3 && t.class==='parking' &&
          !['underground','multi-storey','street_side','lane'].includes(raw.parking)) continue;
      const model=classify(t,raw,f.type);
      if (!model && (source!=='Overture' || layer!=='infrastructure')) continue;
        const [kind,profile,equipment]=model ?? [t.class ?? t.subtype ?? 'unspecified',null];
      const parts=f.geom.map(part=>{
        if (f.type===1) return {point:project(part)};
        if (f.type===2) return {points:part.map(project)};
        return {outer:part.outer.map(project),holes:part.holes.map(ring=>ring.map(project))};
      });
      for (const geometry of parts) {
        const {point,points,outer}=geometry;
        const box=extent(point ? [point] : points ?? outer);
        if (point ? !contains(bounds,...point) : !overlaps(box,profile ? pads : bounds)) continue;
        if (points && points.length<2 || outer && outer.length<3) continue;
        const identity=`${source}/${kind}/${id}/${box.map(n=>Math.round(n*2)).join(',')}`;
        if (dedup.has(identity)) continue;
        dedup.add(identity);
        if (!profile) {
          unmodeled.set(kind,(unmodeled.get(kind) ?? 0)+1);
          if (points && (kind==='power_line' || raw.power==='line' || raw.power==='minor_line')) utilityAlignments.push(points);
          continue;
        }
        const feature={...geometry,kind,profile,type:f.type,source,id,box,
          name:t['@name'] ?? t.name ?? raw.name ?? '',
          surface:t.surface ?? raw.surface ?? raw.material ?? '',
          width:metres(t.width ?? raw.width,.1,60),height:metres(t.height ?? raw.height,.16,130),
          orientation:Number(t.direction ?? raw.direction), backrest:raw.backrest!=='no',
          color:raw.colour ?? raw.color ?? '', fenceType:t.fence_type ?? raw.fence_type ?? '',
        };
        if (equipment) feature.equipment=equipment;
        if (profile==='deck') feature.floating=(t.floating ?? raw.floating)==='yes' || (t.floating ?? raw.floating)===true;
        if (kind==='power_tower' || kind==='power_pole' || kind==='water_tower') {
          feature.structure=t.structure ?? raw.structure ?? '';
          feature.design=t.design ?? raw.design ?? '';
        }
        if (kind==='drinking_water') feature.outlet=raw.fountain ?? '';
        if (kind==='bicycle_parking') {
          const capacity=Number(t.capacity ?? raw.capacity);
          if (Number.isInteger(capacity) && capacity>0) feature.capacity=capacity;
        }
        const primary=primaryByKind.get(kind) ?? [];
        if (source==='OpenFreeMap') {
          const dockLine=feature.type===2 && (kind==='dock' || kind==='pier');
          if (dockLine && dockAlignmentCovered(feature,primary)) {duplicateDockLines++;continue;}
          if (!dockLine && primary.some(p=>sameGeometry(p,feature))) continue;
        }
        features.push(feature);
        if (source==='Overture') {
          primary.push(feature);
          primaryByKind.set(kind,primary);
        }
      }
    }
  };
  scan(baseTiles,'Overture');
  scan(openTiles,'OpenFreeMap');
  for (const feature of features) {
    if (!(feature.kind==='power_tower' || feature.kind==='power_pole') || Number.isFinite(feature.orientation)) continue;
    const orientation=utilityOrientation(feature.point,utilityAlignments);
    if (orientation===undefined) continue;
    feature.orientation=orientation;
    feature.orientationBasis='nearby mapped power line';
  }
  // Preserve a mapped tower footprint when a provider also has a nearby label point.
  return {features:features.filter(f=>f.kind!=='water_tower' || f.type!==1 ||
    !features.some(g=>g.kind===f.kind && g.outer && contains(g.box,...f.point))),
    unmodeled:Object.fromEntries(unmodeled),trees,duplicateDockLines};
}
