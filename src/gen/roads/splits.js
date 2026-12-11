// Where a two-way street parts into the two carriageways of a divided stretch (or they meet again), maps draw the carriageways' lines in a
// V from the one node. On the ground the kerbs run straight on and the median opens from a nose between the carriageways: each stands at its
// full distance from the other right from the parting, the two-way stretch tapers its width into theirs, and the yellow lines part over a
// taper from the double centre line. Short connectors also read the adjoining surveyed pocket and the ends of the V.
import {dist,lengthOf,pointAt,project,slice} from '../../core/line.js';
import {paintedOn} from '../streetscape/medians.js';
import {partingAt} from './network.js';
import {asPlanned} from '../streets2/section.js';
import {laneOffsets} from './offsets.js';
import {span} from './curves.js';

const minor=e=>e.cls==='service' || e.cls==='unknown' || e.cls==='track';
const dirAt=(edge,out)=>{const p=pointAt(edge.points,out?Math.min(20,edge.length*.5):Math.max(0,edge.length-Math.min(20,edge.length*.5))),q=out?edge.points[0]:edge.points.at(-1),l=Math.hypot(p.x-q[0],p.z-q[1]) || 1;return [(p.x-q[0])/l,(p.z-q[1])/l];};
const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** Nodes where one two-way piece meets the two one-way carriageways of the same street: [{node, way:{edge,out}, twins:[{edge,out}x2]}]. */
export function splitsOf(nodes) {
  const out=[];
  for (const node of [...nodes.values()].sort((a,b)=>a.key<b.key?-1:1)) {
    const at=partingAt(node);
    if (at) out.push({node,...at});
  }
  return out;
}

/** The carriageways' distance apart where the V has opened: the median of their separation 30-150 m from the node, or null. */
function farGap(e,eOut,t) {
  const line=eOut?e.points:e.points.toReversed(),L=lengthOf(line),got=[];
  for (let s=Math.min(30,L*.5);s<=Math.min(150,L);s+=5) {
    const p=pointAt(line,s),q=project(t.points,p.x,p.z);
    if (q && q.s>.5 && q.s<t.length-.5 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.9) got.push(q.distance);
  }
  return got.length>=2?got.sort((a,b)=>a-b)[got.length>>1]:null;
}

// A short two-way connector between a collapsed V and a surveyed left
// pocket has no room to shift the opposing lanes across and back. Project
// the two through blocks back to the V, keeping the pocket's entry as a
// painted band until the first station with a surveyed turn lane.
function splitBay(node,W,twins) {
  if (!node.fullParting) return;
  const w=W.edge,n=w.lanes[0],far=W.out?w.b:w.a;
  if (w.length>24 || w.turns || !asPlanned(w) || n!==w.lanes[1] ||
      twins.some(t=>t.edge.lanes[0]!==n || t.edge.turns || t.edge.taperB && !t.out)) return;
  const other=far.edges.filter(q=>q.edge!==w && !minor(q.edge));
  if (other.length!==1) return;
  const {edge:e,out}=other[0],dir=out?1:-1,key=out?'forward':'backward',turn=e.turns?.[key]?.[0];
  if (e.oneway || e.name!==w.name || e.cls!==w.cls || e.length<32 || !e.sideFit || !asPlanned(e) ||
      !turn?.length || !turn.every(v=>/left|reverse/.test(v)) || e.lanes[out?0:1]!==n+1 || e.lanes[out?1:0]!==n ||
      [w,e,...twins.map(t=>t.edge)].some(q=>q.bridge || q.link || q.facts?.placement || q.facts?.width ||
        q.facts?.hpms?.median>=3 || q.laneSpec?.some(l=>!['lane','shoulder'].includes(l.kind)))) return;
  const same=out===W.out,sign=same?1:-1,wide=out?e.points:e.points.toReversed();
  const {dx,dz}=pointAt(wide,0),[x,z]=wide[0],base=[x-w.length*dx,z-w.length*dz];
  const [ux,uz]=dirAt(w,W.out);
  if (ux*dx+uz*dz<.99) return;
  const lanes=laneOffsets(e),changes=[];
  for (const T of twins) {
    const first=T.edge,at=T.out?first.b:first.a,chain=[T];
    // An access can split the V itself. Only follow the same survey
    // through a minor access, and keep the far junction and tangent fixed.
    if (first.length<40 && first.osm) {
      const next=at.edges.filter(q=>q.edge!==first && !minor(q.edge));
      const c=next[0]?.edge;
      if (next.length===1 && next[0].out===T.out && c.osm===first.osm && c.oneway && !c.turns && !c.bridge && !c.link &&
          c.lanes[0]===n && c.length+first.length<100) chain.push(next[0]);
    }
    const side=T.out?-1:1,list=lanes[T.out===out?'backward':'forward'],own=laneOffsets(first);
    const offset=side*(list.at(-1)+list.at(-n)-own.forward.at(-1)-own.forward[0])/2;
    const start=[base[0]-dz*offset,base[1]+dx*offset];
    const last=chain.at(-1).edge,line=T.out?last.points:last.points.toReversed(),end=line.at(-1);
    const p=pointAt(line,last.length),L=dist(start,end);
    if (L<35 || L>120 || -dx*p.dx-dz*p.dz<.98 || Math.abs((end[0]-start[0])*dz-(end[1]-start[1])*dx)>L*.11) return;
    const path=[start,...span(start,[-dx,-dz],0,L,end,[p.dx,p.dz],0,L)];
    if (chain.length===1) changes.push([T,path]);
    else {
      const total=lengthOf(path),cut=total*first.length/(first.length+last.length);
      changes.push([T,slice(path,0,cut)],[chain[1],slice(path,cut,total)]);
    }
  }
  const spec=(same?e.laneSpec:e.laneSpec.toReversed()).map(l=>same?{...l}:{...l,from:-l.to,to:-l.from,dir:-l.dir});
  const bay=spec.filter(l=>l.kind==='lane' && l.dir===sign*dir)[W.out?0:n];
  Object.assign(bay,{kind:'median',bay:bay.dir,dir:0});
  spec.half=e.half;
  w.half=e.half;w.laneSpec=spec;w.shift=sign*e.shift;
  w.splitBay={centre:W.out?bay.from:-bay.to};
  changes.push([W,[base,wide[0]]]);
  return changes;
}

/** Straightens the V at every split: each carriageway's line moves away from its twin by half of what the pair lacks of its far distance. */
export function alignSplits(network) {
  const moves=[];
  for (const {node,way,twins:[A,B]} of splitsOf(network.nodes)) {
    const bay=splitBay(node,way,[A,B]);
    if (bay) {moves.push(...bay);node.split=true;continue;}
    const measured=Math.min(farGap(A.edge,A.out,B.edge) ?? Infinity,farGap(B.edge,B.out,A.edge) ?? Infinity);
    const G=node.fullParting?Math.max(A.edge.half+B.edge.half,Number.isFinite(measured)?measured:0):measured;
    if (!Number.isFinite(G) || G<2 || G>40) continue;
    for (const [E,T] of [[A,B],[B,A]]) {
      const line=E.out?E.edge.points:E.edge.points.toReversed(),far=pointAt(T.out?T.edge.points:T.edge.points.toReversed(),Math.min(40,T.edge.length*.8));
      if (node.fullParting) {
        // The first two lane groups share the outgoing tangent. Ease back
        // onto each original curve before its next joint, without moving it.
        const [vx,vz]=dirAt(way.edge,way.out),side=E.out?1:-1;
        const reach=Math.min(65,E.edge.length),pts=[];
        for (let s=0;s<reach;s+=2) {
          const p=pointAt(line,s),u=s/reach,t=u*u*(3-2*u);
          const x=node.x-vx*s+vz*side*G/2,z=node.z-vz*s-vx*side*G/2;
          pts.push([x+(p.x-x)*t,z+(p.z-z)*t]);
        }
        let s=0;
        for (let i=1;i<line.length;i++) {
          s+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
          if (s>=reach || i===line.length-1) pts.push(line[i]);
        }
        moves.push([E,pts]);
        continue;
      }
      const pts=line.map(([x,z],i)=>{
        const q=project(T.edge.points,x,z),d=q?.distance ?? G,need=(G-d)/2;
        if (!(need>.05)) return [x,z];
        // Away from the twin: from its nearest point; at the node itself, across this carriageway's own heading, away from the twin's far side.
        let nx=x-(q?.x ?? x),nz=z-(q?.z ?? z),l=Math.hypot(nx,nz);
        if (l<.3) {const v=dirAt(E.edge,E.out),side=Math.sign((far.x-node.x)*-v[1]+(far.z-node.z)*v[0]) || 1;nx=v[1]*side;nz=-v[0]*side;l=1;}
        return [x+nx/l*need,z+nz/l*need];
      });
      moves.push([E,pts]);
    }
    node.split=true;
  }
  for (const [E,pts] of moves) {
    const old=E.edge.length;
    E.edge.points=E.out?pts:pts.reverse();
    E.edge.length=lengthOf(E.edge.points);
    if (E.edge.phase && E.edge.length>0) E.edge.phase.scale*=old/E.edge.length;
    E.edge.box=boxOf(E.edge.points);
  }
}

/**
 * At each split the two-way piece tapers its pavement into the carriageways' outer kerbs (taperA/B as gores.js planTapers), and each
 * carriageway notes where the double centre line stands (edge.parting[end] metres right of its line: its yellow left edge parts from there).
 */
export function splitTapers(nodes,taperLength,sidesAt) {
  for (const {node,way:W,twins} of splitsOf(nodes)) {
    if (!node.split) continue;
    const w=W.edge,at=pointAt(w.points,W.out?0:w.length),rim=[];
    const axis=(w.splitBay?.centre ?? 0)*(W.out?1:-1);
    const centre=w.splitBay?{x:at.x-at.dz*axis,z:at.z+at.dx*axis}:node;
    for (const T of twins) {
      const e=T.edge,p=pointAt(e.points,T.out?0:e.length),[,R]=sidesAt(e,T.out?0:e.length),x=p.x-p.dz*R,z=p.z+p.dx*R;
      rim.push((x-at.x)*-at.dz+(z-at.z)*at.dx);
      // The node against this carriageway's own line, in its frame.
      const offset=(centre.x-p.x)*-p.dz+(centre.z-p.z)*p.dx;
      (e.parting??={})[T.out?'a':'b']=offset;
      if (w.splitBay && !T.out) {
        const reach=Math.min(e.length*.8,10*laneOffsets(e).width);
        e.taperB={reach,lo:offset,hi:R,entry:true};
        w.splitBay.lead=reach;
      } else if (w.splitBay && T.out) {
        // Carry the shoulder out onto the departing branch. Narrowing
        // the connector instead leaves the wider base ribbon exposed.
        const extra=w.half-Math.abs(rim.at(-1));
        if (extra>.1) {
          e.taperA={reach:Math.min(e.length*.8,taperLength(extra,e.speed)),lo:-e.half,hi:R+extra};
          rim[rim.length-1]=Math.sign(rim.at(-1))*w.half;
        }
      }
    }
    const lo=Math.min(...rim),hi=Math.max(...rim),change=Math.max(Math.abs(lo+w.half),Math.abs(hi-w.half));
    if (change<.1 || w.bridge) continue;
    w[W.out?'taperA':'taperB']={reach:Math.min(w.length*.8,taperLength(change,w.facts?.speed ?? w.facts?.hpms?.speed ?? w.speed ?? 15)),lo,hi};
  }
}

// A flush (painted) median between two carriageways: the inventory's median width where it calls the median painted, else 2.4 m (8 ft, the
// middle of MUTCD's usual 4-16 ft for flush medians). Maps often draw the carriageways of a painted median metres further apart than they
// stand: on the ground they run side by side with only the median between them.
const FLUSH=2.4,RAISED_TAGS=/kerb|curb|barrier|guard_rail|jersey|grass|hedge|wall/;
/** Evidence that the middle between two carriageways is raised (kept as mapped): see streetscape/medians.js raisedOn, read before the
 *  pavement is laid: the inventory's kerbed or barrier median, the survey's divider, a mapped island, or the photograph green or tan along
 *  the line midway between them. */
function raisedBetween(e,t,tile) {
  for (const w of [e,t]) {
    const h=w.facts?.hpms;
    if (h?.median>=3 || RAISED_TAGS.test(String(w.facts?.tags?.divider ?? ''))) return true;
  }
  const im=tile?.imagery;
  if (!im) return true;
  let n=0,soft=0;
  for (let s=10;s<e.length-10;s+=4) {
    const p=pointAt(e.points,s),q=project(t.points,p.x,p.z);
    if (!q || q.s<.5 || q.s>t.length-.5 || Math.abs(q.dx*p.dx+q.dz*p.dz)<.9) continue;
    const x=(p.x+q.x)/2,z=(p.z+q.z)/2,v=im.ndvi(x,z),c=im.color(x,z);
    if (v==null || !c) continue;
    n++;
    const k=c[0]>1 || c[1]>1 || c[2]>1?1:255,r=c[0]*k,g=c[1]*k,b=c[2]*k,l=r*.21+g*.72+b*.07;
    if (v>.16 || v>.07 && g>=r*.98 || r>b*1.15 && l<160) soft++;
  }
  // Mapped islands along the middle.
  const islands=(tile.vectors?.surveyed?.islands ?? []).filter(i=>i.tags?.['area:highway']==='traffic_island');
  if (islands.some(i=>i.outer.some(([x,z])=>{const q=project(e.points,x,z);return q && q.distance<12 && q.s>1 && q.s<e.length-1;}))) return true;
  return n<4 || soft>n*.45;
}
/** Twin carriageways of a painted median (a survey or the inventory calls it painted: streetscape/medians.js paintedOn) are brought side
 *  by side: each moves toward the other by half of what their lines stand apart beyond their own halves and the median. Read from the two pieces alone, so every tile does the same; never pushes them apart. */
export function pairCarriageways(network,tile) {
  const ways=network.edges.filter(e=>e.oneway && !e.link && !minor(e) && !e.freeway && !e.bridge && !e.roundabout && e.rank>=5);
  const moves=[],cache=new Map();
  // Lines are moved vertex by vertex: a vertex every 4 m, so each stretch moves with the twin piece beside it.
  const dense=e=>{const out=[];for (let s=0;s<e.length;s+=4) {const p=pointAt(e.points,s);out.push([p.x,p.z]);}out.push(e.points.at(-1));return out;};
  for (const e of ways) {
    const twins=ways.filter(o=>o!==e && o.box[0]<e.box[2]+30 && o.box[2]>e.box[0]-30 && o.box[1]<e.box[3]+30 && o.box[3]>e.box[1]-30);
    const src=dense(e),pts=src.map(([x,z],i)=>{
      const P=src,a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l0=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,p={dx:(b[0]-a[0])/l0,dz:(b[1]-a[1])/l0};
      let best=null;
      for (const t of twins) {
        const q=project(t.points,x,z);
        if (!q || q.distance>30 || q.s<.5 || q.s>t.length-.5 || q.dx*p.dx+q.dz*p.dz>-.9) continue;
        if (!best || q.distance<best.q.distance) best={t,q};
      }
      if (!best) return [x,z];
      // A flush turn pocket may share its yellow line with the opposite
      // carriageway. Remember the actual partner for the entry diagonal.
      if (!i && e.turns?.forward?.[0]?.includes('left') && e.name && best.t.name===e.name &&
          best.q.distance<e.half+best.t.half+6) e.pocketTwin=best.t;
      const M=best.t.facts?.hpms?.median===2 && best.t.facts.hpms.medianWidth>=.6?Math.min(6,best.t.facts.hpms.medianWidth):FLUSH;
      const excess=best.q.distance-(e.half+best.t.half+M);
      if (excess<=.05 || raised(e,best.t)) return [x,z];
      // Who closes the gap: a carriageway whose outer kerb the photograph reads plausibly (within its lanes and 2.4 m) keeps that kerb, and
      // its twin moves the rest; with both or neither read, each moves half.
      const keep=c=>{const r=c.outerRead,edge=(c.shift ?? 0)+c.half;return r!=null && r<=c.half+2.4 && r>=c.half-1?Math.max(0,edge-r):null;};
      const ke=keep(e),kt=keep(best.t);
      const mine=ke!=null && kt==null?Math.min(excess,ke):kt!=null && ke==null?Math.max(0,excess-Math.min(excess,kt)):excess/2;
      const l=best.q.distance || 1;
      return [x+(best.q.x-x)/l*mine,z+(best.q.z-z)/l*mine];
    });
    moves.push([e,pts,src]);
  }
  function raised(e,t) {const k=e.id<t.id?e.id+'|'+t.id:t.id+'|'+e.id;if (!cache.has(k)) cache.set(k,!paintedOn([e,t]) || raisedBetween(e.id<t.id?e:t,e.id<t.id?t:e,tile));return cache.get(k);}
  // Displacements, smoothed along each piece (a 24 m triangle), so a line never kinks where its twin's evidence changes.
  const disp=new Map();
  for (const [e,pts,src] of moves) {
    const d=pts.map((p,i)=>[p[0]-src[i][0],p[1]-src[i][1]]);
    if (!d.some(v=>v[0] || v[1])) continue;
    const sm=d.map((_,i)=>{let x=0,z=0,w=0;for (let k=-3;k<=3;k++) {const j=i+k;if (j<0 || j>=d.length) continue;const c=4-Math.abs(k);x+=d[j][0]*c;z+=d[j][1]*c;w+=c;}return [x/w,z/w];});
    disp.set(e,{src,d:sm});
  }
  // At each joint the two pieces meet at one displacement, the mean of theirs, eased into over 30 m: a piece that does not move eases
  // from it to its own line, so the street stays one smooth line.
  const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
  const zero=e=>{if (!disp.has(e)) {const src=dense(e);disp.set(e,{src,d:src.map(()=>[0,0])});}return disp.get(e);};
  const onward=(e,end)=>{
    const node=e[end];
    let best=null;
    for (const q of node?.edges ?? []) {
      const c=q.edge;
      if (c===e || !c.oneway || minor(c) || c.bridge || (end==='b')!==q.out) continue;
      const u=dirAt(e,end==='a'),v=dirAt(c,q.out),dot=-(u[0]*v[0]+u[1]*v[1]);
      if (dot>.8 && (!best || dot>best.dot)) best={c,dot};
    }
    return best?.c ?? null;
  };
  const joints=[];
  for (const e of [...disp.keys()]) {const c=onward(e,'b');if (c) joints.push([e,c]);const p=onward(e,'a');if (p) joints.push([p,e]);}
  const seen=new Set();
  for (const [e,c] of joints) {
    const k=e.id+'>'+c.id;
    if (seen.has(k)) continue;
    seen.add(k);
    const A=zero(e),B=zero(c),t=[(A.d.at(-1)[0]+B.d[0][0])/2,(A.d.at(-1)[1]+B.d[0][1])/2],R=30;
    const step=(D,i0,dir)=>{for (let i=i0,k=0;i>=0 && i<D.d.length && k*4<R;i+=dir,k++) {const w=1-ease(k*4/R);D.d[i]=[D.d[i][0]*(1-w)+t[0]*w,D.d[i][1]*(1-w)+t[1]*w];}};
    step(A,A.d.length-1,-1);step(B,0,1);
  }
  for (const [e,{src,d}] of disp) {
    if (!d.some(v=>Math.abs(v[0])>1e-6 || Math.abs(v[1])>1e-6)) continue;
    const pts=src.map((p,i)=>[p[0]+d[i][0],p[1]+d[i][1]]);
    e.points=pts;e.length=lengthOf(pts);e.box=boxOf(pts);e.paired=true;
  }
}
