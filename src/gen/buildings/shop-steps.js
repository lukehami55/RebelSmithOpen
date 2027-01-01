// A shop whose roof stands at two heights or more keeps its one outline, its fronts and its doors. The outline gets a corner where one part meets the
// next, so that every wall belongs to one part and has its height, its floors, its windows and its cornice from it.
import {area,edgeDistance,inside,segmentDistance} from './poly.js';
import {massParts,STOREY} from './masses.js';
import {ringEdges} from './flat.js';
import {floorHeight,floorsIn} from './floors.js';

const ON=.3;
const along=(p,a,b)=>{const x=b[0]-a[0],z=b[1]-a[1];return ((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z);};
/** Where the corners of other rings lie on the line a-b, from 0 to 1, ends and all; none within `least` metres of an end. */
function cuts(a,b,rings,least) {
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),out=[0];
  for (const t of rings.flat().filter(p=>segmentDistance(p[0],p[1],a,b)<ON).map(p=>along(p,a,b)).sort((m,n)=>m-n))
    if ((t-out.at(-1))*len>least && (1-t)*len>least) out.push(t);
  return [...out,1];
}
const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

/** Changes the outline of a shop and says which wall is whose: r.steps={parts:[{ring,holes,h (deck over the ground of the survey),storeys}], of:[part of each wall]}. */
export function stepShop(r) {
  const {b,reg,obs}=r;
  if (!obs?.good || !obs.flat || b.holes?.length || b.passages?.length || !(b.area>=240)) return;
  const m=massParts(b,reg,{...obs,cells:obs.cells ?? obs.low},inside,STOREY);
  if (!m) return;
  const parts=m.solids.map(({ring,holes,y1})=>{const h=y1-.55;return {ring,holes,h,storeys:Math.max(1,Math.min(r.f.levels || 9,Math.round((h-.6)/3.9))),rows:floorsIn(y1,floorHeight('mainstreet'),{cap:r.f.levels || 9})};}),rings=parts.map(p=>p.ring);
  const owner=(x,z)=>{let best=0,least=Infinity;rings.forEach((q,i)=>{const d=inside(x,z,q)?0:edgeDistance(x,z,q);if (d<least) {least=d;best=i;}});return best;};
  const ring=[],of=[],contacts={},met=r.face?.contacts ?? {};
  reg.ring.forEach((a,i)=>{
    const c=reg.ring[(i+1)%reg.ring.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=(c[1]-a[1])/len,nz=-(c[0]-a[0])/len,runs=[];
    const at=cuts(a,c,rings,.6);
    for (let k=1;k<at.length;k++) {
      const [x,z]=between(a,c,(at[k-1]+at[k])/2),o=owner(x-nx*.5,z-nz*.5);
      if (runs.at(-1)?.o===o) runs.at(-1).to=at[k];else runs.push({o,from:at[k-1],to:at[k]});
    }
    for (const q of runs) {
      // Wall coordinates run from the end of an edge back to its start.
      const s0=(1-q.to)*len,s1=(1-q.from)*len,spans=(met[i] ?? []).map(([lo,hi])=>[Math.max(lo,s0)-s0,Math.min(hi,s1)-s0]).filter(([lo,hi])=>hi-lo>.05);
      if (spans.length) contacts[ring.length]=spans;
      ring.push(between(a,c,q.from));of.push(q.o);
    }
  });
  r.reg={...reg,ring,local:ring.map(q=>reg.frame.local(...q))};
  if (r.face?.contacts) r.face.contacts=contacts;
  r.steps={parts,of};
}

/** The walls of the parts over the roofs beside them: [{e (as ringEdges gives them), part, low (the part below)}]. */
export function innerWalls({parts},outline) {
  const out=[],rings=[outline,...parts.map(p=>p.ring)];
  parts.forEach((p,i)=>[p.ring,...p.holes.map(h=>area(h)>0?h.slice().reverse():h)].forEach(loop=>loop.forEach((a,k)=>{
    const c=loop[(k+1)%loop.length],at=cuts(a,c,rings,.3);
    for (let j=1;j<at.length;j++) {
      const from=between(a,c,at[j-1]),to=between(a,c,at[j]),len=Math.hypot(to[0]-from[0],to[1]-from[1]);
      if (len<.3) continue;
      const nx=(to[1]-from[1])/len,nz=-(to[0]-from[0])/len,[x,z]=between(from,to,.5);
      if (edgeDistance(x,z,outline)<ON && !inside(x+nx*.6,z+nz*.6,outline)) continue;
      const low=parts.findIndex((q,n)=>n!==i && inside(x+nx*.5,z+nz*.5,q.ring) && !q.holes.some(h=>inside(x+nx*.5,z+nz*.5,h)));
      if (low>=0 && parts[low].h<p.h) out.push({e:{...ringEdges([from,to])[0],i:-1},part:i,low});
    }
  })));
  return out;
}
