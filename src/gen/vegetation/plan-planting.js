// Plan: shrubs the photo shows, woodland floor, plants round trunks, desert floor and
// ground cover. Beds at buildings and in lots are in plan-beds.js.
import {aridity,localRegion,treeline} from '../../core/region.js';
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {footOf,planBuilding,planIslands,planSignBeds,planWallFeet} from './plan-beds.js';
import {planMedianBeds} from './plan-medians.js';
import {mild,plantHedges} from './foundation.js';
import {FORM_SIZE,PALMS} from './species.js';
import {SHRUB} from './shrub-size.js';
import {lattice} from './plan-trees.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf} from '../../core/anchor.js';
import {Near} from './near.js';
import {scrubRows} from './scrub.js';
import {atWoodEdge,beamsAt,brushSeen,closedOn,overgrown,rimAt} from './wood-edge.js';
import {mownOf} from '../ground/mown.js';
import {keptOf} from './kept.js';
import {viewsOf} from './views.js';
import {woodsAt} from './woods.js';
import {CLASS,wander} from '../ground/cover.js';

function aboveLine(tile,x,z) {
  const h=tile.rawHeight?.(x,z) ?? tile.region.elevation;
  if (!(h>tile.region.treeline-10)) return false;
  const o=tile.origin;
  return h>=(o?.mPerDegLat?treeline(o.centerLat-z/o.mPerDegLat,o.centerLon+x/o.mPerDegLon):tile.region.treeline);
}

export const COVER={none:0,lawn:1,rough:2,woodland:3,arid:4,crop:5,dry:6};

// What the mower takes with the grass.
const CUT=new Set(['bunchgrass','seedgrass','yucca','sagebrush','fern','goldenrod','lace','chicory','daisies','thornbrush','bramble','palmetto']);

/** -> [{piece,x,z,yaw,sx,sy,sz,shade}]; bed outlines are added to `beds`. yards: the pieces that stand free in front yards (front-yard.js). */
export function planPlanting(tile,observations,trees=[],beds=[],yards=[]) {
  const pieces=[],{site,canopy}=observations;
  const put=(piece,x,z,o={})=>{
    if (piece!=='rock' && tile.region.epa!=null) {
      if (o.species!=='willow' && aboveLine(tile,x,z)) return;
      // Cold basin scrub is not hot-desert cactus country.
      if (piece==='creosote' || piece==='barrel' || piece==='agave') {
        const r=localRegion(tile,x,z);
        if (![14,24,81].includes(r.epa) || r.band!=='lowland') piece=piece==='creosote'?r.lon<-102?'sagebrush':'shrub':'bunchgrass';
      }
    }
    // Nothing stands alone in the strip that is mown beside a country road (ground/verge.js); its line wanders as cover.js draws it.
    const strip=CUT.has(piece)?tile.verge?.at(x,z):null;
    if (strip?.keep>0) {
      const at=fixedOf(x,z,tile.origin),d=strip.d+wander(...at);
      // Where only a thicket keeps the mower away the grass is one closed stand to the hip: of the stalks over it one in four.
      if (d<strip.mow+.4 || !o.foot && d<strip.usual+.4 && hashPoint(...at,307)/2**32>.25) return;
    }
    // Before a window nothing rises over its sill: what still looks itself is clipped to it, the rest is not planted.
    const [H,R]=FORM_SIZE[piece] ?? [0,0],tall=H*(o.sy ?? 1),sill=tall>.3?site.sill?.(x,z,R*((o.sx ?? 1)+(o.sz ?? 1))*.4) ?? Infinity:Infinity;
    if (tall>sill+.1) {if (sill<Math.max(.3,tall*.45)) return;o={...o,sy:sill/H};}
    pieces.push({piece,x,z,yaw:0,sx:1,sy:1,sz:1,shade:1,...o});
  };
  const covers=new Set((tile.buildingPlan?.covers ?? []).map(c=>c.id));
  const fronts=new Map((tile.buildingPlan?.frontage ?? []).map(f=>[f.id,f]));
  const metAt=footOf(tile,observations);
  for (const b of tile.vectors.buildings ?? []) if (!covers.has(b.id) && !(b.minHeight>1)) planBuilding(tile,site,canopy,b,put,beds,fronts.get(b.id) ?? null,metAt);
  plantHedges(tile,site,put);
  for (const p of yards) put(...p);
  planIslands(tile,site,observations,put,beds);
  planSignBeds(tile,site,put,beds);
  planMedianBeds(tile,observations,put,beds);
  planWallFeet(tile,observations,put);
  trunkFeet(tile,observations,trees,put);
  observedShrubs(tile,observations,put);
  understory(tile,observations,put);
  brushLand(tile,observations,put);
  steepBanks(tile,observations,put);
  meadow(tile,observations,put);
  wayside(tile,observations,put);
  fenceRow(tile,observations,put);
  thickets(tile,observations,pieces,put);
  if (aridity(tile,tile.bounds)!==false || tile.region.biome==='california') desertFloor(tile,observations,put);
  // Where the grass at the foot of a thicket stands to the hip (ground-marks.js, markFoot) no single tuft stands out of it.
  const foot=pieces.filter(p=>p.foot),near=foot.length && new Near(foot);
  return near?pieces.filter(p=>!/^(seedgrass|bunchgrass)$/.test(p.piece) || !near.some(p.x,p.z,(q,d)=>d<3.2)):pieces;
}

// Bushes that stand free in a yard, by climate; the wild ones of open country.
const YARD={cold:[['shrub',3],['lilac',2],['burningbush',2.4],['forsythia',2],['hydrangea',1.6],['yew',2],['rhododendron',1],['privet',1.4],['rose',.8]],
  warm:[['azalea',3],['holly',2.4],['privet',3],['hydrangea',1.2],['rose',1],['shrub',2],['spirea',.8]],
  west:[['privet',4],['rose',1.4],['shrub',2],['holly',1.2],['rhododendron',.6]],wet:[['rhododendron',4],['privet',2.4],['shrub',2],['azalea',1.6],['hydrangea',1.2],['lilac',.6]],
  wild:[['shrub',5],['thicket',2],['sumac',1.2],['bramble',1.2],['privet',.6]],brush:[['thornbrush',6],['shrub',1.4],['sagebrush',1]]};
const yardOf=r=>r.biome==='northwest'?YARD.wet:r.biome==='california'?YARD.west:mild(r) || r.biome==='florida' || r.biome==='hawaii'?YARD.warm:YARD.cold;

/** Under a window a bush is clipped below the sill: what stands tall and loose elsewhere is of these kinds there. */
const SILL=.95,LOOSE=new Set(['shrub','lilac','burningbush','forsythia','rhododendron','privet']);
/** Above timberline even a broad photo crown can be a low mat of willow. */
function observedShrubs(tile,observations,put) {
  const {site,crowns}=observations,[w,n,e,s]=tile.bounds,lawns=keptOf(tile,observations);
  for (const c of crowns) {
    if ((!c.low && c.source!=='photo') || c.x<w || c.x>=e || c.z<n || c.z>=s) continue;
    const alpine=tile.region.epa!=null && aboveLine(tile,c.x,c.z);
    if (!alpine && (c.radius>=SHRUB || lawns.young(c))) continue;
    const random=rng(hashPoint(...fixedOf(c.x,c.z,tile.origin),71)),at=site.settle(c.x,c.z,1.2,.6,.5);
    if (!at) continue;
    if (alpine) {
      const radius=Math.min(2.35,c.radius*.85),height=c.height ?? .38+.74*random();
      put('shrub',...at,{species:'willow',yaw:random()*6.28,sx:radius,sz:radius*.84,
        sy:height/FORM_SIZE.shrub[0],shade:.83+.2*random()});
      continue;
    }
    const r=localRegion(tile,...at),wild=site.roofAt(...at)>15 && !lawns.at(...at),clipped=!r.arid && site.roofAt(...at)<3.2;
    let piece=r.arid?(c.height || random()<.8?'creosote':'bunchgrass'):weighted(random,wild?thorny(r)?YARD.brush:YARD.wild:yardOf(r));
    if (clipped && LOOSE.has(piece)) piece=mild(r)?'holly':'yew';
    const [H,R]=FORM_SIZE[piece];
    // As wide as it was seen, and as high as its kind stands at that width where nobody measured it.
    const k=Math.min(1.5,c.radius)/R*(.9+.2*random()),aspect=c.low?c.aspect ?? 1:1;
    put(piece,at[0],at[1],{yaw:c.low?c.yaw ?? 0:random()*6.28,sx:k*aspect,sy:Math.min(clipped?SILL/H:9,c.height?c.height/H:Math.min(2.6/H,k**.7*((c.low || r.arid?.5:.85)+.3*random()))),sz:k/aspect,...(wild?{wild:piece==='shrub'}:{})});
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
// Saw palmetto closes the ground of the pine woods and hammocks of Florida and the coast beside it.
const sawy=({biome,lat,lon})=>biome==='florida' || biome==='southeast' && lat<31.6 && lon>-84.5;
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
  const ferns=ferny(tile.region),mown=mownOf(tile.vectors,tile.bounds);
  let strips=0;
  for (const t of trees) {
    if (t.pit!=null || dry===null && localRegion(tile,t.x,t.z).arid) continue;
    const random=rng(hashPoint(...fixedOf(t.x,t.z,tile.origin),73)),wild=t.wooded || !t.managed,kept=mown?.(t.x,t.z)>0;
    if (!wild && t.cramped && PALMS.has(t.form) && canopy && tile.surfaceAt && strips<8 &&
        palmGrass(tile,site,canopy,t,random,put)) {strips++;continue;}
    const n=wild?1+Math.floor(random()*3.4):t.managed && random()<.16?1:0,foot=.3+t.height*.016;
    for (let k=0;k<n;k++) {
      const a=random()*6.28,r=foot+.15+random()*.55,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
      if (!site.free(x,z,.5,.8)) continue;
      const deep=canopy && canopy.grid.index(x,z)>=0 && canopy.depth[canopy.grid.index(x,z)]>5;
      const piece=!wild?'flowers':deep?(random()<.7 && ferns?'fern':'bunchgrass'):weighted(random,kept?[['bunchgrass',4],['seedgrass',2],['daisies',.3]]:[['bunchgrass',5],['seedgrass',2],[ferns?'fern':'bunchgrass',2],['daisies',.5]]),s=(.34+.34*random())*(kept && !deep?.62:1);
      put(piece,x,z,{yaw:random()*6.28,sx:s*1.1,sy:s*(.8+.5*random()),sz:s*1.1,shade:piece==='bunchgrass'?.5:.95});
    }
  }
}

function understory(tile,{site,canopy},put) {
  const dry=aridity(tile,tile.bounds),ferns=ferny(tile.region);
  if (!canopy || dry===true) return;
  const lawns=keptOf(tile,{site,canopy});
  const water=tile.vectors.water?.length || tile.vectors.streams?.length,rain=rainy(tile.region),thorn=thorny(tile.region),saw=sawy(tile.region),mown=mownOf(tile.vectors,tile.bounds);
  lattice(tile.bounds,2.7,81,(x,z,random)=>{
    const k=canopy.grid.index(x,z);
    if (k<0 || site.cutAt?.(x,z) || dry===null && localRegion(tile,x,z).arid) return;
    if (!canopy.wood[k]) {
      // Tufts reach the unmanaged bank, never the ramp or a walking path.
      if (rain && canopy.seg.vegMean[k]>.06 && canopy.seg.rough[k]>.045 && random()<.7 && !site.lawnAt?.(x,z) && !site.cropAt(x,z) && site.roofAt(x,z)>9 && (site.bankAt(x,z) || nearWood(canopy,k)) && site.free(x,z,.8,1.3)) {
        const piece=weighted(random,[['fern',3],['privet',2],['shrub',1],['bramble',3],['whips',1]]),h=grown(random)*(piece==='shrub'?.8:1);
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
    if (random()>(thorn?.6:rain?.42:saw?.3:.13) || site.lawnAt?.(x,z) || mown?.(x,z)>0 && site.roofAt(x,z)<14 || lawns.at(x,z) || !site.free(x,z,.8,1.4)) return;
    const piece=random()<.05?'deadfall':weighted(random,thorn?[['thornbrush',8],['bunchgrass',1.2],['yucca',.15]]:rain?[['fern',6],['privet',3],['shrub',1],['bramble',1],['whips',.8]]:saw?[['palmetto',9],['fern',2],['privet',1],['sapling',1],['greenbrier',1]]:[[ferns?'fern':'bunchgrass',5],['sapling',1.4],['whips',1.2],['shrub',1.6],['greenbrier',.6]]);
    const size=.7+.6*random();
    put(piece,x,z,{yaw:random()*6.28,sx:size,sy:size*(.8+.4*random()),sz:size,shade:edge?1:.86,...(rain?{green:piece==='fern' || piece==='shrub'}:{wild:piece==='shrub'})});
  },anchorOf(tile.origin));
  woodEdge(tile,{site,canopy},dry,put);
}

// Where the laser met brush, brush stands: the thicket on a road bank, the hedge birds have sown along a fence, young growth before a wood. It is
// closed from the grass up, as high as it was measured, with single shoots over it, and ends where the beams reach the ground. (In twenty-nine
// photographs of country roads from Maine to Washington 23 of the 28 sides with trees were closed so, and beside open fields the laser met none.)
// Only its face is ever seen: two rows of stems, a third standing over them, and behind those a few wide dark bodies that let no light through.
const MET=.06,OPEN=.08,ROUND=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]),ROWS=[1.5,3,4.8],LOW=1.2,GAPS=[1.75,2.1,2.8,4.4],SEEN=32;
function thickets(tile,{site,canopy,crowns,sprung=[]},placed,put) {
  const {region}=tile,cells=tile.lidar?.vehicles;
  if (!cells?.high || aridity(tile,tile.bounds)===true) return;
  const beams=beamsAt(cells),seen=brushSeen(cells),kinds=edgeKinds(region),mown=mownOf(tile.vectors,tile.bounds),looked=viewsOf(tile.vectors,tile.bounds),high=region.lon<-102 && !rainy(region),dull=random=>{const v=.72+.18*random();return [v*1.03,v*.98,v*.9];};
  const near=new Near(placed.filter(p=>FORM_SIZE[p.piece]?.[0]>=1.2).map(p=>({x:p.x,z:p.z,r:FORM_SIZE[p.piece][1]*p.sx*.7}))),trees=new Near(crowns.filter(c=>!c.low)),young=new Near(sprung);
  const tall=thorny(region)?[['thornbrush',1]]:region.biome==='california'?[['privet',3],['thicket',2]]:high?[['thicket',3],['whips',2],['shrub',1]]:rainy(region)?[['redshoots',2],['mantle',2],['whips',1]]:[['mantle',3],['redshoots',2],['whips',2.4],['thicket',2],['vine',.5]];
  const middling=thorny(region)?[['thornbrush',1]]:region.biome==='california'?[['privet',3],['sagebrush',1]]:high?[['shrub',3],['thicket',2],['whips',1]]:rainy(region)?[['bramble',4],['thicket',2],['privet',1]]:[['thicket',5],['whips',1.5],['sumac',.8],['sapling',1],['shrub',1.4],['greenbrier',.8]];
  const foot=high?[['bunchgrass',2],['sagebrush',1]]:[['goldenrod',3],['chicory',.6]];
  // Far from any road it is a colour on a slope: wider pieces, and nothing behind the face.
  const about=new Set(),cell=(x,z)=>Math.floor(x/SEEN)*8192+Math.floor(z/SEEN);
  for (const e of tile.network?.edges ?? []) if (!e.foot) for (let i=1;i<(e.points?.length ?? 0);i++) {
    const [ax,az]=e.points[i-1],[bx,bz]=e.points[i],n=Math.ceil(Math.hypot(bx-ax,bz-az)/SEEN) || 1;
    for (let k=0;k<=n;k++) for (let a=-1;a<2;a++) for (let b=-1;b<2;b++) about.add(cell(ax+(bx-ax)*k/n+a*SEEN,az+(bz-az)*k/n+b*SEEN));
  }
  /** Metres high the brush stands at a point; 0 where there is none, null where nobody knows. */
  const brush=(x,z)=>{
    const met=beams(x,z,1),sapling=young.nearest(x,z,5);
    if (sapling && Math.hypot(sapling.x-x,sapling.z-z)<sapling.radius) return sapling.height;
    if (!met) return null;
    if (!(met.brush/(met.bare+met.brush || 1)>=MET) || !(seen(x,z)>.3)) return 0;
    // Beneath a tree the floor of a wood, its edge or a yard is planted by others.
    return met.high>.3 || met.high>.1 && trees.some(x,z,(c,d)=>d<c.radius*.9)?null:Math.max(1.2,met.mass || 2);
  };
  const open=(x,z)=>{const q=beams(x,z,1);return q && q.brush+q.high<OPEN && !young.some(x,z,(c,d)=>d<c.radius);};
  lattice(tile.bounds,1.15,89,(x,z,random)=>{
    const h=brush(x,z);
    if (h===null || mown?.home(x,z)>0 || mown?.town(x,z)>.4 && site.roofAt(x,z)<20 || looked(x,z) || site.lawnAt?.(x,z) || site.cropAt(x,z) || site.cutAt?.(x,z) || site.roofAt(x,z)<8 || tile.rock?.bare(x,z)>.3) return;
    const side=tile.verge?.at(x,z),roll=random(),close=about.has(cell(x,z));
    if (!h) {
      // At the foot of it weeds stand uncut to the hip, in grass as high (its blades: ground-marks.js, markFoot).
      if (roll>.08 || !close || !ROUND.some(([a,b])=>brush(x+a*1.7,z+b*1.7)>0) || side && side.d<side.wide+.3 || !site.free(x,z,.4,1)) return;
      const up=.8+.55*random();
      put(weighted(random,foot),x,z,{yaw:random()*6.28,sx:up*1.25,sy:up*(.85+.4*random()),sz:up*1.25,shade:.74+.2*random()});
      return;
    }
    let row=ROWS.findIndex(r=>ROUND.some(([a,b])=>open(x+a*r,z+b*r)));
    if (row<0) row=3;
    if (row===3 && !close) return;
    const low=!row && roll<.36,body=row>1 && !(row===2 && roll<.35),piece=low?weighted(random,kinds.skirt(patches(tile,x,z,9,293),false)):body && !thorny(region)?'thicket':weighted(random,h>3.6?tall:middling),[H,R]=FORM_SIZE[piece];
    // The mass runs at the height most beams met, the back of it over the front; one in six is a shoot that stands out over it.
    const up=low?Math.min(h*.8/H,.7+.6*random()):Math.min(piece==='sapling'?1.1:9,h/H*(body?.8+.25*random():.66+.34*random()+(random()<.17?.35:0))),full=low?up:body?(row>2?1.8:1.4)+.4*random():Math.max(.85,Math.min(1.5,up*(1+.4*random()))),gap=(low?LOW:GAPS[row])*(close?1:1.5);
    // Before the paving it is narrower and stands back a step: no frond hangs over a road that is driven, and the grass is seen.
    const wide=side?Math.min(full,(side.d-Math.max(1.2,side.wide))/R):full;
    if (wide<full*.45 || !site.free(x,z,Math.min(1.2,R*wide*.5),1) || near.some(x,z,(p,d)=>d<Math.max(gap,p.gap ?? p.r))) return;
    near.add({x,z,r:R*wide*.45,gap:low?LOW*.8:Math.min(gap,1.6)});
    put(piece,x,z,{yaw:random()*6.28,sx:wide*(.9+.25*random()),sy:up,sz:wide*(.9+.25*random()),shade:body?.5+.12*random():.82+.22*random(),tint:dull(random),foot:row<2 && close,...(piece!=='shrub'?{}:rainy(region)?{green:true}:{wild:true})});
  },anchorOf(tile.origin));
}

// Where kudzu climbs over the edges of the woods: the humid South from the Mississippi to the Carolinas.
const smothered=({lat,lon})=>lat>31 && lat<36.7 && lon>-91.5 && lon<-78.5;
/** What stands along a wood hereabouts. wall: high as the lowest limbs, thick: how closed; skirt: before it, down to the grass. */
function edgeKinds(region) {
  const stand=woodsAt(region.lat,region.lon),high=region.lon<-102 && !rainy(region),pines=(stand?.needles ?? .15)*(1-(stand?.leafy ?? 0)),north=region.lat>44 || region.band==='subalpine' || high,young=[[north?'youngfir':'youngpine',9*pines],['youngpine',north && !high?3*pines:0]];
  if (thorny(region)) return {thick:.8,wall:()=>[['thornbrush',1]],skirt:()=>[['thornbrush',3],['bunchgrass',3],['yucca',.2]]};
  if (region.biome==='california') return {thick:.5,wall:()=>[['privet',3],['thicket',1]],skirt:()=>[['privet',2],['sagebrush',2],['bunchgrass',3]]};
  if (high) return {thick:.5,wall:()=>[...young,['thicket',1.4],['whips',.8]],skirt:()=>[['bunchgrass',4],['sagebrush',region.elevation<2700?1.6:0],['shrub',2],['seedgrass',2]]};
  if (rainy(region)) return {thick:.92,hem:p=>[['fern',4],['bramble',p<.55?4:2],['seedgrass',1.4],['privet',.6]],wall:p=>[['mantle',3],['redshoots',p>.5?2.4:.6],...young.map(([k,w])=>[k,w*.5]),['bramble',p<.45?4:1.2]],skirt:p=>[['bramble',p<.55?7:2.5],['fern',3],['privet',1.6],['shrub',1],['seedgrass',1]]};
  const saw=sawy(region),warm=region.lat<37,vines=smothered(region);
  return {thick:.95,kudzu:vines,hem:(p,bank)=>bank?[['seedgrass',3],['bunchgrass',2],[ferny(region)?'fern':'bramble',2],['goldenrod',1]]:[['bramble',p<.45?4:1.8],['goldenrod',p>.4 && p<.62?4:1.7],[saw?'palmetto':'greenbrier',1.5],[ferny(region)?'fern':'seedgrass',1.5],['seedgrass',1.2],['shrub',1.1],['lace',.5]],wall:(p,bank)=>[['mantle',4],['redshoots',p>.5?3.4:1.3],['vine',p>.62?3.4:p<.3?1.6:.3],['whips',.5],['cane',warm && bank?4:0],...young],
    skirt:p=>[...(saw?[['palmetto',7],['fern',1]]:[['sumac',p>.56?2.6:.15],['bramble',p<.45?4.6:1.6],['goldenrod',p>.4 && p<.62?2.6:.9],['lace',.5]]),['thicket',1.7],['greenbrier',1.1],['shrub',1.3],['seedgrass',2],['bunchgrass',.7],['sapling',.5]]};
}

/** The foot of a wood the survey met no brush at: how high it is grown up (metres) and how deep. */
const HEM=[.95,3];
// The edge of a wood is one closed face from the crowns to the grass: with the light from the side the outer trees keep their limbs, and
// shoots, saplings, brambles and vines fill what is beneath them. One row of high growth just inside the line the photograph shows, a broken
// row of low growth before it; the woods behind need neither. Belts nobody mows round (hedgerows, creeks, fences, rail banks) are edge all through.
function woodEdge(tile,{site,canopy:photo},dry,put) {
  const canopy=photo.cover ?? photo;
  // The strip mown beside a road is as wide as the photograph leaves open: only yards and grounds are kept beneath the trees.
  const mown=mownOf(tile.vectors,tile.bounds),kept=(x,z)=>mown?.home(x,z)>0,kinds=edgeKinds(tile.region),anchor=anchorOf(tile.origin),wild=overgrown(tile,photo),seen=brushSeen(tile.lidar?.vehicles),lawns=keptOf(tile,{site,canopy:photo});
  /** Whether a plant so wide stands out over the strip that is kept open beside a road (ground/verge.js). */
  const onVerge=(x,z,r)=>{const v=tile.verge?.at(x,z);return v && v.d-r<v.clear;},dull=random=>{const v=.7+.16*random();return [v*1.03,v*.98,v*.9];};
  const unkept=(x,z)=>!kept(x,z) && !lawns.at(x,z) && !(mown?.town(x,z)>.4) && site.roofAt(x,z)>15 && !site.lawnAt?.(x,z) && !site.cropAt(x,z);
  /** The rim at a point, where brush may stand; null else. */
  const edge=(x,z,within,out)=>{
    if (lawns.at(x,z)) return null;
    const reach=Math.max(6,within+2);
    let rim=rimAt(canopy,x,z,{within,out,reach,mask:canopy.wood}),belt=false;
    if (!rim) {
      if (kept(x,z) || mown?.town(x,z)>.4 || site.roofAt(x,z)<15) return null;
      // A lone tree in a pasture is grazed clean beneath; a row or a clump is not.
      rim=rimAt(canopy,x,z,{within,out,reach});belt=true;
      if (!rim || !closedOn(canopy,x-rim.ox*(1.2-Math.min(1.2,rim.d)),z-rim.oz*(1.2-Math.min(1.2,rim.d)))) return null;
    }
    const s=Math.max(0,1.2-rim.d),ix=x-rim.ox*s,iz=z-rim.oz*s;
    // On kept ground a clump of yard trees is mown to the trunks; a wood that goes on behind the garden still has its brush.
    if (!belt && kept(ix,iz) && (site.roofAt(ix,iz)<15 || !atWoodEdge(canopy,ix,iz,within+.5,19))) return null;
    // (The clear strip beside a freeway ends where the photograph shows closed crowns.)
    if (site.lawnAt?.(x,z) || site.cropAt(x,z) || site.roofAt(x,z)<8 || !canopy.seg.mask[canopy.grid.index(x,z)] && site.cutAt?.(x,z) && rim.d<-.8 || dry===null && localRegion(tile,x,z).arid) return null;
    return wild(x,z,rim)?rim:null;
  };
  lattice(tile.bounds,3.4,85,(x,z,random)=>{
    const chance=random(),laser=seen(x,z);
    // Limbs reach out over a strip where nothing grows: there the brush stands as far back as the survey met it.
    if (chance>kinds.thick || laser===0) return;
    let rim=edge(x,z,laser>.3?9:4.6,0);
    if (!rim) {
      // An opening a few steps wide among the crowns is grown up too.
      const k=photo.grid.index(x,z);
      if (canopy===photo || photo.seg.mask[k] || !canopy.seg.mask[canopy.grid.index(x,z)] || !unkept(x,z) || chance>.6) return;
      rim={d:2.4,ox:0,oz:0};
      if (!wild(x,z,rim)) return;
    }
    const patch=patches(tile,x,z,11,227),drowned=kinds.kudzu && patches(tile,x,z,46,233)>.68,piece=drowned?'vine':weighted(random,kinds.wall(patch,site.bankAt(x,z))),[H,R]=FORM_SIZE[piece];
    // Up to the lowest crowns: a low kind stands higher here than in the open.
    let size=(.62+.5*random())*(drowned?1.25:H<2?1.9:H<3?1.5:1);
    const back=Math.min(2.4,R*size)-rim.d,px=x-rim.ox*back,pz=z-rim.oz*back;
    if (onVerge(px,pz,R*size*.72)) return;
    let k=0;
    while (k<3 && !site.free(px,pz,R*size*.95+.2,R*size+.8)) {size*=.72;k++;}
    if (k===3 || site.lawnAt?.(px,pz) || site.cropAt(px,pz) || seen(px,pz)===0 || !wild(px,pz,rim)) return;
    put(piece,px,pz,{yaw:random()*6.28,sx:size*(.9+.25*random()),sy:size*(.8+.42*random()),sz:size*(.9+.25*random()),shade:.8+.24*random(),tint:drowned?[.92,.96,.74]:dull(random)});
  },anchor);
  lattice(tile.bounds,1.8,87,(x,z,random)=>{
    const sown=random(),patch=patches(tile,x,z,5,229),laser=seen(x,z);
    if (laser!==null && laser<.15) {
      // The survey counts what stands lower than a metre as ground. A wood it met no brush before is not swept to its trunks for that: weeds,
      // brambles and fern close its foot down to the mown grass, two steps deep, no higher than the beams can have missed.
      const k=canopy.grid.index(x,z);
      if (!kinds.hem || !canopy.seg.mask[k] || canopy.depth?.[k]>7 || sown>.5+.6*patch) return;
      const rim=edge(x,z,7,.5);
      if (!rim || onVerge(x,z,.45) || !site.free(x,z,.5,1)) return;
      const ox=x+rim.ox*HEM[1],oz=z+rim.oz*HEM[1];
      if (rim.d>HEM[1] && !onVerge(ox,oz,.45)) return;
      const piece=weighted(random,kinds.hem(patches(tile,x,z,11,239),site.bankAt(x,z))),[H,R]=FORM_SIZE[piece],up=HEM[0]*(.55+.6*random())/H,wide=Math.max(up,Math.min(1.15,(.55+.35*random())/R));
      put(piece,x,z,{yaw:random()*6.28,sx:wide*(.9+.3*random()),sy:up,sz:wide,shade:.84+.18*random(),tint:dull(random),...(piece!=='shrub'?{}:rainy(tile.region)?{green:true}:{wild:true})});
      return;
    }
    if (sown>.24+.8*patch) return;
    const rim=edge(x,z,laser===null?1.1:6,1.5);
    if (!rim || !site.free(x,z,.8,1.5) || onVerge(x,z,.5)) return;
    const piece=random()<.02?'deadfall':weighted(random,kinds.skirt(patches(tile,x,z,11,239))),size=(.6+.6*random())*(piece==='bramble' && rainy(tile.region)?1.45:1);
    put(piece,x,z,{yaw:random()*6.28,sx:size*(.9+.3*random()),sy:size*(.75+.5*random()),sz:size,shade:.88+.16*random(),tint:dull(random),...(piece!=='shrub'?{}:rainy(tile.region)?{green:true}:{wild:true})});
  },anchor);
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
  const dry=region.biome==='texas' || region.lon<-98,tall=dry?Math.max(1.2,Math.min(2.3,(woodsAt(region.lat,region.lon)?.brush || 1.6)*.95)):Math.max(1.3,Math.min(3.6,(woodsAt(region.lat,region.lon)?.brush || 1.6)*1.25)),mown=mownOf(tile.vectors,tile.bounds),near=new Near(crowns.filter(c=>c.radius>1.2));
  lattice(tile.bounds,LANES,97,(x,z,random)=>{
    if (!tile.scrub(x,z) || mown?.(x,z)>-.5) return;
    const k=canopy.grid.index(x,z);
    if (k<0 || !canopy.layers.valid[k]) return;
    const {seg}=canopy,brushy=seg.mask[k] || canopy.wood[k]?1:Math.max(0,Math.min(1,(seg.rough[k]-.03)*18))*Math.max(.25,Math.min(1,seg.vegMean[k]*7));
    if (random()>.06+.86*brushy || site.cropAt(x,z) || site.lawnAt?.(x,z) || site.cutAt?.(x,z) || site.roofAt(x,z)<8 || !site.free(x,z,1,1.5) || dry && localRegion(tile,x,z).arid) return;
    // Under a tree's own crown it stays low.
    const under=near.some(x,z,(c,d)=>d<c.radius*.55),size=grown(random)*(under?.6:1);
    const piece=weighted(random,dry?[['thornbrush',7],['bunchgrass',1.8],['sagebrush',region.lon<-104?6:1.6],['yucca',.2]]:[['thicket',4],['whips',2.4],['bramble',2.4],['sapling',2],['sumac',.8],['bunchgrass',1]]);
    const h=piece==='thornbrush' || piece==='thicket'?tall/FORM_SIZE[piece][0]*(.62+.6*random()):1;
    put(piece,x,z,{yaw:random()*6.28,sx:size*1.05,sy:h*Math.sqrt(size),sz:size*(.85+.3*random()),shade:.84+.22*random()});
  },anchorOf(tile.origin));
}

// A bank in town too steep for a mower grows up: brush where the photograph shows any, weeds and a few shrubs on the rest of it. Steeper
// than one in two and a half nobody mows, and what stands less than STAND high is a flower bed's edge.
const STAND=1.4;
// What people plant on a bank before a house so as never to mow it: low and spreading, by climate.
const BANK={cold:[['juniper',4],['spirea',1.4],['liriope',2],['daylily',2],['yew',.8],['bunchgrass',1.2],['shrub',.8]],warm:[['liriope',4],['azalea',2],['juniper',3],['privet',1],['bunchgrass',1]],
  west:[['juniper',2.4],['privet',2],['bunchgrass',2],['agave',.7],['rose',.8]],wet:[['fern',3.4],['azalea',1.6],['rhododendron',1],['juniper',1.6],['liriope',1.6],['bramble',.8]]};
const bankOf=r=>{const y=yardOf(r);return y===YARD.wet?BANK.wet:y===YARD.west?BANK.west:y===YARD.warm?BANK.warm:BANK.cold;};
function steepBanks(tile,{site,canopy,crowns},put) {
  const {region}=tile;
  if (!canopy || !tile.field || aridity(tile,tile.bounds)===true) return;
  const ground=tile.field.base,near=new Near(crowns ?? []),dry=thorny(region) || region.biome==='california',high=woodsAt(region.lat,region.lon)?.brush || 1.6;
  const wall=dry?[['shrub',4],['thornbrush',2],['bunchgrass',3]]:[['thicket',3.4],['bramble',3],['whips',1.8],['shrub',1.4],['sapling',.8],['sumac',.8]],low=dry?[['bunchgrass',4],['seedgrass',2],['shrub',.7]]:[['seedgrass',4],['bunchgrass',2],['bramble',1.4],['shrub',.6],['goldenrod',.7]];
  // The banks no wall holds (gen/walls): places by the four-metre cell they are in.
  const cells=new Set(),held=(x,z)=>cells.has(Math.floor(x/2)*65536+Math.floor(z/2)),tended=bankOf(region);
  for (const q of tile.yardBanks ?? []) for (const d of [.5,2,3.2]) cells.add(Math.floor((q.x+q.nx*d)/2)*65536+Math.floor((q.z+q.nz*d)/2));
  lattice(tile.bounds,1.7,107,(x,z,random)=>{
    const gx=ground(x+1,z)-ground(x-1,z),gz=ground(x,z+1)-ground(x,z-1),g=Math.hypot(gx,gz)/2;
    const kept0=held(x,z);
    if (g<(kept0?.3:.4) || g>1.6) return;
    const ux=gx/(2*g),uz=gz/(2*g);
    if (ground(x+ux*2.5,z+uz*2.5)-ground(x-ux*2.5,z-uz*2.5)<(kept0?.6:STAND) || tile.scrub?.(x,z) || !site.free(x,z,.7,1.2) || site.roofAt(x,z)<1.6 || site.cropAt(x,z) || tile.surfaceAt(x,z)!=='ground') return;
    const k=canopy.grid.index(x,z);
    if (k<0 || !canopy.layers.valid[k]) return;
    const {seg}=canopy,brushy=seg.mask[k]?1:Math.max(0,Math.min(1,(seg.rough[k]-.035)*22))*Math.min(1,seg.vegMean[k]*8),steep=Math.max(0,Math.min(1,(g-.4)/.3));
    const kept=site.lawnAt?.(x,z) && g<.6?.35:1,bush=(.12+.8*brushy)*(.35+.65*steep)*kept,shade=near.some(x,z,(c,d)=>d<c.radius*.5);
    // Before a house: a bed of ground cover where the photograph shows no brush.
    if (kept0 && !(random()<brushy*.8)) {
      if (random()>.35+.6*steep) return;
      const piece=weighted(random,tended),size=(.75+.5*random())*(shade?.8:1);
      put(piece,x,z,{yaw:random()*6.28,sx:size*1.15,sy:size*(.7+.25*random()),sz:size,shade:.84+.22*random()});
      return;
    }
    const u=random(),piece=u<bush*.62?weighted(random,wall):u<bush*.62+.4*steep*kept?weighted(random,low):null;
    if (!piece) return;
    const tall=FORM_SIZE[piece]?.[0]>1.4,size=(.6+.55*random())*(shade?.7:1),h=tall?Math.min(1.1,(.75+.55*brushy)*high/FORM_SIZE[piece][0]*1.15):1;
    put(piece,x,z,{yaw:random()*6.28,sx:size*(.95+.25*random()),sy:size*(.8+.35*random())*h,sz:size,shade:.84+.22*random(),...(piece==='shrub'?{wild:true}:{})});
  },anchorOf(tile.origin));
  // Behind the top of a tall wall nobody mows either: where the photograph has brush there, it hangs over the edge.
  for (const {line,berm,parts} of tile.yardWalls ?? []) for (const q of line) {
    const [w,n,e,s]=tile.bounds,tall=q.yHigh-q.yLow;
    // The bed between two walls, and the top of a rockery, are planted.
    if ((berm || parts[0]?.look?.spec.boulders) && q.taper>.4 && !q.kind && q.x>=w && q.x<e && q.z>=n && q.z<s) {
      const random=rng(hashPoint(Math.round(q.x*2),Math.round(q.z*2),111)),d=berm?-.7+.2*random():.45+.4*random(),x=q.x+q.nx*d,z=q.z+q.nz*d;
      if (random()<.8 && !tile.surfaceAt(x,z).match(/road|walk|path|drive|building/)) {const size=.6+.4*random();put(weighted(random,tended),x,z,{yaw:random()*6.28,sx:size,sy:size*.8,sz:size,shade:.84+.22*random()});}
    }
    // Ivy lies over the top of some walls and climbs others from the foot, in stretches.
    const ivy=parts?.find(p=>p.look?.ivy && q.s>=p.from && q.s<=p.to);
    if (ivy && tall>.5 && !q.kind && q.x>=w && q.x<e && q.z>=n && q.z<s && patches(tile,q.x,q.z,5,261)>.44) {
      const random=rng(hashPoint(Math.round(q.x*2),Math.round(q.z*2),113)),yaw=Math.atan2(q.nx,q.nz),size=.42+.2*random(),climbs=ivy.look.chance<.6;
      put('greenbrier',q.x+q.nx*.12,q.z+q.nz*.12,{yaw:yaw+(random()-.5)*.5,sx:size*1.15,sy:size*.62,sz:size*.6,shade:.74+.2*random()});
      if (climbs && random()<.8) put('greenbrier',q.x-q.nx*.3,q.z-q.nz*.3,{yaw,sx:size*1.2,sy:Math.min(2.4,tall*(.75+.4*random()))/FORM_SIZE.greenbrier[0],sz:.16,shade:.7+.2*random()});
    }
    if (tall<1.7 || q.taper<.6 || q.x<w || q.x>=e || q.z<n || q.z>=s) continue;
    const random=rng(hashPoint(Math.round(q.x*2),Math.round(q.z*2),109)),d=1.15+1.5*random(),x=q.x+q.nx*d,z=q.z+q.nz*d,k=canopy.grid.index(x,z);
    if (k<0 || !canopy.layers.valid[k] || !(canopy.seg.mask[k] || canopy.seg.rough[k]>.05 && canopy.seg.vegMean[k]>.05) || random()>.7 || tile.surfaceAt(x,z)!=='ground' || !site.free(x,z,.5,1)) continue;
    const piece=weighted(random,wall),size=.6+.5*random();
    put(piece,x,z,{yaw:random()*6.28,sx:size*1.1,sy:size*Math.min(1,high/(FORM_SIZE[piece]?.[0] ?? 1)*1.2),sz:size,shade:.84+.22*random(),...(piece==='shrub'?{wild:true}:{})});
  }
}

// Ground nobody mows: drifts of grass in seed and of the weeds of the wayside, one kind leading in each, every kind in its own weeks (bushes.js).
// Thick where the mower turns (along verges, field margins, the backs of yards), thinner and further apart in the open.
function meadow(tile,{site,canopy},put) {
  const mown=mownOf(tile.vectors,tile.bounds),{region}=tile;
  if (!mown || !tile.coverAt || aridity(tile,tile.bounds)===true) return;
  const east=region.lon>-100 && region.lat>30.5,sage=region.lon<-104,south=region.warm && region.lon>-100,thorn=thorny(region);
  const kinds=[['seedgrass',8],['bunchgrass',south?3:1.6],['daisies',.7],...(sage?[['sagebrush',1.4]]:[]),...(thorn?[['thornbrush',1.1]]:[]),...(east?[['goldenrod',1.7],['lace',1.3],['chicory',.8]]:[])];
  const total=kinds.reduce((s,k)=>s+k[1],0);
  const lead=t=>{let u=Math.min(.999,Math.max(0,(t-.22)/.56))*total;for (const [kind,share] of kinds) if ((u-=share)<=0) return kind;return 'seedgrass';};
  lattice(tile.bounds,1.45,101,(x,z,random)=>{
    const m=mown(x,z),margin=m>-7,drift=patches(tile,x,z,7,241),thick=Math.max(0,Math.min(1,(drift-.46)/.16));
    if (m>1.2 || random()>(margin?.012+.76*thick:.004+.27*thick*thick)) return;
    const cover=tile.coverAt(x,z);
    // On short straw a lone stalk stands like a potted plant: there only drifts.
    if (cover!==CLASS.rough && !(cover===CLASS.dry && thick>.35)) return;
    const strip=tile.verge?.at(x,z);
    if (strip && strip.d<strip.mow+.4) return;
    if (site.cropAt(x,z) || site.lawnAt?.(x,z) || site.cutAt?.(x,z) || tile.scrub?.(x,z) || canopy?.seg.mask[canopy.grid.index(x,z)] || !site.free(x,z,.5,1.2) || localRegion(tile,x,z).arid) return;
    let piece=random()<.62?lead(patches(tile,x,z,15,251)):weighted(random,kinds);
    if (random()<(margin?.012:.02)) piece='shrub';
    const big=piece==='thornbrush' || piece==='shrub',k=(.45+.6*random())*(big?1.1:.8+.4*thick);
    put(piece,x,z,{yaw:random()*6.28,sx:k*1.1,sy:k*(.8+.4*random()),sz:k*1.1,shade:.9+.18*random(),...(piece==='shrub'?{wild:true}:{})});
  },anchorOf(tile.origin));
}

// Beside a road without a kerb. The grass there is one closed cover (ground/verge.js) and its blades are grass.js; here stand the stalks and
// weeds over it: where the mower does not come, in drifts a few steps long that run together and rise away from the road, and else only
// here and there one.
function wayside(tile,{site},put) {
  const {verge,region}=tile;
  if (!verge) return;
  const mown=mownOf(tile.vectors,tile.bounds),west=region.lon<-102,east=!west && region.lat>30.5,dry=aridity(tile,tile.bounds)===true;
  const kinds=dry?[['bunchgrass',5],['sagebrush',2.4],['seedgrass',1]]:[['bunchgrass',1.7],['seedgrass',6],...(west?[['sagebrush',.8]]:[])],flowers=['chicory','lace','goldenrod'];
  lattice(tile.bounds,.85,103,(x,z,random)=>{
    const p=verge.at(x,z);
    if (!p || p.d>8.5 || p.d<Math.max(.3,p.wide*.8)) return;
    const town=mown?.town(x,z) ?? 0,drift=patches(tile,x,z,4.5,257),open=dry && !(p.keep>0),past=p.d-(open?p.wide:Math.min(p.mow,p.keep-1.5)),thick=Math.max(0,Math.min(1,(drift-.42)/.2)),tall=Math.max(0,Math.min(1,past/1.4+.4));
    const odds=open?(.05+.5*thick)*Math.exp(-Math.max(0,p.d-p.wide-1.5)/2.6):(past<-.4?0:tall*(.03+.62*thick))*(1-.9*town);
    // Past the strip the mower of the road takes, stalks stand in tall grass, never in somebody's short one.
    if (random()>odds || p.d>5.5 && tile.coverAt?.(x,z)===CLASS.lawn || mown?.home(x,z)>0 || site.cropAt(x,z) || site.lawnAt?.(x,z) || !site.free(x,z,.3,1.2)) return;
    // A clump is tallest in its middle and dies away to its rim; in salt and dust none of it is a garden's green.
    const k=(.26+.34*random()**1.6+.34*thick)*(tall?Math.min(1.25,.62+.16*Math.max(0,past)):.6),pale=Math.min(1,random()*.75+.4*p.thin),dead=random()<.07+.08*p.thin;
    // One kind of flower leads along a stretch.
    const piece=east && random()<.26?flowers[Math.max(0,Math.min(2,Math.floor((patches(tile,x,z,170,263)-.2)*5)))]:weighted(random,kinds);
    put(piece,x,z,{yaw:random()*6.28,sx:k*1.25,sy:k*(.75+.5*random()),sz:k*1.25,shade:.8+.3*random(),tint:dead?[.86,.66,.46]:[.97+.11*pale,.93-.03*pale,.82-.24*pale]});
  },anchorOf(tile.origin));
}

// Along the foot of a farm fence nobody mows: the grass of the year before stands between the wires, and at every third holding where it rains
// birds have sown a hedge there, in stretches: brush of a man's height and more, closed to the ground, a young tree here and there.
// (Boards stand about horses and houses, and are kept.)
const HEDGED={arid:0,thorn:.4,high:.12,plains:.2,rain:.36};
function fenceRow(tile,{site},put) {
  const {region}=tile,mown=mownOf(tile.vectors,tile.bounds),thorn=thorny(region),high=region.lon<-104 && !rainy(region),arid=aridity(tile,tile.bounds)===true;
  const share=HEDGED[arid?'arid':thorn?'thorn':high?'high':region.lon<-98?'plains':'rain'],[w,n,e,s]=tile.bounds;
  const foot=arid || high?[['bunchgrass',4],['seedgrass',2],['sagebrush',1]]:[['seedgrass',7],['bunchgrass',1.6],...(region.lon>-100?[['goldenrod',1.3],['lace',.7]]:[])];
  const brush=thorn?[['thornbrush',7],['sapling',1],['bunchgrass',1]]:high?[['shrub',3],['sagebrush',3],['whips',1]]:rainy(region)?[['bramble',7],['privet',2],['sapling',1]]:
    [['thicket',4],['shrub',2.6],['bramble',2.2],[region.warm?'privet':'sumac',2.2],['whips',1.6],['greenbrier',1.2],['sapling',1.1],['vine',.8]];
  for (const fence of tile.farmFences ?? []) {
    const kept=/^(board|pipe)$/.test(fence.kind),hedged=!kept && (hashPoint(fence.seed,9,77)%4096)/4096<share;
    for (const {a,b,gate} of fence.spans) {
      if (gate) continue;
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
      for (let t=.4;t<l;t+=.8) {
        const px=a[0]+ux*t,pz=a[1]+uz*t;
        if (px<w || px>=e || pz<n || pz>=s) continue;
        const random=rng(hashPoint(...fixedOf(px,pz,tile.origin).map(v=>Math.round(v*4)),283)),drift=patches(tile,px,pz,9,281);
        const set=(piece,side,o)=>{const x=px-uz*side,z=pz+ux*side;if (mown?.home(x,z)>0 || site.lawnAt?.(x,z) || !site.free(x,z,.35,2)) return;put(piece,x,z,{yaw:random()*6.28,...o});};
        if (random()<(kept?.14:arid?.12:.34+.5*drift)) {const k=.42+.4*random()+.25*drift,pale=random();set(weighted(random,foot),(random()-.5)*.6,{sx:k*1.2,sy:k*(.85+.45*random()),sz:k*1.2,shade:.8+.25*random(),tint:[.98+.1*pale,.93,.82-.2*pale]});}
        if (hedged && drift>.4 && random()<.42+1.2*(drift-.4)) {const piece=weighted(random,brush),k=(FORM_SIZE[piece][0]<1.4?1.25:.72)*(.75+.5*random())*(.8+.7*Math.min(1,(drift-.4)/.25)),v=.74+.18*random();set(piece,(random()-.5)*1.7,{sx:k*(.95+.2*random()),sy:k*(.8+.4*random()),sz:k,shade:.82+.22*random(),tint:[v*1.03,v*.98,v*.9],...(piece==='shrub'?{wild:true}:{})});}
      }
    }
  }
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
      const piece=weighted(random,r.biome==='california'?[['sagebrush',18],['privet',16],['thornbrush',7],['bunchgrass',12],['rock',r.arid?8:4],['yucca',1]]:[['sagebrush',34],['bunchgrass',13],['thornbrush',3],['juniper',3],['rock',9],['yucca',2]]),k=.55+.75*random();
      put(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.8+.45*random()),sz:k,...(piece==='privet'?{tint:[.98,.94,.8]}:{})});
      return;
    }
    const piece=weighted(random,[['creosote',34],['thornbrush',3],['bunchgrass',16],['rock',14],['agave',5],['barrel',5],['yucca',4],...(special?[[special,3]]:[])]),k=.6+.7*random();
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
