import {frame} from '../buildings/poly.js';
import {blue,period} from './read.js';
import {contains,rectangle,nearEdge} from './geometry.js';
import {mounted} from './recipe.js';

// Vote across the canopy, and across both aisle edges. A car or a painted stripe
// cannot supply a continuous, low-noise rectangle covering three parking stalls.
const canopyColour=c=>blue(c) || c[0]<106 && c[1]<124 && c[2]>=c[0]+3 && c[2]>=c[1]-10;
export function canopyPhoto(im,f,w,d) {
  if (!im) return false;
  const chroma=[],levels=[],edge=[];
  for (const u of [-.43,-.23,0,.23,.43]) for (const v of [-.37,0,.37]) {
    const [x,z]=f.world(w*u,d*v),c=im.color(x,z);
    if (c && canopyColour(c) && (im.ndvi?.(x,z) ?? 0)<.12) {chroma.push(c[2]-c[0]);levels.push((c[0]+c[1])/2);}
  }
  if (levels.length<13 || Math.max(...chroma)-Math.min(...chroma)>24) return false;
  for (const u of [-.38,0,.38]) for (const v of [-1,1]) {
    const c=im.color(...f.world(w*u,v*(d/2+1.3)));if (c) edge.push((c[0]+c[1])/2);
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  if (edge.length!==6) return false;
  const mid=[...levels].sort((a,b)=>a-b)[levels.length>>1];
  return [-1,1].every((_,i)=>edge.filter((_,j)=>j%2===i).sort((a,b)=>a-b)[1]>mid+17) && mean(edge)>mean(levels)+20;
}
// Asphalt may be darker than the modules. On an actual mapped canopy the
// fine parallel seams provide a second independent cue. Allow roof displacement
// in the oblique orthophoto, then attach equipment to the mapped structure.
export function mappedCanopy(im,f,w,d) {
  if (!im || w<7 || d<3) return false;
  if (canopyPhoto(im,f,w,d)) return true;
  for (const offset of [0,-.25,.25,-.48,.48]) {
    const profile=[];let blueCount=0,good=0;
    const len=Math.min(w*.78,26);
    for (let u=-len/2;u<=len/2;u+=.49) {
      let sum=0,n=0;
      for (const v of [-.19,0,.19]) {
        const [x,z]=f.world(u,d*(offset+v)),c=im.color(x,z);if (!c) continue;
        sum+=(c[0]+c[1]+c[2])/3;n++;
        if (canopyColour(c) && (im.ndvi?.(x,z) ?? 0)<.16) blueCount++;
      }
      if (n===3) good++;
      profile.push(sum/Math.max(1,n));
    }
    if (good>=17 && good>profile.length*.9 && blueCount>profile.length*2.05 &&
      Math.max(...profile)-Math.min(...profile)>12 && period(profile,2,10)) return true;
  }
  return false;
}
export function parkingArrays(tile,solar,covered=[]) {
  const stalls=tile.parking?.stalls ?? [];
  if (!stalls.length || !tile.imagery && !solar.length) return [];
  const bins=new Map(),taken=new Set(),groups=[];
  for (const p of stalls) {
    if (p.angled || /corral|hatch/.test(p.kind)) continue;
    const k=Math.floor(p.x/8)+','+Math.floor(p.z/8);
    if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(p);
  }
  const neighbour=(x,z,p)=>{
    let best=null,r=.85;
    for (let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++) for (let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
      for (const q of bins.get(i+','+j) ?? []) {
        const d=Math.hypot(q.x-x,q.z-z);if (d<r && q.fx*p.fx+q.fz*p.fz>.96) {best=q;r=d;}
      }
    return best;
  };
  for (const p of stalls.slice().sort((a,b)=>a.x-b.x || a.z-b.z)) {
    const pitch=p.pitch || 2.65,angle=Math.atan2(p.uz ?? -p.fx,p.ux ?? p.fz),w=pitch*3-.12,d=Math.min(5.4,p.depth || 5.15),f=frame(p.x,p.z,angle);
    // Bays of three counted from the world's origin along the row: a row across a tile's edge is divided once.
    if (Math.round((p.x*Math.cos(angle)+p.z*Math.sin(angle))/pitch)%3) continue;
    if (covered.some(q=>contains(q.outer,q.holes ?? [],p.x,p.z)) || taken.has(p) || p.angled || /corral|hatch/.test(p.kind)) continue;
    // Cheap centre test before the neighbour and fifteen-sample confirmation.
    const mapped=solar.some(s=>s.outer && contains(s.outer,s.holes ?? [],p.x,p.z));
    if (!mapped) {const c=tile.imagery?.color(p.x,p.z);if (!c || !canopyColour(c)) continue;}
    const left=neighbour(...f.world(-pitch,0),p),right=neighbour(...f.world(pitch,0),p);
    if (!left || !right || taken.has(left) || taken.has(right)) continue;
    if (!mapped && (!canopyPhoto(tile.imagery,f,w,d) || ![-1,1].some(sign=>{
      const [x,z]=f.world(sign*pitch*2.2,0);return canopyPhoto(tile.imagery,frame(x,z,angle),w,d);
    }))) continue;
    if (!mapped && tile.buildingPlan?.buildings.some(b=>{
      const h=b.massing?.height ?? b.f?.height ?? 0;if (h<12) return false;
      const reach=Math.min(20,h*.17+1.5),[a,c,e,s]=b.b.box;
      return p.x>a-reach && p.x<e+reach && p.z>c-reach && p.z<s+reach && nearEdge(p.x,p.z,b.reg.ring,reach);
    })) continue;
    const ring=rectangle(p.x,p.z,w,d,angle);
    if (tile.parking.lamps?.some(l=>contains(ring,[],l.x,l.z)) || tile.buildingPlan?.buildings.some(b=>contains(b.reg.ring,b.b.holes ?? [],p.x,p.z))) continue;
    if (ring.some(([x,z])=>['road','water','sidewalk','path','building'].includes(tile.surfaceAt?.(x,z)))) continue;
    const h=Math.max(...ring.map(q=>tile.height(...q))),tilt=7;
    groups.push(...mounted(p.x,p.z,{w,d,angle,rows:2,cols:6,height:3.5,tilt,mount:'carport',groundMounted:true,y:h,blue:true}));
    taken.add(p);taken.add(left);taken.add(right);
  }
  return groups;
}
