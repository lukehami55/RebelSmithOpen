// Plan: planting around buildings, woodland floor, desert floor and ground cover.
// A house gets one recipe (row, hedge, beds or bare) built from shared pieces:
// mulch bed, shrub row, corner evergreen, hedge run, accent grass, flowers.
import {hashPoint,pick,rng,weighted} from '../../core/rng.js';
import {lattice} from './plan-trees.js';

export const COVER={none:0,lawn:1,rough:2,woodland:3,arid:4,crop:5,dry:6};

// The catalogue: what each recipe may draw on, by climate.
const CATALOGUE={
  arid:{row:['creosote','agave','bunchgrass','yucca'],accent:['barrel','rock','agave','bunchgrass'],corner:'yucca',hedge:false,bed:'rock',flowers:.04},
  tropic:{row:['shrub','boxwood','fern'],accent:['bunchgrass','yucca','fern','flowers'],corner:'sapling',hedge:true,bed:'mulch',flowers:.14},
  warm:{row:['boxwood','shrub','boxwood'],accent:['bunchgrass','flowers','juniper'],corner:'columnar',hedge:true,bed:'mulch',flowers:.12},
  cold:{row:['boxwood','shrub','juniper'],accent:['bunchgrass','juniper','flowers'],corner:'columnar',hedge:true,bed:'mulch',flowers:.1},
};
const catalogueFor=r=>r.arid?CATALOGUE.arid:r.biome==='florida' || r.biome==='hawaii'?CATALOGUE.tropic:r.warm || r.biome==='california'?CATALOGUE.warm:CATALOGUE.cold;

const areaOf=ring=>{
  let a=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return a/2;
};

/** -> [{piece,x,z,yaw,sx,sy,sz,shade}] */
export function planPlanting(tile,observations) {
  const pieces=[],{site}=observations;
  const put=(piece,x,z,o={})=>pieces.push({piece,x,z,yaw:0,sx:1,sy:1,sz:1,shade:1,...o});
  for (const b of tile.vectors.buildings ?? []) planBuilding(tile,site,b,put);
  observedShrubs(tile,observations,put);
  understory(tile,observations,put);
  if (tile.region.arid) desertFloor(tile,observations,put);
  return pieces;
}

function towardRoad(tile,x,z) {
  let best=60,at=null;
  for (const r of tile.vectors.roads ?? []) {
    if (r.cls==='service' && r.service==='parking_aisle') continue;
    const [w,n,e,s]=r.box;
    if (x<w-60 || x>e+60 || z<n-60 || z>s+60) continue;
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      const px=ax+dx*t,pz=az+dz*t,d=Math.hypot(px-x,pz-z);
      if (d<best) {best=d;at=[(px-x)/(d || 1),(pz-z)/(d || 1)];}
    }
  }
  return at;
}

/** One recipe per building; bounded to about 60 pieces. */
function planBuilding(tile,site,b,put) {
  if (!b.outer || b.area<55 || b.area>1600 || b.part) return;
  const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2,random=rng(hashPoint(cx,cz,61)),book=catalogueFor(tile.region),house=b.area<420;
  const recipe=weighted(random,house?[['row',52],['beds',22],[book.hedge?'hedge':'row',14],['bare',12]]:[['bare',46],['row',28],[book.hedge?'hedge':'row',26]]);
  if (recipe==='bare') return;
  const front=towardRoad(tile,cx,cz),sign=areaOf(b.outer)>0?1:-1,main=pick(random,book.row),accent=pick(random,book.accent);
  const spacing=1.45+random()*.5,size=.8+random()*.35;
  let count=0;
  const plant=(piece,x,z,o)=>{
    if (count>=60 || !site.free(x,z,.45,piece==='mulch'?.3:.45)) return false;
    count++;
    put(piece,x,z,o);
    return true;
  };
  for (let i=0,j=b.outer.length-1;i<b.outer.length;j=i++) {
    const [ax,az]=b.outer[j],[bx,bz]=b.outer[i],l=Math.hypot(bx-ax,bz-az);
    if (l<2) continue;
    const tx=(bx-ax)/l,tz=(bz-az)/l,nx=tz*sign,nz=-tx*sign,facing=front?nx*front[0]+nz*front[1]:.3;
    if (random()>(facing>.6?.9:facing>-.2?.32:.18)) continue;
    const isFront=facing>.6,yaw=Math.atan2(-tz,tx),door=isFront && l>6?l*(.35+.3*random()):-9,at=(d,off)=>[ax+tx*d+nx*off,az+tz*d+nz*off];
    if (isFront && l>5 && recipe!=='hedge' && random()<.6) {
      // Corner evergreens frame the facade.
      for (const d of [.7,l-.7]) {
        const [x,z]=at(d,1.25),k=.26+.16*random();
        if (book.corner==='columnar') plant('cypress',x,z,{yaw:random()*6.28,sx:k*1.6,sy:k,sz:k*1.6});
        else plant(book.corner,x,z,{yaw:random()*6.28,sx:.8,sy:.8,sz:.8});
      }
    }
    if (recipe==='beds' && isFront) for (let d=1.4;d<l-1;d+=2.1) {
      if (Math.abs(d-door)<1.9) continue;
      const [x,z]=at(d,.95);
      plant(book.bed,x,z,book.bed==='mulch'?{yaw,sx:1.35,sy:.8+.4*random(),sz:.85}:{yaw:random()*6.28,sx:.5+.4*random(),sy:.5,sz:.6});
    }
    const step=recipe==='hedge'?1.1:spacing;
    for (let d=recipe==='row'?1.2:1;d<l-.7;d+=step) {
      // Leave a gap where a door and its walk usually are.
      if (Math.abs(d-door)<1.5) continue;
      if (recipe==='hedge') {
        const [x,z]=at(d,.95);
        plant('hedge',x,z,{yaw,sx:1,sy:size,sz:.9});
        continue;
      }
      if (random()<.12) continue;
      const piece=random()<book.flowers?'flowers':random()<.7?main:accent,k=size*(.85+.3*random());
      const [x,z]=at(d,.75+.25*k+(piece==='juniper'?.4:0)+random()*.12);
      plant(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.85+.3*random()),sz:k});
    }
  }
}

/** Crowns too small to be trees are shrubs, exactly where the photo shows them. */
function observedShrubs(tile,{site,crowns},put) {
  const [w,n,e,s]=tile.bounds,{arid}=tile.region;
  for (const c of crowns) {
    if (c.source!=='photo' || c.radius>=1.45 || c.x<w || c.x>=e || c.z<n || c.z>=s) continue;
    const random=rng(hashPoint(c.x,c.z,71)),at=site.settle(c.x,c.z,1.2,.4,.5);
    if (!at) continue;
    const piece=arid?(random()<.6?'creosote':'shrub'):random()<.2?'boxwood':'shrub',k=c.radius*(piece==='boxwood'?1.5:1.02)*(.9+.2*random());
    put(piece,at[0],at[1],{yaw:random()*6.28,sx:k,sy:k*(.85+.3*random()),sz:k});
  }
}

function understory(tile,{site,canopy},put) {
  if (tile.region.arid || !canopy) return;
  lattice(tile.bounds,2.7,81,(x,z,random)=>{
    const k=canopy.grid.index(x,z);
    if (k<0 || !canopy.wood[k]) return;
    const edge=canopy.depth[k]<3.2;
    if (random()>(edge?.36:.13) || !site.free(x,z,.8,1.4)) return;
    const piece=edge?weighted(random,[['shrub',5],['sapling',2],['bunchgrass',1.4],['fern',1]]):weighted(random,[['fern',5],['sapling',2],['shrub',1.6]]);
    const size=.7+.6*random();
    put(piece,x,z,{yaw:random()*6.28,sx:size,sy:size*(.8+.4*random()),sz:size,shade:edge?1:.86});
  });
}

function desertFloor(tile,{site,canopy},put) {
  const zoned=(tile.vectors.zones ?? []).length>0;
  lattice(tile.bounds,3.6,91,(x,z,random)=>{
    let p=zoned?.035:.16;
    if (canopy) {
      const k=canopy.grid.index(x,z);
      // Greener ground in the photo carries more brush; graded lots carry none.
      if (k>=0) p*=Math.max(.15,Math.min(2.4,(canopy.seg.vegMean[k]+.03)*18));
    }
    if (random()>p || site.kindAt(x,z)!==0 || !site.free(x,z,1,1.5)) return;
    const piece=weighted(random,[['creosote',34],['bunchgrass',16],['rock',14],['agave',5],['barrel',5],['yucca',4],...(zoned?[]:[['saguaro',3]])]),k=.6+.7*random();
    put(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.8+.4*random()),sz:k});
  });
}

/** 1 m ground-cover classes over the tile bounds for the grass system: see COVER. */
export function planCover(tile,{site,canopy}) {
  const [w,n,e,s]=tile.bounds,side=e-w,data=new Uint8Array(side*(s-n)),{arid}=tile.region;
  const managed=(tile.vectors.zones?.length ?? 0)>0 || (tile.vectors.buildings?.length ?? 0)>5;
  for (let j=0,k=0;j<s-n;j++) for (let i=0;i<side;i++,k++) {
    const x=w+i+.5,z=n+j+.5;
    if (!site.free(x,z,.15,.15)) continue;
    if (site.cropAt(x,z)) {data[k]=COVER.crop;continue;}
    if (!canopy) {data[k]=arid?COVER.arid:managed || site.roofAt(x,z)<16?COVER.lawn:COVER.rough;continue;}
    const q=canopy.grid.index(x,z);
    if (q<0) continue;
    const veg=canopy.seg.vegMean[q],rough=canopy.seg.rough[q];
    if (canopy.wood[q]) data[k]=COVER.woodland;
    else if (arid) data[k]=veg>canopy.seg.floor?COVER.lawn:COVER.arid;
    // Unmown: uneven vegetation away from houses, or the margin of a wood.
    else data[k]=nearWood(canopy,q) || (!canopy.seg.mask[q] && rough>.052 && veg>canopy.seg.floor && site.roofAt(x,z)>14) || (!managed && rough>.034)?COVER.rough:COVER.lawn;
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
