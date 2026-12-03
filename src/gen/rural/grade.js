import {area,at,clamp,register,touches} from './layout.js';
import * as clip from '../ground/clip.js';
import {planeOf} from '../recreation/grade.js';

export function airGround(tile,air) {
  const bounds=tile.padded ?? tile.bounds,window=clip.rectRegion(bounds),groups=new Map();
  const order={runway:0,helipad:1,taxiway:2,taxilane:2,apron:3};
  for (const o of air.filter(o=>o.shapes).sort((a,b)=>order[a.kind]-order[b.kind])) {
    const use=o.kind==='apron'?'parking':'road',key=order[o.kind]+' '+o.finish;
    if (!groups.has(key)) groups.set(key,{finish:o.finish,use,shapes:[]});
    for (const q of o.shapes) if (touches(q.box,bounds)) groups.get(key).shapes.push(q);
  }
  const metres=q=>area(clip.fromRing(q.outer),q.holes.map(clip.fromRing));
  const prior=[],pavement=[];
  for (const {finish,use,shapes} of groups.values()) {
    if (!shapes.length) continue;
    const region=clip.subtract(clip.intersect(clip.polygonRegion(shapes),window),prior);
    if (!region.length) continue;
    prior.push(...region);
    for (const q of clip.toPolygons(region)) {
      const local=metres(q);pavement.push(local);register(tile,local,finish);
      (tile.airGround ??=[]).push({...local,use});
    }
  }
  // All adjoining pavement shares a DEM plane within a survey cell, independently of finish.
  const raw=tile.rawHeight,planes=new Map();
  for (const local of pavement) {
    const [w,n,e,s]=local.box;
    for (let z=Math.floor(n/96)*96;z<s;z+=96) for (let x=Math.floor(w/96)*96;x<e;x+=96) {
      const box=[x,z,x+96,z+96],key=x+','+z;
      let parts;
      if (w>=x && e<=x+96 && n>=z && s<=z+96) parts=[local];
      else {
        const ring=local.holes.length?null:clipSimple(local.outer,box);
        parts=ring?(ring.length>=3?[area(ring)]:[]):clip.toPolygons(clip.intersect(clip.polygonRegion([local]),clip.rectRegion(box))).map(metres);
      }
      if (!parts.length) continue;
      let plane=planes.get(key);
      if (!plane) {
        const px=x+48,pz=z+48,k=32;
        plane={x:px,z:pz,y:raw(px,pz),sx:clamp((raw(px+k,pz)-raw(px-k,pz))/(2*k),-.018,.018),sz:clamp((raw(px,pz+k)-raw(px,pz-k))/(2*k),-.018,.018)};
        planes.set(key,plane);
      }
      for (const outline of parts) (tile.kitPads ??=[]).push({outline,plane,ease:5});
    }
  }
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
