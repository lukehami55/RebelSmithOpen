import {grow,meet} from '../recreation/geometry.js';
import {frame} from '../buildings/poly.js';
import {rectangle,overlapsRect,fits} from './geometry.js';
import {level,onDeck} from './decks.js';
import {mounted} from './recipe.js';

// Test individual laminates against the actual exposed plane. Join runs only
// after clipping, so an eave, valley or ridge can shorten one row independently.
export function flushRows(q,deck,used,limit) {
  const angle=deck.angle,patch={outer:rectangle(q.x,q.z,q.w,q.d,q.angle),holes:[]};
  const radius=Math.hypot(q.w,q.d)/2;
  if (deck.outer.every(p=>p[0]<q.x-radius) || deck.outer.every(p=>p[0]>q.x+radius) ||
      deck.outer.every(p=>p[1]<q.z-radius) || deck.outer.every(p=>p[1]>q.z+radius)) return [];
  const inset=deck.panelInset ??=grow(deck,-.18,{round:false});
  const fragments=inset.flatMap(face=>meet(patch,face));
  if (!fragments.length) return [];
  const tilt=Math.atan(deck.slope),co=Math.cos(tilt),best=[];
  for (const fragment of fragments) {
    const f0=frame(q.x,q.z,angle),local=fragment.outer.map(p=>f0.local(...p));
    const us=local.map(p=>p[0]),vs=local.map(p=>p[1]);
    const lo=Math.min(...us),hi=Math.max(...us),top=Math.min(...vs),bottom=Math.max(...vs);
    const [x,z]=f0.world((lo+hi)/2,(top+bottom)/2);
    best.push(...pack(fragment,frame(x,z,angle),hi-lo,bottom-top,co,deck,used));
  }
  return best.slice(0,limit).flatMap(p=>mounted(p.x,p.z,{...p,rows:1,tilt:tilt*180/Math.PI,height:.09,mount:'flush',
    y:level(deck,p.x,p.z),blue:q.blue,frame:q.blue?'silver':'black'}));
}
function pack(fragment,f,W,D,co,deck,used) {
  const angle=deck.angle;
  let best=[];
  for (const [width,depth] of [[1.08,1.76],[1.76,1.08]]) {
    const nx=Math.max(1,Math.round(W/width)),nz=Math.max(1,Math.round(D/(depth*co)));
    const w=Math.min(width,W/nx),d=Math.min(depth*co,D/nz);
    if (w<width*.76 || d<depth*co*.76) continue;
    const rows=[];
    for (let j=0;j<nz;j++) {
      let run=0;
      for (let i=0;i<=nx;i++) {
        const v=(j+.5)*D/nz-D/2,[x,z]=f.world((i+.5)*W/nx-W/2,v);
        const cell={x,z,w:w-.025,d:d-.025,angle};
        if (i<nx && fits(x,z,cell.w,cell.d,angle,fragment.outer,fragment.holes,0) && onDeck(cell,deck,.14) && !used.some(k=>overlapsRect(k,cell,0))) {run++;continue;}
        for (let first=i-run;first<i;) {
          const cols=i-first>=4?4:i-first>=3?3:1,mid=(first+cols/2)*W/nx-W/2;
          const [x,z]=f.world(mid,v);
          rows.push({x,z,w:(cols-1)*W/nx+w-.025,d:d-.025,cols,angle});first+=cols;
        }
        run=0;
      }
    }
    const area=list=>list.reduce((s,p)=>s+p.w*p.d,0);
    if (area(rows)>area(best)) best=rows;
  }
  return best;
}

// Detailed shells can add dormers and roof caps after the house envelope is
// settled. Check the actual triangles written for this house before attaching PV.
export function exposedTables(pieces,buf,start) {
  const triangles=[],P=buf.p;
  for (let i=start;i<buf.indices;i+=3) {
    const a=3*buf.i[i],b=3*buf.i[i+1],c=3*buf.i[i+2];
    const x=P[a],z=P[a+2],ux=P[b]-x,uz=P[b+2]-z,vx=P[c]-x,vz=P[c+2]-z,det=ux*vz-uz*vx;
    if (Math.abs(det)<1e-5) continue;
    triangles.push({x,z,y:P[a+1],ux,uz,vx,vz,det,dy:P[b+1]-P[a+1],ey:P[c+1]-P[a+1]});
  }
  const exposed=p=>{
    const f=frame(p.x,p.z,p.angle),slope=p.h/p.d;
    for (const u of [-.495,0,.495]) for (const v of [-.495,0,.495]) {
      const [x,z]=f.world(u*p.w,v*p.d);let y=-Infinity;
      for (const t of triangles) {
        const dx=x-t.x,dz=z-t.z,m=(dx*t.vz-dz*t.vx)/t.det,n=(t.ux*dz-t.uz*dx)/t.det;
        if (m>=-.0001 && n>=-.0001 && m+n<=1.0001) y=Math.max(y,t.y+m*t.dy+n*t.ey);
      }
      if (Math.abs(p.y-v*p.h-.09-y)>.045) return false;
    }
    for (const t of triangles) for (const [x,z,y] of [[t.x,t.z,t.y],[t.x+t.ux,t.z+t.uz,t.y+t.dy],[t.x+t.vx,t.z+t.vz,t.y+t.ey]]) {
      const [u,v]=f.local(x,z);
      if (Math.abs(u)<p.w/2 && Math.abs(v)<p.d/2 && y>p.y-v*slope-.025) return false;
    }
    return true;
  };
  const out=[];
  let spare=Math.max(0,195-pieces.length);
  for (const p of pieces) {
    if (!p.flush || exposed(p)) {out.push(p);continue;}
    if (!(p.cols>1)) continue;
    // A dormer can obstruct one end of a string. Keep the clear laminates.
    const width=p.w/p.cols,c=Math.cos(p.angle),s=Math.sin(p.angle);
    let kept=0;
    for (let i=0;i<p.cols && (kept===0 || spare>0);i++) {
      const u=(i+.5-p.cols/2)*width;
      const cell={...p,x:p.x+c*u,z:p.z+s*u,w:width-.012,cols:1,kind:p.kind.replace(/1x[34]/,'1x1')};
      if (!exposed(cell)) continue;
      out.push(cell);if (kept++) spare--;
    }
  }
  return out;
}

