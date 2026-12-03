// Turns a walked way into a driveway: a straight or gently bent strip with a measured width.
import {dist,lengthOf,pointAt,samples} from '../../../core/line.js';

/** Douglas-Peucker. */
export function simplify(points,tolerance) {
  if (points.length<3) return points.slice();
  const [a,b]=[points[0],points.at(-1)],l=dist(a,b) || 1;
  let best=0,at=0;
  for (let i=1;i<points.length-1;i++) {
    const d=dist(a,b)<.01?dist(points[i],a):Math.abs((b[0]-a[0])*(points[i][1]-a[1])-(b[1]-a[1])*(points[i][0]-a[0]))/l;
    if (d>best) {best=d;at=i;}
  }
  if (best<tolerance) return [a,b];
  return [...simplify(points.slice(0,at+1),tolerance),...simplify(points.slice(at),tolerance).slice(1)];
}

/** Paved reach to each side of a point on a line, in metres, up to `max`. */
function reach(read,p,side,max) {
  let gap=0,last=0;
  for (let o=.25;o<=max;o+=.5) {
    if (read(p.x-p.dz*side*o,p.z+p.dx*side*o)>=.5) {last=o+.25;gap=0;} else if ((gap+=.5)>=1) break;
  }
  return last;
}
const quantile=(list,f)=>{const s=list.toSorted((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*f))];};
// Widths drives are poured to: one, one and a half, two and three cars.
const WIDTHS=[2.8,3.3,3.9,4.6,5.2,5.8,6.6,7.6,8.6];
export const snapWidth=w=>WIDTHS.reduce((b,v)=>Math.abs(v-w)<Math.abs(b-w)?v:b,WIDTHS[0]);

/**
 * points run from the house to the street. read(x,z): 0..1 paved.
 * Returns {points,house,street (widths),side offsets} with the line moved to the middle of what is paved.
 */
export function fitStrip(points,read,{widest=8.6}={}) {
  let line=points;
  for (let pass=0;pass<2;pass++) {
    const list=samples(line,1.2).slice(1,-1);
    if (list.length<3) break;
    const left=[],right=[];
    for (const p of list) {left.push(reach(read,p,-1,5));right.push(reach(read,p,1,5));}
    // Where one side runs on into other pavement, trust the narrower readings.
    const move=(quantile(right,.4)-quantile(left,.4))/2;
    if (Math.abs(move)<.15) break;
    const k=Math.max(-2,Math.min(2,move));
    line=line.map((q,i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=dist(a,b) || 1;
      return [q[0]-(b[1]-a[1])/l*k,q[1]+(b[0]-a[0])/l*k];
    });
  }
  const list=samples(line,1).slice(1,-1),total=lengthOf(line);
  const width=(f0,f1)=>{
    const w=[];
    for (const p of list) if (p.s>=total*f0 && p.s<=total*f1) w.push(reach(read,p,-1,5)+reach(read,p,1,5));
    return w.length?quantile(w,.5):0;
  };
  const house=width(0,.45),street=width(.45,.9);
  return {points:line,house:Math.min(widest,house),street:Math.min(widest,street)};
}

/** Share of a strip that looks paved, and of the ground just beside it that does not. */
export function strength(points,width,read) {
  let hit=0,n=0,off=0,m=0;
  for (const p of samples(points,1)) {
    for (const o of [-.3,0,.3]) {n++;hit+=read(p.x-p.dz*o*width,p.z+p.dx*o*width)>=.5?1:0;}
    for (const o of [-1,1]) {m++;off+=read(p.x-p.dz*o*(width/2+1.6),p.z+p.dx*o*(width/2+1.6))<.4?1:0;}
  }
  return {inside:n?hit/n:0,edge:m?off/m:0};
}
export {pointAt};
