// Generic mechanical equipment for roofs where no banks were identified.
// Fit whole rows to exposed deck polygons, in the building's axes. Keep a
// service aisle between paired rows and a clear strip along the parapet.
import {area} from '../buildings/poly.js';
import {coveredByRoofPiece,underGlass} from '../buildings/flat.js';
import {bounds,fits,overlapsRect} from './geometry.js';

export function plantBank(deck,frame,seed,limit,reserved=[],cooling=false) {
  const {outer,holes=[]}=deck;
  const net=Math.abs(area(outer))-holes.reduce((a,h)=>a+Math.abs(area(h)),0);
  if (net<160 || limit<1) return [];
  const box=bounds(outer.map(p=>frame.local(...p))),w=box[2]-box[0],d=box[3]-box[1];
  const count=Math.min(limit,6,Math.max(1,Math.round(net/(cooling?136:245))));
  const size=cooling?1.5:net>950?1.3:1,unit=3.05*size,depth=1.85*size,pitch=unit+1.25,gap=depth+1.6;
  const anchors=[[.5,.5],[.28,.5],[.72,.5],[.5,.28],[.5,.72],[.25,.25],[.75,.75],[.25,.75],[.75,.25],
    [.15,.5],[.85,.5],[.5,.15],[.5,.85]];
  let best=[];
  for (let i=0;i<anchors.length;i++) {
    const [u,v]=anchors[(i+seed%5)%anchors.length],[x,z]=frame.world(box[0]+u*w,box[1]+v*d);
    for (const turn of [w<d,w>=d]) {
      const angle=frame.angle+(turn?Math.PI/2:0),c=Math.cos(angle),s=Math.sin(angle);
      const cols=Math.min(3,count),rows=Math.ceil(count/cols),bank=[];
      for (let j=0;j<rows;j++) for (let k=0;k<cols && bank.length<count;k++) {
        const a=(k-(cols-1)/2)*pitch,b=(j-(rows-1)/2)*gap;
        const q={x:x+c*a-s*b,z:z+s*a+c*b,w:unit,d:depth,angle};
        if (!fits(q.x,q.z,unit*1.25,depth,angle,outer,holes,1.25) || reserved.some(o=>overlapsRect(q,o,.85))) continue;
        bank.push(q);
      }
      if (bank.length===count) return bank;
      if (bank.length>best.length) best=bank;
    }
  }
  return best;
}

export function emitPlant(sink,p,deck,frame,limit) {
  const {outer:ring,y}=deck;
  const reserved=p.roofPieces?.filter(q=>Math.abs(q.y-y)<2) ?? p.roofObjects ?? [];
  if (reserved.some(q=>/^roof\.(hvac|cooling)/.test(q.kind))) return 0;
  const bank=plantBank(deck,frame,p.seed,limit,reserved),tone=.84+(p.seed%7)*.036;
  let count=0;
  for (const {x,z,w,d,angle} of bank) {
    if (p.roofPhoto && !p.roofPhoto.color(x,z) || underGlass(p,x,z)) continue;
    const args=[-angle,w,w*.47,d,0,[tone,tone,tone]];
    if (p.deferredUnits) p.deferredUnits.push({kind:'bldgRTU',x,y,z,args,ring});
    else if (!coveredByRoofPiece(p.roofPieces,ring,y,x,z)) sink.instance('bldgRTU',x,y,z,...args);
    count++;
  }
  return count;
}
