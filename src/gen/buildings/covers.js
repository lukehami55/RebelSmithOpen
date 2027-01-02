// Roofs on posts: where they stand, how high they clear, and where their posts and pump islands go.
import {orientedBox,frame as makeFrame,inside} from './poly.js';
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {ringEdges} from './flat.js';
import {mainFront} from './frontage.js';
import {towerUse} from './finishes.js';
import {pumpLayout} from '../brands/forecourt.js';
import {planGallery} from './gallery.js';

const CLEAR={fuel:4.6,carport:2.6,shelter:3.1};
export const headroom=(kind,h)=>kind==='fuel'?Math.min(5,Math.max(4.5,(h || 5.5)-.9)):CLEAR[kind];
/** A roof on posts without one level deck higher than this is a link or a bridge between two halls: no table on stilts is made of it. */
const STILTS=10;
/** The underside of a cover over `hi`, the highest ground along it. One level deck the survey saw over most of it is how high it stands;
 *  the middle of what was seen where it slopes or steps (plan.js: f.seen.mid, half a metre over the roof). */
export function coverHeight(p,hi) {
  const deck=p.obs?.good && !p.fuel?p.obs.levels?.find(q=>q.area>p.b.area*.5):null,mid=p.obs?.good && !p.fuel && !deck && p.f.seen?.mid<STILTS+.5?p.f.seen.mid:0,seen=deck || mid?p.obs.ground+(deck?deck.y:mid-.5)-.32-hi:0;
  return seen>=(p.clearHeight>4?4:2.4)?Math.min(16,seen):p.clearHeight ?? headroom(p.fuel?'fuel':p.f.area>60?'shelter':'carport',p.massing?.height);
}

// For mapped roofs, preserve their actual outlines and clearances.
// A row of centre posts would otherwise stand in the middle of its path.
function accessUnder(p,plans,tile) {
  if (p.fuel || p.b.kind==='carport' || !p.b.box) return;
  const o=orientedBox(p.reg.ring),f=makeFrame(o.cx,o.cz,o.angle);
  if (o.w<4 || o.d<1.8 || o.d>19 || p.f.area<o.area*.8) return;
  const roads=(tile.vectors?.roads ?? []).filter(r=>r.cls==='service' && !r.bridge && !r.tunnel && r.points && (!r.box || overlaps(p.b.box,r.box,3)));
  const lane=roads.find(r=>r.points.length>1 && insidePoint(project(r.points,o.cx,o.cz),p.reg.ring));
  const walk=!lane && o.d<=4.8 && tile.vectors?.paths?.some(q=>!q.bridge && !q.tunnel && q.points?.length>1 &&
    (!q.box || overlaps(p.b.box,q.box,1)) && [-.27,.27].every(k=>insidePoint(project(q.points,...f.world(k*o.w,0)),p.reg.ring)));
  if (!lane && !walk) return;
  const host=plans.find(b=>b.door && b!==p && (lane?/^(hotel|office|tower|midrise|civic|medical)$/:/^(retail|strip|mainstreet|hotel|civic|office|midrise)$/).test(b.kind) &&
    [-1,1].some(k=>inside(...f.world(0,k*(o.d/2+.8)),b.reg.ring)));
  if (!host) return;
  // Keep a surveyed walk endpoint. For an otherwise arbitrary central
  // lobby, prefer the bay that opens under the widest supported drop-off.
  if (lane && !host.parts && !host.door.path && host.door.s!=null &&
      (host.dropSpan ?? 0)<o.w && /^(medical|hotel)$/.test(towerUse(host))) {
    const e=mainFront(ringEdges(host.reg.ring,host)),n=e && Math.max(1,Math.round(e.len/4.6));
    if (e && e.len>5 && inside(o.cx,o.cz,p.reg.ring)) {
      const s=(o.cx-e.b[0])*e.rx+(o.cz-e.b[1])*e.rz,step=e.len/n,c=(Math.floor(s/step)+.5)*step;
      const [x,z]=e.at(c);
      if (c>0 && c<e.len && inside(...e.at(c,1.2),p.reg.ring)) {
        Object.assign(host.door,{s:c,x,z,dirX:e.nx,dirZ:e.nz,width:Math.min(3.6,step-1.1)});
        host.dropSpan=o.w;
      }
    }
  }
  const side=inside(...f.world(0,o.d/2+.8),host.reg.ring)?-1:1;
  const posts=[],n=Math.max(2,Math.round(o.w/(lane?6:4)));
  for (let i=0;i<n;i++) {
    const [x,z]=f.world((o.w-.84)*(i/(n-1)-.5),side*(o.d/2-.26));
    if (!inside(x,z,p.reg.ring) || roads.some(r=>project(r.points,x,z)?.distance<Math.max(2.5,(r.width || 0)/2+.32))) continue;
    if (tile.vectors?.paths?.some(q=>!q.bridge && !q.tunnel && q.points?.length>1 &&
        (!q.box || overlaps(p.b.box,q.box,2)) && project(q.points,x,z)?.distance<1.06)) continue;
    const d=host.door;
    if (Math.abs((x-d.x)*d.dirZ-(z-d.z)*d.dirX)<Math.max(1.25,(d.width ?? 0)/2+.32)) continue;
    posts.push([x,z]);
  }
  p.edgePosts=posts;
  p.clearHeight=p.b.minHeight>=2.2?p.b.minHeight:lane?Math.max(4.6,Math.min(5.3,(p.b.height || 0)-.32)):3.1;
  (host.entryCovers ??= []).push(p.reg.ring);
}
const insidePoint=(q,ring)=>q && inside(q.x,q.z,ring);
export const coveredAt=(p,e,s)=>p.entryCovers?.some(r=>inside(...e.at(s,1.2),r));
/** Posts and islands of one cover in world metres. The mapped drive aisles take priority over the usual short axis. */
export function coverFrame(p,roads) {
  const o=orientedBox(p.reg.ring),f=makeFrame(o.cx,o.cz,o.angle),A=p.f.area;
  if (!p.fuel) {
    if (p.edgePosts) return {o,f,posts:p.edgePosts,islands:[]};
    const cols=Math.max(2,Math.round(o.w/5)),rows=o.d>4?2:1,posts=[];
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) posts.push(f.world(o.w*((i+.5)/cols-.5)*1.02,rows===1?0:o.d*(j?.4:-.4)));
    return {o,f,posts,islands:[]};
  }
  // The clearance pass and both detail passes must use the same islands.
  if (roads && !p.pumpPlan) p.pumpPlan=pumpLayout(o,f,p.reg.ring,roads);
  return {o,f,A,...(p.pumpPlan ?? pumpLayout(o,f,p.reg.ring))};
}
/** [{id,outer,kind,y,posts,islands}] of every cover; y is the underside, from the survey's ground. */
export function coversOf(plans,tile) {
  const out=[];
  for (const p of plans) {
    if (p.kind!=='canopy' || p.slips || (p.b.minHeight ?? 0)>6) continue;
    accessUnder(p,plans,tile);
    const kind=p.fuel?'fuel':p.f.area>60?'shelter':'carport',{posts,islands}=coverFrame(p,tile.vectors?.roads);
    let hi=-Infinity;
    for (const [x,z] of p.reg.ring) hi=Math.max(hi,tile.rawHeight?.(x,z) ?? 0);
    out.push({id:p.id,outer:p.reg.ring.map(q=>q.slice()),kind,y:hi+coverHeight(p,hi),posts,islands});
  }
  if (tile?.lidar?.roofs) for (const p of plans) if (p.kind==='mainstreet') planGallery(p,tile,out);
  return out;
}
export {CLEAR};
