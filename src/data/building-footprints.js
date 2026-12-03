import {contains,extent,insidePolygon,overlaps,toWorld} from './geography.js';

const flag=value=>value===true || value===1 || /^(true|yes|1)$/i.test(value ?? '');
const metres=value=>{
  const number=Number(value);
  return Number.isFinite(number) && number>0 ? number : 0;
};
const paint=value=>typeof value==='string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value) ? value : '';
const footprintArea=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{
  const [a,b]=ring[(i+1)%ring.length];
  return sum+x*b-a*z;
},0))*.5;
const centerOf=([w,n,e,s])=>[(w+e)*.5,(n+s)*.5];

function sharedArea(a,b) {
  const w=Math.max(a.box[0],b.box[0]), n=Math.max(a.box[1],b.box[1]);
  const e=Math.min(a.box[2],b.box[2]), s=Math.min(a.box[3],b.box[3]);
  if (w>=e || n>=s || (e-w)*(s-n)<Math.min(a.area,b.area)*.56) return 0;
  let both=0;
  for (let j=0;j<7;j++) for (let i=0;i<7;i++) {
    const x=w+(i+.5)*(e-w)/7, z=n+(j+.5)*(s-n)/7;
    both+=Number(insidePolygon(x,z,a) && insidePolygon(x,z,b));
  }
  return both*(e-w)*(s-n)/49;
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

function tileFootprints(tiles,layer,source,bounds,origin) {
  const footprints=[];
  for (const tile of tiles) for (const f of tile[layer] ?? []) {
    if (f.type!==3) continue;
    const t=f.tags;
    if (flag(t.is_underground) || t.location==='underground') continue;
    for (const p of f.geom) {
      const project=ring=>ring.map(([lat,lon])=>toWorld(lat,lon,origin));
      const outer=project(p.outer);
      const box=extent(outer), area=footprintArea(outer);
      if (outer.length<3 || !Number.isFinite(area) || area<.25 || !overlaps(box,bounds,35)) continue;
      const part=layer==='building_part';
      footprints.push({
        outer,holes:p.holes.map(project),box,area,source,part,
        id:t.id ?? f.id,
        parentId:part ? t.building_id : undefined,
        hasParts:flag(t.has_parts),
        height:metres(t.height ?? t.render_height),
        minHeight:metres(t.min_height ?? t.render_min_height),
        levels:metres(t.num_floors),
        kind:t.class ?? t.subtype ?? '',
        roofShape:t.roof_shape,
        roofHeight:metres(t.roof_height),
        roofOrientation:t.roof_orientation,
        facadeColor:paint(t.facade_color),
        roofColor:paint(t.roof_color),
        facadeMaterial:t.facade_material,
        roofMaterial:t.roof_material,
        name:t['@name'] ?? t.name ?? '',
      });
    }
  }
  return footprints;
}

function coveredByGroundParts(parent,parts) {
  const ground=parts.filter(part=>part.minHeight<.25);
  if (!ground.length) return false;
  const [w,n,e,s]=parent.box;
  let inside=0, covered=0;
  for (let j=0;j<9;j++) for (let i=0;i<9;i++) {
    const x=w+(i+.5)*(e-w)/9, z=n+(j+.5)*(s-n)/9;
    if (!insidePolygon(x,z,parent)) continue;
    inside++;
    covered+=Number(ground.some(p=>contains(p.box,x,z) && insidePolygon(x,z,p)));
  }
  return inside>5 && covered/inside>=.92;
}

/** touching: every footprint that reaches into bounds, however far its centre; else those whose centre lies inside. */
export function selectBuildings(overture,open,bounds,origin,{touching=false}={}) {
  const primary=tileFootprints(overture,'building','Overture',bounds,origin);
  const parts=tileFootprints(overture,'building_part','Overture',bounds,origin);
  const fallback=tileFootprints(open,'building','OpenFreeMap',bounds,origin);
  const index=footprintIndex(), selected=[];
  const owned=feature=>touching?overlaps(feature.box,bounds):contains(bounds,...centerOf(feature.box));
  let merged=0;
  for (const candidates of [primary,parts,fallback]) {
    for (const feature of candidates.sort((a,b)=>b.area-a.area)) {
      const duplicate=[...index.near(feature.box)].some(other=>{
        // Separate 3D parts may deliberately overlap their building or sit above each other.
        if (feature.part!==other.part && feature.source==='Overture') return false;
        if (feature.part && (other.id!==feature.id || Math.abs(other.minHeight-feature.minHeight)>.2)) return false;
        if (feature.source==='Overture' && other.id!==feature.id) return false;
        if (!overlaps(feature.box,other.box)) return false;
        const shared=sharedArea(feature,other);
        return shared>=Math.min(feature.area,other.area)*(feature.source==='OpenFreeMap' ? .69 : .81);
      });
      if (duplicate) {merged+=Number(owned(feature));continue;}
      index.add(feature);
      selected.push(feature);
    }
  }

  const byParent=new Map();
  for (const p of selected) if (p.part && p.parentId!=null) {
    if (!byParent.has(p.parentId)) byParent.set(p.parentId,[]);
    byParent.get(p.parentId).push(p);
  }
  const local=selected.filter(owned);
  const buildings=local.filter(b=>b.part || !coveredByGroundParts(b,byParent.get(b.id) ?? []));
  return {
    buildings,
    returned:local.length,
    coverage:{
      overture:buildings.filter(b=>b.source==='Overture' && !b.part).length,
      parts:buildings.filter(b=>b.part).length,
      supplemental:buildings.filter(b=>b.source==='OpenFreeMap').length,
      merged,
      replacedParents:local.length-buildings.length,
    },
  };
}
