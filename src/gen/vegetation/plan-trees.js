// Plan: observations -> tree pieces. Priority: LiDAR crowns, mapped trees and rows,
// crowns found in the photo, then the region's ordinary habit where nothing is known.
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf,toAnchor,fromAnchor} from '../../core/anchor.js';
import {lengthOf,samples} from '../../core/line.js';
import {Near} from './near.js';
import {extentOf} from './raster.js';
import {vegetated} from './read.js';
import {SHRUB} from './shrub-size.js';
import {localRegion} from '../../core/region.js';
import {atWoodEdge,brushSeen,closedOn,overgrown,rimAt} from './wood-edge.js';
import {mownOf} from '../ground/mown.js';
import {clearTrunk,keptOf} from './kept.js';
import {coneOf} from './kind.js';
import {RESIDENTIAL} from '../buildings/plan.js';
import {alpineSpecies,treeHabitat,allowedTree,chooseSpecies,inStand,paletteFor,sizeOf,speciesOfTaxon,CONIFERS,FORM_SIZE,PALMS,PINES,SPECIES} from './species.js';

const inside=([w,n,e,s],x,z)=>x>=w && x<e && z>=n && z<s;
const hash01=(x,z,salt)=>hashPoint(x,z,salt)/4294967296;
const PURPLE=new Set(['maple','redmaple','pear','crabapple','cherry']);

// Row-end beds are fitted around surveyed leafy tops by the parking
// planner. A small offset can otherwise settle the trunk in a neighbouring
// lawn, or fail to find the narrow strip between the parked cars.
function rowEnds(tile) {
  let index;
  for (const bed of tile.parking?.islands ?? []) {
    if (!bed.tree || !bed.planted || bed.queue || bed.fill==='concrete' || !(bed.width>=1.5 && bed.depth>=1.5)) continue;
    index??=new Near();
    const n=Math.ceil(bed.depth/6);
    for (let j=0;j<n;j++) {
      const d=bed.depth*((j+.5)/n-.5);
      index.add({x:bed.x+bed.fx*d,z:bed.z+bed.fz*d,bed});
    }
  }
  return index;
}

/** Forms that rise on a few steep limbs and arch over: broad at the top only. Few old crowns that are wide all the way down are of these. */
const VASE=new Set(['elm','silvermaple']);
/** Radius over height of a kind as it is modelled. */
const spread=species=>{const [h,r]=FORM_SIZE[SPECIES[species][0]];return r/h;};

function atRowEnd(ends,site,x,z,radius) {
  const bed=ends.nearest(x,z,5)?.bed;
  if (!bed) return null;
  const {fx,fz}=bed,limit=bed.depth*.5-.75;
  const d=Math.max(-limit,Math.min(limit,(x-bed.x)*fx+(z-bed.z)*fz));
  const px=bed.x+fx*d,pz=bed.z+fz*d;
  if (Math.hypot(px-x,pz-z)>Math.min(2.6,radius+.4)) return null;
  return site.free(px,pz,.6,1.3,'tree')?[px,pz]:null;
}

/** [{piece:'tree', x,z,yaw,seed, species,form,finish, height,radius,scaleY,scaleXZ, source,wooded}] */
export function planTrees(tile,{site,canopy,crowns,measured}) {
  const palette=paletteFor(tile.region),{bounds}=tile,trees=[],index=new Near(),orphans=[];
  // Thorn woods are brush grown tall: leaves from the ground up, no clean stems.
  const thorny=palette.stand?.thorn>.4;
  const ends=measured && rowEnds(tile),kept=mownOf(tile.vectors,bounds),wild=canopy && overgrown(tile,canopy),lawns=keptOf(tile,{site,canopy}),seen=brushSeen(tile.lidar?.vehicles);
  const stands=tile.vectors.woods?.filter(p=>p.leafType==='broadleaved' || p.leafType==='needleleaved');
  const push=(x,z,{radius,height=null,conifer=null,needles=null,species=null,finish='mid',wooded=false,source,reach=1.5,young=false,ours=false,ratio=1,slim=0,named=false,leafType,confidence=null,crownBase=null,hang=null,most=Infinity,unmet=false,aspect=1,yaw=0,openEdge=false,measured:span,habit=null},pit=null)=>{
    const random=rng(hashPoint(...fixedOf(x,z,tile.origin),11));
    if (source!=='mapped' && source!=='lidar' && site.cutAt?.(x,z)) return;
    // The picture shows the crown, not the trunk: it stands on the nearest open ground beneath that crown.
    const wide=Math.min(3.2,.9+radius*.3);
    // A tree the map places stands where it was surveyed, sight line or not: only trunks we place keep out of them.
    const surveyed=source==='mapped';
    const bed=ends && source==='lidar' && height>=4 && radius<=3.5 && atRowEnd(ends,site,x,z,radius);
    let at=pit?[pit.x,pit.z]:bed || (site.settle(x,z,reach,.85,wide,'tree',surveyed) ?? site.settle(x,z,reach,.6,1.3,'tree',surveyed));
    // A tree the map, the LiDAR or a clear crown in the photo shows over a paved walk stands in a pit in it; a crown that overhangs the
    // street stands on the walk beneath its edge.
    // Street trees in pits stay street-tree sized: a taller LiDAR "crown" over a walk is a wall or a sign read as one, unless the photograph
    // shows it green over most of it and it spreads like a grown street tree (old planes, elms and oaks top 20 m over downtown walks).
    const grown=source==='lidar' && height>18 && radius>=3 && height<radius*6 && confidence>=.5;
    if (!at && (/^(mapped|row)$/.test(source) || source==='lidar' && (!(height>18) || grown) || source==='photo' && radius>=1.8) && (pit=site.pit(x,z,surveyed?Math.min(3,reach+.5):Math.min(5,Math.max(reach+.5,radius+1)),surveyed))) at=[pit.x,pit.z];
    if (!at && source==='lidar' && height>=6 && confidence>=.5 && inside(bounds,x,z)) orphans.push({x,z,radius,height});
    if (!at || !inside(bounds,at[0],at[1])) return;
    if (!surveyed && source!=='lidar' && site.cutAt?.(...at)) return;
    // Where the mower goes no tree has come up since the survey.
    const strip=unmet && tile.verge?.at(...at);
    if (strip && strip.d<strip.mow+.5) return;
    const habitat=treeHabitat(tile,...at,undefined,source);
    if (!habitat) return;
    const local=habitat===tile.region?palette:paletteFor(habitat);
    if (surveyed || source==='lidar') species=alpineSpecies(habitat,height,random) ?? species;
    if (!allowedTree(species,habitat)) species=null;
    const roof=site.roofAt(at[0],at[1]),open=site.openness(at[0],at[1],3);
    // Planting strips and islands hold young street trees, whatever shadow widened the crown in the photo.
    // Closed canopy well away from any house is a wood, however its crowns were cut.
    const lawn=site.lawnAt?.(at[0],at[1]),tended=lawns.at(at[0],at[1]),grounds=tended && lawns.grounds(at[0],at[1]);
    if (lawn || bed || tended) wooded=false;
    else if (roof>=15 && canopy?.wood?.[canopy.grid.index(at[0],at[1])]) wooded=true;
    const cramped=!!bed || pit!=null || open<.45 && !wooded;
    // Someone planted and keeps this one: a street, a lot, or the ground about a house. Anything else grew by itself.
    const managed=lawn || tended || !!bed || built && !wooded && (cramped || roof<15 || /row|street|yard/.test(source));
    // On natural banks favour the region's water-loving broadleaves.
    const wet=!named && !cramped && (marsh.some(p=>within(p,x,z)) || site.bankAt?.(x,z));
    if (wet && conifer!=null) conifer*=.35;
    if (wet && needles!=null) needles-=1;
    if (cramped && !height) {radius=Math.min(radius,source==='photo'?Math.max(2.7,radius*.86):2.7);conifer=conifer==null?.2:conifer*.6;}
    if (cramped && needles!=null) needles-=.7;
    if (!species && !leafType && stands?.length && site.woodAt?.(...at))
      leafType=stands.find(p=>within(p,...at))?.leafType;
    // What nobody planted is of the wood it stands in, also where the crowns do not close: the far trees ask the same.
    let share=wooded || !managed && !cramped?tile.evergreen?.(...at) ?? null:null,native=wooded || share!=null;
    // A house set in an evergreen wood keeps some of that wood about it, and in the dry West most: little else grows there unwatered.
    if (managed && !lawn && !cramped && !(height<7)) {
      const about=tile.evergreen?.(...at) ?? 0;
      if (about>local.conifers+.15) {const keeps=habitat.lon<-100?.75:.3;share=keeps*about+(1-keeps)*local.conifers;native=random()<keeps;}
    }
    // In the open too, what grew by itself is of the wild kinds of the place: no crape myrtle on a road bank, and in thorn country mesquite.
    const sown=!native && !managed && !cramped && !surveyed && !/row|street|yard/.test(source) && remote(at[0],at[1]);
    species??=chooseSpecies(local,{cone:coneOf({habit,height,crownBase}),grown:sown,conifer,needles,stand:share,wooded:native,wet,radius,slim,height,street:cramped || /row|street/.test(source),noPalm:named,town:built,leafType,random});
    // Much wider than its kind grows, the survey says: it stood in the open for a hundred years, and is of a kind that spreads there.
    if (!named && source==='lidar' && height>=8 && !cramped && !CONIFERS.has(SPECIES[species][0]) && !PALMS.has(SPECIES[species][0]) && radius/height>(VASE.has(SPECIES[species][0])?.95:1.18)*spread(species)) {
      const wide=local.broad.filter(([s])=>spread(s)>Math.max(.39,spread(species)) && SPECIES[s][4]>=height*.8).map(([s,w])=>[s,VASE.has(SPECIES[s][0])?w*.25:w]);
      if (wide.length) species=weighted(random,wide);
    }
    if (native) species=inStand(species,height,!canopy || atWoodEdge(canopy,x,z,2.5,7),hash01(...fixedOf(x,z,tile.origin),225));
    // Purple foliage was bred: it stands where someone planted it. Anywhere else the crown was dry or in shade.
    if (finish==='purple' && !(managed && PURPLE.has(species))) finish=wooded?'mid':'drought';
    if (finish==='blue' && !managed) finish='mid';
    if (species==='crimson') finish='mid';
    if (finish==='blue' && habitat.band!=='alpine' && habitat.band!=='subalpine' && SPECIES[species][0]==='spruce') {species='bluespruce';finish='mid';}
    const limit=height?Infinity:Math.min(most,ceiling({radius,wooded,cramped,young,roof,biome:habitat.biome,leader:PINES.has(SPECIES[species][0]),pine:species==='ponderosa' && (habitat.paletteCode ?? habitat.epa)===9}));
    // Mesquite nobody planted stays brush: closed, low and wide.
    const brush=(native || sown) && !height && SPECIES[species][0]==='mesquite';
    // Woods are of all ages; a stand of one height reads as a plantation.
    const age=height || !wooded?1:.62+.5*stand(...fixedOf(x,z,tile.origin),random);
    const rise=tile.rawHeight && !height && !managed?Math.hypot(tile.rawHeight(x+4,z)-tile.rawHeight(x-4,z),tile.rawHeight(x,z+4)-tile.rawHeight(x,z-4)):0;
    const size=sizeOf(species,radius,height,random,{ratio:ratio*age*(1-Math.min(.2,Math.max(0,rise-1)*.06))*(brush?.72:1),limit,span});
    if (openEdge && size.radius>span+.2) {
      size.scaleXZ*=(span+.2)/size.radius;
      size.radius=span+.2;
    }
    // Two trunks may not share a spot after settling around an obstacle.
    if (index.some(at[0],at[1],(t,d)=>d<Math.max(.9,.28*(t.radius+size.radius)))) return;
    // A crown may brush a wall or eave, not bury it.
    const room=roof+Math.min(1.6,size.radius*.3);
    if (size.radius>room && size.height<14) {
      const k=Math.max(.62,room/size.radius);
      size.radius*=k;size.scaleXZ*=k;
      if (!height) {size.scaleY*=(1+k)/2;size.height*=(1+k)/2;}
    }
    // Beside a wall that stands half as tall as the tree, the crown ends at the wall.
    if (size.radius>roof+1 && walls(at[0],at[1],size.radius)>size.height*.42) {
      const k=Math.max(.45,Math.min(1,(roof+1)/size.radius));
      size.radius*=k;size.scaleXZ*=k;
      if (!height) {size.scaleY*=(1+k)/2;size.height*=(1+k)/2;}
    }
    // The outer trees of a wood have the light from the side: they keep their limbs down to the brush.
    const cover=canopy?.cover ?? canopy,rim=canopy && rimAt(cover,x,z,{within:size.radius+1.5,reach:size.radius+6}),outer=canopy && (wooded && atWoodEdge(cover,x,z,size.radius+1.5,size.radius+6) ||
      !managed && !cramped && !(kept?.home(x,z)>0) && rim && closedOn(cover,x,z,size.radius+9)) && wild(x,z,rim || {ox:0,oz:0});
    const tree={piece:'tree',x:at[0],z:at[1],yaw:random()*Math.PI*2,seed:random(),species,finish,...size,source,wooded,cramped,managed,crownX:x,crownZ:z};
    if (ours) tree.ours=true;
    // Where the survey saw boughs lower than such a tree is usually pruned to, they hang there; that it saw none lower says less (few
    // beams come through a closed crown). In competition the lower limbs die back in shade.
    if (size.form==='fir' || size.form==='spruce') {
      // Vary the skirt between trees of one stand. The same pruning
      // height is consumed by the near model and the billboard.
      const usual=size.height*(outer?.02+.05*tree.seed:wooded?.12+.16*tree.seed:managed?.07+.12*tree.seed:.035+.085*tree.seed),base=hang>3.2?Math.min(hang,Math.max(usual,size.height*.2)):hang!=null?usual:crownBase ?? usual;
      tree.limb=Math.min(size.height*.36,base);
    } else if (!CONIFERS.has(size.form) && !PALMS.has(size.form) && size.form!=='saguaro') {
      // (Where the survey looked beneath such a crown and met nothing lower than a man's reach, its limbs hang above that; so do those over a verge.)
      const side=outer && tile.verge?.at(...at),above=outer && (side && side.d-size.radius*.7<side.clear || seen(at[0]+(rim?.ox ?? 0)*size.radius*.6,at[1]+(rim?.oz ?? 0)*size.radius*.6)===0);
      const mast=(lawn || tended) && !outer?clearTrunk({form:size.form,height:size.height,seed:tree.seed,hang,base:source==='photo'?null:crownBase,yard:!grounds && !lawn}):null;
      const usual=mast ?? (outer?Math.max(above?(side && side.d-size.radius*.7<side.clear?1.6+1.2*tree.seed:1.1+.9*tree.seed):0,size.height*(.01+.08*tree.seed)):lawn || hang!=null && !wooded && !cramped && !managed?Math.min(1.9+1.2*tree.seed,size.height*.3):cramped || managed?Math.min(2.2+.8*tree.seed,size.height*.3):
        thorny && (native || sown) && size.height<9?size.height*(.02+.08*tree.seed):wooded && !wet?size.height*(.16+.16*tree.seed):0),
        base=mast ?? (hang!=null?Math.min(Math.max(1.4,hang-.3),Math.max(usual,outer?0:size.height*.19)):outer?Math.min(crownBase ?? Infinity,usual):crownBase ?? usual);
      tree.limb=Math.min(size.height*.43,base);
      // Preserve a measured outline. Otherwise the more exposed banks
      // allow a broader spread than a narrow street planting.
      if (aspect<=1.03 && !cramped) {
        aspect=1.04+tree.seed*(wet?.18:wooded?.12:.08);
        yaw=tree.yaw;
      }
    }
    // Once a stem moves well away from the centre its old outline no longer fits.
    if (openEdge) tree.aspect=1;
    else if (aspect>1.03 && !CONIFERS.has(size.form) && !PALMS.has(size.form) && size.form!=='saguaro' &&
        roof>size.radius*aspect && Math.hypot(x-at[0],z-at[1])<size.radius*.35) {
      tree.aspect=aspect;tree.yaw=yaw+(tree.yaw>Math.PI?Math.PI:0);
    }
    // Two trees of one form side by side are not seen from the same side: they would be twins.
    if (!(tree.aspect>1)) for (let k=0;k<3 && index.some(tree.x,tree.z,(t,d)=>d<18 && t.form===tree.form && Math.cos(t.yaw-tree.yaw)>.6);k++) tree.yaw=(tree.yaw+2.1)%(Math.PI*2);
    if (pit) {tree.pit=Math.atan2(pit.ux,pit.uz);if (lived(...at)) tree.earth=true;}
    trees.push(tree);
    index.add(tree);
  };
  // Does a home stand nearest to a spot in the walk?
  const homes=(tile.buildingPlan?.buildings ?? []).filter(b=>b.b?.box);
  function lived(x,z) {
    let best=24,home=false;
    for (const {kind,b:{box:[w,n,e,s]}} of homes) {const d=Math.max(w-x,0,x-e)+Math.max(n-z,0,z-s);if (d<best) {best=d;home=RESIDENTIAL.has(kind);}}
    return home;
  }
  const marsh=tile.vectors.wetland ?? [],tall=(tile.vectors.nearBuildings ?? tile.vectors.buildings ?? []).filter(b=>b.box && !(b.minHeight>3)),bins=new Map();
  for (const b of tall) for (let j=Math.floor((b.box[1]-9)/32);j<=Math.floor((b.box[3]+9)/32);j++) for (let i=Math.floor((b.box[0]-9)/32);i<=Math.floor((b.box[2]+9)/32);i++) {const k=i*4099+j;if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(b);}
  /** Height of the tallest building within reach of a crown. */
  function walls(x,z,r) {
    let h=0;
    for (const b of bins.get(Math.floor(x/32)*4099+Math.floor(z/32)) ?? []) if (x>b.box[0]-r && x<b.box[2]+r && z>b.box[1]-r && z<b.box[3]+r) h=Math.max(h,b.height ?? (b.area>500?7:4.5));
    return h;
  }
  const built=(tile.vectors.zones?.length ?? 0)>0 || (tile.vectors.buildings?.length ?? 0)>5;
  const zones=(tile.vectors.zones ?? []).map(z=>z.box ?? extentOf(z.outer));
  /** Out of the reach of anyone who plants: no house within a stone's throw, no quarter of a town about. */
  const remote=(x,z)=>!zones.some(b=>x>b[0] && x<b[2] && z>b[1] && z<b[3]) && !tall.some(b=>x>b.box[0]-35 && x<b.box[2]+35 && z>b.box[1]-35 && z<b.box[3]+35);
  const halo=(x,z,r)=>x>bounds[0]-r && x<bounds[2]+r && z>bounds[1]-r && z<bounds[3]+r;

  // LiDAR measures the crown. A nearby mapped species identifies the
  // tree and locates its trunk, even when the crown overhangs the road.
  const mapped=tile.vectors.trees ?? [];
  let stems=null;
  if (measured) for (const tree of mapped) {
    const t=tree[2];
    if (!(t?.taxon || t?.leafType || t?.height || t?.radius || tile.railPlan?.treePits?.has(tree))) continue;
    (stems??=new Near()).add({x:tree[0],z:tree[1],tree});
  }
  const planted=new Set();
  if (measured) for (const c of crowns) if (inside(bounds,c.x,c.z) && lawns.young(c)) push(c.x,c.z,{...c,low:false,radius:Math.max(1,c.radius),wooded:false,young:true,ours:true,most:5.2,reach:1.2});
  else if (!c.low && inside(bounds,c.x,c.z) && !(c.source==='photo' && c.radius<SHRUB)) {
    // Grass running between two surveyed crowns can bridge their masks.
    // On maintained turf keep the opening recorded by the height survey.
    const radius=c.measured && site.lawnAt?.(c.x,c.z)?Math.min(c.radius,c.measured*1.18+.2):c.radius;
    const stem=stems?.nearest(c.x,c.z,Math.min(2.2,radius+.75));
    if (stem && !planted.has(stem.tree) && inside(bounds,stem.x,stem.z)) {
      const t=stem.tree[2],species=speciesOfTaxon(t.taxon,palette),pit=site.transitPit?.(stem.tree);
      const count=trees.length;
      push(stem.x,stem.z,{...c,species,named:Boolean(t.taxon || t.leafType),leafType:t.leafType,
        radius:t.radius ?? radius,measured:t.radius ?? c.measured,height:t.height ?? c.height,source:'mapped',reach:2.5},pit);
      if (trees.length>count) {planted.add(stem.tree);continue;}
    }
    const pit=tile.railPlan?.treePits?.size && c.source==='lidar'?site.transitPit?.(c.x+','+c.z):null;
    push(c.x,c.z,{...c,radius,wooded:!pit && c.solitary<.3,reach:Math.max(1.2,Math.min(6,c.radius*.95)),
      species:pit?.taxon?speciesOfTaxon(pit.taxon,palette):c.species},pit);
  }
  for (const tree of mapped) {
    const [x,z,t]=tree;
    if (planted.has(tree) || !inside(bounds,x,z) || index.some(x,z,(o,d)=>d<2.2)) continue;
    const random=rng(hashPoint(...fixedOf(x,z,tile.origin),5)),near=canopy?.index.nearest(x,z,3);
    push(x,z,{radius:t.radius ?? near?.radius ?? 2.2+random()*1.8,measured:t.radius,leafType:t.leafType,height:t.height ?? null,finish:near?.finish,species:speciesOfTaxon(t.taxon,palette),named:Boolean(t.taxon || t.leafType),
      conifer:/needle/.test(t.leafType ?? '')?1:t.leafType?0:near?.conifer ?? .2,needles:t.leafType?null:near?.needles,source:'mapped',reach:2.5},site.transitPit?.(tree));
  }
  for (const row of tile.vectors.treeRows ?? []) {
    const [w,n,e,s]=extentOf(row);
    if (e<bounds[0] || s<bounds[1] || w>=bounds[2] || n>=bounds[3] || lengthOf(row)<6) continue;
    const species=chooseSpecies(paletteFor(localRegion(tile,...row[0])),{radius:3,conifer:null,random:rng(hashPoint(...fixedOf(row[0][0],row[0][1],tile.origin),21))});
    for (const p of samples(row,7.5)) {
      if (!inside(bounds,p.x,p.z)) continue;
      // A row is a hint: the photo shows where its trees really stand.
      if (canopy && !vegetated(canopy,p.x,p.z,2.5)) continue;
      const near=canopy?.index.nearest(p.x,p.z,4);
      if (near && Math.hypot(near.x-p.x,near.z-p.z)<near.radius) continue;
      if (!index.some(p.x,p.z,(o,d)=>d<3.5)) push(p.x,p.z,{radius:2.4+hash01(...fixedOf(p.x,p.z,tile.origin),3)*1.2,species,source:'row',reach:2});
    }
  }
  if (!measured) for (const c of crowns) {
    if (c.radius<SHRUB && c.source!=='yard' || !halo(c.x,c.z,4)) continue;
    if (index.some(c.x,c.z,(t,d)=>d<(t.radius+c.radius)*.45)) continue;
    push(c.x,c.z,{...c,radius:Math.min(c.radius*(c.solitary>.5?.96:1.1),8.5),wooded:c.solitary<.22,
      reach:Math.max(1.2,Math.min(6,c.radius*.95))});
  }
  // LiDAR splits a broad crown into lobes. A measured lobe the photo shows green that has nowhere to stand (it hangs over a street) and
  // touches the crown of a taller tree beside it is a limb of that tree: its crown reaches over it, as far as its form allows.
  for (const o of orphans) {
    let best=null;
    index.some(o.x,o.z,t=>{
      const d=Math.hypot(t.crownX-o.x,t.crownZ-o.z);
      if (t.source==='lidar' && d<t.radius+o.radius && t.height>=o.height*.7 && (!best || d<best.d)) best={t,d};
      return false;
    });
    if (!best) continue;
    const {t,d}=best,k=Math.min((d+o.radius+t.radius)/2/t.radius,1.4,1.5*t.scaleY/t.scaleXZ);
    if (k>1) {t.radius*=k;t.scaleXZ*=k;}
  }
  if (!canopy && !measured) ordinary(tile,push,index);
  return trees;
}

/** No tree without a measured height may outgrow its place. */
export function ceiling({radius,wooded,cramped,young,roof,biome,pine=false,leader=false}) {
  const tall=pine || biome==='northwest'?1.35:biome==='desert' || biome==='highdesert'?.7:biome==='california' || biome==='texas' || biome==='plains'?.88:1;
  // A pine puts on a metre a year for its first fifteen, and its crown but a third of that.
  if (leader && (cramped || young)) return Math.min(14,4.2+3.1*radius);
  if (cramped) return Math.min(10,3.2+1.3*radius);
  if (young) return Math.min(9,3+1.6*radius);
  if (wooded) return 25*tall;
  // Beside a house: no more than a storey or two above the roof unless the crown is broad.
  return Math.min(roof<12?18:22,(roof<12?4.2:5.5)+2.15*radius)*tall;
}

// 0..1, the age of the stand here: patches about 30 m across with individuals mixed in.
function stand(x,z,random) {
  const u=x/30,v=z/30,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=(p,q)=>hash01(p*30,q*30,57);
  const patch=(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;
  return Math.min(1,patch*.55+random()*.55);
}

/** Global jittered lattice so neighbouring tiles agree. */
export function lattice([w,n,e,s],step,salt,visit,a=null) {
  const [u0,v0]=a?toAnchor(w,n,a):[w,n],[u1,v1]=a?toAnchor(e,s,a):[e,s];
  for (let j=Math.floor(v0/step);j*step<v1;j++) for (let i=Math.floor(u0/step);i*step<u1;i++) {
    const random=rng(hashPoint(i*step,j*step,salt)),[x,z]=(a?fromAnchor:(u,v)=>[u,v])((i+.1+.8*random())*step,(j+.1+.8*random())*step,a);
    if (inside([w,n,e,s],x,z)) visit(x,z,random);
  }
}

function within(polygon,x,z) {
  const [w,n,e,s]=polygon.box ?? [-1e9,-1e9,1e9,1e9];
  if (x<w || x>e || z<n || z>s) return false;
  let odd=false;
  for (const ring of [polygon.outer,...(polygon.holes ?? [])]) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i];
    if ((az>z)!==(bz>z) && x<ax+(z-az)/(bz-az)*(bx-ax)) odd=!odd;
  }
  return odd;
}

function ordinary(tile,push,index) {
  const {vectors:v,bounds}=tile;
  lattice(bounds,5.6,31,(x,z,random)=>{
    const wood=v.woods?.find(p=>within(p,x,z));
    if (!wood || random()<(localRegion(tile,x,z).arid?.7:.1)) return;
    const leaf=wood.leafType ?? '';
    push(x,z,{radius:2+random()*2.4,leafType:leaf,conifer:/needle/.test(leaf)?1:/broad/.test(leaf)?0:null,wooded:true,source:'woods'});
  },anchorOf(tile.origin));
  // Yard trees: one or two per house, fewer in dry country.
  for (const b of v.buildings ?? []) {
    if (!b.box || b.area<50 || b.area>900) continue;
    const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2,reach=Math.max(b.box[2]-b.box[0],b.box[3]-b.box[1])/2;
    const random=rng(hashPoint(...fixedOf(cx,cz,tile.origin),41)),n=random()<(localRegion(tile,cx,cz).arid?.55:.8)?1+(random()<.45?1:0):0;
    for (let i=0;i<n;i++) {
      const a=random()*Math.PI*2,r=reach+3+random()*6,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      if (!index.some(x,z,(t,d)=>d<4)) push(x,z,{radius:1.8+random()*2.4,source:'yard'});
    }
  }
  // Street trees along ordinary residential streets.

  for (const r of v.roads ?? []) {
    if (r.cls!=='residential') continue;
    for (const p of samples(r.points,16)) for (const side of [-1,1]) {
      const x=p.x-p.dz*7.2*side,z=p.z+p.dx*7.2*side;
      if (!inside(bounds,x,z) || localRegion(tile,x,z).arid || hash01(...fixedOf(x,z,tile.origin),43)<.45 || index.some(x,z,(t,d)=>d<7)) continue;
      push(x,z,{radius:2.2+hash01(...fixedOf(x,z,tile.origin),44)*1.6,conifer:0,source:'street',reach:1.5});
    }
  }
}
