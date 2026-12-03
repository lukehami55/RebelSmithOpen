// Tall things that name a place: water towers, masts, silos, tanks, chimneys, turbines, transmission lines.
// Pieces go into the buildings kit's own buffers, so they add no draw calls.
import {uprights,readUpright,centre} from './read.js';
import {planWaterTower,planUpright} from './plan.js';
import {buildWaterTower} from './water-tower.js';
import {BUILD,buildTransmission,arms} from './structures.js';
import {terrariumHeights} from '../../data/terrarium.js';
import {toGeo} from '../../data/geography.js';
import {townAt} from '../../data/towns.js';
import {project} from '../../core/line.js';

export {uprights};
const isUpright=f=>f.profile==='upright';

/** Recipes of the tile's own landmarks, kept on the tile. */
export function planLandmarks(tile) {
  if (tile.uprightPlans) return tile.uprightPlans;
  const plans=new Map(),taken=new Set();
  for (const f of tile.vectors.landmarks ?? []) {
    if (!isUpright(f)) continue;
    const o=readUpright(tile,f),r=f.kind==='water_tower'?planWaterTower(f,o,tile.region?.warm):planUpright(f,o);
    // One tower mapped twice, as a point and as an outline.
    if ([...plans.values()].some(q=>q.recipe.kind===r.kind && Math.hypot(q.x-o.x,q.z-o.z)<Math.max(4,(q.recipe.radius ?? 2)*.8))) continue;
    plans.set(f.id,{f,recipe:r,x:o.x,z:o.z,from:o.from});
    if (f.replacesBuilding) taken.add(f.replacesBuilding);
  }
  // Whatever footprint lies wholly under a tower's tank is the tower's own.
  for (const q of plans.values()) if (q.recipe.kind==='water_tower') for (const list of [tile.vectors.buildings,tile.vectors.nearBuildings]) for (const b of list ?? []) {
    const R=q.recipe.radius,cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2,w=Math.max(b.box[2]-b.box[0],b.box[3]-b.box[1])/2;
    if (Math.hypot(cx-q.x,cz-q.z)<R*.6 && w<R*1.25 && (w>R*.5 || b.outer.length>8)) taken.add(b.id);
  }
  // What stands at a tower's foot is low: the survey's returns over it are the tank's.
  const tops=new Map(Object.entries(tile.lidar?.roofs ?? {}).map(([id,f])=>[id,Math.max(f.eave ?? 0,f.ridge ?? 0,f.p95 ?? 0)]));
  for (const q of plans.values()) if (q.recipe.kind==='water_tower') for (const list of [tile.vectors.buildings,tile.vectors.nearBuildings]) for (const b of list ?? []) {
    if (taken.has(b.id)) continue;
    const gap=Math.hypot(Math.max(b.box[0]-q.x,0,q.x-b.box[2]),Math.max(b.box[1]-q.z,0,q.z-b.box[3]));
    if (gap>q.recipe.radius*1.25 || b.area>500 || Math.max(tops.get(b.id) ?? 0,b.height ?? 0)<q.recipe.height*.4) continue;
    b.height=Math.min(b.height ?? 4.2,4.2);
    if (tile.lidar?.roofs) delete tile.lidar.roofs[b.id];
  }
  // A tank drawn as a footprint is the buildings kit's unless the landmark knows it better.
  for (const q of plans.values()) if (q.recipe.kind==='storage_tank' || q.recipe.kind==='silo' || q.recipe.kind==='cooling_tower') {
    const b=[...(tile.vectors.buildings ?? [])].find(v=>!v.part && q.x>v.box[0] && q.x<v.box[2] && q.z>v.box[1] && q.z<v.box[3]);
    if (!b) continue;
    const w=b.box[2]-b.box[0],d=b.box[3]-b.box[1],round=Math.abs(w-d)<.25*Math.max(w,d) && b.area/(w*d)<.88 && w>2;
    if (round) {taken.add(b.id);q.recipe.radius=Math.sqrt(b.area/Math.PI);if (b.height>2 && !q.from.includes('survey')) q.recipe.height=Math.min(60,b.height);}
    else q.skip=true;
  }
  // Crowns measured on a tower are the tower.
  if (tile.lidar?.canopies) for (const q of plans.values()) {
    const r=(q.recipe.radius ?? 1.5)+3,tall=Math.min(15,q.recipe.height*.45);
    tile.lidar.canopies=tile.lidar.canopies.filter(c=>Math.hypot(c.x-q.x,c.z-q.z)>r || c.height<tall);
  }
  tile.uprightPlans=plans;
  tile.uprightBuildings=taken;
  return plans;
}

/** Heights of the ground under both ends of every span, from one source all tiles share, so wires meet. */
export async function readLineGround(tile,signal) {
  const list=[];
  for (const f of tile.vectors.landmarks ?? []) if (f.kind==='transmission_tower' && f.spans?.length) list.push(f.point,...f.spans);
  if (!list.length) return null;
  const coords=new Float64Array(list.length*2);
  list.forEach(([x,z],i)=>{const [lat,lon]=toGeo(x,z,tile.origin);coords[i*2]=lon;coords[i*2+1]=lat;});
  const h=await terrariumHeights(coords,13,signal),held=new Map();
  list.forEach((p,i)=>held.set(key(p),h[i]));
  return p=>held.get(key(p));
}
/** A tower says whose water it holds: the town it stands in, where the map does not say more. */
async function readTowns(tile,signal) {
  const out=new Map();
  await Promise.all((tile.vectors.landmarks ?? []).filter(f=>f.kind==='water_tower').map(async f=>{
    const [x,z]=centre(f);
    out.set(f.id,await townAt(x,z,tile.origin,signal));
  }));
  return out;
}
/** What can be read before the pictures arrive. */
export async function landmarkEarly(tile,signal) {
  const [ground,towns]=await Promise.all([readLineGround(tile,signal),readTowns(tile,signal)]);
  return {ground,towns};
}
/** Takes what was started early, or starts now. */
export async function landmarkEvidence(tile,signal,started) {
  const {ground,towns}=await (started ?? landmarkEarly(tile,signal));
  tile.lineGround=ground;
  for (const f of tile.vectors.landmarks ?? []) if (towns.has(f.id)) f.town=towns.get(f.id);
}
const key=([x,z])=>`${Math.round(x*4)},${Math.round(z*4)}`;

/** Builds into `sink`; adds to `structures` what the game may destroy. -> [{id,kind,type,height,radius,confidence,x,z}] */
export function buildLandmarks(sink,tile,structures=[]) {
  const out=[],[w,n,e,s]=tile.bounds;
  for (const q of planLandmarks(tile).values()) {
    const {f,recipe:r,x,z}=q,[cx,cz]=centre(f);
    if (q.skip || cx<w || cx>=e || cz<n || cz>=s) continue;
    const id=`b:lm-${f.id}`,ground=tile.height(x,z),first=sink.colliders.length;
    sink.own(id,'metal');
    if (r.kind==='water_tower') buildWaterTower(sink,r,x,z,ground,tile.height,facing(tile,x,z,r.seed));
    else if (r.kind==='transmission_tower') {buildTransmission(sink,r,x,z,ground);wires(sink,tile,q,ground);}
    else BUILD[r.kind]?.(sink,r,x,z,ground,{yaw:Number.isFinite(f.orientation)?f.orientation*Math.PI/180:undefined});
    sink.own('');
    const body=sink.colliders.slice(first),R=Math.max(r.radius ?? 1,1);
    if (body.length) structures.push({id,kind:r.kind,name:r.text ?? '',material:body[0].material ?? 'metal',height:r.height,floors:1,centre:[x,ground+r.height/2,z],box:[x-R,ground,z-R,x+R,ground+r.height,z+R],
      ring:Array.from({length:8},(_,k)=>[x+Math.cos(k*.785)*R,z+Math.sin(k*.785)*R]),base:ground,roof:ground+r.height,colours:{wall:r.colour ?? [.4,.4,.4],roof:r.colour ?? [.4,.4,.4]},certain:{wall:r.confidence,roof:r.confidence},windows:new Float32Array(0)});
    out.push({id,kind:r.kind,type:r.type ?? '',height:r.height,radius:r.radius ?? 0,confidence:r.confidence,from:q.from,x,z});
  }
  return out;
}

/** Toward the busiest street near a tower: where its name is read from. */
function facing(tile,x,z,seed) {
  let best=null;
  for (const e of tile.network?.edges ?? []) {
    if (e.rank<4 || x<e.box[0]-160 || x>e.box[2]+160 || z<e.box[1]-160 || z>e.box[3]+160) continue;
    const q=project(e.points,x,z),score=e.rank*14-q.distance;
    if (q.distance<160 && q.distance>6 && (!best || score>best.score)) best={score,a:Math.atan2(q.z-z,q.x-x)};
  }
  return best?best.a:seed%7*.4;
}

/** Conductors to the towers that follow along the line. Each span belongs to the tower at its smaller end. */
function wires(sink,tile,q,ground) {
  const {recipe:r,f}=q,[x,z]=f.point,base=tile.lineGround?.(f.point) ?? ground;
  for (const t of r.spans) {
    if (x>t[0] || x===t[0] && z>t[1]) continue;
    const dx=t[0]-x,dz=t[1]-z,d=Math.hypot(dx,dz),far=tile.lineGround?.(t);
    if (d<20 || far===undefined && d>200) continue;
    const rise=(far ?? base)-base,sag=d<140?'A':d<260?'B':'C';
    for (const [u,y] of arms(r)) {
      const drop=u?Math.min(2.2,r.height*.05):0;
      sink.instance(`bldgWire${sag}`,x+Math.cos(r.yaw)*u,ground+y-drop,z+Math.sin(r.yaw)*u,Math.atan2(dx,dz),1,rise,d);
    }
  }
}
