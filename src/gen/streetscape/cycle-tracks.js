import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,project,slice} from '../../core/line.js';
import {bikeSymbol} from './paint.js';
import {sampleBands} from './read-band.js';
import {paintArrow} from '../ground/lots/lettering.js';

const white=[.86,.86,.83];
export function cycleTracks(tile) {
  const out=[];
  for (const path of tile.vectors.paths ?? []) {
    if (path.cls!=='cycleway' || path.bridge || path.crosswalk || !overlaps(path.box,tile.bounds,20) || /dirt|gravel|unpaved/.test(path.surface)) continue;
    const near=tile.network.edges.filter(e=>!e.bridge && !e.freeway && e.rank>=4 && overlaps(e.box,path.box,e.half+9));
    if (!near.length) continue;
    const length=lengthOf(path.points),n=Math.ceil(length/3),width=Math.min(3,Math.max(1.4,path.width ?? 1.9));
    let run=[];
    const flush=()=>{
      // A shared path beside a street keeps its own finish: only one-way tracks, tracks within the street and green ones are marked.
      const marked=run.length>=3 && (path.oneway || run.filter(r=>r.green).length>2 || run.filter(r=>r.onStreet).length>run.length*.6);
      if (marked) {
        const from=length*run[0].i/n,to=length*(run.at(-1).i+1)/n,points=slice(path.points,from,to);
        for (let s=from+Math.min(9,(to-from)/2);s<to-2;s+=36) {
          const q=pointAt(path.points,s),first=run[0];
          const sign=path.oneway?Math.sign(path.oneway): (first.e.oneway?1:first.h.side)*Math.sign(first.dot);
          out.push({...q,dx:q.dx*sign,dz:q.dz*sign,points:s===from+Math.min(9,(to-from)/2)?points:null,width,
            ranges:run.filter((r,i)=>r.green && (run[i-1]?.green || run[i+1]?.green)).map(r=>[(r.i-run[0].i)*length/n,(r.i-run[0].i+1)*length/n])});
        }
      }
      run=[];
    };
    for(let i=0;i<n;i++){
      const p=pointAt(path.points,length*(i+.5)/n);
      if (!overlaps([p.x,p.z,p.x,p.z],tile.bounds,45)) {flush();continue;}
      let hit=null;
      for(const e of near){
        if (!overlaps(e.box,[p.x,p.z,p.x,p.z],e.half+9)) continue;
        const h=project(e.points,p.x,p.z),dot=h.dx*p.dx+h.dz*p.dz;
        if (h.s<.1 || h.s>e.length-.1 || Math.abs(dot)<.91 || h.distance<Math.max(2.6,e.half-4) || h.distance>e.half+8 || hit && h.distance>=hit.h.distance) continue;
        hit={e,h,dot};
      }
      if (!hit || !['road','path','sidewalk'].includes(tile.surfaceAt(p.x,p.z))) {flush();continue;}
      const stripe=sampleBands(tile.imagery,hit.h,hit.h.side,hit.h.distance+width/2,true,false)[0];
      run.push({...hit,i,onStreet:tile.surfaceAt(p.x,p.z)==='road',green:stripe && Math.abs(stripe.centre-hit.h.distance)<width*.6});
    }
    flush();
  }
  return out;
}
export function paintTracks(paint,tracks,tile) {
  // Mapped tracks often fall inside a road width that was measured curb to curb.
  paint.over=tile.height;
  for (const p of tracks) {
    if (p.points) {
      paint.lift=.004;
      paint.ribbon(p.points,0,p.width,[.16,.17,.17]);
      paint.lift=.009;
      for (const [a,b] of p.ranges) paint.ribbon(p.points,0,p.width,[.125,.41,.225],a,b);
      for (const side of [-1,1]) paint.ribbon(p.points,side*(p.width/2-.06),.1,white);
    }
    paint.lift=.015;
    bikeSymbol(paint,p);
    paintArrow(paint,{...p,x:p.x+p.dx*2.15,z:p.z+p.dz*2.15},white);
  }
  paint.lift=0;paint.over=null;
}
