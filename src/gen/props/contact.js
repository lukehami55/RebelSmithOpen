// Overhead contact lines. Active surface tram and light-rail tracks unless tagged otherwise, and trolleybus streets
// (OSM trolley_wire, or a trolleybus route: data/road-facts.js `facts.trolley`) carry a pair of wires over each direction's
// kerb lane. Wires hang from span wires between steel poles behind the kerbs, or from one pole beside an open track.
import {lengthOf,pointAt,project} from '../../core/line.js';
import {inside,overlaps} from '../../data/geography.js';

const STEP=32,CONTACT=5.6,TOP=7.4;
const STANDS=new Set(['sidewalk','ground','path','hard','gravel','dirt','ballast']),ON=[...STANDS];
const PLATFORM=['court'];

// The boarding strip is encoded as a ground flat, just like a sports
// court. Only its back edge is a possible footing for a contact mast.
function platformFoot(tile,x,z) {
  if (!tile.railPlan?.signs?.some(p=>Math.abs((x-p.x)*Math.cos(p.yaw)-(z-p.z)*Math.sin(p.yaw))<.4 &&
      inside(x,z,p.outer))) return false;
  return !tile.vectors.paths?.some(p=>!p.bridge && overlaps(p.box,[x,z,x,z],2) && project(p.points,x,z).distance<1.5);
}

/** Where a line of track crosses the world's 32 m grid lines (across its own run): the same stations from every tile. */
export function stationsOf(points,step=STEP) {
  const out=[];
  let run=0;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
    if (l<1e-6) continue;
    const [a,b,da]=Math.abs(dx)>=Math.abs(dz)?[ax,bx,dx]:[az,bz,dz];
    for (let k=Math.ceil(Math.min(a,b)/step);k*step<=Math.max(a,b);k++) {
      const t=(k*step-a)/da;
      if (t<0 || t>=1) continue;
      out.push({x:ax+dx*t,z:az+dz*t,dx:dx/l,dz:dz/l,s:run+l*t});
    }
    run+=l;
  }
  return out.sort((p,q)=>p.s-q.s);
}

export function contactLines(tile,put,edges) {
  const {rows,own}=put,poles=[],spans=new Set();
  const groundY=(x,z)=>tile.height(x,z);
  /** A pole beside (x,z) on side `side` of direction (dx,dz), first room from `from` out: shared with a pole already standing near. */
  const poleAt=(x,z,dx,dz,side,from,to)=>{
    const rx=-dz*side,rz=dx*side;
    for (let o=from;o<=to;o+=.4) {
      const px=x+rx*o,pz=z+rz*o;
      for (const p of poles) {
        const u=p[0]-px,v=p[1]-pz;
        if (u*u+v*v<6.25) return p;
      }
      const surface=tile.surfaceAt(px,pz);
      const on=STANDS.has(surface)?ON:surface==='court' && platformFoot(tile,px,pz)?PLATFORM:null;
      if (!on || !put.fits('pole.catenary',px,pz,0,{on})) continue;
      return [px,pz];
    }
    return null;
  };
  const plant=(p,x,z)=>{
    if (poles.includes(p)) return;
    put.place('pole.catenary',p,Math.atan2(x-p[0],z-p[1]),{},.13,8.3);
    poles.push(p);
  };
  const wire=(kind,a,b)=>{
    const d=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if (d<.5 || !own((a[0]+b[0])/2,(a[2]+b[2])/2)) return;
    rows.add(kind,a[0],a[1],a[2],Math.atan2((b[0]-a[0])/d,(b[2]-a[2])/d),{sx:1,sy:b[1]-a[1],sz:d});
  };
  const span=(p,q)=>{
    const key=[p,q].map(v=>v.map(n=>n.toFixed(1)).join()).sort().join('|');
    if (spans.has(key)) return;
    spans.add(key);
    wire('wire.span',[p[0],groundY(...p)+TOP,p[1]],[q[0],groundY(...q)+TOP,q[1]]);
  };
  /** Holds a wire over (x,z): from poles both sides across a street, or one pole and its arm beside open track. */
  const hold=(x,z,dx,dz,inStreet,reach)=>{
    if (inStreet) {
      const l=poleAt(x,z,dx,dz,-1,reach,reach+22),r=poleAt(x,z,dx,dz,1,reach,reach+22);
      // Commit the pair together. A blocked far side must not leave a
      // row of disconnected masts on the other side of an intersection.
      if (l && r && l!==r) {plant(l,x,z);plant(r,x,z);span(l,r);return [l,r];}
      return false;
    }
    const p=poleAt(x,z,dx,dz,1,2.2,9) ?? poleAt(x,z,dx,dz,-1,2.2,9);
    // No room beside the track: a span across the streets either side.
    if (!p) return hold(x,z,dx,dz,true,1.5);
    // The arm reaches a little past the wire.
    const ox=x-p[0],oz=z-p[1],l=Math.hypot(ox,oz) || 1;
    const end=[x+ox/l*.6,z+oz/l*.6];
    plant(p,x,z);span(p,end);
    return [p,end];
  };
  // Meet the sagging cross-span, including crossfall between poles.
  // A borrowed pole can skew the span away from this station.
  const hanger=([a,b],x,y,z)=>{
    if (!own(x,z)) return;
    const u=b[0]-a[0],v=b[1]-a[1],t=((x-a[0])*u+(z-a[1])*v)/(u*u+v*v);
    if (!(t>0 && t<1) || Math.hypot(x-a[0]-t*u,z-a[1]-t*v)>.08) return;
    const height=TOP+groundY(...a)*(1-t)+groundY(...b)*t-.88*t*(1-t)-y;
    if (height>.4 && height<3) rows.add('wire.hanger',x,y,z,0,{sy:height});
  };
  // Tram and light rail: one contact wire over each track.
  for (const rail of tile.vectors.rails ?? []) {
    if (!/^(tram|light_rail)$/.test(rail.kind) || rail.bridge || rail.tunnel || rail.indoor || rail.covered ||
        rail.disused || rail.construction || /^(no|rail|fourth_rail|ground-level_power_supply)$/.test(rail.electrified)) continue;
    const L=lengthOf(rail.points);
    if (L<2) continue;
    const list=stationsOf(rail.points),at=[];
    // The survey can split a continuous route at every stop and switch.
    // End on the mapped joint rather than at the previous grid line.
    if (!list.length && L>=8) list.push({...pointAt(rail.points,L/2),s:L/2});
    if (!list.length) continue;
    if (list[0].s>.5) list.unshift({...pointAt(rail.points,0),end:true});
    if (L-list.at(-1).s>.5) list.push({...pointAt(rail.points,L),end:true});
    for (const s of list) {
      if (Math.abs(s.x-(tile.bounds[0]+tile.bounds[2])/2)>200 || Math.abs(s.z-(tile.bounds[1]+tile.bounds[3])/2)>200) continue;
      const street=tile.surfaceAt(s.x,s.z)==='road';
      const held=!s.end && hold(s.x,s.z,s.dx,s.dz,street,1.5);
      const point=[s.x,groundY(s.x,s.z)+CONTACT,s.z];
      if (held) hanger(held,...point);
      at.push({...s,held,point});
    }
    for (let i=1;i<at.length;i++) {
      const a=at[i-1],b=at[i];
      if (Math.hypot(a.x-b.x,a.z-b.z)>STEP*1.6 || !a.held && !b.held) continue;
      wire('wire.contact',a.point,b.point);
    }
  }
  // Trolleybus streets: a pair of wires over the kerb lane each way, ends carried on to the junctions.
  for (const edge of edges) {
    if (!edge.facts?.trolley || edge.bridge || edge.passage || edge.freeway) continue;
    const L=edge.length ?? lengthOf(edge.points);
    if (L<8) continue;
    const ways=edge.oneway?[[1,Math.max(1.6,edge.half-2.2)]]:[[1,Math.max(1.4,edge.half*.55)],[-1,Math.max(1.4,edge.half*.55)]];
    const marks=[0];
    for (let d=STEP/2;d<L-STEP/3;d+=STEP) marks.push(d);
    // A mapped branch between two nearby junction nodes can be shorter
    // than the normal spacing. A shared cross-span still carries both ways.
    if (marks.length===1) marks.push(L/2);
    marks.push(L);
    const at=marks.map(d=>pointAt(edge.points,d));
    const held=at.map((p,i)=>i>0 && i<at.length-1 && hold(p.x,p.z,p.dx,p.dz,true,Math.max(1.5,edge.half*.6)));
    for (const [side,off] of ways) {
      let last;
      for (const [i,p] of at.entries()) {
        const x=p.x-p.dz*side*off,z=p.z+p.dx*side*off,point=[x,groundY(x,z)+CONTACT,z];
        if (last && (held[i-1] || held[i])) wire('wire.trolley',last,point);
        last=point;
        if (held[i]) for (const r of [-.3,.3]) hanger(held[i],x-p.dz*r,point[1],z+p.dx*r);
      }
    }
  }
}

