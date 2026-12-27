// Read: small roofs nobody mapped in parks and school grounds: picnic shelters, gazebos, shade canopies over play and bleachers.
// A roof is a compact, square-cornered patch unlike the ground round it with a crisp rim. A metal or shingle roof is dead in
// infrared; a fabric canopy is saturated colour and alive in infrared (cloth reflects it), which nothing else in a park is.
// A pale grey slab is a pad on the ground, not a roof, and is left alone.
import {overlaps} from '../../data/geography.js';
import {areaOf,insideShape,lineDistance,makeFrame,ringMayTouchBox} from './geometry.js';
import {components,patch} from './evidence.js';
import {colourClass,lightness} from './palette.js';
import {oncePerPicture} from '../ground/pixels.js';

const CELL=96,EDGE=12,STEP=.7;
const GROUND=/^(park|recreation_ground|village_green|school|schoolyard|college|sports_centre|camp_site|picnic_site)$/;

function roofsIn(tile,ci,cj) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP);
  if (!p) return [];
  const {cols,rows,rgb,lum,ndvi,n}=p,mask=new Uint8Array(n),cloth=new Uint8Array(n);
  // The colour's class is asked only where a test turns on it.
  const c=[0,0,0];
  for (let o=0;o<n;o++) {
    const r=rgb[o*3],g=rgb[o*3+1],b=rgb[o*3+2],max=Math.max(r,g,b),sat=(max-Math.min(r,g,b))/(max+1);
    c[0]=r;c[1]=g;c[2]=b;
    // Saturated cloth: blue, red, yellow, teal, orange, purple, bright green that is no leaf.
    if (sat>.38 && lum[o]>55 && /blue|red|yellow|teal|orange|purple/.test(colourClass(c))) {mask[o]=1;cloth[o]=1;continue;}
    if (ndvi[o]>.1) continue;
    if (lum[o]>150) {const cls=colourClass(c);if (cls==='grey' || cls==='white') continue;}
    if (lum[o]<40) continue;
    mask[o]=1;
  }
  const out=[];
  for (const c of components(mask,cols,rows,STEP,{min:16,diagonal:false,origin:[-p.hu,-p.hv]})) {
    if (c.area<9 || c.area>170 || c.fill<.7 || c.long>c.short*2.6 || c.short<2.6) continue;
    const [x,z]=f.at(c.u,c.v);
    if (Math.floor(x/CELL)!==ci || Math.floor(z/CELL)!==cj) continue;
    let r=0,g=0,b=0,fabric=0;
    for (const o of c.cells) {r+=rgb[o*3];g+=rgb[o*3+1];b+=rgb[o*3+2];fabric+=cloth[o];}
    const k=c.cells.length,tone=[r/k,g/k,b/k],l=lightness(tone);
    // A crisp rim: two metres out it is something else (grass, a walk) all round.
    const g2=makeFrame(x,z,c.ux,c.uz,c.long/2,c.short/2),q=[0,0,0];
    let rim=0,unlike=0;
    for (let t=0;t<16;t++) {
      const a=t/16*Math.PI*2,[px,pz]=g2.at(Math.cos(a)*(g2.hu+1.8),Math.sin(a)*(g2.hv+1.8));
      if (!tile.imagery.color(px,pz,q)) continue;
      rim++;
      if (Math.hypot(q[0]-tone[0],q[1]-tone[1],q[2]-tone[2])>38) unlike++;
    }
    if (rim<12 || unlike<rim*.8) continue;
    out.push({x,z,ux:c.ux,uz:c.uz,long:c.long,short:c.short,cls:colourClass(tone),l,cloth:fabric>k*.5});
  }
  return out;
}

// A painted slab can have the same colour and crisp edges as a shelter.
// Ground returns across the interior contradict a solid roof. A sparse
// or absent survey is inconclusive.
export function groundVisible(g,r) {
  if (!g?.bare || g.step!==1) return false;
  const f=makeFrame(r.x,r.z,r.ux,r.uz);
  let n=0,ground=0,objects=0;
  for (let a=1;a<r.long-1;a++) for (let b=1;b<r.short-1;b++) {
    const [x,z]=f.at(a-r.long*.5,b-r.short*.5);
    const i=Math.floor(x-g.bounds[0]),j=Math.floor(z-g.bounds[1]);
    if (i<0 || i>=g.cols || j<0 || j>=g.rows) return false;
    const k=i+g.cols*j;
    if (g.bare[k]) ground++;
    if (g.tall[k] || g.car[k]) objects++;
    n++;
  }
  return n>=14 && ground>=n*.55 && objects<n*.07;
}

/** Roofs on grounds whose middle lies near the tile: [{x,z,ux,uz,long,short,cls,l,cloth}]. */
export function findRoofs(tile,reach=8) {
  const v=tile.vectors,grounds=[...(v.grounds ?? []),...v.land.filter(p=>/^(park|recreation_ground|village_green)$/.test(p.kind))].filter(q=>GROUND.test(q.kind) && areaOf(q)>1500);
  if (!tile.imagery || !grounds.length) return [];
  const solid=[...(v.built ?? v.nearBuildings),...v.water,...v.parking,...v.pools,...v.pitches],[w,n,e,s]=tile.bounds.map((q,i)=>i<2?q-reach:q+reach),out=[];
  const blocked=(x,z,m=0)=>solid.some(q=>x>q.box[0]-m && x<q.box[2]+m && z>q.box[1]-m && z<q.box[3]+m && insideShape(x,z,{outer:q.outer,holes:q.holes ?? []})) ||
    v.roads.some(r=>!r.bridge && x>r.box[0]-6 && x<r.box[2]+6 && z>r.box[1]-6 && z<r.box[3]+6 && lineDistance(x,z,r.points)<5);
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) {
    // A roof's middle lies in the cell and on a ground: a cell no ground reaches holds none.
    const cell=[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL];
    if (!grounds.some(q=>overlaps(q.box,cell) && ringMayTouchBox(q.outer,cell))) continue;
    const box=[i*CELL-EDGE,j*CELL-EDGE,(i+1)*CELL+EDGE,(j+1)*CELL+EDGE];
    for (const r of oncePerPicture(tile.imagery,`roofs ${i},${j}`,box,()=>roofsIn(tile,i,j))) {
      if (!grounds.some(q=>insideShape(r.x,r.z,q)) || blocked(r.x,r.z) || !r.cloth && groundVisible(tile.lidar?.vehicles,r)) continue;
      out.push(r);
    }
  }
  return out;
}
