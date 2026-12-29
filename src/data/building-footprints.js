import {contains,extent,insidePolygon,overlaps,reaches,toWorld} from './geography.js';
import {fixedOf} from '../core/fixed.js';
import {hashPoint} from '../core/rng.js';
import {open,polygonRegion,subtract,toPolygons,fromRing,union} from '../gen/ground/clip.js';

const flag=value=>value===true || value===1 || /^(true|yes|1)$/i.test(value ?? '');
const metres=value=>{
  const number=Number(value);
  return Number.isFinite(number) && number>0 ? number : 0;
};
const paint=value=>typeof value==='string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)
  ? value.length===4?value.replace(/[\da-f]/gi,'$&$&'):value : '';
const namedPaint=new Map(Object.entries({beige:'#f5f5dc',black:'#000000',white:'#ffffff',silver:'#c0c0c0',
  gray:'#808080',grey:'#808080',brown:'#a52a2a',red:'#ff0000',green:'#008000',blue:'#0000ff',
  tan:'#d2b48c',yellow:'#ffff00',orange:'#ffa500',cream:'#fffdd0',pink:'#ffc0cb'}));
const mapTint=value=>paint(value) || namedPaint.get(typeof value==='string'?value.toLowerCase():'') || '';
const footprintArea=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{
  const [a,b]=ring[(i+1)%ring.length];
  return sum+x*b-a*z;
},0))*.5;
/** Built area: courts are open. */
const netArea=f=>Math.max(.25,f.area-(f.holes ?? []).reduce((s,h)=>s+footprintArea(h),0));
const centerOf=([w,n,e,s])=>[(w+e)*.5,(n+s)*.5];

// A dataset version dates the release, and a height or name edit needn't touch the outline.
export function footprintYear(sources) {
  if (typeof sources==='string') {
    if (!sources.includes('update_time')) return null;
    try {sources=JSON.parse(sources);} catch {return null;}
  }
  if (!Array.isArray(sources)) return null;
  let year=0;
  for (const s of sources) {
    if (s?.property && s.property!=='/geometry') continue;
    const date=/^((?:19|20)\d\d)-\d\d-\d\d/.exec(s?.update_time);
    if (date) year=Math.max(year,Number(date[1]));
  }
  return year || null;
}

// The same two outlines are compared for every tile they reach.
const compared=new Map();
function sharedArea(a,b) {
  if (a.id==null || b.id==null || !a.source || !b.source) return measureShared(a,b);
  const key=`${a.source}${a.id}/${a.area}/${a.box[0]}|${b.source}${b.id}/${b.area}/${b.box[0]}`,held=compared.get(key);
  if (held!==undefined) return held;
  const value=measureShared(a,b);
  if (compared.size>40000) compared.clear();
  compared.set(key,value);
  return value;
}
function measureShared(a,b) {
  const w=Math.max(a.box[0],b.box[0]), n=Math.max(a.box[1],b.box[1]);
  const e=Math.min(a.box[2],b.box[2]), s=Math.min(a.box[3],b.box[3]);
  if (w>=e || n>=s || (e-w)*(s-n)<Math.min(netArea(a),netArea(b))*.56) return 0;
  let both=0;
  // A ring round a court is thin: look closer where the outline leaves most of its box empty.
  const K=a.area>1500 && a.holes?.length || a.area<.5*(a.box[2]-a.box[0])*(a.box[3]-a.box[1])?19:7;
  for (let j=0;j<K;j++) for (let i=0;i<K;i++) {
    const x=w+(i+.5)*(e-w)/K, z=n+(j+.5)*(s-n)/K;
    both+=Number(insidePolygon(x,z,a) && insidePolygon(x,z,b));
  }
  return both*(e-w)*(s-n)/(K*K);
}

// Infrastructure points and building footprints can name the same tank.
// A point can own an otherwise unclassified round tank outline when its
// mapped center and envelope agree. Keep nearby rectilinear buildings.
function tankFromPoint(tower,building) {
  if (building.outer.length<9 || building.holes.length || !insidePolygon(...tower.point,building)) return false;
  const [west,north,east,south]=building.box;
  const width=east-west,depth=south-north;
  if (Math.min(width,depth)<6 || Math.max(width,depth)>43 || Math.min(width,depth)<.75*Math.max(width,depth)) return false;
  const [x,z]=centerOf(building.box);
  if (Math.hypot(x-tower.point[0],z-tower.point[1])>Math.min(width,depth)*.27) return false;
  const fill=building.area/(width*depth);
  if (fill<.59 || fill>.88) return false;
  const distances=building.outer.map(([a,b])=>Math.hypot((a-x)/width,(b-z)/depth));
  const mean=distances.reduce((sum,d)=>sum+d,0)/distances.length;
  return distances.filter(d=>Math.abs(d-mean)<mean*.16).length>=distances.length*.8;
}

export function bindWaterTowerFootprints(landmarks,buildings,bounds) {
  for (const tower of landmarks) {
    if (tower.kind!=='water_tower' || !tower.point && !tower.outer) continue;
    const center=tower.point ?? centerOf(tower.box);
    if (!contains(bounds,...center) || tower.outer && !insidePolygon(...center,tower)) continue;
    const area=tower.outer?footprintArea(tower.outer):0;
    const candidates=buildings.filter(building=>{
      if (building.part || building.hasParts || building.towerReplacement || building.kind && building.kind!=='water_tower') return false;
      if (tower.point) return tankFromPoint(tower,building);
      if (!overlaps(building.box,tower.box) || Math.min(area,building.area)<Math.max(area,building.area)*.8) return false;
      const [x,z]=centerOf(building.box);
      return Math.hypot(x-center[0],z-center[1])<1.75 &&
        sharedArea(building,{...tower,area})>=Math.max(area,building.area)*.78;
    });
    if (candidates.length!==1) continue;
    const [building]=candidates;
    tower.replacesBuilding=building.id;
    building.towerReplacement=true;
    if (tower.point && !tower.width) {
      tower.width=2*Math.sqrt(building.area/Math.PI);
      tower.widthBasis='matching mapped round tank outline';
    }
    if (!tower.height && (!tower.point || building.kind==='water_tower') &&
        building.height>=8 && building.height<=130) tower.height=building.height;
  }
}

/** Outlines that are towers by a point the map holds for a bell tower, or by a name that says water tower: the building becomes the tower. */
export function bindTowers(landmarks,bells,lists) {
  for (const list of lists) for (const b of list) {
    if (b.part || b.hasParts || b.towerReplacement || b.area>700) continue;
    const bell=b.area<=220 && bells.find(q=>insidePolygon(...q.point,b));
    if (bell) {b.bell=true;b.height||=bell.height;b.name||=bell.name;}
    if (b.area<12 || b.levels>2 || !/\bwater ?tower\b/i.test(b.name ?? '') || /\b(lofts?|apartments?|condo\w*|place|plaza|inn|grill|cafe|restaurant)\b/i.test(b.name)) continue;
    b.towerReplacement=true;
    const [x,z]=centerOf(b.box);
    if (landmarks.some(f=>f.kind==='water_tower' && Math.hypot((f.box[0]+f.box[2])/2-x,(f.box[1]+f.box[3])/2-z)<30)) continue;
    landmarks.push({id:b.id,kind:'water_tower',profile:'upright',type:3,outer:b.outer,holes:[],box:b.box,name:b.name,color:'',tags:{},height:b.height>=8 && b.height<=130?b.height:undefined,replacesBuilding:b.id});
  }
}

const PART_REACH=260;
// Winner-first buckets keep overlap checks local even in a dense neighborhood.
function footprintIndex() {
  const grid=new Map();
  function keys(box) {
    const [w,n,e,s]=box.map(n=>Math.floor(n/50));
    const cells=[];
    for (let z=n;z<=s;z++) for (let x=w;x<=e;x++) cells.push(`${x},${z}`);
    return cells;
  }
  return {
    add(feature) {
      for (const key of keys(feature.box)) {
        if (!grid.has(key)) grid.set(key,[]);
        grid.get(key).push(feature);
      }
    },
    near:box=>new Set(keys(box).flatMap(key=>grid.get(key) ?? [])),
  };
}

// Each tile reads the same map polygons for street clearance, building
// ownership and the surrounding lots. Share only projected coordinates.
// Each selection still owns its mutable tags, parts and clipping decisions.
export function footprintReader(origin) {
  const polygons=new Map(),project=ring=>ring.map(([lat,lon])=>toWorld(lat,lon,origin));
  return p=>{
    let q=polygons.get(p);
    if (!q) {
      const outer=project(p.outer);
      polygons.set(p,q={outer,box:extent(outer)});
    }
    return q;
  };
}

function tileFootprints(tiles,layer,source,bounds,origin,read) {
  const footprints=[];
  for (const tile of tiles) for (const f of tile[layer] ?? []) {
    if (f.type!==3) continue;
    const t=f.tags;
    if (!reaches(f,bounds,origin,35) || flag(t.is_underground) || t.location==='underground') continue;
    for (const p of f.geom) {
      const q=read(p),{outer,box}=q;
      const area=q.area??=footprintArea(outer);
      if (outer.length<3 || !Number.isFinite(area) || area<.25 || !overlaps(box,bounds,35)) continue;
      const part=layer==='building_part';
      q.holes??=p.holes.map(ring=>ring.map(([lat,lon])=>toWorld(lat,lon,origin)));
      // Projected rings are shared between the owned and halo selections.
      if (q.sourceYear===undefined) q.sourceYear=footprintYear(t.sources);
      footprints.push({
        outer,holes:q.holes,box,area,source,part,
        sourceYear:q.sourceYear,
        ...(/Microsoft|Google/.test(t['@geometry_source'] ?? '')?{machine:true}:{}),
        id:t.id ?? f.id,
        parentId:part ? t.building_id : undefined,
        hasParts:flag(t.has_parts),
        height:heightOf(metres(t.height ?? t.render_height),t.num_floors),
        minHeight:metres(t.min_height ?? t.render_min_height),
        levels:metres(t.num_floors),
        kind:t.class || t.subtype || '',
        ...(t.subtype && t.class && t.subtype!==t.class?{subtype:t.subtype}:{}),
        ...(t.shop?{shop:t.shop}:{}),
        ...(t.start_date || t.year_built?{start_date:t.start_date || t.year_built}:{}),
        ...(t.religion || t.denomination || t.amenity || t.building && t.building!=='yes'?
          {religion:t.religion,denomination:t.denomination,amenity:t.amenity,building:t.building}:{}),
        roofShape:t.roof_shape,
        roofHeight:metres(t.roof_height),
        roofOrientation:t.roof_orientation,
        roofDirection:t.roof_direction==null || t.roof_direction===''?null:Number(t.roof_direction),
        minLevel:metres(t.min_floor),
        facadeColor:paint(t.facade_color) || (source==='OpenFreeMap'?mapTint(t.colour):''),
        roofColor:paint(t.roof_color),
        facadeMaterial:t.facade_material,
        roofMaterial:t.roof_material,
        name:t['@name'] ?? t.name ?? '',
      });
    }
  }
  return footprints;
}

// A map tile cuts whatever crosses its edge. Pieces of one outline overlap in the tiles' shared rim,
// on one grid of points, so their union is the outline as it was drawn.
export function joinPieces(list) {
  const groups=new Map(),out=[];
  for (const f of list) {
    if (f.id==null) {out.push(f);continue;}
    const key=f.id+(f.part?'p':'');
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(f);
  }
  for (const group of groups.values()) {
    if (group.length===1) {out.push(group[0]);continue;}
    const kept=[];
    for (const f of group) {
      const name=f.outer.map(p=>`${Math.round(p[0]*10)},${Math.round(p[1]*10)}`).sort().join(' ');
      if (!kept.some(k=>k.name===name)) kept.push({name,f});
    }
    if (kept.length===1 || !kept.some((a,i)=>kept.some((b,j)=>j>i && overlaps(a.f.box,b.f.box)))) {out.push(...kept.map(k=>k.f));continue;}
    for (const p of toPolygons(union(...kept.map(k=>polygonRegion([k.f]))))) {
      const outer=fromRing(p.outer),area=footprintArea(outer);
      if (area>=.25) out.push({...kept[0].f,outer,holes:p.holes.map(fromRing),box:extent(outer),area});
    }
  }
  return out;
}

const SHAPED=/dome|onion|gabled|hipped|pyramid|skillion|round|mansard|gambrel|cone|saltbox|spher/;
// Whole towns were mapped at ten metres a floor. No house is built so: the floors alone say how high it is.
export const heightOf=(height,floors)=>floors>1 && height===floors*10?0:height;
/** Drawn as a volume of the building. A part with no height and no shape is a room on an indoor plan. */
export const isVolume=p=>p.height>0 || p.levels>0 || p.minHeight>0 || SHAPED.test(p.roofShape ?? '');
export const LEVEL=3.5;
/** Lowest height of a part, metres above the building's own ground. */
export const footOf=p=>p.minHeight || (p.minLevel || 0)*LEVEL;

/**
 * Parts belong to the building they were drawn for: `parts`, and `grounds`, the outlines that stand
 * on the ground where they differ from the building's own (raised wings, steps outside it).
 */
function attachParts(primary,parts,window) {
  const byId=new Map(),groups=new Map();
  for (const b of primary) if (!byId.has(b.id) || byId.get(b.id).area<b.area) byId.set(b.id,b);
  for (const p of parts) {
    if (p.parentId==null || !isVolume(p)) continue;
    if (!groups.has(p.parentId)) groups.set(p.parentId,[]);
    groups.get(p.parentId).push(p);
  }
  // A dome or a wing mapped as a building of its own, inside the outline of the whole.
  const big=primary.filter(b=>b.hasParts || groups.has(b.id)).sort((a,b)=>b.area-a.area),gone=new Set();
  for (const b of big) {
    const host=big.find(a=>a!==b && a.id!==b.id && !gone.has(a) && a.area>b.area*1.6 && overlaps(a.box,b.box) && sharedArea(a,b)>netArea(b)*.85);
    if (!host) continue;
    gone.add(b);
    const own=groups.get(b.id) ?? [];
    groups.delete(b.id);
    if (!groups.has(host.id)) groups.set(host.id,[]);
    groups.get(host.id).push(...own);
    if (b.height>0) groups.get(host.id).push({...b,part:true,parentId:host.id});
  }
  const extra=[];
  for (const [id,list] of groups) {
    let parent=byId.get(id);
    if (!parent) {
      // Drawn as parts only: together they are the building.
      const [whole]=toPolygons(union(...list.map(p=>polygonRegion([p])))).sort((a,b)=>b.outer.length-a.outer.length);
      if (!whole) continue;
      const outer=fromRing(whole.outer),biggest=list.reduce((m,p)=>p.area>m.area?p:m);
      parent={...biggest,id,part:false,parentId:undefined,hasParts:true,outer,holes:[],box:extent(outer),area:footprintArea(outer),height:0,levels:0,minHeight:0,minLevel:0,roofShape:undefined};
      if (!overlaps(parent.box,window,35)) continue;
      extra.push(parent);
    }
    parent.parts=list.sort((a,b)=>footOf(a)-footOf(b) || b.area-a.area || (a.id<b.id?-1:1));
    const low=list.filter(p=>footOf(p)<2.6),raised=list.filter(p=>footOf(p)>=2.6);
    const out=low.filter(p=>p.outer.some(([x,z])=>!insidePolygon(x,z,parent)));
    if (!raised.length && !out.length) continue;
    // Open below: raised parts with nothing under them.
    const under=raised.length?subtract(union(...raised.map(p=>polygonRegion([p]))),...low.map(p=>polygonRegion([p]))):[];
    const region=open(union(subtract(polygonRegion([parent]),...passages(under,parent,low)),...low.map(p=>polygonRegion([p]))),.3);
    parent.grounds=toPolygons(region).map(p=>{const outer=fromRing(p.outer);return {outer,holes:p.holes.map(fromRing),box:extent(outer),area:footprintArea(outer)};}).filter(p=>p.area>1);
  }
  return [...primary.filter(b=>!gone.has(b)),...extra];
}
// A raised part is open below where the rest of the building is drawn as parts too; else the plain body runs beneath it.
function passages(under,parent,low) {
  if (!under.length) return [];
  const covered=low.reduce((n,p)=>n+p.area,0),raised=toPolygons(under).reduce((n,p)=>n+footprintArea(fromRing(p.outer)),0);
  return covered+raised>parent.area*.55?[under]:[];
}

// The fallback map often depicts a coloured wing within a much larger
// compound. A match for duplicate suppression alone is not a match for
// paint. Require agreement in both directions and at the same elevation.
function borrowTint(host,feature,shared) {
  const area=netArea(feature);
  const matches=(p,intersection)=>{
    const other=netArea(p);
    if (Math.min(other,area)<.86*Math.max(other,area) || Math.abs(footOf(feature)-footOf(p))>1.5) return false;
    if (feature.height>5 && p.height>0 && Math.abs(feature.height-p.height)>Math.max(3,p.height*.16)) return false;
    return (intersection ?? sharedArea(feature,p))>=Math.max(area,other)*.84;
  };
  let target=null;
  if (matches(host,shared)) target=host;
  else for (const p of host.parts ?? []) if (matches(p)) {
    if (target) return;
    target=p;
  }
  if (!target || target.facadeColor) return;
  target.facadeColor=feature.facadeColor;
  target.facadeColorSource='OpenFreeMap';
}

// The map gives the wings of one school, or the blocks of one estate, a single record: one id, several outlines apart from each other.
// Each is a building that is surveyed, burns and falls by itself, so each is known by the id and its place. A building drawn as parts
// keeps the id its parts name. `family` is the record's own id: what stands under one record is built alike.
function scattered(tiles) {
  const shapes=new Map(),out=new Set();
  for (const tile of tiles) for (const f of tile.building ?? []) {
    const id=f.type===3?f.tags.id ?? f.id:null;
    if (id==null) continue;
    if (shapes.has(id)) shapes.get(id).push(...f.geom);else shapes.set(id,f.geom.slice());
  }
  // What a map tile cuts comes in pieces that overlap: those are one outline still (joinPieces).
  for (const [id,list] of shapes) if (list.length>1) {
    const boxes=list.map(p=>extent(p.outer));
    if (boxes.some(b=>!overlaps(boxes[0],b))) out.add(id);
  }
  return out;
}
function nameApart(buildings,tiles,origin) {
  const ids=scattered(tiles);
  if (ids.size) for (const b of buildings) if (b.source==='Overture' && !b.parts && ids.has(b.id)) {
    const [x,z]=centerOf(b.box);
    b.family=b.id;
    b.id+=`~${hashPoint(...fixedOf(x,z,origin),61).toString(36)}`;
  }
  return buildings;
}

/** touching: every footprint that reaches into bounds, however far its centre; else those whose centre lies inside. */
export function selectBuildings(overture,open,bounds,origin,{touching=false,read=footprintReader(origin)}={}) {
  // A building's parts are read as far as they go, wherever its tile ends.
  const wide=bounds.map((v,i)=>i<2?v-PART_REACH:v+PART_REACH);
  const parts=joinPieces(tileFootprints(overture,'building_part','Overture',wide,origin,read));
  const primary=attachParts(joinPieces(tileFootprints(overture,'building','Overture',wide,origin,read)).filter(b=>overlaps(b.box,bounds,35)),parts,bounds);
  const fallback=tileFootprints(open,'building','OpenFreeMap',bounds,origin,read);
  const index=footprintIndex(), selected=[];
  const owned=feature=>touching?overlaps(feature.box,bounds):contains(bounds,...centerOf(feature.box));
  let merged=0;
  for (const candidates of [primary,fallback]) {
    // Of two records of one outline the one that says more stays: its courts, its parts, its height.
    const size=f=>Math.round(Math.log(f.area+1)*40),says=f=>(f.holes?.length?4:0)+(f.parts?.length?2:0)+Number(f.height>0);
    for (const feature of candidates.sort((a,b)=>size(b)-size(a) || says(b)-says(a) || b.area-a.area || (a.id<b.id?-1:1))) {
      const duplicate=[...index.near(feature.box)].some(other=>{
        if (!overlaps(feature.box,other.box)) return false;
        // Two records of one building: its way and the relation that holds it.
        if (feature.source==='Overture' && other.id!==feature.id) return feature.area>other.area*.85 && other.area>feature.area*.85 && sharedArea(feature,other)>=Math.min(netArea(feature),netArea(other))*.93;
        const shared=sharedArea(feature,other);
        const fallback=feature.source==='OpenFreeMap';
        if (shared<Math.min(netArea(feature),netArea(other))*(fallback?.69:.81)) return false;
        if (fallback && other.source==='Overture' && shared>=.85*Math.max(netArea(feature),netArea(other)) &&
            (feature.religion || feature.denomination || feature.amenity || feature.shop || feature.start_date || feature.building)) {
          for (const field of ['religion','denomination','amenity','building','shop','start_date']) if (feature[field]) other[field]??=feature[field];
        }
        if (fallback && feature.facadeColor && other.source==='Overture') borrowTint(other,feature,shared);
        return true;
      });
      if (duplicate) {merged+=Number(owned(feature));continue;}
      index.add(feature);
      selected.push(feature);
    }
  }
  const buildings=nameApart(selected.filter(owned),overture,origin);
  return {
    buildings,
    returned:buildings.length,
    coverage:{
      overture:buildings.filter(b=>b.source==='Overture').length,
      parts:buildings.reduce((n,b)=>n+(b.parts?.length ?? 0),0),
      supplemental:buildings.filter(b=>b.source==='OpenFreeMap').length,
      merged,
    },
  };
}
