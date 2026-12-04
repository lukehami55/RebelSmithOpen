// Roofs on posts: where they stand, how high they clear, and where their posts and pump islands go.
import {orientedBox,frame as makeFrame} from './poly.js';

const CLEAR={fuel:4.6,carport:2.6,shelter:3.1};
/** Posts and islands of one cover in world metres. Islands run along the canopy's short axis with a post on each. */
export function coverFrame(p) {
  const o=orientedBox(p.reg.ring),f=makeFrame(o.cx,o.cz,o.angle),A=p.f.area;
  if (!p.fuel) {
    const cols=Math.max(2,Math.round(o.w/5)),rows=o.d>4?2:1,posts=[];
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) posts.push(f.world(o.w*((i+.5)/cols-.5)*1.02,rows===1?0:o.d*(j?.4:-.4)));
    return {o,f,posts,islands:[]};
  }
  // Cars pull in beside an island, nose along it: two 3.4 m lanes and the island itself make a bay of 8.6 m.
  const along=o.d>=11 || o.w<o.d*1.35,run=along?o.d:o.w,across=along?o.w:o.d,n=Math.max(1,Math.round(across/8.8)),islands=[],posts=[];
  const len=Math.min(11,Math.max(3.2,run-6.5)),ax=along?o.angle+Math.PI/2:o.angle;
  for (let i=0;i<n;i++) {
    const t=across*((i+.5)/n-.5),u=along?t:0,v=along?0:t,[x,z]=f.world(u,v);
    // One dispenser beside a column on a short island; two either side of one on a long one.
    const pumps=len>8.5?[-len*.27,len*.27]:[len*.14],e=len>8.5?0:-(len/2-.75),flip=i%2?-1:1;
    islands.push({x,z,angle:ax,length:len,width:1.2,pumps:pumps.map(q=>q*flip)});
    posts.push(along?f.world(u,e*flip):f.world(e*flip,v));
  }
  return {o,f,posts,islands,A};
}
/** [{id,outer,kind,y,posts,islands}] of every cover; y is the underside, from the survey's ground. */
export function coversOf(plans,tile) {
  const out=[];
  for (const p of plans) {
    if (p.kind!=='canopy' || p.slips || (p.b.minHeight ?? 0)>6) continue;
    const kind=p.fuel?'fuel':p.f.area>60?'shelter':'carport',{posts,islands}=coverFrame(p);
    let hi=-Infinity;
    for (const [x,z] of p.reg.ring) hi=Math.max(hi,tile.rawHeight?.(x,z) ?? 0);
    out.push({id:p.id,outer:p.reg.ring.map(q=>q.slice()),kind,y:hi+CLEAR[kind],posts,islands});
  }
  return out;
}
export {CLEAR};
