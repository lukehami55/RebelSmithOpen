import {areaOf,convexHull,ringArea} from '../recreation/geometry.js';
import {makeGrid} from '../vegetation/raster.js';
import {traceLabels} from './cdl-regions.js';

// USDA sequence outlines are sometimes staircase approximations to oblique
// furrows. The orthophoto supplies the headland where a complete planted
// vegetable field and its boundary are visible in one shared survey.
export function vegetableParcels(rgb,size,box,cdl,classOf) {
  const grid=makeGrid(box,(box[2]-box[0])/size),step=grid.step;
  const raw=new Uint8Array(grid.size),active=new Uint8Array(grid.size),visited=new Uint8Array(grid.size);
  const n=Math.sqrt(cdl.length),source=(i,j)=>classOf(cdl[Math.floor(j*n/size)*n+Math.floor(i*n/size)]);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i,t=k*4,r=rgb[t],g=rgb[t+1],b=rgb[t+2];
    if(g>=r+1 && g>b+3 && g>38 && g<188 && source(i,j))raw[k]=1;
  }
  const luma=k=>(rgb[k*4]+2*rgb[k*4+1]+rgb[k*4+2])*.25;
  for(let j=3;j<size-3;j++)for(let i=3;i<size-3;i++){
    const k=j*size+i;
    if(!raw[k])continue;
    const y=luma(k);
    for(const d of [3,3*size,2*size+2,2*size-2]){
      // Pale service lanes often carry some grass. A ridge at least two
      // pixels long across the row is still a boundary between planted beds.
      if(y-Math.max(luma(k+d),luma(k-d))>12){raw[k]=0;break;}
    }
  }
  for(let j=1;j<size-1;j++)for(let i=1;i<size-1;i++){
    const k=j*size+i;
    let count=0;for(const delta of [-size,0,size])count+=raw[k+delta-1]+raw[k+delta]+raw[k+delta+1];
    if(count>=5)active[k]=1;
  }
  // Two adjacent fields sometimes touch at a culvert or narrow green break
  // in a headland. Flood the interiors, then return the eroded edge pixels to
  // their nearest interior without joining the two fields through the break.
  const cores=new Uint8Array(active.length),owners=new Int32Array(active.length),queue=new Int32Array(active.length);
  for(let j=2;j<size-2;j++)for(let i=2;i<size-2;i++){
    const k=j*size+i;
    if(!active[k])continue;
    let solid=true;
    for(let z=-2;solid&&z<=2;z++)for(let x=-2;x<=2;x++)if(!active[k+z*size+x]){solid=false;break;}
    if(solid)cores[k]=1;
  }
  const steps=[-size,-1,1,size];
  let tail=0;
  for(let k=0;k<cores.length;k++){
    if(!cores[k]||owners[k])continue;
    let head=tail;queue[tail++]=k;owners[k]=k+1;
    while(head<tail){
      const p=queue[head++];for(const d of steps)if(cores[p+d]&&!owners[p+d]){
        owners[p+d]=k+1;queue[tail++]=p+d;
      }
    }
  }
  let start=0;
  for(let reach=0;reach<4;reach++){
    const end=tail;
    while(start<end){
      const p=queue[start++];for(const d of steps)if(active[p+d]&&!owners[p+d]){
        owners[p+d]=owners[p];queue[tail++]=p+d;
      }
    }
  }
  return traceLabels(grid,box,step,owners,visited,(p,v,seed,open,cells)=>{
    if(open||cells.length<60||cells.length>30000 || p.box.some((v,k)=>Math.abs(v-box[k])<step*2))return;
    const votes=new Map();let x=0,z=0,xx=0,zz=0,xz=0,sin4=0,cos4=0,weight=0;const chroma=[],green=[];
    for(const k of cells){
      const i=k%size,j=Math.floor(k/size),crop=source(i,j),r=rgb[k*4],g=rgb[k*4+1];
      votes.set(crop,1+(votes.get(crop)??0));x+=i;z+=j;xx+=i*i;zz+=j*j;xz+=i*j;
      chroma.push((g-r)/(1+g+r));green.push(g);
      const gx=luma(k+1)-luma(k-1),gz=luma(k+size)-luma(k-size),power=gx*gx+gz*gz;
      if(power>60){
        const angle=4*Math.atan2(gz,gx),w=Math.min(35,Math.sqrt(power));
        cos4+=w*Math.cos(angle);sin4+=w*Math.sin(angle);weight+=w;
      }
    }
    if((votes.get('vegetable')??0)<cells.length*.50)return;
    const num=cells.length,delta=xx-zz-(x*x-z*z)/num,cov=2*(xz-x*z/num),power=xx+zz-(x*x+z*z)/num;
    if(Math.hypot(delta,cov)<power*.16)return;
    let yaw=Math.PI/2-.5*Math.atan2(cov,delta);
    if(Math.hypot(cos4,sin4)>weight*.16){
      const axis=-Math.atan2(sin4,cos4)/4;
      yaw=axis+Math.round((yaw-axis)/(Math.PI/2))*Math.PI/2;
    }
    const surveyChroma=chroma.sort((a,b)=>a-b)[num>>1];
    // Pixel stairs and isolated shadow pockets do not interrupt cultivation.
    // A genuinely concave field retains its traced outline and large holes.
    const hull=convexHull(p.outer),hullArea=Math.abs(ringArea(hull));
    const outer=areaOf(p)>.90*hullArea?hull:p.outer,holes=p.holes.filter(r=>Math.abs(ringArea(r))>Math.min(230,hullArea*.008));
    return {...p,outer,holes,kind:'farm',cls:'vegetable',photo:true,id:'photo-veg-'+box[0]+','+box[1]+'-'+seed,yaw,surveyChroma,surveyGreen:green.sort((a,b)=>a-b)[num>>1]};
  });
}

