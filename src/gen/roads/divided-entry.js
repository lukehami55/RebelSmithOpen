// At a divided intersection both carriageways can end at the very same
// routing node. A pair of short links leading to the slip forks then looks
// like a V. Fit a single cross-section through the forks before fitting the
// slip lanes themselves. Only a continuous narrow bright divider between
// paved lanes can replace the map's wide gap.
import {lengthOf,pointAt,samples,slice} from '../../core/line.js';
import {extent} from '../../data/geography.js';

const single=e=>e.oneway && !e.link && !e.freeway && !e.roundabout && !e.bridge && !e.tunnel &&
  e.rank>=5 && e.lanes?.[0]===1 && !e.lanes[1] && !e.width && !e.turns && !e.facts?.placement &&
  !e.facts?.hpms?.median && e.laneSpec?.length===2 && e.laneSpec[0].kind==='lane' && e.laneSpec[1].kind==='shoulder';

function arm(q) {
  const {edge:e,out}=q,fork=out?e.b:e.a;
  if (e.length<18 || e.length>68 || fork.edges.length!==3) return null;
  const link=fork.edges.find(p=>p.edge.link && p.out!==out);
  const next=fork.edges.find(p=>p.out===out && p.edge.name===e.name && single(p.edge))?.edge;
  if (!link || !next || next.length<45 || next.length>220) return null;
  return {e,next,out,fork,link:link.edge};
}

const away=(a,s)=>pointAt(a.next.points,a.out?s:a.next.length-s);
const median=v=>v.sort((a,b)=>a-b)[v.length>>1];

// A separate right turn leaves a single shared approach. Look for both a
// longitudinal shaft and a short left branch, well behind the stop bar.
// Sample relative to the incoming lane, in the frame pointing away from it.
export function sharedArrow(imagery,at,middle,start,end) {
  if (!imagery?.color) return null;
  const rgb=[],rows=[];
  for (let d=start;d<=end;d+=.5) {
    const p=at(d),values=[];
    for (let i=-6;i<=6;i++) {
      const r=middle+i*.25,c=imagery.color(p.x-p.dz*r,p.z+p.dx*r,rgb);
      values.push(c?(c[0]+c[1]+c[2])/3:NaN);
    }
    // At the head of the arrow over half the section can be white.
    const floor=values.slice().sort((a,b)=>a-b)[3];
    const bright=values.map(v=>v>Math.max(155,floor+19));
    rows.push({d,bright,base:floor});
  }
  for (let i=0;i+5<rows.length;i++) for (let j=2;j<=7;j++) {
    const window=rows.slice(i,i+6);
    if (window.some(r=>!(r.base>50))) continue;
    const shaft=window.filter(r=>r.bright[j]).length;
    const branch=window.slice(3).some(r=>r.bright[j+3] && r.bright[j+4] && !r.bright[12]);
    if (shaft>=5 && branch && !window[1].bright[j+4] && !window[0].bright[j+4]) return window.find(r=>r.bright[j]).d;
  }
  return null;
}

// Vote across independent sections. A single arrow, car or crossing cannot
// determine either the axis or the material of a separator.
export function dividerOffset(colour,at) {
  const offsets=[],rgb=[];
  for (let s=24;s<=68;s+=2) {
    const lum=[];
    for (let j=-12;j<=12;j++) {
      const p=at(s,j*.25),c=colour(p[0],p[1],rgb);
      lum.push(c?(c[0]+c[1]+c[2])/3:NaN);
    }
    let best=10,offset=null;
    for (let k=9;k<=15;k++) {
      const base=Math.max(lum[k-7],lum[k+7]);
      if (!(Math.min(lum[k-7],lum[k+7])>75)) continue;
      const score=(lum[k-2]+lum[k-1]+lum[k]+lum[k+1]+lum[k+2])/5-base;
      if (score>best) {offset=(k-12)*.25;best=score;}
    }
    if (offset!=null) offsets.push(offset);
  }
  if (offsets.length<13) return null;
  const m=median(offsets);
  return offsets.filter(o=>Math.abs(o-m)<=.5).length>=12?m:null;
}

// The routing node sits on the through road. The kerb of a slip starts at
// the outside of the parallel pocket, at the same heading as that kerb.
// Fit in the approach frame. Keep the surveyed crossing and far end intact.
export function slipMouth(main,link,exit,turnCentre=null) {
  if (!link.oneway || link.freeway || link.lanes[0]!==1 || link.width ||
      link.length<28 || link.length>(turnCentre==null?80:105) || link.half>main.half || link.bridge || link.tunnel) return;
  const path=exit?link.points:link.points.toReversed(),reach=Math.min(exit?26:10,link.length*.44);
  const p=pointAt(main.points,exit && turnCentre==null?0:main.length),q=pointAt(path,reach);
  const sign=exit?1:-1,dx=p.dx*sign,dz=p.dz*sign,nx=-p.dz,nz=p.dx;
  const x=p.x+nx*(main.half-link.half),z=p.z+nz*(main.half-link.half);
  const run=(q.x-x)*dx+(q.z-z)*dz,rise=(q.x-x)*nx+(q.z-z)*nz;
  const cos=q.dx*dx+q.dz*dz,sin=q.dx*nx+q.dz*nz;
  if (run<reach*.65 || rise<1 || rise>run*.7 || cos<.45 || sin<.15) return;
  // End handles cannot cross along either axis, even on a tight turn.
  const b=Math.min(run*.34,rise/sin),a=Math.min(run*.52,run-b*cos);
  const points=[],steps=Math.ceil(reach);
  for (let i=0;i<steps;i++) {
    const t=i/steps,u=1-t;
    const f=t*(3*u*u*a+t*(3*u*(run-b*cos)+t*run));
    const g=t*t*(3*u*(rise-b*sin)+t*rise);
    points.push([x+dx*f+nx*g,z+dz*f+nz*g]);
  }
  points.push(...slice(path,reach,link.length));
  points[points.length-1]=path.at(-1);
  const length=lengthOf(points);
  if (Math.abs(link.length-length)>3) return;
  link.points=exit?points:points.reverse();
  if (link.phase) link.phase.scale*=link.length/length;
  link.length=length;
  link.box=extent(link.points);
  if (turnCentre!=null) {
    link.pocket={offset:turnCentre-main.half+link.half,reach:Math.min(reach,18)};
    return;
  }
  const pocket=main.laneSpec[1],width=pocket.to-pocket.from;
  if (exit && width>=2.95) {
    link.pocket={offset:link.half-width/2,reach:Math.min(reach,18)};
    main.pocketCentre=(pocket.to+pocket.from)/2;
  }
}

function fit(a,at,along,half) {
  const side=a.out?1:-1;
  const end=along(away(a,a.next.length)),join=along(away(a,0)),lane=3.65;
  for (const e of [a.e,a.next]) {
    const edge=e===a.e,first=edge?0:join,last=edge?join:end;
    const source=samples(a.out?e.points:e.points.toReversed(),3);
    const pts=source.map(({x,z,s})=>{
      const u=s/e.length,t=first+(last-first)*u;
      const dest=at(t,side*(half+.75));
      const r=edge?0:Math.min(1,Math.max(0,(u-.48)/.52)),w=r*r*(3-2*r);
      return [dest[0]+(x-dest[0])*w,dest[1]+(z-dest[1])*w];
    });
    e.points=a.out?pts:pts.reverse();
    const original=e.length;
    e.length=lengthOf(e.points);
    e.phase.scale*=original/e.length;
    e.box=extent(e.points);
    e.half=half;e.laneWidth=lane;
    e.laneSpec=[{kind:'lane',dir:1,from:-half,to:lane-half},{kind:'shoulder',dir:1,from:lane-half,to:half}];
    e.laneSpec.half=half;
  }
  // A slip entering the outer shoulder is a merge, not a break in
  // the through lane's median edge.
  if (a.out) a.fork.merge=true;
  a.fork.channelised=true;
  slipMouth(a.e,a.link,!a.out);
}

export function fitDividedEntries(nodes,imagery) {
  if (!imagery?.color) return;
  for (const node of nodes.values()) {
    if (node.edges.length<4) continue;
    const legs=node.edges.filter(q=>single(q.edge));
    if (legs.length!==2 || legs[0].out===legs[1].out || !legs[0].edge.name || legs[0].edge.name!==legs[1].edge.name) continue;
    const a=arm(legs[0]),b=arm(legs[1]);
    if (!a || !b || a.fork===b.fork) continue;
    const p=away(a,16),q=away(b,16),vx=(p.x+q.x)*.5-node.x,vz=(p.z+q.z)*.5-node.z,L=Math.hypot(vx,vz);
    if (L<25) continue;
    const dx=vx/L,dz=vz/L,along=p=>(p.x-node.x)*dx+(p.z-node.z)*dz,across=p=>(p.z-node.z)*dx-(p.x-node.x)*dz;
    const gap=(across(p)-across(q))*(a.out?1:-1);
    if (gap<7.4 || gap>11.5 || [a,b].some(t=>[0,25,42].some(s=>{
      const p=away(t,s);
      return (p.dx*dx+p.dz*dz)*(t.out?1:-1)<.97 || Math.abs(across(p)*(t.out?1:-1)-gap/2)>1.45;
    }))) continue;
    const axis=(s,o)=>[node.x+dx*s-dz*o,node.z+dz*s+dx*o];
    const shift=dividerOffset((x,z,c)=>imagery.color(x,z,c),axis);
    if (shift==null) continue;
    const at=(s,o)=>axis(s,o+shift),half=Math.min(3.45,Math.max(2.95,(gap-1.5)/2));
    fit(a,at,along,half);fit(b,at,along,half);
    const length=Math.min(...[a,b].map(t=>along(away(t,t.next.length*.46))));
    node.divider=[at(12.5,0),at(length,0)];
  }
}
