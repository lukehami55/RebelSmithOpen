import {say} from './geo.js';

// The resident lanes carry actual deck heights. Map tile layers alone don't tell
// us which road the player is on, especially where two ramps share a layer.
function projections(index,{x,z},radius,visit) {
  for (const lane of index.nearby(x,z,radius)) {
    if (lane.temp || lane.gone) continue;
    const {points,cum}=lane;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],len=cum[i]-cum[i-1];
      if (len<.01) continue;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(len*len)));
      const d2=(x-a[0]-dx*t)**2+(z-a[2]-dz*t)**2;
      if (d2>=radius*radius) continue;
      const y=a[1]+(b[1]-a[1])*t;
      if (Number.isFinite(y)) visit(lane,cum[i-1]+t*len,d2,y,dx/len,dz/len);
    }
  }
}

export function roadAt(index,focus,yaw) {
  let best=null,score=Infinity,low=Infinity,high=-Infinity;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  projections(index,focus,38,(lane,s,d2,y,dx,dz)=>{
    if (d2<((lane.width ?? 3.5)/2+1)**2) {low=Math.min(low,y);high=Math.max(high,y);}
    const dy=focus.y-y;
    if (Math.abs(dy)>3) return;
    const facing=fx*dx+fz*dz,cost=d2+dy*dy*2+4*(1-facing);
    if (cost<score) {best={lane,s,d2,facing,y};score=cost;}
  });
  if (best && best.d2<=9) {
    const above=high>best.y+2.5,below=low<best.y-2.5;
    best.deck=above && below?'Middle':above?'Lower':below?'Upper':best.lane.level>0?'Bridge':'';
  }
  return best;
}

function successors(lane) {
  const end=lane.points.at(-1);
  return lane.nextLanes.filter(n=>!n.gone && !n.temp && n.turn!=='u' &&
    Math.abs(n.points[0][1]-end[1])<2 && Math.hypot(n.points[0][0]-end[0],n.points[0][2]-end[2])<6);
}

// 2D map picks use the same top surface as the waypoint beacon. A road
// directly below a bridge must not give the bridge pin its name.
export function pinName(index,point,ground) {
  if (!ground || ground.provisional) return index.nearest(point.x,point.z,60,l=>!l.isLink)?.lane.name;
  let name='',best=Infinity;
  projections(index,point,60,(lane,s,d2,y)=>{
    if (!lane.isLink && Math.abs(ground.y-y)<2 && d2<best) {best=d2;name=lane.name;}
  });
  return name;
}

// Only route to a nearby, loaded road. A hidden or unresolved mark, two
// overlapping decks with no height, and a destination behind the car on
// the same lane all retain the ordinary approach trace.
function localRoute(index,hit,mark) {
  if (!mark || mark.hidden || mark.distance>1200) return null;
  const height=mark.sure?mark.want ?? mark.y:null,targets=new Map();
  projections(index,mark,15,(lane,s,d2,y)=>{
    if (lane.isLink || height!=null && Math.abs(y-height)>2 || d2>=(targets.get(lane)?.d2 ?? Infinity)) return;
    targets.set(lane,{s,d2,y});
  });
  const closest=[...targets.values()].sort((a,b)=>a.d2-b.d2)[0];
  if (!closest) return null;
  for (const [lane,p] of targets) {
    if (Math.sqrt(p.d2)>Math.sqrt(closest.d2)+3.5) targets.delete(lane);
    else if (Math.abs(p.y-closest.y)>2.5) return null;
  }
  // A bounded A* on directed links. No traffic gap repairs, U-turns or
  // cross-lane teleports. Rebuild from the live match after a missed turn.
  const start={lane:hit.lane,d:-hit.s,score:0,prev:null};
  const queue=[start],best=new Map([[hit.lane,start.d]]);
  for (let count=0;queue.length && count<384;count++) {
    let k=0;
    for (let i=1;i<queue.length;i++) if (queue[i].score<queue[k].score) k=i;
    const node=queue[k],{lane,d}=node;
    queue[k]=queue.at(-1);queue.pop();
    if (d!==best.get(lane)) continue;
    const goal=targets.get(lane);
    if (goal && d+goal.s>=0 && d+goal.s<=1800) {
      const lanes=[];
      for (let p=node;p;p=p.prev) lanes.push(p.lane);
      return {lanes:lanes.reverse(),end:goal.s};
    }
    const distance=d+lane.length;
    if (distance>1800) continue;
    for (const n of successors(lane)) {
      if (distance>=(best.get(n) ?? Infinity)) continue;
      const [x,,z]=n.points[0];
      best.set(n,distance);
      queue.push({lane:n,d:distance,score:distance+Math.hypot(mark.x-x,mark.z-z),prev:node});
    }
  }
  return null;
}

function instruction(lanes,start,reach) {
  let d=-start;
  for (let i=0;i<lanes.length-1;i++) {
    const lane=lanes[i],next=lanes[i+1];
    d+=lane.length;
    if (d>reach) break;
    if (lane.isLink) continue;
    const options=successors(lane);
    if (next.turn==='l' || next.turn==='r') return {action:next.turn==='l'?'Left':'Right',d};
    if (options.length<2) continue;
    // OSM frequently marks both arms of a shallow split as straight.
    // Compare where they actually lead in the incoming lane's frame.
    const a=lane.points.at(-2),b=lane.points.at(-1);
    const angle=n=>{
      const p=(n.isLink?n.nextLanes[0]:n)?.points;
      if (!p) return NaN;
      const q=p.find(v=>Math.hypot(v[0]-b[0],v[2]-b[2])>=15) ?? p.at(-1);
      const dx=b[0]-a[0],dz=b[2]-a[2],x=q[0]-b[0],z=q[2]-b[2];
      return Math.atan2(dx*z-dz*x,dx*x+dz*z);
    };
    const other=options.filter(n=>n!==next).map(angle),chosen=angle(next);
    const action=chosen<Math.min(...other)-.07?'Keep left':chosen>Math.max(...other)+.07?'Keep right':Math.abs(chosen)<.2?'Straight':'Fork';
    return {action,d};
  }
  return null;
}

// Without a connected route, trace only unambiguous successors.
export function approach(hit,speed,index,mark) {
  if (!hit || hit.d2>36 || hit.facing<.35) return null;
  const lanes=[],reach=Math.max(90,speed*6);
  const route=index && hit.d2<=9 && localRoute(index,hit,mark);
  if (route) return {...route,start:hit.s,fork:null,cue:instruction(route.lanes,hit.s,reach)};
  let lane=hit.lane,d=-hit.s;
  while (lane && d<reach && lanes.length<16 && !lanes.includes(lane)) {
    lanes.push(lane);
    d+=lane.length;
    if (d>reach) break;
    const next=successors(lane);
    if (next.length>1) {
      const roads=new Set(next.map(n=>(n.isLink?n.nextLanes[0]:n)?.edge).filter(e=>e!=null));
      if (roads.size>1 && (lane.freeway || lane.link || lane.cls==='motorway')) return {lanes,fork:d};
      break;
    }
    lane=next[0];
  }
  return {lanes,fork:null};
}

export function laneLabel(hit) {
  if (!hit || hit.d2>9) return '';
  const {lane,deck}=hit;
  if (lane.oneway && hit.facing<-.75) return 'Wrong way';
  if (hit.facing<.35) return '';
  const position=lane.count>1 && Number.isInteger(lane.index)?'Lane '+(lane.index+1)+'/'+lane.count:'';
  return [deck,position].filter(Boolean).join(' · ');
}

export function nextTurn(road,units) {
  if (road?.cue) return road.cue.action+' · '+say(road.cue.d,units);
  return road?.fork!=null?'Fork in '+say(road.fork,units):'';
}
