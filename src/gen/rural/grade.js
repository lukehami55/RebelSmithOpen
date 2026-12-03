import {area,at,boxRing,clamp,owns,rect,register,touches} from './layout.js';
import {cut,meet} from '../recreation/geometry.js';
import {planeOf} from '../recreation/grade.js';

export function airGround(tile,air) {
  const window=area(boxRing(tile.padded ?? tile.bounds)),prior=[];
  const order={runway:0,helipad:1,taxiway:2,taxilane:2,apron:3};
  for (const o of air.filter(o=>o.shapes).sort((a,b)=>order[a.kind]-order[b.kind])) {
    for (const shape of o.shapes) {
      if (!touches(shape.box,window.box)) continue;
      const clip=meet(shape,window),blocked=prior.filter(p=>touches(p.box,shape.box));
      for (const q of clip.flatMap(v=>blocked.length?cut(v,...blocked):[v])) {
        const local=area(q.outer,q.holes);
        register(tile,local,o.finish);prior.push({...local,finish:o.finish});
        (tile.airGround ??=[]).push({...local,use:o.kind==='apron'?'parking':'road'});
        // Grade short, globally aligned portions from shared DEM samples. A single plane
        // fitted to the full kilometre-long runway exceeds the available survey window.
        const [w,n,e,s]=local.box,raw=tile.rawHeight;
        for (let z=Math.floor(n/48)*48;z<s;z+=48) for (let x=Math.floor(w/48)*48;x<e;x+=48) {
          for (const part of meet(local,area(boxRing([x,z,x+48,z+48])))) {
            const px=x+24,pz=z+24,k=20,plane={x:px,z:pz,y:raw(px,pz),sx:clamp((raw(px+k,pz)-raw(px-k,pz))/(2*k),-.018,.018),sz:clamp((raw(px,pz+k)-raw(px,pz-k))/(2*k),-.018,.018)};
            (tile.kitPads ??=[]).push({outline:part,plane,ease:5});
          }
        }
      }
    }
  }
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
