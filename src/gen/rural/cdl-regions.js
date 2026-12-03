import {area,touches} from './layout.js';
import {fillPolygon,makeGrid,strokeLine} from '../vegetation/raster.js';

// Survey connected labels on a common 16 m lattice. Trace exposed cell edges,
// including interior loops, so a component crossing the tile is a single parcel.
export function cdlRegions(tile,plots) {
  if (!tile.cdl) return [];
  const step=16,b=(tile.padded??tile.bounds).map((v,i)=>(i<2?Math.floor(v/step):Math.ceil(v/step))*step);
  const grid=makeGrid(b,step),mask=new Uint8Array(grid.size),{width:cols,height:rows}=grid;
  const block=p=>{if (p.outer && touches(p.box,b)) fillPolygon(grid,mask,[p.outer,...(p.holes??[])],1);};
  for(const p of [...plots,...(tile.vectors.land??[]).filter(p=>p.kind!=='farmland'),...(tile.vectors.water??[]),...(tile.vectors.woods??[]),...(tile.vectors.nearBuildings??[])]) block(p);
  for(const road of [...(tile.vectors.roads??[]),...(tile.vectors.paths??[])])
    strokeLine(grid,mask,road.points,Math.max(step*.72,(parseFloat(road.width)||0)/2),1);
  if(mask.every(Boolean))return [];
  const labels=Array(mask.length);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const t=j*cols+i;if(mask[t])continue;
    labels[t]=tile.cdl(b[0]+(i+.5)*step,b[1]+(j+.5)*step);
  }
  return traceLabels(grid,b,step,labels,mask,(p,crop,seed,open)=>{
    const source=tile.cdl.regionAt?.(grid.x(seed%cols),grid.z(Math.floor(seed/cols)));
    if(touches(p.box,tile.bounds))return {...p,kind:'farm',cls:crop,id:'cdl-'+crop+'-'+p.outer[0].join(','),region:true,source,open:source?.open??open};
  });
}
export function traceLabels(grid,b,step,labels,mask,make) {
  const {width:cols,height:rows}=grid;
  const plotsOut=[];
  for(let t=0;t<labels.length;t++) {
    const crop=labels[t];if(!crop||mask[t])continue;
    const queue=[t],edges=new Map(),stride=cols+1;
    const edge=(a,b)=>{if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b);};
    let open=false;mask[t]=1;
    for(let k=0;k<queue.length;k++) {
      const q=queue[k],i=q%cols,j=Math.floor(q/cols),v=i+j*stride;
      for(const [next,exists,a,c] of [[q-cols,j>0,v,v+1],[q+1,i+1<cols,v+1,v+1+stride],[q+cols,j+1<rows,v+1+stride,v+stride],[q-1,i>0,v+stride,v]]) {
        if(!exists || labels[next]!==crop){edge(a,c);if(!exists)open=true;}
        else if(!mask[next]){mask[next]=1;queue.push(next);}
      }
    }
    if(queue.length<4)continue;
    const rings=[];
    while(edges.size) {
      const first=edges.keys().next().value,ring=[];let v=first;
      do{
        ring.push([b[0]+v%stride*step,b[1]+Math.floor(v/stride)*step]);
        const dest=edges.get(v),next=dest.pop();if(!dest.length)edges.delete(v);v=next;
      }while(v!==first);
      rings.push(ring.filter(([x,z],i)=>{const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];return (x-a[0])*(b[1]-z)!==(z-a[1])*(b[0]-x);}));
    }
    // First edge comes from the northernmost row of this connected component.
    const p=area(rings[0],rings.slice(1));
    const plot=make(p,crop,t,open,queue);if(plot)plotsOut.push(plot);
  }
  return plotsOut;
}
