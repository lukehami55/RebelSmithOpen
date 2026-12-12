// Read aligned connected components. Comparing with a collar on the same roof excludes
// whole shingle slopes, parapets and roof-edge shadows without using a roof colour as a finish.
import {reflectanceArrays} from './reflectance.js';
import {edgeArrays,refineBlueEdges} from './house-arrays.js';
import {completeGrid} from './fixture-grid.js';
import {readBeds} from './beds.js';
import {convexHull} from '../recreation/geometry.js';
import {frame,inside,orientedBox} from '../buildings/poly.js';
import {clamp,contains,fits} from './geometry.js';

import {crossings,roofRaster,blue,light,mono,slate,water,pale} from './raster.js';
export {blue};
const median=a=>a.length?a.sort((p,q)=>p-q)[a.length>>1]:0;

// Normalised autocorrelation of a transverse reflectance profile. Reject a single
// edge or slowly drifting background: a repeat needs a trough at half its period.
export function period(profile,min=3,max=15) {
  const n=profile.length,mean=profile.reduce((s,v)=>s+v,0)/n;
  const corr=k=>{
    let v=0,a=0,b=0;
    for (let i=k;i<n;i++) {const p=profile[i]-mean,q=profile[i-k]-mean;v+=p*q;a+=p*p;b+=q*q;}
    return v/Math.sqrt(a*b || 1);
  };
  let best=0,score=.48;
  for (let k=min;k<=Math.min(max,n/3);k++) {
    const c=corr(k);if (c>score && corr(Math.round(k/2))<.1) {score=c;best=k;}
  }
  return best;
}

export function components(mask,nx,nz) {
  const seen=new Uint8Array(mask.length),out=[],queue=new Int32Array(mask.length);
  for (let k=0;k<mask.length;k++) {
    const cls=mask[k];if (!cls || cls===5 || seen[k]) continue;
    let n=1,x0=nx,z0=nz,x1=0,z1=0;
    queue[0]=k;seen[k]=1;
    for (let j=0;j<n;j++) {
      const i=queue[j],x=i%nx,z=(i-x)/nx;
      x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z,z0);z1=Math.max(z,z1);
      if (x && !seen[i-1] && mask[i-1]===cls) {queue[n++]=i-1;seen[i-1]=1;}
      if (x+1<nx && !seen[i+1] && mask[i+1]===cls) {queue[n++]=i+1;seen[i+1]=1;}
      if (i>=nx && !seen[i-nx] && mask[i-nx]===cls) {queue[n++]=i-nx;seen[i-nx]=1;}
      if (i+nx<mask.length && !seen[i+nx] && mask[i+nx]===cls) {queue[n++]=i+nx;seen[i+nx]=1;}
    }
    if (n>=2 || cls===2 || cls===3) out.push({cls,n,x0,x1,z0,z1,waterCells:cls===4?queue.slice(0,n):undefined,fill:n/((1+x1-x0)*(1+z1-z0))});
  }
  return out;
}

/** Where most arrays are and roofs are low: a dark straight patch on a house is more likely an array than shade. */
export const sunny=tile=>/^(desert|highdesert|california)$/.test(tile.region?.biome ?? '');
export function readRoofObjects(tile,p,grid=null) {
  let im=tile.imagery;if (!im) return [];
  const {cx,cz,angle,local,box}=p.reg,f=frame(cx,cz,angle),holes=(p.b.holes ?? []).map(h=>h.map(q=>f.local(...q)));
  const house=Boolean(p.design || p.flat),scratch=[0,0,0],lums=[];
  const infrared=house && im.ndvi?.(cx,cz)!=null;
  // Away from the sunny south-west only plainly blue arrays are believed on a house (index.js), so only blue is looked for.
  const wide=house && sunny(tile);
  let pv=0,colourful=0;
  const coarse=clamp(Math.sqrt(p.b.area)/10,1.8,6);
  const rings=[local,...holes],start=box[0]+1;
  for (let v=box[1]+1;v<box[3];v+=coarse) {
    const spans=crossings(rings,v),x0=cx-v*f.s,z0=cz+v*f.c;
    for (let k=1;k<spans.length;k+=2) {
      const first=Math.max(0,Math.ceil((spans[k-1]-start)/coarse));
      for (let i=first,u=start+i*coarse;u<spans[k];u=start+(++i)*coarse) {
        const x=x0+u*f.c,z=z0+u*f.s,c=im.color(x,z,scratch);if (!c) continue;
        lums.push(light(c));if (blue(c) || wide && (mono(c) || slate(c,infrared))) pv++;
        if (!house && (water(c) || c[1]>c[2]+7 || (im.ndvi?.(x,z) ?? 0)>.19)) colourful++;
      }
    }
  }
  const bg=median(lums);
  if (!lums.length || house && (!pv || bg<53 || lums.at(-1)-lums[0]<23) || !house && !(grid && p.b.area>=2600 && ['warehouse','bigbox','retail'].includes(p.kind)) && !pv && !colourful && lums.at(-1)-lums[0]<13) return [];
  const solarBg=lums[Math.floor((lums.length-1)*.79)];
  const samples=roofRaster(tile,f,local,holes,box,house,infrared,bg,solarBg);
  const {mask,nx,nz,step,green}=samples;
  if (grid) Object.assign(grid,samples);
  im=samples.photo ?? im;
  const at=(i,j)=>[box[0]+(i+.5)*step,box[1]+(j+.5)*step];
  const out=!house && green*step*step>=30?readBeds(samples,f,(x,z)=>tile.imagery.ndvi?.(x,z)):[];
  const blobs=components(mask,nx,nz);
  if (house) for (const b of blobs.slice()) if (b.cls===1 && b.fill<.84 && b.fill>.45 && b.n>12) {
    // L-shaped arrays are often two rectangular tables meeting at the ridge end.
    let best=null;
    for (let j=b.z0;j<=b.z1;j++) for (let i=b.x0;i<=b.x1;i++) {
      if (mask[j*nx+i]!==1 || i>b.x0 && mask[j*nx+i-1]===1) continue;
      let end=b.x1;
      for (let row=j;row<=b.z1 && end>=i;row++) {
        let col=i;while (col<=end && mask[row*nx+col]===1) col++;end=col-1;
        const count=(end-i+1)*(row-j+1);
        if (row>j && end-i>=2 && (!best || count>best.n)) best={cls:1,x0:i,x1:end,z0:j,z1:row,fill:1,n:count,partial:true};
      }
    }
    if (best && Math.max(best.x1-best.x0+1,best.z1-best.z0+1)*step>=3.5) blobs.push({...best,parent:b});
  }
  for (const b of blobs) {
    const [u,v]=at((b.x0+b.x1)/2,(b.z0+b.z1)/2),w=(b.x1-b.x0+1)*step,d=(b.z1-b.z0+1)*step,A=w*d;
    if (b.cls===4) {
      if (b.n*step*step<12 || b.n*step*step>1600) continue;
      const hull=convexHull(Array.from(b.waterCells,k=>at(k%nx,Math.floor(k/nx))));
      if (hull.length<3) continue;
      const r=orientedBox(hull),[x,z]=f.world(r.cx,r.cz),w=r.w+step*.5,d=r.d+step*.5;
      // Keep the measured patch. An edge pixel can cross a parapet or a
      // recessed bay. Fit its interior to a single exposed level at assembly.
      if (d>2.3 && b.n*step*step/(w*d)>.75 && contains(local,holes,r.cx,r.cz))
        out.push({x,z,w,d,angle:angle+r.angle,type:'pool',confidence:.89,pixel:step});
      continue;
    }
    if (b.cls===5) continue;
    const neutral=b.cls===6;
    if (neutral) b.cls=Math.max(w,d)>=7.5 && Math.min(w,d)>1.7 && b.fill>.80?1:3;
    if (b.cls===1 && (A<4.3 || b.fill<.77) || b.cls>1 && b.cls<4 && (A>40 || A<1.1 || b.fill<.57)) continue;
    if (!house && b.cls!==5 && !fits(u,v,w,d,0,local,holes,house?.32:1)) continue;
    const [x,z]=f.world(u,v),obs={x,z,u,v,w,d,angle,confidence:.8};
    if (house && !contains(local,holes,u,v)) continue;
    if (b.cls===1 && A>=4.3 && Math.min(w,d)>1.1 && b.fill>.77) {
      let bright=0,valid=0;const chroma=[],l=[],collar=[[],[],[],[]];
      const surround=b.parent ?? b,[su,sv]=at((surround.x0+surround.x1)/2,(surround.z0+surround.z1)/2),sw=(surround.x1-surround.x0+1)*step,sd=(surround.z1-surround.z0+1)*step;
      for (const t of [-.33,0,.33]) {
        for (const [side,[a,b]] of [[t*sw,-sd/2-.85],[t*sw,sd/2+.85],[-sw/2-.85,t*sd],[sw/2+.85,t*sd]].entries()) {
          if (!contains(local,holes,su+a,sv+b)) continue;
          const c=im.color(...f.world(su+a,sv+b),scratch);if (c) {valid++;bright+=light(c);collar[side].push(light(c));}
        }
        for (const q of [-.32,0,.32]) {
          const c=im.color(...f.world(u+w*t,v+d*q),scratch);if (c) {chroma.push(c[2]-c[0]);l.push(light(c));}
        }
      }
      const core=median(l),strong=median(chroma)>7;
      const sides=collar.filter(side=>side.length>=2 && median(side)>core+(strong?10:18)).length;
      const edge=collar.some(side=>side.length<2);
      const wrapped=sides>=(house && (edge || b.partial || strong && b.fill>.85)?3:4);

      if (Math.max(w,d)>3.25 && A>(strong?5.2:7) && valid>=(house?6:8) && wrapped && bright/valid>core+(strong?16:house?25:38) && Math.max(...chroma)-Math.min(...chroma)<27) {
        let repeated=false;
        if (Math.max(w,d)>11) for (const axis of [0,1]) {
          const n=Math.floor((axis?d:w)/.54),line=[];
          for (let i=0;i<n;i++) {
            const t=(i+.5)/n-.5,values=[];
            for (const q of [-.27,0,.27]) {const c=im.color(...f.world(u+w*(axis?q:t),v+d*(axis?t:q)),scratch);if (c) values.push(light(c));}
            line.push(values.reduce((a,b)=>a+b,0)/Math.max(1,values.length));
          }
          if (Math.max(...line)-Math.min(...line)>9 && period(line,3,24)) repeated=true;
        }
        out.push({...obs,type:'solar',blue:median(chroma)>22,repeated});
      }
    } else if ((b.cls===2 || b.cls===3) && b.fill>.57 && A<40 && Math.max(w,d)<8.5 && Math.min(w,d)>.7) {
      const bump=p.obs?.planes?.find(q=>q.pitch<14 && q.area<60 && inside(u,v,q.poly) && q.a*u+q.b*v+q.c>p.obs.eave+.45);
      if (!bump && im.ndvi?.(x,z)>.22) continue;
      out.push({...obs,type:'fixture',bright:b.cls===2,pearl:bg>190 && light(im.color(x,z,scratch) ?? [0,0,0])>153,bump:bump?clamp(bump.a*u+bump.b*v+bump.c-p.obs.eave,.45,3.5):0});
    }
  }
  if (house) out.push(...edgeArrays(im,f,local,holes,box,step,mask,nx,blobs.filter(b=>!b.partial),out));
  if (house) out.push(...reflectanceArrays(im,f,box,step,nx,nz,mask,local,holes,out,samples));
  if (house) {
    // A car-sized patch alone is ambiguous on a very large footprint without IR.
    // Keep small domestic arrays and larger commercial arrays at full resolution.
    return out.filter(q=>p.b.area<800 || q.w*q.d>=12 || im.ndvi?.(q.x,q.z)!=null)
      .map(q=>refineBlueEdges(q,im,f,solarBg,local,holes));
  }
  const solar=out.filter(q=>q.type==='solar');
  const found=classifyFixtures(out.filter(q=>q.type!=='solar' || q.repeated || solar.some(o=>o!==q && Math.min(Math.abs(o.u-q.u),Math.abs(o.v-q.v))<1.5 && Math.abs(o.w-q.w)<2 && Math.abs(o.d-q.d)<2)),im,f,local,holes);
  // Without the survey's word for it a roof has only so many machines; many more marks than that are its own texture.
  const most=Math.max(4,Math.min(26,Math.round(p.b.area/420))),loose=found.filter(q=>q.type==='hvac' && !q.bump).sort((a,b)=>b.w*b.d-a.w*a.d || a.x-b.x);
  const gone=new Set(loose.length>most*2.5?loose:loose.slice(most));
  return found.filter(q=>!gone.has(q));
}

function classifyFixtures(all,im,f,local,holes) {
  const fixtures=all.filter(q=>q.type==='fixture'),out=all.filter(q=>q.type!=='fixture');
  const sizes=new Map(),rows=new Map(),cols=new Map();
  const add=(map,key,q)=>{if (!map.has(key)) map.set(key,[]);map.get(key).push(q);};
  const dims=(w,d,bright)=>(w*32+d)*2+Number(bright);
  const similar=(p,q)=>p!==q && p.bright===q.bright && Math.abs(p.w-q.w)<1.55 && Math.abs(p.d-q.d)<1.55;
  for (const q of fixtures) {
    add(sizes,dims(Math.floor(q.w/1.55),Math.floor(q.d/1.55),q.bright),q);
    add(rows,Math.floor(q.v/2),q);add(cols,Math.floor(q.u/2),q);
  }
  for (const q of fixtures) {
    const i=Math.floor(q.w/1.55),j=Math.floor(q.d/1.55);
    let same=0,repeats=0,first=null;
    for (let a=i-1;a<=i+1 && same<2;a++) for (let b=j-1;b<=j+1 && same<2;b++)
      for (const p of sizes.get(dims(a,b,q.bright)) ?? []) if (similar(p,q) && ++same>=2) break;
    for (let axis=0;axis<2 && repeats<2;axis++) {
      const bin=Math.floor((axis?q.u:q.v)/2),map=axis?cols:rows;
      for (let n=bin-1;n<=bin+1 && repeats<2;n++) for (const p of map.get(n) ?? []) {
        if (p===first || !similar(p,q)) continue;
        const du=p.u-q.u,dv=p.v-q.v;
        if (Math.abs(axis?du:dv)>=2 || du*du+dv*dv>=1369) continue;
        first=p;if (++repeats===2) break;
      }
    }
    if ((q.bright || q.pearl) && !q.bump && q.w*q.d<=11 && repeats>=2) out.push({...q,type:'skylight'});
    else if ((q.bump || repeats && same>=2) && q.w*q.d>=3.3) out.push({...q,type:'hvac'});
    else if (q.bump && q.w*q.d<3.3) out.push({...q,type:'stack'});
  }
  completeGrid(fixtures,out,im,f,local,holes);
  return out;
}
export {pale};
