import {canonicalBoxes,geoBounds,contains,insidePolygon} from './geography.js';
import {chooseCandidates,crossDirection} from './roads.js';
import {fitRoadWidths} from './road-widths.js';
import {getBytes} from './sources.js';

const IMAGE_ROOT='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage';
const RESOLUTION=640;
const PAD=15;
const MIN_CONFIDENCE=.65;

export async function fetchNAIP(bounds,origin,context) {
  const padded=[bounds[0]-PAD,bounds[1]-PAD,bounds[2]+PAD,bounds[3]+PAD];
  const bbox=geoBounds(padded,origin);
  const boxes=canonicalBoxes(bbox);
  const canvas=new OffscreenCanvas(RESOLUTION,RESOLUTION);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const firstWidth=boxes.length===1?RESOLUTION:Math.min(RESOLUTION-1,
    Math.max(1,Math.round(RESOLUTION*(boxes[0][2]-boxes[0][0])/(bbox[2]-bbox[0]))));
  let drawnWidth=0;
  const reads=await Promise.allSettled(boxes.map(async (box,index)=>{
    const width=index===0?firstWidth:RESOLUTION-firstWidth;
    const query=new URLSearchParams({
      bbox:box.join(','),bboxSR:'4326',imageSR:'4326',size:`${width},${RESOLUTION}`,
      format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image',
    });
    const {bytes,type}=await getBytes(`${IMAGE_ROOT}?${query}`,context,'aerial',10000);
    if (!type.startsWith('image/')) throw new Error('The NAIP endpoint did not return an image');
    context.signal.throwIfAborted();
    const image=await createImageBitmap(new Blob([bytes],{type}));
    ctx.drawImage(image,index===0?0:RESOLUTION-width,0,width,RESOLUTION);
    image.close();
    drawnWidth+=width;
  }));
  context.signal.throwIfAborted();
  if (!drawnWidth) throw reads.find(read=>read.status==='rejected')?.reason ?? new Error('NAIP was unavailable');
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
  let minimum=255,maximum=0,masked=0,total=0;
  for (let i=0;i<frame.data.length;i+=28) {
    const value=(frame.data[i]+frame.data[i+1]+frame.data[i+2])/3;
    minimum=Math.min(minimum,value);maximum=Math.max(maximum,value);
    masked+=Number(value<4 || value>251);
    total++;
  }
  if (maximum-minimum<23 || masked/total>.72) throw new Error('NAIP crop has insufficient usable pixels');
  return {frame,bounds:padded};
}

export function pixelSampler({frame,bounds:[west,north,east,south]}) {
  const {width,height,data}=frame;
  return (x,z) => {
    const u=(x-west)/(east-west)*width-.5, v=(z-north)/(south-north)*height-.5;
    const ix=Math.floor(u), iy=Math.floor(v), a=u-ix, b=v-iy;
    if (ix<0 || iy<0 || ix>=width-1 || iy>=height-1) return null;
    const offset=(iy*width+ix)*4, next=offset+width*4;
    if (!data[offset+3] || !data[offset+7] || !data[next+3] || !data[next+7]) return null;
    return [0,1,2].map(i=>data[offset+i]*(1-a)*(1-b)+data[offset+4+i]*a*(1-b)+
      data[next+i]*(1-a)*b+data[next+4+i]*a*b);
  };
}

const light=rgb=>(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]);
const green=([r,g,b])=>g-.65*r-.35*b;
const saturation=rgb=>Math.max(...rgb)-Math.min(...rgb);
const mean=list=>list[0].map((_,i)=>list.reduce((sum,c)=>sum+c[i],0)/list.length);
const difference=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));

function pavementEdge(sample,p,dx,dz,expected,baseline,excluded) {
  let selected=null;
  const pixel=d=>sample(p[0]+dx*d,p[1]+dz*d);
  const inner=Math.max(1.35,expected-1.8), outer=Math.min(12,expected+4.45);
  for (let distance=inner;distance<=outer;distance+=.42) {
    const inside=[pixel(distance-.45),pixel(distance-.95)], outside=[pixel(distance+.60),pixel(distance+1.20)];
    if (inside.some(v=>!v) || outside.some(v=>!v)) continue;
    const road=mean(inside), turf=mean(outside);
    if (light(road)<32 || light(turf)<26 || light(road)>230 || excluded(p[0]+dx*distance,p[1]+dz*distance)) continue;
    const grassGap=green(turf)-green(road), chromaGap=saturation(turf)-saturation(road);
    const match=difference(road,baseline), contrast=difference(road,turf);
    if (grassGap<5 || chromaGap<6 || green(turf)<8 || saturation(turf)<16 || match>42 || contrast<15) continue;
    const confidence=clamp(.49+grassGap*.012+chromaGap*.002+contrast*.0016-match*.0036-Math.abs(distance-expected)*.014,0,.96);
    if (confidence>=MIN_CONFIDENCE && (!selected || confidence>selected.confidence)) selected={distance,confidence};
  }
  return selected;
}

function pathEdge(sample,p,dx,dz,expected,baseline,excluded) {
  const pixel=d=>sample(p[0]+dx*d,p[1]+dz*d);
  const far=expected+1.57;
  const edgePixels=[pixel(far-.33),pixel(far)];
  if (edgePixels.some(rgb=>!rgb)) return null;
  const turf=mean(edgePixels);
  const grassGap=green(turf)-green(baseline), contrast=difference(turf,baseline);
  if (green(turf)<10 || grassGap<8 || contrast<18 || difference(...edgePixels)>40 || light(turf)<33) return null;
  const turfVector=turf.map((value,i)=>value-baseline[i]);
  const fraction=rgb=>rgb ? turfVector.reduce((sum,value,i)=>sum+value*(rgb[i]-baseline[i]),0)/contrast**2 : NaN;
  const step=.19;
  let previous=fraction(pixel(.34)), distance=.34+step;
  for (;distance<=expected+1.21;distance+=step) {
    const mixed=fraction(pixel(distance));
    if (previous<=.5 && mixed>.5) {
      const edge=distance-step+(.5-previous)/(mixed-previous)*step;
      if (edge<.64 || excluded(p[0]+dx*edge,p[1]+dz*edge) || !(fraction(pixel(edge+.45))>=.60)) return null;
      const confidence=clamp(.58+grassGap*.009+contrast*.0015-Math.abs(edge-expected)*.022,0,.96);
      return confidence>=MIN_CONFIDENCE?{distance:edge,confidence}:null;
    }
    previous=mixed;
  }
  return null;
}

export function inferPavement(vectors,bounds,imagery) {
  const sample=pixelSampler(imagery);
  const excludedPolygons=[...vectors.buildings,...vectors.water,...vectors.courts,...(vectors.parking ?? [])];
  const excluded=(x,z)=>excludedPolygons.some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
  const roads=[];
  let edited=0, confidenceSum=0, adjustment=0, largest=0;
  const candidates=chooseCandidates(vectors.roads,bounds);
  const imagePitch=Math.max((imagery.bounds[2]-imagery.bounds[0])/imagery.frame.width,
    (imagery.bounds[3]-imagery.bounds[1])/imagery.frame.height);
  for (const road of candidates) {
    const {stations,walk}=road, half=road.width*.5;
    const probe=walk?.33:.60;
    const sides=[Array(stations.length),Array(stations.length)];
    for (let i=1;i<stations.length-1;i++) {
      const p=stations[i];
      if (!contains(bounds,...p) || excluded(...p)) continue;
      const [x,z]=p, [dx,dz,miter]=crossDirection(stations,i);
      if (miter>1.13) continue;
      const baselineRGB=[sample(x,z),sample(x-dx*probe,z-dz*probe),sample(x+dx*probe,z+dz*probe)];
      if (baselineRGB.some(v=>!v)) continue;
      const baseline=mean(baselineRGB);
      if (light(baseline)<36 || light(baseline)>230 || saturation(baseline)>36 || green(baseline)>8) continue;
      const edge=walk?pathEdge:pavementEdge;
      const left=edge(sample,p,-dx,-dz,half,baseline,excluded);
      const right=edge(sample,p,dx,dz,half,baseline,excluded);
      if (walk && (!left || !right || left.distance+right.distance<2*imagePitch ||
        Math.abs(left.distance-right.distance)>.67)) continue;
      sides[0][i]=left;
      sides[1][i]=right;
    }
    const records=[];
    for (let i=1;i<stations.length-1;i++) {
      const widths=[half,half], edgeScores=[null,null];
      const shifts=[];
      for (let side=0;side<2;side++) {
        const edge=sides[side][i];
        if (!edge) continue;
        // Require support at adjacent samples with comparable geometry. Large isolated changes
        // are typically a driveway, crossroad, parked vehicle or tree shadow.
        const supported=sides[side].slice(Math.max(0,i-2),i+3).filter(next=>next && Math.abs(next.distance-edge.distance)<(walk?.49:1.3));
        if (supported.length<3) continue;
        const weighted=supported.reduce((total,next)=>total+next.distance*next.confidence,0);
        const weight=supported.reduce((total,next)=>total+next.confidence,0);
        const shift=clamp(weighted/weight-half,walk?-.38:-1.7,walk?.96:3.4);
        if (!walk && Math.abs(shift)<.62) continue;
        shifts.push({side,shift,confidence:weight/supported.length});
      }
      if (!shifts.length || walk && (shifts.length!==2 ||
        Math.abs(shifts[0].shift+shifts[1].shift)<.55 ||
        Math.abs(shifts[0].shift-shifts[1].shift)>.57)) continue;
      for (const {side,shift,confidence} of shifts) {
        widths[side]=Math.round((half+shift)*100)/100;
        edgeScores[side]=Math.round(confidence*1000)/1000;
      }
      records.push([i,...widths,...edgeScores]);
    }
    let accepted;
    if (walk) {
      accepted=[];
      let start=0;
      for (let i=1;i<=records.length;i++) {
        if (i<records.length && records[i][0]===records[i-1][0]+1) continue;
        // An isolated widening produces a lump even when its cross section
        // appears valid. Require successive changed stations along the path.
        if (i-start>=3) accepted.push(...records.slice(start,i));
        start=i;
      }
    } else accepted=fitRoadWidths(road,records,bounds);
    for (const [,left,right,a,b] of accepted) {
      for (const [width,confidence] of [[left,a],[right,b]]) {
        if (confidence==null) continue;
        const shift=Math.abs(width-half);
        edited++;
        confidenceSum+=confidence;
        adjustment+=shift;
        largest=Math.max(largest,shift);
      }
    }
    if (accepted.length) roads.push({id:road.id,records:accepted,...(walk?{walk:true}:{})});
  }
  return {roads, candidates:candidates.length, edited, meanConfidence:edited?confidenceSum/edited:null,
    meanAdjustment:edited?adjustment/edited:null,maxAdjustment:largest};
}
