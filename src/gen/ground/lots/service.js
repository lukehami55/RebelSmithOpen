// Drive-throughs and forecourts: the lane round a counter building, its kerbs, boards and arrows, and
// the concrete under a fuel canopy. Read before the lots are outlined, so the lane is always pavement.
import {pointAt,project,samples,slice,lengthOf,roundCorners,offsetLine} from '../../../core/line.js';
import {overlaps} from '../../../data/geography.js';
import {orientedBox,frame as makeFrame} from '../../buildings/poly.js';
import {readEvidence} from '../evidence.js';
import {rectangle} from './storefront.js';
import {collide} from './stalls.js';

const OUT=3.1,HALF=1.75;
const COUNTER=/fast_food|bank_or_credit|^bank$|pharmacy|drive_through|drive_thru/;
const cache=new WeakMap();

/** Lane order, window and waiting places are distances along points in metres.
 *  A bypass is a separate ordered polyline, empty when there is no clear route. */
export function planService(tile) {
  if (cache.has(tile)) return cache.get(tile);
  const out={lanes:[],forecourts:[]};
  cache.set(tile,out);
  const plan=tile.buildingPlan;
  if (!plan) return out;
  const byId=new Map((plan.buildings ?? []).map(b=>[b.id,b])),evidence=readEvidence(tile);
  for (const f of plan.frontage ?? []) {
    const b=byId.get(f.id);
    if (!b?.reg?.ring || !overlaps(b.b?.box ?? boxOf(b.reg.ring),tile.padded)) continue;
    const at=f.driveThrough ?? guessWindow(tile,b,evidence);
    if (!at) continue;
    const lane=layLane(tile,b,at,evidence);
    if (lane) out.lanes.push({id:f.id,...lane});
  }
  for (const c of plan.covers ?? []) if (c.kind==='fuel') {
    const islands=c.islands ?? [],approaches=[];
    for (const i of islands) {
      const fx=Math.cos(i.angle),fz=Math.sin(i.angle);
      for (const side of [-1,1]) {
        const r=side*((i.width ?? 1.2)/2+1.95);
        // One vehicle length clear of the pump at both ends.
        approaches.push(rectangle(i.x-fz*r,i.z+fx*r,fx,fz,(i.length ?? 4)+11,3.1));
      }
    }
    out.forecourts.push({id:c.id,outer:grow(c.outer,3.2),islands,canopy:c.outer,approaches});
  }
  return out;
}

const boxOf=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
function grow(ring,by) {
  const o=orientedBox(ring),f=makeFrame(o.cx,o.cz,o.angle),w=o.w/2+by,d=o.d/2+by;
  return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>f.world(u,v));
}

/** Banks, chemists and counters nobody gave a window: the side with a lane's width of pavement and no stalls. */
function guessWindow(tile,b,evidence) {
  if (!evidence || !/^(pad|retail)$/.test(b.kind) || b.f.area>1500 || b.f.area<90) return null;
  const place=(tile.vectors.places ?? []).find(p=>p.confidence>.8 && COUNTER.test(p.category) && !/atm/i.test(p.name) && inBox(p,b.b.box,3));
  if (!place) return null;
  const o=orientedBox(b.reg.ring),f=makeFrame(o.cx,o.cz,o.angle),sides=[[1,0,o.w/2,o.d],[0,1,o.d/2,o.w],[-1,0,o.w/2,o.d],[0,-1,o.d/2,o.w]];
  let best=null;
  sides.forEach(([u,v,off,len],i)=>{
    if (i===b.front || len<5) return;
    let lane=0,n=0,beyond=0,m=0;
    for (let s=-len/2-5;s<=len/2+5;s+=1.2) {
      for (const d of [1.8,3,4.2]) {const [x,z]=f.world(u*(off+d)-v*s,v*(off+d)+u*s);n++;lane+=evidence.paved(x,z);}
      const [x,z]=f.world(u*(off+8)-v*s,v*(off+8)+u*s);
      m++;beyond+=evidence.paved(x,z);
    }
    // A lane is narrow: past it something grows or is built.
    const score=lane/n-.3*(beyond/m);
    if (lane/n>.66 && (!best || score>best.score)) {const [x,z]=f.world(u*off,v*off),[dx,dz]=f.dir(u,v);best={score,x,z,dirX:dx,dirZ:dz};}
  });
  return best && best.score>.48?best:null;
}
const inBox=(p,[x0,z0,x1,z1],pad)=>p.x>x0-pad && p.x<x1+pad && p.z>z0-pad && p.z<z1+pad;

// Cars keep the building on their left, so the driver reaches the window.
function layLane(tile,b,at,evidence) {
  const n=[at.dirX,at.dirZ],t=[n[1],-n[0]],ring=b.reg.ring,c=[at.x,at.z];
  // Reach of the building along and behind the window wall.
  let s0=Infinity,s1=-Infinity,back=Infinity,front=-Infinity;
  for (const [x,z] of ring) {
    const s=(x-c[0])*t[0]+(z-c[1])*t[1],d=(x-c[0])*n[0]+(z-c[1])*n[1];
    s0=Math.min(s0,s);s1=Math.max(s1,s);back=Math.min(back,d);front=Math.max(front,d);
  }
  const off=Math.max(0,front)+OUT,world=(s,d)=>[c[0]+t[0]*s+n[0]*d,c[1]+t[1]*s+n[1]*d];
  // On an inferred route allow seven metres past the wall including
  // the front half of the car that the parking planner reserves.
  const full=[world(s0-OUT,back+Math.min(3,-back*.2)),world(s0-OUT,off),world(s1+4.5,off)];
  let points=roundCorners(full,5.2,1.2),source='laid';
  // A mapped way that already does this is the lane.
  let mapped=null,entry=null;
  for (const e of tile.vectors.roads) {
    if (e.cls!=='service' || e.bridge || e.tunnel || /parking_aisle|alley|driveway/.test(e.service) || !overlaps(e.box,boxOf(full),6)) continue;
    const h=project(e.points,c[0]+n[0]*off,c[1]+n[1]*off);
    if (h.distance<3.6 && Math.abs(h.dx*t[0]+h.dz*t[1])>.9 && (!mapped || h.distance<mapped.h.distance)) mapped={e,h};
  }
  if (mapped) {
    const {e,h}=mapped,forward=h.dx*t[0]+h.dz*t[1]>0,line=forward?e.points:e.points.toReversed(),s=forward?h.s:lengthOf(e.points)-h.s;
    if (e.oneway && !forward) return null;
    // Carry the queue to the far corner of the window wall. Leave the
    // merge clear even when the window is well before that corner.
    // A split at a driveway often cuts off the bend before the order
    // point. Follow the straightest inbound service arm, stopping before
    // its previous junction. Never recruit a street into the queue.
    let path=line,station=s,alignment=.56;
    if (s<30) {
      const a=pointAt(line,0);
      for (const r of tile.vectors.roads) {
        if (r===e || r.cls!=='service' || r.bridge || r.tunnel || r.service && r.service!=='drive-through') continue;
        const near=([x,z])=>Math.hypot(x-a.x,z-a.z)<.65;
        const before=near(r.points.at(-1))?r.points:!r.oneway && near(r.points[0])?r.points.toReversed():null;
        if (!before) continue;
        const length=lengthOf(before),end=pointAt(before,length),dot=a.dx*end.dx+a.dz*end.dz;
        if (dot<=alignment || length<9) continue;
        const arm=slice(before,Math.max(3,length-(46-s)),length);
        alignment=dot;entry=r;path=[...arm.slice(0,-1),...line];station=s+lengthOf(arm);
      }
    }
    const exit=Math.min(42,Math.max(12,s1+14));
    points=roundCorners(slice(path,Math.max(0,station-(entry?46:30)),station+exit),6.5,1);
    source='mapped';
  }
  if (points.length<2) return null;
  // Every step must be clear of walls; a laid lane also keeps off streets and clear green.
  const solid=tile.vectors.nearBuildings.filter(q=>overlaps(q.box,boxOf(points),4) && (q.minHeight ?? 0)<2.6 && !(tile.buildingPlan.covers ?? []).some(v=>v.id===q.id));
  const list=samples(points,1.2);
  let from=0,to=list.length-1;
  const w=list.reduce((best,p,i)=>{const d=Math.hypot(p.x-c[0]-n[0]*off,p.z-c[1]-n[1]*off);return d<best.d?{d,i}:best;},{d:Infinity,i:0}).i;
  const bad=p=>{
    for (const o of [-1.5,1.5]) {
      const x=p.x-p.dz*o,z=p.z+p.dx*o;
      for (const q of solid) if (x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3] && within(x,z,q.outer)) return true;
    }
    if (source==='mapped') return false;
    for (const r of tile.vectors.roads) if (r.cls!=='service' && r.cls!=='unknown' && !r.bridge && overlaps(r.box,[p.x-9,p.z-9,p.x+9,p.z+9]) && project(r.points,p.x,p.z).distance<7) return true;
    return evidence?(evidence.veg(p.x,p.z) ?? 0)>.62:false;
  };
  if (bad(list[w])) return null;
  for (let i=w;i>=0;i--) if (bad(list[i])) {from=i+1;break;}
  for (let i=w;i<list.length;i++) if (bad(list[i])) {to=i-1;break;}
  if (to-from<7) return null;
  const kept=list.slice(from,to+1).map(p=>[p.x,p.z]),window=list[w].s-list[from].s,total=lengthOf(kept);
  const order=Math.max(2.2,window-Math.min(18,window*.75)),waiting=[];
  // Keep room for a car to turn in and a clear merge after pickup.
  // Reject places that straddle a crossing or a branch even on a bend.
  const branches=[...tile.vectors.roads,...(tile.vectors.paths ?? [])].filter(r=>r!==mapped?.e && r!==entry &&
    !r.bridge && !r.tunnel && overlaps(r.box,boxOf(kept),6));
  for (let s=window;s>=4.5;s-=6) {
    const q=pointAt(kept,s);
    if (branches.some(r=>project(r.points,q.x,q.z).distance<(r.cls==='service'?5:4))) continue;
    waiting.push(s);
  }
  // A through aisle joining the inbound and outbound arms is a real
  // bypass, even when no parallel lane fits against the pickup wall.
  let bypass=[];
  if (entry) for (const r of tile.vectors.roads) {
    if (r===entry || r===mapped.e || r.cls!=='service' || r.bridge || r.tunnel ||
        r.service && r.service!=='parking_aisle' || lengthOf(r.points)<10) continue;
    for (const path of r.oneway?[r.points]:[r.points,r.points.toReversed()]) {
      const start=project(entry.points,...path[0]),end=project(mapped.e.points,...path.at(-1));
      if (start.distance>.8 || end.distance>.8 ||
          Math.hypot(path[0][0]-kept[0][0],path[0][1]-kept[0][1])>12 ||
          project(kept,...path.at(-1)).s<window+6) continue;
      if (!bypass.length || lengthOf(path)<lengthOf(bypass)) bypass=path;
    }
  }
  return {points:kept,half:HALF,window,total,source,way:mapped?.e,entry,order,waiting,bypass,
    wall:{x:c[0],z:c[1],nx:n[0],nz:n[1]},box:boxOf(kept)};
}
function within(x,z,ring) {
  let v=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) v=!v;
  return v;
}

/** Kerbed islands, boards and marks of one lane, once the lot is known. open(x,z): lot pavement. */
export function dressLane(lane,open,free,clear=()=>true) {
  const islands=[],furniture=[],arrows=[],words=[],at=s=>pointAt(lane.points,Math.max(0,Math.min(lane.total,s)));
  // Outer kerb along the window wall, where the lane would otherwise run into open lot.
  const strip=(s0,s1,r,width)=>{
    if (s1-s0<3) return;
    // Bent strips must stay convex for the lot collision tests. Adjacent
    // sections reuse their two end points and are united before kerbing.
    const n=Math.ceil((s1-s0)/2.4);
    const ends=s=>{
      const p=at(s);
      return [r,r+width].map(d=>[p.x-p.dz*d,p.z+p.dx*d]);
    };
    let prev=ends(s0);
    for (let j=1;j<=n;j++) {
      const depth=(s1-s0)/n,next=ends(s0+depth*j);
      const ring=[...prev,next[1],next[0]],m=at(s0+depth*(j-.5));
      const x=m.x-m.dz*(r+width/2),z=m.z+m.dx*(r+width/2);
      if (ring.every(([a,b])=>open(a,b) && clear(a,b) && project(lane.points,a,b).distance>=HALF) &&
          free(ring,x,z,depth/2+width+2))
        islands.push({x,z,ring,fx:m.dx,fz:m.dz,width,depth,fill:'grass',planted:width>.85,queue:true});
      prev=next;
    }
  };
  // Is there lot on the far side, room for a kerb and a car beyond it?
  const beside=s=>{const p=at(s);return clear(p.x-p.dz*2.4,p.z+p.dx*2.4) && [2,3.2,5,7].every(r=>open(p.x-p.dz*r,p.z+p.dx*r));};
  const mapped=lane.source==='mapped',end=Math.min(lane.total-3,lane.window+4);
  let run=null;
  for (let s=mapped?3:Math.max(1,lane.window-13);s<=end;s+=1) {
    if (beside(s)) run??=s;
    else if (run!==null) {strip(run+.4,s-1,HALF+.15,.9);run=null;}
  }
  if (run!==null) strip(run+.4,end,HALF+.15,.9);
  // The order board stands at the driver's side, a few cars before the window.
  const s=lane.order ?? Math.max(2.2,lane.window-Math.min(17,lane.window*.75)),p=at(s),board=[p.x+p.dz*(HALF+.75),p.z-p.dx*(HALF+.75)];
  if (lane.entry && s>13) strip(3.6,s-4.2,-HALF-3.6,3.25);
  if (lane.window>7) {
    const pad=2.6,ring=[[-pad,HALF+.15],[pad,HALF+.15],[pad,HALF+1.25],[-pad,HALF+1.25]].map(([f,r])=>[p.x+p.dx*f+p.dz*r,p.z+p.dz*f-p.dx*r]);
    if ([...ring,board].every(([a,b])=>open(a,b) && clear(a,b) && project(lane.points,a,b).distance>=HALF) && free(ring,...board,4)) {
      islands.push({x:board[0],z:board[1],ring,fx:p.dx,fz:p.dz,width:1.1,depth:pad*2,planted:false,fill:'concrete'});
      // Faces the car that is arriving.
      furniture.push({kind:'lot.menu',x:board[0]+p.dx*1.1,z:board[1]+p.dz*1.1,yaw:Math.atan2(-p.dx+p.dz*-.55,-p.dz-p.dx*-.55),solid:true,radius:.5,height:2.2});
      furniture.push({kind:'lot.speaker',x:board[0]-p.dx*1.5-p.dz*.28,z:board[1]-p.dz*1.5+p.dx*.28,yaw:Math.atan2(-p.dz,p.dx),solid:true,radius:.25,height:1.6});
      const e=at(Math.max(.6,s-9));
      const x=e.x+e.dz*(HALF+.45),z=e.z-e.dx*(HALF+.45);
      const post=[[x-.2,z-.2],[x+.2,z-.2],[x+.2,z+.2],[x-.2,z+.2]];
      if (s>8 && clear(x,z) && open(x,z) && free(post,x,z,1)) furniture.push({kind:'lot.clearance',x,z,yaw:Math.atan2(-e.dx,-e.dz),solid:true,radius:.14,height:3});
    }
  }
  for (const k of [lane.window-9.5,lane.window+5,lane.window-22]) if (k>1.5 && k<lane.total-1.5) {const q=at(k);arrows.push({x:q.x,z:q.z,dx:q.dx,dz:q.dz,turns:'s'});}
  // Words want four straight metres of lane before the board.
  for (let k=lane.window-12;k>2.5;k-=1.5) {
    const a=at(k-1),b=at(k+4.4);
    if (a.dx*b.dx+a.dz*b.dz<.985) continue;
    words.push({x:a.x,z:a.z,dx:a.dx,dz:a.dz,lines:['DRIVE','THRU'],size:1.05});
    break;
  }
  // The painted edge continues past the raised divider to the merge.
  const limit=Math.min(lane.total-3,lane.window+18);
  const edge=mapped?offsetLine(slice(lane.points,2,limit),HALF-.1):[];
  // A bypass is useful only if it clears the whole ordering and pickup
  // segment. A truncated offset is not an alternate route.
  if (mapped && lane.window>10 && limit>lane.window+5) {
    const alt=lane.bypass?.length?lane.bypass:offsetLine(slice(lane.points,Math.max(2,s-3),lane.window+3),4.65);
    const fits=q=>{
      const body=rectangle(q.x,q.z,q.dx,q.dz,5,2.3);
      return body.ring.every(([x,z])=>open(x,z) && project(lane.points,x,z).distance>HALF) &&
        free(body.ring,q.x,q.z,3) && !islands.some(i=>collide(i.ring,body.ring));
    };
    lane.bypass=alt.length>1 && samples(alt,1).every(fits)?alt:[];
  } else lane.bypass=[];
  return {islands,furniture,arrows,words,edge};
}

/** Air and vacuum at the edge of a forecourt, bollards at its pump islands. */
export function dressForecourt(court,open,surface,addNose=()=>false) {
  const furniture=[],o=orientedBox(court.outer),f=makeFrame(o.cx,o.cz,o.angle);
  let best=null;
  for (let a=0;a<48;a++) for (const r of [10,13,16,19,23]) {
    const x=o.cx+Math.cos(a/24*Math.PI)*(Math.max(o.w,o.d)/2+r-6),z=o.cz+Math.sin(a/24*Math.PI)*(Math.max(o.w,o.d)/2+r-6);
    if (surface(x,z)!=='ground') continue;
    // At the kerb, with pavement to pull up on.
    let side=null;
    for (let k=0;k<8;k++) {const c=Math.cos(k*Math.PI/4),s=Math.sin(k*Math.PI/4);if (open(x+c*1.1,z+s*1.1) && open(x+c*3.6,z+s*3.6)) side={c,s};}
    const score=r+(a%5)*.1;
    for (let k=0;k<8 && side;k++) if (surface(x+Math.cos(k*Math.PI/4)*3,z+Math.sin(k*Math.PI/4)*3)==='blocked') side=null;
    if (side && (!best || score<best.score)) best={score,x,z,yaw:Math.atan2(side.c,side.s)};
  }
  if (best) furniture.push({kind:'lot.air',x:best.x,z:best.z,yaw:best.yaw,solid:true,radius:.4,height:1.7});
  for (const i of court.islands) {
    const c=Math.cos(i.angle),s=Math.sin(i.angle),h=(i.length ?? 4)/2+.75;
    for (const k of [1,-1]) {
      const x=i.x+c*h*k,z=i.z+s*h*k,ring=[];
      // Extend each pump kerb under the impact post. Leave the
      // cross-drive and both approach lanes clear of raised concrete.
      for (let j=0;j<12;j++) {
        const u=.82*Math.cos(j*Math.PI/6),v=.55*Math.sin(j*Math.PI/6);
        ring.push([x+c*u-s*v,z+s*u+c*v]);
      }
      const raised=addNose({x,z,ring,fx:c,fz:s,width:1.1,depth:1.64,fill:'concrete'});
      furniture.push({kind:'lot.bollard',x,z,yaw:0,solid:true,radius:.1,height:1,raise:raised?.13:0});
    }
  }
  return furniture;
}
export {samples};
