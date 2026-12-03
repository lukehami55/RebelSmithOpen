import {components,median} from './evidence.js';
import {insideShape,depthInside,centroid} from './geometry.js';

// The steep wall away from the sun makes a broad crescent. Read it in sections;
// the pale return lip on the other side distinguishes a basin from one isolated ramp or rail.
export function shadowBowls(grid,site,tile) {
  const {lum,nx,nz,b,step,at}=grid,level=grid.level ?? median(Array.from(lum).filter((v,i)=>Number.isFinite(v) && insideShape(b[0]+i%nx*step,b[1]+Math.floor(i/nx)*step,site)));
  if (level<102) return [];
  const dark=Math.min(level-48,level*.59),mask=Uint8Array.from(lum,(v,i)=>v<dark && (grid.level!=null || insideShape(b[0]+i%nx*step,b[1]+Math.floor(i/nx)*step,site))?1:0);
  const out=[];
  for (const blob of components(mask,nx,nz,step,{origin:[b[0]-step/2,b[1]-step/2],min:8})) {
    if (blob.area<7 || blob.area>170 || blob.long<4.9 || blob.long>31 || blob.short>blob.long*.7 || blob.fill<.25) continue;
    const f={x:blob.u,z:blob.v,ux:blob.ux,uz:blob.uz};
    const point=(u,v)=>[f.x+u*f.ux-v*f.uz,f.z+u*f.uz+v*f.ux];
    const bins=Math.max(5,Math.min(14,Math.round(blob.long/1.35))),columns=Array.from({length:bins},()=>[]);
    for (const i of blob.cells) {
      const x=b[0]+(i%nx)*step-f.x,z=b[1]+Math.floor(i/nx)*step-f.z;
      const u=x*f.ux+z*f.uz,v=z*f.ux-x*f.uz,k=Math.min(bins-1,Math.max(0,Math.floor((u/blob.long+.5)*bins)));
      columns[k].push(v);
    }
    const slices=columns.map((q,k)=>q.length?{u:((k+.5)/bins-.5)*blob.long,lo:Math.min(...q)-step/2,hi:Math.max(...q)+step/2}:null).filter(Boolean);
    const width=median(slices.map(q=>q.hi-q.lo));
    if (width<.96 || slices.length<bins*.83) continue;
    const candidates=[-1,1].map(sign=>{
      const sections=slices.map(q=>{
        const v0=sign>0?q.hi:q.lo;let best=null;
        for (let d=Math.max(2.8,width*1.5);d<Math.min(15,width*6+4);d+=step) {
          const tone=o=>at(...point(q.u,v0+sign*(d+o))),peak=tone(0),outside=tone(1.3),inside=tone(-1.1);
          const score=peak-Math.max(inside,outside)+.15*(peak-level);
          if (Number.isFinite(score) && (!best || score>best.score)) best={end:v0+sign*d,score};
        }
        return {...q,...best};
      });
      const strong=sections.filter(q=>q.score>3);
      if (!strong.length) return {sections,sign,score:-Infinity};
      const reach=median(strong.map(q=>Math.abs(q.end-(sign>0?q.hi:q.lo))));
      // A brighter line on a path outside the park cannot be the return lip.
      const inside=sections.every(q=>depthInside(...point(q.u,(sign>0?q.hi:q.lo)+sign*reach),site)>.15);
      return {sections,sign,score:inside?median(sections.map(q=>q.score ?? -10)):-Infinity};
    }).sort((a,b)=>b.score-a.score);
    const {sections,sign,score}=candidates[0];
    if (score<3.5 || sections.filter(q=>q.score>3).length<bins*.5) continue;
    const dist=median(sections.filter(q=>q.score>3).map(q=>Math.abs(q.end-(sign>0?q.hi:q.lo))));
    const near=[],far=[];
    for (const [i,q] of sections.entries()) {
      const outer=sign>0?q.lo:q.hi,inner=sign>0?q.hi:q.lo,end=inner+sign*dist;
      const t=i===0 || i===sections.length-1?.62:1,mid=(end+outer)/2;
      near.push(point(q.u,mid+(outer-mid)*t));far.push(point(q.u,mid+(end-mid)*t));
    }
    const raw=[...near,...far.reverse()],ring=raw.flatMap((a,i)=>{
      const b=raw[(i+1)%raw.length];
      return [[.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]];
    });
    if (ring.some(q=>depthInside(...q,site)<.45) || median(ring.map(q=>depthInside(...q,site)))<3) continue;
    const [x,z]=centroid(ring),rim=tile.rawHeight?median(ring.map(q=>tile.rawHeight(...q))):0,fall=rim-(tile.rawHeight?.(x,z) ?? rim);
    out.push({outer:ring,holes:[],x,z,depth:Math.max(.9,Math.min(3.5,fall>.65?fall:width*.85)),transition:Math.max(1,Math.min(3.6,dist*.57)),coping:true,fill:'concrete',confidence:.79,score:score+22});
  }
  return out;
}
