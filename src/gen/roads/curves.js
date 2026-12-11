// Mapped centrelines as smooth curves. A street is followed straight on through the pieces it is mapped in (a chain), and every
// vertex of the chain becomes a curvature-continuous (G2) fillet: a quintic between two tangent points on its legs whose ends carry
// the curvature of the fillets beside them. How much of each leg a vertex takes comes from its turn and the mapped spacing (a 10 deg
// turn between 30 m legs is a ~170 m curve), bounded by how far the curve may stand off a lone vertex and by the radii the street's
// class allows; a vertex on a sampled curve shares its legs with its neighbours, so the curve has no straights and an even curvature.
// Everything is local to a few vertices and to the node they meet, so every tile that draws a street draws the same curve.
import {dist} from '../../core/line.js';

// Per class: least radius a lone corner is given (m), largest radius a turn is spread over (m), how far the curve may stand off a lone vertex (m).
const SHAPE={
  motorway:[60,4000,9],trunk:[30,2500,7],primary:[15,1200,5.5],secondary:[15,1200,5.5],tertiary:[12,700,4.5],
  unclassified:[9,400,3.5],residential:[9,400,3.5],living_street:[7,250,3],unknown:[6,250,2.5],service:[5,120,2.5],track:[6,150,3],
};
const LINK=[20,600,5],DRIVEWAY=[3,40,1.5];
// A junction the curve passes moves at most this far; samples are kept every STEP of turn or SPACING metres.
// A turn under TINY (a quarter degree) is left as it is: no eye sees it, and it is most of the vertices of a straight street.
const NODE_DEV=1,STEP=1.9*Math.PI/180,SPACING=12,TINY=.0044,SHARP=165*Math.PI/180;
export function shapeOf(piece) {
  if (piece.service==='driveway') return DRIVEWAY;
  if (piece.link) return LINK;
  return SHAPE[piece.cls] ?? SHAPE.service;
}
const wider=(a,b)=>a[1]>=b[1]?a:b;
const wrap=a=>a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a;
const unit=(a,b)=>{const l=dist(a,b) || 1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
const bendAt=(a,b,c)=>{const u=unit(a,b),v=unit(b,c);return Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]);};
const lengthOf=pts=>{let s=0;for (let i=1;i<pts.length;i++) s+=dist(pts[i-1],pts[i]);return s;};

// Quintic Hermite: position and first derivative at t, from end positions (P), first (D) and second (A) derivatives.
function hermite(P0,D0,A0,A1,D1,P1,t,out) {
  const t2=t*t,t3=t2*t,t4=t3*t,t5=t4*t;
  const h0=1-10*t3+15*t4-6*t5,h1=t-6*t3+8*t4-3*t5,h2=.5*t2-1.5*t3+1.5*t4-.5*t5,h3=.5*t3-t4+.5*t5,h4=-4*t3+7*t4-3*t5,h5=10*t3-15*t4+6*t5;
  const g0=-30*t2+60*t3-30*t4,g1=1-18*t2+32*t3-15*t4,g2=t-4.5*t2+6*t3-2.5*t4,g3=1.5*t2-4*t3+2.5*t4,g4=-12*t2+28*t3-15*t4,g5=30*t2-60*t3+30*t4;
  for (let k=0;k<2;k++) {
    out[k]=h0*P0[k]+h1*D0[k]+h2*A0[k]+h3*A1[k]+h4*D1[k]+h5*P1[k];
    out[k+2]=g0*P0[k]+g1*D0[k]+g2*A0[k]+g3*A1[k]+g4*D1[k]+g5*P1[k];
  }
  return out;
}
/** Samples of one G2 span from P0 (unit tangent u, signed curvature k0, speed a) to P1 (v, k1, speed b): [[x,z]...], P0 left out.
 *  Spaced by turn and length together (a sample every STEP of turn or SPACING metres): a span read the other way is the same curve
 *  with its parameter turned about and the same cost each way, so it gives the same points. */
export function span(P0,u,k0,a,P1,v,k1,b) {
  const D0=[u[0]*a,u[1]*a],D1=[v[0]*b,v[1]*b],A0=[-u[1]*k0*a*a,u[0]*k0*a*a],A1=[-v[1]*k1*b*b,v[0]*k1*b*b],q=[0,0,0,0];
  const turn=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])),PROBE=turn<.2?8:turn<.8?16:32,cost=new Float64Array(PROBE+1);
  let h=Math.atan2(u[1],u[0]),x=P0[0],z=P0[1];
  for (let i=1;i<=PROBE;i++) {
    hermite(P0,D0,A0,A1,D1,P1,i/PROBE,q);
    const g=Math.atan2(q[3],q[2]);
    cost[i]=cost[i-1]+Math.abs(wrap(g-h))/STEP+Math.hypot(q[0]-x,q[1]-z)/SPACING;h=g;x=q[0];z=q[1];
  }
  const n=Math.min(300,Math.max(1,Math.ceil(cost[PROBE]-1e-9))),out=[];
  for (let k=1,j=0;k<n;k++) {
    const c=cost[PROBE]*k/n;
    while (j<PROBE-1 && cost[j+1]<c) j++;
    hermite(P0,D0,A0,A1,D1,P1,(j+(c-cost[j])/((cost[j+1]-cost[j]) || 1))/PROBE,q);
    out.push([q[0],q[1]]);
  }
  out.push([P1[0],P1[1]]);
  return out;
}

/**
 * One chain smoothed. V: vertices [x,z]; kinds[i]: 'end' (a fixed end), 'free' (the curve may pass the vertex anywhere), 'node' (a junction
 * the curve may move NODE_DEV at most), 'pin' (a junction other chains pass too: the curve goes through it); shapes[i]: shapeOf; cuts: the
 * indices whose place on the curve is wanted; closed: V[0] equals V.at(-1) and is a corner too.
 * Returns {points, at:[output index where the curve passes each cut vertex, else -1]}.
 */
export function smoothChain(V0,kinds0,shapes0,cuts0=new Set(),closed=false) {
  const {V,kinds,shapes,cuts,from}=settle(V0,kinds0,shapes0,cuts0,closed);
  const {points,at}=fillet(V,kinds,shapes,cuts,closed),back=new Array(V0.length).fill(-1);
  from.forEach((j,i)=>{if (j>=0) back[j]=at[i];});
  return {points,at:back};
}

// Mapping noise and vertex clusters, settled before the corners are made. Both rules read a vertex and its neighbours only, so a chain
// cut anywhere else settles alike; vertices whose place is wanted (cuts) and ends stay.
function settle(V,kinds,shapes,cuts,closed) {
  let list=V.map((p,i)=>({p,kind:kinds[i],shape:shapes[i],cut:cuts.has(i),i}));
  const fixed=q=>q.cut || q.kind!=='free',n0=list.length;
  const off=(a,b,c)=>{const l=dist(a,c);return l<1e-6?dist(a,b):Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/l;};
  // A vertex that stands under 0.2 m off the line between its neighbours, less than they do, and bends against them (or hardly at
  // all) is noise; a vertex of a sampled curve bends with its neighbours and stays.
  if (n0>3) {
    const o=list.map((q,i)=>i===0 || i===n0-1?Infinity:off(list[i-1].p,q.p,list[i+1].p));
    const t=list.map((q,i)=>i===0 || i===n0-1?0:bendAt(list[i-1].p,q.p,list[i+1].p));
    const against=i=>Math.abs(t[i])<.009 || t[i]*t[i-1]<0 && t[i]*t[i+1]<0;
    list=list.filter((q,i)=>!(i>0 && i<n0-1 && !fixed(q) && o[i]<.2 && dist(list[i-1].p,list[i+1].p)<90 && against(i) && (o[i]<o[i-1] || o[i]===o[i-1] && i>1) && o[i]<=o[i+1]));
  }
  // A corner so close to the next that it would be tighter than its street allows is joined with it: two free vertices turning the same
  // way become one where their outer legs meet; a free vertex beside a fixed one (a node, an end) is left out when the line stays within
  // 1.5 m of it. All the joins of a pass are chosen at once (each the shortest leg about it), so the order a chain is read in does not matter.
  const tightAt=(i,l)=>{
    if (i<=0 || i>=list.length-1) return false;
    const a=list[i-1].p,b=list[i].p,c=list[i+1].p,phi=Math.abs(bendAt(a,b,c));
    return phi>TINY && Math.min(l,dist(a,b),dist(b,c))/2/Math.tan(phi/2)<list[i].shape[0];
  };
  for (let pass=0;pass<8;pass++) {
    const join=[];
    for (let i=1;i+1<list.length;i++) {
      const b=list[i],c=list[i+1],l=dist(b.p,c.p);
      if (fixed(b) && fixed(c) || !(tightAt(i,l) || tightAt(i+1,l))) continue;
      if (fixed(b) || fixed(c)) {
        const k=fixed(b)?i+1:i;
        if (k<=0 || k>=list.length-1 || off(list[k-1].p,list[k].p,list[k+1].p)>1.5) continue;
        join.push({i,l,drop:k});continue;
      }
      if (i+2>=list.length) continue;
      const a=list[i-1].p,d=list[i+2].p,u=unit(a,b.p),w=unit(c.p,d);
      if (bendAt(a,b.p,c.p)*bendAt(b.p,c.p,d)<=0 || dist(a,b.p)<.05 || dist(c.p,d)<.05) continue;
      // Lines a->b and c->d meet at b + u s = c + w r (s ahead of b, r behind c).
      const den=u[0]*w[1]-u[1]*w[0];
      if (Math.abs(den)<1e-6) continue;
      const s=((c.p[0]-b.p[0])*w[1]-(c.p[1]-b.p[1])*w[0])/den,r=((c.p[0]-b.p[0])*u[1]-(c.p[1]-b.p[1])*u[0])/den;
      if (!(s>0 && r<0 && s<l*1.5+.5 && -r<l*1.5+.5) || Math.abs(bendAt(a,b.p,d))>SHARP) continue;
      join.push({i,l,p:[b.p[0]+u[0]*s,b.p[1]+u[1]*s]});
    }
    // Each join only where no neighbouring one has a shorter leg (ties: the lesser place).
    const first=(x,y)=>x.l<y.l-1e-9 || Math.abs(x.l-y.l)<=1e-9 && (list[x.i].p[0]<list[y.i].p[0] || list[x.i].p[0]===list[y.i].p[0] && list[x.i].p[1]<list[y.i].p[1]);
    const chosen=join.filter((x,k)=>[join[k-1],join[k+1]].every(y=>!y || Math.abs(y.i-x.i)>1 || first(x,y)));
    if (!chosen.length) break;
    for (const x of chosen.toReversed()) {
      if (x.drop!==undefined) list.splice(x.drop,1);
      else list.splice(x.i,2,{p:x.p,kind:'free',shape:wider(list[x.i].shape,list[x.i+1].shape),cut:false,i:-1});
    }
  }
  const from=[],out={V:[],kinds:[],shapes:[],cuts:new Set()};
  list.forEach((q,k)=>{out.V.push(q.p);out.kinds.push(q.kind);out.shapes.push(q.shape);if (q.cut) out.cuts.add(k);from.push(q.i);});
  void closed;
  return {...out,from};
}

function fillet(V,kinds,shapes,cuts,closed) {
  const n=V.length,last=n-1,m=closed?n-1:n;
  const prev=i=>closed?(i-1+m)%m:i-1,next=i=>closed?(i+1)%m:i+1,corner=i=>closed || i>0 && i<last;
  const len=new Float64Array(n),turn=new Float64Array(n),want=new Float64Array(n),tm=new Float64Array(n),tp=new Float64Array(n),dir=new Array(n);
  for (let i=0;i<m;i++) {const j=next(i);if (j<n) {len[i]=dist(V[i],V[j]);dir[i]=unit(V[i],V[j]);}}
  for (let i=0;i<m;i++) {
    if (!corner(i) || len[prev(i)]<.02 || len[i]<.02) continue;
    const u=dir[prev(i)],v=dir[i],phi=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),a=Math.abs(phi);
    turn[i]=phi;
    if (a<TINY || a>SHARP) continue;
    const [rmin,rmax,dev]=shapes[i],th=Math.tan(a/2),tq=Math.tan(a/4);
    // How far the curve may pass inside the vertex (an arc with tangents t passes t tan(turn/4) inside): a gentle bend's vertex lies on
    // the road, so a metre or so; a right angle's is the corner of its kerbs, so the street's own allowance.
    const off=Math.min(1+(dev-1)*(a/(Math.PI/2))**2,dev);
    const w=Math.min((kinds[i]==='node'?Math.min(off,NODE_DEV):off)/tq,rmax*th);
    // A lone corner's curve is tightest at its middle, near 2.2 times as tight as the arc between its tangent points.
    want[i]=kinds[i]==='node'?w:Math.max(w,2.2*rmin*th);
  }
  // Each leg is shared by the corners at its two ends, in proportion to what they want.
  for (let i=0;i<m;i++) {
    const j=next(i);
    if (j>=n) continue;
    const a=want[i],b=corner(j)?want[j]:0,l=len[i];
    if (a+b<=l) {tp[i]=a;tm[j]=b;} else {tp[i]=l*a/(a+b);tm[j]=l*b/(a+b);}
  }
  // A corner's mean curvature, as an arc between its tangent points.
  const bend=i=>want[i]>0?2*Math.tan(Math.abs(turn[i])/2)/(tm[i]+tp[i])*Math.sign(turn[i]):0;
  // Signed curvature at the far tangent point of leg i where two corners meet with no straight between: the gentler of the two, when
  // they turn the same way; straight where they turn opposite ways.
  const meet=new Float64Array(n);
  for (let i=0;i<m;i++) {
    const j=next(i);
    if (j>=n || !want[i] || !want[j] || tp[i]+tm[j]<len[i]*.999) continue;
    const a=bend(i),b=bend(j);
    meet[i]=a*b>0?Math.sign(a)*Math.min(Math.abs(a),Math.abs(b)):0;
  }
  const cornerOf=i=>{
    const u=dir[prev(i)],v=dir[i],P=V[i],T1=[P[0]-u[0]*tm[i],P[1]-u[1]*tm[i]],T2=[P[0]+v[0]*tp[i],P[1]+v[1]*tp[i]];
    const k0=meet[prev(i)],k1=meet[i];
    if (kinds[i]==='pin') {
      // Through the vertex itself, along the bisector there.
      const mid=unit([0,0],[u[0]+v[0],u[1]+v[1]]),k=bend(i),first=span(T1,u,k0,tm[i],P,mid,k,tm[i]);
      return {T1,dense:[T1,...first,...span(P,mid,k,tp[i],T2,v,k1,tp[i])],split:first.length};
    }
    // Both tangent points among the samples, so the place nearest the vertex is chosen alike whichever way the chain is read.
    const dense=[T1,...span(T1,u,k0,2*tm[i],T2,v,k1,2*tp[i])];
    let split=-1;
    if (cuts.has(i)) {
      let best=Infinity;
      dense.forEach((q,k)=>{const d=(q[0]-P[0])**2+(q[1]-P[1])**2;if (d<best) {best=d;split=k;}});
    }
    return {T1,dense,split};
  };
  const out=[],at=new Array(n).fill(-1);
  const push=p=>{const q=out.at(-1);if (!q || Math.hypot(p[0]-q[0],p[1]-q[1])>.02) out.push([p[0],p[1]]);return out.length-1;};
  let head=null,k0=0;
  if (closed && want[0]) {
    // A ring begins where the curve passes its first vertex.
    head=cornerOf(0);
    k0=head.split<0?head.dense.length>>1:head.split;
    at[0]=push(head.dense[k0]);
    for (const p of head.dense.slice(k0+1)) push(p);
  } else at[0]=push(V[0]);
  for (let i=1;i<m && (closed || i<last);i++) {
    if (!want[i]) {const k=push(V[i]);if (cuts.has(i)) at[i]=k;continue;}
    const c=cornerOf(i);
    for (const p of c.dense) {
      const k=push(p);
      if (p===c.dense[c.split]) at[i]=k;
    }
  }
  if (head) {
    for (const p of head.dense.slice(0,k0+1)) push(p);
    out[out.length-1]=out[0].slice();
    at[last]=out.length-1;
  } else at[last]=push(V[last]);
  return {points:out,at};
}

/** Moves the ends of a line by mA and mB, each move eased out over `reach` metres with C2 weights. */
export function easeEnds(points,mA,mB,reach) {
  const total=lengthOf(points);
  if (!(total>.05)) return points.map(p=>p.slice());
  const D=Math.min(reach,total*.45),w=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10);
  const list=[{p:points[0],s:0}];
  let s=0;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],l=dist(a,b);
    // Enough points where it bends that the move bends them smoothly.
    const n=s<D || s+l>total-D?Math.max(1,Math.ceil(l/1.5)):1;
    for (let k=1;k<=n;k++) list.push({p:k===n?b:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],s:s+l*k/n});
    s+=l;
  }
  return list.map(({p,s})=>{
    const a=D>.5?w(1-s/D):1-s/total,b=D>.5?w(1-(total-s)/D):s/total;
    return [p[0]+mA[0]*a+mB[0]*b,p[1]+mA[1]*a+mB[1]*b];
  });
}

// Ways traffic may use a piece at one of its nodes: 1 leaves, -1 enters, 0 both.
const travel=(piece,end)=>!piece.oneway?0:(end==='from'?1:-1)*Math.sign(piece.oneway);
// Unit direction leaving the node along a piece, read 8 m out (or half way along a shorter one).
function leaving(piece,end) {
  const pts=end==='from'?piece.points:piece.points.toReversed(),reach=Math.min(8,lengthOf(pts)/2);
  let run=0;
  for (let i=1;i<pts.length;i++) {
    run+=dist(pts[i-1],pts[i]);
    if (run>=reach) return unit(pts[0],pts[i]);
  }
  return unit(pts[0],pts.at(-1));
}

/** Which piece ends carry on straight through each node: Map end -> partner end. at: Map key -> [{piece,end}]. */
export function pairEnds(at) {
  const partner=new Map();
  for (const list of at.values()) {
    if (list.length<2) continue;
    const ends=list.map(ref=>({ref,d:leaving(ref.piece,ref.end),go:travel(ref.piece,ref.end),name:`${ref.piece.id}|${ref.end}`}));
    const two=ends.length===2,limit=two?2.1:.85;
    // How far from straight on two ends are, with something added for changing street, class or kind.
    const score=(p,q)=>{
      if (p===q || p.go && p.go===q.go) return Infinity;
      const P=p.ref.piece,Q=q.ref.piece,bend=Math.acos(Math.max(-1,Math.min(1,-(p.d[0]*q.d[0]+p.d[1]*q.d[1]))));
      if (two) return bend;
      if (bend>.8) return Infinity;
      return bend+(P.name && Q.name && P.name!==Q.name?.35:0)+(P.cls!==Q.cls?.15:0)+(Boolean(P.link)!==Boolean(Q.link)?.3:0)+((P.service==='driveway')!==(Q.service==='driveway')?.5:0);
    };
    const best=new Map();
    for (const p of ends) {
      let b=null,bs=Infinity;
      for (const q of ends) {const s=score(p,q);if (s<bs-1e-9 || b && Math.abs(s-bs)<=1e-9 && q.name<b.name) {b=q;bs=s;}}
      if (b && bs<limit) best.set(p,b);
    }
    for (const [p,q] of best) if (best.get(q)===p) partner.set(p.ref,q.ref);
  }
  return partner;
}

/**
 * Smooths the pieces of a network in place. pieces: [{id, points, from, to, cls, link, service, name, oneway}] split at nodes (named by
 * from/to); places: Map key -> {p}, updated where a curve carries a node onto itself.
 */
export function smoothPieces(pieces,places) {
  const at=new Map(),endsOf=new Map();
  for (const piece of pieces) {
    if (piece.from===piece.to && lengthOf(piece.points)<8 || piece.points.length<2) continue;
    const e={from:{piece,end:'from'},to:{piece,end:'to'}};
    endsOf.set(piece,e);
    for (const end of ['from','to']) {
      if (!at.has(piece[end])) at.set(piece[end],[]);
      at.get(piece[end]).push(e[end]);
    }
  }
  const partner=pairEnds(at),done=new Set(),chains=[],other=e=>endsOf.get(e.piece)[e.end==='from'?'to':'from'];
  const walk=start=>{
    const list=[];
    for (let e=start;e && !done.has(e.piece);e=partner.get(other(e))) {done.add(e.piece);list.push({piece:e.piece,forward:e.end==='from'});}
    return list;
  };
  const order=[...endsOf.keys()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:a.from<b.from?-1:a.from>b.from?1:0);
  for (const piece of order) for (const end of ['from','to']) {
    const e=endsOf.get(piece)[end];
    if (!done.has(piece) && !partner.has(e)) chains.push({list:walk(e),closed:false});
  }
  for (const piece of order) if (!done.has(piece)) {
    // A ring: begun at its least-named node, so every tile begins it alike.
    const ring=[];
    for (let e=endsOf.get(piece).from;e && !ring.includes(e) && ring.length<1e4;e=partner.get(other(e))) ring.push(e);
    chains.push({list:walk(ring.reduce((b,q)=>q.piece[q.end]<b.piece[b.end]?q:b)),closed:true});
  }
  const startOf=({piece,forward})=>forward?piece.from:piece.to,endOf=({piece,forward})=>forward?piece.to:piece.from;
  // Chains through each node: one that two pass stays where it is.
  const through=new Map();
  for (const c of chains) c.list.forEach((q,i)=>{if (i || c.closed) through.set(startOf(q),(through.get(startOf(q)) ?? 0)+1);});
  const kindAt=k=>through.get(k)>1?'pin':at.get(k).length>2?'node':'free';
  const built=chains.map(c=>{
    const V=[],kinds=[],shapes=[],nodes=[];
    c.list.forEach((q,i)=>{
      const pts=q.forward?q.piece.points:q.piece.points.toReversed(),shape=shapeOf(q.piece);
      if (i===0) {V.push(pts[0]);kinds.push(c.closed?kindAt(startOf(q)):'end');shapes.push(shape);}
      else {kinds[kinds.length-1]=kindAt(startOf(q));shapes[shapes.length-1]=wider(shapes.at(-1),shape);}
      nodes.push(V.length-1);
      for (let j=1;j<pts.length;j++) {
        // Two vertices on one spot are one; the node's place wins.
        if (dist(pts[j],V.at(-1))<.05) {if (j===pts.length-1 && V.length-1!==nodes.at(-1)) V[V.length-1]=pts[j];else if (j<pts.length-1) continue;}
        else {V.push(pts[j]);kinds.push('free');shapes.push(shape);}
      }
      kinds[kinds.length-1]=c.closed && i===c.list.length-1?kinds[0]:'end';
    });
    nodes.push(V.length-1);
    return new Set(nodes).size!==nodes.length || V.length<2?null:{c,V,kinds,shapes,nodes};
  });
  // Where a curve passes a node no other chain runs through, the node moves onto it.
  const moved=new Map();
  const fit=b=>{
    const {points,at:out}=smoothChain(b.V,b.kinds,b.shapes,new Set(b.nodes),b.c.closed);
    b.points=points;b.splits=b.nodes.map(j=>out[j]);
    b.nodes.forEach((j,q)=>{
      if (q===b.nodes.length-1 || q===0 && !b.c.closed || b.kinds[j]==='pin') return;
      const p=points[out[j]];
      if (p) moved.set(startOf(b.c.list[q]),p);
    });
  };
  for (const b of built) if (b) fit(b);
  // A chain that ends at a node another chain moved is fitted again from there, so its first corner takes the move.
  const endsAt=b=>b.c.closed?[]:[startOf(b.c.list[0]),endOf(b.c.list.at(-1))];
  for (const b of built) {
    if (!b || !endsAt(b).some(k=>moved.has(k))) continue;
    const [s,e]=endsAt(b);
    if (moved.has(s)) b.V[0]=moved.get(s).slice();
    if (moved.has(e)) b.V[b.V.length-1]=moved.get(e).slice();
    fit(b);
  }
  for (const [k,p] of [...moved].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)) places.set(k,{id:'',p:p.slice()});
  const results=built.map(b=>b && {c:b.c,points:b.points,splits:b.splits});
  // Each chain cut back into its pieces; what is left between an end and its node's final place (a node a refitted chain moved again,
  // by millimetres) is eased out.
  for (const r of results) {
    if (!r) continue;
    r.c.list.forEach((q,i)=>{
      const a=r.splits[i],b=r.splits[i+1];
      if (!(a>=0) || !(b>a)) return;
      let line=r.points.slice(a,b+1);
      const ps=places.get(startOf(q))?.p,pe=places.get(endOf(q))?.p,move=(p,w)=>w?[w[0]-p[0],w[1]-p[1]]:[0,0];
      const mA=move(line[0],ps),mB=move(line.at(-1),pe);
      if (Math.hypot(...mA)>1e-9 || Math.hypot(...mB)>1e-9) line=easeEnds(line,mA,mB,24);
      if (ps) line[0]=ps.slice();
      if (pe) line[line.length-1]=pe.slice();
      q.piece.points=q.forward?line:line.reverse();
    });
  }
}
