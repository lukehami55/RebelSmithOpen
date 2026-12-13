// Fit a trail around the outside of a slip. Work on the finished kerb, where
// the approach, slip and departure have already been joined. One smooth
// parallel supplies both the trail and the back of the concrete landing.
import {dist,project,slice,lengthOf,tidy} from '../../core/line.js';
import {polygonRegion} from '../ground/clip.js';

const REACH=72,SHIFT=18;

// Advance a metre at a time, correcting the tangent prediction at the next
// section. Stop at an opening or a different street, even in a paved yard.
function trace(l,outline,sign) {
  const rows=[];
  let {x,z}=l,tx=-l.uz,tz=l.ux;
  for (let i=1;i<=REACH;i++) {
    [tx,tz]=outline.along(x,z,tx,tz,2);
    const at=d=>[x+sign*tx+d*tz,z+sign*tz-d*tx];
    const h=outline.enter(at(1),at(-1));
    if (!h || h.tx*tx+h.tz*tz<.8 || Math.hypot(h.x-x,h.z-z)>1.25) break;
    x=h.x;z=h.z;
    rows.push([x,z]);
  }
  return rows;
}

// A short symmetric filter removes the facets of the kerb. Keep the front
// edge just under the kerb so polygon rounding cannot expose a seam.
function sections(l,outline) {
  const left=trace(l,outline,-1),right=trace(l,outline,1);
  const points=[...left.reverse(),[l.x,l.z],...right],rows=[];
  for (let i=3;i<points.length-3;i++) {
    let x=0,z=0;
    for (let j=i-3;j<=i+3;j++) {x+=points[j][0]/7;z+=points[j][1]/7;}
    const a=points[i-3],b=points[i+3],d=dist(a,b);
    if (d<5.5) continue;
    const tx=(b[0]-a[0])/d,tz=(b[1]-a[1])/d;
    rows.push({s:i-left.length,tx,tz,at:r=>[x+tz*r,z-tx*r]});
  }
  return rows;
}

// The strip just beyond the kerb must itself be bare and neutral. A pale
// path on the far side of planting is not evidence for moving that path.
function hard(row,im) {
  let votes=0;
  for (const d of [.5,1.15,1.8]) {
    if (bare(im,row.at(d))) votes++;
  }
  return votes>=2;
}

function bare(im,p) {
  const v=im.ndvi(...p),c=im.color(...p);
  if (v==null || v>=.1 || !c) return false;
  // A shadow on asphalt can have a strong colour cast even with
  // nearly equal infrared and visible red.
  const chroma=(Math.max(...c)-Math.min(...c))/(Math.max(...c)+1);
  return chroma<(v<.035 ? .28 : .2);
}

// Two approaches can also have a short direct path behind the ramps.
// Keep both forks. Straighten a shallow bow only if the chord itself is
// paved, and joins two different branches leading to the crossing.
function fitBypass(l,paths,outline,im) {
  const branches=paths.filter(w=>project(w.points,l.x,l.z)?.distance<4);
  if (branches.length<2) return;
  for (const w of paths) {
    const a=w.points[0],b=w.points.at(-1),d=dist(a,b);
    if (d<12 || d>40 || w.points.length<3 || branches.includes(w) || outline.enter(a,b)) continue;
    const chord=[a,b],q=project(chord,l.x,l.z);
    if (q.distance<5 || q.s<5 || d-q.s<5 || Math.abs(q.dx*l.ux+q.dz*l.uz)>.3 ||
        (q.x-l.x)*l.ux+(q.z-l.z)*l.uz<5 || w.points.some(p=>project(chord,...p).distance>2)) continue;
    const joins=p=>branches.find(v=>project(v.points,...p).distance<v.half);
    const first=joins(a),last=joins(b);
    if (!first || !last || first===last) continue;
    let votes=0;
    for (let i=1;i<16;i++) if (bare(im,[a[0]+q.dx*d*i/16,a[1]+q.dz*d*i/16])) votes++;
    if (votes>=13) w.points=chord;
  }
}

function match(row,paths,outline) {
  let best=null;
  for (const w of paths) {
    const [x,z]=row.at(w.half),q=project(w.points,x,z);
    // Allow a short survey jog along an established approach, but require
    // a longitudinal path at the crossing itself.
    const approach=Math.abs(row.s)>12;
    if (!q || q.distance>4 || best && q.distance>=best.q.distance ||
        Math.abs(row.tx*q.dx+row.tz*q.dz)<(approach ? .55 : .75) ||
        Math.abs((q.x-x)*row.tx+(q.z-z)*row.tz)>(approach?2.1:1.4)) continue;
    const depth=w.half+(q.x-x)*row.tz-(q.z-z)*row.tx;
    if (depth<-.5 || outline.enter(row.at(.05),row.at(Math.max(2*w.half,depth)))) continue;
    best={w,q};
  }
  return best;
}

// Read each approach as one piece. A run of vegetation ends it. A single
// tree shadow, a survey split or an obscured pixel cannot cause a bend.
function arm(rows,sign,im) {
  const run=[];
  for (const row of rows) {
    if (row.s*sign<0) continue;
    if (!row.w || row.s*sign!==run.length) break;
    row.hard=hard(row,im);
    run.push(row);
    if (run.length>=7 && run.slice(-7).filter(r=>r.hard).length<3) {run.length-=7;break;}
  }
  const near=run.slice(0,14);
  if (near.length<12 || near.filter(r=>r.hard).length<near.length*.7) return [];
  return run;
}

// Replace only the fitted piece. Keep the original tangent beyond the
// transition, and retain the exact joint where two mapped paths meet.
function fit(w,rows,joints) {
  rows.sort((a,b)=>a.q.s-b.q.s);
  // Several samples beyond a terminal can project to the very same
  // endpoint, in either travel order. Keep the closest sample and the
  // terminal's true taper weight instead of rejecting the whole fit.
  for (let i=rows.length-1;i>0;i--) {
    const a=rows[i-1],b=rows[i];
    if (b.q.s-a.q.s>.001) continue;
    const keep=a.q.distance<=b.q.distance?a:b;
    keep.weight=Math.min(a.weight,b.weight);
    rows.splice(i-1,2,keep);
  }
  if (rows.length<2) return null;
  // Never shortcut a loop or join two disjoint runs of the same path.
  for (let i=1;i<rows.length;i++) {
    if (Math.abs(rows[i].s-rows[i-1].s)!==1 || rows[i].q.s-rows[i-1].q.s>4.5) return null;
  }
  const length=lengthOf(w.points),points=[];
  let from=rows[0].q.s,to=rows.at(-1).q.s;
  if (to-from<1) return null;
  if (from<1.5) from=0;
  if (length-to<1.5) to=length;
  if (from && rows[0].weight || to<length && rows.at(-1).weight) return null;
  for (const {q,at,weight} of rows) {
    const [x,z]=at(w.half-.22);
    points.push([q.x+(x-q.x)*weight,q.z+(z-q.z)*weight]);
  }
  // Divide a shared node between the neighbouring stations, once.
  for (const i of [0,-1]) {
    if (i===0?from:to<length) continue;
    const key=w.points.at(i).join(),p=points.at(i),joint=joints.get(key);
    if (joint) {
      joint[0]=p[0]=(joint[0]+p[0])/2;
      joint[1]=p[1]=(joint[1]+p[1])/2;
    } else joints.set(key,p);
  }
  const out=[...slice(w.points,0,from).slice(0,-1),...tidy(points,.022),...slice(w.points,to,length).slice(1)];
  if (from) out[0]=w.points[0];
  if (to<length) out[out.length-1]=w.points.at(-1);
  return out;
}

export function fitTurnWalk(l,paths,outline,im) {
  const near=paths.filter(w=>project(w.points,l.x,l.z)?.distance<10);
  if (!near.length) return null;
  fitBypass(l,near,outline,im);
  const rows=sections(l,outline);
  for (const row of rows) Object.assign(row,match(row,near,outline));
  const left=arm(rows.toReversed(),-1,im),right=arm(rows,1,im);
  if (!left.length && !right.length || (left[0] ?? right[0]).q.distance>2.5) return null;
  const byPath=new Map();
  for (const run of [left,right]) for (const row of run) {
    if (!row.s && run===right && left.length) continue;
    const t=Math.min(1,(run.length-1-Math.abs(row.s))/Math.min(SHIFT,run.length-7));
    row.weight=t*t*(3-2*t);
    if (!byPath.has(row.w)) byPath.set(row.w,[]);
    byPath.get(row.w).push(row);
  }
  const joints=new Map(),plans=[];
  for (const [w,list] of byPath) {
    const points=fit(w,list,joints);
    if (!points) return null;
    plans.push({w,points});
  }
  for (const {w,points} of plans) w.points=points;
  // The fitted run may move a shared endpoint. Carry the unfitted fork
  // with it, blending into its original route over the first few metres.
  for (const w of near) if (!byPath.has(w)) {
    const a=joints.get(w.points[0].join()),b=joints.get(w.points.at(-1).join());
    if (!a && !b) continue;
    const length=lengthOf(w.points),reach=Math.min(6,length*.45);
    if (reach<.5) continue;
    const start=a?reach:0,end=b?length-reach:length;
    const mid=slice(w.points,start,end);
    if (a && outline.enter(a,mid[0]) || b && outline.enter(b,mid.at(-1))) continue;
    if (a && slice(w.points,0,start).some(p=>project([w.points[0],mid[0]],...p)?.distance>.4) ||
        b && slice(w.points,end,length).some(p=>project([w.points.at(-1),mid.at(-1)],...p)?.distance>.4)) continue;
    w.points=[...(a?[a]:[]),...mid,...(b?[b]:[])];
  }
  const front=[],back=[];
  for (const {s,at,w} of rows) {
    if (s<(left.length?-7:-3) || s>(right.length?7:3)) continue;
    const taper=Math.max(0,(Math.abs(s)-3)/4);
    front.push(at(-.5));
    back.push(at(3.25+((w?.half ?? 1.4)*2-3.25)*taper));
  }
  return polygonRegion([{outer:[...front,...back.reverse()]}]);
}
