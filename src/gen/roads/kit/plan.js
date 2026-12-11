// Road kit: the one assembled plan for an area. Corridors (alignment + piece sequence) and junction pieces, as compact
// records. Every consumer (pavement, curbs, sidewalks, paint, later collision and lane paths) reads this plan.
import {buildNetwork} from './network.js';
import {fitAlignment,filletAlignment,gridStations} from './align.js';
import {classOf,PARAM,bayTaper} from './standards.js';
import {cumlen} from './geom.js';
import {observe,stationCosts,viterbi,runs,refitPiece,refineAlignment,parseKey,keyOf,KINDS,NLR_LIST} from './solve.js';
import {linkTracks,measureTracks} from './tracks.js';
import {findSlips,fitSlip} from './slip.js';
import {refineCorridor,corridorCost,placeNoses,medianOpenings,separatorContinuity} from './refine.js';
const ENV=globalThis.process?.env ?? {};

const STEP=2;

/** Way station ranges along a corridor axis: [{s0, s1, dir: 'F'|'B'|'2', tags}] */
function wayRanges(cor,A,osm) {
  const byId=new Map(osm.ways.map(w=>[w.id,w]));
  const out=[];
  for (const id of new Set(cor.ways)) {
    const w=byId.get(id);if (!w) continue;
    const pr=w.pts.map(q=>A.project(q));
    if (pr.some(p=>p[2]>40)) {/* part of the way is far from the axis (outside the corridor) */}
    const near=pr.filter(p=>p[2]<40);if (near.length<2) continue;
    const s0=Math.min(...near.map(p=>p[0])),s1=Math.max(...near.map(p=>p[0]));
    const one=w.t.oneway==='yes'||w.t.oneway==='1';
    const dir=!one?'2':(near[near.length-1][0]>near[0][0]?'F':'B');
    out.push({s0,s1,dir,t:w.t,id});
  }
  return out;
}

/** HPMS through-lane count at each station (nearest parallel HPMS section within 12 m of the axis), or null. */
function hpmsLanes(A,osm) {
  const segs=[];
  for (const h of osm.hpms||[]) {
    const n=h.a?.THROUGH_LANES;if (!(n>0)) continue;
    for (let i=0;i+1<h.pts.length;i++) segs.push([h.pts[i],h.pts[i+1],n]);
  }
  return s=>{
    const [x,z,tx,tz]=A.at(s);let best=null,bd=12;
    for (const [a,b,n] of segs) {
      const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz;if (!L2) continue;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L2));
      const d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);
      if (Math.abs(dx*tx+dz*tz)/Math.sqrt(L2)<0.8) continue;   // must run along the corridor
      if (d<bd) {bd=d;best=n;}
    }
    return best;
  };
}

function priorFor(cor,ranges,hp) {
  return s=>{
    const tl=hp?hp(s):null;
    const here=ranges.filter(r=>s>=r.s0-1 && s<=r.s1+1);
    // class of the way under this station (a corridor can change class along its length)
    const hw=here.map(r=>r.t.highway).filter(Boolean).map(h=>h.replace(/_link$/,''));
    const d=hw.length?hw.map(h=>classOf(h)).sort((a,b)=>b.rank-a.rank)[0]:classOf(cor.cls);
    const F=here.find(r=>r.dir==='F'),B=here.find(r=>r.dir==='B'),T=here.find(r=>r.dir==='2');
    const dual=!!(F && B);
    const lanes=v=>{const n=parseInt(v,10);return Number.isFinite(n)?n:null;};
    return (kind,f,b)=>{
      let c=0;
      if (dual) {if (kind!=='R' && kind!=='P') c+=1.0;}   // OSM splits carriageways at painted channelisation too: soft
      else if (kind==='R') c+=1.5;
      if (d.rank<=2) {if (kind==='T' || kind==='P' || kind==='R') c+=4;if (kind==='C') c+=0.6;if (f.n>1 || b.n>1) c+=3;}
      else if (kind==='N') c+=2;
      // OSM lane counts often leave out a right-turn lane that feeds a separately mapped *_link (slip) way
      const dl=(t,L)=>Math.min(Math.abs(t.n+t.l+t.r-L),t.r?Math.abs(t.n+t.l-L):Infinity);
      if (F && lanes(F.t.lanes)!=null) c+=1.0*dl(f,lanes(F.t.lanes));
      if (B && lanes(B.t.lanes)!=null) c+=1.0*dl(b,lanes(B.t.lanes));
      if (!dual && T && lanes(T.t.lanes)!=null) c+=1.0*Math.abs(f.n+b.n-lanes(T.t.lanes));
      // unbalanced cross-section (a turn bay opposite a receiving lane, e.g. L+T against 2 lanes, is balanced)
      if (f.n!==b.n && f.n+f.l+f.r!==b.n+b.l+b.r) c+=0.8;
      // dual left-turn lanes: arterial practice, rare on local streets
      for (const t of [f,b]) {if (t.l===2) c+=d.rank<=2?6:1.0;if (t.r===2) c+=d.rank<=2?6:1.0;}
      // HPMS THROUGH_LANES (both directions, through lanes only): soft, it is a section-level inventory value
      if (tl!=null) c+=0.7*Math.abs(f.n+b.n-tl);
      return c;
    };
  };
}

const SLIP_BAY=+(ENV.K1SLIPBAY??0.4);

/** Design speed per axis vertex (runtime fillets): the class of the way(s) the vertex lies on (nearest, within 0.5 m of
 *  the nearest; a dual's midline vertex lies between its carriageways), never the chain's highest class -- which ways
 *  a chain reaches depends on the window. */
function vertexMph(cor,osm) {
  if (!cor.ways?.length) return classOf(cor.cls).mph;
  return cor.pts.map(q=>classOf(clsNear(cor,q,osm)).mph);
}
/** The class of a corridor at a point: the highest class of its ways that pass nearest the point (within 0.5 m of the
 *  nearest). World-fixed, unlike the chain's class, which depends on which ways the window's chain reaches. */
function clsNear(cor,q,osm) {
  const ws=(osm._byId ??= new Map(osm.ways.map(w=>[w.id,w]))),W=(cor.ways ?? []).map(id=>ws.get(id)).filter(w=>w?.pts?.length>1);
  if (!W.length) return cor.cls;
  const dseg=(q,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/l)):0;return Math.hypot(a[0]+dx*t-q[0],a[1]+dz*t-q[1]);};
  const d=W.map(w=>{let m=Infinity;for (let i=1;i<w.pts.length;i++) m=Math.min(m,dseg(q,w.pts[i-1],w.pts[i]));return m;}),dm=Math.min(...d);
  let best=null;W.forEach((w,i)=>{if (d[i]<=dm+0.5) {const c=w.t?.highway;if (c && (!best || classOf(c).rank>classOf(best).rank)) best=c;}});
  return best ?? cor.cls;
}

/** Build the plan. ev: Evidence; osm: exported OSM; bbox: area of interest. */
export function buildPlan(ev,osm,opt={}) {
  const size=ev.N*ev.res;
  const net=buildNetwork(osm,{bbox:[-60,-60,size+60,size+60],local:!!opt.localAlign,lattice:opt.lattice});
  // 0. channelised slip roadways leave the corridor solve and become pieces of their junction
  const slips=findSlips(net).map(q=>fitSlip(ev,q));
  const plan={osm,corridors:[],junctions:net.junctions,slips,log:[]};
  for (const q of slips) plan.log.push(`slip ${q.id} J ${q.Jid} ${q.from.split('#')[0]} -> ${q.to.split('#')[0]} ${q.A.describe()} w ${q.w} shift ${q.shift} (n ${q.evidence.n}, paved ${q.evidence.width?.toFixed(2)})`);
  // 1. alignments (OSM axis first, then refined by the LiDAR kerbs)
  for (const cor of net.corridors) {
    const mph=classOf(cor.cls).mph;
    const out=q=>q[0]<0.05 || q[1]<0.05 || q[0]>size-0.05 || q[1]>size-0.05;   // the window clips its roads on its edge: a point there is a cut, not an end
    const A0=opt.localAlign?filletAlignment(cor.pts,vertexMph(cor,osm),[out(cor.pts[0]),out(cor.pts.at(-1))]):fitAlignment(cor.pts,null,{mph});
    if (opt.lattice) A0.lattice=opt.lattice;
    cor.A0=A0;
  }
  // junction stations per corridor (on the OSM-fitted axis first)
  const jOn=(cor,A)=>net.junctions.filter(j=>j.corridors.includes(cor.id)).map(j=>({j,s:A.project(j.p)[0]}));
  for (const cor of net.corridors) {
    const mph=classOf(cor.cls).mph;
    const zones=jOn(cor,cor.A0).map(({s})=>[s-22,s+22]);
    cor.A=opt.noRefine?cor.A0:refineAlignment(ev,cor.A0,mph,zones);
  }
  // 2. corridor solve
  for (const cor of net.corridors) {
    const A=cor.A,ranges=wayRanges(cor,A,osm),prior=priorFor(cor,ranges,hpmsLanes(A,osm));
    const J=jOn(cor,A).map(({j,s})=>{
      const others=net.corridors.filter(c=>c.id!==cor.id && j.corridors.includes(c.id));
      // sizes from the class of each road at this junction (clsNear), never a chain's highest class (window-dependent)
      const half=Math.max(4,...others.map(c=>{const d=classOf(clsNear(c,j.p,osm));return d.lanes*d.laneW+(d.median==='raised'?2.4:d.median==='twltl'?2:0)+1;}));
      const R=Math.max(...others.map(c=>classOf(clsNear(c,j.p,osm)).return),classOf(clsNear(cor,j.p,osm)).return);
      return {j,s,zone:[s-half-R*0.6,s+half+R*0.6]};
    }).sort((a,b)=>a.s-b.s || (a.j.id<b.j.id?-1:a.j.id>b.j.id?1:0));   // station order: the same in every window
    // stations over the part of the corridor inside the area (+ 20 m)
    const st=[];
    for (let s=0;s<=A.len;s+=STEP) {
      const [x,z]=A.at(s);
      if (x<-20 || z<-20 || x>size+20 || z>size+20) continue;
      st.push(s);
    }
    if (st.length<3) continue;
    let t0=Date.now();
    if (opt.tags) {
      // runtime, no evidence: each station takes the state the tags and the class make likeliest (the prior's minimum);
      // the state depends only on the ways under the station, so every window that holds them decides alike
      const obs=st.map(s=>({s,kerb:null,inside:1,peaks:[],ridges:[],zone:J.some(q=>s>q.zone[0] && s<q.zone[1])}));
      // pieces break exactly where the ways under the axis change (their ends are map vertices: world-fixed)
      // a corridor end inside the area is its own end (a map vertex): the pieces run to it, not to the last station of a
      // grid that starts at the chain's origin (window-dependent)
      const inA=s=>{const [x,z]=A.at(s);return x>=-20 && z>=-20 && x<=size+20 && z<=size+20;};
      const byId=new Map(osm.ways.map(w=>[w.id,w])),lo=st[0]>0 && inA(0)?0:st[0],hi=inA(A.len)?A.len:st[st.length-1];
      const cuts=[...new Set(ranges.flatMap(r=>[r.s0,r.s1]).filter(x=>x>lo && x<hi))].sort((a,b)=>a-b);
      const bounds=[lo,...cuts,hi],iv=[];
      for (let i=0;i+1<bounds.length;i++) {
        const a=bounds[i],b=bounds[i+1],m=(a+b)/2,here=ranges.filter(r=>m>=r.s0-1 && m<=r.s1+1);
        const key=tagsState(here,cor,A,byId,m),l=iv[iv.length-1];
        if (l && l.key===key) l.s1=b;else iv.push({key,s0:a,s1:b});
      }
      for (let changed=true;changed && iv.length>1;) {
        changed=false;
        for (let i=0;i<iv.length;i++) {
          if (iv[i].s1-iv[i].s0>=14) continue;
          const a=iv[i-1],b=iv[i+1],into=!a?b:!b?a:(a.s1-a.s0>=b.s1-b.s0?a:b);
          if (into===a) a.s1=iv[i].s1;else b.s0=iv[i].s0;
          iv.splice(i,1);changed=true;break;
        }
      }
      const pcs=iv.map(r=>{const v=JSON.parse(r.key);return {kind:v.kind,F:v.F,B:v.B,lw:v.lw,cls:v.c,pk:v.pk,key:r.key,s0:r.s0,s1:r.s1,k0:0,k1:0};});
      let prev=null;
      for (const pc of pcs) {
        // tags only: a piece's widths are its own class's (never carried from the piece before: where a window's corridor
        // starts would decide them)
        const w=refitPiece({...pc,F:{...pc.F,n:Math.max(1,pc.F.n)},B:{...pc.B,n:Math.max(1,pc.B.n)}},obs,pc.cls ?? cor.cls,null);
        pc.F={...pc.F,...w.F,n:pc.F.n};pc.B={...pc.B,...w.B,n:pc.B.n};pc.xF=w.xF;pc.xB=w.xB;pc.fallback=true;
        if (pc.lw) {pc.F.lw=pc.lw;pc.B.lw=pc.lw;}
        // a tagged parking lane widens that kerb's outer strip (its edge line and stall marks are the game's: game-hook.js)
        if (pc.pk) {if (pc.pk[0]) pc.F.o=Math.max(pc.F.o,pc.pk[0]);if (pc.pk[1]) pc.B.o=Math.max(pc.B.o,pc.pk[1]);}
        // one-way: the single carriageway sits on the axis, its lanes on the travel side
        if (!pc.B.n) {pc.xB=pc.xF=-pc.F.n*pc.F.lw/2;pc.kind='N';}
        else if (!pc.F.n) {pc.xF=pc.xB=pc.B.n*pc.B.lw/2;pc.kind='N';}
        prev={...w,kind:pc.kind};
      }
      for (const m of untaggedBays(cor,A,pcs,J,ranges,byId,net)) plan.log.push(`${cor.id}: ${m}`);
      dualWidths(cor,A,pcs,osm,ranges);
      const pc0={cls:cor.cls,pieces:pcs,junctions:J.map(q=>({s:q.s,zone:q.zone}))};
      for (const m of separatorContinuity(pc0)) plan.log.push(`${cor.id}: ${m}`);
      plan.log.push(`${cor.id}: ${st.length} st, tags ${Date.now()-t0} ms`);
      plan.corridors.push({id:cor.id,name:cor.name,cls:cor.cls,A,inPts:cor.pts,pieces:pcs,openings:[],junctions:J.map(q=>({id:q.j.id,s:q.s,zone:q.zone})),ranges,
        parts:cor.parts,s0:st[0],s1:st[st.length-1]});
      continue;
    }
    const obs=st.map(s=>{const o=observe(ev,A,s);o.zone=J.some(q=>s>q.zone[0] && s<q.zone[1]);return o;});
    if (!opt.noTracks) measureTracks(ev,A,obs,linkTracks(obs));
    const tObs=Date.now()-t0;t0=Date.now();
    const costs=obs.map(o=>stationCosts(o,cor.cls,prior(o.s)));
    // slip diverge piece: a channelised right turn is fed by a right-turn bay on its from-leg (AASHTO 9.6/9.7), so over
    // the longest legal bay (taper + storage) upstream of the slip's fork the inbound side is told a bay is expected; the
    // per-station evidence still decides where the bay actually starts.
    for (const q of slips.filter(q=>q.from===cor.id)) {
      const jq=J.find(x=>x.j.id===q.Jid);if (!jq) continue;
      const sf=A.project(q.pts[0])[0],dir=Math.sign(jq.s-sf)||1,mph=classOf(cor.cls).mph;
      const W=bayTaper(3.6,mph)+PARAM.storage.max,lo=Math.min(sf-dir*W,jq.s),hi=Math.max(sf-dir*W,jq.s);
      const side=dir>0?'F':'B';let n=0;
      for (let k=0;k<st.length;k++) if (st[k]>lo && st[k]<hi && !obs[k].zone) {
        for (const [key,v] of costs[k]) if (parseKey(key)[side].r===0) v.c+=SLIP_BAY;
        n++;
      }
      plan.log.push(`slip-bay ${q.id} on ${cor.id.split('#')[0]} ${side} fork s ${sf.toFixed(1)} window ${lo.toFixed(0)}-${hi.toFixed(0)} (${n} st)`);
    }
    const tCost=Date.now()-t0;t0=Date.now();
    const jx=st.map((s,k)=>k>0 && J.some(q=>q.s>st[k-1] && q.s<=s));
    const path=viterbi(costs,jx,undefined,{F:J.some(q=>q.s>st[st.length-1]-10),B:J.some(q=>q.s<st[0]+10)});
    // no readable station (no kerbs: e.g. an uncurbed drive): if the corridor is a leg of a junction it still exists,
    // as the class-default section (one lane each way, standards widths), flagged as a fallback
    if (!path.length) {
      if (!J.length || st.length<3) {plan.log.push(`${cor.id}: no evidence`);continue;}
      for (let k=0;k<st.length;k++) path[k]='N|0|0';
      plan.log.push(`${cor.id}: no evidence, class-default section (fallback)`);
    }
    const tVit=Date.now()-t0;t0=Date.now();
    if (ENV.K1PATH && cor.id.includes(ENV.K1PATH)) for (let k=0;k<st.length;k++) {
      const m=costs[k];let bk=null,bc=Infinity;for (const [key,v] of m) if (v.c<bc) {bc=v.c;bk=key;}
      const pk=path[k],pv=m.get(pk);console.log('PATH',st[k],bk,bc.toFixed(2),'|',pk,pv?pv.c.toFixed(2):'-',pv?.xB,pv?.xF,(ENV.K1KEYS||'').split(',').filter(Boolean).map(q=>q+' '+(m.get(q)?.c?.toFixed(2)??'-')+' x'+m.get(q)?.xF).join(' | '));
    }
    const pcs=runs(obs,path);
    let prev=null;
    for (const pc of pcs) {const w=refitPiece(pc,obs,cor.cls,prev);pc.F={...pc.F,...w.F};pc.B={...pc.B,...w.B};pc.xF=w.xF;pc.xB=w.xB;pc.fallback=!!w.fallback;if (w.faces) {pc.mo=w.mo;pc.faces=w.faces;}prev={...w,kind:pc.kind};}
    const tRefit=Date.now()-t0;t0=Date.now();
    const pc0={cls:cor.cls,pieces:pcs,junctions:J.map(q=>({s:q.s,zone:q.zone}))};
    for (const m of separatorContinuity(pc0)) plan.log.push(`${cor.id}: ${m}`);
    const openings=medianOpenings(pc0,obs);
    const c0=corridorCost(pc0,obs);
    const c1=opt.noPieceRefine?c0:refineCorridor(pc0,obs);
    placeNoses(pc0,obs);
    plan.log.push(`${cor.id}: ${st.length} st, observe ${tObs} ms, costs ${tCost} ms, viterbi ${tVit} ms, refit ${tRefit} ms, piece-refine ${Date.now()-t0} ms cost ${c0.toFixed(1)} -> ${(c1??c0).toFixed(1)}`);
    plan.corridors.push({id:cor.id,name:cor.name,cls:cor.cls,A,pieces:pcs,openings,junctions:J.map(q=>({id:q.j.id,s:q.s,zone:q.zone})),ranges,
      parts:cor.parts,s0:st[0],s1:st[st.length-1]});
  }
  return plan;
}

/** Untagged left bays (round 6), only on strong map evidence: on a divided road, the approach to a junction whose cross
 *  road passes through the median (a median opening) gains exactly one lane over the block before it (the map's lanes
 *  count widens, mid-block, not at a junction), and the approach carries no turn:lanes. That added lane is the left-turn
 *  bay at the opening (AASHTO 9.7.3: storage at median openings), not a through lane that drops at the junction.
 *  Anything less is no bay (never a guess). The way's lanes count includes the bay, so its centre line sits on all of
 *  its lanes (dualWidths: inferredBay). Mutates pcs; returns log lines. */
function untaggedBays(cor,A,pcs,J,ranges,byId,net) {
  const log=[],sep=new Set(['R','P']);
  const opening=q=>{
    for (const cid of q.j.corridors) {
      if (cid===cor.id) continue;
      const c=net.corridors.find(x=>x.id===cid);if (!c) continue;
      let lo=Infinity,hi=-Infinity;
      for (const p of c.pts) {if (Math.hypot(p[0]-q.j.p[0],p[1]-q.j.p[1])>40) continue;const [,u]=A.project(p);lo=Math.min(lo,u);hi=Math.max(hi,u);}
      if (lo<-2 && hi>2) return true;   // the cross road reaches both carriageways
    }
    return false;
  };
  const tagged=(pc,side)=>ranges.some(r=>r.dir===side && r.s1>pc.s0+1 && r.s0<pc.s1-1 && Object.keys(byId.get(r.id)?.t ?? {}).some(k=>/^turn:lanes/.test(k)));
  for (let i=1;i<pcs.length;i++) for (const side of ['F','B']) {
    // F travels +s (approach = later piece, junction at its end); B travels -s (approach = earlier piece, junction at its start)
    const ap=side==='F'?pcs[i]:pcs[i-1],up=side==='F'?pcs[i-1]:pcs[i],at=side==='F'?ap.s1:ap.s0,cut=pcs[i].s0;
    if (!sep.has(ap.kind) || !sep.has(up.kind) || ap[side].l || !(ap[side].n===up[side].n+1)) continue;
    if (J.some(q=>Math.abs(q.s-cut)<15)) continue;   // the lane is added mid-block
    const q=J.find(q=>Math.abs(q.s-at)<25);if (!q || !opening(q)) continue;
    if (tagged(ap,side)) continue;
    ap[side]={...ap[side],n:ap[side].n-1,l:1,inferredBay:true};
    log.push(`untagged left bay ${side} ${ap.s0.toFixed(0)}-${ap.s1.toFixed(0)} (lane added mid-block, median opening at ${q.s.toFixed(0)})`);
  }
  return log;
}

/** Lanes of one direction from OSM lane tags: {n through, l left-only, r right-only} or null. */
function laneTags(t,sfx) {
  const turn=t['turn:lanes'+sfx];
  if (turn) {
    const e=turn.split('|');let n=0,l=0,r=0;
    for (const x of e) {const th=!x || /through|none|merge/.test(x) || !/left|right/.test(x);if (th) n++;else if (/left/.test(x)) l++;else r++;}
    return {n:Math.max(n,1),l:Math.min(l,2),r:Math.min(r,2)};
  }
  const v=parseInt(t['lanes'+sfx],10);
  return Number.isFinite(v) && v>0?{n:Math.min(v,3),l:0,r:0}:null;
}

/** Runtime piece state from the tags of the ways under a station (MUTCD 3B.01 centre lines, 3B.03 two-way left-turn
 *  lanes; class defaults where the map is silent). Returns a JSON key. */
/** Parking lane width per side of a way from its tags (parking:lane:<side>=parallel|diagonal|perpendicular, or
 *  parking:<side>=lane|yes with parking:<side>:orientation): the curb face to the travel lane's edge, gutter included
 *  (parallel 2.4 m, diagonal 5.2, perpendicular 5.5: AASHTO 4.20 and the game's own section, streets2/section.js). */
const PARKW={parallel:2.4,diagonal:5.2,perpendicular:5.5};
function parkTags(t) {
  const w=side=>{
    for (const k of [side,'both']) {
      const old=t['parking:lane:'+k];if (old && PARKW[old]) return PARKW[old];
      const v=t['parking:'+k];if (v==='lane' || v==='yes') return PARKW[t['parking:'+k+':orientation']] ?? PARKW.parallel;
    }
    return 0;
  };
  return {left:w('left'),right:w('right')};
}
function tagsState(here,cor,A,byId,s) {
  const hc=here.map(r=>r.t.highway).filter(Boolean).map(h=>h.replace(/_link$/,'')).sort((a,b)=>classOf(b).rank-classOf(a).rank)[0] ?? cor.cls,d=classOf(hc);
  const def={n:Math.min(3,d.lanes),l:0,r:0},F=here.find(r=>r.dir==='F'),B=here.find(r=>r.dir==='B'),T=here.find(r=>r.dir==='2');
  let kind,f,b,lw=null;
  let pk=[0,0];   // parking width on the F and B kerbs
  if (F && B) {f=laneTags(F.t,'') ?? def;b=laneTags(B.t,'') ?? def;kind='R';pk=[parkTags(F.t).right,parkTags(B.t).right];}
  else if (T) {
    const t=T.t,w=byId.get(T.id),pr=w?w.pts.map(q=>A.project(q)[0]):[0,1],fwd=pr[pr.length-1]>=pr[0];
    let a=laneTags(t,':forward'),c=laneTags(t,':backward');
    const both=parseInt(t['lanes:both_ways'],10)>0 || !!t['turn:lanes:both_ways'];
    const total=parseInt(t.lanes,10);
    if (!a || !c) {
      const m=Number.isFinite(total) && total>0?total-(both?1:0):2*def.n;
      const odd=m%2===1 && m>=3;
      const each=Math.max(1,Math.min(3,Math.floor(m/2)));
      a ??= {n:Math.max(1,Math.min(3,Math.ceil(m/2))),l:0,r:0};c ??= {n:each,l:0,r:0};
      if (odd && !both) {a={...a,n:each};c={...c,n:each};}
      kind=both || odd?'T':null;
    }
    if (both) kind='T';
    [f,b]=fwd?[a,c]:[c,a];
    {const q=parkTags(t);pk=fwd?[q.right,q.left]:[q.left,q.right];}
    if (!kind) kind=d.rank<=2 && f.n+b.n<=2?'N':'C';
    const wd=parseFloat(t.width),tot=f.n+f.l+f.r+b.n+b.l+b.r+(kind==='T'?1:0);
    if (wd>4 && wd<40) lw=Math.round(Math.max(2.75,Math.min(3.75,wd/tot))/0.15)*0.15;
  } else {
    const o=F ?? B;
    if (!o) {f=def;b=def;kind=d.rank<=2?'N':'C';}
    else {const x=laneTags(o.t,'') ?? def,q=parkTags(o.t);kind='N';[f,b]=o===F?[x,{n:0,l:0,r:0}]:[{n:0,l:0,r:0},x];pk=o===F?[q.right,q.left]:[q.left,q.right];}
  }
  return JSON.stringify({kind,F:f,B:b,lw,c:hc,...(pk[0] || pk[1]?{pk}:{})});   // c: the class of the ways here (widths come from it, not the corridor's)
}

/** Runs of equal tag states along the stations; a run under 14 m joins its longer neighbour. */
function tagRuns(st,keys) {
  const R=[];
  for (let k=0;k<keys.length;k++) {const l=R[R.length-1];if (l && l.key===keys[k]) l.k1=k;else R.push({key:keys[k],k0:k,k1:k});}
  const len=r=>st[r.k1]-st[r.k0]+2;
  for (let changed=true;changed && R.length>1;) {
    changed=false;
    for (let i=0;i<R.length;i++) {
      if (len(R[i])>=14) continue;
      const a=R[i-1],b=R[i+1],into=!a?b:!b?a:(len(a)>=len(b)?a:b);
      if (into===a) a.k1=R[i].k1;else b.k0=R[i].k0;
      R.splice(i,1);changed=true;break;
    }
  }
  return R.map(r=>{const v=JSON.parse(r.key);return {kind:v.kind,F:v.F,B:v.B,lw:v.lw,key:r.key,s0:st[r.k0],s1:st[r.k1],k0:r.k0,k1:r.k1};});
}

/** The state with the lowest prior cost (tags + class), first in a fixed order on ties. */
function bestPrior(pr) {
  let bk=null,bc=Infinity;
  for (const kind of KINDS) for (let tf=0;tf<NLR_LIST.length;tf++) for (let tb=0;tb<NLR_LIST.length;tb++) {
    const c=pr(kind,NLR_LIST[tf],NLR_LIST[tb]);if (c<bc-1e-9) {bc=c;bk=keyOf(kind,tf,tb);}
  }
  return bk;
}

/** Dual carriageways (two one-way ways) in tags mode: the median is what lies between the two mapped carriageways, each
 *  drawn on its own centre line (OSM convention): xF = uF - nF lw / 2, xB = uB + nB lw / 2, at least the raised minimum. */
function dualWidths(cor,A,pcs,osm,ranges) {
  const byId=new Map(osm.ways.map(w=>[w.id,w]));
  // offset of a way along the normal at station s: the nearest crossing of the normal line with the way's polyline
  const uOf=(ids,s)=>{
    const [x,z,tx,tz]=A.at(s);let best=null;
    for (const id of ids) {const P=byId.get(id)?.pts;if (!P) continue;
      for (let i=1;i<P.length;i++) {
        const a=P[i-1],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*tx+dz*tz;if (Math.abs(den)<1e-9) continue;
        const t=((x-a[0])*tx+(z-a[1])*tz)/den;if (t<0 || t>1) continue;
        const u=-(a[0]+dx*t-x)*tz+(a[1]+dz*t-z)*tx;if (best==null || Math.abs(u)<Math.abs(best)) best=u;
      }}
    return best;
  };
  const med=v=>{v=v.slice().sort((a,b)=>a-b);return v[v.length>>1];};
  const out=[];
  for (const pc of pcs) {
    if (pc.kind!=='R') {out.push(pc);continue;}
    const fid=ranges.filter(r=>r.dir==='F' && r.s1>pc.s0 && r.s0<pc.s1).map(r=>r.id),bid=ranges.filter(r=>r.dir==='B' && r.s1>pc.s0 && r.s0<pc.s1).map(r=>r.id);
    const ss=A.lattice?gridStations(A,pc.s0,pc.s1,4).slice(1,-1):Array.from({length:9},(_,i)=>pc.s0+(pc.s1-pc.s0)*(i+1)/10);
    const UF=[],UB=[],SS=[];for (const s of ss) {const f=uOf(fid,s),b=uOf(bid,s);if (f!=null && b!=null && f>b) {UF.push(f);UB.push(b);SS.push(s);}}
    if (!UF.length) {out.push(pc);continue;}
    const k=(pc.F.n/2+pc.F.l*(pc.F.inferredBay?0.5:1))*pc.F.lw,j=(pc.B.n/2+pc.B.l*(pc.B.inferredBay?0.5:1))*pc.B.lw;
    if (!(A.lattice && SS.length>=5)) {
      // the map draws a carriageway on its through lanes; a left bay lies between them and the median
      const xF=med(UF)-k,xB=med(UB)+j;
      // a gap that leaves under a raised island's minimum (1.2 m, AASHTO 9.6.3) is a painted separation
      if (xF-xB>=1.2) {pc.xF=+xF.toFixed(3);pc.xB=+xB.toFixed(3);}
      else {const m=(xF+xB)/2,w=Math.max(0.6,xF-xB);pc.kind='P';pc.xF=+(m+w/2).toFixed(3);pc.xB=+(m-w/2).toFixed(3);delete pc.prof;}
      out.push(pc);continue;
    }
    // runtime (round 6): everything from the local separation (a 5-sample median at world-fixed 4 m lattice stations),
    // never from a whole-piece average (a window that cuts the piece elsewhere sees another average: Zachary Ln at Bass
    // Lake Rd jogged 1.96 m). The type follows the local width too (raised where the gap holds a 1.2 m island, AASHTO
    // 9.6.3, painted elsewhere; runs under 16 m join their longer neighbour), and every piece keeps its values at each
    // end (xF0/xB0 at s0, xF1/xB1 at s1): a real end is a map vertex, so every window that holds it reads the same.
    const loc=(V,i)=>med(V.slice(Math.max(0,i-2),i+3));
    const dF=SS.map((_,i)=>+(loc(UF,i)-k).toFixed(3)),dB=SS.map((_,i)=>+(loc(UB,i)+j).toFixed(3));
    const isR=SS.map((_,i)=>dF[i]-dB[i]>=1.2);
    let runs=[];for (let i=0;i<SS.length;i++) {const l=runs[runs.length-1];if (l && l.r===isR[i]) l.i1=i;else runs.push({r:isR[i],i0:i,i1:i});}
    const span=q=>SS[q.i1]-SS[q.i0]+4;
    for (let changed=true;changed && runs.length>1;) {
      changed=false;
      for (let q=0;q<runs.length;q++) {
        if (span(runs[q])>=16) continue;
        const a=runs[q-1],b=runs[q+1],into=!a?b:!b?a:(span(a)>=span(b)?a:b);
        if (into===a) a.i1=runs[q].i1;else b.i0=runs[q].i0;
        runs.splice(q,1);changed=true;
        // neighbours of the same type join
        for (let m=0;m+1<runs.length;m++) if (runs[m].r===runs[m+1].r) {runs[m].i1=runs[m+1].i1;runs.splice(m+1,1);m--;}
        break;
      }
    }
    const endVals=(q,i)=>{const f=dF[i],b=dB[i];if (q.r) return [f,b];const m=(f+b)/2,w=Math.max(0.6,f-b);return [+(m+w/2).toFixed(3),+(m-w/2).toFixed(3)];};
    const orig={...pc,F:{...pc.F},B:{...pc.B}};
    runs.forEach((q,n)=>{
      const s0=n?(SS[runs[n-1].i1]+SS[q.i0])/2:orig.s0,s1=n+1<runs.length?(SS[q.i1]+SS[runs[n+1].i0])/2:orig.s1;
      const sub=n?{...orig,F:{...orig.F},B:{...orig.B}}:pc;
      sub.s0=s0;sub.s1=s1;sub.kind=q.r?'R':'P';
      [sub.xF0,sub.xB0]=endVals(q,q.i0);[sub.xF1,sub.xB1]=endVals(q,q.i1);
      const mid=(q.i0+q.i1)>>1;[sub.xF,sub.xB]=endVals(q,mid);
      if (q.r) sub.prof={s:SS.slice(q.i0,q.i1+1),dF:dF.slice(q.i0,q.i1+1),dB:dB.slice(q.i0,q.i1+1)};else delete sub.prof;
      out.push(sub);
    });
  }
  pcs.splice(0,pcs.length,...out);
}

export function describePlan(plan) {
  const L=[];
  for (const c of plan.corridors) {
    L.push(`${c.id} [${c.cls}] ${c.A.describe()} rms ${c.A.rms?.toFixed(2)} s ${c.s0.toFixed(0)}..${c.s1.toFixed(0)} junctions ${c.junctions.map(j=>j.s.toFixed(0)).join(',')}`);
    for (const p of c.pieces) {
      const sd=S=>`${S.lw?.toFixed(2)}${S.tw && (S.tw!==3.6)?'/'+S.tw.toFixed(2):''} o${S.o?.toFixed(2)}${S.edge?' E':''}`;
      L.push(`   ${p.s0.toFixed(0).padStart(4)}-${p.s1.toFixed(0).padEnd(4)} ${p.kind} x[${p.xB?.toFixed(2)},${p.xF?.toFixed(2)}] F n${p.F.n}${p.F.l?'+L':''}${p.F.r?'+R':''} ${sd(p.F)} | B n${p.B.n}${p.B.l?'+L':''}${p.B.r?'+R':''} ${sd(p.B)}${p.fallback?' (fallback)':''}${p.mo!=null?` mo${p.mo}`:''}${p.faces?` faces[${p.faces}]`:''}${p.nose0!=null?` nose0 ${p.nose0}`:''}${p.nose1!=null?` nose1 ${p.nose1}`:''}${p.opening?` opening[${p.opening}]`:''}`);
    }
  }
  return L.join('\n');
}
