// Drivable lanes with connections. Points are [x,z], with a height on decks; World adds the rest.
import {dist,slice,lengthOf,pointAt,project,samples,tidy} from '../../core/line.js';
import {flareAt,laneLine} from './flare.js';
import {isMinor} from './network.js';
import {laneOffsets} from './offsets.js';
import {openRuns} from './indoors.js';
import {easedLane,joins} from './sections.js';
import {accessRoutes} from './access-routes.js';
export {laneOffsets};

/** Enough points that straight lines between them stay on the road; decks carry their own height. */
export function settleLine(points,{field,padded,structures}={},deck=null) {
  if (deck) return samples(points,5).map(p=>[p.x,p.z,structures.height(deck,p.x,p.z)+.015]);
  if (!field) return points;
  const list=samples(points,2),known=p=>p.x>padded[0]+2 && p.x<padded[2]-2 && p.z>padded[1]+2 && p.z<padded[3]-2;
  const height=list.map(p=>known(p)?field.base(p.x,p.z):null),out=[[list[0].x,list[0].z]];
  let from=0;
  for (let i=1;i<list.length;i++) {
    const last=i===list.length-1;
    let keep=last || list[i+1].s-list[from].s>14 || height[i+1]===null && list[i+1].s-list[from].s>5;
    // Nor a chord more than a degree off the curve where it ends (about 2 degrees of turn at a kept point), so a curve stays a curve for the cars
    // that follow it.
    if (!keep) {const a=list[from],b=list[i+1],ux=b.x-a.x,uz=b.z-a.z;keep=Math.abs(Math.atan2(ux*list[i+1].dz-uz*list[i+1].dx,ux*list[i+1].dx+uz*list[i+1].dz))>.018;}
    if (!keep) {
      const a=list[from],b=list[i+1],flat=height[from]!==null;
      for (let k=from+1;k<=i && !keep;k++) {
        const t=(list[k].s-a.s)/(b.s-a.s);
        keep=Math.hypot(a.x+(b.x-a.x)*t-list[k].x,a.z+(b.z-a.z)*t-list[k].z)>.06 ||
          flat && height[k]!==null && Math.abs(height[from]+(height[i+1]-height[from])*t-height[k])>.06;
      }
    }
    if (keep) {out.push([list[i].x,list[i].z]);from=i;}
  }
  return out;
}

// OSM turn:lanes words, as the link turns they allow.
const TURN={left:'l',slight_left:'ls',sharp_left:'l',through:'s',right:'r',slight_right:'rs',sharp_right:'r',reverse:'u',merge_to_left:'s',merge_to_right:'s',none:'s'};
const allows=(turns,turn)=>turns.some(t=>(TURN[t] ?? 's').includes(turn));
/** A lane's surveyed turns (left to right in its direction of travel), where the survey counted as many lanes as it has. They hold
 *  at the end of the mapped way only: where the same way carries on past a node, the lane goes on as it is. */
function turnsOf(edge,dir,count,i) {
  const list=edge.turns?.[dir==='f'?'forward':'backward'],node=dir==='f'?edge.b:edge.a;
  if (list?.length!==count || !edge.a.bayJoint && edge.osm && node.edges.some(q=>q.edge!==edge && q.edge.osm===edge.osm)) return null;
  return list[i];
}

// Paint and stop lines continue past minor entrances. Vehicle paths need
// space to turn before reaching the centre of the opening, on BOTH roads.
function laneTrim(e,n,trim) {
  if (!n.accessRadius) return trim;
  const reach=isMinor(e)?Math.max(...n.edges.map(q=>q.edge.half))+2:n.accessRadius+2.8;
  return Math.max(trim,Math.min(e.length*.4,reach));
}

// At a skew crossing of two divided streets the two left turns may
// have very unequal room on a short internal lane. Balance its ends
// along the same tangent, keeping the lane and both connections intact.
function balanceTurns(ends,short) {
  const along=(p,v,d)=>[p[0]+v.dx*d,p[1]+v.dz*d];
  const moves=[];
  for (const {lane,from,to} of short) {
    const p=lane.points[0],q=lane.points.at(-1),v=pointAt(lane.points,0);
    const room=(list,start)=>{
      let reach=Infinity;
      for (const other of list) {
        if (other.index || other.minor || other.link || other.edge===lane.edge) continue;
        const u=pointAt(other.points,start?other.length:0),cross=v.dx*u.dz-v.dz*u.dx;
        if (start?cross<.6:cross>-.6) continue;
        const [x,z]=start?p:q;
        const t=((u.x-x)*u.dz-(u.z-z)*u.dx)/cross;
        reach=Math.min(reach,start?-t:t);
      }
      return reach;
    };
    const before=room(ends.get(from.key).in,true),after=room(ends.get(to.key).out,false);
    if (Math.min(before,after)>=2 || Math.max(before,after)<1) continue;
    const d=Math.max(-1.8,Math.min(1.8,(Math.min(4,after)-Math.min(4,before))/2));
    moves.push([lane,[along(p,v,d),along(q,v,d)]]);
  }
  for (const [lane,points] of moves) lane.points=points;
}

// Connect two travel tangents with a circular return, extending the
// shorter sweep with straight leads. A single chord-scaled Bezier bulges
// backwards when one tangent intersects very near the end of the other.
export function turnArc(p,q,dx,dz,ex,ez) {
  const cross=dx*ez-dz*ex,dot=dx*ex+dz*ez;
  if (Math.abs(cross)<.55) return null;
  const x=q[0]-p[0],z=q[1]-p[1],a=(x*ez-z*ex)/cross,b=(dx*z-dz*x)/cross;
  const reach=Math.min(a,b);
  if (reach<1 || Math.max(a,b)>30) return null;
  const angle=Math.atan2(cross,dot),radius=reach/Math.tan(Math.abs(angle)/2);
  const points=[],start=a-reach,finish=b-reach;
  const lead=[p[0]+dx*start,p[1]+dz*start],r=radius*Math.sign(cross);
  for (let i=0,m=Math.ceil(start/1.5);i<m;i++) points.push([p[0]+dx*start*i/m,p[1]+dz*start*i/m]);
  const steps=Math.max(Math.ceil(Math.abs(angle)/.15),Math.ceil(radius*Math.abs(angle)/1.4));
  for (let i=0;i<=steps;i++) {
    const t=angle*i/steps,u=r*Math.sin(t),v=r*(1-Math.cos(t));
    points.push([lead[0]+dx*u-dz*v,lead[1]+dz*u+dx*v]);
  }
  for (let i=Math.ceil(finish/1.5)-1,m=i+1;i>=0;i--) points.push([q[0]-ex*finish*i/m,q[1]-ez*finish*i/m]);
  points[points.length-1]=q.slice(0,2);
  return {points,radius};
}

// The two tangents can miss at an acute fork. Use the tightest sampled
// radius to slow the vehicle through the fallback curve as well.
function minimumRadius(points) {
  let radius=Infinity;
  for (let i=2;i<points.length;i++) {
    const a=points[i-2],b=points[i-1],c=points[i];
    const area2=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    if (area2>.0001) radius=Math.min(radius,dist(a,b)*dist(b,c)*dist(a,c)/(2*area2));
  }
  return radius;
}

// A loop is entered on the right and left across the stem. Follow the
// circulating lane all the way around, never the normal short dead-end U.
function aroundIsland({x,z,radius,island},a,b) {
  const r=(radius+island)/2,angle=p=>Math.atan2(p[1]-z,p[0]-x);
  const start=angle(a),sweep=(start-angle(b)+2*Math.PI)%(2*Math.PI);
  const steps=Math.max(24,Math.ceil(r*sweep/1.45)),points=[a];
  for (let i=1;i<steps;i++) {
    const theta=start-sweep*i/steps;
    points.push([x+r*Math.cos(theta),z+r*Math.sin(theta)]);
  }
  points.push(b);
  return {points};
}

export function buildLanes(network,controls,bounds,ground={}) {
  const {structures}=ground,onDeck=edge=>edge.bridge && structures?.has(edge)?edge:null,deckOf=new Map();
  const lanes=[],links=[],short=[];
  // Round a corner a lane swings wider than its street: keep it off the walls there.
  const offWalls=(points,edge)=>network.clear && isMinor(edge) && !edge.bridge?tidy(samples(points,1.6).map((p,i,l)=>i && i<l.length-1?network.clear(p.x,p.z):[p.x,p.z]),.06):points;
  const inside=(x,z)=>x>=bounds[0] && x<bounds[2] && z>=bounds[1] && z<bounds[3];
  const ends=new Map(); // node.key -> {in:[lane], out:[lane]}
  const register=(node,kind,lane)=>{
    if (!ends.has(node.key)) ends.set(node.key,{node,in:[],out:[]});
    ends.get(node.key)[kind].push(lane);
  };
  for (const edge of network.edges) {
    if (edge.service==='driveway' || edge.cls==='track' || edge.cls==='unknown' || edge.length<.8) continue;
    const {forward,backward,width}=laneOffsets(edge);
    for (const [dir,list] of [['f',forward],['b',backward]]) {
      const base=dir==='f'?edge.points:edge.points.toReversed();
      const [from,to]=dir==='f'?[edge.a,edge.b]:[edge.b,edge.a];
      let t0=laneTrim(edge,from,dir==='f'?edge.trimA:edge.trimB);
      const trim=laneTrim(edge,to,dir==='f'?edge.trimB:edge.trimA);
      // A median crossover may have only a couple of metres between
      // the trims. Let each direction enter a little farther along it,
      // so the left turn can meet its tangent before the lane starts.
      const inner=!edge.link && !edge.bridge && edge.length<32 && controls.get(from.key)?.arms.some(a=>a.edge===edge && a.inner);
      if (inner) t0+=Math.min(2.5,Math.max(0,edge.length-t0-trim-1));
      // Start the two routes far enough back to enter the turn pocket
      // before its arrow. Otherwise the routing node would connect two
      // parallel lanes with a sideways link at the very end of the pocket.
      const approach=to.gore && to.channelised && !edge.link && to.edges.some(q=>q.out && q.edge.pocket);
      const fork=to.gore && !edge.link && to.edges.some(q=>q.out && q.edge.turnFit && !q.edge.pocket);
      const t1=approach || fork?Math.max(trim,Math.min(approach?30:14,edge.length*.42)):trim;
      // A lane turns back within the pavement of a dead end, not beyond it.
      const turn=n=>n.loop?Math.min(edge.length-1,dist([n.x,n.z],[n.loop.x,n.loop.z])+(n.loop.radius+n.loop.island)/2):n.edges.length===1?Math.min(edge.cls==='residential'?2.5:4.2,edge.length*.3):0;
      // What runs on inside a building carries no lane there: a lane ends at the wall and another may start beyond it.
      const openSlip=edge.turnFit && !edge.pocket && from.gore;
      const s0=Math.max(t0,turn(from),openSlip?Math.min(14,edge.length*.25):0),s1=edge.length-Math.max(t1,turn(to)),open=openRuns(dir==='f' || !edge.indoor?edge:{indoor:edge.indoor.map(([a,b])=>[edge.length-b,edge.length-a]).reverse()},s0,s1);
      for (const [k,[o0,o1]] of open.entries()) {
      const trimmed=slice(base,o0,o1),starts=o0===s0,ends=o1===s1;
      if (trimmed.length<2 || lengthOf(trimmed)<.6) continue;
      const entry=joins(edge)[dir==='f'?'a':'b'];
      const group=list.map((offset,i)=>({id:`${edge.id}/${dir}${i}${starts?'':`~${k}`}`,points:settleLine(offWalls(easedLane(edge,trimmed,offset,dir,i,o0,(points,off)=>laneLine(edge,points,off,o0,dir==='b'),!edge.oneway && (edge.flareA || edge.flareB)?flareAt:null),edge),ground,onDeck(edge)),speed:edge.speed,width,cls:edge.cls,
        edge:edge.id,name:edge.name,index:i,count:list.length,level:edge.bridge?edge.level || 1:0,left:null,right:null,next:[],control:'none',stopAt:0,signal:null,
        rank:edge.rank,minor:isMinor(edge),aadt:edge.aadt,counted:edge.counted,density:edge.density,rural:edge.rural,freeway:edge.freeway,link:edge.link,oneway:edge.oneway,service:edge.service || undefined,
        ...(turnsOf(edge,dir,list.length,i)?{turns:turnsOf(edge,dir,list.length,i)}:{})}));
      group.forEach((lane,i)=>{
        // A bay cut into a wide approach only carries a car beyond its
        // tapered nose. Earlier stations still belong to opposing traffic.
        if (starts && entry?.opens && !i && edge.turns?.[dir==='f'?'forward':'backward']?.[0]?.some(v=>/left|reverse/.test(v))) {
          const start=Math.max(0,entry.reach*.8-o0);
          if (start<lengthOf(lane.points)-1) lane.points=slice(lane.points,start,lengthOf(lane.points));
        }
        lane.left=group[i-1]?.id ?? null;
        lane.right=group[i+1]?.id ?? null;
        lane.length=lengthOf(lane.points);
        if (inner && !i && starts && ends && lane.points.length===2 && lane.length<4)
          short.push({lane,from,to});
        const arm=controls.get(to.key)?.arms.find(a=>a.edge===edge && a.end===(dir==='f'?'b':'a'));
        if (ends && (arm?.control==='stop' || arm?.control==='signal' || arm?.control==='yield')) {
          lane.control=arm.control;
          // Behind the painted bar (roads/control.js stopLine), measured from the lane's end at the arm's trim.
          const stop=arm.stop ?? arm.trim+(arm.crosswalk?4.6:1.4);
          lane.stopAt=Math.max(1,lane.length-Math.max(0,stop-(to.accessRadius?t1:arm.trim)));
          if (arm.control==='signal') lane.signal={node:controls.get(to.key).cluster,phase:arm.phase,x:to.x,z:to.z};
        }
        deckOf.set(lane.id,onDeck(edge));
        if (starts) register(from,'out',lane);
        if (ends) register(to,'in',lane);
      });
      const mid=pointAt(edge.points,edge.length/2);
      if (inside(mid.x,mid.z)) lanes.push(...group);
      }
    }
  }
  balanceTurns(ends,short);
  accessRoutes(network.edges,ends,inside,lanes,links);
  for (const {node,in:incoming,out,junction=node.key} of ends.values()) {
    if (!inside(node.x,node.z)) continue;
    for (const a of incoming) {
      const end=a.points.at(-1),prev=a.points.at(-2),l=Math.hypot(end[0]-prev[0],end[1]-prev[1]) || 1;
      const dx=(end[0]-prev[0])/l,dz=(end[1]-prev[1])/l;
      const options=[];
      for (const b of out) {
        const reverse=b.edge===a.edge;
        if (reverse && out.some(o=>o.edge!==a.edge)) continue;
        const s=b.points[0],n=b.points[1],m=Math.hypot(n[0]-s[0],n[1]-s[1]) || 1,ex=(n[0]-s[0])/m,ez=(n[1]-s[1])/m;
        const cross=dx*ez-dz*ex,dot=dx*ex+dz*ez;
        // The other half of a divided roundabout approach is reached by circulating.
        if (dot<-.55 && node.edges.some(q=>q.edge.id===a.edge && q.edge.roundApproach && q.edge.oneway) &&
          node.edges.some(q=>q.edge.id===b.edge && q.edge.roundApproach && q.edge.oneway) && out.length>1) continue;
        // A tangent branch looks straight at its first point. Its lane
        // assignment comes from the fork and merge, not the local bearing.
        const slip=b.link && node.gore && node.edges.some(q=>q.edge.id===b.edge && q.edge.turnFit);
        const merge=a.link && node.merge && node.edges.some(q=>q.edge.id===a.edge && q.edge.turnFit);
        const returnLeg=dot<-.94 && a.oneway && b.oneway && !a.link && !b.link && a.name && a.name===b.name;
        if (returnLeg && a.index!==0) continue;
        const turn=reverse || returnLeg?'u':slip || merge || node.exchange && b.link?'r':dot>.75?'s':cross>0?'r':'l';
        options.push({b,turn,ex,ez,slip});
      }
      const edges=new Set(options.map(o=>o.b.edge)),told=a.turns && options.some(o=>allows(a.turns,o.turn));
      for (const target of edges) {
        const group=options.filter(o=>o.b.edge===target).sort((p,q)=>p.b.index-q.b.index);
        const {turn}=group[0];
        // Surveyed turn lanes say which lane goes where; else lane 0 (nearest the centreline) turns left and the last right.
        const implied=group[0].slip && a.index===a.count-1 && a.turns?.every(t=>t==='none');
        if (told && !implied) {if (!allows(a.turns,turn) && !(turn==='u' && allows(a.turns,'l'))) continue;}
        else if (turn==='l' && a.index!==0) continue;
        else if (turn==='r' && a.index!==a.count-1) continue;
        // Straight on keeps its line: the lane that starts nearest to where this one ends.
        const aside=o=>Math.abs((o.b.points[0][0]-end[0])*-dz+(o.b.points[0][1]-end[1])*dx);
        const pickOne=turn==='l' || turn==='u'?group[0]:turn==='r'?group.at(-1):group.reduce((p,q)=>aside(q)<aside(p)-.2?q:p);
        // A lane that ends where its street narrows leads nowhere straight on: traffic changes lanes before it (left/right).
        if (turn==='s' && a.count>group.length && !a.minor && aside(pickOne)>a.width*.7) continue;
        const s=pickOne.b.points[0],gap=Math.hypot(s[0]-end[0],s[1]-end[1]);
        const corner=(turn==='l' || turn==='r') && !(a.minor && pickOne.b.minor) && !a.level && !pickOne.b.level;
        const arc=turn==='u' && node.loop?aroundIsland(node.loop,end,s):corner && !(a.link || pickOne.b.link) &&
          turnArc(end,s,dx,dz,pickOne.ex,pickOne.ez);
        const points=arc?.points ?? [],k=turn==='u'?Math.max(4,gap):gap*.42;
        const steps=turn==='u' && a.edge!==pickOne.b.edge?18:corner?Math.max(16,Math.ceil(gap/.8)):Math.max(2,Math.ceil(gap/1.8));
        // Straight on where the next lane begins a hand's breadth behind where this one ends (the inside of a bend whose pieces
        // differ in offset): a curve between them would run backwards, so the link has no length and traffic steps the gap.
        const behind=turn==='s' && gap<.6 && (s[0]-end[0])*dx+(s[1]-end[1])*dz<.02;
        if (!arc) for (let i=0;i<=steps;i++) {
          if (behind) {points.push([...end],[...end]);break;}
          const t=i/steps,q=1-t;
          const c1=[end[0]+dx*k,end[1]+dz*k],c2=[s[0]-pickOne.ex*k,s[1]-pickOne.ez*k];
          const at=[0,1].map(j=>end[j]*q*q*q+3*c1[j]*q*q*t+3*c2[j]*q*t*t+s[j]*t*t*t);
          points.push(at);
        }
        if (a.minor && network.clear) for (let i=1;i<points.length-1;i++) points[i]=network.clear(...points[i]);
        // A link on or onto a deck rides it.
        const decks=[deckOf.get(a.id),deckOf.get(pickOne.b.id)].filter(Boolean);
        if (decks.length) for (const p of points) for (const d of decks) if (project(d.points,p[0],p[1]).distance<d.half) {p[2]=structures.height(d,p[0],p[1])+.015;break;}
        let speed=turn==='s'?Math.min(a.speed,pickOne.b.speed):turn==='u'?3:turn==='r'?5.5:6.5;
        if (corner) speed=Math.min(speed,Math.max(1.5,Math.sqrt(2.8*(arc?.radius ?? minimumRadius(points)))));
        links.push({id:`${a.id}=>${pickOne.b.id}`,from:a.id,to:pickOne.b.id,turn,points,length:Math.max(.5,lengthOf(points)),level:decks.length?1:0,
          speed,width:a.width,cls:a.cls,junction,name:a.name});
      }
    }
  }
  return {lanes,links};
}
