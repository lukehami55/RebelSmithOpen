// Road kit: geometry from the plan. Corridor bodies (pavement, gutter, curb, islands, walks) and longitudinal paint are
// sampled from the section model; nothing here reads evidence except the dash PHASE (a bounded parameter per line run,
// chosen by correlation with the paint evidence in the corridor's station frame).
import {sectionModel,boundaries} from './section.js';
import {PARAM} from './standards.js';
import {gridStations} from './align.js';

const DS=0.5;
const GUT=0.6,CURB=0.15,NOSE_SETBACK=1.2;

/** Sample a corridor over [s0,s1] -> rows of sections. */
export function sampleCorridor(cor,s0,s1) {
  const M=sectionModel(cor);
  const rows=[];
  const n=Math.max(2,Math.ceil((s1-s0)/DS));
  const ss=cor.A.lattice?gridStations(cor.A,s0,s1,DS):Array.from({length:n+1},(_,i)=>s0+(s1-s0)*i/n);
  for (const s of ss) {
    const sec=M.at(s);
    rows.push({s,sec,bF:boundaries(sec,'F'),bB:boundaries(sec,'B')});
  }
  return {rows,M};
}

const ring=(A,rows,uf)=>{
  const L=[],R=[];
  for (const r of rows) {const [ua,ub]=uf(r);L.push(A.off(r.s,ua));R.push(A.off(r.s,ub));}
  return L.concat(R.reverse());
};

/** Corridor surfaces: {street, islands:[{ring, kind}], kerbL, kerbR} as polygons. */
export function corridorSurfaces(cor,S,s0,s1,skip=[],islSkip=skip) {
  const A=cor.A,out={street:[],island:[],islandCurb:[],sep:[]};
  // bodies stop at junction throats (skip intervals; bodies run 1 m into the junction core so the union has no seam)
  const inSkip=s=>skip.some(([a,b])=>s>a+1.0 && s<b-1.0);
  const all=S.rows.filter(r=>r.s>=s0-1e-9 && r.s<=s1+1e-9);
  let cur=[];const parts=[];
  for (const r of all) {if (inSkip(r.s)) {if (cur.length) parts.push(cur);cur=[];} else cur.push(r);}
  if (cur.length) parts.push(cur);
  for (const rows of parts) if (rows.length>=2) out.street.push([ring(A,rows,r=>[r.bB[6],r.bF[6]])]);
  const inIsl=s=>islSkip.some(([a,b])=>s>a && s<b);
  const rows=all.filter(r=>!inIsl(r.s));
  if (rows.length<2) return out;
  // raised separator runs -> islands with noses (G1: semicircle for narrow, bullet nose for wide)
  let run=[];
  const flush=()=>{
    if (run.length>=4) {
      const isl=islandRing(A,run);
      if (isl) {out.island.push([isl.top]);out.islandCurb.push([isl.curb]);}
    }
    run=[];
  };
  for (const r of rows) {if (run.length && r.s-run[run.length-1].s>4*DS+0.05) flush();if (r.sec.kind==='R' && r.sec.xF-r.sec.xB-2*r.sec.mo>=0.6-1e-6) run.push(r);else flush();}
  flush();
  return out;
}

/** Island top and curb rings for a run of raised-separator rows. */
function islandRing(A,run) {
  const sA=run[0].s,sB=run[run.length-1].s;
  const mk=(grow)=>{
    const lo=r=>r.sec.xB+r.sec.mo-grow,hi=r=>r.sec.xF-r.sec.mo+grow;   // curb face at the median offset (AASHTO 4.11.3)
    const w0=hi(run[0])-lo(run[0]),w1=hi(run[run.length-1])-lo(run[run.length-1]);
    const r0=Math.min(w0/2,w0<=3.0?w0/2:0.6),r1=Math.min(w1/2,w1<=3.0?w1/2:0.6);
    const inner=run.filter(r=>r.s>=sA+r0 && r.s<=sB-r1);
    if (inner.length<2) return null;
    const left=inner.map(r=>A.off(r.s,lo(r))),right=inner.map(r=>A.off(r.s,hi(r)));
    const capEnd=(r,rad,atEnd)=>{
      // rounded nose: arc(s) of radius rad joining the two sides tangentially (semicircle when rad = w/2)
      const pts=[],c=lo(r)+rad,d=hi(r)-rad,s=atEnd?r.s:r.s,sg=atEnd?1:-1;
      const N=10;
      const arc=(uc,a0,a1)=>{for (let k=0;k<=N;k++) {const a=a0+(a1-a0)*k/N;pts.push(A.off(s+sg*rad*Math.sin(a),uc-rad*Math.cos(a)));}};
      if (atEnd) {arc(c,0,Math.PI/2);arc(d,Math.PI/2,Math.PI);}
      else {arc(d,Math.PI,Math.PI/2);arc(c,Math.PI/2,0);}
      return pts;
    };
    const a=inner[0],b=inner[inner.length-1];
    // end caps sit beyond the straight part by their radius (station = inner end +- rad)
    const endCap=capEnd(b,r1,true),startCap=capEnd(a,r0,false);
    return left.concat(endCap,right.slice().reverse(),startCap);
  };
  const top=mk(0),curb=mk(CURB);
  return top && curb?{top,curb}:null;
}

// ------------------------------------------------------------------------------------------------------- paint
/** Longitudinal line runs of a corridor: [{id, side, kind:'solid'|'dash', colour, width, pts:[[s,u],...]}] */
export function corridorLines(cor,S,s0,s1) {
  const rows=S.rows.filter(r=>r.s>=s0-1e-9 && r.s<=s1+1e-9);
  const P=cor.pieces;
  const lines=new Map();
  const add=(id,spec,s,u)=>{
    let L=lines.get(id);
    if (!L) {L={...spec,id,runs:[]};lines.set(id,L);}
    if (!L.cur || L.lastS<s-DS*6.2) {L.cur=[];L.runs.push(L.cur);}   // samples step up to 4 DS (align.js gridStations)
    L.cur.push([s,u]);L.lastS=s;
  };
  for (const r of rows) {
    const sec=r.sec,pc=P[sec.piece],ch=sec.changing,w=sec.xF-sec.xB;
    // separator edge lines
    const dy=Math.max(0,0.1-w/2);
    if (sec.kind==='C') {add('cF',{side:'F',kind:'solid',colour:'Y',width:0.1},r.s,sec.xF+dy);add('cB',{side:'B',kind:'solid',colour:'Y',width:0.1},r.s,sec.xB-dy);}
    if (sec.kind==='P' || (sec.kind==='T')) {
      add('sF',{side:'F',kind:'solid',colour:'Y',width:0.1},r.s,sec.xF+dy);add('sB',{side:'B',kind:'solid',colour:'Y',width:0.1},r.s,sec.xB-dy);
    }
    // a raised median's left edge line (MUTCD 3B.06, divided roadways: solid yellow along the median), on the pavement
    // just off the gutter line, unless the piece was read without one
    if (sec.kind==='R' && pc.yEdge!==false && w>0.6) {
      add('sF',{side:'F',kind:'solid',colour:'Y',width:0.1},r.s,sec.xF+0.35);add('sB',{side:'B',kind:'solid',colour:'Y',width:0.1},r.s,sec.xB-0.35);
    }
    if (sec.kind==='T') {add('tF',{side:'F',kind:'dash',colour:'Y',width:0.1},r.s,sec.xF-0.2);add('tB',{side:'B',kind:'dash',colour:'Y',width:0.1},r.s,sec.xB+0.2);}
    for (const side of ['F','B']) {
      const b=side==='F'?r.bF:r.bB,S2=sec[side],sp=pc[side],sg=side==='F'?1:-1;
      const full=k=>S2[k]>0.5 && !ch.has(`${side}.${k}`);
      if (full('L') && full('T1')) add(`${side}L`,{side,kind:'solid',colour:'W',width:0.2},r.s,b[1]);
      if (full('R') && sp.r===2) add(`${side}RR`,{side,kind:'dash',colour:'W',width:0.1},r.s,(b[4]+b[5])/2);
      if (full('L') && sp.l===2) add(`${side}LL`,{side,kind:'dash',colour:'W',width:0.1},r.s,(b[0]+b[1])/2);
      if (full('T1') && full('T2')) add(`${side}12`,{side,kind:'dash',colour:'W',width:0.1},r.s,b[2]);
      if (full('T2') && full('T3')) add(`${side}23`,{side,kind:'dash',colour:'W',width:0.1},r.s,b[3]);
      if (full('R') && (full('T1'))) add(`${side}R`,{side,kind:'solid',colour:'W',width:0.2},r.s,b[4]);
      if (sp.edge) add(`${side}E`,{side,kind:'solid',colour:'W',width:0.1},r.s,b[5]-sg*0.05);
    }
  }
  const out=[];
  for (const L of lines.values()) for (const run of L.runs) if (run.length>=3) out.push({id:`${cor.id}:${L.id}:${run[0][0].toFixed(1)}`,side:L.side,kind:L.kind,colour:L.colour,width:L.width,pts:run});
  return out;
}

/** Dash phase of a broken-line run (after X7 DASHRUN): fitted per run against the LiDAR intensity top-hat (the photo
 *  top-hat where the place has no LiDAR or it does not show the pattern), max-pooled +-0.2 m across the line, as the
 *  on-mean minus off-mean of the run-standardised signal (no threshold). Returns {phase, cycle, score, need, n}.
 *  cycles: MUTCD 3A.06 10 ft dash on a 40 ft (12.19 m) or 50 ft (15.24 m) cycle. */
export function dashPhase(ev,A,run,cycles=[12.19],dash=3.05) {
  const s0=run.pts[0][0],s1=run.pts[run.pts.length-1][0];
  const uAt=s=>{let i=1;while (i<run.pts.length-1 && run.pts[i][0]<s) i++;const a=run.pts[i-1],b=run.pts[i];const f=(s-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,f));};
  if (!ev) return {phase:0,cycle:cycles[0],score:0,need:Infinity,n:0};
  let best=null;
  for (const key of ['pL','pP']) {
    if (!ev.L[key]) continue;
    const S=[],X=[];
    for (let s=s0;s<=s1;s+=0.25) {
      const u=uAt(s);let m=0;
      for (const du of [-0.2,-0.1,0,0.1,0.2]) {const [x,z]=A.off(s,u+du);m=Math.max(m,ev.v(key,x,z));}
      S.push(s);X.push(m);
    }
    if (X.length<8) continue;
    const srt=X.slice().sort((a,b)=>a-b),lo=srt[Math.floor(srt.length*0.05)],hi=srt[Math.floor(srt.length*0.99)];
    const xc=X.map(v=>Math.max(lo,Math.min(hi,v)));
    const mu=xc.reduce((a,b)=>a+b,0)/xc.length,sd=Math.sqrt(xc.reduce((a,b)=>a+(b-mu)*(b-mu),0)/xc.length);
    if (sd<1e-6) continue;
    const z=xc.map(v=>(v-mu)/sd);
    for (const cyc of cycles) {
      if ((s1-s0)<2*cyc) continue;
      let bp=0,bs=-9;
      for (let ph=0;ph<cyc;ph+=0.25) {
        let on=0,no=0,off=0,nf=0;
        for (let i=0;i<S.length;i++) {const m=((S[i]-ph)%cyc+cyc)%cyc;if (m<dash) {on+=z[i];no++;} else {off+=z[i];nf++;}}
        const sc=no && nf?on/no-off/nf:-9;if (sc>bs) {bs=sc;bp=ph;}
      }
      const nc=Math.max((s1-s0)/cyc,1e-6),need=Math.max(Math.sqrt(2/nc),1/3);
      const r={phase:bp,cycle:cyc,score:bs,need,n:S.length,src:key};
      if (!best || bs/need>best.score/best.need) best=r;
    }
    if (best && best.score>=best.need) break;   // LiDAR first; photo only where intensity does not show the pattern
  }
  return best||{phase:0,cycle:cycles[0],score:0,need:Infinity,n:0};
}
