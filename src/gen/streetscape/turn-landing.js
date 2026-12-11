// A shared trail often changes to concrete across the outside of a slip turn.
// Read sections along the actual kerb. A trail may be split at the crossing,
// end there, or run under the flare where the planned road widened.
import {polygonRegion} from '../ground/clip.js';
import {project} from '../../core/line.js';
import {fitTurnWalk} from './turn-walk.js';

const RUN=8,DEPTH=3.2;
const trail=w=>!w.crossing && w.kind==='path' && w.half>=.9 && w.half<=2 &&
  !/gravel|dirt|unpaved|ground|wood|boards|metal_grid|composite|sand|grass|earth|mud/.test(w.path?.surface);

// Where a trail runs across a side street, the two ramps share a single
// corner. Take its back edge from the trail and run the other edges under
// the streets so the actual kerb radius trims the concrete.
export function cornerLanding(a,b,walks,outline,width) {
  if (a.line.edge?.link || b.line.edge?.link || Math.abs(a.ux*b.ux+a.uz*b.uz)>.35) return null;
  for (const w of walks) {
    if (!trail(w)) continue;
    const q=project(w.points,b.x,b.z);
    if (!q || q.distance>5 || Math.abs(q.dx*b.ux+q.dz*b.uz)>.3) continue;
    const sign=Math.sign(q.dx*a.ux+q.dz*a.uz),tx=q.dx*sign,tz=q.dz*sign;
    const side=Math.sign(tz*b.ux-tx*b.uz),nx=tz*side,nz=-tx*side;
    const depth=(q.x-b.x)*nx+(q.z-b.z)*nz;
    const run=(b.x-a.x)*tx+(b.z-a.z)*tz;
    if (depth<-.3 || run<1 || run>RUN) continue;
    const at=(s,d)=>[b.x+tx*s+nx*d,b.z+tz*s+nz*d];
    const back=Math.max(DEPTH,depth+w.half+.1);
    const kerb=outline.enter(at(0,back-.2),at(-run-2,back-.2));
    if (!kerb || Math.hypot(kerb.x-a.x,kerb.z-a.z)>width || kerb.tz*tx-kerb.tx*tz<.7) continue;
    const start=(kerb.x-b.x)*tx+(kerb.z-b.z)*tz-.6,end=2*width;
    const far=project(w.points,...at(end,depth));
    if (!far || far.distance>.5 || outline.enter(at(0,.05),at(0,back)) ||
        outline.enter(at(0,back-.2),at(end,back-.2))) continue;
    // Keep the whole ramp beside the kerb. Outside the landing splay the
    // two exposed shoulders back to the actual trail rather than ending
    // a wider rectangular pad square across the verge.
    const finish=(far.x-b.x)*nx+(far.z-b.z)*nz;
    const toe=Math.max(-.6,finish-w.half),heel=Math.min(back,finish+w.half);
    if (toe>=heel) continue;
    return polygonRegion([{outer:[at(start,-.6),at(end-1,-.6),at(end,toe),
      at(end,heel),at(end-1,back),at(start,back)]}]);
  }
  return null;
}

export function turnLanding(l,walks,outline,width,im) {
  const {x,z,ux,uz}=l;
  const hit=outline.enter([x+ux,z+uz],[x-ux,z-uz]);
  if (!hit || Math.hypot(hit.x-x,hit.z-z)>.1) return null;
  const [tx,tz]=outline.along(x,z,hit.tx,hit.tz);
  if (ux*tz-uz*tx<.8) return null;
  if (im?.ndvi && im.color) {
    const landing=fitTurnWalk(l,walks.filter(trail),outline,im);
    if (landing) return landing;
  }
  const at=(s,d)=>[x+s*tx+d*tz,z+s*tz-d*tx];
  const segments=[];
  for (const w of walks) {
    if (!trail(w)) continue;
    for (let i=1;i<w.points.length;i++) {
      const [ax,az]=w.points[i-1],[bx,bz]=w.points[i];
      const dx=bx-ax,dz=bz-az,span=dx*tx+dz*tz,start=(ax-x)*tx+(az-z)*tz;
      const lo=Math.min(start,start+span)-.2,hi=Math.max(start,start+span)+.2;
      if (lo>RUN || hi< -RUN || Math.abs(span)<.01) continue;
      const cos=Math.abs(span)/Math.hypot(dx,dz);
      if (cos<.65) continue;
      const slope=(dx*tz-dz*tx)/span,depth=(ax-x)*tz-(az-z)*tx-start*slope;
      segments.push({lo,hi,depth,slope,half:w.half/cos+.12});
    }
  }
  if (!segments.length) return null;
  // Intersect the trail with this section, allowing a small survey error
  // at a shared node. Look for a longitudinal run, never the crossing way.
  function section(s,end=null) {
    const kerb=outline.enter(at(s,7),at(s,-5));
    if (!kerb || kerb.tx*tx+kerb.tz*tz<.7) return null;
    const k=(kerb.x-x)*tz-(kerb.z-z)*tx;
    if (!s && Math.abs(k)>.1) return null;
    let best=end && {...end,s,k};
    if (!end) for (const {lo,hi,depth,slope,half} of segments) {
      if (s<lo || s>hi) continue;
      const d=depth+s*slope-k;
      if (d< -2.2 || d>4.5 || best && Math.abs(d-DEPTH/2)>=Math.abs(best.d-DEPTH/2)) continue;
      best={s,k,d,half};
    }
    if (best && outline.enter(at(s,k+.05),at(s,k+Math.max(DEPTH,best.d+best.half)))) return null;
    return best;
  }

  const middle=section(0);
  if (!middle) return null;
  function side(sign) {
    const rows=[];
    let prev=middle;
    for (let i=1;i<=RUN;i++) {
      const row=section(sign*i);
      if (!row || Math.abs(row.k-prev.k)>1 || Math.abs(row.d-prev.d)>1.25) break;
      rows.push(row);
      prev=row;
    }
    // A buried trail is evidence only where it emerges on the same verge.
    return rows.length>=5 && prev.d>=.65?rows:[];
  }
  const left=side(-1),right=side(1);
  if (!left.length && !right.length || middle.d<0 && (!left.length || !right.length)) return null;
  // A terminal trail gets a square end just beyond the crossing, not a
  // second branch. Leave the planting strip beside a detached trail.
  const rows=[...left.reverse(),middle,...right];
  if (!left.length || !right.length) {
    const sign=left.length?1:-1;
    for (let i=1;i<=3;i++) {
      const row=section(sign*i,middle);
      if (!row || Math.abs(row.k)>i*.7) return null;
      if (sign<0) rows.unshift(row);else rows.push(row);
    }
  }
  const front=[],back=[];
  // Decide for the whole slab. A verge pinching down to a metre at the
  // joint leaves grass wedges if each section is tapered independently.
  const gaps=rows.map(r=>r.d-r.half);
  const attached=Math.min(...gaps)<=1.05 && Math.max(...gaps)<=2.1;
  for (const {s,k,d,half} of rows) {
    // Ease the last few metres back to the trail's own width at the joint.
    const taper=Math.max(0,(Math.abs(s)-4)/(RUN-4));
    const verge=d-half-.45*(1-taper);
    front.push(at(s,k+(attached || verge<=0?-.25:verge)));
    back.push(at(s,k+Math.max(DEPTH-.8*taper,d+half)));
  }
  const h=width/2,reach=Math.max(1.5,middle.d);
  return polygonRegion([{outer:[...front,...back.reverse()]},
    {outer:[at(-h,-.3),at(h,-.3),at(h,reach),at(-h,reach)]}]);
}
