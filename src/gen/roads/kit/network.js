// Road kit: corridors and junctions from OSM ways. A corridor is one named road through the area; both carriageways of
// a dual road become ONE corridor whose axis is their midline, so both directions share one alignment and one
// cross-section (the grammar's "both directions consistent" rule). Junctions are where corridors' axes cross or end
// on another corridor. Ids are OSM-anchored (way and node ids), never window-dependent.
import {cumlen,along,project,hyp,polyX} from './geom.js';
import {classOf} from './standards.js';

const DRIVE=new Set(['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street',
  'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link']);

const groupKey=w=>{
  const t=w.t;const n=(t.name||t.ref||'').trim();
  return n?`n:${n.toLowerCase()}`:`w:${w.id}`;
};
const isOneway=t=>t.oneway==='yes'||t.oneway==='1'||t.oneway==='-1'||t.junction==='roundabout'||/motorway$/.test(t.highway||'');

function resample(pts,step) {
  const c=cumlen(pts),L=c[c.length-1],n=Math.max(1,Math.round(L/step)),out=[];
  for (let i=0;i<=n;i++) {const a=along(pts,c,i*L/n);out.push([a[0],a[1]]);}
  return out;
}

/** Chain one-way ways head-to-tail (same group, same travel direction). Returns arrays of ways. */
function chainOneways(ws) {
  const byStart=new Map();for (const w of ws) byStart.set(w.nodes[0],(byStart.get(w.nodes[0])||[]).concat([w]));
  const ends=new Set(ws.map(w=>w.nodes[w.nodes.length-1]));
  const used=new Set(),chains=[];
  const key=w=>`${w.id}:${w.crop||0}`;
  const starts=ws.filter(w=>!ends.has(w.nodes[0])).concat(ws);
  for (const w0 of starts) {
    if (used.has(key(w0))) continue;
    const ch=[w0];used.add(key(w0));
    let cur=w0;
    for (;;) {
      const e=cur.pts,ta=[e[e.length-1][0]-e[e.length-2][0],e[e.length-1][1]-e[e.length-2][1]];
      const nx=(byStart.get(cur.nodes[cur.nodes.length-1])||[]).filter(w=>{
        if (used.has(key(w))) return false;
        const tb=[w.pts[1][0]-w.pts[0][0],w.pts[1][1]-w.pts[0][1]];
        return (ta[0]*tb[0]+ta[1]*tb[1])/(hyp(...ta)*hyp(...tb)+1e-9)>0.5;   // no U-turn chaining at a dual fork
      });
      if (nx.length!==1) break;
      cur=nx[0];used.add(key(cur));ch.push(cur);
    }
    // extend backwards as well (a chain may have been started mid-way)
    for (;;) {
      const f=ch[0],tb=[f.pts[1][0]-f.pts[0][0],f.pts[1][1]-f.pts[0][1]];
      const pv=ws.filter(w=>!used.has(key(w)) && w.nodes[w.nodes.length-1]===f.nodes[0] && (()=>{
        const e=w.pts,ta=[e[e.length-1][0]-e[e.length-2][0],e[e.length-1][1]-e[e.length-2][1]];
        return (ta[0]*tb[0]+ta[1]*tb[1])/(hyp(...ta)*hyp(...tb)+1e-9)>0.5;})());
      if (pv.length!==1) break;
      used.add(key(pv[0]));ch.unshift(pv[0]);
    }
    chains.push(ch);
  }
  return chains;
}
const chainPts=ch=>{const out=[];for (const w of ch) {const p=w.t.oneway==='-1'?w.pts.slice().reverse():w.pts;for (const q of (out.length?p.slice(1):p)) out.push(q);}return out;};

/** Midline of two opposite carriageways where they run within maxGap of each other. Returns {pts, a:[s0,s1] on A}. */
function midline(A,B,maxGap=45) {
  const ra=resample(A,2),cb=cumlen(B),out=[];
  for (const q of ra) {
    const [s,u,d]=project(B,cb,q);
    if (d<=maxGap && s>0.5 && s<cb[cb.length-1]-0.5) {const p=along(B,cb,s);out.push([(q[0]+p[0])/2,(q[1]+p[1])/2,d]);}
    else out.push(null);
  }
  return {pts:out,ra};
}

/** Runtime midline (world-fixed): every vertex of either carriageway, paired with its projection on the other, gives one
 *  midline point; the points follow A's direction. Each depends only on its own vertex and the other carriageway near it. */
function vertexMidline(A,B,maxGap=45) {
  const ca=cumlen(A),cb=cumlen(B),pts=[];
  for (const q of A) {const [s,,d]=project(B,cb,q);if (d<=maxGap && s>0.5 && s<cb[cb.length-1]-0.5) {const p=along(B,cb,s);const m=[(q[0]+p[0])/2,(q[1]+p[1])/2];pts.push([...m,d,project(A,ca,m)[0]]);}}
  for (const q of B) {const [s,,d]=project(A,ca,q);if (d<=maxGap && s>0.5 && s<ca[ca.length-1]-0.5) {const p=along(A,ca,s);const m=[(q[0]+p[0])/2,(q[1]+p[1])/2];pts.push([...m,d,project(A,ca,m)[0]]);}}
  pts.sort((a,b)=>a[3]-b[3]);
  // points closer than 0.3 m are one point: each run of consecutive close points becomes its mean, so the result is the
  // same whichever carriageway is A (a window may list the pair either way round; keeping the first would differ)
  const out=[];let run=[];
  const flush=()=>{if (run.length) out.push([0,1,2,3].map(k=>run.reduce((a,q)=>a+q[k],0)/run.length));run=[];};
  for (const p of pts) {if (run.length && hyp(p[0]-run.at(-1)[0],p[1]-run.at(-1)[1])>0.3) flush();run.push(p);}
  flush();
  return {pts:out};
}

/** A polyline with a vertex added wherever it crosses a world grid line (x or z a multiple of g, in the frame whose
 *  origin is world [X0, Z0]), so the added points are the same in every window. */
function gridDensify(P,g,lat) {
  const X0=lat?.X0 ?? 0,Z0=lat?.Z0 ?? 0,out=[P[0]];
  for (let i=1;i<P.length;i++) {
    const a=P[i-1],b=P[i],ts=[];
    for (const [k,o] of [[0,X0],[1,Z0]]) {
      const lo=Math.min(a[k],b[k])+o,hi=Math.max(a[k],b[k])+o;
      for (let v=Math.ceil(lo/g)*g;v<hi;v+=g) {const t=(v-o-a[k])/(b[k]-a[k]);if (t>1e-6 && t<1-1e-6) ts.push(t);}
    }
    ts.sort((x,y)=>x-y);
    for (const t of ts) out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    out.push(b);
  }
  return out;
}

/** Build corridors (axis polylines with their OSM sources) and junctions. */
export function buildNetwork(osm,opt={}) {
  // a service drive that is an approach of a signalised intersection is an intersection leg (MUTCD 4D / 2A: a
  // signalised driveway is an approach), so it joins the network; other service ways stay driveways
  const sig=Object.values(osm.nodes||{}).filter(n=>n.t?.highway==='traffic_signals').map(n=>n.p);
  const nearSig=p=>sig.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<30);
  let ways=osm.ways.filter(w=>w.t.area!=='yes' && (DRIVE.has(w.t.highway) ||
    (!opt.local && w.t.highway==='service' && !w.t.service && (nearSig(w.pts[0]) || nearSig(w.pts[w.pts.length-1])))));
  // runtime (local): service drives stay the game's (lots, drives) -- whether one is a signalised approach would hang on
  // which signals a tile's window holds
  if (opt.bbox) ways=ways.flatMap(w=>cropWay(w,opt.bbox));
  const groups=new Map();
  for (const w of ways) {const k=groupKey(w);groups.set(k,(groups.get(k)||[]).concat([w]));}
  const corridors=[];
  for (const [key,ws] of groups) {
    const two=ws.filter(w=>!isOneway(w.t)),one=ws.filter(w=>isOneway(w.t));
    const pieces=[];  // {pts, ways:[ids], dual:bool, sep: carriageway separation samples}
    for (const w of two) pieces.push({pts:w.pts,ways:[w.id],dual:false,tags:[w.t]});
    const chains=chainOneways(one).map(ch=>({ch,pts:chainPts(ch)}));
    // runtime: pairing reads world-fixed points, the chains' vertices plus where they cross a 16 m world grid (a long
    // straight carriageway has too few vertices inside a window to pair)
    if (opt.local) for (const c of chains) c.pts=gridDensify(c.pts,16,opt.lattice);
    const paired=new Set(),partners=[];
    for (let i=0;i<chains.length;i++) for (let j=i+1;j<chains.length;j++) {
      // runtime: a chain pairs with every opposite chain it runs beside (a carriageway the map splits at a fork or a
      // slip is still one carriageway of the pair), so no unpaired remnant is drawn over the dual road
      if (!opt.local && (paired.has(i)||paired.has(j))) continue;
      const A=chains[i].pts,B=chains[j].pts;
      // opposite and parallel: B reversed should follow A
      const Br=B.slice().reverse();
      const {pts}=opt.local?vertexMidline(A,Br):midline(A,Br);
      const ok=pts.filter(Boolean);
      if (ok.length<(opt.local?3:5)) continue;
      // direction test: A and Br headings agree where paired
      const ca=cumlen(A),cb=cumlen(Br);
      if (opt.local) {
        // headings agree at most of A's own vertices that pair (a vote over world-fixed points, not one window-dependent sample)
        let yes=0,no=0;
        for (let k=0;k+1<A.length;k++) {
          const q=A[k],pb=project(Br,cb,q);if (pb[2]>45) continue;
          const hb=along(Br,cb,pb[0]),dx=A[k+1][0]-q[0],dz=A[k+1][1]-q[1],l=hyp(dx,dz)||1;
          if ((dx*hb[2]+dz*hb[3])/l>=0.7) yes++;else no++;
        }
        if (yes<=no) continue;
      } else {
        const ha=along(A,ca,ca[ca.length-1]/2),pb=project(Br,cb,[ha[0],ha[1]]),hb=along(Br,cb,pb[0]);
        if (ha[2]*hb[2]+ha[3]*hb[3]<0.7) continue;
      }
      paired.add(i);paired.add(j);(partners[i] ??= []).push(j);(partners[j] ??= []).push(i);
      // midline runs where paired; at a fork node shared with a two-way way the gap closes to 0 naturally
      const mid=[];for (const q of pts) if (q) mid.push(q);
      pieces.push({pts:mid.map(q=>[q[0],q[1]]),gap:mid.map(q=>q[2]),ways:chains[i].ch.map(w=>w.id).concat(chains[j].ch.map(w=>w.id)),dual:true,
        tags:chains[i].ch.map(w=>w.t).concat(chains[j].ch.map(w=>w.t)),fwd:chains[i].ch.map(w=>w.id),bwd:chains[j].ch.map(w=>w.id)});
      // extend the midline to the carriageways' own ends where they converge on a shared node (fork)
    }
    for (let i=0;i<chains.length;i++) if (!paired.has(i)) pieces.push({pts:chains[i].pts,ways:chains[i].ch.map(w=>w.id),dual:false,oneway:true,tags:chains[i].ch.map(w=>w.t)});
    // runtime: the part of a paired chain no partner runs beside (a vertex test, world-fixed) stays a one-way road
    if (opt.local) for (const i of paired) {
      const P=chains[i].pts,cov=P.map(q=>partners[i].some(j=>{const B=chains[j].pts,cb=cumlen(B),[s,,d]=project(B,cb,q);return d<=45 && s>0.5 && s<cb[cb.length-1]-0.5;}));
      for (let a=0;a<P.length;) {
        if (cov[a]) {a++;continue;}
        let b=a;while (b+1<P.length && !cov[b+1]) b++;
        const run=P.slice(a,b+1);
        const L=opt.lattice ?? {X0:0,Z0:0},rid=`r${Math.round(run[0][0]+L.X0)},${Math.round(run[0][1]+L.Z0)}`;   // world-fixed: the run's first vertex
        if (run.length>=2 && cumlen(run).pop()>=10) pieces.push({pts:run,ways:chains[i].ch.map(w=>w.id),dual:false,oneway:true,tags:chains[i].ch.map(w=>w.t),rid});
        a=b+1;
      }
    }
    // stitch pieces end to end (endpoints within 12 m), keeping orientation of the longest piece
    const polys=stitch(pieces,!!opt.local);
    for (const pc of polys) {
      const cls=pc.tags.map(t=>t.highway).sort((a,b)=>classOf(b).rank-classOf(a).rank)[0];
      const rids=(pc.rids ?? []).sort();
      corridors.push({id:`${key}#${Math.min(...pc.ways)}${rids.length?'~'+rids.join('~'):''}`,key,name:pc.tags[0].name||pc.tags[0].ref||'',cls,pts:pc.pts,parts:pc.parts,ways:pc.ways,
        oneway:pc.parts.every(p=>p.oneway),tags:pc.tags});
    }
  }
  return {corridors,junctions:findJunctions(corridors,osm,opt)};
}

/** Liang-Barsky clip of a way's polyline to a box; returns one way record per inside run (ends keep node ids only when
 *  they are original vertices). */
function cropWay(w,[x0,z0,x1,z1]) {
  const P=w.pts,inside=q=>q[0]>=x0 && q[0]<=x1 && q[1]>=z0 && q[1]<=z1;
  if (P.every(inside)) return [w];
  const runs=[];let cur=null;
  const clip=(a,b)=>{
    let t0=0,t1=1;const dx=b[0]-a[0],dz=b[1]-a[1];
    for (const [pp,qq] of [[-dx,a[0]-x0],[dx,x1-a[0]],[-dz,a[1]-z0],[dz,z1-a[1]]]) {
      if (pp===0) {if (qq<0) return null;continue;}
      const r=qq/pp;if (pp<0) {if (r>t1) return null;if (r>t0) t0=r;} else {if (r<t0) return null;if (r<t1) t1=r;}
    }
    return [t0,t1];
  };
  for (let i=1;i<P.length;i++) {
    const c=clip(P[i-1],P[i]);
    if (!c) {if (cur) {runs.push(cur);cur=null;}continue;}
    const a=[P[i-1][0]+(P[i][0]-P[i-1][0])*c[0],P[i-1][1]+(P[i][1]-P[i-1][1])*c[0]];
    const b=[P[i-1][0]+(P[i][0]-P[i-1][0])*c[1],P[i-1][1]+(P[i][1]-P[i-1][1])*c[1]];
    if (!cur) cur={pts:[a],n0:c[0]===0?w.nodes[i-1]:`${w.id}:c${i}a`};
    cur.pts.push(b);cur.n1=c[1]===1?w.nodes[i]:`${w.id}:c${i}b`;
    if (c[1]<1) {runs.push(cur);cur=null;}
  }
  if (cur) runs.push(cur);
  return runs.filter(r=>r.pts.length>=2).map((r,k)=>({id:w.id,t:w.t,pts:r.pts,nodes:[r.n0,...Array(Math.max(0,r.pts.length-2)).fill(null),r.n1],crop:k}));
}

function stitch(pieces,noFold=false) {
  if (noFold) return stitchLocal(pieces);
  const left=pieces.map(p=>({...p,parts:[{s0:0,s1:0,dual:p.dual,oneway:!!p.oneway,ways:p.ways,fwd:p.fwd,bwd:p.bwd,tags:p.tags,gap:p.gap}]}));
  const out=[];
  while (left.length) {
    left.sort((a,b)=>cumlen(b.pts).pop()-cumlen(a.pts).pop());
    let cur={pts:left[0].pts.slice(),ways:left[0].ways.slice(),tags:left[0].tags.slice(),parts:[{...left[0].parts[0],n:left[0].pts.length,first:0}]};
    left.splice(0,1);
    let grew=true;
    while (grew) {
      grew=false;
      for (let i=0;i<left.length;i++) {
        const p=left[i].pts,a=cur.pts[0],b=cur.pts[cur.pts.length-1];
        const opts=[[hyp(p[0][0]-b[0],p[0][1]-b[1]),'tail',false],[hyp(p[p.length-1][0]-b[0],p[p.length-1][1]-b[1]),'tail',true],
          [hyp(p[p.length-1][0]-a[0],p[p.length-1][1]-a[1]),'head',false],[hyp(p[0][0]-a[0],p[0][1]-a[1]),'head',true]];
        opts.sort((x,y)=>x[0]-y[0]);
        if (opts[0][0]>12) continue;
        const [,where,rev]=opts[0];
        const q=rev?p.slice().reverse():p;
        if (noFold) {   // never fold back on itself (two clipped carriageway stubs would make a U-turn loop)
          const dir=(u,v)=>{const l=hyp(v[0]-u[0],v[1]-u[1])||1;return [(v[0]-u[0])/l,(v[1]-u[1])/l];};
          const c=cur.pts,t=where==='tail'?dir(c[c.length-2],c[c.length-1]):dir(c[0],c[1]),u=where==='tail'?dir(q[0],q[1]):dir(q[q.length-2],q[q.length-1]);
          if (t[0]*u[0]+t[1]*u[1]<-0.5) continue;
        }
        const part={...left[i].parts[0],rev};
        if (where==='tail') {part.first=cur.pts.length-1;cur.pts=cur.pts.concat(q.slice(1));part.n=q.length;cur.parts.push(part);}
        else {cur.parts.forEach(pp=>pp.first+=q.length-1);part.first=0;part.n=q.length;cur.pts=q.slice(0,-1).concat(cur.pts);cur.parts.unshift(part);}
        cur.ways=cur.ways.concat(left[i].ways);cur.tags=cur.tags.concat(left[i].tags);
        left.splice(i,1);grew=true;break;
      }
    }
    // stations of each part along the stitched axis
    const c=cumlen(cur.pts);
    for (const pp of cur.parts) {pp.s0=c[pp.first];pp.s1=c[Math.min(c.length-1,pp.first+pp.n-1)];}
    out.push(cur);
  }
  return out;
}

/** Runtime stitching, order-free: each piece end links to the nearest other piece end within 12 m that does not fold
 *  back (the U-turn guard), if that end chooses it too (ties by way id); chains are the linked runs, oriented as their
 *  lowest-id way runs. Every link depends only on the two ends and their neighbours, so windows that hold them agree. */
function stitchLocal(pieces) {
  const n=pieces.length,key=i=>Math.min(...pieces[i].ways);
  const E=[];for (let i=0;i<n;i++) for (const e of [0,1]) {const P=pieces[i].pts,m=P.length,p=e?P[m-1]:P[0],q=e?P[m-2]:P[1],l=hyp(p[0]-q[0],p[1]-q[1])||1;E.push({i,e,p,t:[(p[0]-q[0])/l,(p[1]-q[1])/l]});}
  const best=E.map(a=>{let b=null,bd=Infinity;
    for (const c of E) {if (c.i===a.i) continue;const d=hyp(a.p[0]-c.p[0],a.p[1]-c.p[1]);if (d>12) continue;
      if (a.t[0]*c.t[0]+a.t[1]*c.t[1]>0.5) continue;   // outward tangents must face each other (no fold back)
      if (d<bd-1e-9 || (Math.abs(d-bd)<=1e-9 && key(c.i)*2+c.e<key(b.i)*2+b.e)) {bd=d;b=c;}}
    return b;});
  const idx=a=>a.i*2+a.e,link=new Map();
  E.forEach((a,k)=>{const b=best[k];if (b && best[idx(b)]===a) link.set(k,idx(b));});
  const used=new Set(),out=[];
  const order=[...Array(n).keys()].sort((a,b)=>key(a)-key(b));
  for (const s0 of order) {
    if (used.has(s0)) continue;
    // walk to one end of the chain from s0, then collect forward
    let i=s0,e=0;const seen=new Set([i]);
    while (link.has(i*2+e)) {const j=link.get(i*2+e),pi=j>>1;if (seen.has(pi)) break;seen.add(pi);i=pi;e=1-(j&1);}
    // i is an end piece; its free end is e: walk from it
    const seq=[];let ci=i,ce=e;const vis=new Set();
    while (ci!=null && !vis.has(ci)) {vis.add(ci);seq.push({i:ci,rev:ce===1});const nx=link.get(ci*2+(1-ce));if (nx==null) break;ci=nx>>1;ce=nx&1;}
    seq.forEach(q=>used.add(q.i));
    // orientation fixed on the world (round 5): the chain's chord points along +D (67.5 deg from east toward south, a
    // heading no US grid uses, so a street's chord never sits near the flip). The lowest-id piece used before depends on
    // which ways the window holds: KC Main St ran opposite ways in two neighbouring tiles.
    const end=(q,last)=>{const P=pieces[q.i].pts;return (q.rev!==last)?P[P.length-1]:P[0];};
    const A0=end(seq[0],false),A1=end(seq[seq.length-1],true),D=[0.38268343,0.92387953];
    const S=(A1[0]-A0[0])*D[0]+(A1[1]-A0[1])*D[1]<0?seq.slice().reverse().map(q=>({i:q.i,rev:!q.rev})):seq;
    const cur={pts:[],ways:[],tags:[],parts:[]};
    for (const q of S) {
      const P=q.rev?pieces[q.i].pts.slice().reverse():pieces[q.i].pts;
      const first=cur.pts.length?cur.pts.length-1:0;
      cur.pts=cur.pts.length?cur.pts.concat(P.slice(1)):P.slice();
      const p=pieces[q.i];cur.ways=cur.ways.concat(p.ways);cur.tags=cur.tags.concat(p.tags);if (p.rid) (cur.rids ??= []).push(p.rid);
      cur.parts.push({s0:0,s1:0,dual:p.dual,oneway:!!p.oneway,ways:p.ways,fwd:p.fwd,bwd:p.bwd,tags:p.tags,gap:p.gap,rev:q.rev,first,n:P.length});
    }
    const c=cumlen(cur.pts);
    for (const pp of cur.parts) {pp.s0=c[pp.first];pp.s1=c[Math.min(c.length-1,pp.first+pp.n-1)];}
    out.push(cur);
  }
  return out;
}

/** Junctions: crossings or end-on meetings of corridor axes (an axis end within 30 m of another corridor's axis). */
function findJunctions(corridors,osm,opt={}) {
  const J=[];
  // runtime: two corridors meet only where the map connects them (a shared node near the meeting point): a street that
  // ends at a bridge beside a motorway, or crosses one at another level, is no junction
  let meets=()=>true;
  if (opt.local) {
    const wn=new Map(osm.ways.map(w=>[w.id,w])),nodesOf=new Map();
    for (const c of corridors) {const m=new Map();for (const id of c.ways) {const w=wn.get(id);if (w) w.nodes.forEach((n,k)=>{if (n && !m.has(n)) m.set(n,w.pts[k]);});}nodesOf.set(c.id,m);}
    meets=(a,b,p)=>{const A=nodesOf.get(a),B=nodesOf.get(b);for (const [n,q] of A) if (B.has(n) && hyp(q[0]-p[0],q[1]-p[1])<35) return true;return false;};
  }
  const signals=Object.entries(osm.nodes).filter(([,n])=>n.t.highway==='traffic_signals').map(([id,n])=>({id,p:n.p}));
  const stops=Object.entries(osm.nodes).filter(([,n])=>n.t.highway==='stop'||n.t.highway==='give_way').map(([id,n])=>({id,p:n.p,t:n.t}));
  for (let i=0;i<corridors.length;i++) for (let j=0;j<corridors.length;j++) {
    if (i===j) continue;
    const A=corridors[i],B=corridors[j];
    const ca=cumlen(A.pts),cb=cumlen(B.pts);
    // A's ends meeting B (T or end of a cross street), extended up to 30 m along A's end tangent
    for (const end of [0,1]) {
      const e=end?A.pts[A.pts.length-1]:A.pts[0];
      const [sb,ub,d]=project(B.pts,cb,e);
      if (d>30 || sb<=0.01 || sb>=cb[cb.length-1]-0.01) continue;
      const a=along(A.pts,ca,end?ca[ca.length-1]:0),dir=end?1:-1;
      const ext=[[e[0],e[1]],[e[0]+a[2]*dir*40,e[1]+a[3]*dir*40]];
      const back=[[e[0]-a[2]*dir*40,e[1]-a[3]*dir*40],[e[0],e[1]]];
      const x=polyX(ext,B.pts)||polyX(back,B.pts);
      if (!x) continue;
      if (meets(A.id,B.id,[x[4],x[5]])) J.push({a:A.id,b:B.id,p:[x[4],x[5]],kind:'end',endA:end});
    }
    if (i<j) {
      // true crossings of the two axes
      for (let k=1;k<A.pts.length;k++) {
        const seg=[A.pts[k-1],A.pts[k]],x=polyX(seg,B.pts);
        if (x && meets(A.id,B.id,[x[4],x[5]])) J.push({a:A.id,b:B.id,p:[x[4],x[5]],kind:'cross'});
      }
    }
  }
  // merge junction records closer than 20 m into one junction (dual carriageway nodes, T + cross duplicates)
  // (runtime: order-free) records linked by chains under 20 m form one junction; its centre is the mean of the axes'
  // crossing points, else of all its records: the same junction from any window, whatever order the corridors came in
  let out=[];
  if (opt.local) {
    const par=J.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
    for (let i=0;i<J.length;i++) for (let j=i+1;j<J.length;j++) if (hyp(J[i].p[0]-J[j].p[0],J[i].p[1]-J[j].p[1])<20) {const a=f(i),b=f(j);if (a!==b) par[Math.max(a,b)]=Math.min(a,b);}
    const G=new Map();J.forEach((r,i)=>{const k=f(i);if (!G.has(k)) G.set(k,[]);G.get(k).push(r);});
    for (const recs of G.values()) {
      const cx=recs.filter(r=>r.kind==='cross'),use=cx.length?cx:recs;
      const p=[use.reduce((a,r)=>a+r.p[0],0)/use.length,use.reduce((a,r)=>a+r.p[1],0)/use.length];
      out.push({p,n:recs.length,corridors:new Set(recs.flatMap(r=>[r.a,r.b])),recs});
    }
    out.sort((a,b)=>a.p[0]-b.p[0] || a.p[1]-b.p[1]);
  } else for (const r of J) {
    let m=out.find(o=>hyp(o.p[0]-r.p[0],o.p[1]-r.p[1])<20);
    if (!m) {m={p:r.p.slice(),n:0,corridors:new Set(),recs:[]};out.push(m);}
    m.recs.push(r);m.corridors.add(r.a);m.corridors.add(r.b);
    // prefer the crossing point of the axes for the centre
    if (r.kind==='cross' || !m.n) m.p=r.p.slice();
    m.n++;
  }
  for (const m of out) {
    m.corridors=[...m.corridors].sort();
    const sig=signals.filter(s=>hyp(s.p[0]-m.p[0],s.p[1]-m.p[1])<30);
    m.control=sig.length?'signal':stops.some(s=>hyp(s.p[0]-m.p[0],s.p[1]-m.p[1])<30)?'stop':'none';
    m.signalNodes=sig.map(s=>s.id).sort();
    m.id=`J${m.corridors.join('|')}@${m.p[0].toFixed(0)},${m.p[1].toFixed(0)}`;
  }
  return out;
}
