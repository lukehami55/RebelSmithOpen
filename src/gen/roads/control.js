// Right of way at each junction: signal, stop or none, and where each arm stops.
import {heading,isJunction,isMinor,sidesOfEdge} from './network.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {junctionTraffic,roadsAt,signalCase} from './signal-infer.js';
import {cornerLean,crossingCandidate,crossingOf,reachOf,tangentAt,wayAcross} from '../streetscape/crossings.js';
import {findCrossing} from '../streetscape/read-crossing.js';
import {pointAt} from '../../core/line.js';
import {taggedRound} from '../streetscape/roundabouts.js';

// A mapped signal or sign belongs to the junction whose nodes it stands this near.
const SIGNAL_REACH=26,SIGN_REACH=22;
// Of two junctions the rule would signal this close together, only the busier is (an offset tee, two carriageways' ends).
const SPACING=45;
// A crosswalk is planned 10 ft wide; a stop line stands 4 ft behind it and parallel to it (MUTCD 3B.16, 3B.18), 0.5 m wide.
export const CROSSWALK=3.05,BAR_GAP=1.2,BAR=.5;

/**
 * Where an arm's traffic stops (markings paint the bar there, lanes stop there): arm.bar, metres from the node on the centreline to the
 * bar's near edge, arm.k its lean (a skewed crosswalk's, metres per metre to the right), arm.stop the furthest back the bar reaches, where
 * a car's front waits. Behind the crosswalk where there is one; else just clear of the junction.
 */
export function stopLine(arm,crossings) {
  // The mapped crossings about its junction: every later reader of this arm's crossing line asks only these.
  arm.near=crossings;
  if (arm.yieldStation!=null) delete arm.yieldStation;
  if (arm.crosswalk) {
    const c=crossingOf(arm,crossings),k=c.k,s0=c.s-1.375;
    arm.k=k;arm.bar=Math.max(arm.trim+4.9-Math.abs(k)*arm.edge.half,s0+CROSSWALK+BAR_GAP);
    // A mapped roundabout has a single yield at the circulating lane.
    // The simulation keeps its conservative wait point before pedestrians.
    // Never squeeze a row of teeth into a skewed crossing or add a second row.
    if (arm.control==='yield' && arm.edge[arm.end]?.edges.some(q=>q.edge.roundabout && taggedRound(q.edge))) {
      const entry=arm.trim+1.3;
      if (entry+1.45<=c.s+reachOf(c,CROSSWALK)[0]) arm.yieldStation=entry;
    }
  } else {arm.k=0;arm.bar=arm.trim+1.3;}
  arm.stop=arm.bar+BAR+Math.abs(arm.k)*arm.edge.half+.3;
  return arm;
}

/** Map node.key -> {type:'signal'|'stop'|'none', arms:[{edge,out,end,control,phase,trim,crosswalk}]} */
// Nodes joined by short links inside one physical intersection. A link may be mapped in pieces (a street that changes its name in the
// median): the walk runs on through nodes where only the link's own pieces meet, and those nodes belong to the intersection too.
export function clusters(network) {
  const parent=new Map(),find=k=>{while (parent.get(k)!==k) {parent.set(k,parent.get(parent.get(k)));k=parent.get(k);}return k;};
  const streets=node=>node.edges.filter(({edge})=>!isMinor(edge)),dual=n=>n.edges.some(({edge:o})=>o.oneway || o.link);
  const junctions=[...network.nodes.values()].filter(node=>streets(node).length>=3);
  for (const node of junctions) parent.set(node.key,node.key);
  for (const node of junctions) for (const {edge,out} of node.edges) {
    if (isMinor(edge) || edge.a===edge.b) continue;
    let e=edge,at=out?edge.b:edge.a,length=edge.length;
    const via=[];
    while (!parent.has(at.key) && length<34 && via.length<4) {
      const on=streets(at),next=on.length===2?on.find(q=>q.edge!==e):null;
      if (!next || next.edge.a===next.edge.b) break;
      via.push(at);e=next.edge;length+=e.length;at=next.out?e.b:e.a;
    }
    if (at===node || !parent.has(at.key) || !(length<(dual(node) && dual(at)?34:13))) continue;
    for (const v of via) if (!parent.has(v.key)) parent.set(v.key,v.key);
    for (const v of [...via,at]) parent.set(find(v.key),find(node.key));
  }
  // An intersection is named by its least node name, whatever order this tile found its pieces in: signal clocks are keyed by it.
  const least=new Map();
  for (const k of parent.keys()) {const r=find(k);if (!least.has(r) || k<least.get(r)) least.set(r,k);}
  return key=>parent.has(key)?least.get(find(key)):null;
}

/** Things in square cells, asked for about a point: (x,z,r) -> those whose box comes within r, in their original order. */
function binned(items,boxOf,cell=64) {
  const cells=new Map(),wide=[];
  items.forEach((item,i)=>{
    const [w,n,e,s]=boxOf(item),x0=Math.floor(w/cell),x1=Math.floor(e/cell),z0=Math.floor(n/cell),z1=Math.floor(s/cell);
    if ((x1-x0+1)*(z1-z0+1)>64) {wide.push(i);return;}
    for (let x=x0;x<=x1;x++) for (let z=z0;z<=z1;z++) {const k=`${x},${z}`;if (!cells.has(k)) cells.set(k,[]);cells.get(k).push(i);}
  });
  return (x,z,r)=>{
    const out=new Set(wide);
    for (let cx=Math.floor((x-r)/cell);cx<=Math.floor((x+r)/cell);cx++) for (let cz=Math.floor((z-r)/cell);cz<=Math.floor((z+r)/cell);cz++) for (const i of cells.get(`${cx},${cz}`) ?? []) out.add(i);
    return [...out].sort((a,b)=>a-b).map(i=>items[i]);
  };
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const pointBox=s=>{const [x,z]=s.point ?? s;return [x,z,x,z];};

// Local streets can be signalised too. The full 26 m search would borrow
// lights from a neighbouring arterial. Require a signal at the junction
// itself, or signalised crossings on two distinct, non-parallel arms.
function localSignal(group,signalsAt) {
  if (group.some(n=>n.edges.some(q=>q.edge.roundabout || taggedRound(q.edge)))) return false;
  const dirs=[];
  for (const n of group) for (const s of signalsAt(n.x,n.z,14)) {
    const dx=s.point[0]-n.x,dz=s.point[1]-n.z,d=Math.hypot(dx,dz);
    if (s.tags?.highway==='traffic_signals' && d<=3.5) return true;
    if (d<3 || d>14 || s.tags?.highway!=='crossing' ||
        !(s.tags.crossing==='traffic_signals' || /^(yes|separate)$/.test(s.tags['crossing:signals']))) continue;
    for (const {edge,out} of n.edges) {
      if (edge.rank<4 || edge.bridge) continue;
      const dir=heading(edge,out?'a':'b');
      if (dx*dir[0]+dz*dir[1]<d*.94 || Math.abs(dx*dir[1]-dz*dir[0])>2.5) continue;
      if (dirs.some(q=>Math.abs(dot(q,dir))<.75)) return true;
      dirs.push(dir);
      break;
    }
  }
  return false;
}

/** The arms of a whole junction (every node of its cluster), as signal-infer.js reads them. */
function junctionArms(group,inner) {
  const seen=new Set(),out=[];
  for (const n of group) for (const {edge,out:leaving} of n.edges) {
    if (isMinor(edge) || edge.bridge || inner(edge) || seen.has(edge)) continue;
    seen.add(edge);
    const h=edge.facts?.hpms;
    out.push({edge,name:edge.name,cls:edge.cls,rank:edge.rank,link:edge.link,oneway:edge.oneway,enters:!edge.oneway || !leaving,dir:heading(edge,leaving?'a':'b'),
      aadt:h?.aadt ?? null,ft:h?.ft ?? null,access:h?.access ?? null,lanes:h?.lanes ?? null});
  }
  // Break equal-volume and equal-rank ties the same way in every tile.
  return out.sort((a,b)=>a.edge.id<b.edge.id?-1:a.edge.id>b.edge.id?1:0);
}

/**
 * Right of way of every junction: Map node.key -> {node, type:'signal'|'stop'|'yield', arms:[{edge,out,end,control,phase,trim,crosswalk}], top,
 * cluster, signal:'mapped'|'volume'|'crossing'|undefined}. A junction is decided whole (all nodes of its cluster), from what the map and the
 * survey say within a few metres of it and the arms' own facts, so every tile that sees it decides it alike.
 */
export function planControls(network,vectors,origin=null,imagery=null) {
  const plans=new Map(),{signals=[],stops=[],paths=[],crossings=[]}=vectors;
  const cluster=clusters(network),members=new Map();
  for (const key of network.nodes.keys()) {
    const c=cluster(key);
    if (!c) continue;
    if (!members.has(c)) members.set(c,[]);
    members.get(c).push(network.nodes.get(key));
  }
  const inner=edge=>edge.a!==edge.b && cluster(edge.a.key) && cluster(edge.a.key)===cluster(edge.b.key);
  const signalsAt=binned(signals,pointBox),stopsAt=binned(stops,pointBox),crossingsAt=binned(crossings,pointBox),pathsAt=binned(paths,p=>p.box);
  const close=(at,group,r)=>group.some(n=>at(n.x,n.z,r).some(s=>Math.hypot(s.point[0]-n.x,s.point[1]-n.z)<r));
  // Each junction once: mapped signal, else (no mapped sign, not a roundabout) what its traffic says.
  const judged=new Map();
  const judge=(key,group)=>{
    if (judged.has(key)) return judged.get(key);
    const top=Math.max(...group.flatMap(n=>n.edges.map(s=>s.edge.rank))),arms=junctionArms(group,inner);
    let out={top,arms,why:null};
    // A mapped signal where stop signs are mapped too is a flashing beacon over a stop: the signs rule (beacon all-way or two-way stop).
    if (top>=5 && close(signalsAt,group,SIGNAL_REACH) || top===4 && signals.length && localSignal(group,signalsAt)) {
      if (close(stopsAt,group,SIGN_REACH)) out.beacon=true;else out.why='mapped';
    }
    else if (!close(stopsAt,group,SIGN_REACH) && !group.some(n=>n.edges.some(q=>q.edge.roundabout || taggedRound(q.edge)))) {
      const traffic=junctionTraffic(arms),why=signalCase(traffic);
      if (why) out={...out,why,traffic,x:group.reduce((v,n)=>v+n.x,0)/group.length,z:group.reduce((v,n)=>v+n.z,0)/group.length};
    }
    // The clock belongs to the cluster. Even a mapped signal needs one common
    // choice of axis, especially where each corner sees just one incoming road.
    if (out.why) out.major=out.traffic?.major ?? roadsAt(arms)[0];
    judged.set(key,out);
    return out;
  };
  const groupOf=node=>members.get(cluster(node.key)) ?? [node],keyOf=node=>cluster(node.key) ?? node.key;
  for (const node of network.nodes.values()) if (isJunction(node)) judge(keyOf(node),groupOf(node));
  // Spacing: an inferred signal gives way to a busier one close by (the map's own signals are never moved).
  const rankOf=j=>[j.why==='volume'?1:0,j.traffic.minor.aadt,j.traffic.major.aadt];
  const before=(a,ka,b,kb)=>{const p=rankOf(a),q=rankOf(b);for (let i=0;i<p.length;i++) if (p[i]!==q[i]) return p[i]>q[i];return ka<kb;};
  const inferred=[...judged].filter(([,j])=>j.traffic);
  for (const [k,j] of inferred) if (inferred.some(([o,q])=>o!==k && Math.hypot(q.x-j.x,q.z-j.z)<SPACING && before(q,o,j,k))) j.spaced=true;
  // A drive straight across a signalised junction from a street is its fourth leg: signalled, and crossed like the streets.
  const legsAt=new Map();
  for (const node of network.nodes.values()) {
    if (!isJunction(node)) continue;
    const j=judge(keyOf(node),groupOf(node));
    if (!j.why || j.spaced) continue;
    const legs=node.edges.filter(({edge,out})=>edge.cls==='service' && edge.service!=='parking_aisle' && !edge.bridge && edge.a!==edge.b &&
      node.edges.some(q=>!isMinor(q.edge) && !q.edge.bridge && dot(heading(edge,out?'a':'b'),heading(q.edge,q.out?'a':'b'))<-.85));
    if (legs.length) {legsAt.set(node,legs);for (const {edge} of legs) edge.leg=true;}
  }
  for (const node of network.nodes.values()) {
    const ring=node.edges.some(({edge})=>edge.roundabout);
    if (!ring && !isJunction(node)) continue;
    const streets=[...node.edges.filter(({edge})=>(ring || !isMinor(edge)) && !edge.bridge),...(ring?[]:legsAt.get(node) ?? [])];
    if (streets.length<3) continue;
    const near=(at,r)=>at(node.x,node.z,r).some(s=>Math.hypot((s.point ?? s)[0]-node.x,(s.point ?? s)[1]-node.z)<r);
    const group=groupOf(node),judgement=judge(keyOf(node),group),top=judgement.top;
    const why=judgement.spaced?null:judgement.why,signal=Boolean(why);
    const crossingsHere=crossingsAt(node.x,node.z,60),stopsHere=stopsAt(node.x,node.z,SIGN_REACH);
    const walkable=near(crossingsAt,26) || pathsAt(node.x,node.z,22).some(p=>p.box[0]<node.x+22 && p.box[2]>node.x-22 && p.box[1]<node.z+22 && p.box[3]>node.z-22 &&
      p.points.some(([x,z])=>Math.hypot(x-node.x,z-node.z)<22));
    const arms=streets.map(({edge,out})=>({edge,out,end:out?'a':'b',dir:heading(edge,out?'a':'b'),trim:out?edge.trimA:edge.trimB,
      enters:!edge.oneway || !out,leaves:!edge.oneway || out,inner:inner(edge),control:'none',phase:0,crosswalk:false}));
    // A crossing is painted on the arm it is mapped on: a crossing point beside where it would stand, or a crossing way across the arm.
    const ways=pathsAt(node.x,node.z,60).filter(p=>p.crosswalk && p.points.length>1);
    for (const arm of arms) {arm.ways=ways;arm.near=crossingsHere;}
    const spots=crossingsHere.map(c=>c.point ?? c).filter(p=>Math.hypot(p[0]-node.x,p[1]-node.z)<34);
    const mappedHere=spots.length>0 || ways.some(p=>p.points.some(q=>Math.hypot(q[0]-node.x,q[1]-node.z)<34)),crossed=arm=>{
      const x=node.x+arm.dir[0]*(arm.trim+2.6),z=node.z+arm.dir[1]*(arm.trim+2.6);
      return spots.some(p=>Math.hypot(p[0]-x,p[1]-z)<Math.max(6,arm.edge.half+2.5)) || Boolean(wayAcross(arm,ways,arm.trim+25));
    };
    const through=arm=>arms.some(o=>o!==arm && o.dir[0]*arm.dir[0]+o.dir[1]*arm.dir[1]<-.82);
    // A one-way street parting in two (one arm enters, every other leaves) has no movements that cross: nothing to signal or stop, unless
    // a stop sign is mapped here. A signal mapped near it is the junction's ahead (a parting 19 m from Denver's Lincoln/6th signal had
    // painted a bar 20 m before that junction, only in the tiles that held the signal's point).
    if (!ring && arms.every(a=>a.edge.oneway) && arms.filter(a=>a.enters).length===1 && !near(stopsAt,SIGN_REACH)) {
      for (const arm of arms) arm.crosswalk=crossed(arm);
      plans.set(node.key,{node,type:'stop',arms,top,cluster:keyOf(node),parting:true});
      continue;
    }
    if (arms.some(a=>a.edge.roundabout)) {
      // A ring under 16 m across where only local streets meet is a neighbourhood traffic circle: its approaches stop, all ways.
      const circle=ringAcross(node)<16 && arms.every(a=>a.edge.roundabout || a.edge.rank<=4);
      for (const arm of arms) {
        arm.control=arm.edge.roundabout || !arm.enters?'none':circle?'stop':'yield';
        if (circle && arm.control==='stop') arm.barred=true;
        arm.crosswalk=!arm.edge.roundabout && crossed(arm);
      }
      plans.set(node.key,{node,type:circle?'stop':'yield',arms,top,cluster:node.key,...(circle?{circle:true}:{})});
      continue;
    }
    if (signal) {
      // A slip lane rejoining the departure beyond the lights yields at the
      // merge. There is no crossing movement or signal head at that node.
      const merge=arms.every(a=>a.edge.oneway) && arms.filter(a=>a.leaves).length===1 && arms.some(a=>a.inner && a.enters);
      const major=judgement.major?.arms ?? [];
      for (const arm of arms) {
        if (arm.inner) continue;
        if (merge && arm.enters && arm.edge.link) {arm.control='yield';arm.crosswalk=crossed(arm);continue;}
        arm.control='signal';
        arm.phase=major.some(a=>a.edge===arm.edge || Math.abs(dot(arm.dir,a.dir))>.7)?0:1;
        // A signal's crosswalks: where the map has crossings, and on every other arm people walk along (a drive's leg: where walks meet it).
        // Where the map has crossings here, those and any the photograph shows (planCrossings); where it has none, every arm walked along;
        // a drive's leg wherever walks meet it (a walk along the street runs across its mouth).
        const walking=arm.edge.leg?walkable:walked(arm.edge,walkable);
        arm.crosswalk=crossed(arm) || (!mappedHere || arm.edge.leg) && walking;
        if (!arm.crosswalk && walking) arm.maybe=true;
      }
    } else {
      const low=Math.min(...arms.map(a=>a.edge.rank));
      const mapped=near(stopsAt,SIGN_REACH);
      for (const s of stopsHere) if (s.kind==='give_way' && Math.hypot(s.point[0]-node.x,s.point[1]-node.z)<SIGN_REACH) {
        const q=arms.filter(a=>a.enters && !a.inner).map(a=>({a,d:Math.hypot(node.x+a.dir[0]*(a.trim+2)-s.point[0],node.z+a.dir[1]*(a.trim+2)-s.point[1])})).sort((a,b)=>a.d-b.d)[0];
        if (q && q.d<q.a.edge.half+5) q.a.control='yield';
      }
      // Mapped stop signs stop their own approach: the entering arm they stand on (before the junction), or at the junction node
      // itself the arm whose entering traffic runs the way the tag's direction says. stop=all stops every arm.
      const signed=stopArms(node,arms,stopsHere.filter(q=>q.kind==='stop' && Math.hypot(q.point[0]-node.x,q.point[1]-node.z)<SIGN_REACH));
      // Under a beacon every approach no busier than one the signs stop stops too: a flashing red over an all-way stop.
      const beaconRank=judgement.beacon && signed?Math.max(...[...signed].map(a=>a.edge.rank)):-1;
      for (const arm of arms) {
        const minor=signed?signed.has(arm) || arm.edge.rank<=beaconRank:low<top?arm.edge.rank<top && !(arm.edge.link && arm.edge.rank===top):arms.length===3?!through(arm):
          mapped || top>=5?true:(Math.abs(arm.dir[0])>.7)===(hashPoint(...fixedOf(node.x,node.z,origin),3)%2===0);
        if (arm.inner) continue;
        if (arm.enters && arm.edge.turnFit && node.merge && !signed && !judgement.beacon) arm.control='yield';
        else if (minor && arm.control!=='yield') arm.control='stop';
        // A crossing way mapped across the arm is a crosswalk (its own tags say whether it is painted); a crossing point, in town.
        arm.crosswalk=Boolean(wayAcross(arm,ways,arm.trim+25)) || walkable && arm.edge.density>2.4 && top>=4 && arm.edge.rank>=4 && crossed(arm);
      }
    }
    plans.set(node.key,{node,type:signal?'signal':'stop',arms,top,cluster:keyOf(node),...(signal?{signal:why}:{})});
  }
  planCrossings(plans,imagery);
  // One crossing, one crosswalk: where both ends of a street plan one at the same place, the end it lies nearer keeps it.
  const ends=new Map();
  for (const plan of plans.values()) for (const arm of plan.arms) if (arm.crosswalk) {if (!ends.has(arm.edge)) ends.set(arm.edge,[]);ends.get(arm.edge).push(arm);}
  for (const [edge,list] of ends) {
    if (list.length<2) continue;
    const [a,b]=list.map(arm=>({arm,c:crossingOf(arm),way:arm.ways?.length?wayAcross(arm,arm.ways,arm.trim+25):null})).sort((p,q)=>p.c.s-q.c.s || (p.arm.end<q.arm.end?-1:1));
    const sameWay=a.way && b.way && Math.abs(a.way.s+b.way.s-edge.length)<2;
    if (sameWay || Math.hypot(a.c.x-b.c.x,a.c.z-b.c.z)<4) b.arm.crosswalk=false;
  }
  for (const plan of plans.values()) for (const arm of plan.arms) if (!arm.inner || arm.crosswalk) stopLine(arm,arm.near ?? []);
  return plans;
}

/**
 * A crosswalk crosses the whole road: a band the photograph alone finds across one carriageway of a divided leg, whose other carriageway is
 * not crossed, has no landing on the refuge and is no crosswalk (int2 audit: 42nd Pl, a band across Northwest Blvd's northbound departure
 * only, where neither the map nor the aerial has one). list: one junction's [{arm,node}].
 */
export function dropLoneBands(list) {
  for (const {arm,node} of list) {
    if (!arm.seen || !arm.edge.oneway) continue;
    const twin=list.find(q=>q.arm!==arm && q.arm.edge.oneway && q.arm.leaves!==arm.leaves && q.arm.dir[0]*arm.dir[0]+q.arm.dir[1]*arm.dir[1]>.9 && Math.hypot(q.node.x-node.x,q.node.z-node.z)<40);
    if (twin && !twin.arm.crosswalk) {arm.crosswalk=false;arm.seen=null;}
  }
}

/**
 * Where each crosswalk of the tile's junctions lies, crossing by crossing (arm.line = {s,k}): the arms of one junction that leave it side
 * by side (a divided road's carriageways, on one side of the junction) are one crossing, laid on one straight line across the whole road,
 * both carriageways and the refuge. Where and at what bearing: as the photograph shows its paint; else along the map's crossing way;
 * else at the map's crossing point; else just past the corners (clearing every corner), along the cross street where the junction is
 * skewed. A divided leg's carriageway that runs inside the junction is crossed too where the line meets it.
 */
export function planCrossings(plans,imagery) {
  const byJunction=new Map(),crossedInner=new Set();
  for (const plan of plans.values()) {
    if (!byJunction.has(plan.cluster)) byJunction.set(plan.cluster,[]);
    for (const arm of plan.arms) byJunction.get(plan.cluster).push({arm,node:plan.node});
  }
  const frame=(arm)=>{const {edge}=arm,points=arm.out?edge.points:edge.points.toReversed();return {points,at:s=>pointAt(points,Math.max(0,Math.min(edge.length,s)))};};
  for (const list of byJunction.values()) {
    // An arm the map is silent on, at a junction where it maps other crossings, is crossed where the photograph shows the paint.
    for (const {arm} of list) {
      if (!arm.maybe || !imagery || arm.inner || arm.edge.bridge) continue;
      const {points,at}=frame(arm),line=crossingOf({...arm,line:{s:arm.trim+2.5,k:0}});
      const seen=findCrossing(imagery,points,at,{from:Math.max(1.5,arm.trim+2),to:Math.min(arm.edge.length-1.5,arm.trim+14),left:line.left,right:line.right,near:arm.trim+2.5,leans:[...new Set([0,cornerLean(arm)])],strict:true});
      if (seen) {arm.crosswalk=true;arm.seen=seen;}
    }
    dropLoneBands(list);
    const walks=list.filter(({arm})=>arm.crosswalk && !arm.inner && !arm.edge.bridge);
    if (!walks.length) continue;
    const cx=list.reduce((v,q)=>v+q.node.x,0)/list.length,cz=list.reduce((v,q)=>v+q.node.z,0)/list.length;
    for (const w of walks) {
      const {arm}=w,{points,at}=frame(arm),cand=crossingCandidate(arm,arm.near ?? []),line=crossingOf({...arm,line:{s:cand.s,k:0}});
      // The photograph refines what the map says (within 6 m of a mapped crossing), or finds it past the corners; at the leans the map and
      // the junction's angles suggest.
      const [dx0,dz0]=tangentAt(points,arm.edge.length,cand.s),leans=[...new Set([0,cornerLean(arm),...(cand.w?[leanOf(cand.w,dx0,dz0)]:[])])];
      const mapped=cand.from!=="corner",from=mapped?cand.s-6:arm.trim+2,to=mapped?cand.s+6:arm.trim+14;
      const seen=arm.seen ?? (imagery?findCrossing(imagery,points,at,{from:Math.max(1.5,from),to:Math.min(arm.edge.length-1.5,to),left:line.left,right:line.right,near:cand.s,leans}):null);
      const s=seen?seen.s:cand.s,p=at(s),[dx,dz]=tangentAt(points,arm.edge.length,s);
      // The crossing's direction across the street (to the right of travel away from the junction, leaning k).
      const k=seen?seen.k:cand.from==='way' && cand.w?leanOf(cand.w,dx,dz):cornerLean(arm),cross=[-dz+dx*k,dx+dz*k],l=Math.hypot(...cross);
      Object.assign(w,{s,from:seen?'photo':cand.from,leanFrom:seen?'photo':cand.from==='way'?'way':'corner',points,p,dx,dz,cross:[cross[0]/l,cross[1]/l]});
    }
    // One crossing: arms leaving side by side, their lines within 8 m of each other along the road.
    const groups=[];
    for (const w of walks) {
      const g=groups.find(g=>g.some(o=>o.dx*w.dx+o.dz*w.dz>.9 && Math.abs((w.p.x-o.p.x)*o.dx+(w.p.z-o.p.z)*o.dz)<8 && Math.hypot(w.p.x-o.p.x,w.p.z-o.p.z)<45));
      if (g) g.push(w);else groups.push([w]);
    }
    const RANK={photo:3,way:2,point:1,corner:0};
    for (const g of groups) {
      // The bearing: the best evidence any half has, averaged.
      const best=Math.max(...g.map(w=>RANK[w.leanFrom])),by=g.filter(w=>RANK[w.leanFrom]===best),ref=by[0].cross;
      let lx=0,lz=0;for (const w of by) {const sgn=w.cross[0]*ref[0]+w.cross[1]*ref[1]<0?-1:1;lx+=w.cross[0]*sgn;lz+=w.cross[1]*sgn;}
      let ll=Math.hypot(lx,lz) || 1;lx/=ll;lz/=ll;
      // Halves the photograph shows both: the line runs through what it shows of each (where that leans no more than 30 degrees).
      const seenHalves=g.filter(w=>w.from==='photo');
      if (seenHalves.length>=2) {
        const [p,q]=seenHalves.slice(0,2).map(w=>w.p),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
        if (d>3 && Math.abs(dx/d*lx+dz/d*lz)>Math.cos(LEAN_RAD)) {const sg=dx*lx+dz*lz<0?-1:1;lx=dx/d*sg;lz=dz/d*sg;}
      }
      // Where: through the best evidenced middles (photograph, then map), or the furthest corner position.
      let ax=g.reduce((v,w)=>v+w.dx,0),az=g.reduce((v,w)=>v+w.dz,0);const al=Math.hypot(ax,az) || 1;ax/=al;az/=al;
      const nx=-lz,nz=lx,sgn=nx*ax+nz*az<0?-1:1,ux=nx*sgn,uz=nz*sgn;// the line's normal, pointing away from the junction
      const posBest=Math.max(...g.map(w=>RANK[w.from])),chosen=g.filter(w=>RANK[w.from]===posBest),off=w=>(w.p.x-cx)*ux+(w.p.z-cz)*uz;
      const T=posBest===0?Math.max(...g.map(off)):chosen.reduce((v,w)=>v+off(w),0)/chosen.length;
      const lay=(arm,points,s0)=>{
        let s=s0;
        for (let i=0;i<5;i++) {const p=pointAt(points,s),[dx,dz]=tangentAt(points,arm.edge.length,s),d=(p.x-cx)*ux+(p.z-cz)*uz,c=dx*ux+dz*uz;if (Math.abs(c)<.3) break;s=Math.max(1,Math.min(arm.edge.length-1,s+(T-d)/c));}
        const [dx,dz]=tangentAt(points,arm.edge.length,s),u=lx*dx+lz*dz,v=-lx*dz+lz*dx;
        arm.line={s,k:Math.abs(v)<.3?0:Math.max(-LEAN,Math.min(LEAN,u/v))};
        // A mapped crossing way ends at its kerb ramps: the paint ends there too (how far each side of the centreline, along the line).
        const way=arm.ways?.length?wayAcross(arm,arm.ways,arm.trim+25):null;
        if (way?.way) {
          arm.crossingTags=way.way.streetTags ?? way.way.tags;
          const p=pointAt(points,s),r=[-dz,dx],along=q=>((q[0]-p.x)*r[0]+(q[1]-p.z)*r[1]);
          const proj=way.way.points.map(along).filter(v=>Number.isFinite(v));
          arm.line.ends={left:-Math.min(...proj),right:Math.max(...proj)};
        }
      };
      for (const w of g) lay(w.arm,w.points,w.s);
      for (const {arm} of list) {
        if (!arm.inner || arm.crosswalk || arm.edge.length<20 || arm.edge.bridge || crossedInner.has(arm.edge)) continue;
        const {points}=frame(arm),[dx,dz]=tangentAt(points,arm.edge.length,Math.min(arm.edge.length,8));
        if (Math.abs(dx*ax+dz*az)<.9) continue;
        const p0=pointAt(points,0),s=(T-((p0.x-cx)*ux+(p0.z-cz)*uz))/(dx*ux+dz*uz || 1);
        if (s<1.5 || s>arm.edge.length-1.5) continue;
        const q=pointAt(points,s);
        if (!g.some(w=>Math.hypot(q.x-w.p.x,q.z-w.p.z)<40)) continue;
        arm.crosswalk=true;arm.ways=g[0].arm.ways;arm.near=g[0].arm.near;lay(arm,points,s);crossedInner.add(arm.edge);
      }
    }
  }
}
// The most a crosswalk leans from square across its street: 30 degrees.
const LEAN_RAD=30*Math.PI/180,LEAN=Math.tan(LEAN_RAD);
/** The lean (metres along per metre to the right) of a crossing running along w, on a street running dx,dz. */
function leanOf(w,dx,dz) {
  const t=w[0]*dx+w[1]*dz,n=-w[0]*dz+w[1]*dx;
  return Math.abs(n)<.3?0:Math.max(-LEAN,Math.min(LEAN,t/n));
}

/** Across a ring (metres): its perimeter over pi, the ring found from a node on it through its roundabout pieces. */
function ringAcross(node) {
  const seen=new Set(),queue=[node];let perimeter=0;
  while (queue.length && seen.size<40) {
    const n=queue.pop();
    for (const {edge} of n.edges) if (edge.roundabout && !seen.has(edge)) {seen.add(edge);perimeter+=edge.length;queue.push(edge.a,edge.b);}
  }
  return perimeter/Math.PI;
}

/** Whether people walk along an arm, so a signal paints a crosswalk across it: the survey's sidewalks, else walks mapped beside it, else a
 *  kerbed street in a built-up place. Never across a ramp or a freeway. */
export function walked(edge,walkable) {
  if (edge.link || edge.freeway || edge.rank<3) return false;
  const walks=sidesOfEdge(edge).walks;
  if (walks.some(v=>v && v!=='no' && v!=='none')) return true;
  if (walks.every(v=>v==='no' || v==='none')) return false;
  return walkable || edge.curbed && edge.density>1.5;
}

/** Arms the mapped stop signs at a junction stand on: a Set, or null where there are none to read (or none placed on an arm). */
export function stopArms(node,arms,signs) {
  if (!signs.length) return null;
  const entering=arms.filter(a=>a.enters && !a.inner),out=new Set();
  for (const s of signs) {
    const t=s.tags ?? {},dx=s.point[0]-node.x,dz=s.point[1]-node.z,d=Math.hypot(dx,dz);
    if (t.stop==='all' || t.stop==='all_way') {entering.forEach(a=>out.add(a));continue;}
    if (d>=3) {
      // On an approach: the arm it lies along.
      let best=null;
      for (const a of entering) {const along=dx*a.dir[0]+dz*a.dir[1],off=Math.abs(-dx*a.dir[1]+dz*a.dir[0]);if (along>0 && off<a.edge.half+2.5 && (!best || off<best.off)) best={a,off};}
      if (best) out.add(best.a);
    } else if (/^(forward|backward)$/.test(t.direction ?? '')) {
      // On the node: traffic entering along an arm the edge leaves from runs against the way.
      for (const a of entering) if ((a.out?'backward':'forward')===t.direction) out.add(a);
    }
  }
  return out.size?out:null;
}
