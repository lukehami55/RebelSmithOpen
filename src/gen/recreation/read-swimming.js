import {rectFrame,areaOf,depthInside} from './geometry.js';
import {median,components,patch} from './evidence.js';
import {colourClass,lightness} from './palette.js';
import {schemeSlot} from './read-play-pieces.js';

function stripes(tile,f,inset=.4) {
  if (f.hu<10 || f.hv<3.6 || f.hu>55 || f.hv>36) return null;
  const step=.18,profile=[];
  for (let v=-f.hv+inset;v<f.hv-inset;v+=step) {
    const values=[];
    for (let k=-4;k<=4;k++) {
      const c=tile.imagery.color(...f.at(f.hu*k/5.5,v));
      if (c) values.push(lightness(c));
    }
    profile.push(values.length>=7?median(values):NaN);
  }
  const peaks=[];
  for (let i=4;i<profile.length-4;i++) {
    const d=Math.min(profile[i-4],profile[i+4])-profile[i];
    if (d<4 || !Number.isFinite(d) || profile[i]>profile[i-1] || profile[i]>=profile[i+1]) continue;
    let a=i,b=i;
    while (a>i-3 && profile[a-1]<profile[i]+d*.5) a--;
    while (b<i+3 && profile[b+1]<profile[i]+d*.5) b++;
    peaks.push({v:-f.hv+inset+(a+b)*.5*step,width:Math.min(.5,Math.max(.16,(b-a+1)*step-.18)),contrast:d});
  }
  let best=null;
  // At NAIP resolution a trough can move by most of a pixel or vanish under a swimmer.
  for (const anchor of peaks) for (let pitch=1.75;pitch<=3.01;pitch+=.05) {
    const slots=new Map();
    for (const p of peaks) {
      const k=Math.round((p.v-anchor.v)/pitch),error=Math.abs(p.v-anchor.v-k*pitch);
      if (error>.41 || error>=(slots.get(k)?.error ?? Infinity)) continue;
      slots.set(k,{...p,error,k});
    }
    if (slots.size<4) continue;
    const run=[...slots.values()],start=run[0].k,count=run.at(-1).k-start+1;
    if (count-slots.size>1 || count*pitch<f.hv*1.32) continue;
    const contrast=median(run.map(p=>p.contrast));
    if (contrast<6) continue;
    const error=run.reduce((n,p)=>n+p.error,0)/run.length;
    const score=slots.size*(1-error)*Math.min(22,contrast);
    if (!best || score>best.score) best={run,pitch,count,score,first:median(run.map(p=>p.v-(p.k-start)*pitch))};
  }
  if (!best) return null;
  return {x:f.x,z:f.z,ux:f.ux,uz:f.uz,hu:f.hu,hv:f.hv,first:best.first,pitch:best.pitch,count:best.count,width:.25,confidence:Math.min(1,best.score/100)};
}

// A broad, darker block of water can indicate a diving well. Reject thin
// lane stripes, shadows on the deck, and scattered dark samples.
function divingWell(tile,f) {
  const wet=[],cols=Math.floor(f.hu*2)-2,rows=Math.floor(f.hv*2)-2;
  if (cols<8 || rows<5) return null;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const u=i-(cols-1)/2,v=j-(rows-1)/2,c=tile.imagery.color(...f.at(u,v));
    if (c && c[2]-c[0]>26 && c[1]-c[0]>14) wet.push({i,j,l:lightness(c)});
  }
  if (wet.length<cols*rows*.55) return null;
  const cutoff=median(wet.map(p=>p.l))-10,mask=new Uint8Array(cols*rows);
  for (const p of wet) if (p.l<cutoff) mask[p.i+p.j*cols]=1;
  const wells=components(mask,cols,rows,1,{min:15,diagonal:false,origin:[-cols/2,-rows/2]});
  for (const q of wells.sort((a,b)=>b.area-a.area)) {
    if (q.short<3 || q.fill<.64 || q.area<wet.length*.07 || q.area>wet.length*.48) continue;
    const xs=q.cells.map(o=>o%cols),ys=q.cells.map(o=>Math.floor(o/cols));
    const u=Math.min(...xs)-cols/2,v=Math.min(...ys)-rows/2;
    const end=Math.max(...xs)+1-cols/2,side=Math.max(...ys)+1-rows/2;
    if (q.area>(end-u)*(side-v)*.6) return [u,v,end,side];
  }
  return null;
}

export function readSwimming(tile,p) {
  if (!tile.imagery || areaOf(p)<75) return {};
  const f=rectFrame(p.outer),rect=areaOf(p)/(4*f.hu*f.hv)>.89;
  // Along the long axis, a complete lane grid is stronger evidence than cross-pool glints or deck joints.
  const fit=g=>{
    const a=stripes(tile,g),b=stripes(tile,g,.05);
    if (!a || !b) return a ?? b;
    return b.confidence>a.confidence || b.confidence===a.confidence && b.count>a.count?b:a;
  };
  const lanes=rect?(fit(f) ?? fit(f.turn(1))):null;
  const blocks=[],slides=[],boards=[];
  if (lanes) {
    const g=lanes.ux===f.ux && lanes.uz===f.uz?f:f.turn(1);
    for (const s of [-1,1]) {
      const row=[];
      for (let k=0;k<lanes.count;k++) {
        const v=lanes.first+k*lanes.pitch,q=g.at(s*(g.hu+.55),v),c=tile.imagery.color(...q),sides=[-.95,.95].map(d=>tile.imagery.color(...g.at(s*(g.hu+.55),v+d)));
        if (c && sides.every(t=>t && Math.hypot(...t.map((v,i)=>v-c[i]))>31)) row.push({x:q[0],z:q[1],yaw:Math.atan2(-s*g.ux,-s*g.uz),variant:schemeSlot(colourClass(c),2,6)});
      }
      if (row.length>=Math.max(3,lanes.count*.6)) blocks.push(...row);
    }
  }
  if (f.hu>60 || f.hv>40) return {lanes,blocks,slides,boards};
  const look=patch(tile,f,f.hu+12,f.hv+12,.75);
  if (look) {
    const mask=new Uint8Array(look.n);
    for (let i=0;i<look.n;i++) {
      const c=look.rgb.subarray(i*3,i*3+3),h=colourClass(c);
      if (look.ndvi[i]<.12 && Math.max(...c)-Math.min(...c)>67 && /red|orange|yellow|purple/.test(h)) mask[i]=1;
    }
    for (const b of components(mask,look.cols,look.rows,.75,{origin:[-look.hu,-look.hv],min:9})) {
      if (b.long<4.5 || b.long>21 || b.short<.85 || b.short>b.long*.5 || b.fill<.32) continue;
      const [cx,cz]=f.at(b.u,b.v),dx=f.ux*b.ux-f.uz*b.uz,dz=f.uz*b.ux+f.ux*b.uz;
      const ends=[-1,1].map(s=>({s,q:[cx+s*dx*b.long/2,cz+s*dz*b.long/2]})).sort((a,b)=>depthInside(...a.q,p)-depthInside(...b.q,p));
      if (depthInside(...ends[0].q,p)>-2.5 || depthInside(...ends[1].q,p)<-.65) continue;
      const start=ends[0].q,dir=ends[1].s,h=colourClass(look.rgb.subarray(b.cells[0]*3,b.cells[0]*3+3));
      slides.push({x:start[0],z:start[1],yaw:Math.atan2(dx*dir,dz*dir),length:b.long,width:Math.max(1,Math.min(2.4,b.short)),height:Math.min(6,b.long*.39),variant:schemeSlot(h,2,4),form:b.fill>.68?'flume':'tube'});
    }
  }
  // Pale narrow boards project from the rim into darker water on both sides.
  for (const g of [f,f.turn(1)]) for (const s of [-1,1]) for (let v=-g.hv+1.4;v<g.hv-1.4;v+=.6) {
    const q=g.at(s*(g.hu+.8),v);
    if (depthInside(...q,p)>0 || boards.some(b=>Math.hypot(q[0]-b.x,q[1]-b.z)<2)) continue;
    const seen=[.6,1.2,1.8].every(d=>{
      const c=tile.imagery.color(...g.at(s*(g.hu-d),v));
      return c && lightness(c)>155 && [-.85,.85].every(k=>{const n=tile.imagery.color(...g.at(s*(g.hu-d),v+k));return n && n[2]>n[0]*1.12 && lightness(n)<lightness(c)-26;});
    });
    if (seen) boards.push({x:q[0],z:q[1],yaw:Math.atan2(-s*g.ux,-s*g.uz)});
  }
  return {lanes,blocks,slides,boards,well:rect?divingWell(tile,f):null};
}
