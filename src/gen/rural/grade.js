import {partitionPavement} from './pavement.js';
import {area,at,clamp,register} from './layout.js';
import * as clip from '../ground/clip.js';
import {planeOf} from '../recreation/grade.js';

const pavementCache=new WeakMap();
export function airGround(tile,air) {
  const bounds=tile.padded??tile.bounds,key=bounds.join(',');
  let cached=pavementCache.get(air);
  if(cached?.key!==key){
    cached={key,...pavementGeometry(bounds,air)};pavementCache.set(air,cached);
  }
  for(const {shape,use,finish} of cached.surfaces){
    register(tile,shape,finish);(tile.airGround??=[]).push({...shape,use});
  }
  const raw=tile.rawHeight;
  for(const [x,z,parts] of cached.cells){
    const px=x+32,pz=z+32,k=30;
    const plane={x:px,z:pz,y:raw(px,pz),sx:clamp((raw(px+k,pz)-raw(px-k,pz))/(2*k),-.018,.018),sz:clamp((raw(px,pz+k)-raw(px,pz-k))/(2*k),-.018,.018)};
    for(const outline of parts)(tile.kitPads??=[]).push({outline,plane,ease:5});
  }
}
function pavementGeometry(bounds,air) {
  const surfaces=partitionPavement(bounds,air),cells=new Map();
  const metres=q=>area(clip.fromRing(q.outer),q.holes.map(clip.fromRing));
  // Cells end on tile edges and are read inside the halo, so neighbours lay the same plane.
  // All adjoining pavement shares a DEM plane within a survey cell, independently of finish.
  for (const {shape:local} of surfaces) {
    const [w,n,e,s]=local.box;let region;
    for (let z=Math.floor(n/64)*64;z<s;z+=64) for (let x=Math.floor(w/64)*64;x<e;x+=64) {
      const box=[x,z,x+64,z+64],key=x+','+z;
      let parts;
      if (w>=x && e<=x+64 && n>=z && s<=z+64) parts=[local];
      else {
        const ring=local.holes.length?null:clipSimple(local.outer,box);
        parts=ring?(ring.length>=3?[area(ring)]:[]):clip.toPolygons(clip.intersect(region??=clip.polygonRegion([local]),clip.rectRegion(box))).map(metres);
      }
      if (!parts.length) continue;
      if(!cells.has(key))cells.set(key,[x,z,[]]);
      cells.get(key)[2].push(...parts);
    }
  }
  // Where two cells reach one lattice point the first wins, so every tile lays them in one order.
  return {surfaces,cells:[...cells.values()].sort((a,b)=>a[1]-b[1] || a[0]-b[0])};
}

// A single crossing pair leaves one connected ring. A concave ring that may split
// takes the polygon-boolean path so disconnected slabs and their holes survive.
function clipSimple(ring,box) {
  for (let j=0;j<4 && ring.length;j++) {
    const axis=j%2,edge=box[j],out=[];
    let a=ring.at(-1),keepA=j<2?a[axis]>=edge:a[axis]<=edge,crossings=0;
    for (const b of ring) {
      const keepB=j<2?b[axis]>=edge:b[axis]<=edge;
      if (keepA!==keepB) {
        if (++crossings>2) return null;
        const t=(edge-a[axis])/(b[axis]-a[axis]);
        out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
      if (keepB) out.push(b);
      a=b;keepA=keepB;
    }
    ring=out;
  }
  return ring;
}
export function minorGround(tile,r) {
  for (const f of r.flats) {
    let plane;
    if (f.ramp) {
      const {x,z,yaw,slope}=r.ramp;
      plane={x,z,y:tile.rawHeight(...at(x,z,yaw,0,1)),sx:-Math.sin(yaw)*slope,sz:-Math.cos(yaw)*slope};
    } else plane=planeOf(tile.rawHeight,f.shape.outer,.045);
    register(tile,f.shape,f.finish,plane);
  }
}
