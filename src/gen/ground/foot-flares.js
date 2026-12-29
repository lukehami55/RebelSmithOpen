// Where the walks of a campus or a park meet, the corners are poured round, so that feet and the snow plough do not cut them.
import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,project} from '../../core/line.js';
import * as clip from './clip.js';

const BROAD=1.3,TURN=2.6,MOST=14,LEAST=.12,OVER=.15,AHEAD=4,SHORT=.8,NEAR=1.2;
const boundsOf=line=>{const b=[Infinity,Infinity,-Infinity,-Infinity];for (const [x,z] of line) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}return b;};
/** The ways out of a line at a station: {a: heading, x,z: unit, half, long}. */
function arms(l,s,add) {
  const here=pointAt(l.points,s);
  for (const [long,to] of [[l.long-s,s+AHEAD],[s,s-AHEAD]]) {
    if (long<.8) continue;
    const p=pointAt(l.points,Math.max(0,Math.min(l.long,to))),x=p.x-here.x,z=p.z-here.z,d=Math.hypot(x,z);
    if (d>.5) add({a:Math.atan2(z,x),x:x/d,z:z/d,half:l.half,long});
  }
}
/** Where two lines meet or cross, a step short or over at the ends allowed: each(x,z,station on a,station on b). */
function meet(a,b,each) {
  const p=a.points,q=b.points;
  for (let i=1,s=0;i<p.length;i++) {
    const [ax,az]=p[i-1],dx=p[i][0]-ax,dz=p[i][1]-az,l=Math.hypot(dx,dz);
    if (l>1e-6 && Math.min(ax,p[i][0])<=b.box[2]+SHORT && Math.max(ax,p[i][0])>=b.box[0]-SHORT && Math.min(az,p[i][1])<=b.box[3]+SHORT && Math.max(az,p[i][1])>=b.box[1]-SHORT) for (let j=1,t=0;j<q.length;j++) {
      const [bx,bz]=q[j-1],ex=q[j][0]-bx,ez=q[j][1]-bz,m=Math.hypot(ex,ez),cross=(dx*ez-dz*ex)/(l*m || 1);
      if (Math.abs(cross)>.17) {
        const u=((bx-ax)*ez-(bz-az)*ex)/m/cross,v=((bx-ax)*dz-(bz-az)*dx)/l/cross;
        if (u>=-SHORT && u<=l+SHORT && v>=-SHORT && v<=m+SHORT) {const w=Math.max(0,Math.min(l,u));each(ax+dx/l*w,az+dz/l*w,s+w,t+Math.max(0,Math.min(m,v)));}
      }
      t+=m;
    }
    s+=l;
  }
}
/** The web between two ways a then b, b the next one round: between their edges and the round that touches both; null where they are all but in line. */
function web([x,z],a,b) {
  const sin=a.x*b.z-a.z*b.x,cos=a.x*b.x+a.z*b.z;
  if (sin<.17) return null;
  // How far out along either the edges cross, and the round touches.
  // The tip of a lawn between two ways that part slowly is poured much tighter than a square corner: a wide round would fill it for metres.
  const R=cos>0?Math.max(.5,TURN*sin*sin):TURN,edge=(m,n)=>(n+m*cos)/sin,ca=edge(a.half,b.half),ta=edge(a.half+R,b.half+R),tb=edge(b.half+R,a.half+R);
  if (ta>a.long || tb>b.long || ta<=ca) return null;
  const at=(d,s,o)=>[x+d.x*s-d.z*o,z+d.z*s+d.x*o],corner=at(a,ca,a.half),mid=at(a,ta,a.half+R),one=at(a,ta,a.half),two=at(b,tb,-b.half),out=[];
  const from=Math.atan2(one[1]-mid[1],one[0]-mid[0]);let turn=Math.atan2(two[1]-mid[1],two[0]-mid[0])-from;
  if (turn>Math.PI) turn-=2*Math.PI;else if (turn<-Math.PI) turn+=2*Math.PI;
  const n=Math.max(2,Math.ceil(Math.abs(turn)/.3));
  for (let i=0;i<=n;i++) out.push([mid[0]+Math.cos(from+turn*i/n)*R,mid[1]+Math.sin(from+turn*i/n)*R]);
  let area=0;
  out.push(corner);
  for (let i=0,j=out.length-1;i<out.length;j=i++) area+=out[j][0]*out[i][1]-out[i][0]*out[j][1];
  area=Math.abs(area)/2;
  if (area<LEAST || area>MOST) return null;
  // Laid a little over the walks, so no crack is left between.
  const [cx,cz]=[(one[0]+two[0]+corner[0])/3,(one[1]+two[1]+corner[1])/3],reach=(p,by)=>{const dx=p[0]-cx,dz=p[1]-cz,l=Math.hypot(dx,dz) || 1;return [p[0]+dx/l*by,p[1]+dz/l*by];};
  out[0]=reach(one,OVER);out[n]=reach(two,OVER);out[n+1]=reach(corner,OVER);
  return clip.polygonRegion([{outer:out}]);
}
/** The strip of a walk. A broad one that runs out into a narrower one ends there straight, not in a round tongue half its width beyond it. */
export function walkStrip(l,lines) {
  if (!l.whole || l.crossing || l.half<=BROAD) return clip.corridor(l.points,l.half,{cap:'round'});
  const ends=[l.points[0],l.points.at(-1)].map((p,i)=>{
    const [x,z]=p,q=l.whole.at(-i);
    const blunt=q && Math.hypot(x-q[0],z-q[1])<.05 && !lines.some(o=>o.whole!==l.whole && o.half>=l.half*.8 && (!o.path?.box || overlaps(o.path.box,[x,z,x,z],o.half+1)) && (project(o.points,x,z)?.distance ?? Infinity)<o.half);
    return clip.circle(x,z,blunt?1:l.half,20);
  });
  return clip.union(clip.corridor(l.points,l.half,{cap:'butt'}),...ends);
}
/** What the corners add: small webs between walks laid by the picture (streetscape/walk-widths.js), where they meet. */
export function flares(lines,box=null) {
  const own=lines.filter(l=>l.whole && !l.crossing && l.half>=1.1 && (!box || !l.path?.box || overlaps(l.path.box,box,8))).map(l=>({points:l.points,half:l.half,long:lengthOf(l.points),box:boundsOf(l.points)})),spots=[],out=[];
  own.forEach((a,i)=>{for (let j=i+1;j<own.length;j++) if (overlaps(a.box,own[j].box,SHORT)) meet(a,own[j],(x,z,s,t)=>{
    if (box && (x<box[0]-12 || x>box[2]+12 || z<box[1]-12 || z>box[3]+12)) return;
    let at=spots.find(q=>Math.abs(q.x-x)<NEAR && Math.abs(q.z-z)<NEAR);
    if (!at) spots.push(at={x,z,ways:new Map()});
    if (!at.ways.has(a)) at.ways.set(a,s);
    if (!at.ways.has(own[j])) at.ways.set(own[j],t);
  });});
  for (const {x,z,ways} of spots) {
    const all=[];
    for (const [l,s] of ways) arms(l,s,w=>all.push(w));
    all.sort((a,b)=>a.a-b.a);
    all.forEach((w,i)=>{const got=web([x,z],w,all[(i+1)%all.length]);if (got) out.push(got);});
  }
  return out;
}
