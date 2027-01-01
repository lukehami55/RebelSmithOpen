// Rear service space belongs to the footprint. Resolve it before frontage,
// ground cover and collision get independent copies of that outline.
import {area,cleanRing,edgeDistance,inside,nearestOnLine} from './poly.js';
import {ringEdges} from './flat.js';
import {extentOf} from './regularize.js';
import {corridor,fromRing,polygonRegion,subtract,toPolygons} from '../ground/clip.js';
import {box} from './mesh.js';
import {FINISH} from './style.js';
import {spaceOf} from '../../world/clearance.js';
import {overlapsRect,rectangle} from '../rooftop/geometry.js';

// A driveway often ends against a door. Only open a lane through an
// apparently solid outline when the survey sees roofs on BOTH flanks and
// sees no roof along the lane. Missing coverage alone says nothing.
function openAccess(r,roads) {
  const {reg,b,obs}=r,cells=obs?.cells;
  if (!cells || !obs.good || !obs.flat || obs.tree>.18 || b.holes?.length || r.skew) return;
  const {x0,z0,step,cols,rows,y}=cells;
  for (const road of roads) {
    const line=road.points;
    if (!line?.length || road.box && (road.box[0]>b.box[2] || road.box[2]<b.box[0] || road.box[1]>b.box[3] || road.box[3]<b.box[1])) continue;
    if (inside(...line[0],reg.ring)===inside(...line.at(-1),reg.ring)) continue;
    let gap=0,roof=0,left=0,right=0;
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const x=x0+(i+.5)*step,z=z0+(j+.5)*step;
      if (!inside(x,z,reg.ring) || edgeDistance(x,z,reg.ring)<1) continue;
      const h=nearestOnLine(x,z,line);
      if (!h || h.d>6) continue;
      const high=y[j*cols+i]>obs.ground+2.5;
      if (h.d<2.15) {gap++;if (high) roof++;}
      else if (high && h.d>=3) {if ((x-h.x)*h.tz>(z-h.z)*h.tx) left++;else right++;}
    }
    if (gap<6 || roof || Math.min(left,right)<gap*.55) continue;
    const rest=toPolygons(subtract(polygonRegion([{outer:reg.ring}]),corridor(line,2.15,{cap:'square'})));
    if (rest.length!==1 || rest[0].holes.length) continue;
    const ring=cleanRing(fromRing(rest[0].outer),.06),size=Math.abs(area(ring));
    if (size<b.area*.8 || size>b.area-22 || area(ring)<0) continue;
    reg.ring=ring;reg.local=ring.map(q=>reg.frame.local(...q));reg.box=extentOf(reg.local);
    reg.orthogonal=reg.orthogonal && reg.local.every(([u,v],i,a)=>Math.min(Math.abs(a[(i+1)%a.length][0]-u),Math.abs(a[(i+1)%a.length][1]-v))<.1);
    b.outer=ring;b.area=r.f.area=size;
    return;
  }
}

// The two returns of an open U give both the depth of the service court
// and the positions where the wing roofs meet the cross wing.
export function serviceRecesses(ring) {
  const edges=ringEdges(ring),out=[];
  for (const e of edges) {
    if (e.len<5 || e.len>65) continue;
    const a=edges[(e.i+edges.length-1)%edges.length],b=edges[(e.i+1)%edges.length];
    const depth=Math.min(a.len,b.len);
    if (depth<4 || a.rx*e.nx+a.rz*e.nz<.97 || b.rx*e.nx+b.rz*e.nz>-.97) continue;
    if ([.25,.5,.75].some(t=>inside(...e.at(t*e.len,depth*.8),ring))) continue;
    out.push({edge:e.i,depth});
  }
  return out;
}

export function planServiceCourts(records,tile) {
  const roads=(tile.vectors.roads ?? []).filter(q=>q.cls==='service' && !q.bridge && !q.tunnel && !q.passage && !(q.level>0));
  for (const r of records) {
    const {b,reg,f}=r;
    if (r.parts || b.parts?.length || b.part || b.minHeight>0 || b.passages?.length || b.area<170 || b.area>18000 ||
        !/^(mainstreet|retail|warehouse|strip|pad)$/.test(r.kind)) continue;
    openAccess(r,roads);
    if (b.holes?.length || r.obs?.good && !r.obs.flat) continue;
    const courts=serviceRecesses(reg.ring),edges=ringEdges(reg.ring),breaks=[];
    function seam(start,dx,dz) {
      let end=Infinity;
      for (const e of edges) {
        const dot=dx*e.nx+dz*e.nz;
        if (dot<.35) continue;
        const t=((e.b[0]-start[0])*e.nx+(e.b[1]-start[1])*e.nz)/dot;
        const s=(start[0]+dx*t-e.b[0])*e.rx+(start[1]+dz*t-e.b[1])*e.rz;
        if (t>.3 && s>=-.01 && s<=e.len+.01) end=Math.min(end,t);
      }
      if (end<4 || end>85 || breaks.length>=6) return;
      const x=start[0]+dx*end/2,z=start[1]+dz*end/2;
      if (!inside(x,z,reg.ring) || edgeDistance(x,z,reg.ring)<1.8) return;
      const q={x,z,angle:Math.atan2(dz,dx),w:end-.55,d:.25};
      if (!breaks.some(o=>overlapsRect(q,o,.4))) breaks.push(q);
    }
    for (const c of courts) {
      const e=edges[c.edge];
      for (const pt of [e.a,e.b]) seam(pt,-e.nx,-e.nz);
    }
    // A party wall and a small jog between two substantial, parallel
    // storefronts suggest a roof division. Keep the entire ground floor.
    if (r.face?.links.size && r.kind!=='warehouse') for (const e of edges) {
      const a=edges[(e.i+edges.length-1)%edges.length],b=edges[(e.i+1)%edges.length];
      if (e.len<.5 || e.len>4 || Math.min(a.len,b.len)<5 || a.nx*b.nx+a.nz*b.nz<.96 || Math.abs(e.nx*a.nx+e.nz*a.nz)>.45) continue;
      const start=(e.a[0]-e.b[0])*a.nx+(e.a[1]-e.b[1])*a.nz>0?e.b:e.a;
      seam(start,-a.nx,-a.nz);
    }
    if (courts.length) f.courts=courts;
    if (breaks.length) f.roofBreaks=breaks;
  }
}

/** ring: the part of a split roof these belong to; a division ends where that part does. */
export function divisionCaps(sink,p,y,avoid,ring=null) {
  const buf=sink.buf('bldgTrim'),finish=[FINISH.metal,0];
  for (const q of p.f.roofBreaks) {
    const c=Math.cos(q.angle),s=Math.sin(q.angle),F=(u,h,v)=>[q.x+c*u-s*v,h,q.z+s*u+c*v];
    const blocked=(u,v,r)=>Math.abs(v)<r+.25 && Math.abs(u)<q.w/2+r;
    if (p.roofPieces?.some(o=>Math.abs(o.y-y)<1 && overlapsRect(o,q,.3)) || avoid.some(([u,v,r])=>{
      const [x,z]=p.reg.frame.world(u,v);
      return blocked((x-q.x)*c+(z-q.z)*s,(z-q.z)*c-(x-q.x)*s,r);
    })) continue;
    const runs=ring?[]:[[-q.w/2,q.w/2]],n=Math.max(1,Math.ceil(q.w/.4));
    if (ring) for (let i=0,on=false;i<n;i++) {
      const u=-q.w/2+(i+.5)*q.w/n,[x,,z]=F(u,0,0),hit=inside(x,z,ring) && edgeDistance(x,z,ring)>.3;
      if (hit && !on) runs.push([u-q.w/n/2,0]);
      if (hit) runs.at(-1)[1]=u+q.w/n/2;
      on=hit;
    }
    for (const [from,to] of runs.filter(([a,b])=>b-a>1.5 || !ring)) {
      box(buf,F,from,to,y-.03,y+.44,-.11,.11,[.31,.29,.27],finish,'du');
      box(buf,F,from,to,y+.44,y+.52,-.18,.18,[.5,.49,.46],finish,'d');
    }
  }
}

// Pallets of wrapped stock stand against the sides. Leave the mouth,
// the central drive and the back wall's loading doors free.
export function courtStock(sink,p,tile) {
  if (!p.f.courts || !tile.surfaceAt) return;
  const edges=ringEdges(p.reg.ring),space=spaceOf(tile);
  for (const {edge,depth} of p.f.courts) {
    const e=edges[edge];
    if (depth<9 || e.len<11) continue;
    for (const at of [2.1,e.len-2.1]) for (let o=4;o<Math.min(depth-3,13);o+=2.7) {
      const [x,z]=e.at(at,o),shape={x,z,ux:e.rx,uz:e.rz,hu:1.05,hv:1.13};
      if (space.blocker('equipment',shape,{on:['hard','ground','gravel','parking','court'],gap:.4,y1:2})) continue;
      const ring=rectangle(x,z,2.1,2.26,Math.atan2(e.rz,e.rx)),ys=ring.map(q=>tile.height(...q));
      if (Math.max(...ys)-Math.min(...ys)>.22 || ring.some(q=>inside(...q,p.reg.ring))) continue;
      const y=Math.min(...ys),h=1.15+((p.seed+Math.round(o))%3)*.26,buf=sink.buf('bldgTrim'),finish=[FINISH.paint,0];
      const block=(w,d,lo,hi,colour)=>box(buf,e.F,at-w,at+w,y+lo,y+hi,o-d,o+d,colour,finish,'d');
      block(1.05,1.13,-.06,.23,[.33,.23,.13]);
      block(.99,1.07,.23,h,o<6?[.53,.54,.51]:[.69,.67,.59]);
      for (const k of [-.56,.56]) box(buf,e.F,at+k-.035,at+k+.035,y+.22,y+h+.012,o-1.08,o+1.08,[.12,.15,.16],finish,'dlr');
      sink.colliders.push({type:'prism',kind:'equipment',ring,y0:y-.06,y1:y+h});
    }
  }
}
