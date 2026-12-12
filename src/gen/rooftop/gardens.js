import {areaOf,grow,meet,cut} from '../recreation/geometry.js';
import {centroid} from '../buildings/poly.js';
import {cap} from '../buildings/flat.js';
import {rgb,ROOF} from '../buildings/style.js';
import {decksOf} from './decks.js';
import {partFloor} from '../buildings/parts.js';
import {bounds,contains,hits,fits} from './geometry.js';

const finishes=['#72765a','#85835b','#896756','#73796e'].map(rgb);

// Some surveys split a glazed lantern or plant room into several solids.
// Exclude its whole footprint wherever it stands above the planting plane.
function obstacles(p,tile) {
  if (!p.parts) return [];
  const {floor,parts}=partFloor(p,tile);
  return parts.solids.filter(s=>{
    if (s.roofMat==='glass' || /penthouse|plant_room/.test(s.kind ?? '')) return true;
    if (s.area>=Math.min(1200,p.b.area*.1)) return false;
    const [x,z]=centroid(s.ring);
    return parts.solids.some(base=>base.area>s.area*8 && base.y1<s.y1-1 && contains(base.ring,[],x,z));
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
          // A bed lies on one deck: what another cuts off it is dropped.
          if (areaOf(q)<Math.min(20,areaOf(bed.shape)*.35)) continue;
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
