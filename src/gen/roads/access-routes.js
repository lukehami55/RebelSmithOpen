import {dist,lengthOf,pointAt,slice} from '../../core/line.js';

// At a divided road the map can describe an entrance as three driveways.
// Only follow the crossing as far as a mapped, two-way parking aisle.
const away=(edge,node)=>edge.a===node?edge.b:edge.a;
const open=e=>!e.oneway && !e.bridge && !e.tunnel && !e.indoor &&
  !['no','private'].includes(e.facts?.tags?.access);
const drive=e=>e.service==='driveway' && open(e);
const aisle=e=>e.service==='parking_aisle' && open(e);

export function oppositeDrive(main) {
  const node=main.b;
  if (!node.medianAccess || !main.accessGuide?.path || !main.medianPocket) return;
  const cross=node.edges.find(({edge})=>drive(edge) && away(edge,node).medianAccess===node.medianAccess)?.edge;
  if (!cross) return;
  const far=away(cross,node);
  const other=far.edges.find(q=>!q.out && q.edge.oneway && q.edge.name===main.name)?.edge;
  if (!other?.medianPocket) return;
  const approach=far.edges.find(({edge})=>edge!==cross && drive(edge))?.edge;
  if (!approach || approach.half<2.7 || approach.length<18 || approach.length>45) return;
  const lot=away(approach,far),dx=(lot.x-far.x)/approach.length,dz=(lot.z-far.z)/approach.length;
  if (lot.edges.length!==2 || !lot.edges.some(({edge})=>aisle(edge))) return;
  const p=other.points.at(-1),q=other.points.at(-2);
  if (dz*(p[0]-q[0])-dx*(p[1]-q[1])<.97*Math.hypot(p[0]-q[0],p[1]-q[1])) return;
  const next=lot.edges.find(({edge})=>aisle(edge));
  const line=next.out?next.edge.points:next.edge.points.toReversed(),t=pointAt(line,0);
  if (t.dx*dx+t.dz*dz>.97) return approach;
}

const start=l=>l.points[0],end=l=>l.points.at(-1);
const CROSSING=14; // through links cover the full opening, both ways
function trimStart(lane,d) {
  if (lane.stopAt) lane.stopAt=Math.max(1,lane.stopAt-d);
  setLine(lane,slice(lane.points,d,lane.length));
}
function setLine(lane,points) {
  lane.points=points;
  lane.length=lengthOf(points);
  return lane;
}

// Tangents meet at the corner of a turn. Parallel tangents give a lane
// change. Sample tightly through the returns, even on short lot links.
function connect(a,b,radius) {
  const p=end(a),q=start(b),d=dist(p,q);
  const u=pointAt(a.points,a.length),v=pointAt(b.points,0);
  const x=q[0]-p[0],z=q[1]-p[1],cross=u.dx*v.dz-u.dz*v.dx;
  const bend=Math.abs(cross)>.7;
  const h=bend?(x*v.dz-z*v.dx)/cross:d,j=bend?(z*u.dx-x*u.dz)/cross:d;
  // On an asymmetric turn, travel straight to the tangent point. A
  // stretched ellipse would clip the inside kerb at a narrow mouth.
  const reach=bend?Math.min(h,j,radius):d;
  const from=h-reach,to=j-reach,k=bend?.55*reach:d/3;
  const points=[],n=Math.max(2,Math.ceil(bend?reach*5:d*1.5));
  // The traffic index detects crossing links by nearby samples, so even
  // the straight extensions need interior points.
  for (let i=0,m=Math.ceil(from);i<m;i++) points.push([p[0]+from*u.dx*i/m,p[1]+from*u.dz*i/m]);
  for (let i=0;i<=n;i++) {
    const t=i/n,s=1-t,m=t*t*(3-2*t);
    const r=(1-m)*from+3*t*s*s*k,l=m*to+3*t*t*s*k;
    points.push([p[0]+x*m+r*u.dx-l*v.dx,p[1]+z*m+r*u.dz-l*v.dz]);
  }
  for (let i=Math.ceil(to)-1;i>=0;i--) points.push([q[0]-i*v.dx,q[1]-i*v.dz]);
  return points;
}

// The counted pocket and the one seen only in the paint have the same
// topology. Require a through feeder before the taper and its continuation
// across the opening. Leave controlled junctions to the normal lane builder.
function side(edge,ends) {
  const node=ends.get(edge.b.key),up=ends.get(edge.a.key);
  const next=edge.b.edges.find(q=>q.out && q.edge.oneway && q.edge.name===edge.name)?.edge;
  if (!edge.medianPocket?.guides || !node || !up || !next || next.bridge || next.tunnel || next.link ||
      node.in.some(l=>l.edge!==edge.id || l.control!=='none' || l.length<32) ||
      node.out.some(l=>l.edge!==next.id || l.length<30 || l.stopAt && l.stopAt<CROSSING+5)) return;
  const counted=node.in[0]?.turns?.includes('left')?node.in[0]:null;
  const through=node.in.slice(counted?1:0);
  if (through.length<2 || through.length!==node.out.length || through.some(l=>l.turns?.some(t=>t!=='none' && t!=='through'))) return;
  const prev=up.in.filter(l=>!l.minor && l.name===edge.name && l.oneway && !l.link);
  if (prev.length!==through.length || prev.some((l,i)=>l.control!=='none' || l.turns?.some(t=>t!=='none' && t!=='through') ||
      dist(end(l),start(through[i]))>1 || l.length<5)) return;
  const [tip,tail]=edge.medianPocket.guides[0];
  // A distant upstream node would turn the taper into an extra route
  // along the through lane. Require the fork to be close to the paint.
  if (through.some((l,i)=>dist(end(l),start(node.out[i]))>1.5) ||
      dist(end(prev[0]),tail)>32 || dist(tip,end(through[0]))>26 || dist(tip,tail)<20) return;
  return {edge,node,up,prev,next,through,counted};
}

// The apron has one receiving lane and two marked exit queues. Require
// their continuation to be a two-way cross aisle with space for turns.
function lotArms(near,lot,entry) {
  if (!near || near.in.length!==3 || near.out.length!==3) return;
  const [inbound,left,right]=entry.arrows;
  const [,dx,dz]=inbound,at=(p,d)=>[p[0]+dx*d,p[1]+dz*d];
  const dot=p=>(p[0]-lot.x)*dx+(p[1]-lot.z)*dz;
  const cross=p=>(p[0]-lot.x)*dz-(p[1]-lot.z)*dx;
  const order=(group,tip)=>group.toSorted((a,b)=>cross(tip(a))-cross(tip(b)));
  const arrivals=order(near.in,end),departures=order(near.out,start);
  const centre=[lot.x,lot.z],trim=(p,i)=>Math.max(0,(i===1?8:8.9)-dist(p,centre));
  for (const [group,tip] of [[arrivals,end],[departures,start]]) {
    if (group.some((l,i)=>l.length-trim(tip(l),i)<1 || l.control!=='none')) return;
    const dirs=group.map(l=>pointAt(l.points,tip===end?l.length:0));
    const heading=(q,x,z)=>(q.dx*x+q.dz*z)*(tip===end?1:-1);
    if (heading(dirs[0],dz,-dx)<.94 || heading(dirs[1],-dx,-dz)<.94 || heading(dirs[2],-dz,dx)<.94) return;
  }
  const reach=-dot(right[0])-8;
  if (reach<4 || reach>14 || cross(inbound[0])>-3 || cross(inbound[0])< -6 || cross(right[0])<3 || cross(right[0])>6) return;
  const throat=p=>at(p,-dot(p)-8);
  return {arrivals,departures,trim,inbound,left,right,at,throat};
}

export function accessRoutes(edges,ends,inside,lanes,links) {
  for (const main of edges) {
    const entry=main.accessGuide;
    if (!entry?.path || !main.medianPocket) continue;
    const opposite=oppositeDrive(main);
    if (!opposite) continue;
    const far=opposite.a.medianAccess?opposite.a:opposite.b,other=far.edges.find(q=>!q.out && q.edge.medianPocket)?.edge;
    const access=main.b.edges.find(({edge})=>drive(edge) && !away(edge,main.b).medianAccess)?.edge;
    if (!access || !other || main.b.edges.length!==4 || far.edges.length!==4) continue;
    const A=side(main,ends),B=side(other,ends);
    const bay=entry.bays.find(b=>b.arrow),exit=entry.bays.find(b=>b.merge);
    if (!A || !B || !bay || !exit || exit.merge.edge!==A.next ||
        main.length-bay.end>10 || main.length-bay.full>36) continue;
    const {gap}=exit.merge,target=A.node.out.at(-1);
    if (gap.stop<entry.cut-2 || gap.stop>entry.cut+10 || gap.resume-gap.stop<21 || gap.resume-gap.stop>40 ||
        gap.resume>Math.min(exit.full,target.stopAt || target.length)-6) continue;
    const lot=away(access,main.b),back=away(opposite,far),near=ends.get(lot.key),remote=ends.get(back.key);
    if (!remote || !lot.edges.every(q=>q.edge===access || aisle(q.edge)) ||
        remote.in.length!==1 || remote.out.length!==1 || remote.in[0].control!=='none' ||
        dist(end(remote.in[0]),[back.x,back.z])>6 || dist(start(remote.out[0]),[back.x,back.z])>6) continue;
    const arms=lotArms(near,lot,entry);
    if (!arms) continue;
    const {arrivals,departures,trim,inbound,left,right,at,throat}=arms;

    // Keep the whole movement with the opening. The regular lanes it
    // joins still belong to their edge midpoints, often on another tile.
    const key=main.b.key,owns=inside(main.b.x,main.b.z);
    const link=(a,b,turn,junction=key,speed=5,radius=Infinity)=>{
      if (!owns) return;
      const points=connect(a,b,radius);
      links.push({id:`${a.id}=>${b.id}`,from:a.id,to:b.id,turn,points,length:Math.max(.5,lengthOf(points)),
        level:0,speed,width:a.width,cls:a.cls,junction,name:a.name});
    };
    const add=(edge,id,points,control='none',turns)=>{
      const lane=setLine({id:edge.id+'/'+id,edge:edge.id,name:edge.name,cls:edge.cls,service:edge.service || undefined,
        index:0,count:1,speed:edge.service?5:10,width:3.25,level:0,rank:edge.rank,minor:!!edge.service,
        oneway:edge.oneway,left:null,right:null,next:[],control,signal:null,stopAt:0,turns},points);
      if (control!=='none') lane.stopAt=lane.length;
      if (owns) lanes.push(lane);
      return lane;
    };
    // Both halves share one set of conflicts. Keep a straight link across
    // the crossing in every through lane so left turns see opposing cars.
    for (const {node,through} of [A,B]) {
      node.junction=key;
      for (const l of through) setLine(l,slice(l.points,0,l.length-CROSSING));
      for (const l of node.out) trimStart(l,CROSSING);
    }
    const pocket=({edge,node,up,prev,through,counted})=>{
      const [tip,tail]=edge.medianPocket.guides[0];
      const {dx,dz}=pointAt([tail,tip],0),at=(p,d)=>[p[0]+dx*d+dz*1.95,p[1]+dz*d-dx*1.95];
      const feeder=prev[0];
      if (counted) {
        up.out=up.out.filter(l=>l!==counted);
        node.in=through;
        through[0].left=null;
        counted.right=null;
        // A surveyed lane can start right at the first solid stripe.
        // Use the preceding straight for the start of the lane change.
        if (up.in.length===prev.length && up.out.length===through.length && feeder.length>15)
          setLine(feeder,slice(feeder.points,0,feeder.length-12));
      }
      const points=[at(tail,Math.max(0,17-dist(end(feeder),tail))),at(tip,0)];
      const lane=counted?setLine(counted,points):add(edge,'left',points,'yield',['left']);
      lane.control='yield';lane.stopAt=lane.length;lane.speed=10;
      link(feeder,lane,'l',edge.a.key,12);
      return lane;
    };
    const leftA=pocket(A),leftB=pocket(B);
    const [,ux,uz]=bay.arrow;
    const along=(q,d)=>[q[0]+ux*d,q[1]+uz*d];
    const corner=entry.path[0];
    const rim=[corner[0]-uz*bay.width/2,corner[1]+ux*bay.width/2];
    const turn=add(main,'right',[along(rim,entry.cut-bay.full),rim],'none',['right']);
    link(A.prev.at(-1),turn,'r',main.a.key,12);

    // On the lot side the raised splitter divides two exit queues, with
    // one receiving lane on the other side of the dashed guide.
    const into=add(access,'in',[at(inbound[0],2),throat(inbound[0])]);
    const leaveL=add(access,'left',[throat(left[0]),at(left[0],-8)],'stop',['left']);
    const leaveR=add(access,'right',[throat(right[0]),right[0]],'yield',['right']);
    link(turn,into,'r');
    link(leftB,into,'l');
    link(leaveL,B.node.out[0],'l');
    // The right exit runs beside the through road until the break in
    // the edge stripe. Split the receiving lane there for a real merge.
    const [x,z]=exit.walk.outer[0],base=[x+uz*exit.width/2,z-ux*exit.width/2];
    const station=(x-main.b.x)*ux+(z-main.b.z)*uz;
    const join=Math.max(station,gap.stop,CROSSING)+6;
    const first=setLine({...target,id:target.id+'~entry',left:null,next:[],control:'none',signal:null,stopAt:0},
      slice(target.points,0,join-CROSSING));
    if (owns) lanes.push(first);
    A.node.out[A.node.out.length-1]=first;
    trimStart(target,gap.resume-CROSSING);
    const merge=add(A.next,'merge',[base,along(base,join-station)],'yield');
    link(leaveR,merge,'r');
    link(merge,target,'s',key+'/merge',9);
    link(first,target,'s',key+'/merge',target.speed);

    // The far drive is narrower. It leads straight into an aisle.
    const axis=opposite.a===far?opposite.points:opposite.points.toReversed();
    const offset=(s,k)=>{const q=pointAt(axis,s);return [q.x-q.dz*k,q.z+q.dx*k];};
    const enter=add(opposite,'in',[offset(10,1.45),offset(opposite.length-2,1.45)]);
    const out=add(opposite,'out',[offset(opposite.length-2,-1.45),offset(10,-1.45)],'stop');
    link(leftA,enter,'l');
    link(B.through.at(-1),enter,'r',key,4,4.5);
    link(out,B.node.out.at(-1),'r',key,4,4.5);
    link(out,A.node.out[0],'l');
    link(enter,remote.out[0],'s',back.key);
    link(remote.in[0],out,'s',back.key);
    remote.in=[];

    // Leave room for the inside turns around the ends of the planting.
    for (const [i,l] of arrivals.entries()) {
      setLine(l,slice(l.points,0,l.length-trim(end(l),i)));
      if (i!==2) link(l,leaveL,['l','s'][i],lot.key,3);
      if (i!==0) link(l,leaveR,i===1?'s':'r',lot.key,3);
    }
    for (const [i,l] of departures.entries()) {
      trimStart(l,trim(start(l),i));
      link(into,l,['r','s','l'][i],lot.key,3);
    }
    for (const [i,a] of arrivals.entries()) for (const [j,b] of departures.entries()) {
      if (i!==j) link(a,b,Math.abs(i-j)===2?'s':i<j?'r':'l',lot.key,3);
    }
    near.in=[];
  }
}
