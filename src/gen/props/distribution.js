import {insideRing} from '../../world/clearance.js';
import {pointAt,project} from '../../core/line.js';
import {polygon} from '../buildings/mesh.js';
import {FINISH} from '../buildings/style.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';

// Pole crossarms run along local X. Keep the three-phase bundle used by
// collision and destruction. Short jumpers connect it to the sockets at bends.
const sockets=[-1.1,-.45,1.1];
export function conductors(a,b) {
  const dx=b.spot[0]-a.spot[0],dz=b.spot[1]-a.spot[1],yaw=Math.atan2(dx,dz);
  const jumpers=[];
  const terminal=(q,r)=>{
    const x=r*(Math.cos(q.yaw-yaw)<0?-1:1);
    const socket=[q.spot[0]+Math.cos(q.yaw)*x,q.spot[1]-Math.sin(q.yaw)*x];
    const tip=[q.spot[0]+Math.cos(yaw)*r,q.spot[1]-Math.sin(yaw)*r];
    if (Math.hypot(socket[0]-tip[0],socket[1]-tip[1])>.025) jumpers.push({socket,tip,start:q===a});
    return tip;
  };
  const runs=sockets.map(r=>[terminal(a,r),terminal(b,r)]);
  return {runs,jumpers,yaw,length:Math.hypot(dx,dz)};
}

/** Longest service drop, m: over a side street and its front yard. */
const REACH=38;
// A service drop terminates on the nearest visible wall, just under the eave.
// Test the full sag against other footprints, streets and bridges. The home owns
// the drop, including when the support is on the other side of a tile boundary.
export function serviceDrops(tile,rows,poles,roofs) {
  if (!poles.length) return;
  const plan=tile.buildingPlan?.byId;
  for (const b of tile.vectors.buildings ?? []) {
    const house=plan?.get(b.id);
    if (!/^(house|detached|bungalow|townhouse|semidetached_house)$/.test(house?.kind ?? b.kind) || b.part || b.minHeight>1) continue;
    const ring=house?.reg?.ring ?? b.outer;
    if (!ring?.length) continue;
    const wall=[...ring,ring[0]];
    let best=null;
    for (const [x,z] of poles) {
      if (x<b.box[0]-REACH || x>b.box[2]+REACH || z<b.box[1]-REACH || z>b.box[3]+REACH) continue;
      const q=project(wall,x,z);
      if (!q || q.distance<5 || q.distance>REACH || q.distance>=(best?.q.distance ?? Infinity)) continue;
      const from=tile.height(x,z)+7.15,to=tile.height(q.x,q.z)+Math.min(4.6,(b.height || 4.5)-.48);
      if (!Number.isFinite(from+to) || Math.abs(from-to)>6) continue;
      const nearby=roofs.filter(r=>r.id!==b.id && r.box[0]<=Math.max(q.x,x) && r.box[2]>=Math.min(q.x,x) &&
        r.box[1]<=Math.max(q.z,z) && r.box[3]>=Math.min(q.z,z));
      let clear=true;
      for (let i=1,n=Math.ceil(q.distance);i<n;i++) {
        const t=i/n,u=x+(q.x-x)*t,v=z+(q.z-z)*t,y=from+(to-from)*t-.88*t*(1-t);
        // The homes over the way have theirs across the street, high enough for a truck.
        if (y-tile.height(u,v)<(tile.surfaceAt(u,v)==='road'?4.9:3.2) || nearby.some(r=>insideRing(r.outer,u,v)) ||
            tile.structures?.at(u,v)?.some(r=>r.d<r.edge.half+1)) {clear=false;break;}
      }
      if (clear) best={x,z,q,from,to};
    }
    if (!best) continue;
    const {x,z,q,from,to}=best;
    rows.add('wire.span',x,from,z,Math.atan2(q.x-x,q.z-z),{sy:to-from,sz:q.distance});
  }
}

export function poleJumpers(sink,jumpers,ya,yb) {
  for (const {socket:[x,z],tip:[u,v],start} of jumpers) {
    const y=start?ya:yb,face=[[x,y-.015,z],[u,y-.015,v],[u,y+.015,v],[x,y+.015,z]];
    const mesh=sink.near('bldgTrim',95),color=[.025,.023,.022],finish=[FINISH.metal,0];
    polygon(mesh,face,color,null,finish);
    polygon(mesh,face.reverse(),color,null,finish);
  }
}

/** Use the same placed supports for both the map fixture and the electrical
 * line. Include the neighbouring survey so both sides of a seam see them. */
export function distributionPoles(tile,put,nearestRoad) {
  const points=tile.vectors.powerPoles ?? tile.vectors.landmarks.filter(f=>f.kind==='power_pole').map(f=>f.point);
  const poles=[];
  for (const [x,z] of points.toSorted((a,b)=>a[0]-b[0] || a[1]-b[1])) {
    if (!put.space.known(x,z) || poles.some(p=>Math.hypot(x-p.x,z-p.z)<2)) continue;
    const road=nearestRoad(x,z,26),yaw=road?Math.atan2(road.dx,road.dz):0;
    const rx=road?-road.dz*road.side:0,rz=road?road.dx*road.side:1;
    const spot=put.settle('pole.utility',x,z,rx,rz,{yaw,max:3});
    if (!spot || !put.clear(...spot,1.8)) continue;
    // One in three carries a transformer; a side street's line is a single phase.
    const [u,v]=fixedOf(...spot,tile.origin),can=hashPoint(Math.round(u),Math.round(v),37)%3===0,arms=!road?.edge || road.edge.rank>=5;
    put.place(arms?can?'pole.utility':'pole.line':can?'pole.tap':'pole.single',spot,yaw,{},.15,10);
    poles.push({x,z,spot,yaw});
  }
  return poles;
}

// Check the low point of the sag as well as the ends over changing grade.
// A bridge above is harmless. A wire through its beams or traffic is not.
export function spanClear(tile,a,b,ya,yb) {
  const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2);
  for (let i=0;i<=steps;i++) {
    const t=i/steps,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=ya+(yb-ya)*t;
    const low=y-3*t*(1-t);
    if (low-tile.height(x,z)<5.5) return false;
    for (const q of tile.structures?.at(x,z) ?? []) {
      if (q.d<=q.edge.half+1.6 && y>=q.y-1.6 && low<=q.y+5.5) return false;
    }
  }
  return true;
}

// One relay cabinet per gated crossing. Keep the controller out of the
// clear zone of the outermost track, even where the street crosses obliquely.
export function relayCabinet(put,{edge,from,to,at}) {
  if (edge.rank<4 || at.some(q=>q.track.kind==='tram')) return;
  for (const [s,sign,c] of [[from,1,at[0]],[to,-1,at.at(-1)]]) {
    const d=s-sign*7/Math.max(.45,c.sin);
    if (d<0 || d>edge.length) continue;
    const p=pointAt(edge.points,d),rx=-p.dz*sign,rz=p.dx*sign,yaw=Math.atan2(-rx,-rz);
    const spot=put.settle('utility.cabinet',p.x+rx*(edge.half+3.8),p.z+rz*(edge.half+3.8),rx,rz,{yaw,max:2.4});
    if (!spot || !put.clear(...spot,2) || at.some(q=>project(q.track.points,...spot).distance<5)) continue;
    put.place('utility.cabinet',spot,yaw,{},.45,1.5);
    break;
  }
}

// A residential pad behind the walk beside a drive. Keep junction corners
// open, and skip blocks already served by poles or another cabinet.
export function transformer(put,{edge,mouth:m},side) {
  const station=project(edge.points,m.x,m.z).s;
  if (station<edge.trimA+12 || station>edge.length-edge.trimB-12) return;
  const yaw=Math.atan2(m.dirX,m.dirZ),off=(m.width/2+2.3)*side;
  const x=m.x-m.dirX*3.2+m.dirZ*off,z=m.z-m.dirZ*3.2-m.dirX*off;
  const pad=put.settle('utility.transformer',x,z,-m.dirX,-m.dirZ,{yaw,max:2.4});
  if (!pad || !put.clear(...pad,2.5)) return;
  const [px,pz]=pad;
  if (put.space.near([px-21,pz-21,px+21,pz+21],c=>c.kind==='pole' || c.kind==='cabinet')) return;
  put.place('utility.transformer',pad,yaw,{},.73,1.1);
}
