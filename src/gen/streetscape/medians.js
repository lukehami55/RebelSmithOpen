import {overlaps} from '../../data/geography.js';
import {pointAt,project} from '../../core/line.js';
import {areaOf,boundsOf,centroid,rectFrame,shapes} from '../recreation/geometry.js';
import {corridor,polygonRegion,subtract} from '../ground/clip.js';
import {protectedLanes} from './lane-space.js';
import {decide} from '../../world/feature-evidence.js';
import {readIsland} from './islands.js';
import {lightness} from '../recreation/palette.js';

// A bed has two kerbs. Follow the bounded non-road material between opposing
// carriageways, ending the run wherever an opening returns to pavement.
function section(im,p,q) {
  const d=q.distance,nx=(q.x-p.x)/d,nz=(q.z-p.z)/d,at=r=>[p.x+nx*r,p.z+nz*r];
  const a=im.color(...at(1)),b=im.color(...at(d-1));
  if (!a || !b) return null;
  const ref=(lightness(a)+lightness(b))*.5,warm=(a[0]-a[2]+b[0]-b[2])*.5;
  let start=null,best=null;
  for(let r=2.5;r<=d-2;r+=.45){
    const xy=at(r),c=im.color(...xy),v=im.ndvi(...xy);
    const tone=c && lightness(c);
    if(r<d-2.5 && c && (v>.19 || tone>ref+24 || c[0]-c[2]>warm+14 && c[0]>c[1]*1.01)){
      start??=r;continue;
    }
    if(start!==null){
      const width=r-start,mid=(start+r)/2;
      if(width>=.9 && width<=10 && Math.abs(mid-d/2)<d*.22 && (!best || Math.abs(mid-d/2)<best.error)) best={a:at(start-.15),b:at(r-.23),error:Math.abs(mid-d/2)};
      start=null;
    }
  }
  return best;
}
const CHUNK=8; // steps of 3.2 m: a stretch that touches a tile lies, with both its carriageways, where that tile has the photograph
export function dividedMedians(tile,network) {
  if (!tile.imagery) return [];
  const candidates=network.edges.filter(e=>e.oneway && !e.link && !e.roundabout && !e.roundApproach && !e.freeway && !e.bridge && e.rank>=5 && overlaps(e.box,tile.bounds,32)),out=[];
  for(const e of candidates){
    const others=candidates.filter(o=>e.id<o.id && o.cls===e.cls && (!e.name || !o.name || o.name===e.name) && overlaps(e.box,o.box,34));
    if(!others.length)continue;
    // Read in stretches fixed to the carriageway: what a stretch is filled with is the same in every tile it touches.
    const n=Math.ceil(e.length/3.2),cells=Math.ceil(n/CHUNK),step=e.length/n;
    const crossing=i=>{
      const p=pointAt(e.points,i*step);
      let closest=null;
      for (const o of others) {
        if (!overlaps(o.box,[p.x,p.z,p.x,p.z],34)) continue;
        const q=project(o.points,p.x,p.z);
        if (q.side>=0 || q.s<1 || q.s>o.length-1 || q.distance<7 || q.distance>34 || q.dx*p.dx+q.dz*p.dz>-.91) continue;
        if (!closest || q.distance<closest.distance) closest=q;
      }
      return closest && section(tile.imagery,p,closest);
    };
    let run=[],fill=null;
    const flush=()=>{
      if (run.length>=3) {
        const bed={outer:[...run.map(q=>q.a),...run.map(q=>q.b).reverse()],holes:[]},box=boundsOf(bed.outer),keep=[],crossings=[];
        for (const road of network.edges) if (!road.bridge && overlaps(road.box,box,road.half+1)) keep.push(...protectedLanes(road,.2));
        for (const p of tile.vectors.paths) if (p.crosswalk && overlaps(p.box,box,3)) {
          crossings.push(p);keep.push(corridor(p.points,Math.max(1.15,(p.width ?? 2.5)/2),{cap:'square'}));
        }
        for (const shape of shapes(subtract(polygonRegion([bed]),...keep))) {
          if (areaOf(shape)<3 || rectFrame(shape.outer).hv<.48) continue;
          const [x,z]=centroid(shape.outer);
          const form=rectFrame(shape.outer).hu<5.5 && crossings.some(p=>project(p.points,x,z).distance<7)?'refuge':'median';
          out.push({...shape,...fill,box:boundsOf(shape.outer),x,z,form,curb:.14,apron:.18,mound:0,pitch:2});
        }
      }
      run=[];
    };
    for (let c=0;c<cells;c++) {
      const from=c*CHUNK,to=Math.min(n,from+CHUNK),ends=[from,to].map(i=>pointAt(e.points,i*step));
      if (!ends.every(p=>overlaps([p.x,p.z,p.x,p.z],tile.bounds,28))) {flush();fill=null;continue;}
      const hits=[];
      for (let i=from;i<=to;i++) hits.push(crossing(i));
      const solid=hits.filter(Boolean),obs=solid.length>2?readIsland(tile,{outer:[...solid.map(q=>q.a),...solid.map(q=>q.b).reverse()],holes:[]},true):null;
      if (obs) decide(tile,'median',`${e.id}|${c}`,`${obs.fill} ${Boolean(obs.paint)} ${solid.length}`);
      if (!obs || fill && (fill.fill!==obs.fill || Boolean(fill.paint)!==Boolean(obs.paint))) flush();
      if (obs) fill=obs;
      for (const q of hits) if (q) run.push(q);else flush();
    }
    flush();
  }
  return out;
}
