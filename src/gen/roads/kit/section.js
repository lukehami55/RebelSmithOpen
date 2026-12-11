// Road kit: the cross-section as a function of station, built ONLY from the solved pieces and the standard transition
// laws. Each strip's width is constant inside a piece; between pieces it follows a C2 smootherstep over a taper whose
// length and placement come from the standards (bay taper upstream of the storage, lane-drop/add and median tapers
// centred on the change, MUTCD 3B.09 / 3B.10, AASHTO 9.7.3). Edges are therefore G2 relative to the G1/G2 alignment.
import {smoother} from './geom.js';
import {classOf,bayTaper,mergeTaper,approachTaper,shiftTaper} from './standards.js';

/** Numeric strip vector of a piece. Side strips from the separator outward: L (left bay), T1..T3 (through), R (right bay), O (outer). */
export function stripsOf(p) {
  const side=S=>({L:S.l?S.tw*S.l:0,T1:S.lw,T2:S.n>=2?S.lw:0,T3:S.n>=3?S.lw:0,R:S.r?S.tw*S.r:0,O:S.o});
  // xF/xB at the piece's start; xF1/xB1 at its end (runtime duals keep a value per end, plan.js dualWidths)
  return {xF:p.xF0??p.xF,xB:p.xB0??p.xB,xF1:p.xF1??p.xF,xB1:p.xB1??p.xB,mo:p.kind==='R'?(p.mo??0.3):(p.mo??0.3),F:side(p.F),B:side(p.B)};
}
const KEYS=['L','T1','T2','T3','R','O'];

/** Build the station -> section function of a corridor. Returns {at(s), events, pieces} */
export function sectionModel(cor) {
  const mphC=classOf(cor.cls).mph-5,mph=mphC;   // urban posted speed below the class design speed
  const P=cor.pieces;
  const V=P.map(stripsOf);
  // transitions between consecutive pieces
  const tr=[];
  for (let i=0;i+1<P.length;i++) {
    const a=P[i],b=P[i+1],sb=(a.s1+b.s0)/2;
    const jx=cor.junctions.some(j=>j.s>a.s1 && j.s<b.s0+2);
    // the design speed of the two pieces' own classes (a chain's highest class depends on the window)
    const mph=a.cls||b.cls?Math.max(a.cls?classOf(a.cls).mph:0,b.cls?classOf(b.cls).mph:0)-5:mphC;
    const ivals={},appear=new Set();
    // One interval per side: every strip of a side (and that side's separator edge) changes under the same C2 law,
    // so the kerb is a single smooth blend of its two piece values (constant when they agree) and lane lines move
    // together. Length = the longest standard taper any changing strip needs; placement: a bay taper lies upstream
    // of its storage (F travels +s, B travels -s), lane add/drop and shifts are centred on the change.
    for (const side of ['F','B']) {
      const kx=side==='F'?'xF':'xB';
      let L=0,s0=null,keys=[];
      const dx=Math.abs(V[i][kx+'1']-V[i+1][kx]);
      // a separator edge that moves into (or out of) the space of a left bay that ends (or begins) here is the median
      // nose / face forming that bay: it follows the bay taper (AASHTO 9.7.3), not a through-lane shift (MUTCD 3B.09)
      const dLb=Math.abs(V[i+1][side].L-V[i][side].L);
      if (dx>1e-6) {keys.push(kx);
        L=Math.max(L,dLb>0.5 && dx<=dLb+0.6?bayTaper(dLb,mph+5)
          :a.kind!==b.kind && (a.kind==='C'||b.kind==='C'||a.kind==='N'||b.kind==='N')?approachTaper(dx*2,mph):shiftTaper(dx*2,mph));}
      for (const k of KEYS) {
        const wa=V[i][side][k],wb=V[i+1][side][k];
        if (Math.abs(wa-wb)<1e-6) continue;
        keys.push(`${side}.${k}`);
        const app=Math.min(wa,wb)<0.5;
        if (app) appear.add(`${side}.${k}`);
        if (k==='L' || k==='R') L=Math.max(L,bayTaper(Math.abs(wb-wa),mph+5));
        else if (k==='O') L=Math.max(L,shiftTaper(Math.abs(wb-wa),mph));
        else L=Math.max(L,app?mergeTaper(Math.max(wa,wb),mph):shiftTaper(Math.abs(wb-wa),mph));
      }
      if (side==='F' && Math.abs(V[i].mo-V[i+1].mo)>1e-6) keys.push('mo');
      if (!keys.length) continue;
      // at most 100 m (the kit sees 160 m past its tile: a longer taper would carry a change read near another window's
      // cut, where a carriageway pair can lose its partner, onto this tile's seam). Long shift tapers between a one-way
      // carriageway axis and a dual midline are axis changes, not lane shifts.
      L=Math.min(L,100);
      // a bay's taper lies upstream of its storage. F (travels +s): a bay that starts in piece i+1 tapers in [sb-L, sb].
      // B (travels -s): a bay held by piece i tapers in piece i+1, [sb, sb+L]. Both reduce to: grows -> before sb,
      // shrinks -> after sb. Bays switch the other way only across a junction, where the taper is hidden in the zone.
      const fb=keys.find(k=>(k===`${side}.L`||k===`${side}.R`) && appear.has(k));
      if (fb) s0=V[i+1][side][fb.slice(2)]>V[i][side][fb.slice(2)]?sb-L:sb;
      // a raised median's curb faces are fixed up to its nose: a change between a raised piece and a painted/flush one
      // happens entirely in the painted piece (paint can taper, a curb face cannot)
      else if (a.kind==='R' && b.kind!=='R') s0=sb;
      else if (b.kind==='R' && a.kind!=='R') s0=sb-L;
      else s0=sb-L/2;
      // a change whose taper would reach into a junction happens inside the junction box instead (lane counts and bays
      // change across junctions; nothing is drawn there) -- tapers are never run through an intersection
      const jz=(cor.junctions||[]).filter(j=>j.zone && j.zone[1]>s0 && j.zone[0]<s0+L).sort((p,q)=>Math.abs(p.s-sb)-Math.abs(q.s-sb))[0];   // the junction at the change
      // only a change AT the junction (its piece boundary within 30 m of the box) moves into it: a long taper from a change
      // farther off is left where the standard puts it (moving it would pull a change a window may not hold into this junction)
      if (jz && sb>jz.zone[0]-L && sb<jz.zone[1]+L && sb>jz.zone[0]-30 && sb<jz.zone[1]+30) {s0=jz.zone[0];L=jz.zone[1]-jz.zone[0];}
      for (const k of keys) ivals[k]=[s0,s0+L];
    }
    tr.push({i,sb,jx,ivals,appear});
  }
  // Section at a station: piece-0 values plus, for every transition, its delta times a C2 ramp (0 before its interval,
  // smootherstep inside, 1 after). Additive composition keeps every strip continuous even where two standard tapers
  // overlap (short pieces); widths are clamped at zero.
  const at=s=>{
    let i=0;while (i+1<P.length && s>(P[i].s1+P[i+1].s0)/2) i++;
    const out={xF:V[0].xF,xB:V[0].xB,mo:V[0].mo,F:{...V[0].F},B:{...V[0].B},kind:P[i].kind,piece:i,changing:new Set()};
    for (const t of tr) for (const [key,[s0,s1]] of Object.entries(t.ivals)) {
      const g=s<=s0?0:s>=s1?1:smoother((s-s0)/(s1-s0));
      if (g===0) continue;
      const va=key==='xF'||key==='xB'?V[t.i][key+'1']:pick(V[t.i],key),vb=pick(V[t.i+1],key);
      set(out,key,pick(out,key)+(vb-va)*g);
      if (g<1-1e-6 && t.appear.has(key)) out.changing.add(key);
    }
    // inside a piece the separator runs from its start value to its end value (C2, over the whole piece)
    for (let q=0;q<P.length;q++) {
      const v=V[q];if (v.xF1===v.xF && v.xB1===v.xB) continue;
      const g=s<=P[q].s0?0:s>=P[q].s1?1:smoother((s-P[q].s0)/((P[q].s1-P[q].s0)||1));
      if (g===0) continue;
      out.xF+=(v.xF1-v.xF)*g;out.xB+=(v.xB1-v.xB)*g;
    }
    for (const side of ['F','B']) for (const k of KEYS) if (out[side][k]<0) out[side][k]=0;
    // a raised separator ends at its nose; between the nose and the junction it continues as a painted separator
    const pc=P[i];
    // a measured separator profile (runtime duals, plan.js dualWidths): the local width, faded in over 10 m from the
    // piece's ends so the transitions to its neighbours stay as they are; never narrower than the raised minimum
    if (pc.prof && pc.kind==='R') {
      const {s:S,dF,dB}=pc.prof;let k=1;while (k<S.length-1 && S[k]<s) k++;
      const f=Math.max(0,Math.min(1,(s-S[k-1])/((S[k]-S[k-1])||1))),w=Math.min(1,Math.max(0,s-pc.s0)/10,Math.max(0,pc.s1-s)/10);
      if (w>0) {
        const xf=dF[k-1]+(dF[k]-dF[k-1])*f,xb=dB[k-1]+(dB[k]-dB[k-1])*f;
        if (xf-xb>=1.2) {out.xF+=(xf-out.xF)*w;out.xB+=(xb-out.xB)*w;}
      }
    }
    if (pc.kind==='R' && ((pc.nose0!=null && s<pc.nose0) || (pc.nose1!=null && s>pc.nose1))) out.kind='P';
    return out;
  };
  return {at,tr,mph};
}
const pick=(v,key)=>key.includes('.')?v[key[0]][key.slice(2)]:v[key];
const set=(o,key,val)=>{if (key.includes('.')) o[key[0]][key.slice(2)]=val;else o[key]=val;};

/** Boundaries of one side at a section: signed u of [sep, L|T1, T1|T2, T2|T3, T3|R (lane edge), R|O, kerb]. */
export function boundaries(sec,side) {
  const sg=side==='F'?1:-1,S=sec[side];
  let u=side==='F'?sec.xF:sec.xB;const b=[u];
  for (const k of KEYS) {u+=sg*S[k];b.push(u);}
  return b;   // b[0] sep edge, b[1] after L, b[2] after T1, b[3] after T2, b[4] after T3, b[5] after R, b[6] kerb
}
