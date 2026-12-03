import {frame} from '../buildings/poly.js';
import {bounds,contains} from './geometry.js';

function axis(peaks,key) {
  let best=null;
  for (let pitch=7;pitch<=14;pitch+=.16) {
    let x=0,y=0;
    for (const p of peaks) {const a=p[key]*2*Math.PI/pitch;x+=Math.cos(a);y+=Math.sin(a);}
    const score=Math.hypot(x,y)/peaks.length;
    if (!best || score>best.score) best={score,pitch,phase:Math.atan2(y,x)*pitch/(2*Math.PI)};
  }
  return best;
}
// White curbs on a light membrane have little global contrast. Read each
// compact local maximum and look for a common pitch and phase in both axes.
export function skylightGrid(tile,p,all) {
  if (!tile.imagery || p.b.area<2600 || p.design || !['warehouse','bigbox','retail'].includes(p.kind)) return [];
  const f=frame(p.reg.cx,p.reg.cz,p.reg.angle),lim=tile.bounds,[x0,z0,x1,z1]=lim;
  const clip=bounds([[x0,z0],[x1,z0],[x0,z1],[x1,z1]].map(q=>f.local(...q))),box=p.reg.box;
  const u0=Math.ceil(Math.max(box[0],clip[0]-9)),u1=Math.floor(Math.min(box[2],clip[2]+9));
  const v0=Math.ceil(Math.max(box[1],clip[1]-9)),v1=Math.floor(Math.min(box[3],clip[3]+9));
  const nx=u1-u0+1,nz=v1-v0+1;if (nx<30 || nz<30) return [];
  const raster=new Float32Array(nx*nz),holes=(p.b.holes ?? []).map(r=>r.map(q=>f.local(...q)));
  const scratch=[];
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const c=tile.imagery.color(...f.world(u0+i,v0+j),scratch);if (c) raster[j*nx+i]=(c[0]+2*c[1]+c[2])/4;
  }
  const peaks=[],prominence=new Float32Array(nx*nz);
  for (let j=3;j<nz-3;j++) for (let i=3;i<nx-3;i++) {
    const k=j*nx+i,l=raster[k];if (l<105) continue;
    prominence[k]=l-Math.max((raster[k-3]+raster[k+3])/2,(raster[k-3*nx]+raster[k+3*nx])/2);
  }
  for (let j=3;j<nz-3;j++) for (let i=3;i<nx-3;i++) {
    const k=j*nx+i,h=prominence[k];if (h<7) continue;
    if ([-2,-1,1,2,-nx,nx,-2*nx,2*nx,-nx-1,-nx+1,nx-1,nx+1].some(o=>prominence[k+o]>h || o<0 && prominence[k+o]===h)) continue;
    if (contains(p.reg.local,holes,u0+i,v0+j)) peaks.push({u:u0+i,v:v0+j});
  }
  if (peaks.length<15 || peaks.length>1600) return [];
  const a=axis(peaks,'u'),b=axis(peaks,'v');
  if (Math.min(a.score,b.score)<.22) return [];
  const residual=(v,p)=>Math.abs((v-p.phase)/p.pitch-Math.round((v-p.phase)/p.pitch))*p.pitch;
  const aligned=peaks.filter(p=>residual(p.u,a)<1.5 && residual(p.v,b)<1.5);
  if (aligned.length<12 || aligned.length<peaks.length*.27) return [];
  const cells=new Set(aligned.map(p=>Math.round((p.u-a.phase)/a.pitch)+','+Math.round((p.v-b.phase)/b.pitch)));
  const out=[];
  for (let j=Math.ceil((v0+3-b.phase)/b.pitch);j*b.pitch+b.phase<v1-3;j++) for (let i=Math.ceil((u0+3-a.phase)/a.pitch);i*a.pitch+a.phase<u1-3;i++) {
    const u=i*a.pitch+a.phase,v=j*b.pitch+b.phase,k=Math.round(v-v0)*nx+Math.round(u-u0);
    if (!contains(p.reg.local,holes,u,v)) continue;
    if (!cells.has(i+','+j) && (prominence[k]<3 || ![[1,0],[0,1]].some(([du,dv])=>cells.has((i-du)+','+(j-dv)) && cells.has((i+du)+','+(j+dv))))) continue;
    const [x,z]=f.world(u,v);
    if (all.some(q=>Math.hypot(q.x-x,q.z-z)<2.25 && q.type!=='green')) continue;
    out.push({type:'skylight',x,z,u,v,w:1.2,d:2.4,angle:f.angle,bright:true,confidence:.91});
  }
  return out;
}
