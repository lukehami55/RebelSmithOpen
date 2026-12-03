import {cropTag} from '../../data/crop-data.js';
import {sitesOf} from '../../data/sites.js';
import {axis,boxRing,clamp,inside,sampleLight,subset,touches} from './layout.js';

export const HEIGHT={corn:2.15,soybean:.65,grain:.8,cotton:.95,vegetable:.32,sorghum:1.65,plasticulture:.18,bare:.10,hay:.32};
export const ROWS={grain:8,hay:3,bare:6};
export const SPACING={corn:.78,soybean:.64,grain:.38,cotton:.95,vegetable:.8,sorghum:.76,plasticulture:1.55,bare:.66,hay:4.8,orchard:6.5,vineyard:2.9};

// A structure tensor votes on the stripe normal. Two separated transects must repeat before
// overriding the nominal row width. This rejects a lone shadow, headland or road edge.
export function stripes(light,x,z,hint,lo,hi) {
  let xx=0,xz=0,zz=0,n=0;
  for (let j=-4;j<=4;j++) for (let i=-4;i<=4;i++) {
    const a=x+i*1.63+j*.11,b=z+j*1.59,dx=light(a+.42,b)-light(a-.42,b),dz=light(a,b+.42)-light(a,b-.42);
    if (!Number.isFinite(dx+dz)) continue;
    const w=Math.min(1,45/(Math.hypot(dx,dz)||1));xx+=dx*dx*w;xz+=dx*dz*w;zz+=dz*dz*w;n++;
  }
  const power=xx+zz,confidence=n>35 && power/n>7?Math.hypot(xx-zz,2*xz)/power:0;
  const yaw=confidence>.36?-Math.atan2(2*xz,xx-zz)/2:hint,c=Math.cos(yaw),s=Math.sin(yaw);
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

const ownsPatch=(b,q)=>q.x>=b[0] && q.x<b[2] && q.z>=b[1] && q.z<b[3];
function crownPhase(photo,x,z,yaw,across,along) {
  if (!photo) return [0,0];
  const c=Math.cos(yaw),s=Math.sin(yaw),sum=[0,0,0,0];
  let mass=0,weight=0,base=photo.ndvi(x,z) ?? 0;
  for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
    const px=x+i*1.31,pz=z+j*1.27,v=photo.ndvi(px,pz);
    if (v==null) continue;
    const w=v-base,u=(c*px-s*pz)*2*Math.PI/across,t=(s*px+c*pz)*2*Math.PI/along;
    sum[0]+=w*Math.cos(u);sum[1]+=w*Math.sin(u);sum[2]+=w*Math.cos(t);sum[3]+=w*Math.sin(t);mass+=Math.abs(w);weight++;
  }
  return [across,along].map((spacing,k)=>weight && Math.hypot(sum[k*2],sum[k*2+1])>Math.max(.25,mass*.16)?Math.atan2(sum[k*2+1],sum[k*2])*spacing/(2*Math.PI):0);
}
export function readFields(tile) {
  const plots=sitesOf(tile,'farm','orchard','vineyard').filter(p=>p.type==='area' && !/farmyard|paddock|animal_keeping/.test(p.cls));
  for (const p of tile.vectors.farmland ?? []) if (!plots.some(s=>s.id===p.id)) plots.push({...p,kind:'farm',cls:p.kind});
  const mappedPlots=plots.slice();
  for (const p of tile.cropBoundaries ?? []) if (!mappedPlots.some(q=>inside(q,(p.box[0]+p.box[2])/2,(p.box[1]+p.box[3])/2))) plots.push(p);
  const out=[],pivots=[],light=sampleLight(tile.imagery),bound=tile.bounds;
  if (!plots.length && !tile.cdl) return {out,pivots};
  const halo=tile.padded ?? bound,cdlOnly={box:halo,outer:boxRing(halo),id:'cdl',kind:'farm',cdlOnly:true};
  // A patch is the common 64 m survey window, also when the field crosses a tile boundary.
  // An individual field may rotate or change crop on the other side of a headland.
  for (const p of [...plots,...(tile.cdl?[cdlOnly]:[])]) {
    if (!touches(p.box,bound)) continue;
    const mapped=p.cdlOnly?null:cropTag(p.tags,p.raw),f=p.cdlOnly?{yaw:0}:axis(p);
    const circle=!p.cdlOnly && p.kind==='farm' && pivotCircle(p.outer,p.csb);
    if (circle) pivots.push({...circle,shape:p,id:p.id});
    const win=subset(p.box,bound),first=out.length;
    let axisVote=0,cosVote=0,sinVote=0;
    if (!p.cdlOnly) {
      // Prefer an actual straight field edge to the diagonal of an enclosing rectangle.
      let longest=0;
      for (let i=0;i<p.outer.length;i++) {
        const a=p.outer[i],b=p.outer[(i+1)%p.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
        if (len>longest) {longest=len;f.yaw=Math.atan2(dx,dz);}
      }
    }
    for (let z=Math.floor(win[1]/64)*64;z<win[3];z+=64) for (let x=Math.floor(win[0]/64)*64;x<win[2];x+=64) {
      const box=subset([x,z,x+64,z+64],win),cx=(box[0]+box[2])/2,cz=(box[1]+box[3])/2;
      let probe=null;
      for (const [fx,fz] of [[.5,.5],[.25,.25],[.75,.75],[.25,.75],[.75,.25]]) {
        const a=box[0]+(box[2]-box[0])*fx,b=box[1]+(box[3]-box[1])*fz;
        if (inside(p,a,b) && (!p.cdlOnly || !plots.some(s=>inside(s,a,b)))) {probe=[a,b];break;}
      }
      if (!probe) continue;
      const [a,b]=probe,cdl=tile.cdl?.(a,b),ndvi=tile.imagery?.ndvi(a,b);
      if (p.cdlOnly && !cdl) continue;
      let crop=p.kind==='orchard' || p.kind==='vineyard'?p.kind:cdl ?? (mapped==='farmland'?null:mapped) ?? (SPACING[p.cls]?p.cls:null);
      if (p.cls==='meadow' && crop!=='hay') continue;
      crop??=ndvi!=null && ndvi<.13?'bare':tile.region?.arid?'grain':'corn';
      const woody=crop==='orchard' || crop==='vineyard',space=SPACING[crop] ?? .8;
      const measured=stripes(light,a,b,f.yaw,woody?2:Math.max(.9,space*.7),woody?10:crop==='hay'?8:2.2);
      if (p.cdlOnly && !woody && measured.confidence<.22 && ndvi==null) continue;
      const rgb=tile.imagery?.color(a,b);
      if (crop==='vegetable' && measured.confidence>.65 && measured.across && ndvi!=null && ndvi<.24) {
        const c=Math.cos(measured.yaw),s=Math.sin(measured.yaw),samples=Array.from({length:18},(_,i)=>light(a+(i-9)*.5*c,b-(i-9)*.5*s)).sort((u,v)=>u-v);
        if (samples[14]>164 && samples[14]-samples[3]>48) crop='plasticulture';
      }
      if (!cdl && !mapped && crop==='hay' && ndvi>.45 && !measured.across) continue;
      if (!cdl && !mapped && !SPACING[p.cls] && !woody && ndvi!=null && ndvi<.10 && rgb && rgb[0]>=rgb[1]*1.015 && crop!=='plasticulture' && crop!=='hay') crop='bare';
      const tag=parseFloat(p.raw?.direction);
      // The furrows normally run along one of the headland axes. Snap a noisy gradient
      // near those axes, but retain a clear diagonal repeat inside a divided field.
      const quarter=Math.PI/2,axisYaw=f.yaw+Math.round((measured.yaw-f.yaw)/quarter)*quarter;
      if (crop==='vineyard' && measured.confidence>.44) {
        const weight=measured.confidence**2;cosVote+=weight*Math.cos(2*measured.yaw);sinVote+=weight*Math.sin(2*measured.yaw);
      }
      axisVote+=Math.cos(2*(measured.yaw-f.yaw))*measured.confidence**2;
      const observed=Math.abs(measured.yaw-axisYaw)<(measured.across ? .09 : .24)?axisYaw:Math.round(measured.yaw*36/Math.PI)*Math.PI/36;
      const yaw=Number.isFinite(tag)?Math.PI-tag*Math.PI/180:p.cdlOnly?observed:axisYaw;
      const across=clamp(Number(p.raw?.row_spacing) || (crop==='orchard'?measured.across:null) || SPACING[crop],.28,12),along=Number(p.raw?.plant_spacing) || measured.along || (crop==='orchard'?5:2);
      const growth=clamp(.55+(ndvi ?? .32)*.95,.45,1.13);
      const phase=crop==='orchard'?crownPhase(tile.imagery,a,b,yaw,across,along):[0,0];
      const heights=crop==='orchard'?(tile.lidar?.canopies ?? []).filter(q=>q.height>=1.8 && q.height<=8 && ownsPatch(box,q)).map(q=>q.height).sort((a,b)=>a-b):[];
      out.push({id:p.id,shape:p,box,phase,cdl,height:heights.length>2?heights[Math.floor(heights.length/2)]:null,crop,yaw,across,along,growth,ndvi,luminance:light(a,b),x:cx,z:cz,confidence:cdl ? .9 :Math.max(.58,measured.confidence),cdlOnly:p.cdlOnly,other:p.cdlOnly?plots:[]});
    }
    if (!p.cdlOnly && !Number.isFinite(parseFloat(p.raw?.direction))) {
      // A circular parcel has no preferred long axis. Its clipped aerial survey
      // sees different arcs in each tile; use the common full parcel edge there.
      const yaw=Math.hypot(cosVote,sinVote)>.4?Math.round(Math.atan2(sinVote,cosVote)*18/Math.PI)*Math.PI/36:f.yaw+(!circle && !p.csb && axisVote<-.2?Math.PI/2:0);
      for (let i=first;i<out.length;i++) if (out[i].crop!=='orchard') out[i].yaw=Math.round(yaw*180/Math.PI)*Math.PI/180;
    }
    if (!p.cdlOnly && (!mapped || mapped==='farmland') && !SPACING[p.cls]) {
      const samples=out.slice(first).filter(o=>!o.cdl);
      if (samples.length && samples.some(o=>o.crop==='bare')) {
        const counts=new Map();
        for (const o of samples) counts.set(o.crop,(counts.get(o.crop) ?? 0)+1);
        const dominant=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
        for (const o of samples) {o.crop=dominant;o.across=SPACING[dominant];}
      }
    }
  }
  return {out,pivots};
}
