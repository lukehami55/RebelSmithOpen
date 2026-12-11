// Road kit at runtime (?roadkit=tiled): the kit plans the streets of any place from what the game already streams, once per
// tile (256 m, fixed on the Earth with the frame) over the tile and a 160 m halo. A tile's own map points (signals, stop
// signs, crossings) reach 64 m past it, enough for every junction its records cover (their controls stand within ~40 m),
// so a tile's answer depends on nothing another tile might lack. Seams: every decision is local (piece state from the
// tags at its own stretch, alignment filleted from the map's own vertices, junctions from their legs), so two tiles agree
// where they overlap; the records cover the tile plus a strip past its edges (EDGE) and are quantised to the millimetre.
//
// Input (kitInputs): the block's map pieces with their tags (streets2 osm.js tagsOf: survey + federal inventory lanes),
// mapped signals, stop signs and crossings. No place-specific precomputation.
import {BLOCK,HALO} from '../../streets2/block.js';
import {clipRuns,planned,tagsOf} from '../../streets2/osm.js';
import {buildPlan} from './plan.js';
import {assembleArea} from './area.js';
import {turnSweeps} from './turns.js';
import {triangulate,union,difference,intersection,offsetShape,shapeArea} from './geom.js';

export const EDGE=24;
const ENV_FULL=typeof process!=='undefined' && !!process.env?.K1FULL;   // node A/B: build the whole window   // records reach this far past the block (a tile's padded window)

/** Evidence that has nothing: every reading is "unknown", so the kit falls back to the class-typical piece. */
export class NoEvidence {
  constructor(size) {this.N=Math.round(size/0.15);this.res=size/this.N;this.L={};this.tier='none';this.meta={tier:'none'};this.w={pL:0,pP:0,y1p:0};}
  v() {return 0;}
  inside() {return true;}
  paint() {return 0;}
  paved() {return 0;}
  profile(A,s,u0,u1,du=0.1) {
    const n=Math.round((u1-u0)/du)+1,z=()=>new Float32Array(n),P={u:z(),carr:z(),isl:z(),pmax:z(),pmean:z(),yel:z(),vis:z(),step:z(),inside:1};
    for (let i=0;i<n;i++) P.u[i]=u0+i*du;
    return P;
  }
}

const hash=s=>{let h=2166136261;for (let i=0;i<s.length;i++) {h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)%2147483647+1;};

/** Serializable inputs of one block: roads over the block and its halo, with tags; signals, stops, crossings. */
export function kitInputs(tile) {
  const [w,n,e]=tile.bounds,core=Math.round(e-w),bx=Math.round(w/core),bz=Math.round(n/core);
  const X0=Math.round(w)-HALO,Z0=Math.round(n)-HALO,SIZE=core+2*HALO,box=[X0,Z0,X0+SIZE,Z0+SIZE];
  const over=b=>b[0]<=box[2] && b[2]>=box[0] && b[1]<=box[3] && b[3]>=box[1];
  const v=tile.vectors,inBox=p=>p[0]>=box[0] && p[0]<=box[2] && p[1]>=box[1] && p[1]<=box[3];
  const roads=v.roads.filter(r=>planned(r) && r.points.length>1 && over(r.box)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
    .map(r=>({id:r.id,name:r.name ?? '',cls:r.cls,points:r.points.map(p=>[p[0],p[1]]),joints:r.joints ?? [],tags:tagsOf(r)}));
  const pt=s=>s.point ?? s;
  // map points from the wide read (data/vectors.js kitPoints: the tile's fetch reaches the whole window), sorted so the
  // inputs do not depend on fetch order; the tile's own lists where the wide read is missing
  const kp=v.kitPoints,wide=k=>(kp?.[k]?.length || !v[k]?.length?kp?.[k]:null) ?? v[k] ?? [],ord=(a,b)=>pt(a)[0]-pt(b)[0] || pt(a)[1]-pt(b)[1];
  const dedup=L=>L.filter((q,i)=>!i || Math.hypot(pt(q)[0]-pt(L[i-1])[0],pt(q)[1]-pt(L[i-1])[1])>1e-3);
  return {bx,bz,core,halo:HALO,X0,Z0,size:SIZE,roads,
    signals:dedup(wide('signals').filter(q=>inBox(pt(q))).sort(ord)).map(pt),stops:dedup(wide('stops').filter(q=>inBox(pt(q))).sort(ord)).map(pt),
    crossings:(v.paths ?? []).filter(p=>p.crosswalk && p.points?.length>1 && over(p.box)).map(p=>({id:p.id,points:p.points.map(q=>[q[0],q[1]])})),
    // mapped crossing nodes on the street (highway=crossing): a marked one puts a crosswalk on its leg (area.js markedCrossing)
    xnodes:wide('crossings').filter(c=>inBox(pt(c))).sort(ord).map(c=>({p:[pt(c)[0],pt(c)[1]],crossing:c.tags?.crossing ?? '',mk:c.tags?.['crossing:markings'] ?? ''})),
    rail:levelCrossings(roads,(v.rails ?? []).filter(r=>!r.bridge && !r.tunnel && r.points?.length>1),inBox),
    // mapped tracks on the ground (rail, light rail, tram): a median that holds one or runs beside it is a track or
    // painted separator, never raised concrete (islandRail)
    tracks:(v.rails ?? []).filter(r=>!r.bridge && !r.tunnel && r.points?.length>1 && over(r.box)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
      .map(r=>({id:r.id,kind:r.kind ?? '',points:r.points.map(p=>[p[0],p[1]])}))};
}

/** Level crossings (railway=level_crossing): where a mapped track on the ground crosses a street, in the box. */
function levelCrossings(roads,rails,inBox) {
  const out=[];
  for (const t of rails) for (const r of roads) {
    if (r.tags.bridge==='yes' || +r.tags.layer<0) continue;
    for (let i=1;i<t.points.length;i++) for (let j=1;j<r.points.length;j++) {
      const a=t.points[i-1],b=t.points[i],c=r.points[j-1],d=r.points[j];
      const den=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if (Math.abs(den)<1e-9) continue;
      const u=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/den,w=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/den;
      if (u<0 || u>1 || w<0 || w>1) continue;
      const p=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
      if (inBox(p) && !out.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<1)) out.push(p);
    }
  }
  return out.sort((p,q)=>p[0]-q[0] || p[1]-q[1]);
}

/** The kit's OSM record (tools/kit/ev_export.py format) in the block frame (world minus [X0, Z0]). */
export function kitOsm(I) {
  const {X0,Z0,size}=I,box=[X0,Z0,X0+size,Z0+size],ways=[],nodes={};
  const loc=p=>[p[0]-X0,p[1]-Z0];
  for (const r of I.roads) {
    const keys=new Map(r.joints.map(j=>[j.i,j.key])),last=r.points.length-1;
    const t={...r.tags};if (r.name) t.name=r.name;
    clipRuns(r.points,box).forEach((run,k)=>{
      // a run the window cut carries on to the way's next real vertex outside (never a vertex made by the cut): every
      // fillet then sits on the map's own vertices and segments, whatever the window
      const stub=run.some(q=>q.i<0) && run.slice(1).reduce((a,q,m)=>a+Math.hypot(q.p[0]-run[m].p[0],q.p[1]-run[m].p[1]),0)<5;
      if (run[0].i<0 && run.length>1 && run[1].i>0) run=[{p:r.points[run[1].i-1],i:run[1].i-1},...run.slice(1)];
      if (run.at(-1).i<0 && run.length>1 && run.at(-2).i>=0 && run.at(-2).i<last) run=[...run.slice(0,-1),{p:r.points[run.at(-2).i+1],i:run.at(-2).i+1}];
      const ids=[],pts=[];
      for (const [m,q] of run.entries()) {
        const id=q.i>=0 && keys.has(q.i)?`j:${keys.get(q.i)}`:q.i===0 || q.i===last?`e:${r.id}:${q.i}`:`v:${r.id}:${q.i>=0?q.i:'c'+k+'.'+m}`;
        const p=loc(q.p);
        if (pts.length && Math.hypot(p[0]-pts.at(-1)[0],p[1]-pts.at(-1)[1])<.05) continue;
        ids.push(id);pts.push(p);nodes[id] ??= {t:{},p};
      }
      // a stub the halo edge cut off (under 5 m, one end on the edge) is 160 m from the block: drop it (it can only confuse stitching)
      if (stub) return;
      if (pts.length>1) ways.push({id:hash(`${r.id}:${k}`),t,nodes:ids,pts});
    });
  }
  I.signals.forEach((p,i)=>{nodes[`s:${i}`]={t:{highway:'traffic_signals'},p:loc(p)};});
  I.stops.forEach((p,i)=>{nodes[`t:${i}`]={t:{highway:'stop'},p:loc(p)};});
  // a crossing node is a marked crosswalk only when its tags say so (crossing:markings, or crossing=marked / zebra /
  // uncontrolled / traffic_signals); an untagged node puts no bars down
  const marked=c=>c.mk?c.mk!=='no':/^(marked|zebra|uncontrolled|traffic_signals)$/.test(c.crossing);
  (I.xnodes ?? []).filter(marked).forEach((c,i)=>{const t={highway:'crossing'};if (c.crossing) t.crossing=c.crossing;if (c.mk) t['crossing:markings']=c.mk;nodes[`c:${i}`]={t,p:loc(c.p)};});
  (I.rail ?? []).forEach((p,i)=>{nodes[`x:${i}`]={t:{railway:'level_crossing'},p:loc(p)};});
  const cross=I.crossings.map(c=>({id:hash(String(c.id)),t:{highway:'footway',footway:'crossing'},pts:c.points.map(loc)}));
  return {ways,nodes,cross,hpms:[]};
}

const mm=v=>Math.round(v*1000)/1000;

/** One block's records in world metres: {zone, pave, islands, white, yellow, ms, log}. */
export function kitBlock(I) {
  // bridges and tunnels stay the game's (decks, portals): the kit lays streets on the ground only
  // roundabouts too: the kit has no roundabout piece, so the ring (and a margin round it) stays the game's
  const ringWay=r=>r.tags.junction==='roundabout' || r.tags.junction==='circular';
  const grade=r=>r.tags.bridge!=='yes' && !(+r.tags.layer<0) && !ringWay(r);
  const rings=ringHoles(I);
  I={...I,roads:I.roads.filter(grade),off:I.roads.filter(r=>!grade(r)).map(r=>({name:r.name,what:ringWay(r)?'roundabout':r.tags.bridge==='yes'?'bridge':'tunnel',at:r.points[r.points.length>>1]}))};
  const t0=performance.now(),ev=new NoEvidence(I.size),osm=kitOsm(I);
  const plan=buildPlan(ev,osm,{tags:true,noRefine:true,noTracks:true,noPieceRefine:true,localAlign:true,lattice:{X0:I.X0,Z0:I.Z0,G:96}});
  plan.osm=osm;
  const t1=performance.now();
  const {X0,Z0}=I,core=I.core ?? BLOCK,halo=I.halo ?? HALO,lo=halo-EDGE,hi=halo+core+EDGE;
  // geometry only for the tile and its edge strip (the halo is read for decisions: alignment, pairing, pieces, junctions)
  const area=assembleArea(plan,ev,{tags:true,lanes:true,keep:ENV_FULL?null:[lo,lo,hi,hi]});
  const t2=performance.now();
  const inside=ring=>ring.some(([x,z])=>x>=lo && x<=hi && z>=lo && z<=hi);
  const polys=P=>P.filter(p=>inside(p[0])).map(p=>({outer:p[0].map(([x,z])=>[mm(x+X0),mm(z+Z0)]),holes:p.slice(1).map(h=>h.map(([x,z])=>[mm(x+X0),mm(z+Z0)]))}));
  if (rings.length) {   // cut the roundabouts out: the game's ring and its live approach ends show through
    const cut=P=>P.length?difference(P,rings):P;
    area.street=cut(area.street);area.zone=cut(area.zone);
    for (const k of [30,100,101]) if (area.codes[k]) area.codes[k]=cut(area.codes[k]);
  }
  const pave=area.street;   // street and gutter together: the carriageway; its holes are islands and ground the kit leaves
  const tris=P=>{const out=[];for (const p of P) if (inside(p[0])) for (const t of triangulateFlat(p)) out.push(...t.map((v,i)=>mm(v+(i%2?Z0:X0))));return Float64Array.from(out);};
  // islands are the kit's island pieces only (raised medians of R pieces, corner islands of slips): a decision of the
  // plan, never "a hole that happens to close" (other holes, triangles and blocks between streets, stay the game's)
  const islands=(area.codes[30] ?? []).filter(p=>inside(p[0]));
  if (globalThis.process?.env?.K1AREA) globalThis.__k1areaDbg=area;
  const isl=islandGate(islands,area.lanes,area.cornerIsl ?? [],globalThis.process?.env?.K1NOTURN?[]:turnSweeps(area.jns));
  islandRail(isl,I);
  const islandsKept=isl.islands,kept=islandsKept.map((p,i)=>inside(p[0])?i:-1).filter(i=>i>=0);
  // the ledger's fallbacks: holes of the kit's pavement that are no kit island stay the game's surface
  const inR=(r,x,z)=>{let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
  let holes=0;
  for (const p of pave) if (inside(p[0])) for (const h of p.slice(1)) {
    if (Math.abs(shapeArea([[h]]))<2) continue;
    const [x,z]=h.reduce((s,q)=>[s[0]+q[0]/h.length,s[1]+q[1]/h.length],[0,0]);
    if (!islands.some(q=>inR(q[0],x,z))) holes++;
  }
  // lanes and stop lines for traffic, over the block and 120 m around it (a lane the tile owns runs on past its edge)
  const near=(p,m)=>p[0]>=halo-m && p[0]<=halo+core+m && p[1]>=halo-m && p[1]<=halo+core+m;
  const lanes=area.lanes.filter(l=>l.pts.some(p=>near(p,120))).map(l=>({k:l.k,pts:Float64Array.from(l.pts.flatMap(([x,z])=>[mm(x+X0),mm(z+Z0)]))}));
  const stops=area.stops.filter(([a,b])=>near(a,60)||near(b,60)).map(([a,b])=>[mm(a[0]+X0),mm(a[1]+Z0),mm(b[0]+X0),mm(b[1]+Z0)]);
  return {block:[I.bx,I.bz],core,nofit:noFit(I,plan,area,X0,Z0,inside0(I)),lanes,stops,zone:polys(area.zone),pave:polys(pave),islands:kept.map(i=>polys([islandsKept[i]])[0]),islandInfo:kept.map(i=>isl.info[i]),paveAdd:polys(isl.paveAdd),ledger:{islands:islands.length,trimmed:isl.trimmed,turned:isl.turned,rail:isl.railed ?? 0,dropped:isl.dropped,holes},white:tris(area.codes[100] ?? []),yellow:tris(area.codes[101] ?? []),
    ms:{plan:Math.round(t1-t0),area:Math.round(t2-t1)},log:plan.log,plan,area};
}

/** Roundabout rings in window metres, each the hull of a connected group of ring ways grown by its carriageway and
 *  a margin (half width + 3 m): what the kit leaves to the game. */
function ringHoles(I) {
  const R=I.roads.filter(r=>r.tags.junction==='roundabout' || r.tags.junction==='circular');
  if (!R.length) return [];
  const par=R.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.5;
  for (let i=0;i<R.length;i++) for (let j=i+1;j<R.length;j++) {
    const a=R[i].points,b=R[j].points;
    if ([a[0],a.at(-1)].some(p=>near(p,b[0]) || near(p,b.at(-1)))) par[f(i)]=f(j);
  }
  const G=new Map();R.forEach((r,i)=>{const k=f(i);if (!G.has(k)) G.set(k,[]);G.get(k).push(r);});
  const out=[];
  for (const ws of [...G.values()].sort((a,b)=>a[0].id<b[0].id?-1:1)) {
    const pts=ws.flatMap(r=>r.points).map(p=>[p[0]-I.X0,p[1]-I.Z0]);
    const lanes=Math.max(1,...ws.map(r=>parseInt(r.tags.lanes,10)||1));
    const h=hull(pts);if (h.length<3) continue;
    out.push(...offsetShape([[h]],lanes*2.4+3));
  }
  return out.length?union(out):[];
}
function hull(P) {   // monotone chain, CCW
  const p=P.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];
  for (const q of p) {while (lo.length>=2 && cr(lo.at(-2),lo.at(-1),q)<=0) lo.pop();lo.push(q);}
  for (const q of p.reverse()) {while (up.length>=2 && cr(up.at(-2),up.at(-1),q)<=0) up.pop();up.push(q);}
  return lo.slice(0,-1).concat(up.slice(0,-1));
}

/** Rail separators (lead r7): a median that holds a mapped track (rail, light rail, tram), has one running beside it
 *  (10 m or more of track within 3 m of its outline), or has a level crossing within 60 m is a track or painted
 *  separator, never raised concrete: info.rail, and the hook lays it flush (game-hook.js). Corner islands are not
 *  touched. Window frame. */
function islandRail(isl,I) {
  const T=(I.tracks ?? []).map(t=>t.points.map(([x,z])=>[x-I.X0,z-I.Z0])),X=(I.rail ?? []).map(([x,z])=>[x-I.X0,z-I.Z0]);
  if (!T.length && !X.length) return;
  const inR=(r,x,z)=>{let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
  const dSeg=(p,a,b)=>{const ex=b[0]-a[0],ez=b[1]-a[1],L=ex*ex+ez*ez,t=L>0?Math.max(0,Math.min(1,((p[0]-a[0])*ex+(p[1]-a[1])*ez)/L)):0;return Math.hypot(p[0]-a[0]-t*ex,p[1]-a[1]-t*ez);};
  const dRing=(r,p)=>{let d=Infinity;for (let i=0,j=r.length-1;i<r.length;j=i++) d=Math.min(d,dSeg(p,r[j],r[i]));return d;};
  isl.islands.forEach((p,k)=>{
    const info=isl.info[k];if (info.corner) return;
    const r=p[0];let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for (const [x,z] of r) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    let near=0,why='';
    for (const t of T) for (let i=1;i<t.length && !why;i++) {
      const a=t[i-1],b=t[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L));
      if (Math.max(a[0],b[0])<x0-3 || Math.min(a[0],b[0])>x1+3 || Math.max(a[1],b[1])<z0-3 || Math.min(a[1],b[1])>z1+3) continue;
      for (let j=0;j<n;j++) {const q=[a[0]+(b[0]-a[0])*(j+.5)/n,a[1]+(b[1]-a[1])*(j+.5)/n];if (q[0]<x0-3 || q[0]>x1+3 || q[1]<z0-3 || q[1]>z1+3) continue;
        if (inR(r,q[0],q[1])) {why='holds a track';break;}if (dRing(r,q)<=3) {near+=L/n;if (near>=10) {why='track beside';break;}}}
    }
    if (!why && X.some(q=>q[0]>x0-60 && q[0]<x1+60 && q[1]>z0-60 && q[1]<z1+60 && (inR(r,q[0],q[1]) || dRing(r,q)<=60))) why='level crossing within 60 m';
    if (why) {info.rail=why;isl.railed=(isl.railed ?? 0)+1;}
  });
}

/** Swept-path gate (Sol audit r4): no island may stand in a legal travel path. A lane of the kit that crosses or turns
 *  into an island (any lane whose centre comes within GATE of it, so a car's side would strike the kerb; a lane running
 *  along the island, its own carriageway or a bay beside a nose, only within ALONG) trims it: the island loses what lies
 *  within that reach of the lane, and the cut-away part is plain pavement (no hatch: it is travel way). What is left
 *  under 2 m2 or under 1.2 m wide goes too. Each island also says whether it is a slip's corner island (white hatch
 *  when painted) or a median (yellow). Returns the islands as built, their info, the pavement to add, and counts. */
function islandGate(islands,lanes,corner,sweeps=[]) {
  const GATE=1.0,ALONG=0.3;
  const inR=(r,x,z)=>{let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
  const inG=(G,x,z)=>G.some(g=>inR(g[0],x,z) && !g.slice(1).some(h=>inR(h,x,z)));
  const bb=r=>{let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for (const [x,z] of r) {if (x<x0) x0=x;if (x>x1) x1=x;if (z<z0) z0=z;if (z>z1) z1=z;}return [x0,z0,x1,z1];};
  const segs=[];
  for (const l of lanes) for (let i=1;i<l.pts.length;i++) {
    const a=l.pts[i-1],b=l.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if (L<1e-6) continue;
    segs.push({a,b,L,tx:(b[0]-a[0])/L,tz:(b[1]-a[1])/L,box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
  }
  const ribbon=(g,h)=>{const nx=-g.tz*h,nz=g.tx*h,ex=g.tx*h,ez=g.tz*h;
    return [[[g.a[0]+nx-ex,g.a[1]+nz-ez],[g.b[0]+nx+ex,g.b[1]+nz+ez],[g.b[0]-nx+ex,g.b[1]-nz+ez],[g.a[0]-nx-ex,g.a[1]-nz-ez]]];};
  const outI=[],info=[],paveAdd=[];let trimmed=0,dropped=0,turned=0;
  const sw=sweeps.map(q=>({...q,box:bb(q.ring)}));
  for (const p of islands) {
    const [a0,b0,a1,b1]=bb(p[0]);
    const isCorner=corner.some(c=>{const [c0,d0,c1,d1]=bb(c[0]);return c0<a1 && c1>a0 && d0<b1 && d1>b0 && shapeArea(intersection([p],[c]))>0.5;});
    const r=p[0];let cx=0,cz=0;for (const [x,z] of r) {cx+=x;cz+=z;}cx/=r.length;cz/=r.length;
    let sxx=0,szz=0,sxz=0;for (const [x,z] of r) {const dx=x-cx,dz=z-cz;sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
    const th=0.5*Math.atan2(2*sxz,sxx-szz),ax=Math.cos(th),az=Math.sin(th),elong=sxx+szz>0?Math.sqrt((sxx-szz)**2+4*sxz*sxz)/(sxx+szz):0;
    const G=offsetShape([p],GATE),Ga=offsetShape([p],ALONG),[x0,z0,x1,z1]=bb(G[0]?.[0] ?? r);
    const cut=[];
    for (const g of segs) {
      if (g.box[2]<x0 || g.box[0]>x1 || g.box[3]<z0 || g.box[1]>z1) continue;
      const along=elong>0.6 && Math.abs(g.tx*ax+g.tz*az)>0.94,T=along?Ga:G,n=Math.max(1,Math.ceil(g.L));
      let hit=false;for (let j=0;j<=n && !hit;j++) hit=inG(T,g.a[0]+(g.b[0]-g.a[0])*j/n,g.a[1]+(g.b[1]-g.a[1])*j/n);
      if (hit) cut.push(ribbon(g,along?ALONG:GATE));
    }
    // turning movements (turns.js: AASHTO P / SU-30 envelopes of left turns and designed slips)
    let byTurn=false;
    for (const q of sw) {
      if (q.box[2]<a0 || q.box[0]>a1 || q.box[3]<b0 || q.box[1]>b1) continue;
      if (shapeArea(intersection([p],[[q.ring]]))>0.05) {cut.push([q.ring]);byTurn=true;}
    }
    if (byTurn) turned++;
    let keep=[p];
    if (cut.length) {keep=difference([p],union(cut));trimmed++;}
    keep=offsetShape(offsetShape(keep,-0.6),0.6).filter(q=>shapeArea([q])>=2);   // no sliver of kerb is left behind
    const gone=difference([p],keep);if (gone.length) paveAdd.push(...gone);
    if (!keep.length) {dropped++;continue;}
    for (const q of keep) {outI.push(q);info.push({corner:isCorner,trimmed:cut.length>0});}
  }
  return {islands:outI,info,paveAdd,trimmed,dropped,turned};
}

const inside0=I=>{const c=I.core ?? BLOCK,h=I.halo ?? HALO;return p=>p[0]>=h && p[0]<h+c && p[1]>=h && p[1]<h+c;};
/** The ledger's "no piece fit" list for a tile (only what lies in the tile itself): what the kit met and has no
 *  standard piece for, or left to the game. [{what, name, at:[x, z] world}] */
function noFit(I,plan,area,X0,Z0,own) {
  const out=[],add=(what,name,p)=>{if (own(p)) out.push({what,name,at:[mm(p[0]+X0),mm(p[1]+Z0)]});};
  for (const o of I.off ?? []) {const p=[o.at[0]-X0,o.at[1]-Z0];add(o.what+' (left to the game)',o.name,p);}
  for (const r of I.roads) {
    const t=r.tags,mid=r.points[r.points.length>>1],p=[mid[0]-X0,mid[1]-Z0];
    for (const [tk,lk] of [['turn:lanes','lanes'],['turn:lanes:forward','lanes:forward'],['turn:lanes:backward','lanes:backward']]) {
      const n=t[tk]?.split('|').length;
      if (n && t[lk] && n!==+t[lk] && !(tk==='turn:lanes' && t.oneway!=='yes')) add(`turn lanes ${n} vs lanes ${t[lk]} (${tk})`,r.name,p);
    }
  }
  for (const l of plan.log) {
    const m=/^slip-design .* at (-?[\d.]+),(-?[\d.]+) .*"legal":false/.exec(l);
    if (m) add('slip with no legal island (corner drawn plain)','',[+m[1],+m[2]]);
  }
  for (const j of area.jns ?? []) if (j.corners?.some(c=>!c.arc && !c.island)) add('corner return with no standard radius fit','',j.J?.p ?? j.p ?? [0,0]);
  return out;
}

function triangulateFlat(p) {return triangulate([p]).map(t=>t.slice(0,6));}

const held=new Map();
/** The kit records reaching a tile (tiled mode). Each worker keeps the last few blocks. */
export function roadKitTiled(tile) {
  const I=kitInputs(tile),key=`${tile.origin.centerLat},${tile.origin.centerLon}:${I.bx},${I.bz}`;
  (globalThis.__kitIn ??= {})[key]=I;   // for tools/kit/dump-inputs.mjs (worker.evaluate)
  const ks=Object.keys(globalThis.__kitIn);if (ks.length>12) delete globalThis.__kitIn[ks[0]];
  let r=held.get(key);
  if (!r) {
    r=kitBlock(I);delete r.plan;delete r.area;
    (globalThis.__kitMs ??= []).push({b:I.bx+','+I.bz,roads:I.roads.length,...r.ms});
    held.set(key,r);if (held.size>8) held.delete(held.keys().next().value);
  }
  return [r];
}
