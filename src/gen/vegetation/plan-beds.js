// Plan: planting beds. A building front gets one recipe (row, hedge, beds, grasses or
// bare) and a mulched strip under it; parking islands get mulch, stone or turf with a
// short planting along the middle. Pieces come from one catalogue per climate.
import {localRegion} from '../../core/region.js';
import {hashPoint,hashString,pick,rng,weighted} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {spaceOf} from '../../world/clearance.js';
import {HOME,mild,planHomeFront} from './foundation.js';
import {Near} from './near.js';
import {FORM_SIZE} from './species.js';

/** What stands along a wall is kept below the sills, metres; only the bushes at the corners rise over them. */
const SILL=.95;

const CATALOGUE={
  arid:{row:['creosote','agave','sagebrush','bunchgrass','yucca'],accent:['barrel','rock','agave','bunchgrass'],corner:'yucca',hedge:false,flowers:.04},
  tropic:{row:['privet','holly','palmetto','fern'],accent:['liriope','reedgrass','yucca','fern','flowers'],corner:'sapling',hedge:true,flowers:.14},
  warm:{row:['holly','boxwood','azalea','privet'],accent:['liriope','reedgrass','rose','flowers','juniper'],corner:'privet',columns:0,hedge:true,flowers:.12},
  cold:{row:['boxwood','yew','spirea','juniper'],accent:['reedgrass','daylily','barberry','juniper','flowers'],corner:'burningbush',columns:.14,hedge:true,flowers:.1},
};
export const catalogueFor=r=>r.arid?CATALOGUE.arid:r.biome==='florida'?CATALOGUE.tropic:mild(r) || r.biome==='california'?CATALOGUE.warm:CATALOGUE.cold;

const areaOf=ring=>{
  let a=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return a/2;
};

// The normal of a retaining wall points uphill. Only its exposed foot
// has room for vegetation. A mapped garden wall may have a planted strip
// on either side. Require a continuous line of textured green ground,
// excluding crowns, dark shadows, verges reserved for sight and paving.
export function planWallFeet(tile,{site,canopy},put) {
  if (!canopy || !tile.surfaceAt) return;
  const {grid,seg,layers}=canopy,[w,n,e,s]=tile.bounds;
  let count=0;
  function strip(ax,az,bx,bz,nx,nz,garden) {
    const length=Math.hypot(bx-ax,bz-az);
    if (length<2 || count>=48 || Math.min(ax,bx)>e+2 || Math.max(ax,bx)<w-2 ||
        Math.min(az,bz)>s+2 || Math.max(az,bz)<n-2) return;
    const tx=(bx-ax)/length,tz=(bz-az)/length,yaw=Math.atan2(-tz,tx);
    const steps=Math.max(1,Math.round(length/1.55));
    for (let j=0;j<steps && count<48;j++) {
      const d=length*(j+.5)/steps,x=ax+d*tx+nx*.92,z=az+d*tz+nz*.92;
      if (x<w || x>=e || z<n || z>=s || site.cropAt(x,z) || tile.surfaceAt(x,z)!=='ground') continue;
      let green=0;
      for (let k=-1;k<=1;k++) {
        const u=x+k*tx*.72,v=z+k*tz*.72,i=grid.index(u,v);
        if (i<0 || !layers.valid[i] || seg.mask[i] || layers.luma[i]<.55*seg.lawn ||
            !(seg.vegMean[i]>=seg.floor && seg.rough[i]>=.075) || tile.surfaceAt(u,v)!=='ground') break;
        green++;
      }
      if (green<3 || !site.free(x,z,.75,.65,'tree')) continue;
      const random=rng(hashPoint(...fixedOf(x,z,tile.origin),83));
      const {arid}=localRegion(tile,x,z),hedge=garden && !arid;
      const piece=hedge?'hedge':arid || random()<.35?'bunchgrass':'boxwood';
      put(piece,x,z,{yaw,sx:1.16+.12*random(),sy:(hedge?.55:.36)+.16*random(),sz:.76,shade:.9+.12*random()});
      count++;
    }
  }
  for (const {line} of tile.walls ?? []) for (let i=1;i<line.length && count<48;i++) {
    const a=line[i-1],b=line[i];
    if (a.taper<=0 && b.taper<=0) continue;
    strip(a.x,a.z,b.x,b.z,-a.nx,-a.nz,false);
  }
  for (const f of tile.vectors.landmarks ?? []) {
    if (f.kind!=='wall' && f.kind!=='retaining_wall' || !f.points || count>=48) continue;
    for (let i=1;i<f.points.length;i++) {
      const [ax,az]=f.points[i-1],[bx,bz]=f.points[i],len=Math.hypot(bx-ax,bz-az);
      if (len<2) continue;
      for (const side of [-1,1]) strip(ax,az,bx,bz,side*(az-bz)/len,side*(bx-ax)/len,f.kind==='wall');
    }
  }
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

/** Share of a strip beside a wall that the picture shows green, or null where it cannot say. */
function greenBeside(canopy,ax,az,tx,tz,nx,nz,l) {
  if (!canopy) return null;
  let green=0,all=0;
  for (let d=.8;d<l-.5;d+=1) for (const off of [.9,1.7]) {
    const k=canopy.grid.index(ax+tx*d+nx*off,az+tz*d+nz*off);
    if (k<0 || !canopy.layers.valid[k] || canopy.layers.luma[k]<40) continue;
    all++;
    green+=Number(canopy.seg.vegMean[k]>canopy.seg.floor*.8);
  }
  return all>4?green/all:null;
}

// Project each door, landing and walk exit onto the nearby wall. Keeping
// the full interval open also catches recessed and angled approaches.
function approaches(frontage) {
  if (!frontage) return [];
  const {door,doors,garage,garages}=frontage;
  const out=[];
  for (const [list,width] of [[doors?.length?doors:[door],1.3],[garages?.length?garages:[garage],3.2]]) {
    for (const d of list) if (d) {
      const reach=(d.stoop?.reach ?? 0)+2;
      const x=d.walk?.x ?? d.x,z=d.walk?.z ?? d.z;
      out.push({x:d.x,z:d.z,u:x+(d.dirX ?? 0)*(d.walk?2:reach),v:z+(d.dirZ ?? 0)*(d.walk?2:reach),
        half:Math.max(width,d.width ?? 0,d.walk?.width ?? 0)*.5+.85});
    }
  }
  return out;
}

// Share of a wall's metres with a bit of a planting before them from which on it has a bed; decimetres above the ground such a bit is met at.
const MET=.4,KNEE=5,EYE=20,OUT=[.7,1.6,2.5],UNPLANTED=/^(garage|shed|barn|warehouse|canopy)$/;
/**
 * (a,b) -> share of the metres of the wall between them, .3 to 2.9 m out, where the laser met something between the knee and the eye that is
 * green in the photograph and is no crown: along shops, offices, churches, schools and flats that is a planting, by a garage it is anything. Null
 * where nobody looked.
 */
export function footOf(tile,{site,canopy,crowns}) {
  const cells=tile.lidar?.vehicles;
  if (!cells?.rise || !canopy?.seg) return null;
  const {bounds:[x0,z0],cols,rows,rise}=cells,{grid,seg}=canopy;
  let trees=null;
  const bit=(x,z)=>{
    const i=Math.floor(x-x0),j=Math.floor(z-z0),k=i>=0 && i<cols && j>=0 && j<rows?rise[j*cols+i]:0;
    if (k<KNEE || k>EYE || !site.open(x,z)) return false;
    let green=false;
    for (let v=-1;v<=1 && !green;v+=.5) for (let u=-1;u<=1 && !green;u+=.5) {const q=grid.index(x+u,z+v);green=q>=0 && seg.vegMean[q]>seg.floor;}
    return green && !(trees??=new Near(crowns)).some(x,z,(t,d)=>t.height>8?d<1:d<t.radius);
  };
  return ([ax,az],[bx,bz],sign)=>{
    const l=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,nx=tz*sign,nz=-tx*sign;
    if (l<5) return 0;
    let met=0,all=0;
    for (let d=.5;d<l;d++,all++) if (OUT.some(o=>bit(ax+tx*d+nx*o,az+tz*d+nz*o))) met++;
    return met/all;
  };
}

/**
 * The bed about a sign that stands on open ground: mulch round it, and nothing in it that would hide a word. Of eight such signs whose foot
 * showed in street photographs three had one.
 */
export function planSignBeds(tile,site,put,beds) {
  if (!tile.surfaceAt || !tile.buildingPlan) return;
  const [w,n,e,s]=tile.bounds;
  for (const c of spaceOf(tile).claims) {
    if (c.kind!=='siteSign' || !c.foot?.hu) continue;
    const {x,z,ux,uz}=c.shape,{hu,hv}=c.foot,random=rng(hashString(`bed ${c.id}`)),{arid}=localRegion(tile,x,z);
    if (x<w || x>=e || z<n || z>=s || random()>.4) continue;
    // Round its stone or its posts, as broad as the ground allows, down to a rim of plants.
    const wide=.9+.5*random(),deep=.8+.3*random();
    let k=1,ring=null;
    const bow=v=>Math.sign(v)*Math.abs(v)**.6,at=(p,f)=>{const a=bow(Math.cos(p))*(hu+wide*k*f),b=bow(Math.sin(p))*(hv+deep*k*f);return [x+ux*a-uz*b,z+uz*a+ux*b];};
    for (k of [1,.75,.5]) {
      const tried=Array.from({length:20},(_,i)=>at(i*Math.PI/10,1));
      if (tried.every(([u,v])=>site.open(u,v) && tile.surfaceAt(u,v)==='ground')) {ring=tried;break;}
    }
    if (!ring) continue;
    const plants=[],kinds=arid?['rock','bunchgrass']:[pick(random,['flowers','liriope','daylily']),pick(random,['juniper','liriope','flowers'])];
    for (let i=0,m=Math.round(4*(hu+hv+(wide+deep)*k));i<m;i++) {
      const p=i/m*6.283+(random()-.5)*.2,[u,v]=at(p,.5+.16*random()),piece=kinds[Math.floor(i/3)%2],[H,R]=FORM_SIZE[piece],r=.26+.14*random();
      if (Math.abs((u-x)*ux+(v-z)*uz)<hu+.12 && Math.abs((v-z)*ux-(u-x)*uz)<hv+.12) continue; // in the stone, or between the posts
      if (site.free(u,v,.2,.3)) plants.push([piece,u,v,{yaw:random()*6.28,sx:r/R,sy:(.26+.2*random())/H,sz:r/R,shade:.92+.16*random()}]);
    }
    if (plants.length<5) continue; // bare mulch is no bed
    beds.push({ring,inset:0});
    for (const plant of plants) put(...plant);
  }
}

/** One recipe per building; bounded to about 60 pieces. */
export function planBuilding(tile,site,canopy,b,put,beds,frontage=tile.buildingPlan?.frontage?.find(f=>f.id===b.id),metAt=null) {
  if (!b.outer || b.part) return;
  if (frontage && b.area<420 && HOME.test(frontage.kind)) {planHomeFront(tile,site,b,put,beds,frontage,(...wall)=>greenBeside(canopy,...wall));return;}
  if (b.area<55 || b.area>9000) return;
  const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2,random=rng(hashPoint(...fixedOf(cx,cz,tile.origin),61)),book=catalogueFor(localRegion(tile,cx,cz)),house=b.area<420;
  let recipe=weighted(random,house?[['row',52],['beds',22],[book.hedge?'hedge':'row',14],['bare',12]]:b.area<1600?[['bare',34],['row',26],['grasses',22],[book.hedge?'hedge':'row',18]]:[['bare',55],['grasses',30],['row',15]]);
  // What the laser met along a wall outranks the odds: a front drawn bare is planted there after all.
  const met=metAt && !UNPLANTED.test(frontage?.kind)?b.outer.map((q,i)=>metAt(b.outer[(i || b.outer.length)-1],q,areaOf(b.outer)>0?1:-1)):null,bare=recipe==='bare';
  if (bare) {
    if (!met?.some(m=>m>=MET)) return;
    recipe=weighted(random,[['row',3],['grasses',1],[book.hedge?'hedge':'row',2]]);
  }
  const access=approaches(frontage),face=frontage?.door ?? frontage?.garage;
  const front=face?.dirX!=null?[face.dirX,face.dirZ]:towardRoad(tile,cx,cz),sign=areaOf(b.outer)>0?1:-1,main=pick(random,book.row),accent=pick(random,book.accent);
  const spacing=1.45+random()*.5,size=.8+random()*.35,depth=house?.75+.35*random():1+.5*random();
  let count=0;
  const plant=(piece,x,z,o)=>{
    if (count>=60 || !site.free(x,z,piece==='arborvitae' || piece==='juniper'?.9:.65,.4)) return false;
    count++;
    put(piece,x,z,house || o.tall?o:{...o,sy:Math.min(o.sy,SILL/FORM_SIZE[piece][0])});
    return true;
  };
  for (let i=0,j=b.outer.length-1;i<b.outer.length;j=i++) {
    const [ax,az]=b.outer[j],[bx,bz]=b.outer[i],l=Math.hypot(bx-ax,bz-az);
    if (l<2) continue;
    const tx=(bx-ax)/l,tz=(bz-az)/l,nx=tz*sign,nz=-tx*sign,facing=front?nx*front[0]+nz*front[1]:.3,roll=random();
    const seen=greenBeside(canopy,ax,az,tx,tz,nx,nz,l);
    // The picture outranks the odds: bare paving along a wall carries no bed.
    if (!(met?.[i]>=MET) && (bare || seen!=null && seen<.15 || roll>(facing>.6?.9:facing>-.2?.32:.18)*(seen==null?1:.55+.9*seen))) continue;
    const isFront=facing>.6,yaw=Math.atan2(-tz,tx),at=(d,off)=>[ax+tx*d+nx*off,az+tz*d+nz*off];
    const gaps=[];
    for (const {x,z,u,v,half} of access) {
      const a=(x-ax)*nx+(z-az)*nz,b=(u-ax)*nx+(v-az)*nz;
      if (Math.min(a,b)>depth+half || Math.max(a,b)<-half) continue;
      const p=(x-ax)*tx+(z-az)*tz,q=(u-ax)*tx+(v-az)*tz;
      gaps.push([Math.min(p,q)-half,Math.max(p,q)+half]);
    }
    if (!access.length && isFront && l>6) {
      const door=l*(.35+.3*random());
      gaps.push([door-1.5,door+1.5]);
    }
    const blocked=d=>gaps.some(([a,b])=>d>=a && d<=b);
    const bed=(d0,d1)=>{
      if (d1-d0<1.2) return;
      const [x0,z0]=at(d0+.3,depth*.5),[x1,z1]=at(d1-.3,depth*.5);
      beds.push({ax:x0,az:z0,bx:x1,bz:z1,r:depth*.5+.28});
    };
    let start=.3;
    for (const [a,b] of gaps.sort((p,q)=>p[0]-q[0])) {
      if (b<start || a>l-.3) continue;
      bed(start,a);start=Math.max(start,b);
    }
    bed(start,l-.3);
    const columns=random()<(book.columns ?? 0);
    if (isFront && l>5 && recipe!=='hedge' && random()<.55) for (const d of [.7,l-.7]) {
      // A taller bush frames the facade at its corners; now and then, where winters are cold, a pair of arborvitae.
      if (blocked(d)) continue;
      const [x,z]=at(d,1),k=.26+.16*random();
      if (columns) plant('arborvitae',x,z,{yaw:random()*6.28,sx:k*4.2,sy:k*4.1,sz:k*4.2,tall:true});
      else plant(book.corner,x,z,{yaw:random()*6.28,sx:.8,sy:.62+k*.6,sz:.8,tall:true});
    }
    const step=recipe==='hedge'?1.1:recipe==='grasses'?1.15:spacing;
    for (let d=recipe==='row'?1.2:1;d<l-.7;d+=step*(book===CATALOGUE.arid?1.06+.75*random():1)) {
      if (blocked(d)) continue;
      if (recipe==='hedge') {
        const [x,z]=at(d,.85);
        // Individual bushes share a clipped top, with gradual changes in
        // growth along the run. Keep the previous footprint at the doors.
        const growth=Math.sin(d*.89+l);
        plant('hedge',x,z,{yaw,sx:1,sy:size*(.98+.055*growth),sz:.88+.06*growth,shade:.96+.07*growth});
        continue;
      }
      if (random()<(recipe==='beds'?.3:.12)) continue;
      const block=Math.floor(d/4.5)%2===0;
      const piece=recipe==='grasses'?(block?book===CATALOGUE.arid?'bunchgrass':'reedgrass':main):random()<book.flowers*(recipe==='beds'?3:1)?'flowers':random()<.7?main:accent,k=size*(.85+.3*random());
      const [x,z]=at(d,Math.min(depth+.1,.62+.22*k+(piece==='juniper'?.3:0)+random()*.12));
      plant(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.85+.3*random()),sz:k});
    }
  }
}

/** Islands in lots: what they are dressed with, and what stands along their middle. */
export function planIslands(tile,site,observations,put,beds) {
  const [w,n,e,s]=tile.bounds,{canopy}=observations;
  for (const island of tile.parking?.islands ?? []) {
    const {x,z,ring}=island,region=localRegion(tile,x,z),book=catalogueFor(region);
    if (!ring || x<w-6 || x>=e+6 || z<n-6 || z>=s+6) continue;
    const random=rng(hashPoint(...fixedOf(x,z,tile.origin),67));
    // One landlord, one finish: islands within a block agree.
    const lot=rng(hashPoint(...fixedOf(x,z,tile.origin).map(v=>Math.floor(v/160)*160),68))(),k=canopy?.grid.index(x,z) ?? -1;
    const green=k>=0 && canopy.seg.vegMean[k]>canopy.seg.floor;
    if (island.fill) {kitIsland(island,tile,site,put,beds,book,random);continue;}
    const finish=region.arid || lot<.2?'rock':green && lot>.62?'turf':'mulch';
    if (finish!=='turf') beds.push({ring,inset:.12});
    if (island.planted===false || x<w || x>=e || z<n || z>=s || finish==='turf') continue;
    const fx=island.fx ?? 0,fz=island.fz ?? 1,half=(island.depth ?? 5)/2-.9,kind=lot<.55?[region.arid?'bunchgrass':'reedgrass',region.arid || random()<.4?'bunchgrass':'daylily',pick(random,book.row)]:[pick(random,book.row),pick(random,book.accent)];
    for (let d=-half;d<=half;d+=region.arid?1.2+.95*random():.95+.3*random()) {
      if (random()<.22) continue;
      const px=x+fx*d+(random()-.5)*.25,pz=z+fz*d+(random()-.5)*.25;
      if (!site.free(px,pz,.65,1)) continue;
      const q=.55+.3*random();
      put(kind[Math.floor(random()*kind.length)],px,pz,{yaw:random()*6.28,sx:q,sy:q*(.8+.3*random()),sz:q});
    }
  }
}

/** A lot-kit island (gen/roads/kit/lots/choose.js islandFills): its fill and shrub count were read from the photo and
 *  LiDAR. Mulch is a bed kept 0.2 m inside the outline (the curb top covers 0.17 m); rock and concrete are surfaces of
 *  their own (gen/ground/index.js); grass is the ground's turf. Plant the observed number in loose drifts. */
function kitIsland(island,tile,site,put,beds,book,random) {
  const [w,n,e,s]=tile.bounds,{x,z,ring,fill}=island;
  if (fill==='mulch') beds.push({ring,inset:.2});
  const count=island.shrubs ?? 0;
  if (!count || island.tree || x<w || x>=e || z<n || z>=s) return;
  const fx=island.fx ?? 0,fz=island.fz ?? 1,half=Math.max(0,(island.depth ?? 5)/2-.9),piece=pick(random,book.row);
  for (let i=0;i<count;i++) {
    const u=count>1?i/(count-1):.5;
    // Leave gaps between groups without pushing the ends closer to traffic.
    const d=half*(2*u-1)+(count>3?(i%2?-1:1)*Math.min(.23,half*.28/(count-1)):0);
    const px=x+fx*d+(random()-.5)*.2,pz=z+fz*d+(random()-.5)*.2;
    if (!site.free(px,pz,.6,1)) continue;
    const q=.6+.3*random();
    const edge=Math.abs(2*u-1);
    put(random()<.75?piece:pick(random,book.accent),px,pz,{yaw:random()*6.28,sx:q,sy:q*(.9+.2*random()-.35*edge),sz:q});
  }
}
