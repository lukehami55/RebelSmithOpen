// The mapped link ends on the spine of the receiving road. The swept
// pavement instead joins the outside kerb, tangent to it at both ends.
import {lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {extent} from '../../data/geography.js';
import {isSlip} from './marking-rules.js';
import {laneOffsets} from './offsets.js';

function endFrame(node,exit,half) {
  if (node.edges.length!==3) return null;
  const main=node.edges.filter(({edge:e})=>!e.link && e.oneway && !e.freeway && !e.bridge && !e.tunnel && e.rank>=4);
  const e=main.find(q=>q.out!==exit)?.edge,other=main.find(q=>q.out===exit)?.edge;
  if (!e || !other || e.half<half) return null;
  const p=pointAt(e.points,exit?e.length:0),q=pointAt(other.points,exit?0:other.length);
  if (p.dx*q.dx+p.dz*q.dz<.96) return null;
  const h=e.half-half;
  return {...p,x:p.x-p.dz*h,z:p.z+p.dx*h};
}

// Fit handle lengths to the mapped bend. Keep a convex control polygon
// and reject doglegs, changes of hand and curves that miss the survey.
export function tangentBend(source,p,q) {
  const span=lengthOf(source),x=q.x-p.x,z=q.z-p.z,det=p.dx*q.dz-p.dz*q.dx;
  if (det<.19 || span<18) return null;
  const u=(x*q.dz-z*q.dx)/det,v=(z*p.dx-x*p.dz)/det;
  if (Math.min(u,v)<span*.2 || Math.max(u,v)>span*1.2) return null;
  let a=.56*u,b=.56*v;
  const at=t=>{
    const k=1-t,f=3*t*k*k*a,g=3*t*t*k*b,w=t*t*(3-2*t);
    return [p.x+x*w+p.dx*f-q.dx*g,p.z+z*w+p.dz*f-q.dz*g];
  };
  // Re-project a small fixed number of samples along the curve between fits.
  const targets=Array.from({length:11},(_,i)=>pointAt(source,span*(i+1)/12));
  for (let pass=0;pass<3;pass++) {
    const approx=Array.from({length:33},(_,i)=>at(i/32));
    let aa=.12,ab=0,bb=.12,da=0,db=0;
    for (const s of targets) {
      let j=1;
      const d=i=>(approx[i][0]-s.x)**2+(approx[i][1]-s.z)**2;
      for (let i=2;i<32;i++) if (d(i)<d(j)) j=i;
      const t=j/32,k=1-t,f=3*t*k*k,g=-3*t*t*k,dx=s.x-approx[j][0],dz=s.z-approx[j][1];
      aa+=f*f;bb+=g*g;ab+=f*g*(p.dx*q.dx+p.dz*q.dz);
      da+=f*(dx*p.dx+dz*p.dz);db+=g*(dx*q.dx+dz*q.dz);
    }
    const den=aa*bb-ab*ab;
    a=Math.min(.84*u,Math.max(.35*u,a+(da*bb-db*ab)/den));
    b=Math.min(.84*v,Math.max(.35*v,b+(db*aa-da*ab)/den));
  }
  const n=Math.ceil(span/.72),points=Array.from({length:n+1},(_,i)=>at(i/n));
  if (targets.some(s=>project(points,s.x,s.z).distance>2.2)) return null;
  return points;
}

const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};

// An independently mapped turn lane can run over the outer through lane
// for most of its length. Require the same overlap on three separate
// sections of the parallel run. Follow only the direct continuation.
function parallelPocket(e,points,tail) {
  if (tail<78 || !e.a.gore) return null;
  const first=e.a.edges.find(q=>q.out && !q.edge.link)?.edge;
  if (!first || first.lanes[0]<2) return null;
  const next=first.b.edges.filter(q=>q.out && !q.edge.link && q.edge.name===first.name && q.edge.oneway);
  const chain=next.length===1?[first,next[0].edge]:[first];
  const gap=[];
  for (const s of [34,47,60]) {
    const p=pointAt(points,s);
    const arm=chain.find(o=>{
      const q=project(o.points,p.x,p.z);
      if (!q || q.side!==1 || q.s<.2 || q.s>o.length-.2 || p.dx*q.dx+p.dz*q.dz<.99) return false;
      const lanes=laneOffsets(o);
      gap.push(lanes.forward.at(-1)+lanes.width/2+1.7-q.distance);
      return true;
    });
    if (!arm) return null;
  }
  if (Math.min(...gap)<1 || Math.max(...gap)>3.6 || Math.max(...gap)-Math.min(...gap)>.5) return null;
  const shift=gap[1],offset=Math.min(shift,e.half-2);
  const a=endFrame(e.a,true,e.half),q=pointAt(points,32);
  if (!a) return null;
  const d=shift-offset;
  // Start at the existing kerb. A cubic lateral shift opens the full
  // width of the bay before its first arrow, with no step at the join.
  const x=q.x-q.dz*d,z=q.z+q.dx*d,L=Math.hypot(x-a.x,z-a.z);
  const run=Array.from({length:32},(_,i)=>{
    const t=i/32,u=1-t,f=t*t*(3-2*t);
    return [a.x+f*(x-a.x)+L*t*u*(u*a.dx-t*q.dx),a.z+f*(z-a.z)+L*t*u*(u*a.dz-t*q.dz)];
  });
  const end=tail+10;
  for (const p of samples(slice(points,32,end),1)) {
    const h=d*(1-ease((p.s+32-(tail-29))/39));
    run.push([p.x-p.dz*h,p.z+p.dx*h]);
  }
  return {points:run.concat(slice(points,end,lengthOf(points)).slice(1)),offset,chain};
}

export function turnOffset(edge,s,base) {
  const pocket=edge.turnFit?.parallel;
  if (pocket==null) return base;
  return base+(pocket-base)*(1-ease((s-edge.turnFit.start+29)/39));
}

export function fitSlipTurns(edges,heading) {
  for (const e of edges) {
    if (!isSlip(e) || !e.oneway || e.lanes[0]!==1 || e.freeway || e.width || e.bridge || e.tunnel ||
        e.roundabout || e.half>4 || e.length<28 || e.length>180 || !e.a.gore && !e.b.merge) continue;
    const tail=e.length>95?e.length-42:0;
    const p=tail?pointAt(e.points,tail):endFrame(e.a,true,e.half),q=endFrame(e.b,false,e.half);
    if (!p || !q) continue;
    const source=tail?slice(e.points,tail,e.length):e.points;
    const bend=tangentBend(source,p,q);
    if (!bend) continue;
    const spine=tail?slice(e.points,0,tail).slice(0,-1).concat(bend):bend;
    const parallel=parallelPocket(e,spine,tail),points=parallel?.points ?? spine;
    const length=lengthOf(points);
    if (Math.abs(length-e.length)>4) continue;
    if (e.phase) e.phase.scale*=e.length/length;
    e.turnFit={start:tail,incidence:heading(e,'b')};
    if (parallel) {
      e.turnFit.parallel=parallel.offset;
      for (const o of parallel.chain) o.turnAlongside=true;
    }
    const trunk=e.a.edges.find(q=>!q.out && !q.edge.link)?.edge;
    const role=trunk?.turns?.forward?.at(-1);
    if (!tail && !e.pocket && role?.length===1 && role[0]==='right') {
      const offset=laneOffsets(trunk).forward.at(-1)-trunk.half+e.half;
      if (Math.abs(offset)<e.half-.9) e.pocket={offset,reach:Math.min(20,length*.4)};
    }
    // A one-way slip that finishes tangent to a continuing carriageway
    // leaves that carriageway unbroken, even when the mapped chord was steep.
    e.b.merge=true;
    e.points=points;e.length=length;e.box=extent(points);
  }
}
