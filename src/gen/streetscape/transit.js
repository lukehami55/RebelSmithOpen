import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,project,slice} from '../../core/line.js';

const red=c=>(c[0]-c[1])/((c[0]+c[1]+c[2])/3+20);
// Where trams share a painted transitway, the mapped track gives the lane centre.
export function transitStrips(tile,edges) {
  const out=[];
  if (!tile.imagery) return out;
  for (const rail of tile.vectors.rails ?? []) {
    if (rail.kind!=='tram' || rail.bridge || !overlaps(rail.box,tile.padded,6)) continue;
    const roads=edges.filter(e=>!e.bridge && e.rank>=5 && overlaps(e.box,rail.box,e.half+5));
    if (!roads.length) continue;
    const length=lengthOf(rail.points),n=Math.ceil(length/3),step=length/n;
    let from=-1,last=-1;
    const flush=()=>{
      if (from>=0 && (last-from+1)*step>=9) out.push({points:slice(rail.points,from*step,(last+1)*step),width:3.15});
      from=last=-1;
    };
    for (let i=0;i<n;i++) {
      const p=pointAt(rail.points,(i+.5)*step);
      if (!overlaps([p.x,p.z,p.x,p.z],tile.padded,6)) {flush();continue;}
      const q=roads.map(e=>project(e.points,p.x,p.z)).filter(q=>q.distance<12 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.91).sort((a,b)=>a.distance-b.distance)[0];
      const ref=q && tile.imagery.color(q.x,q.z);
      const painted=ref && [-.95,0,.95].filter(d=>{
        const x=p.x-p.dz*d,z=p.z+p.dx*d,c=tile.imagery.color(x,z);
        return c && red(c)>.09 && red(c)>red(ref)+.065 && tile.imagery.ndvi(x,z)<.18;
      }).length>=2;
      if (painted) {if(from<0)from=i;last=i;}
      else if(i-last>1)flush();
    }
    flush();
  }
  return out;
}
