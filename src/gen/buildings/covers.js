// Roofs on posts: where they stand, how high they clear, and where their posts and pump islands go.
import {orientedBox,frame as makeFrame} from './poly.js';
import {pumpLayout} from '../brands/forecourt.js';

const CLEAR={fuel:4.6,carport:2.6,shelter:3.1};
export const headroom=(kind,h)=>kind==='fuel'?Math.min(5,Math.max(4.5,(h || 5.5)-.9)):CLEAR[kind];
/** Posts and islands of one cover in world metres. Islands run along the canopy's short axis with a post on each. */
export function coverFrame(p) {
  const o=orientedBox(p.reg.ring),f=makeFrame(o.cx,o.cz,o.angle),A=p.f.area;
  if (!p.fuel) {
    const cols=Math.max(2,Math.round(o.w/5)),rows=o.d>4?2:1,posts=[];
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) posts.push(f.world(o.w*((i+.5)/cols-.5)*1.02,rows===1?0:o.d*(j?.4:-.4)));
    return {o,f,posts,islands:[]};
  }
  return {o,f,A,...pumpLayout(o,f,p.reg.ring)};
}
/** [{id,outer,kind,y,posts,islands}] of every cover; y is the underside, from the survey's ground. */
export function coversOf(plans,tile) {
  const out=[];
  for (const p of plans) {
    if (p.kind!=='canopy' || p.slips || (p.b.minHeight ?? 0)>6) continue;
    const kind=p.fuel?'fuel':p.f.area>60?'shelter':'carport',{posts,islands}=coverFrame(p);
    let hi=-Infinity;
    for (const [x,z] of p.reg.ring) hi=Math.max(hi,tile.rawHeight?.(x,z) ?? 0);
    out.push({id:p.id,outer:p.reg.ring.map(q=>q.slice()),kind,y:hi+headroom(kind,p.massing?.height),posts,islands});
  }
  return out;
}
export {CLEAR};
