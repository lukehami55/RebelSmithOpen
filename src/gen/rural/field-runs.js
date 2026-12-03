// Intersect entire planting rows with the parcel, its holes and other mapped uses.
// Partition into lengths only after clipping. One block lattice serves every tile.
import {boxRing,owns,put,unit} from './layout.js';
import {ROWS} from './read-field.js';

function cuts(rings,u) {
  const crossings=[];
  for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i];
    if ((a[0]>u)!==(b[0]>u)) crossings.push(a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0]));
  }
  return crossings.sort((a,b)=>a-b);
}
export function fieldRuns(r,obs,tile,{crop,yaw,across,along,height,trellis,gap,obstacles}) {
  const vine=crop==='vineyard',n=vine?4:ROWS[crop] ?? 6,c=Math.cos(yaw),s=Math.sin(yaw);
  const uv=([x,z])=>[c*x-s*z,s*x+c*z],project=p=>[p.outer,...(p.holes ?? [])].map(r=>r.map(uv));
  const field=project(obs.shape),blocks=obstacles.map(project),window=boxRing(obs.box).map(uv);
  const lo=Math.min(...window.map(q=>q[0]))-across*n/2,hi=Math.max(...window.map(q=>q[0]))+across*n/2;
  const start=Math.min(...window.map(q=>q[1]))-along,end=Math.max(...window.map(q=>q[1]))+along;
  const intervals=u=>{
    const edges=cuts(field,u),rows=[];
    for (let k=1;k<edges.length;k+=2) rows.push([edges[k-1]+.28,edges[k]-.28]);
    for (const block of blocks) {
      const cut=cuts(block,u);
      for (let k=1;k<cut.length;k+=2) for (let j=rows.length-1;j>=0;j--) {
        const [a,b]=rows[j],l=cut[k-1]-.35,h=cut[k]+.35;
        if (l<b && h>a) rows.splice(j,1,...[[a,Math.min(l,b)],[Math.max(h,a),b]].filter(q=>q[1]-q[0]>.4));
      }
    }
    return rows;
  };
  function emit(u,v,len,single) {
    const x=c*u+s*v || 0,z=-s*u+c*v || 0;
    if (!owns(obs.box,x,z) || gap && unit(x,z,11)<gap || obs.cdlOnly && tile.cdl?.(x,z)!==(obs.cdl ?? obs.crop)) return;
    const kind=vine?(trellis==='double'?'vineDouble':'vine')+(single?'':'Block'):crop+(single?'End':unit(x,z,9)<.5?'B':'');
    put(r,kind,x,z,yaw,{sx:vine?(single?1:across/3):across,sy:height,sz:len,open:true,rowBundle:!vine,trellisRows:vine?(single?1:4):0,
      h:height,foot:[single?across*.55:across*(n-.55),len*.98],margin:.15});
  }
  for (let i=Math.ceil(lo/(across*n));i<=Math.floor(hi/(across*n));i++) {
    const u=i*across*n,lines=Array.from({length:n},(_,k)=>intervals(u+(k-(n-1)/2)*across));
    for (let j=Math.floor(start/along);j<=Math.ceil(end/along);j++) {
      const a=j*along,b=a+along;
      if (lines.every(r=>r.some(q=>q[0]<=a && q[1]>=b))) {emit(u,(a+b)/2,along,false);continue;}
      lines.forEach((row,k)=>{for (const [l,h] of row) {
        const from=Math.max(a,l),to=Math.min(b,h);
        if (to-from>.65) emit(u+(k-(n-1)/2)*across,(from+to)/2,to-from,true);
      }});
    }
  }
}
