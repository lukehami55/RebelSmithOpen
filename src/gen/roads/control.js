// Right of way at each junction: signal, stop or none, and where each arm stops.
import {heading,isJunction,isMinor} from './network.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';

/** Map node.key -> {type:'signal'|'stop'|'none', arms:[{edge,out,end,control,phase,trim,crosswalk}]} */
// Nodes joined by short links inside one physical intersection.
function clusters(network) {
  const parent=new Map(),find=k=>{while (parent.get(k)!==k) {parent.set(k,parent.get(parent.get(k)));k=parent.get(k);}return k;};
  for (const node of network.nodes.values()) if (node.edges.filter(({edge})=>!isMinor(edge)).length>=3) parent.set(node.key,node.key);
  for (const edge of network.edges) {
    if (isMinor(edge) || edge.a===edge.b || !parent.has(edge.a.key) || !parent.has(edge.b.key)) continue;
    const dual=[edge.a,edge.b].every(n=>n.edges.some(({edge:o})=>o.oneway || o.link));
    if (edge.length<(dual?34:13)) parent.set(find(edge.a.key),find(edge.b.key));
  }
  return key=>parent.has(key)?find(key):null;
}

export function planControls(network,vectors,origin=null) {
  const plans=new Map(),{signals=[],stops=[],paths=[],crossings=[]}=vectors;
  const cluster=clusters(network),members=new Map();
  for (const key of network.nodes.keys()) {
    const c=cluster(key);
    if (!c) continue;
    if (!members.has(c)) members.set(c,[]);
    members.get(c).push(network.nodes.get(key));
  }
  const inner=edge=>edge.a!==edge.b && cluster(edge.a.key) && cluster(edge.a.key)===cluster(edge.b.key);
  for (const node of network.nodes.values()) {
    const ring=node.edges.some(({edge})=>edge.roundabout);
    if (!ring && !isJunction(node)) continue;
    const streets=node.edges.filter(({edge})=>(ring || !isMinor(edge)) && !edge.bridge);
    if (streets.length<3) continue;
    const near=(list,r)=>list.some(s=>Math.hypot((s.point ?? s)[0]-node.x,(s.point ?? s)[1]-node.z)<r);
    const group=members.get(cluster(node.key)) ?? [node];
    const top=Math.max(...group.flatMap(n=>n.edges.map(s=>s.edge.rank)));
    const signal=top>=5 && signals.some(s=>group.some(n=>Math.hypot(s.point[0]-n.x,s.point[1]-n.z)<26));
    const walkable=near(crossings,26) || paths.some(p=>p.box[0]<node.x+22 && p.box[2]>node.x-22 && p.box[1]<node.z+22 && p.box[3]>node.z-22 &&
      p.points.some(([x,z])=>Math.hypot(x-node.x,z-node.z)<22));
    const arms=streets.map(({edge,out})=>({edge,out,end:out?'a':'b',dir:heading(edge,out?'a':'b'),trim:out?edge.trimA:edge.trimB,
      enters:!edge.oneway || !out,leaves:!edge.oneway || out,inner:inner(edge),control:'none',phase:0,crosswalk:false}));
    // A crossing is painted on the arm it is mapped on.
    const spots=[...crossings.map(c=>c.point ?? c),...paths.filter(p=>p.crosswalk).map(p=>p.points[p.points.length>>1])].filter(p=>Math.hypot(p[0]-node.x,p[1]-node.z)<34);
    const mappedHere=spots.length>0,crossed=arm=>{
      const x=node.x+arm.dir[0]*(arm.trim+2.6),z=node.z+arm.dir[1]*(arm.trim+2.6);
      return spots.some(p=>Math.hypot(p[0]-x,p[1]-z)<Math.max(6,arm.edge.half+2.5));
    };
    const through=arm=>arms.some(o=>o!==arm && o.dir[0]*arm.dir[0]+o.dir[1]*arm.dir[1]<-.82);
    if (arms.some(a=>a.edge.roundabout)) {
      for (const arm of arms) {
        arm.control=arm.edge.roundabout || !arm.enters?'none':'yield';
        arm.crosswalk=!arm.edge.roundabout && crossed(arm);
      }
      plans.set(node.key,{node,type:'yield',arms,top,cluster:node.key});
      continue;
    }
    if (signal) {
      // Phase 0 is the axis of the highest-ranked arm, phase 1 everything across it.
      const main=arms.reduce((a,b)=>b.edge.rank>a.edge.rank?b:a);
      for (const arm of arms) {
        if (arm.inner) continue;
        arm.control='signal';
        arm.phase=Math.abs(arm.dir[0]*main.dir[0]+arm.dir[1]*main.dir[1])>.7?0:1;
        arm.crosswalk=mappedHere?crossed(arm):arm.edge.density>3;
      }
    } else {
      const low=Math.min(...arms.map(a=>a.edge.rank));
      const mapped=near(stops,22);
      for (const s of stops) if (s.kind==='give_way' && Math.hypot(s.point[0]-node.x,s.point[1]-node.z)<22) {
        const q=arms.filter(a=>a.enters && !a.inner).map(a=>({a,d:Math.hypot(node.x+a.dir[0]*(a.trim+2)-s.point[0],node.z+a.dir[1]*(a.trim+2)-s.point[1])})).sort((a,b)=>a.d-b.d)[0];
        if (q && q.d<q.a.edge.half+5) q.a.control='yield';
      }
      // Mapped stop signs stop their own approach: the entering arm they stand on (before the junction), or at the junction node
      // itself the arm whose entering traffic runs the way the tag's direction says. stop=all stops every arm.
      const signed=stopArms(node,arms,stops.filter(q=>q.kind==='stop' && Math.hypot(q.point[0]-node.x,q.point[1]-node.z)<22));
      for (const arm of arms) {
        const minor=signed?signed.has(arm):low<top?arm.edge.rank<top && !(arm.edge.link && arm.edge.rank===top):arms.length===3?!through(arm):
          mapped || top>=5?true:(Math.abs(arm.dir[0])>.7)===(hashPoint(...fixedOf(node.x,node.z,origin),3)%2===0);
        if (arm.inner) continue;
        if (minor && arm.control!=='yield') arm.control='stop';
        arm.crosswalk=walkable && arm.edge.density>2.4 && top>=4 && arm.edge.rank>=4 && crossed(arm);
      }
    }
    plans.set(node.key,{node,type:signal?'signal':'stop',arms,top,cluster:cluster(node.key) ?? node.key});
  }
  return plans;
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
