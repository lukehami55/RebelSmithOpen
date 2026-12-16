// A signal faces the approaching traffic. Its arm crosses the lanes on the far side,
// which need not line up with the lanes at the stop bar.
import {pointAt} from '../../core/line.js';
import {laneOffsets} from '../roads/offsets.js';
import {sidesAt} from '../roads/sections.js';
import {CROSSWALK} from '../roads/control.js';
import {crossingOf} from '../streetscape/crossings.js';
import {insideRing} from '../../world/clearance.js';

// A roundabout splitter serves both directions on the same approach.
// Its outer end faces incoming cars. Test the finished island after cuts,
// keeping the sign upstream of the pedestrian gap and out of the apron.
export function splitterMarker(tile,i,put) {
  if (i.paint || i.form!=='splitter' || !(i.curb>0)) return null;
  let centre=null,d=44;
  for (const q of tile.streetIslands) if (q.form==='roundabout') {
    const r=Math.hypot(i.x-q.x,i.z-q.z);
    if (r>5 && r<d) {centre=q;d=r;}
  }
  if (!centre) return null;
  const dx=(i.x-centre.x)/d,dz=(i.z-centre.z)/d;
  // A flush pedestrian cut divides the same splitter into two polygons.
  // Only the piece furthest upstream owns the marker.
  if (tile.streetIslands.some(j=>{
    if (j===i || j.form!=='splitter' || j.paint) return false;
    const x=j.x-i.x,z=j.z-i.z,along=x*dx+z*dz;
    return along>1 && along<21 && Math.abs(x*dz-z*dx)<3;
  })) return null;
  let nose=0;
  for (const [x,z] of i.outer) nose=Math.max(nose,(x-i.x)*dx+(z-i.z)*dz);
  const on=(x,z)=>insideRing(i.outer,x,z) && !i.holes?.some(h=>insideRing(h,x,z));
  if (nose<1.65) return null;
  for (let s=nose-.8;s>=Math.max(-.4,nose-4);s-=.45) {
    const x=i.x+s*dx,z=i.z+s*dz;
    if (!on(x,z) || !on(x-dx,z-dz) || !on(x+dz*.53,z-dx*.53) || !on(x-dz*.53,z+dx*.53)) continue;
    // The taper between diverging lanes can be hardstand or a narrow
    // unpaved verge. Require traffic pavement on both flanks in that case.
    const beyond=tile.surfaceAt(x+dx*(nose-s+1),z+dz*(nose-s+1));
    if (beyond!=='road' && !((beyond==='hard' || beyond==='ground') && [-1,1].every(k=>
      [3,4.5,6].some(a=>tile.surfaceAt(x+dz*k*a,z-dx*k*a)==='road')))) continue;
    const yaw=Math.atan2(dx,dz);
    if (put.clear(x,z,3.5) && put.fits('sign.route',x,z,yaw,{on:['court','ground','hard'],road:.12,soft:.3})) return {spot:[x,z],yaw};
  }
  return null;
}

// Look down the departing carriageway's left curb. Require a road-to-raised
// transition and room for the whole panel on one continuous cut median body.
// A gap for a pedestrian is never the start of a new traffic island.
export function medianMarker(tile,arm,put) {
  const {edge}=arm,bodies=tile.medianPlan?.bodies;
  if (!bodies?.length || !arm.out || !arm.leaves || arm.inner || !edge.oneway ||
      edge.link || edge.freeway || edge.roundabout || edge.bridge || edge.rank<4) return null;
  const start=Math.max(0,arm.trim-3),end=Math.min(arm.trim+12,edge.length-3);
  const on=(b,x,z)=>insideRing(b.outer,x,z) && !b.holes?.some(h=>insideRing(h,x,z));
  for (let d=start;d<end;d+=1.25) {
    const {x,z,dx,dz}=pointAt(edge.points,d),left=sidesAt(edge,d)[0]+1.05;
    const u=x+dz*left,v=z-dx*left;
    const b=bodies.find(b=>!b.paint && b.fill!=='street' && u>=b.box[0] && v>=b.box[1] && u<=b.box[2] && v<=b.box[3] && on(b,u,v));
    if (!b || tile.surfaceAt(u-3*dx,v-3*dz)!=='road' || !on(b,u+2*dx,v+2*dz) ||
        !on(b,u+.85*dz,v-.85*dx) || !on(b,u-.85*dz,v+.85*dx)) continue;
    // Aim back toward the first lane beside the divider at approach
    // distance, rather than square to the sometimes skewed curb.
    const lateral=left+laneOffsets(edge).forward[0];
    if (!(lateral>0)) continue;
    const yaw=Math.atan2(-dx,-dz)+Math.min(.25,Math.atan2(lateral,25));
    if (put.clear(u,v,3) && put.fits('sign.route',u,v,yaw,{on:['ground','court','hard'],soft:.45})) return {spot:[u,v],yaw};
  }
  return null;
}

// Use the local taper and the first available setback on a curved corner.
// Face the approaching lane several car lengths back.
export function stopSite(arm,at,put) {
  const {edge}=arm,start=arm.trim+(arm.crosswalk?4.5:1.6);
  const look=at(start+20),offset=laneOffsets(edge)[arm.out?'backward':'forward'].at(-1) ?? 0;
  for (const back of [0,1.5,3,4.5]) {
    const d=start+back,q=at(d),rx=q.dz,rz=-q.dx;
    const out=sidesAt(edge,arm.out?d:edge.length-d)[arm.out?0:1]+.8;
    const spot=put.settle('sign.stop',q.x+rx*out,q.z+rz*out,rx,rz);
    if (spot) {
      const x=look.x+look.dz*offset-spot[0],z=look.z-look.dx*offset-spot[1],along=x*q.dx+z*q.dz;
      const turn=along>6?Math.max(-.32,Math.min(.32,Math.atan2(x*rx+z*rz,along))):0;
      return {spot,yaw:Math.atan2(q.dx,q.dz)+turn};
    }
  }
  return null;
}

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

// A short collector span fits a taut messenger and leaves clearance beneath every head.
// Preserve the mast solution if the opposite foot cannot be planted on this cross-section.
export function signalSpan(edge,site,rx,rz,fits,height) {
  if (!site.distances.length || edge.oneway || edge.bridge || edge.link ||
      !/^(secondary|tertiary|unclassified)$/.test(edge.cls)) return null;
  const [x,z]=site.pole,y=height(x,z);
  for (let length=Math.max(8,site.reach+1.4);length<=25;length+=.5) {
    const far=[x-rx*length,z-rz*length];
    if (!fits(...far)) continue;
    const rise=height(...far)-y;
    if (Math.abs(rise)>.8) return null;
    const elevation=d=>{
      const u=d/length;
      return y+6.5+rise*u-.88*u*(1-u);
    };
    if (site.distances.some(d=>elevation(d)-height(x-rx*d,z-rz*d)<5.98)) return null;
    return {far,length,rise,elevation};
  }
  return null;
}

// A pedestrian head looks back along its own crossing. Stand beside the
// tactile pad, outside the reserved path, even when two ramps share a corner.
export function walkSignals(tile,put,controls) {
  const armed=new Set();
  for (const plan of controls.values()) if (plan.type==='signal') for (const arm of plan.arms) armed.add(arm);
  for (const {line,x,z,ux,uz} of tile.landings ?? []) {
    if (!line || !(line.arms ?? [line.arm]).some(a=>armed.has(a) || a?.control==='signal')) continue;
    const yaw=Math.atan2(-ux,-uz);
    for (const side of [1,-1]) {
      const p=put.settle('signal.walk',x+ux*.85-uz*side*1.73,z+uz*.85+ux*side*1.73,ux,uz,{yaw,max:1.2});
      if (!p || !put.clear(...p,1)) continue;
      put.place('signal.walk',p,yaw,{},.085,3.2);
      break;
    }
  }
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
