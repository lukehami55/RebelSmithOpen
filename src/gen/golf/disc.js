// Disc golf. The sources name a course with one point; none of them carries tees or baskets, and a basket is smaller than a
// pixel. So: holes are laid out by rule inside the park that holds the point, on a lattice fixed in the world, and a tee
// moves onto a pad-sized bright spot where the picture shows one. Their number and order are never claimed.
import {anchorOf,toAnchor,fromAnchor} from '../../core/anchor.js';
import {hashPoint,rng} from '../../core/rng.js';
import {areaOf,depthInside,insideShape,lineDistance,ringDistance,yawZ} from '../recreation/geometry.js';
import {lightness} from '../recreation/palette.js';

const CELL=74,REACH=400,SHARE=.42;
const PARK=/^(park|recreation_ground|village_green|school|college|university)$/;

/** Courses near a tile: [{x,z,park}] */
export function discCourses(tile,join) {
  const out=[],parks=join((tile.vectors.grounds ?? []).filter(p=>PARK.test(p.kind) && areaOf(p)>15000));
  for (const p of tile.vectors.discGolf ?? []) {
    let best=null;
    for (const g of parks) {
      const d=insideShape(p.x,p.z,g)?0:ringDistance(p.x,p.z,g.outer);
      if (d<160 && (!best || d<best.d || d===best.d && areaOf(g)<areaOf(best.g))) best={d,g};
    }
    if (best && !out.some(q=>q.park===best.g)) out.push({x:p.x,z:p.z,id:p.id,park:best.g});
  }
  return out;
}

export function planDisc(courses,tile) {
  const v=tile.vectors,out=[],solid=[...v.nearBuildings,...v.parking,...v.water,...v.pitches,...v.playgrounds,...v.pools,...(v.golf ?? []).filter(g=>g.kind!=='golf_course')];
  const inBox=(b,x,z,m)=>x>b[0]-m && x<b[2]+m && z>b[1]-m && z<b[3]+m;
  const free=(x,z,m,park)=>depthInside(x,z,park)>6 && !solid.some(p=>inBox(p.box,x,z,m) && (insideShape(x,z,{outer:p.outer,holes:p.holes ?? []}) || ringDistance(x,z,p.outer)<m)) &&
    !v.roads.some(w=>!w.bridge && inBox(w.box,x,z,9) && lineDistance(x,z,w.points)<8) && !v.paths.some(w=>!w.bridge && inBox(w.box,x,z,4) && lineDistance(x,z,w.points)<2.6);
  for (const c of courses) {
    const r={kind:'disc',id:String(c.id),sport:'disc golf',regions:[],paint:[],pieces:[],fences:[]},[w,n,e,s]=tile.bounds.map((q,i)=>i<2?q-110:q+110);
    const a=anchorOf(tile.origin),[u0,v0]=toAnchor(w,n,a),[u1,v1]=toAnchor(e,s,a);
    for (let j=Math.floor(v0/CELL);j*CELL<v1;j++) for (let i=Math.floor(u0/CELL);i*CELL<u1;i++) {
      const random=rng(hashPoint(i*CELL+.5,j*CELL+.5,77));
      if (random()>SHARE) continue;
      let [x,z]=fromAnchor((i+.25+.5*random())*CELL,(j+.25+.5*random())*CELL,a);
      if (Math.hypot(x-c.x,z-c.z)>REACH) continue;
      const pad=padIn(tile,...fromAnchor(i*CELL+10,j*CELL+10,a),CELL-20,(a,b)=>free(a,b,3,c.park));
      if (pad) {x=pad[0];z=pad[1];}
      if (!free(x,z,4,c.park)) continue;
      // The throw runs where the ground is clear.
      let hole=null;
      const start=random()*Math.PI*2;
      for (let k=0;k<9 && !hole;k++) {
        const a=start+k*2.4,l=52+random()*38,bx=x+Math.cos(a)*l,bz=z+Math.sin(a)*l;
        if (free(bx,bz,5,c.park) && free((x+bx)/2,(z+bz)/2,1,c.park)) hole={a,bx,bz};
      }
      if (!hole) continue;
      const dx=Math.cos(hole.a),dz=Math.sin(hole.a),yaw=yawZ(dx,dz);
      r.pieces.push({kind:'golf.discTee',x,z,yaw,dy:.02,r:0},{kind:'golf.discBasket',x:hole.bx,z:hole.bz,yaw:random()*6.28,r:.3,h:1.6,id:`basket${i},${j}`},
        {kind:'golf.discSign',x:x-dz*1.3-dx*.6,z:z+dx*1.3-dz*.6,yaw:yawZ(-dx,-dz),variant:[0,3,5][Math.floor(random()*3)],box:[.25,.1],h:1.6,id:`sign${i},${j}`});
      r.paint.push({worn:{x:x+dx*2.6,z:z+dz*2.6,ux:dx,uz:dz,ru:1.7,rv:.9,strength:.6}},{worn:{x:hole.bx,z:hole.bz,ux:dx,uz:dz,ru:1.7,rv:1.6,strength:.5}});
    }
    if (r.pieces.length) out.push(r);
  }
  return out;
}

/** The best pad-sized bright grey spot on grass in a square, or null. */
export function padIn(tile,x0,z0,size,ok) {
  if (!tile.imagery) return null;
  let best=null;
  const c=[0,0,0],at=(x,z)=>tile.imagery.color(x,z,c)?lightness(c):NaN;
  for (let z=z0;z<z0+size;z+=1.2) for (let x=x0;x<x0+size;x+=1.2) {
    const m=at(x,z);
    if (!(m>135)) continue;
    const grey=(Math.max(...c)-Math.min(...c))/(Math.max(...c)+1),leaf=tile.imagery.ndvi(x,z);
    if (grey>.17 || leaf>.08) continue;
    let rim=0,high=0,green=0;
    for (let k=0;k<12;k++) {
      const a=k/12*Math.PI*2,q=at(x+Math.cos(a)*4.2,z+Math.sin(a)*4.2);
      rim+=q;high=Math.max(high,q);
      if (tile.imagery.ndvi(x+Math.cos(a)*4.2,z+Math.sin(a)*4.2)>.1) green++;
    }
    const gain=m-rim/12;
    if (gain>30 && m-high>8 && green>=10 && (!best || gain>best[2]) && ok(x,z)) best=[x,z,gain];
  }
  return best;
}
