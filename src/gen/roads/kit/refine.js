// Road kit: piece-level refinement. The DP fixes the topology (which pieces, in which order); this stage adjusts each
// piece's bounded parameters (separator edges, lane / bay / outer widths, edge line) and each transition's station by
// coordinate descent on the cost of the EXACT rendered section, tapers included. Every value stays on its standards
// grid, so the result is still a sequence of catalogue pieces; it is never a trace.
import {sectionModel,boundaries} from './section.js';
import {PARAM,snap,classOf,shiftTaper} from './standards.js';
const ENV=globalThis.process?.env ?? {};

// colour weight 0: line colour follows MUTCD rules from the lane roles (3A.05), imagery colour never decides a piece
const W={miss:1.0,pos:0.8,type:0.5,col:0,extra:0.55,kerb:0.9,isl:0.8};

function lineCost(o,u,type,colour) {
  const i=Math.round((u+o.halfW)/0.05),j=i>=0 && i<o.lut.length?o.lut[i]:-1;
  const v=Math.max(0.3,o.vis(u));
  if (j<0) return W.miss*v;
  const p=o.peaks[j],bd=Math.abs(p.u-u),q=p.q;
  let c=W.miss*(1-q)*v+W.pos*bd;
  if (type==='solid' && p.fill<0.45) c+=W.type*q;
  if (type==='dash' && p.fill>0.75) c+=W.type*q;
  if (colour==='Y' && p.yel<0.2) c+=W.col*q;
  if (colour==='W' && p.yel>0.45) c+=W.col*q;
  return c;
}

/** Lines a section draws (same rules as render.corridorLines): [[u, type, colour]] */
const SECTION_MIN=+(ENV.K1SECMIN??40);
export function sectionLines(sec,pc) {
  const L=[],w=sec.xF-sec.xB,dy=Math.max(0,0.1-w/2),ch=sec.changing;
  if (sec.kind==='C') {L.push([sec.xF+dy,'solid','Y']);L.push([sec.xB-dy,'solid','Y']);}
  if (sec.kind==='P' || sec.kind==='T') {L.push([sec.xF+dy,'solid','Y']);L.push([sec.xB-dy,'solid','Y']);}
  if (sec.kind==='T') {L.push([sec.xF-0.2,'dash','Y']);L.push([sec.xB+0.2,'dash','Y']);}
  for (const side of ['F','B']) {
    const b=boundaries(sec,side),S=sec[side],sg=side==='F'?1:-1;
    const full=k=>S[k]>0.5 && !ch.has(`${side}.${k}`);
    if (full('L') && full('T1')) L.push([b[1],'solid','W']);
    if (full('T1') && full('T2')) L.push([b[2],'dash','W']);
    if (full('T2') && full('T3')) L.push([b[3],'dash','W']);
    if (full('R') && full('T1')) L.push([b[4],'solid','W']);
    if (pc[side].edge) L.push([b[5]-sg*0.05,'solid','W']);
  }
  return L;
}

/** Cost of one observed station against an exact section. */
export function exactCost(o,sec,pc) {
  if (!o.kerb || o.zone || o.inside<0.5) return 0;
  const L=sectionLines(sec,pc);
  let c=0;
  for (const [u,t,col] of L) c+=lineCost(o,u,t,col);
  const kL=boundaries(sec,'B')[6],kR=boundaries(sec,'F')[6];
  if (!o.kerb.openL) c+=W.kerb*Math.min(2,Math.abs(o.kerb.kL-kL));
  if (!o.kerb.openR) c+=W.kerb*Math.min(2,Math.abs(o.kerb.kR-kR));
  // extras: peaks on the carriageway that no drawn line explains (hatch and island interiors excepted)
  const ign=(sec.kind==='P' || sec.kind==='R')?[sec.xB+0.3,sec.xF-0.3]:null;
  for (const p of o.peaks) {
    if (p.u<kL+0.3 || p.u>kR-0.3) continue;
    if (ign && p.u>ign[0] && p.u<ign[1]) continue;
    let ok=false;for (const l of L) if (Math.abs(l[0]-p.u)<0.45) {ok=true;break;}
    if (!ok) c+=W.extra*p.q;
  }
  // raised separator: curb-face ridges 0.3 m inside both edges; otherwise no ridge between the through lanes
  if (sec.kind==='R') {
    for (const f of [sec.xB+sec.mo,sec.xF-sec.mo]) {
      let best=null,bd=0.45;for (const r of o.ridges) {const d=Math.abs(r.u-f);if (d<bd) {bd=d;best=r;}}
      c+=best?W.isl*(Math.max(0,1-best.h/0.5)+bd):W.isl*1.3;
    }
  } else for (const r of o.ridges) if (r.u>sec.xB-0.6 && r.u<sec.xF+0.6) c+=W.isl*Math.min(1,r.h/0.5);
  return c;
}

/** Total cost of a corridor's pieces against its observations (stations in [s0,s1] only, if given). */
export function corridorCost(cor,obs,s0=-Infinity,s1=Infinity) {
  const M=sectionModel(cor);let c=0;
  // grammar: a standard taper is never truncated or stacked on the next one; overlap on a side costs per metre
  for (let k=0;k+1<M.tr.length;k++) for (const side of ['F','B']) {
    const iv=t=>{let lo=Infinity,hi=-Infinity;for (const [key,[a,b]] of Object.entries(t.ivals)) if (key[0]===side || key==='x'+side) {lo=Math.min(lo,a);hi=Math.max(hi,b);}return [lo,hi];};
    const [,h0]=iv(M.tr[k]),[l1]=iv(M.tr[k+1]);
    if (h0>l1 && h0>s0 && l1<s1) c+=0.5*(h0-l1);
  }
  for (const o of obs) {if (o.s<s0 || o.s>s1) continue;const sec=M.at(o.s);c+=exactCost(o,sec,cor.pieces[sec.piece]);}
  return c;
}

const GRID={xF:0.15,xB:0.15,lw:0.05,tw:0.05,o:0.15};
/** Coordinate descent over bounded piece parameters and transition stations. Mutates cor.pieces. */
export function refineCorridor(cor,obs,opt={}) {
  const P=cor.pieces;if (!P.length) return;
  const rounds=opt.rounds||4;
  // Lane widths are a corridor property per direction (grammar: constant widths; a width change is its own piece,
  // which the DP never asks for): start from the length-weighted median of the piece refits, snapped to the grid.
  // A junction ends a leg: the legs either side of it are separately designed approaches and may differ in width.
  // A change of typical section also ends one: a raised median giving way to a long (>= 40 m) flush/painted one
  // (a median opening or a painted nose is not a new section).
  const legOf=p=>(cor.junctions||[]).filter(j=>j.s<(p.s0+p.s1)/2).length;
  {let k=0;for (let i=0;i<P.length;i++) {
    const p=P[i],q=P[i-1];
    if (q && legOf(q)===legOf(p) && (q.kind==='R')!==(p.kind==='R') && Math.min(...[q,p].filter(x=>x.kind!=='R').map(x=>x.s1-x.s0))>=SECTION_MIN) k++;
    p.leg=legOf(p)*100+k;
  }}
  for (const leg of new Set(P.map(p=>p.leg))) for (const side of ['F','B']) for (const k of ['lw','tw']) {
    const v=P.filter(p=>p.leg===leg && (k==='lw' || p[side].l || p[side].r)).map(p=>[p[side][k],p.s1-p.s0+2]).sort((a,b)=>a[0]-b[0]);
    if (!v.length) continue;
    let h=v.reduce((a,b)=>a+b[1],0)/2,m=v[0][0];for (const [x,w] of v) {m=x;h-=w;if (h<=0) break;}
    m=Math.round(m/GRID[k])*GRID[k];
    for (const p of P) if (p.leg===leg) p[side][k]=+m.toFixed(3);
  }
  const local=i=>[i>0?(P[i-1].s0+P[i].s0)/2-60:-Infinity,i<P.length-1?(P[i].s1+P[i+1].s1)/2+60:Infinity];
  let total=corridorCost(cor,obs);
  for (let r=0;r<rounds;r++) {
    let improved=false;
    for (let i=0;i<P.length;i++) {
      const p=P[i],[a,b]=local(i);
      const moves=[];
      const sepName={T:'twltlWidth',P:'flushMedian',R:'raisedMedian'}[p.kind];
      for (const d of [-1,1]) {
        // shift the separator (both edges), widen/narrow it (kinds with a width)
        moves.push(()=>{p.xF+=d*GRID.xF;p.xB+=d*GRID.xB;},()=>{p.xF-=d*GRID.xF;p.xB-=d*GRID.xB;});
        if (sepName) {
          moves.push(()=>{p.xF+=d*GRID.xF;},()=>{p.xF-=d*GRID.xF;});
          moves.push(()=>{p.xB-=d*GRID.xB;},()=>{p.xB+=d*GRID.xB;});
        }
        for (const side of ['F','B']) {
          if (i===0 || P[i-1].leg!==p.leg) for (const k of ['lw','tw']) moves.push(()=>{for (const q of P) if (q.leg===p.leg) q[side][k]=+(q[side][k]+d*GRID[k]).toFixed(3);},()=>{for (const q of P) if (q.leg===p.leg) q[side][k]=+(q[side][k]-d*GRID[k]).toFixed(3);});
          moves.push(()=>{p[side].o=+(p[side].o+d*GRID.o).toFixed(3);},()=>{p[side].o=+(p[side].o-d*GRID.o).toFixed(3);});
        }
        // move the transition to the next piece
        if (i<P.length-1) {
          const q=P[i+1];
          for (const st of [2,6]) moves.push(()=>{p.s1+=d*st;q.s0+=d*st;},()=>{p.s1-=d*st;q.s0-=d*st;});
        }
      }
      if (p.kind==='R') for (const d of [-1,1]) moves.push(()=>{p.mo=+((p.mo??0.3)+d*0.15).toFixed(3);},()=>{p.mo=+(p.mo-d*0.15).toFixed(3);});
      for (const side of ['F','B']) moves.push(()=>{p[side].edge=!p[side].edge;},()=>{p[side].edge=!p[side].edge;});
      for (let m=0;m<moves.length;m+=2) {
        const wide=moves[m].toString().includes('for (const q of P)');
        const [ma,mb]=wide?[-Infinity,Infinity]:[a,b];
        const before=corridorCost(cor,obs,ma,mb);
        moves[m]();
        if (!P.every(legalPiece) || (i<P.length-1 && (P[i].s1-P[i].s0<8 || P[i+1].s1-P[i+1].s0<8))) {moves[m+1]();continue;}
        const after=corridorCost(cor,obs,ma,mb);
        if (after<before-1e-6) {improved=true;total+=after-before;} else moves[m+1]();
      }
    }
    if (!improved) break;
  }
  return corridorCost(cor,obs);
}

function legalPiece(p) {
  const w=p.xF-p.xB,name={T:'twltlWidth',P:'flushMedian',R:'raisedMedian'}[p.kind];
  if (name && (w<PARAM[name].min-1e-6 || w>PARAM[name].max+1e-6)) return false;
  if (!name && Math.abs(w)>1e-6) return false;
  const mo=p.mo??0.3;
  if (mo<PARAM.medianOffset.min-1e-6 || mo>PARAM.medianOffset.max+1e-6) return false;
  if (p.kind==='R' && w-2*mo<0.6-1e-6) return false;   // island top at least 2 ft (curb + top)
  if (p.kind==='R' && p.faces && (Math.abs(p.xB+mo-p.faces[0])>0.3 || Math.abs(p.xF-mo-p.faces[1])>0.3)) return false;   // measured curb faces
  for (const S of [p.F,p.B]) {
    if (S.lw<PARAM.laneWidth.min-1e-6 || S.lw>PARAM.laneWidth.max+1e-6) return false;
    if (S.tw<PARAM.turnLaneWidth.min-1e-6 || S.tw>PARAM.turnLaneWidth.max+1e-6) return false;
    if (S.o<PARAM.outer.min-1e-6 || S.o>PARAM.outer.max+1e-6) return false;
  }
  return true;
}

/** Median noses. Where a raised piece meets a painted / undivided piece mid-block, the island's approach nose sits
 * where its curb faces begin (LiDAR ridges, two consecutive stations); upstream of it the separator is painted at the
 * same width (MUTCD 3B.10 approach markings). Ends at a junction keep the standard nose setback from the crossing
 * (placed by the junction assembly): narrow islands are hard to see in LiDAR, so absence of ridges is not evidence. */
export function placeNoses(cor,obs) {
  const P=cor.pieces,M=sectionModel(cor);
  const faced=o=>{
    if (!o.kerb || o.zone) return false;
    const sec=M.at(o.s);let n=0;
    for (const f of [sec.xB+sec.mo,sec.xF-sec.mo]) if (o.ridges.some(r=>Math.abs(r.u-f)<0.45)) n++;
    return n===2;
  };
  for (let i=0;i<P.length;i++) {
    const p=P[i];if (p.kind!=='R') continue;
    for (const end of [0,1]) {
      const nb=P[i+(end?1:-1)];
      if (!nb || nb.kind==='R') continue;
      const sEnd=end?p.s1:p.s0;
      if (cor.junctions.some(j=>Math.abs(j.s-sEnd)<30)) continue;
      const st=obs.filter(o=>o.s>=p.s0 && o.s<=p.s1 && Math.abs(o.s-sEnd)<=40).sort((a,b)=>end?b.s-a.s:a.s-b.s);
      let nose=null;
      for (let k=0;k+1<st.length;k++) if (faced(st[k]) && faced(st[k+1])) {nose=st[k].s;break;}
      if (nose==null || Math.abs(nose-sEnd)<2) continue;
      nose=Math.round(nose*2)/2;
      if (end) p.nose1=nose;else p.nose0=nose;
    }
  }
}

/** Median openings (AASHTO 9.10). A short non-raised piece mid-block between two raised pieces of the same median is
 *  an opening in that median, not a different road: the section continues (same separator, F lanes of the downstream
 *  piece, B lanes of the B-downstream piece) and only the island is left out over the opening, which is the stretch
 *  without the median's curb faces. Mutates cor.pieces; returns the openings [[s0,s1]]. */
export function medianOpenings(cor,obs) {
  const P=cor.pieces,out=[];
  const near=(s,d)=>(cor.junctions||[]).some(j=>s>j.s-d && s<j.s+d);
  for (let i=1;i+1<P.length;i++) {
    const p=P[i],a=P[i-1],b=P[i+1];
    if (p.kind==='R' || a.kind!=='R' || b.kind!=='R') continue;
    if ((cor.junctions||[]).some(j=>j.s>p.s0-10 && j.s<p.s1+10)) continue;
    const ca=a.faces?(a.faces[0]+a.faces[1])/2:(a.xF+a.xB)/2,cb=b.faces?(b.faces[0]+b.faces[1])/2:(b.xF+b.xB)/2;
    if (Math.abs(ca-cb)>1.5 || p.s1-p.s0>PARAM.medianOpening.max+10) continue;
    const ref=a.faces?a:b,f=ref.faces||[ref.xB+(ref.mo??0.3),ref.xF-(ref.mo??0.3)];
    const faced=o=>f.every(x=>o.ridges.some(r=>Math.abs(r.u-x)<0.6));
    const st=obs.filter(o=>o.s>=p.s0-4 && o.s<=p.s1+4 && o.kerb && !near(o.s,0));
    const open=st.filter(o=>!faced(o)).map(o=>o.s);
    if (!open.length) continue;
    let s0=Math.min(...open),s1=Math.max(...open);
    if (s1-s0<PARAM.medianOpening.min-4) {const c=(s0+s1)/2;s0=c-PARAM.medianOpening.min/2;s1=c+PARAM.medianOpening.min/2;}
    if (s1-s0>PARAM.medianOpening.max) continue;
    Object.assign(p,{kind:'R',xF:ref.xF,xB:ref.xB,mo:ref.mo,faces:ref.faces,xF0:undefined,xB0:undefined,xF1:undefined,xB1:undefined,F:{...b.F},B:{...a.B},opening:[+s0.toFixed(1),+s1.toFixed(1)]});
    out.push(p.opening);
  }
  return out;
}

/** Separator continuity. A lateral jump of the separator between two pieces must fit its standard shifting taper
 *  (MUTCD 3B.09, L/2) inside the two pieces; a jump that cannot is not a design but a misread piece, and the shorter
 *  piece takes the separator of the longer one (its lane topology is kept). Junctions reset (legs are separate). */
export function separatorContinuity(cor) {
  const P=cor.pieces,mphC=classOf(cor.cls).mph-5,out=[];
  for (let guard=0;guard<P.length;guard++) {
    let hit=false;
    for (let i=0;i+1<P.length;i++) {
      const a=P[i],b=P[i+1];
      if ((cor.junctions||[]).some(j=>j.s>a.s1-2 && j.s<b.s0+2)) continue;
      // the jump is between a's value at its end and b's at its start (runtime pieces keep end values, plan.js dualWidths)
      const c=(p,e)=>((p['xF'+e]??p.xF)+(p['xB'+e]??p.xB))/2,d=Math.abs(c(a,1)-c(b,0));
      if (d<1.0) continue;
      const la=a.s1-a.s0,lb=b.s1-b.s0,mph=a.cls||b.cls?Math.max(a.cls?classOf(a.cls).mph:0,b.cls?classOf(b.cls).mph:0)-5:mphC;
      if (shiftTaper(d,mph)<=(la+lb)/2) continue;
      const [lo,hi]=la<lb?[a,b]:[b,a];
      Object.assign(lo,{kind:hi.kind,xF:hi.xF,xB:hi.xB,mo:hi.mo,faces:hi.faces,xF0:undefined,xB0:undefined,xF1:undefined,xB1:undefined});
      out.push(`${lo.s0.toFixed(0)}-${lo.s1.toFixed(0)} took the separator of ${hi.s0.toFixed(0)}-${hi.s1.toFixed(0)} (jump ${d.toFixed(1)} m)`);
      hit=true;
    }
    if (!hit) break;
  }
  return out;
}

