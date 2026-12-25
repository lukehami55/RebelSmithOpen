// Plan: shrubs the photo shows, woodland floor, plants round trunks, desert floor and
// ground cover. Beds at buildings and in lots are in plan-beds.js.
import {aridity,localRegion,treeline} from '../../core/region.js';
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {planBuilding,planIslands,planWallFeet} from './plan-beds.js';
import {planMedianBeds} from './plan-medians.js';
import {plantHedges} from './foundation.js';
import {FORM_SIZE,PALMS} from './species.js';
import {SHRUB} from './shrub-size.js';
import {lattice} from './plan-trees.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf} from '../../core/anchor.js';
import {Near} from './near.js';
import {scrubRows} from './scrub.js';
import {atWoodEdge} from './wood-edge.js';
import {mownOf} from '../ground/mown.js';
import {woodsAt} from './woods.js';
import {CLASS} from '../ground/cover.js';

function aboveLine(tile,x,z) {
  const h=tile.rawHeight?.(x,z) ?? tile.region.elevation;
  if (!(h>tile.region.treeline-10)) return false;
  const o=tile.origin;
  return h>=(o?.mPerDegLat?treeline(o.centerLat-z/o.mPerDegLat,o.centerLon+x/o.mPerDegLon):tile.region.treeline);
}

export const COVER={none:0,lawn:1,rough:2,woodland:3,arid:4,crop:5,dry:6};

/** -> [{piece,x,z,yaw,sx,sy,sz,shade}]; bed outlines are added to `beds`. */
export function planPlanting(tile,observations,trees=[],beds=[]) {
  const pieces=[],{site,canopy}=observations;
  const put=(piece,x,z,o={})=>{
    if (piece!=='rock' && tile.region.epa!=null) {
      if (o.species!=='willow' && aboveLine(tile,x,z)) return;
      // Cold basin scrub is not hot-desert cactus country.
      if (piece==='creosote' || piece==='barrel' || piece==='agave') {
        const r=localRegion(tile,x,z);
        if (![14,24,81].includes(r.epa) || r.band!=='lowland') piece=piece==='creosote'?'juniper':'bunchgrass';
      }
    }
    pieces.push({piece,x,z,yaw:0,sx:1,sy:1,sz:1,shade:1,...o});
  };
  const covers=new Set((tile.buildingPlan?.covers ?? []).map(c=>c.id));
  const fronts=new Map((tile.buildingPlan?.frontage ?? []).map(f=>[f.id,f]));
  for (const b of tile.vectors.buildings ?? []) if (!covers.has(b.id) && !(b.minHeight>1)) planBuilding(tile,site,canopy,b,put,beds,fronts.get(b.id) ?? null);
  plantHedges(tile,site,put);
  planIslands(tile,site,observations,put,beds);
  planMedianBeds(tile,observations,put,beds);
  planWallFeet(tile,observations,put);
  trunkFeet(tile,observations,trees,put);
  observedShrubs(tile,observations,put);
  understory(tile,observations,put);
  brushLand(tile,observations,put);
  if (aridity(tile,tile.bounds)!==false || tile.region.biome==='california') desertFloor(tile,observations,put);
  return pieces;
}

/** Above timberline even a broad photo crown can be a low mat of willow. */
function observedShrubs(tile,{site,crowns},put) {
  const [w,n,e,s]=tile.bounds;
  for (const c of crowns) {
    if ((!c.low && c.source!=='photo') || c.x<w || c.x>=e || c.z<n || c.z>=s) continue;
    const alpine=tile.region.epa!=null && aboveLine(tile,c.x,c.z);
    if (!alpine && c.radius>=SHRUB) continue;
    const random=rng(hashPoint(...fixedOf(c.x,c.z,tile.origin),71)),at=site.settle(c.x,c.z,1.2,.6,.5);
    if (!at) continue;
    if (alpine) {
      const radius=Math.min(2.35,c.radius*.85),height=c.height ?? .38+.74*random();
      put('shrub',...at,{species:'willow',yaw:random()*6.28,sx:radius,sz:radius*.84,
        sy:height/FORM_SIZE.shrub[0],shade:.83+.2*random()});
      continue;
    }
    const {arid}=localRegion(tile,...at);
    const piece=arid?(c.height || random()<.8?'creosote':'bunchgrass'):c.low?'shrub':random()<.2?'boxwood':'shrub',k=Math.min(1.5,c.radius)*(piece==='boxwood'?1.4:1)*(.9+.2*random());
    const aspect=c.low?c.aspect ?? 1:1;
    put(piece,at[0],at[1],{yaw:c.low?c.yaw ?? 0:random()*6.28,sx:k*aspect,sy:c.height?c.height/FORM_SIZE[piece][0]:k*((c.low || arid?.32:.85)+.3*random()),sz:k/aspect});
  }
}

// A narrow planted strip can continue beyond the fronds. Require green
// textured ground outside the crown as well as uninterrupted clearance.
// Never infer a bed from the palm itself or from a shadow on the walk.
function palmGrass(tile,site,{grid,seg,layers},tree,random,put) {
  const first=random()*Math.PI*2;
  for (let i=0;i<8;i++) {
    const angle=first+i*Math.PI/4,dx=Math.cos(angle),dz=Math.sin(angle);
    let open=true;
    for (let j=0;j<3;j++) {
      const d=.84+j*.76,x=tree.x+dx*d,z=tree.z+dz*d,k=grid.index(x,z);
      if (k<0 || !layers.valid[k] || seg.vegMean[k]<seg.floor || layers.luma[k]<.5*seg.lawn ||
          j>0 && (seg.mask[k] || seg.rough[k]<.07) || tile.surfaceAt(x,z)!=='ground' || !site.free(x,z,.5,.75)) {
        open=false;break;
      }
    }
    if (!open) continue;
    for (let j=0;j<3;j++) {
      const d=.84+j*.76,scale=.54+.2*random();
      put('bunchgrass',tree.x+dx*d,tree.z+dz*d,{yaw:random()*6.28,sx:scale,sy:scale*(j===1?.82:.62),sz:scale,shade:.85});
    }
    return true;
  }
  return false;
}

// Ferns want rain and shade: the East, and the wet side of the Northwest. West of the prairies' edge grass takes their place.
const ferny=({lon,biome})=>!(lon<-97.5) || biome==='northwest';
// The wet side of the Northwest: brush that keeps its leaves (salal, sword fern, holly-grape) covers the ground of every wood and bank.
const rainy=({biome,band})=>biome==='northwest' && band!=='alpine' && band!=='subalpine';
// Where mesquite makes up the woods they are thorn brush, closed from the ground to their low crowns.
const thorny=region=>woodsAt(region.lat,region.lon)?.thorn>.4;
/** 0..1, slow over the ground: patches of a dozen metres, fixed on the Earth. */
function patches(tile,x,z,size,salt) {
  const [a,b]=fixedOf(x,z,tile.origin),u=a/size,v=b/size,i=Math.floor(u),j=Math.floor(v),h=(p,q)=>hashPoint(p,q,salt)/4294967296,s=t=>t*t*(3-2*t),p=s(u-i),q=s(v-j);
  return (h(i,j)*(1-p)+h(i+1,j)*p)*(1-q)+(h(i,j+1)*(1-p)+h(i+1,j+1)*p)*q;
}
// Sizes as they grow: many small, a few half as big again.
const grown=random=>.55+.85*random()**1.35+(random()<.12?.3:0);

/** Tufts and small plants round the feet of trees nobody mows under. */
function trunkFeet(tile,{site,canopy},trees,put) {
  const dry=aridity(tile,tile.bounds);
  if (dry===true) return;
  const ferns=ferny(tile.region);
  let strips=0;
  for (const t of trees) {
    if (t.pit!=null || dry===null && localRegion(tile,t.x,t.z).arid) continue;
    const random=rng(hashPoint(...fixedOf(t.x,t.z,tile.origin),73)),wild=t.wooded || !t.managed;
    if (!wild && t.cramped && PALMS.has(t.form) && canopy && tile.surfaceAt && strips<8 &&
        palmGrass(tile,site,canopy,t,random,put)) {strips++;continue;}
    const n=wild?1+Math.floor(random()*3.4):t.managed && random()<.16?1:0,foot=.3+t.height*.016;
    for (let k=0;k<n;k++) {
      const a=random()*6.28,r=foot+.15+random()*.55,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
      if (!site.free(x,z,.5,.8)) continue;
      const deep=canopy && canopy.grid.index(x,z)>=0 && canopy.depth[canopy.grid.index(x,z)]>5;
      const piece=!wild?'flowers':deep?(random()<.7 && ferns?'fern':'bunchgrass'):weighted(random,[['bunchgrass',6],[ferns?'fern':'bunchgrass',2],['flowers',.5]]),s=.34+.34*random();
      put(piece,x,z,{yaw:random()*6.28,sx:s*1.1,sy:s*(.8+.5*random()),sz:s*1.1,shade:piece==='bunchgrass'?.5:.95});
    }
  }
}

function understory(tile,{site,canopy},put) {
  const dry=aridity(tile,tile.bounds),ferns=ferny(tile.region);
  if (!canopy || dry===true) return;
  const water=tile.vectors.water?.length || tile.vectors.streams?.length,rain=rainy(tile.region),thorn=thorny(tile.region);
  lattice(tile.bounds,2.7,81,(x,z,random)=>{
    const k=canopy.grid.index(x,z);
    if (k<0 || site.cutAt?.(x,z) || dry===null && localRegion(tile,x,z).arid) return;
    if (!canopy.wood[k]) {
      // Tufts reach the unmanaged bank, never the ramp or a walking path.
      if (rain && canopy.seg.vegMean[k]>.06 && canopy.seg.rough[k]>.045 && random()<.7 && !site.lawnAt?.(x,z) && !site.cropAt(x,z) && site.roofAt(x,z)>9 && (site.bankAt(x,z) || nearWood(canopy,k)) && site.free(x,z,.8,1.3)) {
        const piece=weighted(random,[['fern',3],['shrub',3],['bramble',3],['whips',1]]),h=grown(random)*(piece==='shrub'?.8:1);
        put(piece,x,z,{yaw:random()*6.28,sx:h,sy:h*(.7+.5*random()),sz:h,shade:.85,green:piece==='shrub' || piece==='fern'});
        return;
      }
      if (water && canopy.seg.vegMean[k]>.1 && canopy.seg.rough[k]>.04 && random()<.44 &&
          site.bankAt(x,z) && !site.cropAt(x,z) && site.free(x,z,.65,1.2)) {
        const h=.38+random()*.58;
        put(random()<.8 || !ferns?'bunchgrass':'fern',x,z,{yaw:random()*6.28,sx:h,sy:h,sz:h,shade:.78});
      }
      return;
    }
    const edge=canopy.depth[k]<3.2;
    if (random()>(thorn?.6:rain?.42:.13) || site.lawnAt?.(x,z) || !site.free(x,z,.8,1.4)) return;
    const piece=random()<.05?'deadfall':weighted(random,thorn?[['thornbrush',8],['bunchgrass',1.2],['yucca',.15]]:rain?[['fern',6],['shrub',4],['bramble',1],['whips',.8]]:[[ferns?'fern':'bunchgrass',5],['sapling',1.4],['whips',1.2],['shrub',1.6]]);
    const size=.7+.6*random();
    put(piece,x,z,{yaw:random()*6.28,sx:size,sy:size*(.8+.4*random()),sz:size,shade:edge?1:.86,...(rain?{green:piece==='fern' || piece==='shrub'}:{wild:piece==='shrub'})});
  },anchorOf(tile.origin));
  woodEdge(tile,{site,canopy},dry,put);
}

// The edge of a wood is closed to the ground: where light comes in from the side, brush, brambles and young trees fill the space under
// the outer crowns. One row of it along the whole edge, and only where nobody mows up to the trunks: the woods behind it need none.
function woodEdge(tile,{site,canopy},dry,put) {
  const mown=mownOf(tile.vectors,tile.bounds);
  lattice(tile.bounds,1.75,85,(x,z,random)=>{
    // Closed here, open a few steps on: what stands along a wood came up in patches, each of its own kind.
    const patch=patches(tile,x,z,11,227);
    if (!atWoodEdge(canopy,x,z) || random()>.5+.75*patches(tile,x,z,5,229)) return;
    // On kept ground a clump of yard trees is mown to the trunks; a wood that goes on behind the garden still has its brush.
    if (mown?.(x,z)>0 && (site.roofAt(x,z)<15 || !atWoodEdge(canopy,x,z,2.2,19))) return;
    if (site.cutAt?.(x,z) || site.lawnAt?.(x,z) || site.cropAt(x,z) || site.roofAt(x,z)<9 || dry===null && localRegion(tile,x,z).arid || !site.free(x,z,1,1.6)) return;
    const piece=random()<.035?'deadfall':weighted(random,thorny(tile.region)?[['thornbrush',8],['bunchgrass',1]]:[['thicket',1.5+4*patch],['bramble',patch<.42?5:.8],['whips',1+(patch>.6?3:0)],['sapling',1.8],['shrub',1.6],['bunchgrass',.8]]),size=grown(random);
    put(piece,x,z,{yaw:random()*6.28,sx:size*(.85+.3*random()),sy:size*(.75+.5*random()),sz:size,shade:.88+.16*random(),...(piece!=='shrub'?{}:rainy(tile.region)?{green:true}:{wild:true})});
  },anchorOf(tile.origin));
}

// Shrubland of the land cover where it is not desert: thorn scrub, young growth on cut-over ground. Low, dense and closed to the ground, as
// high as brush stands thereabouts (woods.js); grass shows only in the openings the photograph has.
const LANES=3.1;
function brushLand(tile,{site,canopy,crowns},put) {
  const {region}=tile;
  if (!tile.scrub || !canopy || aridity(tile,tile.bounds)===true || region.biome==='california') return;
  const [w,n,e,s]=tile.bounds;
  let any=false;
  for (let x=w+8;x<e && !any;x+=16) for (let z=n+8;z<s && !any;z+=16) any=tile.scrub(x,z);
  if (!any) return;
  const tall=Math.max(1.3,Math.min(3.6,(woodsAt(region.lat,region.lon)?.brush || 1.6)*1.25)),dry=region.biome==='texas' || region.lon<-98,mown=mownOf(tile.vectors,tile.bounds),near=new Near(crowns.filter(c=>c.radius>1.2));
  lattice(tile.bounds,LANES,97,(x,z,random)=>{
    if (!tile.scrub(x,z) || mown?.(x,z)>-.5) return;
    const k=canopy.grid.index(x,z);
    if (k<0 || !canopy.layers.valid[k]) return;
    const {seg}=canopy,brushy=seg.mask[k] || canopy.wood[k]?1:Math.max(0,Math.min(1,(seg.rough[k]-.03)*18))*Math.max(.25,Math.min(1,seg.vegMean[k]*7));
    if (random()>.06+.86*brushy || site.cropAt(x,z) || site.lawnAt?.(x,z) || site.cutAt?.(x,z) || site.roofAt(x,z)<8 || !site.free(x,z,1,1.5) || dry && localRegion(tile,x,z).arid) return;
    // Under a tree's own crown it stays low.
    const under=near.some(x,z,(c,d)=>d<c.radius*.55),size=grown(random)*(under?.6:1);
    const piece=weighted(random,dry?[['thornbrush',7],['bunchgrass',1.6],['whips',.6],['yucca',.15]]:[['thicket',4],['whips',2.4],['bramble',2.4],['sapling',2],['bunchgrass',1]]);
    const h=piece==='thornbrush' || piece==='thicket'?tall/2.55*(.62+.6*random()):1;
    put(piece,x,z,{yaw:random()*6.28,sx:size*1.05,sy:h*Math.sqrt(size),sz:size*(.85+.3*random()),shade:.84+.22*random()});
  },anchorOf(tile.origin));
}

export function desertPlant({epa,paletteCode=epa,elevation}) {
  if (epa!==paletteCode) return null;
  if (epa===81 && elevation<1250) return 'saguaro';
  if (epa===14 && elevation>=600 && elevation<=1850) return 'joshua';
  return null;
}

function desertFloor(tile,{site,canopy,crowns},put) {
  const zoned=(tile.vectors.zones ?? []).length>0,mown=mownOf(tile.vectors,tile.bounds,true);
  if (canopy) {
    const near=new Near(crowns),[w,n,e,s]=tile.bounds;
    for (const {x,z} of scrubRows(canopy)) {
      if (x<w || x>=e || z<n || z>=s || site.cropAt(x,z) || site.cutAt?.(x,z) ||
          near.some(x,z,(c,d)=>d<c.radius+.45) || !site.free(x,z,.55,.85)) continue;
      const random=rng(hashPoint(...fixedOf(x,z,tile.origin),94)),r=.32+.24*random();
      if (!localRegion(tile,x,z).arid) continue;
      put('creosote',x,z,{sx:r,sy:r*.78,sz:r,yaw:random()*6.28});
      near.add({x,z,radius:r});
    }
  }
  lattice(tile.bounds,3.6,91,(x,z,random)=>{
    let p=zoned?.035:.16;
    const open=mown && mown(x,z)<-1;
    if (canopy) {
      const k=canopy.grid.index(x,z);
      // Greener ground in the photo carries more brush; graded lots carry none.
      if (k<0 || !canopy.layers.valid[k] || canopy.seg.mask[k] || site.cropAt(x,z)) return;
      const green=canopy.seg.vegMean[k];
      if (!open && green<.015 && canopy.seg.rough[k]<.035) return;
      // Dry washes collect plants where both the terrain and vegetation
      // support them. The open soil either side stays substantially bare.
      const h=tile.rawHeight;
      const wash=h && green>.04 && (h(x-6,z)+h(x+6,z)+h(x,z-6)+h(x,z+6))*.25-h(x,z)>.21;
      p*=Math.max(.08,Math.min(1.6,green*10))*(wash?2.8:1);
      // Open slopes nobody keeps carry brush over bare soil and straw, some of it grey the year round (chaparral, sage, greasewood), and
      // the more the greener they show from the air.
      if (open) p=Math.max(p,Math.min(.5,Math.max(.32,green*3)));
    }
    if (random()>p || site.cutAt?.(x,z) || site.kindAt(x,z)!==0 || !site.free(x,z,1,1.5)) return;
    const r=localRegion(tile,x,z);
    if (!(r.arid || r.biome==='california' && open) || r.band==='alpine') return;
    const special=zoned?null:desertPlant(r);
    if (open && ![14,24,81].includes(r.epa)) {
      const piece=weighted(random,[['juniper',30],['thicket',13],['bunchgrass',12],['rock',r.arid?9:4],['yucca',r.arid?3:1]]),k=piece==='thicket'?.4+.4*random():.55+.75*random();
      put(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(piece==='juniper'?1.5+.9*random():.8+.4*random()),sz:k});
      return;
    }
    const piece=weighted(random,[['creosote',34],['bunchgrass',16],['rock',14],['agave',5],['barrel',5],['yucca',4],...(special?[[special,3]]:[])]),k=.6+.7*random();
    put(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.8+.4*random()),sz:k});
  },anchorOf(tile.origin));
}

/** 1 m ground-cover classes over the tile bounds for the grass system: see COVER. */
export function planCover(tile,{site,canopy}) {
  const [w,n,e,s]=tile.bounds,side=e-w,data=new Uint8Array(side*(s-n)),dry=aridity(tile,tile.bounds),mown=dry===true?null:mownOf(tile.vectors,tile.bounds);
  const managed=(tile.vectors.zones?.length ?? 0)>0 || (tile.vectors.buildings?.length ?? 0)>5;
  for (let j=0,k=0;j<s-n;j++) for (let i=0;i<side;i++,k++) {
    const x=w+i+.5,z=n+j+.5;
    if (!site.free(x,z,.15,.15) || aboveLine(tile,x,z)) continue;
    const arid=dry ?? localRegion(tile,x,z).arid;
    if (site.cropAt(x,z)) {data[k]=COVER.crop;continue;}
    if (!canopy) {data[k]=arid?COVER.arid:mown?mown(x,z)>0?COVER.lawn:COVER.rough:managed || site.roofAt(x,z)<16?COVER.lawn:COVER.rough;continue;}
    const q=canopy.grid.index(x,z);
    if (q<0) continue;
    const veg=canopy.seg.vegMean[q],rough=canopy.seg.rough[q];
    if (site.lawnAt?.(x,z)) data[k]=COVER.lawn;
    else if (canopy.wood[q]) data[k]=COVER.woodland;
    // Dry country is lawn only where the ground itself reads as watered turf: a green hill there is brush over bare soil and straw.
    else if (arid) {
      const c=tile.coverAt?.(x,z);
      data[k]=veg>canopy.seg.floor && (c===undefined || c===CLASS.lawn)?COVER.lawn:c===CLASS.dry || c===CLASS.rough?COVER.dry:COVER.arid;
    }
    // Unmown: open country nobody keeps, uneven vegetation away from houses, or the margin of a wood.
    else data[k]=mown && mown(x,z)<=0 && tile.coverAt?.(x,z)!==CLASS.lawn || nearWood(canopy,q) || (!canopy.seg.mask[q] && rough>.052 && veg>canopy.seg.floor && site.roofAt(x,z)>14) || (!managed && rough>.034)?COVER.rough:COVER.lawn;
  }
  return {bounds:[w,n,e,s],step:1,side,data};
}

function nearWood({grid,wood},q) {
  const i=q%grid.width,j=(q-i)/grid.width;
  for (const [a,b] of [[4,0],[-4,0],[0,4],[0,-4]]) {
    const x=i+a,y=j+b;
    if (x>=0 && y>=0 && x<grid.width && y<grid.height && wood[y*grid.width+x]) return true;
  }
  return false;
}
