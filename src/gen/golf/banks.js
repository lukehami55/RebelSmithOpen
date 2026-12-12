// Reserve the wet margin for the water kit's own shore, reeds and stones.
// Only the next, dry strip belongs to the course. It plays as rough.
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,cut,grow,join,meet,ringArea} from '../recreation/geometry.js';
import {simplify} from './outline.js';

function dryEdge(shape,{rawHeight,imagery}) {
  const {outer}=shape,side=Math.sign(ringArea(outer)),points=[];
  for (let i=0;i<outer.length;i++) {
    const a=outer[i],b=outer[(i+1)%outer.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.5);
    for (let j=0;j<n;j++) points.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  const n=points.length;
  const rim=points.map(([x,z],i)=>{
    const a=points[(i+n-1)%n],b=points[(i+1)%n],d=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    const nx=side*(b[1]-a[1])/d,nz=side*(a[0]-b[0])/d;
    const rise=rawHeight?Math.abs(rawHeight(x+2*nx,z+2*nz)-rawHeight(x-2*nx,z-2*nz)):0;
    const live=imagery?.ndvi(x,z) ?? 0;
    // Widen at a steep lip or sustained vigorous vegetation.
    const w=Math.min(1.4,(rise || 0)*1.6)+Math.min(1.3,Math.max(0,(live-.26)*6));
    return {nx,nz,w};
  });
  const expanded=points.map(([x,z],i)=>{
    const {nx,nz,w}=rim[i],k=(rim[(i+n-1)%n].w+2*w+rim[(i+1)%n].w)/4;
    return [x+nx*k,z+nz*k];
  });
  return {...shape,outer:simplify(expanded,.18)};
}

export function courseBanks(tile,obs) {
  const banks=[],v=tile.vectors,greens=[...obs.greens,...obs.fairways];
  for (const pond of [...v.water,...(obs.water ?? [])]) {
    if (!overlaps(pond.box,tile.padded,8) || pond.outer.length>400 || areaOf(pond)<25 ||
        Math.max(pond.box[2]-pond.box[0],pond.box[3]-pond.box[1])>260) continue;
    const courses=obs.courses.filter(q=>overlaps(q.box,pond.box,8));
    if (!courses.length && !greens.some(q=>overlaps(q.box,pond.box,8))) continue;
    const wet=grow(pond,1.65),edge=join([...wet,...grow(pond,3).map(s=>dryEdge(s,tile))]);
    for (const shape of edge) {
      const strips=cut(shape,...wet);
      const rough=join(courses.flatMap(q=>strips.flatMap(s=>meet(s,q))));
      banks.push({shape,box:boundsOf(shape.outer),rough});
    }
  }
  return banks;
}
