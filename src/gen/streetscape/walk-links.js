import {dist,lengthOf,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

// A short branch between shared-use trails need not carry the trunk's
// full width. Measure only where both edges are visible, with room for
// registration error on either side of the mapped centre.
export function branchHalf(path,near,im,half) {
  if (path.width || path.oneway || path.cls!=='cycleway' || !im?.color || lengthOf(path.points)>34) return half;
  const ends=[path.points[0],path.points.at(-1)];
  if (!ends.every(p=>near.some(w=>project(w.points,...p)?.distance<.45))) return half;
  const widths=[];
  for (const {x,z,dx,dz} of samples(path.points,1.5).slice(2,-2)) {
    let first,last,n=0;
    for (let j=-6;j<=6;j++) {
      const u=x-dz*j*.5,v=z+dx*j*.5,c=im.color(u,v);
      if (!c) {n=0;break;}
      if (Math.max(...c)-Math.min(...c)>24 || Math.min(...c)<85 || im.ndvi?.(u,v)>.14) continue;
      first??=j;last=j;n++;
    }
    if (n>=2 && first>-6 && last<6 && first<=1 && last>=-1 && last-first<n+1) widths.push(.5*n);
  }
  if (widths.length<3) return half;
  const width=widths.sort((a,b)=>a-b)[(widths.length-1)>>1];
  return Math.min(half,Math.max(.9,width/2));
}

// Mapped links can terminate halfway around a corner, even after the
// crossing has joined them. Keep the junction and its receiving walk.
// Only prune the free tail, never a path to a building, stop or next way.
export function walkRoute(path,near,tile) {
  const {imagery:im,vectors}=tile;
  if (!im?.color || path.cls!=='footway' || path.name || path.width || path.crosswalk) return path.points;
  const feedsBranch=(points,len)=>near.some(w=>[w.points[0],w.points.at(-1)].some(p=>{
    const q=project(points,...p);
    return q?.distance<.6 && q.s>.6 && q.s<len-.6;
  }));
  const destination=p=>near.some(w=>project(w.points,...p)?.distance<1.25) ||
    (vectors.busStops ?? []).some(w=>w.point && dist(w.point,p)<5) ||
    (vectors.crossings ?? []).some(w=>dist(w.point ?? w,p)<3) ||
    (vectors.nearBuildings ?? []).some(w=>w.box && overlaps(w.box,[...p,...p],4)) ||
    (vectors.parking ?? []).some(w=>w.box && overlaps(w.box,[...p,...p],2));
  if (path.sidewalk) {
    for (const reverse of [false,true]) {
      const points=reverse?path.points.toReversed():path.points,end=points[0];
      if (destination(end)) continue;
      const len=lengthOf(points);
      let cut=Infinity;
      for (const w of near) {
        // A short sidewalk section often connects the mapped crossing
        // to the through walk, with the join inside the latter's way.
        if (!w.crosswalk && !(w.sidewalk && lengthOf(w.points)<5 && near.some(c=>c.crosswalk &&
          [w.points[0],w.points.at(-1)].some(p=>project(c.points,...p)?.distance<.5)))) continue;
        for (const p of [w.points[0],w.points.at(-1)]) {
          const q=project(points,...p);
          if (q?.distance<.5 && q.s>3 && q.s<13 && len-q.s>14) cut=Math.min(cut,q.s);
        }
      }
      if (!Number.isFinite(cut) || feedsBranch(points,cut)) continue;
      const tail=samples(slice(points,0,cut),1).slice(0,-2);
      // A well lit band of concrete past the join supports a continuation.
      if (!tail.every(({x,z})=>{
        const c=im.color(x,z);
        return c && (Math.max(...c)<90 || Math.max(...c)-Math.min(...c)>24 || im.ndvi?.(x,z)>.14);
      })) continue;
      const kept=slice(points,cut,len);
      return reverse?kept.reverse():kept;
    }
  } else if (!path.surface && lengthOf(path.points)<100) {
    // A shortcut over bare ground can duplicate a continuous sidewalk
    // round a parcel. Keep it if either end would become disconnected.
    const joins=p=>near.filter(w=>w.sidewalk && project(w.points,...p)?.distance<.6);
    const a=joins(path.points[0]),b=joins(path.points.at(-1));
    const bypass=a.some(u=>b.some(v=>u===v || [u.points[0],u.points.at(-1)].some(p=>project(v.points,...p)?.distance<.6)));
    if (!bypass || feedsBranch(path.points,lengthOf(path.points)) ||
      near.some(w=>w.crosswalk && w.points.some(p=>project(path.points,...p)?.distance<1)) ||
      (vectors.busStops ?? []).some(s=>s.point && project(path.points,...s.point)?.distance<4)) return path.points;
    const rows=samples(path.points,2).slice(1,-1);
    const bare=rows.filter(({x,z,dx,dz})=>[-.8,0,.8].every(d=>{
      const c=im.color(x-dz*d,z+dx*d);
      return c && c[0]>80 && c[0]>=c[1]-3 && c[1]>c[2] && c[0]-c[2]>22;
    }));
    if (rows.length>=6 && bare.length>=rows.length*.75) return null;
  }
  return path.points;
}
