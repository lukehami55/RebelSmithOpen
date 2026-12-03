import {overlaps} from '../../data/geography.js';
import {pointAt,project} from '../../core/line.js';
import {areaOf,boundsOf,centroid,rectFrame,shapes} from '../recreation/geometry.js';
import {corridor,polygonRegion,subtract} from '../ground/clip.js';
import {protectedLanes} from './lane-space.js';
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
export function dividedMedians(tile,network) {
  if (!tile.imagery) return [];
  const candidates=network.edges.filter(e=>e.oneway && !e.link && !e.roundabout && !e.roundApproach && !e.freeway && !e.bridge && e.rank>=5 && overlaps(e.box,tile.bounds,32)),out=[];
  for(const e of candidates){
    const others=candidates.filter(o=>e.id<o.id && o.cls===e.cls && (!e.name || !o.name || o.name===e.name) && overlaps(e.box,o.box,34));
    if(!others.length)continue;
    const n=Math.ceil(e.length/3.2),left=[],right=[];
    const flush=()=>{
      if(left.length>=3){
        const bed={outer:[...left,...right.toReversed()],holes:[]},box=boundsOf(bed.outer),keep=[],crossings=[];
        for(const road of network.edges) if(!road.bridge && overlaps(road.box,box,road.half+1))keep.push(...protectedLanes(road,.2));
        for(const p of tile.vectors.paths)if(p.crosswalk && overlaps(p.box,box,3)){
          crossings.push(p);keep.push(corridor(p.points,Math.max(1.15,(p.width ?? 2.5)/2),{cap:'square'}));
        }
        for(const shape of shapes(subtract(polygonRegion([bed]),...keep))){
          if(areaOf(shape)<3 || rectFrame(shape.outer).hv<.48)continue;
          const [x,z]=centroid(shape.outer),obs=readIsland(tile,shape,true);
          const form=rectFrame(shape.outer).hu<5.5 && crossings.some(p=>project(p.points,x,z).distance<7)?'refuge':'median';
          out.push({...shape,...obs,box:boundsOf(shape.outer),x,z,form,curb:.14,apron:.18,mound:0,pitch:2});
        }
      }
      left.length=right.length=0;
    };
    for(let i=0;i<=n;i++){
      const p=pointAt(e.points,e.length*i/n);
      if(!overlaps([p.x,p.z,p.x,p.z],tile.bounds,30)){flush();continue;}
      let closest=null;
      for(const o of others){
        if(!overlaps(o.box,[p.x,p.z,p.x,p.z],34))continue;
        const q=project(o.points,p.x,p.z);
        if(q.side>=0 || q.s<1 || q.s>o.length-1 || q.distance<7 || q.distance>34 || q.dx*p.dx+q.dz*p.dz>-.91)continue;
        if(!closest || q.distance<closest.distance)closest=q;
      }
      const hit=closest && section(tile.imagery,p,closest);
      if(!hit){flush();continue;}
      left.push(hit.a);right.push(hit.b);
    }
    flush();
  }
  return out;
}
