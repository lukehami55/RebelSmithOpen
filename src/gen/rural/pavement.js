import {area,touches} from './layout.js';

const order={runway:0,helipad:1,taxiway:2,taxilane:2,apron:3};
const eps=.0001;
const at=(edge,z)=>edge.x+(z-edge.z)*edge.slope;
function append(side,p) {
  if(side.length>1){
    const a=side.at(-2),b=side.at(-1),dx=b[0]-a[0],dz=b[1]-a[1];
    if(Math.abs(dx*(p[1]-b[1])-dz*(p[0]-b[0]))<eps*Math.hypot(dx,dz))side.pop();
  }
  side.push(p);
}

// Sweep all pavement together. Order along a scanline can change only at a
// vertex, an edge crossing, or the survey window. Each resulting strip has
// straight sides and exactly one finish. Adjacent bands normally join back
// into the original runway or apron perimeter.
export function partitionPavement(bounds,observations) {
  const [w,n,e,s]=bounds,levels=[n,s],edges=[],materials=[],lookup=new Map(),ranks=[];
  const sorted=observations.filter(o=>o.shapes).slice().sort((a,b)=>order[a.kind]-order[b.kind]);
  for(const o of sorted){
    const use=o.kind==='apron'?'parking':'road',key=order[o.kind]+' '+o.finish;
    let rank=lookup.get(key);
    if(rank==null){rank=materials.length;lookup.set(key,rank);materials.push({finish:o.finish,use});}
    for(const shape of o.shapes){
      if(!touches(shape.box,bounds))continue;
      const id=ranks.length;ranks.push(rank);
      for(const ring of [shape.outer,...(shape.holes??[])])for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        let a=ring[j],b=ring[i];if(a[1]>b[1])[a,b]=[b,a];
        const lo=Math.max(n,a[1]),hi=Math.min(s,b[1]);
        if(hi-lo<eps)continue;
        const slope=(b[0]-a[0])/(b[1]-a[1]),x=a[0]+slope*(lo-a[1]),end=a[0]+slope*(hi-a[1]);
        const edge={id,x,z:lo,hi,slope,left:Math.min(x,end),right:Math.max(x,end)};
        edges.push(edge);levels.push(lo,hi);
        if(Math.abs(slope)>eps)for(const bound of [w,e]){
          const z=lo+(bound-x)/slope;if(z>lo+eps&&z<hi-eps)levels.push(z);
        }
      }
    }
  }
  edges.sort((a,b)=>a.z-b.z);
  for(let i=0;i<edges.length;i++){
    const a=edges[i];if(a.right<w||a.left>e)continue;
    for(let j=i+1;j<edges.length&&edges[j].z<a.hi;j++){
      const b=edges[j],slope=a.slope-b.slope;
      if(a.id===b.id||Math.abs(slope)<eps||a.right<b.left||b.right<a.left)continue;
      const z=b.z+(b.x-at(a,b.z))/slope;
      if(z>b.z+eps&&z<Math.min(a.hi,b.hi)-eps && at(a,z)>w && at(a,z)<e)levels.push(z);
    }
  }
  const result=[],clipped=x=>Math.max(w,Math.min(e,x));
  const planes=levels.sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>eps);
  const inner=new Uint8Array(ranks.length),active=new Int32Array(materials.length);
  let previous=[];
  for(let j=1;j<planes.length;j++){
    const lo=planes[j-1],hi=planes[j],mid=(lo+hi)*.5,hits=[];
    for(const a of edges)if(mid>a.z&&mid<a.hi)hits.push({x:at(a,mid),edge:a});
    hits.sort((a,b)=>a.x-b.x);
    let current=-1,start=null;const next=[];
    inner.fill(0);active.fill(0);
    for(let k=0;k<hits.length;){
      const first=hits[k],right=first.edge;
      do{
        const id=hits[k].edge.id,rank=ranks[id];inner[id]^=1;
        active[rank]+=inner[id]?1:-1;k++;
      }while(k<hits.length&&hits[k].x-first.x<eps);
      let winner=0;while(winner<active.length&&!active[winner])winner++;
      if(winner===active.length)winner=-1;
      if(current===winner)continue;
      if(current>=0 && clipped(first.x)-clipped(at(start,mid))>eps){
        const l=clipped(at(start,lo)),r=clipped(at(right,lo)),l1=clipped(at(start,hi)),r1=clipped(at(right,hi));
        let strip=r-l>eps && previous.find(p=>p.rank===current && Math.abs(p.left.at(-1)[0]-l)<eps && Math.abs(p.right.at(-1)[0]-r)<eps);
        if(!strip){strip={rank:current,left:[[l,lo]],right:[[r,lo]]};result.push(strip);}
        append(strip.left,[l1,hi]);append(strip.right,[r1,hi]);next.push(strip);
      }
      current=winner;start=right;
    }
    previous=next;
  }
  return result.map(({rank,left,right})=>({...materials[rank],shape:area([...left,...right.reverse()])}));
}

