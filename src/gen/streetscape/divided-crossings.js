import * as clip from '../ground/clip.js';
import {wayAcross} from './crossings.js';
import {dividedBars} from './read-crossing.js';

const eligible=c=>c.arm && c.edge.oneway && !c.edge.link && !c.edge.bridge && !c.edge.tunnel && !c.arm.inner;
const separate=t=>t?.['crossing:island']==='yes' || t?.crossing==='unmarked' || t?.crossing_ref==='none' ||
  t?.['crossing:markings'] && !/^(continental|zebra|yes)$/.test(t['crossing:markings']);

// Median finish is sampled over a much longer run than a painted crossing.
// Override a grass estimate only for an uninterrupted sequence of bright
// strokes over neutral pavement, including a stroke on the nose itself.
function paintedTip(read,imagery,at,lo,hi) {
  const {pitch,bars}=read;
  const sample=r=>{
    const c=imagery.color(...at(0,r));
    if (!c || Math.max(...c)-Math.min(...c)>28) return NaN;
    return (c[0]+c[1]+c[2])/3;
  };
  const start=bars.findLastIndex(r=>r<lo),end=bars.findIndex(r=>r>hi);
  if (start<0 || end-start<2) return false;
  for (let i=start;i<end;i++) {
    const a=bars[i],b=bars[i+1],gap=sample((a+b)/2);
    if (Math.abs(b-a-pitch)>.35*pitch || !(gap>75 && Math.min(sample(a),sample(b))>Math.max(175,gap+15))) return false;
  }
  return true;
}

// An inbound arm and its departure across the median. Keep the fitted line
// through both centres, with bars parallel to the entering traffic. In
// particular the two carriageways need not carry the same number of lanes.
function pair(a,b,median,streets,imagery) {
  const {x,z,dx,dz,k}=a,d=(b.z-z)*dx-(b.x-x)*dz;
  // A through crossing can span a fan of unequal turn lanes. The test is
  // agreement of the two *walking* axes, not parallel vehicle approaches.
  if (d<3 || d>a.right+b.left+8 || a.dx*b.dx+a.dz*b.dz<.9) return;
  const misses=(p,q)=>Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz-p.k*((q.z-p.z)*p.dx-(q.x-p.x)*p.dz))>.25;
  if (misses(a,b) || misses(b,a)) return;
  const way=c=>wayAcross(c.arm,c.arm.ways ?? [],c.arm.trim+25)?.way;
  const path=way(a);
  if (!path || path!==way(b) || separate(path.streetTags) || separate(path.tags)) return;
  const onWalk=([u,v])=>{
    const r=(v-z)*dx-(u-x)*dz;
    return r>=-a.left && r<=d+b.right && Math.abs((u-x)*dx+(v-z)*dz-k*r)<4;
  };
  if ([a,b].some(c=>c.arm.near?.some(p=>p.point && separate(p.tags) && onWalk(p.point)))) return;
  const at=(f,r)=>[x+dx*(f+k*r)-dz*r,z+dz*(f+k*r)+dx*r];
  const box=(lo,hi)=>clip.polygonRegion([{outer:[at(lo,0),at(lo,d),at(hi,d),at(hi,0)]}]);
  const read=dividedBars(imagery,at,-a.left+.4,d+b.right-.4);
  // Never span an unknown gap between streets, or cut through a continuing
  // divider. Only a short nose backed by visible paint may recede.
  const mouth=box(-6,2.1),nose=clip.intersect(median.whole,mouth);
  if (clip.areaOf(clip.subtract(nose.length?mouth:box(-1.6,1.6),streets.curbed,streets.open,median.whole))>.1) return;
  if (nose.length) {
    if (!read || clip.intersect(median.whole,box(-6.5,-6)).length) return;
    const rs=nose.flatMap(ring=>clip.fromRing(ring).map(([u,v])=>(v-z)*dx-(u-x)*dz));
    const lo=Math.min(...rs),hi=Math.max(...rs);
    if (!read.bars.some(r=>r<lo) || !read.bars.some(r=>r>hi) ||
        !read.bars.some(r=>r>=lo && r<=hi)) return;
    for (const p of median.bodies) {
      if (p.fill==='concrete' || !clip.intersect(clip.polygonRegion([p]),nose).length) continue;
      if (!p.inferredCover || p.fill!=='grass' || !paintedTip(read,imagery,at,lo,hi)) return;
    }
  }
  const [mx,mz]=at(0,d/2);
  // The far kerb may be outside this tile's island survey. Anchor the
  // stripe repeat to the shared centres, clipping whole bars at the kerbs.
  const span={k,left:d/2+a.left,right:d/2+b.right};
  const line={x:mx,z:mz,dx,dz,edge:a.edge,arms:[a.arm,b.arm],way:path,...span,span,
    width:read?.width ?? 2.75,pitch:read?.pitch};
  // Overlap both carriageways. A millimetre slit along the old outline
  // can otherwise be mistaken for a kerb in the middle of the crossing.
  // Set the end of a confirmed nose back from the entire stripe band.
  // Keep the extra setback inside the divider so it cannot pave a verge.
  const setback=read?clip.offset(clip.intersect(median.whole,box(2.09,line.width/2+2.4)),.02):[];
  return {line,pavement:nose.length?clip.union(mouth,setback):[]};
}

/** Plan single mapped crossings before the median is cut. A shortened
 * median mouth is road, while passages through a retained refuge are walk. */
export function dividedCrossings(lines,median,streets,imagery) {
  const halves=lines.filter(eligible),used=new Set(),joined=[],paved=[];
  for (const a of halves) if (!a.arm.out) for (const b of halves) {
    if (!b.arm.out || used.has(b) || a.cluster!==b.cluster || a.edge===b.edge) continue;
    const match=pair(a,b,median,streets,imagery);
    if (!match) continue;
    used.add(a);used.add(b);joined.push(match.line);
    if (match.pavement.length) paved.push(match.pavement);
    break;
  }
  return {crossings:joined.length?lines.filter(c=>!used.has(c)).concat(joined):lines,pavement:paved.length?clip.union(...paved):[]};
}
