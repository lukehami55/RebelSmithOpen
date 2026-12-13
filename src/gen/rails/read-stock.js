// The actual smoothed track supplies gauge, tangent, elevation and road crossing extents.
import {insideShape,segmentDistance} from '../recreation/geometry.js';
import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import {colourClass} from '../recreation/palette.js';
import {HEAD} from './plan.js';

const floorIndex=(list,s)=>{
  let lo=0,hi=list.length-1;
  while (hi-lo>1) {const m=(lo+hi)>>1;if (list[m].s<=s) lo=m;else hi=m;}
  return lo;
};
export function onTrack(list,s) {
  const i=floorIndex(list,s),a=list[i],b=list[i+1],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s || 1)));
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,dx=b.x-a.x,dz=b.z-a.z;
  return {x,z,y:a.y+(b.y-a.y)*t+HEAD,yaw:Math.atan2(dx,dz),s,blocked:a.bridge || b.bridge || a.street || b.street || a.cross>.01 || b.cross>.01};
}
const service=r=>r.service || r.streetTags?.service || r.raw?.service || '';
// Index only the local line segments. A yard has many overlapping way bounding
// boxes, and projecting each car onto every complete polyline dominated cold tiles.
function yardIndex(rails,bounds) {
  const step=32,w=bounds[0]-64,n=bounds[1]-64,cols=Math.ceil((bounds[2]-w+64)/step),rows=Math.ceil((bounds[3]-n+64)/step);
  const bins=Array.from({length:cols*rows},()=>[]),kind=[],stamp=new Int32Array(rails.length),best=new Float32Array(rails.length);
  const side=new Float32Array(rails.length),near=new Int32Array(rails.length);
  let frame=0;
  for (let id=0;id<rails.length;id++) {
    const r=rails[id],main=r.bridge || r.tunnel || r.disused || r.construction || /main|branch|high.speed|passenger/.test(r.usage || r.streetTags?.usage || r.raw?.usage || '');
    kind[id]=main?-1:/^(yard|siding|spur)$/.test(service(r))?1:r.name?-1:0;
    for (let i=1;i<r.points.length;i++) {
      const [x,z]=r.points[i-1],[a,b]=r.points[i],dx=a-x,dz=b-z,len=Math.hypot(dx,dz);if (len<.1) continue;
      const seg={id,x,z,dx:dx/len,dz:dz/len,len};
      const left=Math.max(0,Math.floor((Math.min(x,a)-18-w)/step)),right=Math.min(cols-1,Math.floor((Math.max(x,a)+18-w)/step));
      const top=Math.max(0,Math.floor((Math.min(z,b)-18-n)/step)),bottom=Math.min(rows-1,Math.floor((Math.max(z,b)+18-n)/step));
      for (let j=top;j<=bottom;j++) for (let k=left;k<=right;k++) bins[j*cols+k].push(seg);
    }
  }
  return (p,yards)=>{
    let count=0,left=0,right=0,explicit=false;frame++;
    const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),bin=bins[Math.floor((p.z-n)/step)*cols+Math.floor((p.x-w)/step)] ?? [];
    for (const s of bin) {
      if (Math.abs(dx*s.dx+dz*s.dz)<.978) continue;
      const t=Math.max(0,Math.min(s.len,(p.x-s.x)*s.dx+(p.z-s.z)*s.dz)),x=s.x+t*s.dx-p.x,z=s.z+t*s.dz-p.z,d=x*x+z*z;
      if (d>=324) continue;
      const id=s.id;
      if (stamp[id]!==frame) {stamp[id]=frame;near[count++]=id;}
      else if (best[id]<=d) continue;
      best[id]=d;side[id]=x*dz-z*dx;
    }
    for (let i=0;i<count;i++) {
      const id=near[i];
      if (best[id]<2.7225) {if (kind[id]===-1) return false;if (kind[id]===1) explicit=true;}
      else if (best[id]>=12.25) {if (side[id]>0) left++;else right++;}
    }
    return explicit || left>0 && right>0 && left+right>=(yards.some(q=>insideShape(p.x,p.z,q))?3:5);
  };
}
const delta=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
// Registration of aerial roofs can differ from the rail centre by a metre. Test
// a single lateral offset for an entire body, rather than chasing each bright pixel.
const pixels=Array.from({length:5},()=>[0,0,0]);
function roofSample(im,p,offset,broad=false) {
  const dx=p.nx ?? Math.cos(p.yaw),dz=p.nz ?? -Math.sin(p.yaw),x=p.x+dx*offset,z=p.z+dz*offset;
  const c=im.color(x,z,pixels[0]);
  if (!c) return null;
  const a=im.color(x-dx*.82,z-dz*.82,pixels[1]),b=im.color(x+dx*.82,z+dz*.82,pixels[2]);
  if (!a || !b) return null;
  const inner=delta(a,b);if (inner>68) return null;
  const l=im.color(x-dx*2.22,z-dz*2.22,pixels[3]),r=im.color(x+dx*2.22,z+dz*2.22,pixels[4]);
  if (!l || !r) return null;
  const dl=delta(a,l),dr=delta(b,r);
  if (Math.min(dl,dr)<12 || dl+dr<50 || dl+dr<inner*1.45) return null;
  if (broad) {
    // Two bright railheads can trace the same long stripe through bare ballast.
    // A body must also differ from the bed beyond those rails on BOTH sides.
    const f=im.color(x-dx*3.15,z-dz*3.15,pixels[3]),g=im.color(x+dx*3.15,z+dz*3.15,pixels[4]);
    if (!f || !g) return null;
    const dist=v=>{
      const lum=((c[0]-v[0])+2*(c[1]-v[1])+(c[2]-v[2]))*.25;
      return Math.abs(lum)+.42*Math.abs((c[0]-c[2])-(v[0]-v[2]));
    };
    const ls=dist(f),rs=dist(g);
    if (Math.min(ls,rs)<19 || Math.max(ls,rs)<38 || ls+rs<79) return null;
  }
  return [c[0],c[1],c[2]];
}
function strip(im,list,s) {
  const points=[];
  for (let d=-7.2;d<7.3;d+=2.4) {
    const q=onTrack(list,s+d);
    if (q.blocked) return null;
    q.nx=Math.cos(q.yaw);q.nz=-Math.sin(q.yaw);points.push(q);
  }
  let best=null;
  for (const offset of [0,-1.3,1.3]) {
    const hits=[];
    // A losing offset cannot change the selected colour or the confidence.
    // Still finish every possible winner so the median uses all its hits.
    let misses=points.length-Math.max(3,(best?.score ?? 0)+1);
    for (const q of points) {
      const c=roofSample(im,q,offset,true);
      if (c) hits.push(c);
      else if (--misses<0) break;
    }
    if (misses<0) continue;
    hits.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
    const c=hits[hits.length>>1];
    let score=0;for (const v of hits) if (delta(v,c)<54) score++;
    if (!best || score>best.score) best={c,score};
    if (score>=6) break;
  }
  return best;
}
// Distances between roof ends, including a change in the colour of touching
// cars, distinguish a string of short hoppers from long autoracks.
function cutPitch(im,list,s) {
  const gaps=[],ends=[];let prev=null,start=null;
  for (let d=-56;d<=56;d+=2) {
    const t=s+d;if (t<0 || t>list.at(-1).s) continue;
    const p=onTrack(list,t),c=roofSample(im,p,0);
    if (prev && (!c || delta(c,prev)>67) && (start==null || t-start>=8)) ends.push(t);
    if (c && (!prev || delta(c,prev)>67)) start=t;
    prev=c;
  }
  for (let i=1;i<ends.length;i++) {const gap=ends[i]-ends[i-1];if (gap>=14 && gap<=28) gaps.push(gap);}
  if (gaps.length<2) return 20;
  const median=gaps.sort((a,b)=>a-b)[gaps.length>>1];
  if (gaps.filter(g=>Math.abs(g-median)<=3).length<2) return 20;
  return median>=24?25.55:median<=16?15.55:median<=18?18.05:20;
}
export function readStock(tile,tracks) {
  if (!tile.imagery) return [];
  const near=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,tile.bounds,59) && !/tram|light|subway|narrow|abandoned/.test(r.kind));
  if (!near.some(r=>service(r)) && near.length<4) return [];
  const yards=sitesOf(tile,'railyard').filter(q=>q.outer);
  const paths=(tile.vectors.paths ?? []).filter(q=>!q.bridge && !q.tunnel && overlaps(q.box,tile.bounds,30));
  const through=yards.filter(q=>q.outer && /run.?through|main.?line|passenger/i.test(q.name));
  const stops=sitesOf(tile,'platform').filter(q=>q.cls!=='bus_stop' && q.raw?.bus!=='yes' && q.raw?.highway!=='bus_stop');
  const crossings=(tile.vectors.crossings ?? []).filter(q=>q.point);
  const out=[],yardTrack=yardIndex(near,tile.bounds);
  for (const track of tracks) {
    const {list}=track,slots=[],pitches=new Map();
    if (list.length<3 || !overlaps(track.box,tile.bounds,32) || /tram|light|narrow/.test(track.kind)) continue;
    // Anchor body slots to world coordinates, independent of the extent of the loaded polyline.
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (a.cross || a.street || a.bridge) continue;
      const alongX=Math.abs(a.dx)>Math.abs(a.dz),u=alongX?a.x:a.z,v=alongX?b.x:b.z;
      if (Math.max(a.x,b.x)<tile.bounds[0]-32 || Math.min(a.x,b.x)>tile.bounds[2]+32 ||
        Math.max(a.z,b.z)<tile.bounds[1]-32 || Math.min(a.z,b.z)>tile.bounds[3]+32) continue;
      const tangent=alongX?a.dx:a.dz,block=Math.floor((u+v)/256),centre=(block+.5)*128;
      if (!pitches.has(block)) pitches.set(block,cutPitch(tile.imagery,list,a.s+(centre-u)/tangent));
      const pitch=pitches.get(block)*Math.abs(tangent);
      // Quantise the projected pitch by heading band to keep curved-track slots stable.
      const gap=Math.max(10,Math.round(pitch*4)/4),lo=Math.min(u,v),hi=Math.max(u,v);
      const axis=Math.ceil((lo-.00001)/gap)*gap;
      if (axis>=hi-.00001 || hi-lo<.001) continue;
      const s=a.s+(b.s-a.s)*(axis-u)/(v-u),p=onTrack(list,s);
      if (p.x<tile.bounds[0]-32 || p.x>=tile.bounds[2]+32 || p.z<tile.bounds[1]-32 || p.z>=tile.bounds[3]+32 || s<11 || s>list.at(-1).s-11) continue;
      if (!yardTrack(p,yards) || through.some(q=>insideShape(p.x,p.z,q)) ||
        stops.some(q=>overlaps(q.box,[p.x,p.z,p.x,p.z],q.point?55:10))) continue;
      const length=gap/Math.abs(tangent)-.24;
      const begin=s-length/2-1,end=s+length/2+1;
      if (begin<0 || end>list.at(-1).s) continue;
      let blocked=false;
      for(let j=floorIndex(list,begin),last=floorIndex(list,end)+1;j<=last;j++) {
        const q=list[j];
        if (q.cross || q.street || q.bridge) {blocked=true;break;}
      }
      if (blocked) continue;
      if (crossings.length) {
        const a=onTrack(list,begin),b=onTrack(list,end),u=[a.x,a.z],v=[b.x,b.z];
        if (crossings.some(q=>segmentDistance(...q.point,u,v)<3)) continue;
      }
      const footCross=paths.length && paths.some(q=>{
        if (!overlaps(q.box,[p.x-length*.55,p.z-length*.55,p.x+length*.55,p.z+length*.55])) return false;
        for (let d=begin;d<=end;d+=1.8) {const k=onTrack(list,d);if (project(q.points,k.x,k.z).distance<2) return true;}
        return false;
      });
      if (footCross) continue;
      const hit=strip(tile.imagery,list,s);
      const c=hit?.c ?? tile.imagery.color(p.x,p.z);
      if (!c) continue;
      slots.push({...p,colour:colourClass(c),c,length,track,score:hit?.score ?? 0,confidence:(hit?.score ?? 0)/7});
    }
    for (let i=0;i<slots.length;i++) {
      const p=slots[i];
      const left=slots[i-1],right=slots[i+1],coupled=left && right && p.s-left.s<(p.length+left.length)*.56+1 && right.s-p.s<(p.length+right.length)*.56+1;
      if (p.score>=5 || coupled && (left.score+right.score>=10 || p.score>=3 && left.score+right.score>=7)) out.push(p);
    }
  }
  return out;
}
