import {pointAt,project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {polygonRegion} from '../ground/clip.js';
import {insideShape} from '../recreation/geometry.js';
import {lightness} from '../recreation/palette.js';

// Only widen at a mapped stop or bay with a bounded paved recess in the verge.
export function busBays(tile,edges) {
  if (!tile.imagery) return [];
  const out=[];
  for (const e of edges) {
    const tag=e.streetTags?.bus_bay;
    if (e.bridge || e.freeway || e.rank<4 || !overlaps(e.box,tile.padded,9)) continue;
    const tagged=/^(right|left|both|yes)$/.test(tag);
    const stops=(tile.vectors.busStops ?? tile.vectors.landmarks ?? []).filter(p=>p.point && /^(bus_stop|bus_shelter)$/.test(p.kind) && overlaps(e.box,[...p.point,...p.point],e.half+7))
      .map(p=>project(e.points,...p.point)).filter(q=>q.distance>e.half-1 && q.distance<e.half+7);
    for (const side of tagged?(tag==='both'?[-1,1]:[tag==='left'?-1:1]):new Set(stops.map(q=>q.side))) {
      let run=[];
      const flush=()=>{
        if (run.length>=5 && run.length<=24 && (tagged || stops.some(q=>q.side===side && q.s>run[0].s-3 && q.s<run.at(-1).s+3))) {
          const points=run.map(({x,z,dx,dz},i)=>{const w=Math.min(2.8,i*1.25,(run.length-1-i)*1.25)+e.half-.1;return [x-dz*side*w,z+dx*side*w];});
          const inner=run.map(p=>[p.x-p.dz*side*(e.half-.35),p.z+p.dx*side*(e.half-.35)]);
          out.push(polygonRegion([{outer:[...inner,...points.reverse()]}]));
        }
        run=[];
      };
      for (let s=e.trimA+2;s<e.length-e.trimB-2;s+=2.5) {
        const p=pointAt(e.points,s),at=d=>[p.x-p.dz*d*side,p.z+p.dx*d*side],q=at(e.half+2),c=tile.imagery.color(...q),ref=tile.imagery.color(...at(e.half-1));
        if (c && ref && Math.abs(lightness(c)-lightness(ref))<30 && (tile.imagery.ndvi(...q) ?? 1)<.1 && tile.imagery.ndvi(...at(e.half+4.5))>.17 &&
          ![...tile.vectors.parking,...tile.vectors.nearBuildings].some(a=>insideShape(...q,a))) run.push({...p,s});
        else flush();
      }
      flush();
    }
  }
  return out;
}
