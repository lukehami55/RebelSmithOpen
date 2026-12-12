// The same layout feeds the cover plan, the collision shapes and the fuel stops.
import {polygon} from '../buildings/mesh.js';
import {FINISH,rgb} from '../buildings/style.js';
import {FADE} from '../buildings/shell.js';
import {segmentDistance} from '../buildings/poly.js';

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

export function pumpLayout(o,f,ring) {
  const acrossShort=o.d<10 && o.w>o.d*1.35,across=acrossShort?o.d:o.w;
  const point=(u,v)=>acrossShort?f.world(v,u):f.world(u,v);
  const local=ring.map(q=>{const [u,v]=f.local(...q);return acrossShort?[v,u]:[u,v];});
  const angle=o.angle+(acrossShort?0:Math.PI/2),islands=[],posts=[];
  // Opposing car centres are 2.55 m from each island. Allow two full
  // vehicle widths and a passing margin between adjacent pump rows.
  const count=Math.max(1,Math.min(16,Math.floor(across/7.9),Math.round(across/8.8)));
  for (let i=0;i<count;i++) {
    const u=across*((i+.5)/count-.5),flip=i%2?-1:1;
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
  return {islands,posts};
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
