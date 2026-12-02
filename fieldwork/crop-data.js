import {fromArrayBuffer} from 'geotiff';
import {canonicalBoxes,contains,geoBounds,insidePolygon,overlaps} from './geography.js';
import {spatialBins} from './spatial-bins.js';

const CDL='https://pdi.scinet.usda.gov/image/rest/services/CDL_WM/ImageServer/exportImage';
const CROP_YEAR=2025;
const CELL=8;

export function cropTag(tags,raw={}) {
  const crop=String(raw.crop ?? tags.crop ?? raw.produce ?? tags.produce ?? '').trim().toLowerCase();
  if (/^(maize|corn|sweet[_ -]corn|zea mays)$/.test(crop)) return 'corn';
  const uses=[tags.class,tags.subtype,raw.landuse].join(' ');
  return /\b(farmland|farm|cropland|agriculture)\b/.test(uses) ? 'farmland':null;
}

async function classifiedCorn(bounds,origin,context,columns,rows) {
  const boxes=canonicalBoxes(geoBounds(bounds,origin));
  const {centerLat:lat,centerLon:lon}=origin;
  if (boxes.length!==1 || lat<24 || lat>50 || lon<-126 || lon>-66) return null;
  const query=new URLSearchParams({bbox:boxes[0].join(','),bboxSR:'4326',imageSR:'4326',
    size:`${columns},${rows}`,adjustAspectRatio:'false',format:'tiff',pixelType:'U8',
    interpolation:'RSP_NearestNeighbor',time:String(Date.UTC(CROP_YEAR,0,1)),f:'image'});
  const signal=AbortSignal.any([context.signal,AbortSignal.timeout(4600)]);
  const response=await fetch(`${CDL}?${query}`,{signal});
  if (!response.ok) throw Error(`Cropland Data Layer HTTP ${response.status}`);
  const bytes=await response.arrayBuffer();
  context.count('crop',bytes.byteLength);
  // Numeric classes 1 and 12 are corn and sweet corn. A colorized RGB
  // export cannot establish a crop class and must be ignored.
  const image=await (await fromArrayBuffer(bytes)).getImage();
  if (image.getWidth()!==columns || image.getHeight()!==rows || image.getSamplesPerPixel()!==1) return null;
  return await image.readRasters({interleave:true,samples:[0],signal:context.signal});
}

export function compileCornMask(vectors,bounds,pixels=null,sample=null) {
  const [west,north,east,south]=bounds;
  const columns=Math.ceil((east-west)/CELL),rows=Math.ceil((south-north)/CELL);
  const dx=(east-west)/columns,dz=(south-north)/rows;
  const plots=spatialBins(bounds), obstacles=spatialBins(bounds), routes=spatialBins(bounds);
  for (const plot of vectors.farmland ?? []) {
    const [w,n,e,s]=plot.box;
    if (plot.otherCrop) {obstacles.add(plot,plot.box);continue;}
    if (plot.kind==='corn' || !pixels && sample && (e-w)*(s-n)>=3500) plots.add(plot,plot.box);
  }
  for (const key of ['water','buildings','courts','parking','woods']) {
    for (const p of vectors[key] ?? []) obstacles.add(p,p.box);
  }
  for (const road of vectors.roads ?? []) {
    const points=road.stations ?? road.points;
    if (!overlaps(bounds,road.box,8)) continue;
    const limit=(road.width ?? 4)*.5+1.3;
    for (let i=1;i<points.length;i++) {
      const [ax,az]=points[i-1], [bx,bz]=points[i];
      routes.add({ax,az,bx,bz,limit},[Math.min(ax,bx),Math.min(az,bz),Math.max(ax,bx),Math.max(az,bz)],limit);
    }
  }
  const obstructed=(x,z)=>obstacles.at(x,z).some(p=>contains(p.box,x,z) && insidePolygon(x,z,p)) ||
    routes.at(x,z).some(({ax,az,bx,bz,limit})=>{
      const a=bx-ax,b=bz-az,t=Math.max(0,Math.min(1,((x-ax)*a+(z-az)*b)/(a*a+b*b || 1)));
      return Math.hypot(x-ax-t*a,z-az-t*b)<limit;
    });
  const cells=new Uint8Array(columns*rows);
  let mapped=0,classified=0,representative=0;
  const isCorn=(x,z)=>x>=0 && z>=0 && x<columns && z<rows &&
    [1,12].includes(pixels?.[z*columns+x]);
  for (let j=0;j<rows;j++) for (let i=0;i<columns;i++) {
    const x=west+(i+.5)*dx,z=north+(j+.5)*dz;
    const neighbors=[[i-1,j],[i+1,j],[i,j-1],[i,j+1]];
    const inferred=isCorn(i,j) && neighbors.filter(point=>isCorn(...point)).length>=2;
    const plot=plots.at(x,z).find(p=>insidePolygon(x,z,p));
    if (!inferred && !plot) continue;
    const points=[[-.45,-.45],[-.45,.45],[.45,-.45],[.45,.45],[0,0]];
    const clear=points.every(([a,b])=>{
      const u=x+a*dx,v=z+b*dz;
      return !obstructed(u,v) && (inferred || insidePolygon(u,v,plot));
    });
    if (!clear) continue;
    const explicit=plot?.kind==='corn';
    // The aerial signal admission here distinguishes a vegetated field
    // from fallow ground. It never establishes the species of the crop.
    const hasCanopy=!explicit && !inferred && points.every(([a,b])=>{
      const rgb=sample?.(x+a*dx,z+b*dz);
      if (!rgb) return false;
      const [r,g,bk]=rgb;
      return g>70 && g<187 && g-r>=5 && g-bk>=12;
    });
    if (!explicit && !inferred && !hasCanopy) continue;
    cells[j*columns+i]=explicit?1:inferred?2:3;
    if (explicit) mapped++;else if (inferred) classified++;else representative++;
  }
  return mapped+classified+representative ? {bounds,dx,dz,columns,rows,cells,mapped,classified,representative,year:CROP_YEAR}:null;
}

export async function cornEvidence(vectors,bounds,origin,context,sampleWork) {
  let pixels=null;
  if (vectors.farmland?.length || (vectors.buildings?.length ?? 0)<18 && (vectors.water?.length ?? 0)<3) {
    try {
      pixels=await classifiedCorn(bounds,origin,context,Math.ceil((bounds[2]-bounds[0])/CELL),Math.ceil((bounds[3]-bounds[1])/CELL));
    } catch {
      context.signal.throwIfAborted();
    }
  }
  const sample=!pixels && vectors.farmland?.length ? await sampleWork:null;
  return compileCornMask(vectors,bounds,pixels,sample);
}
