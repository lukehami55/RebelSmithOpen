import {compute} from './evidence-work.js';
import {elevationBytes} from './elevation-range.js';

const endpoint='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage';

export function fillExportWindow(raster,bbox,coordinates,heights) {
  const {width,height,pixels:[data],mask}=raster;
  if (!width || !height || data.length!==width*height) throw new Error('Invalid 3DEP export dimensions');
  const [west,south,east,north]=bbox;
  let filled=0;
  for (let i=0;i<heights.length;i++) {
    if (Number.isFinite(heights[i])) continue;
    const lon=coordinates[i*2],lat=coordinates[i*2+1];
    if (lon<west || lon>east || lat<south || lat>north) continue;
    const x=Math.max(0,Math.min(width-1,(lon-west)/(east-west)*width-.5));
    const y=Math.max(0,Math.min(height-1,(north-lat)/(north-south)*height-.5));
    const col=Math.floor(x),row=Math.floor(y),a=x-col,b=y-row;
    const colRight=Math.min(col+1,width-1),rowBelow=Math.min(row+1,height-1);
    const indices=[row*width+col,row*width+colRight,rowBelow*width+col,rowBelow*width+colRight];
    const weights=[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b];
    let sum=0, weight=0;
    for (let j=0;j<4;j++) {
      const index=indices[j],value=data[index];
      if ((mask && !mask[index]) || !Number.isFinite(value) || value<=-500 || value>=9000) continue;
      sum+=value*weights[j];
      weight+=weights[j];
    }
    if (weight<=0) continue;
    heights[i]=sum/weight;
    filled++;
  }
  return filled;
}

export async function readElevationExport(boxes,coordinates,heights,side,context,budget=5500) {
  const {default:Lerc}=await import('lerc');
  const errors=[];
  let filled=0;
  const reads=await Promise.allSettled(boxes.map(async box=>{
    const [west,south,east,north]=box;
    const lonPad=(east-west)/(side-1)*.5, latPad=(north-south)/(side-1)*.5;
    const bbox=[Math.max(-180,west-lonPad),Math.max(-90,south-latPad),
      Math.min(180,east+lonPad),Math.min(90,north+latPad)];
    const query=new URLSearchParams({bbox:bbox.join(','),bboxSR:'4326',imageSR:'4326',
      size:`${side},${side}`,format:'lerc',pixelType:'F32',adjustAspectRatio:'false',
      interpolation:'RSP_BilinearInterpolation',f:'image'});
    const bytes=await elevationBytes(`${endpoint}?${query}`,context,budget);
    const signature=new TextDecoder().decode(bytes.slice(0,9));
    if (signature!=='CntZImage' && !signature.startsWith('Lerc2')) {
      throw new Error('The elevation service did not return a LERC raster');
    }
    try {
      return {raster:await compute(context.signal,()=>Lerc.decode(bytes)),bbox};
    } catch {
      throw new Error('The elevation service returned an unreadable LERC raster');
    }
  }));
  context.signal.throwIfAborted();
  for (const result of reads) {
    if (result.status==='fulfilled') {
      filled+=await compute(context.signal,()=>fillExportWindow(result.value.raster,result.value.bbox,coordinates,heights));
    } else {
      errors.push(`3DEP export: ${result.reason.message}`);
    }
  }
  return {filled,errors};
}
