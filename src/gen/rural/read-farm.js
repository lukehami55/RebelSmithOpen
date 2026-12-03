import {at,owns,sampleLight,subset,touches} from './layout.js';
import {fillPolygon} from '../ground/raster.js';

// A yard establishes the use. The nearby picture still has to supply an object of the
// right colour, footprint and contrast before an implement or bale occupies a slot.
const yardImages=new WeakMap();
export function farmObjects(tile,p,livestock) {
  const owner=tile.imageryBlock,blocks=tile.imageBlocks;
  if(!owner || !blocks)return observeFarm(tile,p,livestock);
  let rows=yardImages.get(owner);
  if(!rows){rows=new Map();yardImages.set(owner,rows);}
  const nearby=(tile.vectors.nearBuildings??[]).filter(b=>touches(b.box,p.box,20));
  const key=JSON.stringify([tile.bounds,p.outer,p.holes,livestock,nearby.map(b=>[b.outer,b.holes])]);
  const cached=rows.get(key);
  if(cached && cached.blocks.length===blocks.length && blocks.every(b=>cached.blocks.includes(b)))return cached.slots;
  const slots=observeFarm(tile,p,livestock);
  if(rows.size>=24)rows.delete(rows.keys().next().value);
  rows.set(key,{blocks:[...blocks],slots});return slots;
}
function observeFarm(tile,p,livestock) {
  if (!tile.imagery) return [];
  const photo=tile.imagery,light=sampleLight(photo),box=subset(tile.bounds.map((v,i)=>v+(i<2?-20:20)),p.box);
  const step=Math.min(2.5,Math.max(1.25,Math.sqrt((p.box[2]-p.box[0])*(p.box[3]-p.box[1])/12000)));
  const w=Math.floor(box[0]/step)*step,n=Math.floor(box[1]/step)*step,cols=Math.ceil((box[2]-w)/step),rows=Math.ceil((box[3]-n)/step);
  if (cols<1 || rows<1) return [];
  const mask=new Uint8Array(cols*rows),built=(tile.vectors.nearBuildings ?? []).filter(b=>touches(b.box,box)),scratch=[];
  const valid=new Uint8Array(mask.length),grid={cols,rows,step,bounds:[w-step/2,n-step/2],data:valid};
  fillPolygon(grid,[p.outer,...(p.holes ?? [])],1);
  for (const b of built) fillPolygon(grid,[b.outer,...(b.holes ?? [])],0);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    if (!valid[j*cols+i]) continue;
    const x=w+i*step,z=n+j*step,c=photo.color(x,z,scratch);if (!c) continue;
    const [r,g,b]=c,max=Math.max(r,g,b),chroma=max-Math.min(r,g,b);
    const kind=max>75 && (r-g>26 && r-b>30 || g-r>14 && g-b>28)?1:r>133 && g>110 && r-b>35 && r-g>5?2:Math.min(r,g,b)>158 && chroma<34?3:0;
    if (!kind || (photo.ndvi(x,z) ?? 0)>.19) continue;
    mask[j*cols+i]=kind;
  }
  const slots=[];
  for (let k=0;k<mask.length;k++) {
    const type=mask[k];if (!type) continue;
    const stack=[k],cells=[];mask[k]=0;
    while (stack.length) {
      const t=stack.pop(),i=t%cols,j=Math.floor(t/cols);cells.push([i,j]);
      for (const q of [i>0?t-1:-1,i+1<cols?t+1:-1,j>0?t-cols:-1,j+1<rows?t+cols:-1]) if (q>=0 && mask[q]===type) {mask[q]=0;stack.push(q);}
    }
    if (cells.length<2 || cells.length>90) continue;
    const count=cells.length,ci=cells.reduce((a,c)=>a+c[0],0)/count,cj=cells.reduce((a,c)=>a+c[1],0)/count,x=w+ci*step,z=n+cj*step;
    if (!owns(tile.bounds,x,z)) continue;
    let xx=0,zz=0,xz=0;for (const [i,j] of cells) {xx+=(i-ci)**2;zz+=(j-cj)**2;xz+=(i-ci)*(j-cj);}
    const angle=Math.atan2(2*xz,xx-zz)/2,yaw=Math.PI/2-angle;
    const c=Math.cos(angle),s=Math.sin(angle),u=cells.map(([i,j])=>(i-ci)*c+(j-cj)*s),v=cells.map(([i,j])=>(j-cj)*c-(i-ci)*s);
    const length=step*(Math.max(...u)-Math.min(...u)+1),width=step*(Math.max(...v)-Math.min(...v)+1);
    const sides=[light(...at(x,z,yaw,-width/2-1,0)),light(...at(x,z,yaw,width/2+1,0))];
    if (width>6.8 || length>18 || Math.abs(light(x,z)-Math.max(...sides))<16 || count*step*step<width*length*.46) continue;
    let form;
    if (type===1 && length>=2.8 && length<8 && width>=1.4) form=width>3.6?'planter':length>5.2?'wagon':'tractor';
    if (type===2 || type===3) {
      if (length<3.5 && width<2.6) form=type===3?'wrappedBale':'roundBale';
      else if (type===3 && length>=5 && width<2.8 && length/width>3.5) form='wrappedRow';
      else if (type===2 && length<6 && width<4) form='squareStack';
      else if (livestock && width<2.6 && length>3) form=type===3?'feedBunk':'trough';
      else if (livestock && width>4 && length>8 && length/width>1.65) form='silage';
    }
    if (form) {const rgb=photo.color(x,z);slots.push({x,z,yaw,form,length,paint:type===1 && rgb?(rgb[0]>rgb[1]?'red':'green'):undefined});}
  }
  return slots.sort((a,b)=>a.z-b.z || a.x-b.x).slice(0,24);
}
