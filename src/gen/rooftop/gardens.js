import {areaOf,grow,meet,cut} from '../recreation/geometry.js';
import {round} from '../golf/outline.js';
import {centroid,area,inside} from '../buildings/poly.js';
import {cap} from '../buildings/flat.js';
import {rgb,ROOF} from '../buildings/style.js';
import {decksOf} from './decks.js';
import {partFloor} from '../buildings/parts.js';
import {bounds,contains,hits,fits} from './geometry.js';

const finishes=['#72765a','#85835b','#896756','#73796e'].map(rgb);

// Follow exposed cell edges. A one-cell aisle stays open through the whole
// trace. At diagonal contacts the right-hand turn keeps the two beds apart.
export function gardenShapes(mask,nx,nz,box,step,f,tints) {
  const stride=nx+1,edges=new Map(),offset=[1,stride,-1,-stride];
  const edge=(p,d)=>edges.set(p,(edges.get(p) ?? 0)|(1<<d));
  for (let z=0;z<nz;z++) for (let x=0;x<nx;x++) {
    const k=z*nx+x;if (mask[k]!==5) continue;
    const p=z*stride+x;
    if (!z || mask[k-nx]!==5) edge(p,0);
    if (x+1===nx || mask[k+1]!==5) edge(p+1,1);
    if (z+1===nz || mask[k+nx]!==5) edge(p+stride+1,2);
    if (!x || mask[k-1]!==5) edge(p+stride,3);
  }
  const rings=[];
  for (const start of edges.keys()) while (edges.get(start)) {
    let p=start,dir=31-Math.clz32(edges.get(p));
    const ring=[];
    do {
      const bits=edges.get(p)&~(1<<dir);edges.set(p,bits);
      const x=p%stride,z=(p-x)/stride;
      const next=p+offset[dir],bitsNext=edges.get(next);
      let turn=(dir+1)%4;
      while (bitsNext && !(bitsNext&(1<<turn))) turn=(turn+3)%4;
      ring.push([box[0]+x*step,box[1]+z*step]);
      dir=turn;p=next;
    } while (p!==start && edges.get(p));
    if (ring.length<3 || Math.abs(area(ring))<5.99) continue;
    const simple=round(ring,1.15,step);
    for (let i=0;i<simple.length;i++) {
      const a=simple[i],b=simple[(i+1)%simple.length],dx=Math.abs(a[0]-b[0]),dz=Math.abs(a[1]-b[1]);
      if (dx>5 && dz<.48) a[1]=b[1]=(a[1]+b[1])/2;
      if (dz>5 && dx<.48) a[0]=b[0]=(a[0]+b[0])/2;
    }
    const a=area(simple);
    if (Math.abs(a)>=6) rings.push({outer:simple,holes:[],box:bounds(simple),area:a});
  }
  const beds=rings.filter(r=>r.area>0).sort((a,b)=>a.area-b.area);
  for (const h of rings) if (h.area<0) {
    const [x,z]=h.outer[0];
    const parent=beds.find(q=>q.area>=-h.area && x>=q.box[0] && z>=q.box[1] && x<=q.box[2] && z<=q.box[3] && inside(x,z,q.outer));
    parent?.holes.push(h.outer);
  }
  const world=r=>r.map(q=>f.world(...q));
  return beds.filter(q=>areaOf(q)>=6).map(q=>{
    const votes=[0,0,0,0],shape={outer:world(q.outer),holes:q.holes.map(world)},[x,z]=centroid(shape.outer);
    // Sample only the clipped bed, at a fixed world spacing.
    const [left,top,right,bottom]=q.box,gap=Math.max(2,Math.ceil(Math.max(4,(right-left)/6,(bottom-top)/6)/step));
    for (let j=Math.max(0,Math.floor((top-box[1])/step));j<nz && box[1]+j*step<bottom;j+=gap)
      for (let i=Math.max(0,Math.floor((left-box[0])/step));i<nx && box[0]+i*step<right;i+=gap) {
        if (mask[j*nx+i]===5 && inside(box[0]+(i+.5)*step,box[1]+(j+.5)*step,q.outer)) votes[tints?.[j*nx+i] ?? 0]++;
      }
    return {type:'green',shape,x,z,finish:votes.indexOf(Math.max(...votes)),confidence:.91};
  });
}

// Some surveys split a glazed lantern or plant room into several solids.
// Exclude its whole footprint wherever it stands above the planting plane.
function obstacles(p,tile) {
  if (!p.parts) return [];
  const {floor}=partFloor(p,tile);
  return p.parts.solids.filter(s=>{
    if (s.roofMat==='glass' || /penthouse|plant_room/.test(s.kind ?? '')) return true;
    if (s.area>=Math.min(1200,p.b.area*.1)) return false;
    const [x,z]=centroid(s.ring);
    return p.parts.solids.some(base=>base.area>s.area*8 && base.y1<s.y1-1 && contains(base.ring,[],x,z));
  }).map(s=>({outer:s.ring,holes:s.holes ?? [],box:s.box,top:floor+s.y1}));
}

// The same photographed beds can be requested again after the building tile
// reloads. Include surveyed elevations, deck cuts and raised rooms in the key.
const gardenCache=new WeakMap();
const gravel=rgb('#a19a8c'),leafUV={local:(x,z)=>[x*.21,z*.21]};

function gardenFaces(beds,decks,blocked) {
  const faces=[],located=beds.map(bed=>({bed,box:bounds(bed.shape.outer)}));
  for (const d of decks) {
    const box=d.box ?? bounds(d.outer),near=located.filter(q=>hits(q.box,box));
    if (!near.length) continue;
    const exclude=blocked.filter(s=>s.top>d.y-.05 && hits(s.box,box));
    const exposed=exclude.length?cut(d,...exclude):[d];
    for (const deck of exposed) for (const inset of grow(deck,-.85,{round:false})) {
      const edge=bounds(inset.outer);
      for (const {bed,box} of near) {
        if (!hits(edge,box)) continue;
        const [w,n,e,s]=box;
        const whole=fits((w+e)/2,(n+s)/2,e-w,s-n,0,inset.outer,inset.holes,0);
        for (const q of (whole?[bed.shape]:meet(bed.shape,inset))) {
          if (areaOf(q)<6) continue;
          faces.push({q,y:d.y+.055});
          for (const leaf of grow(q,-.42,{round:false})) if (areaOf(leaf)>=6)
            faces.push({q:leaf,y:d.y+.12,finish:bed.finish ?? 0});
        }
      }
    }
  }
  return faces;
}

export function buildGarden(sink,p,tile,decks=null) {
  const beds=p.roofObjects.filter(q=>q.shape && q.type==='green');
  if (!beds.length) return;
  const flat=(decks ?? decksOf(p,tile)).filter(q=>!q.slope && !q.plantRoom),blocked=obstacles(p,tile);
  const key=JSON.stringify([flat.map(d=>[d.outer,d.holes,d.y]),blocked.map(s=>[s.outer,s.holes,s.top])]);
  let cached=gardenCache.get(beds[0]);
  if (cached?.key!==key) {
    cached={key,faces:gardenFaces(beds,flat,blocked)};
    gardenCache.set(beds[0],cached);
  }
  const buf=sink.buf('bldgRoof'),extra=[ROOF.gravel*256+p.seed];
  for (const {q,y,finish} of cached.faces)
    cap(buf,q.outer,q.holes,y,finish==null?gravel:finishes[finish],extra,true,finish==null?p.reg.frame:leafUV);
}
