// A signal faces the approaching traffic. Its arm crosses the lanes on the far side,
// which need not line up with the lanes at the stop bar.
import {pointAt} from '../../core/line.js';
import {laneOffsets} from '../roads/offsets.js';
import {sidesAt} from '../roads/sections.js';
import {CROSSWALK} from '../roads/control.js';
import {crossingOf} from '../streetscape/crossings.js';

function departure(legs,arm,ex,ez) {
  let best=null,score=.75;
  for (const q of legs) {
    if (q.arm.inner || !q.arm.leaves || q.arm.edge===arm.edge || q.arm.edge.link) continue;
    const d=q.arm.dir[0]*ex+q.arm.dir[1]*ez;
    if (d>score) {best=q;score=d;}
  }
  if (!best) return null;
  // A slip merge can belong to the signal cluster. Follow its main carriageway
  // back to the junction crosswalk, even though that piece has no control of its own.
  if (legs.some(q=>q.node===best.node && q.arm.edge.link && q.arm.control==='yield')) {
    for (const {arm:a} of legs) {
      if (!a.inner || !a.leaves || a.edge.link || (a.out?a.edge.b:a.edge.a)!==best.node || a.dir[0]*ex+a.dir[1]*ez<=.75) continue;
      if (a.crosswalk && a.line) return a;
      // The crossing planner records the line on just one end of an inner edge.
      const other=legs.find(q=>q.arm.edge===a.edge && q.arm!==a && q.arm.crosswalk)?.arm.line;
      if (other) return {...a,crosswalk:true,line:{s:a.edge.length-other.s,k:other.k}};
    }
  }
  return best.arm;
}

// Match consecutive through lanes. A turn bay with no lane opposite keeps its
// head one lane beyond the through group, on the same side as the bay.
function targets(incoming,turns,receiving) {
  if (!receiving.length) return incoming;
  const extra=incoming.length-receiving.length;
  let start=0,bays=Infinity,error=Infinity;
  for (let i=Math.min(0,extra);i<=Math.max(0,extra);i++) {
    let count=0,cost=0;
    for (let j=0;j<incoming.length;j++) {
      if (receiving[j-i]==null) continue;
      cost+=Math.abs(incoming[j]-receiving[j-i]);
      const t=turns?.[j];
      if (extra>0 && t?.length && t.every(v=>/^(left|right|sharp_left|sharp_right|reverse)$/.test(v))) count++;
    }
    if (count<bays || count===bays && cost<error) {start=i;bays=count;error=cost;}
  }
  return incoming.map((v,i)=>{
    const j=Math.max(0,Math.min(receiving.length-1,i-start));
    return receiving[j]+v-incoming[j+start];
  });
}

export function signalSite(plan,arm,legs,p,fits) {
  const ex=-p.dx,ez=-p.dz,rx=p.dz,rz=-p.dx,dir=arm.out?'backward':'forward';
  const lanes=laneOffsets(arm.edge)[dir],turns=arm.edge.turns?.[dir];
  if (!lanes.length) return null;
  const far=departure(legs,arm,ex,ez);
  const stations=[],walk=far?.crosswalk && far.line && crossingOf(far);
  if (far) {
    const {edge,out}=far,points=out?edge.points:edge.points.toReversed();
    const offsets=laneOffsets(edge)[out?'forward':'backward'];
    // Try either side of the landing. On a slip island the wider end is
    // usually towards the junction. A painted nose offers no standing room.
    const steps=walk?(far.inner?[-2.5,2.5,-4,4,6]:[2.5,-2.5,4,-4,6]):[1.5,0,3,-1.5];
    for (const step of steps) {
      const s=Math.min(edge.length,Math.max(0,(walk?walk.s:far.trim)+step));
      const q=pointAt(points,s),dot=q.dx*ex+q.dz*ez;
      if (dot<.6) continue;
      const lat=(q.x-p.x)*rx+(q.z-p.z)*rz;
      const [left,right]=sidesAt(edge,out?s:edge.length-s);
      // Distances along the horizontal mast arm, including skew to the departure.
      const heads=targets(lanes,turns?.length===lanes.length?turns:null,offsets.map(o=>lat+o/dot));
      stations.push({x:q.x,z:q.z,left:(out?left:right)/dot,right:(out?right:left)/dot,heads:heads.map(h=>h-lat)});
    }
  } else {
    // A tee: mirror the stop bar across the nearby junction nodes.
    const near=[...new Set(legs.filter(q=>!q.arm.inner).map(q=>q.node))].filter(n=>Math.hypot(n.x-plan.node.x,n.z-plan.node.z)<25);
    const mid=near.reduce((v,n)=>v+(n.x-p.x)*ex+(n.z-p.z)*ez,0)/near.length;
    for (const back of [0,1.5,3,-1.5]) {
      const depth=Math.max(6,2*mid-1)-back;
      stations.push({x:p.x+ex*depth,z:p.z+ez*depth,left:arm.edge.half,right:arm.edge.half,heads:lanes});
    }
  }
  let partial=null;
  for (const side of [1,-1]) {
    if (partial) return partial;
    const limit=side===1 && far?.inner?14:9;
    for (let gap=.7;gap<limit;gap+=.4) for (const q of stations) {
      const out=side===1?q.right+gap:-q.left-gap,x=q.x+rx*out,z=q.z+rz*out;
      // Keep the post clear of a skewed crossing where it reaches the kerb.
      if (walk) {
        const along=(x-walk.x)*walk.dx+(z-walk.z)*walk.dz,across=(z-walk.z)*walk.dx-(x-walk.x)*walk.dz;
        if (Math.abs(along-walk.k*across)<CROSSWALK/2+.5) continue;
      }
      if (!fits(x,z)) continue;
      if (side===-1) return {pole:[x,z],distances:[],reach:.6};
      const indices=[],distances=[];
      q.heads.slice(0,5).forEach((v,i)=>{if (out-v>=.6 && out-v<=24) {indices.push(i);distances.push(out-v);}});
      if (distances.length<=(partial?.distances.length ?? 0)) continue;
      const site={pole:[x,z],distances,indices,reach:Math.min(24,Math.max(...distances)+.4)};
      if (distances.length===Math.min(5,lanes.length)) return site;
      // A wider stance may also carry the outer turn head. Keep the best safe arm if it cannot.
      partial=site;
    }
  }
  return null;
}
