import {orientedBox,frame,area} from '../buildings/poly.js';
import {mappedCanopy} from './parking.js';
import {contains,fits,hits,photographed} from './geometry.js';
import {mounted} from './recipe.js';

// Keep the canopy footprint as the layout datum. Normal joints divide it into
// structural bays and module rows, including the last shorter bay at each end.
function layout(shape) {
  const o=orientedBox(shape.outer),f=frame(o.cx,o.cz,o.angle),rows=Math.max(1,Math.round(o.d/3.65));
  if (o.w<6 || o.d<2.5 || rows>12) return [];
  const bays=Math.max(1,Math.ceil(o.w/13.5)),w=o.w/bays-.1,d=o.d/rows-.07;
  const cols=w<8?6:12,out=[];
  for (let j=0;j<rows;j++) for (let i=0;i<bays;i++) {
    const [x,z]=f.world(((i+.5)/bays-.5)*o.w,((j+.5)/rows-.5)*o.d);
    // Mapped corners can be slightly skew to the main row.
    let inset=.04;
    while (inset<.75 && !fits(x,z,w-inset,d-inset,o.angle,shape.outer,shape.holes ?? [],0)) inset+=.12;
    if (inset<.75) out.push({x,z,w:w-inset,d:d-inset,angle:o.angle,cols,rows:2});
  }
  return out.length*3<=195 && out.reduce((a,q)=>a+q.w*q.d,0)>Math.abs(area(shape.outer))*.78?out:[];
}
export function readCanopy(tile,p,solar) {
  if (p.kind!=='canopy' || p.biz?.fuel) return [];
  const shape={outer:p.reg.ring,holes:p.b.holes},o=orientedBox(shape.outer);
  const mapped=solar.some(s=>s.outer && contains(shape.outer,shape.holes ?? [],...[(s.box[0]+s.box[2])/2,(s.box[1]+s.box[3])/2]));
  if (!mapped && !mappedCanopy(tile.imagery,frame(o.cx,o.cz,o.angle),o.w,o.d)) return [];
  return layout(shape).filter(q=>photographed(tile.imagery,q));
}
export function canopyPieces(tile,rows,top) {
  return rows.flatMap(q=>{
    const ground=tile.height(q.x,q.z),rise=q.d*Math.tan(5*Math.PI/180);
    return mounted(q.x,q.z,{...q,height:top-ground-rise/2,tilt:5,mount:'carport',groundMounted:true,y:ground,blue:true});
  });
}
export function lotCanopies(tile,solar) {
  const result=[],taken=[];
  for (const s of solar) {
    if (!s.outer || !hits(s.box,tile.bounds) || s.cls==='plant') continue;
    const o=orientedBox(s.outer);
    if (taken.some(q=>contains(q.outer,q.holes ?? [],o.cx,o.cz))) continue;
    if (!tile.vectors.parking?.some(q=>contains(q.outer,q.holes ?? [],o.cx,o.cz)) ||
      tile.buildingPlan?.buildings.some(p=>contains(p.reg.ring,p.b.holes ?? [],o.cx,o.cz))) continue;
    const rows=layout(s);if (!rows.length) continue;
    taken.push(s);result.push(...canopyPieces(tile,rows,Math.max(...s.outer.map(q=>tile.height(...q)))+3.65));
  }
  return {pieces:result,shapes:taken};
}
