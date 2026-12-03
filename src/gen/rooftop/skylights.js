import {frame} from '../buildings/poly.js';
import {readRoofObjects} from './read.js';

// Project peaks into the deck axes first. Each harmonic fit then visits occupied
// columns or rows once, irrespective of how many lights share the same line.
function axis(peaks,key,start,step) {
  let last=0;for (const p of peaks) last=Math.max(last,p[key]);
  const counts=new Uint32Array(last+1);
  for (const p of peaks) counts[p[key]]++;
  let best=null;
  for (let pitch=7;pitch<=14;pitch+=.08) {
    const phase=2*Math.PI/pitch,dc=Math.cos(step*phase),ds=Math.sin(step*phase);
    let x=0,y=0,c=Math.cos(start*phase),s=Math.sin(start*phase);
    for (let i=0;i<=last;i++) {
      x+=counts[i]*c;y+=counts[i]*s;
      const next=c*dc-s*ds;s=s*dc+c*ds;c=next;
    }
    const score=Math.hypot(x,y)/peaks.length;
    if (!best || score>best.score) best={score,pitch,phase:Math.atan2(y,x)*pitch/(2*Math.PI)};
  }
  return best;
}

export function skylightGrid(tile,p,all,grid=null) {
  if (!tile.imagery || p.b.area<2600 || p.design || !['warehouse','bigbox','retail'].includes(p.kind)) return [];
  if (!grid) {grid={};readRoofObjects(tile,p,grid);}
  if (!grid.tone || grid.green>grid.nx*grid.nz*.18) return [];
  const {nx,nz,tone,box,step}=grid,f=frame(p.reg.cx,p.reg.cz,p.reg.angle);
  const peaks=[],prominence=new Float32Array(nx*nz),off=Math.max(2,Math.round(3/step));
  const u0=box[0]+step/2,v0=box[1]+step/2;
  for (let j=off;j<nz-off;j++) for (let i=off;i<nx-off;i++) {
    const k=j*nx+i,l=tone[k];if (l<105) continue;
    const a=tone[k-off],b=tone[k+off],c=tone[k-off*nx],d=tone[k+off*nx];
    if (a && b && c && d) prominence[k]=l-Math.max((a+b)/2,(c+d)/2);
  }
  const around=[-2,-1,1,2,-nx,nx,-2*nx,2*nx,-nx-1,-nx+1,nx-1,nx+1];
  for (let j=off;j<nz-off;j++) for (let i=off;i<nx-off;i++) {
    const k=j*nx+i,h=prominence[k];if (h<7) continue;
    let peak=true;
    for (const o of around) if (prominence[k+o]>h || o<0 && prominence[k+o]===h) {peak=false;break;}
    if (peak) peaks.push({i,j});
  }
  if (peaks.length<15) return [];
  const a=axis(peaks,'i',u0,step),b=axis(peaks,'j',v0,step);
  if (Math.min(a.score,b.score)<.22) return [];
  const cells=new Set(),tones=[],rows=new Map(),cols=new Map();
  for (const p of peaks) {
    const u=u0+p.i*step,v=v0+p.j*step,i=Math.round((u-a.phase)/a.pitch),j=Math.round((v-b.phase)/b.pitch);
    if (Math.abs(u-a.phase-i*a.pitch)>1.5 || Math.abs(v-b.phase-j*b.pitch)>1.5) continue;
    cells.add(i+','+j);rows.set(j,(rows.get(j) ?? 0)+1);cols.set(i,(cols.get(i) ?? 0)+1);
    tones.push(tone[p.j*nx+p.i-off]);
  }
  if (cells.size<12 || cells.size<peaks.length*.26) return [];
  tones.sort((a,b)=>a-b);const floor=tones[tones.length>>1],out=[];
  for (let j=Math.ceil((v0+3-b.phase)/b.pitch);j*b.pitch+b.phase<box[3]-3;j++) for (let i=Math.ceil((u0+3-a.phase)/a.pitch);i*a.pitch+a.phase<box[2]-3;i++) {
    const u=i*a.pitch+a.phase,v=j*b.pitch+b.phase,k=Math.round((v-v0)/step)*nx+Math.round((u-u0)/step);
    if (!tone[k]) continue;
    if (!cells.has(i+','+j) && (!(rows.get(j)>=2 || cols.get(i)>=2) || tone[k]<floor-21 || tone[k]>floor+60 || grid.mask[k]===5 || grid.mask[k]===4 || prominence[k]<-5)) continue;
    const [x,z]=f.world(u,v);
    if (all.some(q=>Math.abs(q.x-x)<2.25 && Math.abs(q.z-z)<2.25 && q.type!=='green')) continue;
    out.push({type:'skylight',x,z,u,v,w:1.2,d:2.4,angle:f.angle,bright:true,confidence:.89});
  }
  return out;
}
