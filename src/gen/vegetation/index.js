// Vegetation kit: read -> plan -> assemble (pure, worker-safe). See docs/ARCHITECTURE.md.
import {STRIDE} from '../../core/packets.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {readVegetation} from './read.js';
import {planTrees} from './plan-trees.js';
import {planCover,planPlanting} from './plan-planting.js';
import {planFrontYards} from './front-yard.js';
import {tintOf} from './finishes.js';
import {clearCrown,decksBy,fitToDecks} from './headroom.js';
import {spaceOf} from '../../world/clearance.js';
import {markFoot,markGround,ringOf} from './ground-marks.js';
import {waysOf} from './ways.js';
import {markTurf} from './turf.js';
import {mownOf} from '../ground/mown.js';
import {markLawns,markLots,markVerge} from './lawn-marks.js';
import {PALM} from './palms.js';
import {CONIFERS,FORM_SIZE,PALMS,PINES,SPECIES,reachOf,evergreenLeaf,seasonSeed,shrubSeed} from './species.js';

export {farTrees} from './far-trees.js';
export {FORM_SIZE,SPECIES};

/** Packet kinds carry this prefix so the world can hand them to VegetationLod. */
export const PREFIX='veg:';

/** observations -> recipe: plain data, {trees:[piece], planting:[piece], beds:[outline], cover} */
export function planVegetation(tile,observations) {
  const yards=planFrontYards(tile,observations),{beds}=yards;
  const trees=planTrees(tile,{...observations,crowns:[...observations.crowns,...yards.crowns]}),planting=planPlanting(tile,observations,trees,beds,yards.pieces);
  // The ground kit already knows the cover where it has run.
  return {trees,planting,beds,cover:tile.cover?null:planCover(tile,observations)};
}

/** Commercial ground: shops, offices, schools and lots keep their trees in mulch. */
function commercialAt(tile) {
  const zones=(tile.vectors.zones ?? []).filter(z=>z.outer && /commercial|retail|industrial|business|medical|education|entertainment/.test(`${z.subtype} ${z.kind}`));
  const big=(tile.vectors.nearBuildings ?? tile.vectors.buildings ?? []).filter(b=>b.area>700 && !b.part);
  const near=(b,x,z,d)=>x>b[0]-d && x<b[2]+d && z>b[1]-d && z<b[3]+d;
  return (x,z)=>zones.some(p=>near(p.box,x,z,0) && insideRing(p.outer,x,z)) || big.some(b=>near(b.box,x,z,22));
}
function insideRing(ring,x,z) {
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i];
    if ((az>z)!==(bz>z) && x<ax+(z-az)/(bz-az)*(bx-ax)) odd=!odd;
  }
  return odd;
}

/** recipe -> packets. `ground(x,z)` is the finished height. */
export function assembleVegetation({trees,planting,cover},ground,origin=null) {
  const rows=new Map(),colliders=[];
  const put=(form,row)=>{
    const list=rows.get(form);
    if (list) list.push(row);else rows.set(form,[row]);
  };
  for (const t of trees) {
    const random=rng(hashPoint(...fixedOf(t.x,t.z,origin),17)),[r,g,b]=tintOf(SPECIES[t.species],t.finish,random),y=ground(t.x,t.z),sunk=y-.05-footDrop(ground,t,y);
    const sx=t.aspect ?? .95+.1*random(),sz=t.aspect?1/t.aspect:.95+.1*random();
    put(t.form,[t.x,sunk,t.z,t.yaw,t.scaleXZ*sx,t.scaleY,t.scaleXZ*sz,t.limb ?? 0,r,g,b,seasonSeed(t.species,t.seed)]);
    colliders.push({type:'cylinder',x:t.x,z:t.z,r:trunkRadius(t),y0:y-.5,y1:y+Math.min(t.height*.6,8),kind:'tree',material:'wood',id:treeId(t.x,t.z),species:t.species});
  }
  for (const p of planting) {
    const random=rng(hashPoint(...fixedOf(p.x,p.z,origin),19)),[H]=FORM_SIZE[p.piece],v=p.shade*(.84+.3*random()),warm=(random()-.5)*.14,[r,g,b]=p.tint ?? [1,1,1],y=ground(p.x,p.z);
    put(p.piece,[p.x,y-.03,p.z,p.yaw,p.sx,p.sy,p.sz,0,r*v*(1+warm),g*v,b*v*(1-warm),p.green?Math.min(.999,random()):p.wild?9+Math.min(.999,random()):shrubSeed(p.piece,random())]);
    if (p.piece==='saguaro' || p.piece==='joshua' || (p.piece==='rock' && p.sx>.9)) {
      colliders.push({type:'cylinder',x:p.x,z:p.z,r:p.piece==='rock'?.4*p.sx:.25,y0:y-.3,y1:y+H*p.sy*.8,kind:p.piece==='joshua'?'tree':p.piece});
    }
  }
  const instances=[];
  // An iron grate before shops and offices; open earth in the walk before a row of homes.
  for (const kind of ['street.treegrate','street.treepit']) {
    const pits=trees.filter(t=>t.pit!=null && Boolean(t.earth)===(kind==='street.treepit')).flatMap(t=>[t.x,ground(t.x,t.z)+.004,t.z,t.pit,1,1,1,0,1,1,1,0]);
    if (pits.length) instances.push({kind,count:pits.length/12,data:new Float32Array(pits)});
  }
  for (const [form,list] of [...rows].sort(([a],[b])=>a<b?-1:1)) {
    const data=new Float32Array(list.length*STRIDE);
    list.forEach((row,i)=>data.set(row,i*STRIDE));
    instances.push({kind:PREFIX+form,count:list.length,data});
  }
  return {meshes:[],instances,colliders,meta:{trees:trees.length,cover}};
}

// What must pass beneath a crown, in metres above the ground.
const HEADROOM={sidewalk:2.5,path:2.5,driveway:2.6,parking:2.9,road:4.2,curb:3,court:3,pool:2.5,ballast:5.2,hard:2.9,gravel:2.6,water:0,building:0};
// A crown as drawn: its form at its scale reaches past what was measured where the form is broad.
const drawn=t=>({x:t.x,z:t.z,height:t.height,radius:Math.max(t.radius,(FORM_SIZE[t.form]?.[1] ?? 0)*reachOf(t.form)*(t.scaleXZ ?? 1)*(t.aspect ?? 1.03))});
/** Crowns over walks and lanes are pruned up, never past half the tree: 0 where nothing passes beneath. */
export function limbOver(t,surfaceAt) {
  let need=0;
  for (const k of [.45,.85]) for (let a=0;a<8;a++) need=Math.max(need,HEADROOM[surfaceAt(t.x+Math.cos(a*Math.PI/4)*t.radius*k,t.z+Math.sin(a*Math.PI/4)*t.radius*k)] ?? 0);
  return need?Math.min(need,t.height*.42):0;
}

/**
 * What we planted ourselves gives way before doors and about lamps and signs (ways.js). What was surveyed there stays: such a tree is limbed up.
 * A blot in the photo that was made a young tree (`ours`) is our reading, not a survey. Low flowers may stand about a sign, and wild brush where it will.
 */
export function keepWays(recipe,ways) {
  recipe.trees=recipe.trees.filter(t=>{
    if (!SURVEYED.test(t.source) || t.ours) return !ways.door(t.x,t.z,.3) && !ways.shown(t.x,t.z,.2);
    if (!PALMS.has(t.form) && ways.door(t.x,t.z,t.radius*.85)) t.limb=Math.max(t.limb ?? 0,Math.min(HEADROOM.path,t.height*.42));
    return true;
  });
  recipe.planting=recipe.planting.filter(p=>p.wild || !ways.door(p.x,p.z,.3,false) && !((FORM_SIZE[p.piece]?.[0] ?? 0)*p.sy>.5 && ways.shown(p.x,p.z)));
}
const SURVEYED=/^(lidar|mapped|photo)$/;

export function generateVegetation(tile) {
  const observations=readVegetation(tile),recipe=planVegetation(tile,observations);
  if (tile.surfaceAt && tile.buildingPlan) keepWays(recipe,waysOf(tile,spaceOf(tile)));
  if (tile.surfaceAt) for (const t of recipe.trees) if (!PALMS.has(t.form) && t.form!=='saguaro') t.limb=Math.max(t.limb ?? 0,limbOver(drawn(t),(x,z)=>tile.surfaceAt(x,z)));
  const decks=decksBy(tile),{rock}=tile;
  let ground=drawnGround(tile);
  if (rock?.height) {
    // A face of rock holds only a small tree here and there, rooted in a crack; what the laser took for a tall one there is mostly the face.
    recipe.trees=recipe.trees.filter(t=>rock.bare(t.x,t.z)<.5 || t.height<9 && hashPoint(...fixedOf(t.x,t.z,tile.origin),23)%5===0);
    const soil=ground;
    ground=(x,z)=>rock.bare(x,z)>.4?rock.height(x,z)-.25:soil(x,z);
  }
  if (decks) recipe.trees=recipe.trees.filter(t=>{t.radius=Math.max(t.radius,drawn(t).radius);return fitToDecks(t,ground(t.x,t.z),decks(t.x,t.z,t.radius+1));});
  // Everything placed asks first: a crown does not swallow a walk, a sign, a fence or a car's headroom.
  if (tile.surfaceAt) {
    const space=spaceOf(tile),{site}=observations;
    // Nobody lets a tree grow into a statue or a fountain.
    const art=(tile.vectors?.landmarks ?? []).filter(f=>f.point && /^(artwork|fountain)$/.test(f.kind)).map(f=>f.point);
    if (art.length) recipe.trees=recipe.trees.filter(t=>!art.some(([x,z])=>(x-t.x)**2+(z-t.z)**2<9));
    recipe.trees=recipe.trees.filter(t=>PALMS.has(t.form) || t.form==='saguaro' || (t.radius=Math.max(t.radius,drawn(t).radius),clearCrown(t,space,CONIFERS.has(t.form) && !PINES.has(t.form),(x,z)=>site.free(x,z,.5,.85,'tree'))));
  }
  const out=assembleVegetation(recipe,ground,tile.origin);
  if (tile.cover) {
    const shop=commercialAt(tile),{arid}=tile.region;
    const rings=recipe.trees.map(t=>ringOf(t,{managed:t.managed,commercial:shop(t.x,t.z),cramped:t.cramped,wood:t.wooded,arid,conifer:CONIFERS.has(t.form),origin:tile.origin}));
    markGround(tile,{trees:recipe.trees,beds:recipe.beds,rings},observations.site);
    if (tile.cover.data) {
      const mown=mownOf(tile.vectors,tile.bounds);
      markTurf(tile.cover,observations.site,observations.canopy,(x,z)=>!mown || mown.home(x,z)>0 || mown.town(x,z)>.4);
      markLawns(tile,observations.canopy,recipe.trees.filter(t=>CONIFERS.has(t.form) || evergreenLeaf(t.species)));
      markLots(tile);
      markVerge(tile,observations.canopy);
      markFoot(tile,recipe.planting);
      tile.fieldSurface?.mark(tile.cover);
    }
  }
  out.meta.evidence=observations.measured?'lidar':observations.canopy?'photo':'none';
  out.meta.list=recipe.trees.map(t=>({x:t.x,z:t.z,r:t.radius,h:t.height,species:t.species,finish:t.finish,source:t.source}));
  return out;
}

/** Stable name of the tree that stands here, shared by its collider and VegetationLod.fell. */
export const treeId=(x,z)=>`t:${Math.round(x*20)},${Math.round(z*20)}`;

const CELL=4; // open ground is meshed on this grid: see ground/index.js
/** Height of the ground as drawn: on steep banks its flat triangles leave the smooth field by a metre. */
export function drawnGround(tile) {
  const height=tile.height ?? tile.rawHeight,surface=tile.surfaceAt;
  if (!surface || !tile.bounds) return height;
  const [w,n]=tile.bounds,known=new Map(),walled=new Set();
  // A retaining wall parts the piece it goes through (gen/walls).
  for (const {line} of tile.yardWalls ?? []) for (let k=1;k<line.length;k++) for (const t of [0,.5,1]) {
    const x=line[k-1].x+(line[k].x-line[k-1].x)*t,z=line[k-1].z+(line[k].z-line[k-1].z)*t;
    for (const a of [-.4,.4]) for (const b of [-.4,.4]) walled.add(Math.floor((x+a-w)/CELL)*4096+Math.floor((z+b-n)/CELL));
  }
  const corner=(i,j)=>{
    const k=i*4096+j;
    let v=known.get(k);
    if (v===undefined) {const x=w+i*CELL,z=n+j*CELL;known.set(k,v=surface(x,z)==='ground'?height(x,z):NaN);}
    return v;
  };
  return (x,z)=>{
    const u=(x-w)/CELL,v=(z-n)/CELL,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    if (walled.size && walled.has(i*4096+j)) return height(x,z);
    const p=corner(i,j),q=corner(i+1,j),r=corner(i,j+1),s=corner(i+1,j+1),whole=p+q+r+s;
    // Cells the outline crosses are cut finer and follow the field.
    if (!(whole===whole)) return height(x,z);
    return a+b<=1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b);
  };
}

/** On a slope the foot follows the low side down, so no root hangs in the air. */
function footDrop(ground,t,y) {
  const r=trunkRadius(t)*1.7;
  let low=y;
  for (const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]]) low=Math.min(low,ground(t.x+a,t.z+b));
  return Math.min(.3,(y-low)*.8);
}

/** Radius at bumper height. Must stay in step with the modelled trunks in forms.js. */
export function trunkRadius({form,height,scaleXZ}) {
  if (PALM[form]) return PALM[form].trunk*1.2*scaleXZ;
  if (form==='saguaro') return .26*scaleXZ;
  if (form==='cypress') return .14*scaleXZ;
  return Math.max(.07,Math.min(.75,height*.0155*(.6+.4*scaleXZ)));
}
