import {areaOf,depthInside,meet,shapes} from './geometry.js';
import {concreteOf,halfOf} from '../streetscape/walks.js';
import {corridor} from '../ground/clip.js';

// Paths retain their material and width all the way into the play area.
// Extend a path end only if it points into the pad and has a clear run.
export function playAccess(paths,shape,blocked) {
  const access=[],zones=[];
  for (const w of paths) {
    if (w.bridge || w.tunnel || w.crosswalk || w.points.length<2) continue;
    const points=w.points.slice(),half=halfOf(w);
    for (const k of [0,points.length-1]) {
      const a=w.points[k],b=w.points[k===0?1:k-1],dx=a[0]-b[0],dz=a[1]-b[1],l=Math.hypot(dx,dz);
      const d=depthInside(...a,shape);
      if (w.sidewalk || l<.05 || d>1.8 || d< -4) continue;
      const at=t=>[a[0]+dx*t/l,a[1]+dz*t/l];
      for (let t=.5;t<=6;t+=.5) {
        const p=at(t);
        if (blocked(...p)) break;
        if (depthInside(...p,shape)>1.8) {points[k]=p;break;}
      }
    }
    // Keep only the portion crossing the pad or its immediate approach.
    const finish=concreteOf(w)?'concrete':/gravel|dirt|unpaved/.test(w.surface)?'gravel':'asphalt';
    const reaches=shapes(corridor(points,half,{cap:'round'}));
    const cuts=reaches.flatMap(s=>meet(s,shape));
    if (!cuts.some(q=>areaOf(q)>.7)) continue;
    for (const q of cuts) zones.push({shape:q,finish,access:true});
    for (const k of [0,points.length-1]) if (points[k]!==w.points[k]) {
      const link=[w.points[k],points[k]];
      for (const q of shapes(corridor(link,half,{cap:'round'}))) zones.push({shape:q,finish,access:true});
    }
    access.push({points,half});
  }
  return {access,zones};
}
