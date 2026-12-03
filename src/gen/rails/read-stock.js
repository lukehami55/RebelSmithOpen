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
function yardTrack(p,near,inYard) {
  let left=0,right=0,explicit=false;
  const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
  for (const r of near) {
    if (p.x<r.box[0]-24 || p.x>r.box[2]+24 || p.z<r.box[1]-24 || p.z>r.box[3]+24) continue;
    const q=project(r.points,p.x,p.z);
    if (Math.abs(dx*q.dx+dz*q.dz)<.978) continue;
    if (q.distance<1.65) {
      if (r.bridge || r.tunnel || r.disused || r.construction || /main|branch|high.speed|passenger/.test(r.usage || r.streetTags?.usage || r.raw?.usage || '')) return false;
      if (/^(yard|siding|spur)$/.test(service(r))) explicit=true;
      else if (r.name) return false;
    } else if (q.distance>=3.5 && q.distance<18) {
      if ((q.x-p.x)*dz-(q.z-p.z)*dx>0) left++;else right++;
    }
  }
  return explicit || left>0 && right>0 && left+right>=(inYard?3:5);
}
const delta=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
function roofSample(im,p) {
  const dx=Math.cos(p.yaw),dz=-Math.sin(p.yaw),get=t=>im.color(p.x+dx*t,p.z+dz*t);
  const a=get(-.74),b=get(.74),c=get(0),l=get(-2.13),r=get(2.13);
  if (!a || !b || !c || !l || !r || (im.ndvi?.(p.x,p.z) ?? 0)>.25) return null;
  // A broad roof is alike across both rails and separates on BOTH sides from the ballast.
  if (delta(a,b)>59 || delta(a,c)>61 || delta(b,c)>61 || Math.min(delta(a,l),delta(b,r))<21 ||
      delta(a,l)+delta(b,r)<66) return null;
  return c;
}
export function readStock(tile,tracks) {
  if (!tile.imagery) return [];
  const near=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,tile.bounds,59) && !/tram|light|subway|narrow|abandoned/.test(r.kind));
  if (!near.some(r=>service(r)) && near.length<4) return [];
  const yards=sitesOf(tile,'railyard').filter(q=>q.outer);
  const paths=(tile.vectors.paths ?? []).filter(q=>!q.bridge && !q.tunnel && overlaps(q.box,tile.bounds,30));
  const through=yards.filter(q=>q.outer && /run.?through|main.?line|passenger/i.test(q.name));
  const stops=sitesOf(tile,'platform').filter(q=>q.cls!=='bus_stop' && q.raw?.bus!=='yes' && q.raw?.highway!=='bus_stop');
  const out=[];
  for (const track of tracks) {
    const {list}=track;
    if (list.length<3 || !overlaps(track.box,tile.bounds,32) || /tram|light|narrow/.test(track.kind)) continue;
    // Anchor body slots to world coordinates, independent of the extent of the loaded polyline.
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (a.cross || a.street || a.bridge) continue;
      const alongX=Math.abs(a.dx)>Math.abs(a.dz),u=alongX?a.x:a.z,v=alongX?b.x:b.z;
      const tangent=alongX?a.dx:a.dz,pitch=19.4* Math.abs(tangent);
      // Quantise the projected pitch by heading band to keep curved-track slots stable.
      const gap=Math.max(14,Math.round(pitch/2)*2),lo=Math.min(u,v),hi=Math.max(u,v);
      const axis=Math.ceil((lo-.00001)/gap)*gap;
      if (axis>=hi-.00001 || hi-lo<.001) continue;
      const s=a.s+(b.s-a.s)*(axis-u)/(v-u),p=onTrack(list,s);
      if (p.x<tile.bounds[0]-32 || p.x>=tile.bounds[2]+32 || p.z<tile.bounds[1]-32 || p.z>=tile.bounds[3]+32 || s<11 || s>list.at(-1).s-11) continue;
      const probes=[-9,-6,-3,0,3,6,9].map(d=>onTrack(list,s+d));
      if (probes.some(q=>q.blocked)) continue;
      const roofs=probes.map(q=>roofSample(tile.imagery,q)),seen=roofs.slice(1,-1).filter(Boolean);
      if (seen.length<4 || !roofs[1] || !roofs[5]) continue;
      const c=[0,1,2].map(k=>seen.map(v=>v[k]).sort((a,b)=>a-b)[seen.length>>1]);
      if (seen.filter(v=>delta(v,c)<48).length<4) continue;
      if (!yardTrack(p,near,yards.some(q=>insideShape(p.x,p.z,q))) || through.some(q=>insideShape(p.x,p.z,q)) ||
        stops.some(q=>overlaps(q.box,[p.x,p.z,p.x,p.z],q.point?55:10))) continue;
      let length=roofs[0] && roofs[6]?18.9:roofs[0] || roofs[6]?17.6:15.3;
      if (length>18 && c.every(v=>v>140) && [-12.2,12.2].every(d=>{
        const q=onTrack(list,s+d),v=roofSample(tile.imagery,q);return !q.blocked && v && delta(v,c)<35;
      })) length=25.3;
      const begin=s-length/2-1,end=s+length/2+1;
      if (begin<0 || end>list.at(-1).s || list.slice(floorIndex(list,begin),floorIndex(list,end)+2).some(q=>q.cross || q.street || q.bridge)) continue;
      const ends=[onTrack(list,begin),onTrack(list,end)].map(q=>[q.x,q.z]);
      const footCross=paths.some(q=>{
        if (!overlaps(q.box,[p.x-length*.55,p.z-length*.55,p.x+length*.55,p.z+length*.55])) return false;
        for (let d=begin;d<=end;d+=1.8) {const k=onTrack(list,d);if (project(q.points,k.x,k.z).distance<2) return true;}
        return false;
      });
      if (footCross || (tile.vectors.crossings ?? []).some(q=>q.point && segmentDistance(...q.point,...ends)<3)) continue;
      out.push({...p,colour:colourClass(c),c,length,track,confidence:seen.length/5});
    }
  }
  return out;
}
