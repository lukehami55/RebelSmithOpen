// The same layout feeds the cover plan, the collision shapes and the fuel stops.
import {polygon} from '../buildings/mesh.js';
import {FINISH,rgb} from '../buildings/style.js';
import {FADE} from '../buildings/shell.js';
import {segmentDistance} from '../buildings/poly.js';
import {extent,overlaps} from '../../data/geography.js';

// Intervals inside the outline, along the local v axis. An L or a notch can
// have several separate runs. Never span such a gap with a seam or island.
function runs(ring,u) {
  const cuts=[];
  for (let j=ring.length-1,i=0;i<ring.length;j=i++) {
    const [a,b]=ring[j],[c,d]=ring[i];
    if ((a>u)!==(c>u)) cuts.push(b+(d-b)*(u-a)/(c-a));
  }
  cuts.sort((a,b)=>a-b);
  const out=[];
  for (let i=1;i<cuts.length;i+=2) out.push([cuts[i-1],cuts[i]]);
  return out;
}

// Intersect the two edges of a strip and both sides of every corner
// between them. A narrow re-entrant corner can miss all three centre probes.
function strips(ring,u,r) {
  const cuts=[u-r,u+r];
  for (const [x] of ring) if (x>u-r && x<u+r) cuts.push(x-1e-6,x+1e-6);
  let spans=runs(ring,u);
  for (const at of cuts) {
    const edge=runs(ring,at);
    spans=spans.flatMap(([a,b])=>edge.map(([c,d])=>[Math.max(a,c),Math.min(b,d)]).filter(([l,h])=>h>l));
    if (!spans.length) break;
  }
  return spans;
}

// Service ways that pass right under the roof identify the drive aisles.
// A line ending at the fascia, a road along the edge, or a short turn into
// the forecourt does not indicate either the direction or pitch of a row.
function throughAisles(o,f,ring,roads) {
  if (!roads?.length || o.d<7 || o.w>150) return;
  const box=extent(ring),axes=[[],[]];
  for (const r of roads) {
    if (r.cls!=='service' || r.bridge || r.tunnel || r.service==='alley' ||
        !r.points?.length || r.box && !overlaps(r.box,box,1)) continue;
    let p=f.local(...r.points[0]);
    for (let j=1;j<r.points.length;j++) {
      const q=f.local(...r.points[j]),a=p;
      p=q;
      const k=Math.abs(q[0]-a[0])>Math.abs(q[1]-a[1])?0:1;
      const delta=q[k]-a[k],span=k?o.d:o.w,width=k?o.w:o.d;
      if (Math.abs(delta)<.5 || Math.abs(q[1-k]-a[1-k])>.115*Math.abs(delta)) continue;
      const lo=Math.min(a[k],q[k]),hi=Math.max(a[k],q[k]);
      if (hi<-.35*span || lo>.35*span) continue;
      const at=a[1-k]-a[k]*(q[1-k]-a[1-k])/delta;
      if (Math.abs(at)<=width/2-1.45) axes[k].push({at,lo,hi});
    }
  }
  const rows=axes.map((list,k)=>{
    const reach=.35*(k?o.d:o.w),out=[];
    // Map edges can be split at the roof and internal access nodes.
    for (const q of list.sort((a,b)=>a.lo-b.lo || a.at-b.at)) {
      if (q.lo> -reach) break;
      let end=q.hi;
      for (const s of list) if (s.lo<=end+.55 && Math.abs(s.at-q.at)<.85) end=Math.max(end,s.hi);
      if (end>=reach && !out.some(u=>Math.abs(u-q.at)<1.4)) out.push(q.at);
    }
    return out.sort((a,b)=>a-b);
  });
  // Two conflicting sets of survey lines are insufficient evidence.
  if (Boolean(rows[0].length)===Boolean(rows[1].length)) return;
  const alongLong=!!rows[0].length,lines=alongLong?rows[0]:rows[1],half=(alongLong?o.d:o.w)/2;
  const centres=[];
  // Fit islands between consecutive through lanes. Keep the outside
  // rows under the roof and leave space for cars on both sides of each.
  for (let i=0;i<=lines.length;i++) {
    const l=lines[i-1],r=lines[i];
    const lo=l==null?-half+1.65:l+3.55,hi=r==null?half-1.65:r-3.55;
    if (lo>hi) continue;
    const n=1+Math.floor((hi-lo)/8.2),mid=l==null?r-4.15*n:r==null?l+4.15*n:(l+r)/2;
    const first=Math.min(hi-8.2*(n-1),Math.max(lo,mid-4.1*(n-1)));
    for (let j=0;j<n;j++) centres.push(first+8.2*j);
  }
  if (!centres.length || centres.length>16 || centres.some((u,i)=>i && u-centres[i-1]<7.8)) return;
  return {alongLong,centres};
}

export function pumpLayout(o,f,ring,roads) {
  const mapped=throughAisles(o,f,ring,roads);
  const acrossShort=mapped?.alongLong ?? (o.d<10 && o.w>o.d*1.35),across=acrossShort?o.d:o.w;
  const point=(u,v)=>acrossShort?f.world(v,u):f.world(u,v);
  const local=ring.map(q=>{const [u,v]=f.local(...q);return acrossShort?[v,u]:[u,v];});
  const angle=o.angle+(acrossShort?0:Math.PI/2),islands=[],posts=[];
  // Opposing car centres are 2.55 m from each island. Allow two full
  // vehicle widths and a passing margin between adjacent pump rows.
  const count=mapped?.centres.length ?? Math.max(1,Math.min(16,Math.floor(across/7.9),Math.round(across/8.8)));
  for (let i=0;i<count;i++) {
    const u=mapped?.centres[i] ?? across*((i+.5)/count-.5),flip=i%2?-1:1;
    const spans=strips(local,u,.72);
    const span=spans.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];
    if (!span || span[1]-span[0]<5) continue;
    const [a,b]=span,v=(a+b)/2,[x,z]=point(u,v),length=Math.min(11,Math.max(4,b-a-6));
    // Keep the waste bin out of the cabinet, column and end guards. A
    // second car needs a full stop length even when the island is short.
    const twin=length>=9,centres=twin?[-length*.32,length*.32]:[.42*flip];
    const column=twin?0:-1.02*flip,bin=twin?1.07*flip:length>=5.1?(length/2-.94)*flip:null;
    islands.push({x,z,angle,length,width:1.2,pumps:centres,bin});
    posts.push(point(u,v+column));
  }
  return mapped && !islands.length?pumpLayout(o,f,ring):{islands,posts};
}

/** Keep equipment away from the door approach and one waiting car beyond each end. */
export function clearApproach(islands,shop,x,z,r) {
  if (shop) {
    const {e,door}=shop;
    if (door && segmentDistance(x,z,[door.x,door.z],[door.x+door.dirX*5,door.z+door.dirZ*5])<1.8+r) return false;
    if (segmentDistance(x,z,e.at(e.len/2),e.at(e.len/2,5))<1.8+r) return false;
  }
  for (const i of islands) {
    const c=Math.cos(i.angle),s=Math.sin(i.angle),dx=x-i.x,dz=z-i.z;
    if (Math.abs(dx*c+dz*s)<i.length/2+6+r && Math.abs(dz*c-dx*s)<3.9+r) return false;
  }
  return true;
}

// Recessed lights and the joints between ceiling panels. Clip the full
// widths, not just the centres, at re-entrant corners of shaped roofs.
export function canopyCeiling(sink,ring,f,o,y,posts) {
  const b=sink.near('bldgTrim',FADE.trim),local=ring.map(q=>f.local(...q));
  const seam=rgb('#878a88'),rim=rgb('#545759'),metal=[FINISH.metal,FADE.trim];
  const panel=(l,r,a,d,drop,colour)=>polygon(b,[[l,a],[r,a],[r,d],[l,d]].map(([u,v])=>{
    const [x,z]=f.world(u,v);return [x,y-drop,z];
  }),colour,null,metal);
  const nu=Math.min(24,Math.max(2,Math.round(o.w/4.6))),nv=Math.min(10,Math.max(2,Math.round(o.d/4.6)));
  for (let i=1;i<2*nu;i++) {
    const u=o.w*(i/(2*nu)-.5);
    for (const [a,d] of strips(local,u,.025)) if (d-a>.3) panel(u-.022,u+.022,a+.11,d-.11,.012,seam);
  }
  const lamps=sink.buf('bldgTrim','all',false);
  for (let i=0;i<nu;i++) {
    const u=o.w*((i+.5)/nu-.5),runs=strips(local,u,.39);
    for (let j=0;j<nv;j++) {
      const v=o.d*((j+.5)/nv-.5),[cx,cz]=f.world(u,v);
      if (!runs.some(([a,d])=>v>a+.39 && v<d-.39) || posts.some(([x,z])=>Math.hypot(x-cx,z-cz)<.75)) continue;
      panel(u-.37,u+.37,v-.37,v+.37,.034,rim);
      const P=(s,q)=>{const [x,z]=f.world(u+s,v+q);return [x,y-.049,z];};
      polygon(lamps,[P(-.29,-.29),P(.29,-.29),P(.29,.29),P(-.29,.29)],[.95,.93,.86],null,[FINISH.lamp,0]);
    }
  }
}

// Shallow folded seams, transverse laps and drain strainers directly over
// the columns. All sit within the fascia, above the inset membrane.
export function canopyDetails(sink,ring,f,o,y1,posts) {
  const b=sink.near('bldgTrim',FADE.eave),metal=[FINISH.metal,FADE.eave];
  const local=ring.map(q=>f.local(...q)),lap=rgb('#878989'),edge=rgb('#b2b3b0'),drain=rgb('#535657');
  const quad=(u0,u1,v0,v1,h,c)=>polygon(b,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]].map(([u,v])=>{
    const [x,z]=f.world(u,v);return [x,y1-.14+h,z];
  }),c,null,metal);
  for (const cross of [false,true]) {
    const outline=cross?local.map(([u,v])=>[v,u]):local,span=cross?o.d:o.w;
    const n=Math.min(24,Math.max(2,Math.round(span/(cross?4.5:2.25))));
    for (let k=1;k<n;k++) {
      const u=span*(k/n-.5);
      for (const [a,d] of strips(outline,u,cross?.095:.05)) {
        if (d-a<.6) continue;
        if (cross) quad(a+.15,d-.15,u-.09,u+.09,.052,lap);
        else quad(u-.045,u+.045,a+.15,d-.15,.026,edge);
      }
    }
  }
  for (const p of posts) {
    const [u,v]=f.local(...p);
    quad(u-.29,u+.29,v-.29,v+.29,.075,lap);
    quad(u-.16,u+.16,v-.16,v+.16,.09,drain);
  }
}
