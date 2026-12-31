import {cropTag} from '../../data/crop-tags.js';
import {decide,evidenceOf} from '../../world/feature-evidence.js';
import {sitesOf} from '../../data/sites.js';
import {rowSpectrum} from './row-spectrum.js';
import {rowAxis,rowBlock} from './row-block.js';
import {headlands,orchardTracks} from './headlands.js';
import {labelFields} from './label-fields.js';
import {fromRing,intersect,polygonRegion,rectRegion,toPolygons,union} from '../ground/clip.js';
import {area,clamp,inside,sampleLight,subset,touches} from './layout.js';
import {builtUp} from './label-edge.js';
import {plantable,setBack} from './set-back.js';
import {sownYearly} from '../farm/sown.js';

export const HEIGHT={rice:.92,sugarcane:3.2,corn:2.3,soybean:.65,grain:.8,cotton:.95,vegetable:.32,sorghum:1.65,plasticulture:.18,bare:.10,hay:.32};
export const ROWS={rice:8,grain:8,hay:3,bare:6};
export const SPACING={rice:.30,sugarcane:1.5,pasture:0,corn:.78,soybean:.64,grain:.38,cotton:.95,vegetable:.8,sorghum:.76,plasticulture:1.55,bare:.66,hay:4.8,orchard:6.5,vineyard:2.9};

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
/** What one field is, from its tag, the labels under the whole of it, and the mosaic over the whole of it: alike in every tile. */
function decision(tile,p,other,fromLabels=false) {
  const key=`${p.id}|${p.box.map(Math.round).join()}`,explicit=cropTag(p.tags,p.raw),labels=fromLabels?null:tile.cdl?.of?.(p) ?? null,tag=explicit && explicit!=='farmland'?explicit:null;
  const woody=/^(orchard|vineyard)$/.test(p.kind)?p.kind:null;
  // Mostly something other than crops (grass, houses, water): the labels outlive a boundary drawn years before.
  if (!woody && !tag && labels && labels.share<.5) return null;
  let crop=woody ?? tag ?? labels?.crop ?? (fromLabels || SPACING[p.cls]?p.cls:null);
  // Nothing says what is grown: the ground is farmed, but no rows are invented for it.
  if (!crop || p.cls==='meadow' && crop!=='hay' && crop!=='pasture') return null;
  // The label outline is a moving window. Its local extent must never set
  // the colour, growth or direction of rows shared with the next owner.
  const figures=fromLabels?null:evidenceOf(tile).polygon({id:`field:${key}`,outer:p.outer,holes:p.holes ?? [],box:p.box},{inset:8});
  const fresh=figures?.fresh.p50 ?? null;
  let dormant=fresh!==null && fresh<(crop==='vineyard' || crop==='orchard'?-.08:-.016);
  let yaw=fromLabels?p.yaw:longEdge(p),measurement={confidence:0};
  const samples=fromLabels?[]:probes(p,commonWindow(p.box),5),light=sampleLight(tile.imagery);
  if (samples.length && tile.imagery) {
    const trees=crop==='orchard' || crop==='vineyard';
    measurement=stripes(light,...samples[samples.length>>1],yaw,2,trees?10:crop==='hay'?9:5,!trees && crop!=='hay');
    // Rows run along an edge of the field unless the picture says otherwise, and clearly.
    if (measurement.confidence>.45) {
      yaw+=Math.round((measurement.yaw-yaw)/(Math.PI/2))*Math.PI/2;
      if (Math.abs(Math.sin(measurement.yaw-yaw))>.25 && (measurement.across || measurement.confidence>.70)) yaw=measurement.yaw;
    }
  }
  // A land-use outline can outlive an orchard conversion. Require a
  // substantial majority over the *whole* parcel before changing kits.
  if (woody && !tag && labels?.woodyShare>=.6 && labels.crop!==woody) crop=labels.crop;
  // A mapped orchard alone may be obsolete. Repeated CDL votes, a crop
  // sequence polygon or periodic texture also identify a block without
  // requiring gaps between touching crowns along the row.
  if (crop==='orchard' && !fromLabels && !p.csb && !tag && labels?.crop!=='orchard' && !measurement.across) {
    const [w,n,e,z]=p.box.map((v,k)=>k<2?(Math.ceil(p.box[k+2]/256)-1)*256-50:(Math.floor(p.box[k-2]/256)+1)*256+50);
    const crowns=(x,z)=>(tile.lidar?.canopies ?? []).filter(t=>t.height>=2 && t.height<=9 && Math.abs(t.x-x)<14 && Math.abs(t.z-z)<14).length;
    if (!samples.some(([x,y])=>x>=w && x<e && y>=n && y<z && crowns(x,y)>=4)) {
      if (!labels?.crop) return null;
      crop=labels.crop;
    }
  }
  const block=crop==='orchard' || crop==='vineyard'?rowBlock(crop,p,labels?.orchardCode ?? p.code):null;
  const survey=block && (fromLabels?p.survey:rowSpectrum(tile.imagery,samples,crop));
  if (survey) {
    yaw=survey.yaw;
    block.cover=survey.cover;
    block.alley=survey.alley;
    dormant=false;
  } else if (block && !fromLabels) {
    yaw=rowAxis(tile.imagery,samples,yaw);
    // The median of bright alleys can be brown even in a leafy vineyard.
    if (figures?.fresh.p90>.015 || measurement.across) dormant=false;
  }
  const direction=parseFloat(p.raw?.direction);
  if (Number.isFinite(direction)) yaw=(180-direction)*Math.PI/180;
  yaw=((Math.round(yaw*180/Math.PI)%180+180)%180)*Math.PI/180;
  const pitch=crop==='farmland' || crop==='pasture'?0:clamp(parseFloat(p.raw?.row_spacing) || survey?.across || (crop==='orchard' && measurement.across>=3.5?measurement.across:null) || block?.across || SPACING[crop],.28,12);
  // A brown picture says when it was taken, not what stands there in July: what is sown each year keeps its own calendar (season-climate.js
  // cropYear) as a field of ordinary green. Small grain is off by midsummer and stays as it was seen.
  const unread=dormant && sownYearly(crop,tile.region),seen=unread?null:fresh;
  if (unread) dormant=false;
  // Hay lies in rows for some days of a summer: only where the picture shows them. At other times it stands, a meadow like any other.
  const windrows=crop==='hay' && measurement.across>=3.4;
  const depth=clamp(.36+(seen ?? .1)*1.5+(DEPTH[crop] ?? 0),.08,.95);
  // The plants are as deep a green as the ground beneath them is drawn (render/ground-materials.js).
  const tint=TINT[crop]?.map((v,k)=>v*([1.24,1.12,1][k]*(1-depth)+[.76,.9,.98][k]*depth)*(fromLabels?[.91,.74,.80][k]:1)) ?? [1,1,1];
  const annual=/^(corn|sorghum|soybean|cotton|vegetable|grain|rice|sugarcane)$/.test(crop);
  // Only annual rows are also painted into the ground in whole centimetres.
  const across=annual && pitch<=2.55?Math.round(pitch*100)/100:pitch;
  const growth=dormant && annual?.48:clamp(.86+(seen ?? 0)*1.2,.6,1);
  const circle=fromLabels || block?null:p.csb?p.circle:p.kind==='farm'?pivotCircle(p.outer):null;
  decide(tile,'field',key,`${crop} ${dormant?'dormant':'green'} ${yaw.toFixed(3)} ${across.toFixed(2)} ${growth.toFixed(2)} ${tint.map(v=>v.toFixed(2)).join()} ${circle?circle.r.toFixed(0):''}`);
  return {id:p.id,key,shape:p,other,depth,box:subset(p.box,tile.bounds),crop,yaw,across,block,along:parseFloat(p.raw?.plant_spacing) || block?.along || 5,phase:[0,0],
    growth,tint,dormant,circle,fromLabels,unread,windrows,confidence:fromLabels?(crop==='farmland'?.55:.8):.9};
}
const DEPTH={soybean:.14,cotton:-.1,sorghum:-.1,vegetable:-.04};
// Linear multipliers that bring the leaf atlas to the tone of a field seen from above.
const TINT={rice:[.55,.82,.54],sugarcane:[.54,.83,.58],corn:[.62,.74,.6],soybean:[.5,.56,.5],vegetable:[.6,.62,.56],vineyard:[.29,.46,.38],grain:[.65,.6,.7],hay:[.8,.8,.8],sorghum:[.8,.62,.7],cotton:[.85,.72,.8]};

/** Ground under fields and the avenues between them, as cover.js reads it: what lies over comes last. */
export const groundOf=({out,lanes})=>[...out.slice().reverse(),...lanes.map(shape=>({crop:shape.bare?'bare':'vegetable',shape,box:shape.box}))];

export function readFields(tile) {
  const mapped=[],seen=new Set(),take=p=>{
    const whole=tile.wholeFields?.get(String(p.id)),id=whole?`${p.id}`:`${p.id}|${p.box.map(Math.round).join()}`;
    if (seen.has(id)) return;
    seen.add(id);mapped.push(whole?{...p,...whole}:p);
  };
  for (const p of sitesOf(tile,'farm','orchard','vineyard')) if (p.type==='area' && !/farmyard|paddock|animal_keeping/.test(p.cls)) take(p);
  for (const p of tile.vectors.farmland ?? []) take({...p,cls:p.kind,kind:/^(orchard|vineyard)$/.test(p.kind)?p.kind:'farm'});
  const named=mapped.filter(p=>p.kind!=='farm' || p.raw?.crop);
  // A broad polygon of farmland holds dozens of fields: those are read one by one.
  const generic=mapped.filter(p=>!named.includes(p) && p.box[2]-p.box[0]<=1024 && p.box[3]-p.box[1]<=1024);
  const lanes=headlands(tile,mapped),fields=[],pivots=[],claimed=[...lanes];
  const add=(p,split=true)=>{
    if (!touches(p.box,tile.bounds)) return;
    const other=claimed.filter(q=>touches(q.box,p.box));
    if (other.some(q=>p.outer.every(([x,z])=>inside(q,x,z)))) return;
    const o=decision(tile,p,other);
    // A large vineyard can cross several photo mosaics without a single
    // shared sample. Survey smaller blocks centred on tile junctions,
    // with identical rings and photos for the owners at each junction.
    if (split && o?.block && tile.imagery && !probes(p,commonWindow(p.box),5).length) {
      const [w,n,e,s]=tile.bounds,region=polygonRegion([p]);
      for (let z=Math.floor((n+128)/256)*256-128;z<s;z+=256) {
        for (let x=Math.floor((w+128)/256)*256-128;x<e;x+=256) {
          const parts=toPolygons(intersect(region,rectRegion([x,z,x+256,z+256])));
          for (const part of parts) add({...p,...area(fromRing(part.outer),part.holes.map(fromRing))},false);
        }
      }
      return;
    }
    // Outlines overlap along their edges: ground is planted once, by the field that comes first.
    if (o) {fields.push(o);claimed.push(p);if (o.circle) pivots.push({...o.circle,shape:p,id:p.id});}
  };
  const boundaries=(tile.cropBoundaries ?? []).map(p=>({...p,circle:pivotCircle(p.surveyRing ?? p.outer,p.csb)}));
  const irrigated=boundaries.filter(p=>p.circle),sequence=boundaries.filter(p=>!p.circle);
  const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  for (const group of [named,irrigated,generic,sequence]) {
    for (const p of group.slice().sort(order)) add(p);
  }
  for (const p of labelFields(tile,[...claimed,...named])) fields.push(decision(tile,p,[],true));
  // Yards and road verges come out of every field, whichever source drew it: the ground, the rows and the far view read one shape.
  const back=fields.length?setBack(tile,fields.map(o=>o.box)):null;
  const lots=fields.some(o=>!o.fromLabels)?builtUp(tile):[];
  if (back || lots.length) for (const o of fields.splice(0)) {
    const kept=back?.[/^(orchard|vineyard)$/.test(o.crop)?'grove':'open'] ?? [];
    for (const shape of plantable(o.shape,lots.length && !o.fromLabels?union(kept,lots):kept)) {
      if (touches(shape.box,tile.bounds)) fields.push(shape===o.shape?o:{...o,shape,box:subset(shape.box,tile.bounds)});
    }
  }
  for (const o of fields) {
    if (o.crop!=='orchard' || !o.block?.cover) continue;
    const tracks=orchardTracks(o,tile.imagery);
    o.other.push(...tracks);
    lanes.push(...tracks);
  }
  return {out:fields,pivots,lanes,yards:back || lots.length?toPolygons(union(back?.open ?? [],lots)).map(p=>area(fromRing(p.outer),p.holes.map(fromRing))):[]};
}
