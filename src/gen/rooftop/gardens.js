import {contour,regionOfMask} from '../ground/contour.js';
import {areaOf,shapes,grow,meet} from '../recreation/geometry.js';
import {centroid} from '../buildings/poly.js';
import {cap} from '../buildings/flat.js';
import {rgb,ROOF} from '../buildings/style.js';
import {decksOf} from './decks.js';

// Trace the planted outline in the roof's frame. Internal islands become holes
// for paved paths, drains and plant rooms. No image samples go to the renderer.
export function gardenShapes(mask,nx,nz,box,step,f) {
  let left=nx,top=nz,right=-1,bottom=-1,n=0;
  for (let k=0;k<mask.length;k++) if (mask[k]===5) {
    const x=k%nx,z=(k-x)/nx;n++;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);
  }
  if (n*step*step<16) return [];
  const w=right-left+1,h=bottom-top+1,m=new Uint8Array(w*h);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) m[j*w+i]=mask[(top+j)*nx+left+i]===5?1:0;
  const rings=contour(m,w,h,box[0]+left*step,box[1]+top*step,step);
  const world=r=>r.map(q=>f.world(...q));
  return shapes(regionOfMask(rings)).filter(q=>areaOf(q)>12).map(q=>{
    const shape={outer:world(q.outer),holes:q.holes.map(world)},[x,z]=centroid(shape.outer);
    return {type:'green',shape,x,z,confidence:.91};
  });
}
export function buildGarden(sink,p,tile) {
  const beds=p.roofObjects.filter(q=>q.shape && q.type==='green');
  if (!beds.length) return;
  const buf=sink.buf('bldgRoof'),seed=p.seed,gravel=rgb('#b4aa99'),leaf=rgb('#72914b');
  for (const d of decksOf(p,tile).filter(q=>!q.slope)) {
    for (const inset of grow(d,-.85,{round:false})) for (const bed of beds) {
      for (const q of meet(bed.shape,inset)) {
        if (areaOf(q)<4) continue;
        for (const border of grow(q,.78)) for (const path of meet(border,inset))
          cap(buf,path.outer,path.holes,d.y+.038,gravel,[ROOF.gravel*256+seed],true,p.reg.frame);
        cap(buf,q.outer,q.holes,d.y+.16,leaf,[ROOF.gravel*256+seed],true,p.reg.frame);
      }
    }
  }
}
