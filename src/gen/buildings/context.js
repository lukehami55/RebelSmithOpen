// Spatial queries over one tile's vectors, all limited to a short reach so that
// neighbouring tiles agree about buildings near their shared edge.
import {nearestOnLine,inside} from './poly.js';
import {overlaps} from '../../data/geography.js';

export const REACH=42;
const WEIGHT={residential:1,living_street:1,unclassified:.9,tertiary:.8,unknown:.45,secondary:.62,primary:.5,trunk:.2,motorway:0,track:.4,service:.5};
const CELL=32;

function bins(items,boxOf) {
  const map=new Map();
  for (const item of items) {
    const [w,n,e,s]=boxOf(item);
    for (let j=Math.floor(n/CELL);j<=Math.floor(s/CELL);j++) for (let i=Math.floor(w/CELL);i<=Math.floor(e/CELL);i++) {
      const k=i*4099+j;
      const list=map.get(k);
      if (list) list.push(item);else map.set(k,[item]);
    }
  }
  return (x,z,r)=>{
    const out=new Set();
    for (let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) for (let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) {
      for (const item of map.get(i*4099+j) ?? []) out.add(item);
    }
    return out;
  };
}

export function createContext(tile) {
  const v=tile.vectors,around=tile.vectors.nearBuildings ?? v.buildings;
  const buildings=around.filter(b=>!b.part && !b.towerReplacement && b.area>6);
  const nearB=bins(buildings,b=>b.box),nearR=bins(v.roads.filter(r=>!r.bridge || r.level<=0),r=>r.box);
  const parking=v.parking,zones=v.zones,green=[...v.land];
  const aisle=r=>r.cls==='service' && r.service==='parking_aisle';
  const roadWeight=r=>r.cls==='service'?(r.service==='alley'?0:r.service==='driveway'?.35:r.service==='parking_aisle'?.2:.5):(WEIGHT[r.cls] ?? .3)*(r.link?.3:1);

  function zoneAt(x,z) {
    const out={residential:false,commercial:false,retail:false,industrial:false,education:false,campus:false,religious:false,medical:false};
    for (const p of zones) {
      const [w,n,e,s]=p.box;
      if (x<w || z<n || x>e || z>s || !inside(x,z,p.outer) || p.holes?.some(h=>inside(x,z,h))) continue;
      if (p.subtype==='residential') out.residential=true;
      else if (p.subtype==='developed') {
        if (/retail/.test(p.kind)) out.retail=true;
        else if (/industrial|works|depot|brownfield|railway/.test(p.kind)) out.industrial=true;
        else if (/commercial/.test(p.kind)) out.commercial=true;
      } else if (p.subtype==='education') {out.education=true;if (/^(university|college)$/.test(p.kind)) out.campus=p.name || p.id || true;}
      else if (p.subtype==='religious') out.religious=true;
      else if (p.subtype==='medical') out.medical=true;
      else if (p.subtype==='transportation') out.industrial=true;
    }
    return out;
  }
  // What pavement measures here: the low side of the streets' own index, below overhanging crowns.
  let level=null;
  const pavementLevel=im=>{
    if (level===null) {
      const list=[];
      for (const r of v.roads) for (let i=1;i<r.points.length;i++) {
        const [a,b]=[r.points[i-1],r.points[i]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6);
        for (let k=0;k<n;k++) {const q=im.ndvi(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);if (q!=null) list.push(q);}
      }
      list.sort((p,q)=>p-q);
      level=list.length<30?0:list[Math.floor(list.length*.35)];
    }
    return level;
  };
  const c=[0,0,0];
  const pavedAt=(x,z)=>{
    const im=tile.imagery;
    if (!im?.ndvi) return false;
    const threshold=pavementLevel(im)+.075,q=im.ndvi(x,z);
    if (q==null || q>threshold || !im.color(x,z,c)) return false;
    const max=Math.max(c[0],c[1],c[2]);
    return (max-Math.min(c[0],c[1],c[2]))/Math.max(30,max)<.22;
  };
  /** Green in infrared, against what the streets here measure: true, false, or null without a picture. */
  const vegAt=(x,z)=>{
    if (!tile.imagery?.ndvi) return null;
    const threshold=pavementLevel(tile.imagery)+.14,q=tile.imagery.ndvi(x,z);
    return q==null?null:q>threshold;
  };
  const inParking=(x,z)=>parking.some(p=>x>p.box[0] && z>p.box[1] && x<p.box[2] && z<p.box[3] && inside(x,z,p.outer));

  /** Nearest public road and a list of nearby ones with their closest points. */
  function roadsNear(x,z,reach=60) {
    const list=[];
    for (const r of nearR(x,z,reach)) {
      if (!overlaps(r.box,[x-reach,z-reach,x+reach,z+reach])) continue;
      const hit=nearestOnLine(x,z,r.points);
      if (hit && hit.d<reach) list.push({road:r,...hit,weight:roadWeight(r)});
    }
    return list.sort((a,b)=>a.d-b.d);
  }
  function aislesNear(box,reach=26) {
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2,r=Math.max(box[2]-box[0],box[3]-box[1])/2+reach;
    const out=[];
    for (const road of nearR(x,z,r)) if (aisle(road) && overlaps(road.box,[box[0]-reach,box[1]-reach,box[2]+reach,box[3]+reach])) out.push(road);
    return out;
  }
  return {buildings,nearBuildings:(x,z,r)=>nearB(x,z,r),roadsNear,aislesNear,zoneAt,inParking,pavedAt,vegAt,parking,green};
}

/** Share of a lot or aisle in front of each of four sides of a rectangle in frame f. A deep apron of pavement in the picture counts where nothing is mapped. */
export function lotSides(ctx,f,[u0,v0,u1,v1],aisles,look=false) {
  const sides=[[u1,v0,u1,v1,1,0],[u0,v1,u1,v1,0,1],[u0,v0,u0,v1,-1,0],[u0,v0,u1,v0,0,-1]];
  // Back drives are one lane deep; a customers' lot runs on past 30 m.
  const seen=(a0,b0,a1,b1,du,dv)=>{
    if (!look) return 0;
    let n=0,hit=0;
    for (let i=0;i<7;i++) {
      const t=(i+.5)/7,u=a0+(a1-a0)*t,v=b0+(b1-b0)*t;
      n++;
      // Five hits are enough, two misses rule out this transect.
      let yes=0,no=0;
      for (let o=8;o<=33;o+=5) {
        const [x,z]=f.world(u+du*o,v+dv*o);
        if (ctx.pavedAt(x,z)) {if (++yes===5) {hit++;break;}}
        else if (++no===2) break;
      }
    }
    return hit/n*.7;
  };
  return sides.map(([a0,b0,a1,b1,du,dv])=>{
    let n=0,hit=0;
    for (let i=0;i<7;i++) for (const o of [7,16]) {
      const t=(i+.5)/7,[x,z]=f.world(a0+(a1-a0)*t+du*o,b0+(b1-b0)*t+dv*o);
      n++;
      if (ctx.inParking(x,z)) hit+=1;
      else if (aisles.some(r=>{
        if (r.box && (x<r.box[0]-8 || x>r.box[2]+8 || z<r.box[1]-8 || z>r.box[3]+8)) return false;
        const h=nearestOnLine(x,z,r.points);return h && h.d<8;
      })) hit+=.8;
    }
    return Math.max(hit/n,seen(a0,b0,a1,b1,du,dv));
  });
}
