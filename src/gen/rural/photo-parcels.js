import {areaOf,boundsOf,convexHull,rectFrame,ringArea,ringDistance} from '../recreation/geometry.js';
import {boxBlur,fillPolygon,makeGrid,strokeLine} from '../vegetation/raster.js';

// Simplify a closed convex boundary by the greatest perpendicular error. The
// neighbours of a removed pixel corner become one surveyed straight side.
function straightSides(hull,error) {
  const out=hull.slice();
  while(out.length>3){
    let least=Infinity,drop=0;
    for(let i=0;i<out.length;i++){
      const [x,z]=out[i],a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length];
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const distance=Math.abs(dx*(a[1]-z)-dz*(a[0]-x))/Math.hypot(dx,dz);
      if(distance<least){least=distance;drop=i;}
    }
    if(least>error)break;
    out.splice(drop,1);
  }
  return out;
}
export function fieldOutline(p,error,area=areaOf(p)) {
  if(area<12000)return null;
  const hull=convexHull(p.outer),frame=rectFrame(hull);
  if(frame.hv*2<25 || area<Math.abs(ringArea(hull))*.8)return null;
  const outer=straightSides(hull,error);
  if(Math.abs(ringArea(outer))<12000 || rectFrame(outer).hv*2<25)return null;
  // Refuse fields with meaningful internal exclusions instead of spanning them.
  if(p.holes?.some(h=>Math.abs(ringArea(h))>Math.max(180,area*.012)))return null;
  return {...p,outer,holes:[],box:boundsOf(outer)};
}

// Crop labels vote only after the photograph and mapped barriers have divided
// the survey. Never manufacture an edge between neighbouring source labels.
export function photoFields(rgb,size,box,cdl,classOf,barriers={}) {
  const grid=makeGrid(box,(box[2]-box[0])/size),step=grid.step;
  const active=new Uint8Array(grid.size),voteMask=new Uint8Array(grid.size);
  const n=Math.sqrt(cdl.length),source=(i,j)=>classOf(cdl[Math.floor(j*n/size)*n+Math.floor(i*n/size)]);
  const luma=k=>(rgb[k*4]+2*rgb[k*4+1]+rgb[k*4+2])*.25;
  const light=Float32Array.from(active,(_,k)=>luma(k)),tone=boxBlur(light,size,size,1);
  const green=boxBlur(Float32Array.from(active,(_,k)=>rgb[k*4+1]-rgb[k*4]),size,size,1);
  const texture=boxBlur(Float32Array.from(light,(v,k)=>Math.abs(v-tone[k])),size,size,2);
  for(let j=3;j<size-3;j++)for(let i=3;i<size-3;i++){
    const k=j*size+i;
    if(tone[k]<35 || tone[k]>209)continue;
    let edge=false;
    for(const d of [2,2*size,size+1,size-1]){
      if(Math.abs(tone[k+d]-tone[k-d])>17 || Math.abs(green[k+d]-green[k-d])>6 ||
         Math.abs(texture[k+d]-texture[k-d])>6 || light[k]-Math.max(light[k+d],light[k-d])>11){edge=true;break;}
    }
    if(!edge)active[k]=green[k]>1?1:2;
  }
  const excluded=new Uint8Array(grid.size);
  for(const p of barriers.water??[])fillPolygon(grid,excluded,[p.outer,...p.holes],1);
  for(const p of barriers.ways??[])strokeLine(grid,excluded,p.points,Math.max(step*.8,p.width/2),1);
  for(let k=0;k<excluded.length;k++)if(excluded[k])active[k]=0;
  // Two adjacent fields sometimes touch at a culvert or narrow green break
  // in a headland. Flood the interiors, then return the eroded edge pixels to
  // their nearest interior without joining the two fields through the break.
  const cores=new Uint8Array(active.length),owners=new Int32Array(active.length),queue=new Int32Array(active.length);
  for(let j=2;j<size-2;j++)for(let i=2;i<size-2;i++){
    const k=j*size+i;
    if(!active[k])continue;
    let solid=true;
    for(let z=-2;solid&&z<=2;z++)for(let x=-2;x<=2;x++)if(active[k+z*size+x]!==active[k]){solid=false;break;}
    if(solid)cores[k]=active[k];
  }
  const steps=[-size,-1,1,size];
  let tail=0;
  for(let k=0;k<cores.length;k++){
    if(!cores[k]||owners[k])continue;
    let head=tail;queue[tail++]=k;owners[k]=k+1;
    while(head<tail){
      const p=queue[head++];for(const d of steps)if(cores[p+d]===cores[p]&&!owners[p+d]){
        owners[p+d]=k+1;queue[tail++]=p+d;
      }
    }
  }
  let start=0;
  for(let reach=0;reach<4;reach++){
    const end=tail;
    while(start<end){
      const p=queue[start++];for(const d of steps)if(active[p+d]===active[p]&&!owners[p+d]){
        owners[p+d]=owners[p];queue[tail++]=p+d;
      }
    }
  }
  // Only a run's ends can be hull vertices. Keep their corners and the true
  // occupied area instead of allocating a graph of pixel edges for each field.
  const parts=new Map();
  for(let j=0;j<size;j++)for(let i=0;i<size;){
    const first=i,id=owners[j*size+i++];
    while(i<size && owners[j*size+i]===id)i++;
    if(!id)continue;
    if(!parts.has(id))parts.set(id,{ends:[],count:0,open:false});
    const p=parts.get(id),a=box[0]+first*step,b=box[0]+i*step,z=box[1]+j*step;
    p.count+=i-first;p.ends.push([a,z],[a,z+step],[b,z],[b,z+step]);
    if(first<=4 || i>=size-4 || j<=4 || j>=size-5)p.open=true;
  }
  const plots=[];
  for(const [seed,p] of parts){
    if(p.open || p.count*step*step<12000)continue;
    const outline=fieldOutline({outer:convexHull(p.ends),holes:[]},step*1.4,p.count*step*step);
    if(!outline)continue;
    const votes=new Map(),chroma=[],green=[];
    // Re-vote inside the straightened field, including any unclassified land.
    fillPolygon(grid,voteMask,[outline.outer],1);
    let total=0,crossesBarrier=false;
    for(let j=Math.max(0,Math.floor((outline.box[1]-box[1])/step));j<Math.ceil((outline.box[3]-box[1])/step);j++)
      for(let i=Math.max(0,Math.floor((outline.box[0]-box[0])/step));i<Math.ceil((outline.box[2]-box[0])/step);i++){
        const k=j*size+i;if(!voteMask[k])continue;
        voteMask[k]=0;total++;
        if(excluded[k] && ringDistance(grid.x(i),grid.z(j),outline.outer)>step)crossesBarrier=true;
        const crop=source(i,j),r=rgb[k*4],g=rgb[k*4+1];
        if(crop)votes.set(crop,(votes.get(crop)??0)+1);
        chroma.push((g-r)/(1+g+r));green.push(g);
      }
    const winner=[...votes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
    if(crossesBarrier || !winner || winner[1]<=total*.5)continue;
    const frame=rectFrame(outline.outer),yaw=Math.atan2(frame.ux,frame.uz);
    plots.push({...outline,kind:'farm',cls:winner[0],photo:true,id:'photo-'+box[0]+','+box[1]+'-'+seed,yaw,
      surveyChroma:chroma.sort((a,b)=>a-b)[total>>1],surveyGreen:green.sort((a,b)=>a-b)[total>>1]});
  }
  return plots;
}
