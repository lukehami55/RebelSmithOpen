import {pointAt,project} from '../../core/line.js';
import {laneOffsets} from './offsets.js';
import {overlaps} from '../../data/geography.js';

const white=[.86,.86,.83],yellow=[.87,.62,.11];
function stroke(paint,a,b,width,ink) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  if (l<.01) return;
  paint.polygon([(a[0]+b[0])/2,(a[1]+b[1])/2],dx/l,dz/l,[[-l/2,-width/2],[l/2,-width/2],[l/2,width/2],[-l/2,width/2]],ink);
}
function outer(edge,side) {
  const lanes=laneOffsets(edge);
  return Math.max(...lanes.forward.map(o=>o*side))+lanes.width/2;
}
// Walk from the mapped branch to the physical nose. The pocket begins where the
// travelled lane envelopes part and ends where the two paved shoulders separate.
export function goreSections(node) {
  // A slip with a raised refuge already has a physical nose. A second
  // hatched gore here would overlap the shoulder and the pedestrian route.
  if (!node.gore || node.channelised || node.exchange || node.edges.some(q=>q.edge.turnFit) ||
      !node.edges.some(q=>q.edge.freeway || q.edge.link)) return [];
  // The same short slip can have a gore at its other end on the cross
  // street. Keep the whole corner clear of ramp hatching, in both directions.
  if (node.edges.some(({edge:e,out})=>e.link && !e.freeway && e.length<80 &&
    (out?e.b:e.a)?.channelised)) return [];
  const starts=node.edges.filter(q=>q.out),exit=starts.length===2;
  const arms=(exit?starts:node.edges.filter(q=>!q.out)).map(q=>q.edge).sort((a,b)=>Number(a.link)-Number(b.link) || b.half-a.half);
  if (arms.length!==2) return [];
  const [main,ramp]=arms,rows=[];
  for (let d=1;d<Math.min(ramp.length,260);d+=1.8) {
    const p=pointAt(ramp.points,exit?d:ramp.length-d),q=project(main.points,p.x,p.z);
    if (q.s<.1 || q.s>main.length-.1 || Math.abs(q.dx*p.dx+q.dz*p.dz)<.65) continue;
    const side=q.side,inner=outer(main,side),far=q.distance-outer(ramp,-side),gap=far-inner;
    if (gap<.08) continue;
    if (gap>11 || q.distance>main.half+ramp.half+.5) {if(rows.length)break;continue;}
    const at=r=>[q.x-q.dz*side*r,q.z+q.dx*side*r];
    rows.push({main,ramp,a:at(inner),b:at(far),s:d,gap,yellow:!exit && side<0,dx:q.dx,dz:q.dz,exit});
  }
  return rows;
}
export function paintGores(tile,paint) {
  let count=0;
  for (const node of tile.network.nodes.values()) {
    if (!node.gore || !overlaps([node.x,node.z,node.x,node.z],tile.bounds,260)) continue;
    let last=null,next=0;
    for (const row of goreSections(node)) {
      const {a,b,gap,dx,dz}=row,x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      const decks=[row.main,row.ramp].filter(e=>e.bridge && tile.structures?.has(e));
      const deck=decks.find(e=>project(e.points,x,z).distance<=e.half);
      if (deck && decks.length===2 && Math.abs(tile.structures.height(decks[0],x,z)-tile.structures.height(decks[1],x,z))>1.3 ||
        !deck && (tile.surfaceAt(x,z)!=='road' || (tile.imagery?.ndvi(x,z) ?? 0)>.29)) {last=null;continue;}
      paint.over=deck?(px,pz)=>tile.structures.height(deck,px,pz):null;
      if (last) {
        stroke(paint,last.a,a,.21,row.yellow?yellow:white);
        stroke(paint,last.b,b,.21,white);
        if (gap>1.2 && row.s>=next) {
          const sign=row.exit?1:-1,tip=[x+dx*sign*gap*.52,z+dz*sign*gap*.52];
          stroke(paint,a,tip,.33,white);stroke(paint,b,tip,.33,white);
          next=row.s+Math.max(3.4,gap*.95);
        }
        if (paint.inside(x,z)) count++;
      }
      last=row;
    }
  }
  paint.over=null;
  return count;
}
