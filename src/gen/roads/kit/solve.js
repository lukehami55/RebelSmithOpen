// Road kit: corridor solve. Evidence scores every legal section state at 2 m stations; a Viterbi pass with grammar costs
// picks the state sequence (few changes, bays only toward a junction, lane counts change one at a time); each run of one
// state becomes a piece whose widths are refitted ONCE for the whole run and snapped to the standards grid.
//
// Section model (both directions in one record, "both directions consistent"):
//   ... B kerb | B outer o | B right bay | B through lanes | B left bay | SEPARATOR | F left bay | F through | F right bay | F outer | F kerb ...
// The separator lies between u = xB and u = xF (signed, u > 0 is right of travel = the F side):
//   N none (no centre line, xB = xF), C centre line (double yellow at xB = xF), T TWLTL, P painted median, R raised median.
// F lanes start at xF and go right; B lanes start at xB and go left. Left bays sit next to the separator.
import {PARAM,classOf,snap} from './standards.js';
import {peaks,kerbs,islands,stepRidges} from './evidence.js';
import {fitAlignment} from './align.js';
const ENV=globalThis.process?.env ?? {};

export const KINDS=['N','C','T','P','R'];
const KW={N:[0,0],C:[0,0],T:[3.0,4.9],P:[0.6,7.5],R:[1.2,12.0]};   // separator width range (m)
const XS=[];for (let x=-8;x<=8.0001;x+=0.15) XS.push(+x.toFixed(2));
const XD=[];for (let x=-7.8;x<=7.8001;x+=0.3) XD.push(+x.toFixed(2));
const LW=[3.0,3.1,3.2,3.3,3.4,3.5,3.6,3.7,3.8,3.9];
const TW=[3.0,3.2,3.4,3.6,3.8,4.0];
const LWD=[3.0,3.3,3.6,3.9],TWD=[3.0,3.3,3.6,3.9];
// l / r = 0, 1 or 2 left / right turn lanes (dual turn lanes only beside two or more through lanes, AASHTO 9.7.3)
const NLR=[];for (const n of [1,2,3]) for (const l of [0,1,2]) for (const r of [0,1,2]) if ((l<2 && r<2) || n>=2) NLR.push({n,l,r});
// colour weight 0: line colour follows MUTCD rules from the lane roles (3A.05), imagery colour never decides a piece
const C4DASH=+(ENV.K1C4DASH??1.5);
const W={miss:1.0,pos:0.8,type:0.5,col:0,extra:0.55,kerb:0.6,isl:0.7,wide:0.25};

// ------------------------------------------------------------------------------------------------- observation
/** One station's evidence summary, in the corridor frame. */
export function observe(ev,A,s,halfW=24) {
  const P=ev.profile(A,s,-halfW,halfW,0.1,7.5,0.75);
  const pk=peaks(P);
  const kb=kerbs(P);
  const isl=kb?islands(P).filter(([a,b])=>a>kb.kL+0.5 && b<kb.kR-0.5):[];
  // curb-face ridges inside the carriageway (not the outer kerbs themselves)
  const ridges=kb?stepRidges(P).filter(r=>r.u>kb.kL+0.8 && r.u<kb.kR-0.8):[];
  // visibility as a function of u (coarse)
  const vis=u=>{const i=Math.round((u+halfW)/0.1);return i>=0 && i<P.vis.length?P.vis[i]:0;};
  for (const p of pk) p.q=Math.min(1,Math.max(0,(p.pres-0.25)/0.3));
  // nearest-peak lookup over u (0.05 m bins), so a predicted line costs O(1)
  const lut=new Int16Array(Math.round(2*halfW/0.05)+1).fill(-1);
  for (let i=0;i<lut.length;i++) {
    const u=-halfW+i*0.05;let bd=0.45;
    for (let j=0;j<pk.length;j++) {const d=Math.abs(pk[j].u-u);if (d<bd) {bd=d;lut[i]=j;}}
  }
  const vv=new Float32Array(lut.length);for (let i=0;i<lut.length;i++) vv[i]=vis(-halfW+i*0.05);
  return {s,peaks:pk,kerb:kb,isl,ridges,vis:u=>{const i=Math.round((u+halfW)/0.05);return i>=0 && i<vv.length?vv[i]:0;},lut,halfW,inside:P.inside};
}

// line cost lookup per side: nearest peak within 0.45 m
function lineCost(o,u,type,colour) {
  const i=Math.round((u+o.halfW)/0.05),j=i>=0 && i<o.lut.length?o.lut[i]:-1;
  const v=Math.max(0.3,o.vis(u));
  if (j<0) return W.miss*v;
  const best=o.peaks[j],bd=Math.abs(best.u-u),q=best.q;
  let c=W.miss*(1-q)*v+W.pos*bd;
  if (type==='solid' && best.fill<0.45) c+=W.type*q;
  if (type==='dash' && best.fill>0.75) c+=W.type*q;
  if (colour==='Y' && best.yel<0.2) c+=W.col*q;
  if (colour==='W' && best.yel>0.45) c+=W.col*q;
  return c;
}
function extraCost(o,lines,lo,hi,ignore) {
  let c=0;
  for (const p of o.peaks) {
    if (p.u<lo || p.u>hi) continue;
    if (ignore && p.u>ignore[0] && p.u<ignore[1]) continue;
    let ok=false;for (const u of lines) if (Math.abs(u-p.u)<0.45) {ok=true;break;}
    if (!ok) c+=W.extra*p.q;
  }
  return c;
}

/** Lanes cost of one side given the separator edge x (signed u) and lane topology; sgn = +1 (F) or -1 (B).
 *  Returns {c, lw, tw, o, edge} minimised over the width grid and the optional edge line. */
function sideLanes(o,sgn,x,t,cls,fixed) {
  const kerb=o.kerb?(sgn>0?o.kerb.kR:o.kerb.kL):null;
  const open=o.kerb?(sgn>0?o.kerb.openR:o.kerb.openL):true;
  let best={c:Infinity};
  const lws=fixed?[fixed.lw]:LWD,tws=(t.l||t.r)?(fixed?[fixed.tw]:TWD):[3.6];
  for (const lw of lws) for (const tw of tws) {
    const L=[];let e=x;
    if (t.l) {for (let k=1;k<t.l;k++) L.push([e+sgn*tw*k,'dash','W',1.0]);e+=sgn*tw*t.l;L.push([e,'solid','W',1.0]);}
    for (let k=1;k<t.n;k++) {L.push([e+sgn*lw*k,'dash','W',1.0]);}
    e+=sgn*lw*t.n;
    if (t.r) {L.push([e,'solid','W',1.0]);for (let k=1;k<t.r;k++) L.push([e+sgn*tw*k,'dash','W',1.0]);e+=sgn*tw*t.r;}
    let c=0;for (const [u,ty,col] of L) c+=lineCost(o,u,ty,col);
    // kerb: outer width o = |kerb - e| must be legal
    let ow=classOf(cls).outer;
    if (kerb!=null && !open) {
      ow=(kerb-e)*sgn;
      if (ow<PARAM.outer.min) c+=W.kerb*4*(PARAM.outer.min-ow);
      else if (ow>PARAM.outer.max) c+=W.kerb*(ow-PARAM.outer.max);
      else c+=W.wide*Math.max(0,ow-1.2);
    }
    if (fixed && fixed.o!=null) ow=fixed.o;
    // edge line optional at e (white solid)
    const lines=L.map(l=>l[0]);
    const lo=sgn>0?x+0.35:(kerb!=null?kerb+0.3:e-3),hi=sgn>0?(kerb!=null?kerb-0.3:e+3):x-0.35;
    const cNo=extraCost(o,lines,Math.min(lo,hi),Math.max(lo,hi));
    const cEdge=lineCost(o,e,'solid','W')+extraCost(o,lines.concat([e]),Math.min(lo,hi),Math.max(lo,hi))+0.15;
    const edge=fixed?fixed.edge:cEdge<cNo;
    c+=edge?cEdge:cNo;
    // lane width prior (class default) - weak
    c+=0.15*Math.abs(lw-classOf(cls).laneW);
    if (c<best.c) best={c,lw,tw,o:ow,edge,e};
  }
  return best;
}

/** Separator edge cost on one side at x for a kind. A raised separator needs a curb-face ridge 0.3 m inside its edge. */
function sepEdge(o,sgn,x,kind) {
  let c=0;
  if (kind==='C') {c+=0.5*lineCost(o,x,'solid','Y');}   // shared line: half per side
  else if (kind==='T') c+=lineCost(o,x,'solid','Y');
  else if (kind==='P') c+=lineCost(o,x,'solid','Y');
  else if (kind==='R') {
    c+=0.25*lineCost(o,x,'solid','Y');
    let cm=2.0;   // a raised separator edge with no curb face under it: a median of the wrong width (worse than a missed line)
    for (const mo of [0.3,0.6,0.9]) {   // medianOffset (AASHTO 4.11.3): lane edge to curb face
      const f=x-sgn*mo;let best=null,bd=0.45;
      for (const r of o.ridges) {const d=Math.abs(r.u-f);if (d<bd) {bd=d;best=r;}}
      if (best) cm=Math.min(cm,W.isl*(Math.max(0,1-best.h/0.5)+bd));
    }
    c+=cm;
  }
  return c;
}
/** Ridges inside a non-raised separator (or right next to its edges) mean a curb is there. */
function ridgeInside(o,xB,xF) {
  let c=0;for (const r of o.ridges) if (r.u>xB-0.6 && r.u<xF+0.6) c+=W.isl*Math.min(1,r.h/0.5);return c;
}

/** All state costs at one station: Map key -> {c, xF, xB}. Coarse grids (x 0.3 m, widths 0.3 m); runs are refitted finely. */
export function stationCosts(o,cls,prior) {
  const out=new Map();
  if (!o.kerb || o.inside<0.5 || o.zone) return out;   // no evidence: empty (the DP carries)
  const X=XD,nx=X.length;
  const tab={1:[],[-1]:[]};
  for (const sgn of [1,-1]) for (let t=0;t<NLR.length;t++) {
    const row=new Float64Array(nx);for (let i=0;i<nx;i++) row[i]=sideLanes(o,sgn,X[i],NLR[t],cls).c;tab[sgn].push(row);
  }
  // interior extras for unpainted separators, per (j,i)
  for (const kind of KINDS) {
    const [wmin,wmax]=KW[kind];
    const eF=X.map(x=>sepEdge(o,1,x,kind)),eB=X.map(x=>sepEdge(o,-1,x,kind));
    const pairs=[];
    for (let i=0;i<nx;i++) for (let j=0;j<=i;j++) {
      const w=X[i]-X[j];if (w<wmin-1e-6 || w>wmax+1e-6) continue;
      let c=eF[i]+eB[j];
      if (kind==='T' || kind==='C') for (const p of o.peaks) if (p.u>X[j]+0.4 && p.u<X[i]-0.4) c+=W.extra*p.q;
      if (kind==='N') for (const p of o.peaks) if (p.u>X[j]-0.4 && p.u<X[i]+0.4) c+=W.extra*p.q;   // nothing drawn at an undivided split
      if (kind!=='R') c+=ridgeInside(o,X[j],X[i]);
      // flush medians wider than 8 ft are uncommon off divided arterials (AASHTO 4.11); width beyond that needs evidence
      if (kind==='P' && w>2.4) c+=0.3*(w-2.4);
      // MUTCD 3B.01: an undivided two-way road of four or more lanes SHALL have a two-direction no-passing centre line
      // (solid double yellow): a dashed line at the centre fits only fewer lanes
      let dc=0;
      if (kind==='C') for (const p of o.peaks) if (Math.abs(p.u-(X[i]+X[j])/2)<0.4 && p.fill<0.45) dc=Math.max(dc,C4DASH*p.q);
      pairs.push([i,j,c,dc]);
    }
    for (let tf=0;tf<NLR.length;tf++) for (let tb=0;tb<NLR.length;tb++) {
      const F=tab[1][tf],B=tab[-1][tb];let bc=Infinity,bi=-1;
      const n4=kind==='C' && (NLR[tf].n+NLR[tf].l+NLR[tf].r+NLR[tb].n+NLR[tb].l+NLR[tb].r)>=4;
      for (let k=0;k<pairs.length;k++) {const [i,j,c0,dc]=pairs[k];const c=c0+F[i]+B[j]+(n4?dc:0);if (c<bc) {bc=c;bi=k;}}
      if (bi<0) continue;
      out.set(`${kind}|${tf}|${tb}`,{c:bc+prior(kind,NLR[tf],NLR[tb]),xF:X[pairs[bi][0]],xB:X[pairs[bi][1]]});
    }
  }
  return out;
}

export const keyOf=(kind,tf,tb)=>`${kind}|${tf}|${tb}`;
export const parseKey=k=>{const [kind,tf,tb]=k.split('|');return {kind,F:NLR[+tf],B:NLR[+tb],tf:+tf,tb:+tb};};
export const NLR_LIST=NLR;

// ------------------------------------------------------------------------------------------------- grammar
const MED_EDGES=new Set(['N>C','C>N','C>T','T>C','C>P','P>C','T>P','P>T','P>R','R>P','N>P','P>N','C>R','R>C','T>R','R>T']);
/** Transition tables. med[a][b] (kind change), side[fwd][jx][x][y] (lane topology change on one side). */
function tables(pen) {
  const K=KINDS.length,med=[];
  for (let a=0;a<K;a++) {med.push([]);for (let b=0;b<K;b++) med[a].push(a===b?0:MED_EDGES.has(`${KINDS[a]}>${KINDS[b]}`)?pen.med:Infinity);}
  const side={};
  for (const fwd of [true,false]) for (const jx of [false,true]) {
    const T=[];
    for (const x of NLR) {const row=[];for (const y of NLR) {
      let c=0;const dn=Math.abs(x.n-y.n);
      if (dn>1 && !jx) c=Infinity;else c+=dn*pen.lane;
      for (const k of ['l','r']) {
        if (x[k]===y[k]) continue;
        // F bays turn on anywhere (toward the downstream junction) and off only across a junction;
        // B bays (B travels -s) turn off anywhere and on only across a junction.
        const on=y[k]>x[k];
        if (!jx && (fwd?!on:on)) c=Infinity;else c+=pen.bay;
      }
      row.push(c);
    } T.push(row);}
    side[`${fwd}|${jx}`]=T;
  }
  return {med,side};
}

/** Viterbi over stations. costs: array of Map(state -> {c}); jx[k]: junction between k-1 and k. */
export function viterbi(costs,jx,pen={med:6,lane:7,bay:2.5},ends={}) {
  const K=costs.length;
  const states=new Set();for (const m of costs) for (const k of m.keys()) states.add(k);
  const S=[...states].sort();
  if (!S.length) return [];
  const n=S.length,P=S.map(parseKey),ki=P.map(p=>KINDS.indexOf(p.kind)),tf=P.map(p=>p.tf),tb=P.map(p=>p.tb);
  const T=tables(pen);
  const medJ=KINDS.map(()=>KINDS.map(()=>pen.med));   // across a junction any separator may follow
  // grammar at the ends: a bay ends only at a junction, so an F bay (travels +s) needs a junction ahead of the last
  // station and a B bay (travels -s) one behind the first; otherwise those end states are illegal
  const hasBay=nlr=>nlr.l || nlr.r;
  let D=new Float64Array(n);for (let i=0;i<n;i++) D[i]=(ends.B===false && hasBay(P[i].B))?Infinity:(costs[0].get(S[i])?.c ?? 0);
  const back=[];
  for (let k=1;k<K;k++) {
    const nd=new Float64Array(n),bk=new Int32Array(n),m=costs[k],J=!!jx[k];
    const M=J?medJ:T.med,SF=T.side[`true|${J}`],SB=T.side[`false|${J}`];
    for (let i=0;i<n;i++) {
      const oc=m.size?(m.get(S[i])?.c ?? Infinity):0;
      if (oc===Infinity) {nd[i]=Infinity;continue;}
      let bv=Infinity,bi=0;
      const Mi=ki[i],Fi=tf[i],Bi=tb[i];
      for (let j=0;j<n;j++) {
        const dj=D[j];if (dj===Infinity) continue;
        const v=dj+(i===j?0:M[ki[j]][Mi]+SF[tf[j]][Fi]+SB[tb[j]][Bi]);
        if (v<bv) {bv=v;bi=j;}
      }
      nd[i]=bv+oc;bk[i]=bi;
    }
    D=nd;back.push(bk);
  }
  if (ends.F===false) for (let i=0;i<n;i++) if (hasBay(P[i].F)) D[i]=Infinity;
  let bi=0;for (let i=1;i<n;i++) if (D[i]<D[bi]) bi=i;
  const path=[S[bi]];
  for (let k=K-2;k>=0;k--) {bi=back[k][bi];path.unshift(S[bi]);}
  return path;
}

// ------------------------------------------------------------------------------------------------- pieces
/** Runs of equal state -> pieces; short runs (< minLen m) are absorbed by their neighbour unless they hold a bay. */
export function runs(stations,path,minLen=14) {
  let R=[];
  for (let k=0;k<path.length;k++) {
    const l=R[R.length-1];
    if (l && l.key===path[k]) {l.k1=k;} else R.push({key:path[k],k0:k,k1:k});
  }
  const len=r=>stations[r.k1].s-stations[r.k0].s+2;
  let changed=true;
  while (changed && R.length>1) {
    changed=false;
    for (let i=0;i<R.length;i++) {
      if (len(R[i])>=minLen) continue;
      const a=R[i-1],b=R[i+1];
      const into=!a?b:!b?a:(len(a)>=len(b)?a:b);
      if (!into) continue;
      if (into===a) a.k1=R[i].k1;else b.k0=R[i].k0;
      R.splice(i,1);changed=true;break;
    }
    // merge equal neighbours
    for (let i=1;i<R.length;i++) if (R[i].key===R[i-1].key) {R[i-1].k1=R[i].k1;R.splice(i,1);changed=true;break;}
  }
  return R.map(r=>({...parseKey(r.key),key:r.key,s0:stations[r.k0].s,s1:stations[r.k1].s,k0:r.k0,k1:r.k1}));
}

/** Refit one piece's widths over all its stations (constant along the piece), snapped to the standards grid. */
export function refitPiece(pc,obs,cls,prev) {
  const st=obs.slice(pc.k0,pc.k1+1).filter(o=>o.kerb && !o.zone && o.inside>=0.5);
  const kind=pc.kind,[wmin,wmax]=KW[kind];
  const sideFit=(sgn,t,x)=>{
    let best={c:Infinity};
    const tws=(t.l||t.r)?TW:[3.6];
    for (const lw of LW) for (const tw of tws) for (const edge of [false,true]) {
            let c=0;const os=[];
      for (const o of st) {const r=sideLanes(o,sgn,x,t,cls,{lw,tw,edge});c+=r.c;if (o.kerb && !(sgn>0?o.kerb.openR:o.kerb.openL)) os.push(r.o);}
      if (prev && Math.abs(prev.lw-lw)>1e-6) c+=0.25*st.length*Math.abs(prev.lw-lw)/0.1*0.1;   // hold widths across pieces
      if (c<best.c) {os.sort((a,b)=>a-b);best={c,lw,tw,edge,o:os.length?snap('outer',os[os.length>>1]):classOf(cls).outer};}
    }
    return best;
  };
  let best=null;
  if (!st.length) {
    const d=classOf(cls);
    const F={lw:prev?.F.lw??d.laneW,tw:3.6,edge:false,o:prev?.F.o??d.outer},B={lw:prev?.B.lw??d.laneW,tw:3.6,edge:false,o:prev?.B.o??d.outer};
    const w=kind==='T'?3.9:kind==='P'?2.4:kind==='R'?4.8:0;
    // the median is the kind's own: a previous piece of another kind (or where a tile's corridor happens to start) must not set it
    const same=prev && prev.kind===kind;
    return {xF:same?prev.xF:w/2,xB:same?prev.xB:-w/2,F,B,fallback:true};
  }
  // coarse x search on the shared grid, then per-side width fit
  const xs=XS.filter(x=>Math.abs(x)<=7);
  const sum=(fn)=>st.reduce((s,o)=>s+fn(o),0);
  const eF=xs.map(x=>sum(o=>sepEdge(o,1,x,kind))),eB=xs.map(x=>sum(o=>sepEdge(o,-1,x,kind)));
  const lanesF=xs.map(x=>sum(o=>sideLanes(o,1,x,pc.F,cls).c)),lanesB=xs.map(x=>sum(o=>sideLanes(o,-1,x,pc.B,cls).c));
  for (let i=0;i<xs.length;i++) for (let j=0;j<=i;j++) {
    const w=xs[i]-xs[j];if (w<wmin-1e-6 || w>wmax+1e-6) continue;
    let c=eF[i]+eB[j]+lanesF[i]+lanesB[j];
    if (kind!=='R') c+=sum(o=>ridgeInside(o,xs[j],xs[i]));
    if (prev) c+=0.4*st.length*(Math.abs(prev.xF-xs[i])+Math.abs(prev.xB-xs[j]))*(prev.kind===kind?1:0.3);
    if (!best || c<best.c) best={c,xF:xs[i],xB:xs[j]};
  }
  // separator width snapped to its legal grid, centred where the fit put it
  const name={T:'twltlWidth',P:'flushMedian',R:'raisedMedian'}[kind];
  if (name) {const w=snap(name,best.xF-best.xB),c=(best.xF+best.xB)/2;best.xF=c+w/2;best.xB=c-w/2;}
  else {const c=(best.xF+best.xB)/2;best.xF=best.xB=c;}
  // a raised median is a physical object: its curb faces are measured (LiDAR ridge pair), the island width snapped to its
  // legal grid, and only the lane-edge offset (medianOffset, AASHTO 4.11.3) is fitted to the lines
  if (kind==='R') {
    const c0=(best.xF+best.xB)/2,fa=[],fb=[];
    for (const o of st) {
      let bp=null;
      for (const r of o.ridges) for (const q of o.ridges) {
        if (q.u-r.u<0.6 || q.u-r.u>10) continue;
        const d=Math.abs((r.u+q.u)/2-c0);if (d>3.5) continue;
        if (!bp || d<bp.d) bp={a:r.u,b:q.u,d};
      }
      if (bp) {fa.push(bp.a);fb.push(bp.b);}
    }
    if (fa.length>=3 && fa.length>=0.3*st.length) {
      const med=v=>{const t=[...v].sort((x,y)=>x-y);return t[t.length>>1];};
      let fL=med(fa),fR=med(fb);
      const wi=snap('raisedMedian',Math.max(0.6,fR-fL)+0.6)-0.6,cc=(fL+fR)/2;fL=cc-wi/2;fR=cc+wi/2;
      let bm=null;
      for (const mo of [0.15,0.3,0.45,0.6,0.75,0.9]) {
        const c=sum(o=>0.25*lineCost(o,fR+mo,'solid','Y')+0.25*lineCost(o,fL-mo,'solid','Y')+sideLanes(o,1,fR+mo,pc.F,cls).c+sideLanes(o,-1,fL-mo,pc.B,cls).c)+0.3*st.length*Math.abs(mo-0.3);
        if (!bm || c<bm.c) bm={c,mo};
      }
      best.xB=+(fL-bm.mo).toFixed(3);best.xF=+(fR+bm.mo).toFixed(3);best.mo=bm.mo;best.faces=[+fL.toFixed(3),+fR.toFixed(3)];best.faceN=fa.length;
    }
  }
  best.F=sideFit(1,pc.F,best.xF);best.B=sideFit(-1,pc.B,best.xB);
  for (const S of [best.F,best.B]) {S.lw=snap('laneWidth',S.lw);S.tw=snap('turnLaneWidth',S.tw);}
  return best;
}

/** Refine an alignment with the LiDAR kerbs: target = carriageway centre where the width is its local typical width. */
export function refineAlignment(ev,A0,mph,zones) {
  const step=2,T=[],Wt=[];
  for (let s=0;s<=A0.len;s+=step) {
    const [x,z]=A0.at(s);
    if (!ev.inside(x,z)) continue;
    const P=ev.profile(A0,s,-24,24,0.1,7.5,0.75);
    const kb=kerbs(P);
    if (!kb || kb.openL || kb.openR || zones.some(([a,b])=>s>a && s<b)) continue;
    // design axis: raised island centre, else the yellow separator (pair midpoint or double centre line), else kerbs
    const kc=(kb.kL+kb.kR)/2;
    const isl=islands(P).filter(([a,b])=>a>kb.kL+1 && b<kb.kR-1).sort((a,b)=>Math.abs((a[0]+a[1])/2-kc)-Math.abs((b[0]+b[1])/2-kc));
    const yl=peaks(P).filter(p=>p.yel>0.3 && p.u>kb.kL+2 && p.u<kb.kR-2).map(p=>p.u).sort((a,b)=>a-b);
    let c=null,kind='kerb';
    // a median, not a corner / slip island: narrow-ish, near the kerb centre and near the mapped axis (OSM is within a few metres)
    const med=isl.find(([a,b])=>b-a<8 && Math.abs((a+b)/2-kc)<0.2*(kb.kR-kb.kL)+1 && Math.abs((a+b)/2)<6);
    if (med) {c=(med[0]+med[1])/2;kind='island';}
    else if (yl.length) {
      // the yellow pair closest to the kerb centre
      let best=null;
      for (let i=0;i<yl.length;i++) for (let j=i;j<yl.length;j++) {const w=yl[j]-yl[i];if (w>8) continue;const m=(yl[i]+yl[j])/2;if (!best || Math.abs(m-kc)<Math.abs(best-kc)) best=m;}
      // a centre line sits within half a lane (+ a bay) of the kerb centre; farther 'yellow' is shadow or a bay edge
      if (best!=null && Math.abs(best-kc)<2.2) {c=best;kind='yellow';}
    }
    T.push({s,c:c??kc,w:kb.kR-kb.kL,kind});if (ENV.K1DBG) console.log("tgt",s,(c??kc).toFixed(2),kind,kb.kL.toFixed(1),kb.kR.toFixed(1));
  }
  if (T.length<8) return A0;
  const ws=T.map(t=>t.w).sort((a,b)=>a-b);
  // local typical width: 30th percentile within +-60 m (widened approach stretches do not pull the axis)
  const pts=[],wts=[];
  const strong=T.filter(t=>t.kind!=='kerb').length/T.length;
  for (const t of T) {
    const loc=T.filter(q=>Math.abs(q.s-t.s)<60).map(q=>q.w).sort((a,b)=>a-b);
    const w0=loc[Math.floor(loc.length*0.3)];
    const nearStrong=T.some(q=>q.kind!=='kerb' && Math.abs(q.s-t.s)<40);
    const wt=t.kind!=='kerb'?1:(nearStrong?0.02:0.5)*Math.exp(-Math.pow((t.w-w0)/1.0,2));
    pts.push(A0.off(t.s,t.c));wts.push(Math.max(0.02,wt));if (globalThis.K1TARGETS) globalThis.K1TARGETS.push({p:A0.off(t.s,t.c),kind:t.kind,w:wt});
  }
  // smooth the targets in A0's station frame first (weighted Gaussian over 8 m), so the fit sees one clean offset curve
  const tS=T.map(t=>t.s),P0=T.map(t=>A0.off(t.s,t.c));
  const fit=tw2=>{
    const grid=[],gw=[];
    for (let s=T[0].s;s<=T[T.length-1].s+1e-9;s+=1) {
      let a=0,b=0;
      for (let i=0;i<T.length;i++) {const d=tS[i]-s;if (Math.abs(d)>24) continue;const g=Math.exp(-d*d/(2*8*8))*tw2[i];a+=g*T[i].c;b+=g;}
      if (b>1e-3) {grid.push(A0.off(s,a/b));gw.push(Math.min(1,b/3));}
    }
    if (grid.length<8) return null;
    const A1=fitAlignment(grid,gw,{mph});
    const pre=Math.max(0,T[0].s),post=Math.max(0,A0.len-T[T.length-1].s);
    const th0=A1.th[0];
    const segs=[{L:Math.max(0.5,pre),k0:0,k1:0},...A1.segs,{L:Math.max(0.5,post),k0:0,k1:0}];
    const A=new A1.constructor(A1.x0-Math.cos(th0)*Math.max(0.5,pre),A1.z0-Math.sin(th0)*Math.max(0.5,pre),th0,segs);
    A.rms=A1.rms;A.evidenceStations=T.length;
    return A;
  };
  // robust: targets more than 1.5 m off the first fit are down-weighted and the axis refitted (twice)
  const resid=A=>P0.map(p=>Math.abs(A.project(p)[1]));
  let w=wts.slice(),A=fit(w);
  for (let it=0;it<2 && A;it++) {const r=resid(A);w=wts.map((v,i)=>v*(r[i]<1.5?1:0.05));A=fit(w)||A;}
  if (!A) return A0;
  // keep the mapped axis unless the refit explains the evidence better (weighted mean |residual|, outliers capped at 3 m)
  const score=X=>{const r=resid(X);let a=0,b=0;for (let i=0;i<r.length;i++) {a+=wts[i]*Math.min(3,r[i]);b+=wts[i];}return a/b;};
  const s0=score(A0),s1=score(A);
  if (ENV.K1DBG) console.log('refine score A0',s0.toFixed(2),'A',s1.toFixed(2));
  return s1<s0-0.05?A:A0;
}
