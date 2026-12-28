// Search for the turf break around the pitcher's rubber before choosing
// a corner. A mapped pitch may include stands, or stop at the foul lines.
import {boundsOf,centroid,insideRing,ringDistance} from './geometry.js';
import {pixelReader} from '../ground/pixels.js';
import {rubberOf} from './plan-diamond.js';

const rad=Math.PI/180,clamp=x=>Math.max(0,Math.min(1,x));

// A half-metre raster shared by the radial and straight edge searches.
// A missing sample is neutral. Green turf and red or pale clay lie at
// opposite ends. Include visible colour for artificial turf without NIR.
function surface(image,outer) {
  const [w,n,e,s]=boundsOf(outer);
  if (e-w>240 || s-n>240 || Math.min(e-w,s-n)<30) return null;
  const cols=Math.ceil((e-w+16)*2),rows=Math.ceil((s-n+16)*2);
  const soil=new Float32Array(cols*rows),light=new Uint8Array(soil.length),px=pixelReader(image);
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k++) {
    if (!px.at(w-8+i*.5,n-8+j*.5)) {soil[k]=.5;continue;}
    const green=px.g-px.r,v=Number.isFinite(px.v)?px.v:.1;
    light[k]=(px.r+px.g+px.b)/3;
    soil[k]=clamp(.78-green/38-v*4+(px.r-125)/560);
  }
  const at=(x,z)=>{
    const i=Math.round((x-w+8)*2),j=Math.round((z-n+8)*2);
    return i>=0 && j>=0 && i<cols && j<rows?soil[j*cols+i]:.5;
  };
  function brightness(x,z) {
    const i=Math.round((x-w+8)*2),j=Math.round((z-n+8)*2);
    return i>=0 && j>=0 && i<cols && j<rows?light[j*cols+i]:0;
  }
  return Object.assign(at,{soil,cols,rows,brightness});
}

// Slide a 150 degree window around each circle. A genuine arc maintains
// the same polarity all the way from beyond first to beyond third.
const rays=Array.from({length:24},(_,i)=>[Math.cos(i*15*rad),Math.sin(i*15*rad)]);
function circles(soil,outer) {
  const [w,n,e,s]=boundsOf(outer),seeds=[],discs=[],d=new Float32Array(24);
  const {soil:values,cols,rows}=soil;
  const offsets=[];
  for (let r=16;r<=32;r+=2) {
    const list=[];
    for (const [u,v] of rays) for (const t of [r-2,r+2]) list.push(Math.round(2*t*u)+Math.round(2*t*v)*cols);
    offsets.push(list);
  }
  const [cx,cz]=centroid(outer);
  for (let z=n+9,j=34;z<s-9;z+=2,j+=4) for (let x=w+9,i=34;x<e-9;x+=2,i+=4) {
    if (!insideRing(x,z,outer) || ringDistance(x,z,outer)<9) continue;
    const angle=Math.atan2(cz-z,cx-x),index=j*cols+i;
    let best=.3,seed;
    for (let r=16;r<=32;r+=2) {
      const list=offsets[(r-16)/2];
      for (let k=0;k<24;k++) {
        const a=i+Math.round(rays[k][0]*(r+2)*2),b=j+Math.round(rays[k][1]*(r+2)*2);
        d[k]=a<0 || a>=cols || b<0 || b>=rows?0:values[index+list[k*2]]-values[index+list[k*2+1]];
      }
      // Reject full discs and their off-centre partial matches.
      if (d.every(v=>v>.5)) discs.push({x,z,r});
      let sum=0;
      for (let k=0;k<10;k++) sum+=d[k];
      for (let k=0;k<24;k++) {
        sum+=d[(k+10)%24];
        if (sum>best*11) {
          const a=(k+5)*15*rad,q=sum/11-.17*(1-Math.cos(a-angle));
          if (q>best) {best=q;seed={x,z,r,a,q};}
        }
        sum-=d[k];
      }
    }
    if (seed) seeds.push(seed);
  }
  const peaks=[];
  for (const t of seeds.sort((a,b)=>b.q-a.q)) {
    if (discs.some(p=>Math.hypot(t.x-p.x,t.z-p.z)<p.r)) continue;
    if (!peaks.some(p=>Math.hypot(t.x-p.x,t.z-p.z)<4)) peaks.push(t);
    if (peaks.length===4) break;
  }
  return peaks;
}

function rim(soil,{x,z,r,a},step) {
  let sum=0;
  for (let j=-12;j<=12;j++) {
    const t=a+j*6*rad,u=Math.cos(t),v=Math.sin(t);
    sum+=soil(x+u*(r-step),z+v*(r-step))-soil(x+u*(r+step),z+v*(r+step));
  }
  return sum/25;
}
function refine(soil,seed) {
  let best=seed;
  for (const step of [1,.5,.25]) {
    const t=best;
    let max=-Infinity;
    for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) for (let k=-2;k<=2;k++) {
      const p={x:t.x+i*step,z:t.z+j*step,r:t.r+k*step,a:t.a};
      if (p.r<14.5 || p.r>33) continue;
      const q=rim(soil,p,step+.4)+rim(soil,p,step+1.4)*.4-.01*Math.abs(p.r-seed.r);
      if (q>max) {max=q;best=p;}
    }
  }
  return best;
}

function sides(soil,home,bx,bz,base) {
  // Sample both base paths in the frame of the base square. The two
  // opposite sides are often the only sharp edges on a grass infield.
  const u=(bx-bz)*Math.SQRT1_2,v=(bz+bx)*Math.SQRT1_2;
  const at=(a,b)=>soil(home[0]+a*u+b*v,home[1]+a*v-b*u);
  let back=0,front=0,body=0;
  const lines=[];
  for (let side=0;side<2;side++) {
    const sample=side?at:(a,b)=>at(b,a);
    let best=-Infinity,margin=0;
    for (let d=0;d<=6;d++) {
      let edge=0;
      for (let k=0;k<8;k++) {
        const t=base*(.21+k*.1);
        edge+=sample(t,1-d)-sample(t,-1-d);
      }
      const score=edge/8-.035*Math.abs(d-1.5);
      if (score>best) {best=score;margin=d;}
    }
    lines.push({best,margin});
    for (let k=0;k<8;k++) {
      const t=base*(.2+k*.08);
      back+=sample(t,base+.5)-sample(t,base-2.7);
      front+=sample(t,0)-sample(t,2.7);
      body+=sample(t,4);
    }
  }
  const grass=body<8,edge=(lines[0].best+lines[1].best)/2;
  return {grass,edge,body:body/16,foul:(lines[0].margin+lines[1].margin)/2,
    support:grass?(back+.45*front)/16:.2*body/16};
}

// Rural leagues, small parks and multi-use lawns may only have clay
// cutouts. Recover isolated worn spots without drawing a continuous skin.
function cutouts(soil,outer) {
  const [w,n,e,s]=boundsOf(outer),spots=[];
  for (let z=n+2;z<s-2;z++) for (let x=w+2;x<e-2;x++) {
    if (soil(x,z)<.36 || !insideRing(x,z,outer)) continue;
    let q=0;
    for (let k=0;k<24;k+=3) {
      const [u,v]=rays[k];
      q+=soil(x+u,z+v)-soil(x+u*4.5,z+v*4.5);
    }
    if (q>2.6) spots.push({x,z,q});
  }
  const centres=[];
  for (const t of spots.sort((a,b)=>b.q-a.q)) {
    if (centres.every(p=>Math.hypot(p.x-t.x,p.z-t.z)>5)) centres.push(t);
    if (centres.length>=24) break;
  }
  const [cx,cz]=centroid(outer);
  for (const h of centres) for (const second of centres) {
    const len=Math.hypot(second.x-h.x,second.z-h.z);
    if (len<23 || len>42) continue;
    const bx=(second.x-h.x)/len,bz=(second.z-h.z)/len;
    if ((cx-h.x)*bx+(cz-h.z)*bz<18) continue;
    const hits=[h,second],x=(h.x+second.x)/2,z=(h.z+second.z)/2;
    for (const d of [-len/2,0,len/2]) {
      const p=centres.find(t=>Math.hypot(t.x-x+bz*d,t.z-z-bx*d)<2.8);
      if (p) hits.push(p);
    }
    if (hits.length<5) continue;
    const worn=hits.map(t=>({x:t.x,z:t.z,ux:bx,uz:bz,ru:1.65,rv:1.7,strength:.52}));
    return {home:[h.x,h.z],bx,bz,base:len*Math.SQRT1_2,arc:len*.75,grass:true,worn};
  }
  return null;
}

// The mapped outer fence can be an arc about home. Reward a common
// radius only where the vertices span both halves of the outfield.
function fenceArc(outer,[x,z],bx,bz) {
  let lo=0,hi=0,min=Infinity,max=0,n=0;
  for (const [u,v] of outer) {
    const a=(u-x)*bx+(v-z)*bz,b=(v-z)*bx-(u-x)*bz;
    if (a<32 || Math.abs(b)>a*1.15) continue;
    const d=Math.hypot(a,b);
    min=Math.min(min,d);max=Math.max(max,d);
    lo=Math.min(lo,b/a);hi=Math.max(hi,b/a);n++;
  }
  return n>=4 && lo<-.42 && hi>.42?clamp(1-(max-min)/6):0;
}

function mound(soil,x,z) {
  let q=0;
  for (let k=0;k<24;k+=3) {
    const [u,v]=rays[k];
    q+=soil(x+u*1.4,z+v*1.4)-soil(x+u*4,z+v*4);
  }
  return q/8;
}

// Painted foul lines are narrow bright ridges. Fit them together at
// right angles, allowing the plate to move a few metres relative to the
// arc centre. Both ridges must persist beyond the batter's circle.
function chalk(light,t) {
  const angle=Math.atan2(t.bz,t.bx);
  let best=null,max=0;
  for (let k=-6;k<=6;k++) {
    const a=angle+k*rad,bx=Math.cos(a),bz=Math.sin(a);
    const u=(bx-bz)*Math.SQRT1_2,v=(bz+bx)*Math.SQRT1_2;
    const at=(x,z)=>light(t.home[0]+x*u+z*v,t.home[1]+x*v-z*u);
    const lines=[];
    for (let side=0;side<2;side++) {
      const sample=side?at:(x,z)=>at(z,x);
      let peak=0,offset=0;
      for (let d=-3;d<=3;d+=.25) {
        let score=0;
        for (let i=0;i<24;i++) {
          const x=4+i*(t.base-4)/24;
          const delta=sample(x,d)-Math.max(sample(x,d-.95),sample(x,d+.95));
          score+=clamp(delta/14);
        }
        if (score>peak) {peak=score;offset=d;}
      }
      lines.push({peak,offset});
    }
    const [p,q]=lines,value=Math.min(p.peak,q.peak);
    const strength=value-.32*Math.abs(k);
    if (value<10 || strength<=max) continue;
    const home=[t.home[0]+p.offset*u+q.offset*v,t.home[1]+p.offset*v-q.offset*u];
    // Avoid moving the whole arc to match a chalked runner's lane.
    if (Math.hypot(p.offset,q.offset)>2.5) continue;
    best={...t,home,bx,bz,score:t.score+.2};
    max=strength;
  }
  return best;
}

export function plateCandidates(image,pitch) {
  const outer=pitch.outer,soil=surface(image,outer);
  if (!soil) return [];
  const [cx,cz]=centroid(outer),fits=[];
  for (const seed of circles(soil,outer)) {
    const p=refine(soil,seed),{x,z,r}=p;
    const base=pitch.sport==='softball'?18.29:r>=25?27.43:r>=19.25?21.34:18.29;
    const disc=rubberOf(base),hill=mound(soil,x,z);
    for (let k=-36;k<=36;k+=2) {
      const a=p.a+rad*k,bx=Math.cos(a),bz=Math.sin(a),home=[x-bx*disc,z-bz*disc];
      if (!insideRing(...home,outer)) continue;
      const arc=rim(soil,{...p,a},1.2);
      if (arc<.4) continue;
      const line=sides(soil,home,bx,bz,base);
      const dir=Math.atan2(cz-z,cx-x),aim=Math.cos(dir-a);
      let parallel=0;
      for (let i=0;i<outer.length;i++) {
        const s=outer[i],t=outer[(i+1)%outer.length],dx=t[0]-s[0],dz=t[1]-s[1];
        const len=Math.hypot(dx,dz);
        if (len<18) continue;
        const angle=Math.atan2(dz,dx)-a;
        parallel+=Math.exp(-Math.pow(Math.cos(2*angle)*4,2))*Math.min(1,len/55);
      }
      const fence=fenceArc(outer,home,bx,bz);
      // The map can break a tie. It cannot turn a shadow or a mown
      // stripe into an infield, even on an explicitly tagged pitch.
      if (aim<.54 || (line.grass?line.support<.32 && hill<.45:line.body<.62)) continue;
      if (arc<.74 && line.edge<.25 && line.support<.35 && hill<.5) continue;
      const score=arc*1.3+line.edge*.52+line.support*.77+aim*.38+Math.min(3,parallel)*.1+fence*.21+hill*.23;
      if (score<1.6) continue;
      fits.push({home,bx,bz,disc,base,arc:r,grass:line.grass,foul:Math.max(1,line.foul),score});
    }
  }
  if (!fits.length && /baseball|softball/.test(pitch.sport)) {
    const wear=cutouts(soil,outer);
    if (wear) return [wear];
  }
  fits.sort((a,b)=>b.score-a.score);
  if (!fits.length) return [];
  const selected=fits.filter(t=>t.score>=fits[0].score-.24);
  const paint=chalk(soil.brightness,selected[0]);
  if (paint && insideRing(...paint.home,outer)) selected.unshift(paint);
  return selected;
}

// An isolated strip of high returns behind home, perpendicular to the
// bisector. Sample both sides of the strip to reject trees and buildings.
export function backstop(grid,{home,bx,bz}) {
  if (!grid?.tall) return 0;
  const {bounds,cols,rows,tall,step}=grid;
  const high=(u,v)=>{
    const i=Math.floor((home[0]-u*bx-v*bz-bounds[0])/step);
    const j=Math.floor((home[1]-u*bz+v*bx-bounds[1])/step);
    return i>=0 && i<cols && j>=0 && j<rows?Number(tall[j*cols+i]>0):0;
  };
  let best=0;
  for (let d=4;d<=17;d+=.5) {
    let sum=0;
    for (let v=-4;v<=4;v++) sum+=high(d,v)-.5*(high(d-2,v)+high(d+2,v));
    best=Math.max(best,sum);
  }
  return clamp((best-3)/6);
}

// Look for the common hub between similarly spaced diamonds. In a
// clover, the four plates face away from the hub toward their outfields.
function hub(pitch,others) {
  const [x,z]=centroid(pitch.outer),near=[];
  for (const p of others ?? []) {
    if (!p.outer || p===pitch || (p.id!=null && p.id===pitch.id) || !/baseball|softball/.test(p.sport)) continue;
    const [a,b]=centroid(p.outer),d=Math.hypot(a-x,b-z);
    if (d>40 && d<190) near.push([a,b,d]);
  }
  if (near.length<3) return null;
  const [a,b,c]=near.sort((p,q)=>p[2]-q[2]);
  if (b[2]>a[2]*1.4 || c[2]>b[2]*1.8 || Math.hypot(a[0]+b[0]-x-c[0],a[1]+b[1]-z-c[1])>32) return null;
  return [(x+c[0])/2,(z+c[1])/2];
}

export function choosePlate(tile,pitch,fits) {
  if (!fits.length || fits[0].worn) return fits[0] ?? null;
  const centre=hub(pitch,tile.vectors?.pitches);
  let best=null,max=-Infinity;
  for (const t of fits) {
    if (t.score<fits[0].score-.24) break;
    const toward=centre?clamp(1-Math.hypot(t.home[0]-centre[0],t.home[1]-centre[1])/40):0;
    const score=t.score+.12*toward+.12*backstop(tile.lidar?.vehicles,t);
    if (score>max) {max=score;best=t;}
  }
  return best;
}
