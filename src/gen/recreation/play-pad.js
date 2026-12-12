import {areaOf,convexHull,depthInside,meet,rectFrame,ringArea,shapes} from './geometry.js';
import {concreteOf,halfOf} from '../streetscape/walks.js';
import {corridor} from '../ground/clip.js';
import {lightness} from './palette.js';

// Coarse tracings of a rounded pad can be several metres off. Look across
// the expected edge in equal steps around an ellipse. Require an actual
// transition from light, bare fill to darker ground or vegetation on most
// of the perimeter. Keep rectangular, concave and divided pads as mapped.
export function playOutline(p,im) {
  const ring=p.outer,f=rectFrame(ring),area=areaOf(p);
  if (!im || p.holes?.length || ring.length<6 || ring.length>20 || f.hv<4 || f.hu>46 ||
      area<.96*Math.abs(ringArea(convexHull(ring))) || area>3.5*f.hu*f.hv || area<2.45*f.hu*f.hv) return ring;
  const n=32,edge=[],c=[0,0,0];
  for (let i=0;i<n;i++) {
    const a=i*Math.PI*2/n,u=f.hu*Math.cos(a),v=f.hv*Math.sin(a),l=Math.hypot(u,v);
    const at=d=>f.at(u*(1+d/l),v*(1+d/l)),reach=Math.min(5,l*.3);
    let best=null;
    for (let d=-reach;d<=reach;d+=.5) {
      const inside=at(d-1.25),outside=at(d+1.25);
      if (!im.color(...inside,c)) continue;
      const lum=lightness(c),leaf=im.ndvi(...inside);
      if (!(lum>115 && leaf!=null && leaf<.16) || !im.color(...outside,c)) continue;
      const contrast=lum-lightness(c),gain=(im.ndvi(...outside) ?? leaf)-leaf;
      if (gain<.08 && (contrast<18 || gain<.005 || lightness(c)<100)) continue;
      const score=Math.min(60,contrast)+Math.min(.35,gain)*130-4*Math.abs(d);
      if (score>15 && (!best || score>best.score)) best={d,score};
    }
    edge.push({at,d:best?.d});
  }
  const hits=edge.map((a,i)=>a.d!=null?i:-1).filter(i=>i>=0);
  if (hits.length<n*.44 || new Set(hits.map(i=>i>>3)).size<3) return ring;
  // Interpolate across shadows and path openings. A five-sample filter
  // keeps individual patches of equipment from putting a notch in the rim.
  const outer=edge.map(({at},i)=>{
    let sum=0,weight=0;
    for (let k=-2;k<=2;k++) {
      const d=edge[(i+n+k)%n].d;
      if (d==null) continue;
      sum+=d*(3-Math.abs(k));weight+=3-Math.abs(k);
    }
    return at(sum/Math.max(weight,6));
  });
  if (Math.abs(Math.abs(ringArea(outer))/area-1)>.24) return ring;
  return outer;
}

// Paths retain their material and width all the way into the play area.
// Extend a path end only if it points into the pad and has a clear run.
export function playAccess(paths,shape,blocked) {
  const access=[],zones=[];
  for (const w of paths) {
    if (w.bridge || w.sidewalk || w.crosswalk || w.points.length<2) continue;
    const points=w.points.slice(),half=halfOf(w);
    for (const k of [0,points.length-1]) {
      const a=w.points[k],b=w.points[k===0?1:k-1],dx=a[0]-b[0],dz=a[1]-b[1],l=Math.hypot(dx,dz);
      const d=depthInside(...a,shape);
      if (l<.05 || d>1.8 || d< -4) continue;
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
