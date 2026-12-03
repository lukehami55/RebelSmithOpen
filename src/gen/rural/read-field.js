import {cropTag} from '../../data/crop-data.js';
import {sitesOf} from '../../data/sites.js';
import {headlands} from './headlands.js';
import {cdlRegions} from './cdl-regions.js';
import {clamp,inside,sampleLight,subset,touches} from './layout.js';

export const HEIGHT={corn:2.3,soybean:.65,grain:.8,cotton:.95,vegetable:.32,sorghum:1.65,plasticulture:.18,bare:.10,hay:.32};
export const ROWS={grain:8,hay:3,bare:6};
export const SPACING={corn:.78,soybean:.64,grain:.38,cotton:.95,vegetable:.8,sorghum:.76,plasticulture:1.55,bare:.66,hay:4.8,orchard:6.5,vineyard:2.9};

// A structure tensor votes on the stripe normal. Two separated transects must repeat before
// overriding the nominal row width. This rejects a lone shadow, headland or road edge.
export function stripes(light,x,z,hint,lo,hi,axisOnly=false) {
  let xx=0,xz=0,zz=0,n=0;
  for (let j=-4;j<=4;j++) for (let i=-4;i<=4;i++) {
    const a=x+i*1.63+j*.11,b=z+j*1.59,dx=light(a+.42,b)-light(a-.42,b),dz=light(a,b+.42)-light(a,b-.42);
    if (!Number.isFinite(dx+dz)) continue;
    const w=Math.min(1,45/(Math.hypot(dx,dz)||1));xx+=dx*dx*w;xz+=dx*dz*w;zz+=dz*dz*w;n++;
  }
  const power=xx+zz,confidence=n>35 && power/n>7?Math.hypot(xx-zz,2*xz)/power:0;
  const yaw=confidence>.36?-Math.atan2(2*xz,xx-zz)/2:hint,c=Math.cos(yaw),s=Math.sin(yaw);
  if(axisOnly)return {yaw,confidence};
  const step=.5,N=80,period=(cross,min,max)=>{
    const lines=[-3.4,3.4].map(o=>Array.from({length:N},(_,i)=>{
      const u=(i-N/2)*step;return cross?light(x+c*u+s*o,z-s*u+c*o):light(x+s*u+c*o,z+c*u-s*o);
    }));
    let best=null,prev=0;
    const corr=lag=>{
      let sum=0;
      for (const line of lines) {
        let a=0,b=0,aa=0,bb=0,ab=0,n=0;
        for (let i=lag;i<N;i++) {const v=line[i],w=line[i-lag];if (!Number.isFinite(v+w)) continue;a+=v;b+=w;aa+=v*v;bb+=w*w;ab+=v*w;n++;}
        if (n<30) return 0;
        sum+=(ab-a*b/n)/Math.sqrt(Math.max(1,(aa-a*a/n)*(bb-b*b/n)));
      }
      return sum/2;
    };
    const scores=Array.from({length:Math.ceil(max/step)+2},(_,i)=>corr(i));
    for (let l=1;l<scores.length-1;l++) {
      const v=scores[l];prev=Math.min(prev,v);
      if (l*step<min || v<.42 || v-prev<.35 || v<scores[l-1] || v<scores[l+1]) continue;
      if (!best || v>best.score+.16) best={spacing:l*step,score:v};
    }
    return best?.spacing ?? null;
  };
  return {yaw,confidence,across:confidence>.36?period(true,lo,hi):null,along:hi>=5?period(false,3,10):null};
}

// Fit circles to triples of well separated vertices. The boundary must actually follow the
// arc (many short consecutive chords); four rounded corners or an oval do not qualify.
export function pivotCircle(ring,coarse=false) {
  if (ring.length<13) return null;
  const pts=ring.filter((p,i)=>!i || Math.hypot(p[0]-ring[i-1][0],p[1]-ring[i-1][1])>.5);
  let best=null;
  for (let k=0;k<pts.length;k+=Math.max(1,Math.floor(pts.length/20))) {
    const a=pts[k],b=pts[(k+Math.floor(pts.length*.22))%pts.length],c=pts[(k+Math.floor(pts.length*.45))%pts.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],ex=c[0]-a[0],ez=c[1]-a[1],det=2*(dx*ez-ex*dz);
    if (Math.abs(det)<10) continue;
    const d=dx*dx+dz*dz,e=ex*ex+ez*ez,x=a[0]+(d*ez-e*dz)/det,z=a[1]+(dx*e-ex*d)/det,r=Math.hypot(x-a[0],z-a[1]);
    if (r<55 || r>720) continue;
    let sweep=0,hits=0;
    for (let i=0;i<pts.length;i++) {
      const p=pts[i],q=pts[(i+1)%pts.length],chord=Math.hypot(p[0]-q[0],p[1]-q[1]);
      if (chord>r*.35 || [p,q].some(v=>Math.abs(Math.hypot(v[0]-x,v[1]-z)-r)>Math.max(1.7,r*(coarse?.105:.018)))) continue;
      sweep+=chord/r;hits++;
    }
    if (hits>=(coarse?20:10) && sweep>(coarse?4.8:1.45) && (!best || sweep>best.sweep)) best={x,z,r,sweep};
  }
  return best;
}

const median=a=>a.length?a.sort((a,b)=>a-b)[a.length>>1]:null;
function longEdge(p) {
  let length=0,yaw=0;
  for(let i=0;i<p.outer.length;i++){
    const a=p.outer[i],b=p.outer[(i+1)%p.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    if(l>length){length=l;yaw=Math.atan2(dx,dz);}
  }
  return yaw;
}
// Only sample photo blocks that every owner of this parcel requests. A broad
// parcel can have no such block. Its class and axis then supply the stable prior.
function commonWindow(box) {
  return box.map((v,k)=>{
    const axis=k%2,far=k<2?Math.ceil(box[axis+2]/256)-1:Math.floor(box[axis]/256);
    return k<2?Math.max(v,512*Math.floor((far*256-64)/512)+21):
      Math.min(v,512*Math.ceil(((far+1)*256+64)/512)-21);
  });
}
function probes(p,box,count,contains=(x,z)=>inside(p,x,z)) {
  const pts=[];
  if(box[0]>=box[2]||box[1]>=box[3])return pts;
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const x=box[0]+(i+.5)*(box[2]-box[0])/count,z=box[1]+(j+.5)*(box[3]-box[1])/count;
    if(contains(x,z))pts.push([x,z]);
  }
  return pts;
}
function sharedRoadAxis(tile,p) {
  const b=p.source?.box??p.box,x=(b[0]+b[2])/2,z=(b[1]+b[3])/2;
  // Only roads within all owners' vector halos can choose a common axis.
  const r=Math.min(x-(Math.ceil(b[2]/256)-1)*256+64,z-(Math.ceil(b[3]/256)-1)*256+64,
    (Math.floor(b[0]/256)+1)*256+64-x,(Math.floor(b[1]/256)+1)*256+64-z,72);
  if(r<=0)return null;
  let yaw=null,nearest=r;
  for(const road of tile.vectors.roads??[])for(let k=1;k<road.points.length;k++){
    const a=road.points[k-1],b=road.points[k],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    if(l<100)continue;
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1),d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
    if(d<nearest){nearest=d;yaw=Math.atan2(dx,dz);}
  }
  return yaw;
}
function decision(tile,p,other) {
  const explicit=cropTag(p.tags,p.raw),votes=new Map(),nd=[],green=[],brightness=[],light=sampleLight(tile.imagery);
  const samples=p.open?[]:probes(p,commonWindow(p.source?.box??p.box),5,p.source?.has);
  // The raster covers whole aligned blocks. Large field fragments at a survey
  // limit use their USDA sequence class instead of a majority of partial data.
  const survey=p.region||p.photo?[]:probes(p,p.box,9),labels=survey.map(q=>tile.cdl?.(...q));
  if(labels.every(v=>v!==undefined) && (p.box[2]-p.box[0]<1024 && p.box[3]-p.box[1]<1024 || labels.every(Boolean)))
    for(const v of labels)if(v)votes.set(v,(votes.get(v)??0)+1);
  const dominant=[...votes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];
  let crop=['orchard','vineyard'].includes(p.kind)?p.kind:explicit && explicit!=='farmland'?explicit:
    dominant??(SPACING[p.cls]?p.cls:null);
  for(const q of samples){
    const n=tile.imagery?.ndvi(...q),rgb=tile.imagery?.color(...q);
    if(n!=null)nd.push(n);
    if(rgb){green.push((rgb[1]-rgb[0])/(rgb[1]+rgb[0]+1));brightness.push(rgb[1]);}
  }
  const ndvi=median(nd),chroma=p.photo?p.surveyChroma:median(green)??p.surveyChroma??null;
  const dormant=chroma==null?crop==='vineyard':chroma<-.012 || chroma<.001 && (ndvi??.22)<.4;
  crop??=dormant?'bare':tile.region?.arid?'grain':'corn';
  if(p.cls==='meadow' && crop!=='hay')return null;
  let yaw=p.photo?p.yaw:p.region?(p.source && !p.source.open && p.source.box[2]-p.source.box[0]>p.source.box[3]-p.source.box[1]?Math.PI/2:0):longEdge(p),measurement={confidence:0};
  if(p.region && !p.open)yaw=sharedRoadAxis(tile,p)??yaw;
  if(!p.photo && samples.length && tile.imagery){
    const q=samples[samples.length>>1];
    const woody=crop==='orchard'||crop==='vineyard';
    measurement=stripes(light,...q,yaw,2,woody?10:5,!woody);
    if(measurement.confidence>.45) {
      const turn=Math.round((measurement.yaw-yaw)/(Math.PI/2))*Math.PI/2;
      yaw+=turn;
      if(p.region || p.photo || Math.abs(Math.sin(measurement.yaw-yaw))>.25 && (measurement.across || measurement.confidence>.70))yaw=measurement.yaw;
    }
  }
  if(p.photo && samples.length>=5 && tile.imagery){
    // The longer side of a rectangular plot is not always the planted axis.
    // Several independent row-normal tensors choose between its two edges.
    let xx=0,xy=0,zz=0;
    for(let k=1;k<samples.length;k+=Math.ceil(samples.length/7)){
      const [x,z]=samples[k];
      for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
        const a=x+i*1.67,b=z+j*1.61,dx=light(a+.45,b)-light(a-.45,b),dz=light(a,b+.45)-light(a,b-.45);
        if(!Number.isFinite(dx+dz))continue;
        const w=1/Math.max(1,Math.hypot(dx,dz)/14);xx+=dx*dx*w;xy+=dx*dz*w;zz+=dz*dz*w;
      }
    }
    if(Math.hypot(xx-zz,2*xy)>(xx+zz)*.26){
      const row=-Math.atan2(2*xy,xx-zz)/2,edge=p.yaw+Math.round((row-p.yaw)/(Math.PI/2))*Math.PI/2;
      yaw=Math.abs(Math.sin(edge-row))<.14?edge:row;
    }
  }
  if(crop==='orchard') {
    const b=p.source?.box??p.box,common=b.map((v,k)=>k<2?(Math.ceil(b[k+2]/256)-1)*256-50:(Math.floor(b[k-2]/256)+1)*256+50);
    const confirmed=measurement.across && measurement.along || samples.some(([x,z])=>
      x>=common[0] && x<common[2] && z>=common[1] && z<common[3] &&
      (tile.lidar?.canopies??[]).filter(t=>t.height>=2 && t.height<=9 && Math.abs(t.x-x)<14 && Math.abs(t.z-z)<14).length>=4);
    if(!confirmed)crop=dormant?'bare':'vegetable';
  }
  const direction=parseFloat(p.raw?.direction);
  if(Number.isFinite(direction))yaw=(180-direction)*Math.PI/180;
  yaw=((Math.round(yaw*180/Math.PI)%180+180)%180)*Math.PI/180;
  const phase=[0,0],across=clamp(parseFloat(p.raw?.row_spacing)||(crop==='orchard'?measurement.across:null)||SPACING[crop],.28,12);
  const y=p.photo?p.surveyGreen:median(brightness)??p.surveyGreen,gain=y==null?1:clamp((y/120)**1.5,.55,1.18);
  const tint=[gain,gain*(chroma!=null&&chroma<.04?.89:1),gain*(chroma!=null&&chroma<.04?1.14:1)];
  const annual=['corn','sorghum','soybean','cotton','vegetable','grain'].includes(crop);
  const growth=dormant&&annual?.48:clamp(.72+(ndvi??.35)*.52+Math.max(0,chroma??0)*.7,.50,1);
  const circle=!p.region && p.kind==='farm'?pivotCircle(p.outer,p.csb):null;
  return {id:p.id,shape:p,other,box:subset(p.box,tile.bounds),crop,yaw,across,along:parseFloat(p.raw?.plant_spacing)||5,phase,
    growth,tint,dormant,ndvi,cdl:dominant,circle,confidence:p.region?.75:.9};
}
export function readFields(tile) {
  const mapped=sitesOf(tile,'farm','orchard','vineyard').filter(p=>p.type==='area' && !/farmyard|paddock|animal_keeping/.test(p.cls));
  for(const p of tile.vectors.farmland??[])if(!mapped.some(q=>q.id===p.id))mapped.push({...p,cls:p.kind,kind:'farm'});
  const named=mapped.filter(p=>p.kind!=='farm'||p.raw?.crop);
  // A broad agricultural land-use polygon can contain dozens of independent
  // fields. Use actual sequence parcels and connected labels inside its extent.
  const generic=mapped.filter(p=>!named.includes(p) && !(tile.cdl &&
    (p.box[2]-p.box[0]>1024 || p.box[3]-p.box[1]>1024)));
  const lanes=headlands(tile,mapped),fields=[],pivots=[],claimed=[...lanes];
  const add=p=>{
    if(!touches(p.box,tile.bounds))return;
    const other=claimed.filter(q=>touches(q.box,p.box));
    if(other.some(q=>p.outer.every(([x,z])=>inside(q,x,z))))return;
    const o=decision(tile,p,other);
    if(o){fields.push(o);if(o.circle)pivots.push({...o.circle,shape:p,id:p.id});}
  };
  for(const group of [named,tile.cdl?.photoFields??[],tile.cropBoundaries??[],generic]){
    for(const p of group)add(p);
    claimed.push(...group);
  }
  for(const p of cdlRegions(tile,claimed))add(p);
  return {out:fields,pivots,lanes};
}
