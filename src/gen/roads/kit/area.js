// Road kit: assemble the whole area from the plan -> polygons per surface code. One plan, one owner per surface:
// pavement is the union of corridor bodies and kerb returns; gutters, curbs and walks are derived from that one edge.
import {sampleCorridor,corridorSurfaces,corridorLines,dashPhase} from './render.js';
import {buildJunctions,crossKerbDistance,kerbLine,boundariesAt} from './junction.js';
import {union,difference,intersection,offsetShape,rectRing,hyp,shapeArea} from './geom.js';
import {slipRibbon,islandSide,designedRibbon} from './slip.js';
import {PARAM,snap} from './standards.js';
const ENV=globalThis.process?.env ?? {};
import {gridStations,latticeStations} from './align.js';

const GUT=0.6,CURB=0.15;

/** Line run (station,u samples) -> polygon(s) of given width, optionally dashed with [phase, cycle, dash]. */
function linePolys(A,pts,width,dash,cut,solid=[]) {
  const out=[];
  const segs=[];
  if (!dash) segs.push([pts[0][0],pts[pts.length-1][0]]);
  else if (A.lattice) {
    // runtime: a whole number of cycles between lattice crossings, each dash centred in its cycle, so every crossing
    // falls in a gap and two windows lay the same dashes (MUTCD 3A.06 cycle, stretched or shrunk to fit)
    const [,cy,dl]=dash,s0=pts[0][0],s1=pts[pts.length-1][0],L=latticeStations(A),an=[-1e9,...L,1e9];
    const inSolid=(a,b)=>solid.some(([c,d])=>a<d && b>c);
    for (let i=0;i+1<an.length;i++) {
      let a=an[i],b=an[i+1];if (b<=s0 || a>=s1) continue;
      let m,c;
      if (a<-1e8 && b>1e8) {a=s0;m=Math.max(1,Math.round((s1-s0)/cy));c=(s1-s0)/m;}
      else if (a<-1e8) {c=cy;m=Math.ceil((b-s0)/cy)+1;a=b-m*c;}
      else if (b>1e8) {c=cy;m=Math.ceil((s1-a)/cy)+1;}
      else {m=Math.max(1,Math.round((b-a)/cy));c=(b-a)/m;}
      for (let j=0;j<m;j++) {const lo=a+j*c+(c-dl)/2,hi=lo+dl;if (lo>=s0-1e-9 && hi<=s1+1e-9 && !inSolid(lo,hi)) segs.push([lo,hi]);}
    }
    for (const [c,d] of solid) {const lo=Math.max(c,s0),hi=Math.min(d,s1);if (hi-lo>1) segs.push([lo,hi]);}
  }
  else {
    const [ph,cy,dl]=dash,s0=pts[0][0],s1=pts[pts.length-1][0];
    const inSolid=(a,b)=>solid.some(([c,d])=>a<d && b>c);
    for (let k=Math.floor((s0-ph)/cy)-1;;k++) {
      const a=ph+k*cy,b=a+dl;if (a>s1) break;
      const lo=Math.max(a,s0),hi=Math.min(b,s1);
      if (hi-lo>=dl*0.999 && !inSolid(lo,hi)) segs.push([lo,hi]);   // whole dashes only (no stubs at run ends)
    }
    for (const [c,d] of solid) {const lo=Math.max(c,s0),hi=Math.min(d,s1);if (hi-lo>1) segs.push([lo,hi]);}
  }
  const uAt=s=>{let i=1;while (i<pts.length-1 && pts[i][0]<s) i++;const a=pts[i-1],b=pts[i];const f=(s-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,f));};
  // junction cuts split a mark (a solid line through a junction goes on past it), never just trim it
  let parts=segs;
  if (cut) for (const [c0,c1] of cut) parts=parts.flatMap(([a,b])=>a>=c1 || b<=c0?[[a,b]]:[[a,Math.min(b,c0)],[Math.max(a,c1),b]].filter(([x,y])=>y-x>1e-9));
  for (const [a,b] of parts) {
    if (b-a<0.3) continue;
    const L=[],R=[],n=Math.max(1,Math.ceil((b-a)/0.5));
    const ss=A.lattice?gridStations(A,a,b,0.5):Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
    for (const s of ss) {const u=uAt(s);L.push(A.off(s,u-width/2));R.push(A.off(s,u+width/2));}
    out.push([L.concat(R.reverse())]);
  }
  return out;
}

const XW_PAINT=+(ENV.K1XWPAINT??0.08);
const DOTEXT_MIN=+(ENV.K1DOTEXT??0.6);
export function assembleArea(plan,ev,opt={}) {
  const size=ev?ev.N*ev.res:opt.size;
  // opt.keep [x0,z0,x1,z1] (runtime tiles): the area is built only for what reaches this box; every surface and mark is
  // clipped to it exactly, so two tiles agree wherever their boxes overlap (the halo is read for decisions only)
  const KB=opt.keep,box=KB?[[[[KB[0],KB[1]],[KB[2],KB[1]],[KB[2],KB[3]],[KB[0],KB[3]]]]]:[[[[-15,-15],[size+15,-15],[size+15,size+15],[-15,size+15]]]];
  const touches=p=>{if (!KB) return true;const r=p[0];let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for (const q of r) {if (q[0]<x0) x0=q[0];if (q[0]>x1) x1=q[0];if (q[1]<z0) z0=q[1];if (q[1]>z1) z1=q[1];}return x0<=KB[2] && x1>=KB[0] && z0<=KB[3] && z1>=KB[1];};
  const corById=new Map();
  const pave=[],isl=[],islC=[],white=[],yellow=[],walk=[],cornerIsl=[];
  const lineRuns=[],stops=[],slipRibs=[],legXw=[];   // stops: the upstream edge of each stop line across its inbound lanes (traffic queues there)
  const tA0=performance.now();
  for (const cor of plan.corridors) {
    const s0=Math.max(0,cor.s0-20),s1=Math.min(cor.A.len,cor.s1+20);
    cor.S=sampleCorridor(cor,s0,s1);
    corById.set(cor.id,cor);
  }
  const tA1=performance.now();
  // a junction's pieces (fill, corners, slips and their islands, stop bars, crosswalks, cuts) reach under 100 m from it
  const dBox=p=>KB?Math.max(KB[0]-p[0],p[0]-KB[2],KB[1]-p[1],p[1]-KB[3],0):0;
  const jns=buildJunctions(KB?{...plan,junctions:plan.junctions.filter(J=>dBox(J.p)<100)}:plan,corById,ev);
  const tA2=performance.now();
  // junction cuts per corridor (station intervals owned by a junction), and stop/crosswalk placement per leg
  const cuts=new Map();const trans=[];
  for (const jn of jns) {
    for (const leg of jn.legs) {
      const c=leg.cor,a=leg.sJ,th=leg.throat;
      // crosswalk: just outside the crossing road's kerb line; stop bar 1.2 m upstream of the crosswalk
      const dk=crossKerbDistance(jn,leg)??th*0.6;
      const mc=markedCrossing(plan,jn,leg)||(jn.control==='signal' && ev?.tier!=='none'?paintedCrossing(ev,leg,dk,plan):null),marked=!!mc;
      const cw=PARAM.crosswalkWidth.def,gap=0.6;
      // mapped crossing way: centre at its station (kept clear of the crossing road's kerb line)
      const x0=mc && mc.d!=null?Math.max(dk+gap,mc.d-cw/2):dk+gap,x1=x0+cw;
      const bar=(marked?x1:dk)+snap('stopBarSetback',1.22);
      leg.xw=marked?[x0,x1]:null;leg.bar=bar;leg.dk=dk;leg.jn=jn;leg.ownTo=marked?x1:dk;
      // paint is owned by the junction only up to its crosswalk / the crossing kerb line (not the pavement throat)
      const ownTo=marked?x1:dk;
      const iv=leg.dir>0?[a,a+ownTo]:[a-ownTo,a];
      (cuts.get(c.id)||cuts.set(c.id,[]).get(c.id)).push({iv,leg});
      if (ENV.K1CUT && c.id.includes(ENV.K1CUT)) console.log('cut',c.id,jn.id?.slice?.(0,50),'sJ',a.toFixed(1),'dir',leg.dir,'ownTo',ownTo.toFixed(1),'dk',dk.toFixed(1),'th',th?.toFixed?.(1),'marked',marked,'legs',jn.legs.length);
      if (jn.control==='signal' || jn.control==='stop' || marked) trans.push({jn,leg,marked,bar,x0,x1});
    }
    // dotted lane-line extensions through the junction (MUTCD 3B.08): only for a through movement (both legs of one
    // corridor), only between through lanes whose lane lines line up on both sides, and only where the LiDAR paint
    // shows the dots (extensions are optional, so evidence decides)
    for (const cor of new Set(jn.legs.map(l=>l.cor))) {
      const lm=jn.legs.find(l=>l.cor===cor && l.dir<0),lp=jn.legs.find(l=>l.cor===cor && l.dir>0);
      if (!lm || !lp || !ev || ev.tier==='none') continue;   // evidence decides dotted extensions
      const s0=lm.sJ-lm.ownTo,s1=lp.sJ+lp.ownTo,M=cor.S.M;
      if (s1-s0<6 || s1-s0>70) continue;
      for (const side of ['F','B']) for (const k of [2,3]) {
        const T='T'+k;
        const a=M.at(s0),b=M.at(s1);if (!(a[side][T]>0) || !(b[side][T]>0)) continue;
        const u0=boundariesAt(a,side)[k],u1=boundariesAt(b,side)[k];
        if (Math.abs(u0-u1)>0.6) continue;
        let on=0,offv=0,n=0;
        for (let s=s0+1;s<s1-1;s+=0.25) {
          const f=(s-s0)/(s1-s0),u=u0+(u1-u0)*f,P=cor.A.off(s,u),Q=cor.A.off(s,u-1.0),R=cor.A.off(s,u+1.0);
          on+=ev.paint(P[0],P[1]);offv+=(ev.paint(Q[0],Q[1])+ev.paint(R[0],R[1]))/2;n++;
        }
        // reference: the same lane line upstream of the junction (dashed, ~25% duty): dots (~25% duty) read about as strong
        let rOn=0,rOff=0,rn=0;const ref=side==='F'?[s0-40,s0-5]:[s1+5,s1+40];
        for (let s=ref[0];s<ref[1];s+=0.25) {const u=boundariesAt(M.at(s),side)[k],P=cor.A.off(s,u),Q=cor.A.off(s,u-1.0),R=cor.A.off(s,u+1.0);rOn+=ev.paint(P[0],P[1]);rOff+=(ev.paint(Q[0],Q[1])+ev.paint(R[0],R[1]))/2;rn++;}
        const rc=rn?(rOn-rOff)/rn:0;
        const c=n&&rc>=0.12?((on-offv)/n)/rc:0;
        (plan.log||[]).push(`dotext ${jn.id.slice(0,40)} ${cor.id.split('#')[0]} ${side}${k} s ${s0.toFixed(0)}-${s1.toFixed(0)} u ${u0.toFixed(2)}/${u1.toFixed(2)} contrast/ref ${c.toFixed(2)} (ref ${rc.toFixed(3)})`);
        if (c<DOTEXT_MIN) continue;
        const lw=PARAM.lineWidth.def,dot=PARAM.dotLen.def,gap=PARAM.dotGap.def;
        for (let s=s0+gap/2;s+dot<=s1;s+=dot+gap) {
          const f0=(s-s0)/(s1-s0),f1=(s+dot-s0)/(s1-s0),ua=u0+(u1-u0)*f0,ub=u0+(u1-u0)*f1;
          white.push([[cor.A.off(s,ua-lw/2),cor.A.off(s+dot,ub-lw/2),cor.A.off(s+dot,ub+lw/2),cor.A.off(s,ua+lw/2)]]);
        }
      }
    }
    for (const f of jn.fill) pave.push(f);
    // channelised corners: slip ribbon + constructed corner island (rounded with the standard nose radius)
    for (const c of jn.corners) if (c.island) {
      const q=c.slip,side=islandSide(q);
      const rib=q.designed?designedRibbon(q,side):slipRibbon(q,side);pave.push([rib]);slipRibs.push([rib]);
      const r=PARAM.islandNoseR.def;
      const I=offsetShape(offsetShape([[c.island.ring]],-r),r);
      if (shapeArea(I)<PARAM.islandMinArea.min) {c.islandKind='none';continue;}
      pave.push(...offsetShape(I,1.0));
      c.islandKind=islandKind(ev,I);
      slipRibs.push(...I);
      if (c.islandKind==='raised') {islC.push(...I);const In=offsetShape(I,-CURB);isl.push(...In);cornerIsl.push(...In);}
      else white.push(...difference(I,offsetShape(I,-0.2)));   // painted island: white outline (MUTCD 3B.23)
      c.islandPoly=I;
      // edge lines along the island faces (MUTCD 3B.23 / 3B.07): solid white on each leg's through edge, from the
      // crosswalk (or the crossing kerb line) out to the island tail
      if (q.designed) for (const [L,E,dA,dT] of [[q.fromLeg,q.LA,q.island.da,q.island.tailA],[q.toLeg,q.LB,q.island.db,q.island.tailB]]) {
        const d0=Math.max(dA,L.xw?L.xw[1]:(L.dk??0)),d1=dT,lw=PARAM.lineWidth.def;
        if (d1-d0<3) continue;
        const Lp=[],Rp=[];
        for (let d=d0;d<=d1+1e-6;d+=0.5) {const e=E.edge(d),s=L.sJ+L.dir*d;Lp.push(L.cor.A.off(s,e.u4-lw/2));Rp.push(L.cor.A.off(s,e.u4+lw/2));}
        white.push([Lp.concat(Rp.reverse())]);
      }
    }
  }
  const tA3=performance.now();
  for (const cor of plan.corridors) {
    let s0=cor.S.rows[0].s,s1=cor.S.rows[cor.S.rows.length-1].s;
    if (KB) {   // bodies and lines only over the stretch within 40 m of the keep box (a ribbon is local in s)
      let a=Infinity,b=-Infinity;for (const r of cor.S.rows) if (dBox(cor.A.at(r.s))<40) {if (r.s<a) a=r.s;if (r.s>b) b=r.s;}
      if (!(b>a)) continue;
      s0=Math.max(s0,a-1);s1=Math.min(s1,b+1);
    }
    // junction-owned intervals of this corridor: from the junction centre out to each of its legs' throats
    const skip=[];
    for (const jn of jns) {
      if (!jn.core) continue;
      const ls=jn.legs.filter(l=>l.cor===cor);if (!ls.length) continue;
      const sJ=ls[0].sJ,fw=ls.find(l=>l.dir>0),bw=ls.find(l=>l.dir<0);
      skip.push([bw?sJ-bw.throat:sJ,fw?sJ+fw.throat:sJ]);
    }
    // raised medians end at their noses: beyond the crosswalk (or the crossing kerb line) by the standard setback
    const islSkip=[];
    for (const jn of jns) {
      const ls=jn.legs.filter(l=>l.cor===cor);if (!ls.length) continue;
      const nd=l=>(l.xw?l.xw[1]:l.dk??l.throat)+PARAM.medianNoseSetback.def;
      const sJ=ls[0].sJ,fw=ls.find(l=>l.dir>0),bw=ls.find(l=>l.dir<0);
      islSkip.push([bw?sJ-nd(bw):sJ,fw?sJ+nd(fw):sJ]);
    }
    for (const o of cor.openings||[]) islSkip.push(o);   // median openings: no island
    const sf=corridorSurfaces(cor,cor.S,s0,s1,skip,islSkip);
    pave.push(...sf.street);isl.push(...sf.island);islC.push(...sf.islandCurb);
    // cul-de-sac bulb (turnaround) at a dead end: one circle of outer radius 30-60 ft (AASHTO local-road turnarounds),
    // centre on or near the axis beyond the end; radius and centre chosen by overlap with the LiDAR carriageway, kept only
    // if it explains the pavement better than the plain stub; joined to the road kerbs by a G1 fillet (closing, 6 m)
    for (const end of [0,1]) if (ev && !opt.tags) {   // tags mode (no evidence): no bulb to choose
      const sE=end?cor.A.len:0;if (sE<s0-1 || sE>s1+1) continue;
      if ((cor.junctions||[]).some(j=>Math.abs(j.s-sE)<25)) continue;
      const [ex,ez,tx0,tz0]=cor.A.at(sE),tv=end?1:-1,tx=tx0*tv,tz=tz0*tv;if (!ev.inside(ex,ez)) continue;
      const sec=cor.S.M.at(sE),uF=boundariesAt(sec,'F')[6],uB=boundariesAt(sec,'B')[6];
      const tc=Object.values(plan.osm?.nodes||{}).some(n=>/turning_(circle|loop)/.test(n.t?.highway||'') && hyp(n.p[0]-ex,n.p[1]-ez)<25);
      const cells=[];
      for (let x=ex-30;x<=ex+30;x+=0.5) for (let z=ez-30;z<=ez+30;z+=0.5) {
        if (!ev.inside(x,z)) continue;
        const a=(x-ex)*tx+(z-ez)*tz;if (a<-25) continue;
        const [sp,up]=cor.A.project([x,z]),rib=(sp-sE)*tv<=0 && (sp-sE)*tv>=-25 && up>=uB && up<=uF;
        cells.push([x,z,rib,ev.v('carr',x,z)>=0.5]);
      }
      const iou=f=>{let i=0,u=0;for (const c of cells) {const m=c[2]||f(c[0],c[1]);if (m && c[3]) i++;if (m || c[3]) u++;}return u?i/u:0;};
      const base=iou(()=>false);let best=null;
      for (let R=PARAM.bulbRadius.min;R<=PARAM.bulbRadius.max+1e-6;R+=PARAM.bulbRadius.step) for (let c=Math.ceil(3-R);c<=R;c+=1) for (const e of [-3,-1.5,0,1.5,3]) {
        const cx=ex+tx*c-tz*e,cz=ez+tz*c+tx*e,R2=R*R;
        const v=iou((x,z)=>(x-cx)**2+(z-cz)**2<=R2);
        if (!best || v>best.v) best={v,R,c,e,cx,cz};
      }
      (plan.log||[]).push(`bulb ${cor.id.split('#')[0]} end ${end} osm-turning ${tc} stub IoU ${base.toFixed(2)} best R ${best?.R.toFixed(1)} c ${best?.c} e ${best?.e} IoU ${best?.v.toFixed(2)}`);
      if (!best || best.v<base+(tc?0.03:0.10)) continue;
      const disc=[];for (let k=0;k<72;k++) {const t=k/72*2*Math.PI;disc.push([best.cx+best.R*Math.cos(t),best.cz+best.R*Math.sin(t)]);}
      const L=[],Rr=[];for (let d=-25;d<=0;d+=0.5) {const sq=sE+tv*d,m=cor.S.M.at(sq);L.push(cor.A.off(sq,boundariesAt(m,'B')[6]));Rr.push(cor.A.off(sq,boundariesAt(m,'F')[6]));}
      const loc=union([[disc],[L.concat(Rr.reverse())]]);
      pave.push(...offsetShape(offsetShape(loc,PARAM.bulbFillet.def),-PARAM.bulbFillet.def));
    }
    // longitudinal lines: cut inside junctions (inbound lines end at the stop bar, outbound at the crosswalk)
    const cutIv=(cuts.get(cor.id)||[]).map(({iv,leg})=>{
      const bar=leg.bar;   // inbound side stops at the bar; keep it simple: cut to the bar on both sides
      return leg.dir>0?[iv[0],leg.sJ+Math.max(bar,iv[1]-leg.sJ)]:[leg.sJ-Math.max(bar,leg.sJ-iv[0]),iv[1]];
    });
    const runs=corridorLines(cor,cor.S,s0,s1);
    // broken-line cycle per corridor (MUTCD 3A.06: 40 ft national default; 50 ft must win by 10 %), phase per run;
    // a run that does not show the pattern takes the phase of the corridor's most confident run, else 0
    const fits=runs.filter(r=>r.kind==='dash').map(r=>({r,a:dashPhase(ev,cor.A,r,[12.19]),b:dashPhase(ev,cor.A,r,[15.24])}));
    const tot=k=>fits.reduce((t,f)=>t+(f[k].score>=f[k].need?f[k].score*f[k].n:0),0);
    const K=tot('b')>1.1*tot('a')?'b':'a',cyc=K==='b'?15.24:12.19;
    const conf=fits.filter(f=>f[K].score>=f[K].need).sort((x,y)=>y[K].score*y[K].n-x[K].score*x[K].n);
    const pooled=conf.length?conf[0][K].phase:0;
    cor.dashCycle=cyc;
    // solid lane lines on a signal / stop approach (MnDOT practice; MUTCD 3B.04 option): length from paint coverage
    const solidIv=r=>{
      const out=[];
      for (const {leg} of (cuts.get(cor.id)||[])) {
        const inboundF=leg.dir<0;if ((r.side==='F')!==inboundF) continue;
        if (!(leg.jn?.control==='signal' || leg.jn?.control==='stop')) continue;
        const a=leg.sJ+leg.dir*leg.bar;let L=0;
        for (const cand of [15.24,30.48,45.72,60.96]) {if (coverage(ev,cor.A,r,a,a+leg.dir*cand)>=0.75) L=cand;else break;}
        if (L>0) out.push([Math.min(a,a+leg.dir*L),Math.max(a,a+leg.dir*L)]);
      }
      return out;
    };
    for (const r of runs) {
      let dash=null,solid=[];
      if (r.kind==='dash') {
        const f=fits.find(q=>q.r===r)[K],ph=f.score>=f.need?f.phase:pooled;
        dash=[ph,cyc,3.05];r.phase={...f,used:ph,pooled:!(f.score>=f.need)};
        solid=solidIv(r);
      }
      const polys=linePolys(cor.A,r.pts,r.width,dash,cutIv,solid);
      (r.colour==='Y'?yellow:white).push(...polys);
      lineRuns.push({...r,n:polys.length});
    }
  }
  const tA3b=performance.now();
  // transverse marks: stop bars across the inbound lanes, crosswalks across the leg
  for (const t of trans) {
    const {leg}=t,A=leg.cor.A,dir=leg.dir;
    const at=d=>leg.S.M.at(leg.sJ+dir*d);
    // inbound side: travelling toward the junction. dir +1 (leg along +s): inbound travels -s = B side (u<0)
    const inboundF=dir<0;
    if (leg.cls!=='residential' || t.jn.control!=='none') {
      // stop line station (MUTCD 3B.16): >= 4 ft before the crosswalk, or 4-30 ft from the intersected travelled way;
      // within that legal range the transverse paint across the inbound lanes picks it (0.25 m steps), else the minimum
      if (ev && ev.tier!=='none') {   // (no evidence: the search can only return the minimum)
        const lo=t.bar,hi=t.marked?t.bar+3:t.bar+PARAM.stopBarSetback.max-PARAM.stopBarSetback.min;
        let bd=null,bv=0;
        for (let d=lo;d<=hi;d+=0.25) {
          const sec=at(d),b=inboundF?bnd(sec,'F'):bnd(sec,'B'),u0=Math.min(b[0],b[5]),u1=Math.max(b[0],b[5]);
          let v=0,n=0;
          for (let u=u0+0.3;u<=u1-0.3;u+=0.5) {let m=0;for (const a of [0,0.2,0.4]) {const [x,z]=A.off(leg.sJ+dir*(d+a),u);m=Math.max(m,ev.paint(x,z));}v+=m;n++;}
          v=n?v/n:0;if (v>bv) {bv=v;bd=d;}
        }
        if (bd!=null && bv>0.45) t.bar=bd;
      }
      const sec=at(t.bar),b=inboundF?bnd(sec,'F'):bnd(sec,'B');
      const u0=b[0],u1=b[5];
      const s=leg.sJ+dir*(t.bar+0.225);
      white.push([band(A,s,Math.min(u0,u1),Math.max(u0,u1),0.45)]);
      {const su=leg.sJ+dir*(t.bar+0.45);stops.push([A.off(su,Math.min(u0,u1)),A.off(su,Math.max(u0,u1))]);}
    }
    // lane-use arrows (MUTCD 3B.20; SHSM 8 ft urban arrow): in each inbound turn bay, and in through lanes only on
    // strong evidence. The station is the Y1 arrow-channel maximum along the lane centre over the storage, else the
    // standard spot 7.6 m behind the stop bar.
    if (ev && (leg.cls!=='residential' || t.jn.control!=='none')) {
      const blind=ev.tier==='none';   // no evidence: turn bays take the standard spot, through lanes none
      const side=inboundF?'F':'B',sg=side==='F'?1:-1;
      const lanes=[['L',0,1,'left'],['T1',1,2,'thru'],['T2',2,3,'thru'],['R',4,5,'right']];
      const dual=leg.cor.pieces[at(t.bar+3).piece]?.[side]?.l===2;
      if (dual) lanes.splice(0,1,['L',0,0.5,'left'],['L',0.5,1,'left']);
      if (leg.cor.pieces[at(t.bar+3).piece]?.[side]?.r===2) lanes.splice(lanes.length-1,1,['R',4,4.5,'right'],['R',4.5,5,'right']);
      for (const [k,i0,i1,kind] of lanes) {
        const sec0=at(t.bar+3);
        if (ENV.K1ARROW) (plan.log||[]).push(`arrow ${leg.cor.id.split('#')[0]} ${side}${k} bar ${t.bar.toFixed(1)} w@bar+3 ${sec0[side][k].toFixed(2)} w@bar+12 ${at(t.bar+12)[side][k].toFixed(2)} w@bar+30 ${at(t.bar+30)[side][k].toFixed(2)}`);
        if (sec0[side][k]<2.5) continue;
        let best=null,bv=0;
        if (!blind) for (let d=t.bar+4;d<=t.bar+45;d+=0.5) {
          const sec=at(d);if (sec[side][k]<2.5 || sec.changing.has(`${side}.${k}`)) break;
          const b=bnd(sec,side),bi=i=>i%1?(b[Math.floor(i)]+b[Math.ceil(i)])/2:b[i],u=(bi(i0)+bi(i1))/2;
          // symbol evidence in the lane centre: Y1 arrow channel, else lane-centre paint averaged over an arrow length
          // (inside a lane only symbols are painted), max-pooled +-0.3 m across
          let v=0;
          for (let a=-1.0;a<=1.0;a+=0.5) {
            let m=0;for (const du of [-0.3,0,0.3]) {const [x,z]=A.off(leg.sJ+dir*(d+a),u+du);m=Math.max(m,Math.max(ev.v('y1a',x,z),ev.paint(x,z)));}
            v+=m/5;
          }
          if (v>bv) {bv=v;best={d,u};}
        }
        const need=kind==='thru'?0.55:0.4;
        let pos=best && bv>=need?best:null;
        if (!pos && kind!=='thru') {const d=t.bar+7.6,sec=at(d),b=bnd(sec,side);if (sec[side][k]>=2.5) pos={d,u:(b[i0]+b[i1])/2};}
        if (!pos) continue;
        // travel direction along s: inbound F travels +s; turn side in u: left = toward the separator (-sg), right = +sg
        const tv=inboundF?1:-1,turn=kind==='left'?-sg:kind==='right'?sg:0;
        white.push(...arrowPolys(A,leg.sJ+dir*pos.d,pos.u,tv,turn));
      }
    }
    if (t.marked) {
      const secA=at((t.x0+t.x1)/2),uL=bnd(secA,'B')[6],uR=bnd(secA,'F')[6];
      const sm=leg.sJ+dir*(t.x0+t.x1)/2,cw=t.x1-t.x0;
      // continental bars 0.6 m wide, 0.6 m gaps, parallel to traffic, centred on the leg (MUTCD 3B.18)
      const bw=0.6,gp=0.6,span=uR-uL,n=Math.floor((span-0.3+gp)/(bw+gp)),used=n*bw+(n-1)*gp,st=uL+(span-used)/2;
      // straight between the landings (Sol r4: on a bending axis, bars laid along it fanned out): every bar is a
      // rectangle in the leg's frame at the crossing's centre station
      const [cx,cz,tx,tz]=A.at(sm),h=cw/2,pt=(u,v)=>[cx-tz*u+tx*v,cz+tx*u+tz*v];
      for (let k=0;k<n;k++) {
        const a=st+k*(bw+gp);
        legXw.push([[pt(a,-h),pt(a+bw,-h),pt(a+bw,h),pt(a,h)]]);
      }
    }
  }
  const tM1=performance.now();
  // a leg's crosswalk ends at the corner island (its refuge landing): never across a slip throat (MUTCD 3B.18;
  // the slip roadway has its own crosswalk below)
  // (only bars near a slip ribbon go through the cut; all paint is unioned below anyway)
  if (legXw.length && slipRibs.length) {
    const rb=slipRibs.map(polyBox),hit=b=>rb.some(r=>b[0]<=r[2] && b[2]>=r[0] && b[1]<=r[3] && b[3]>=r[1]);
    const near=[];for (const p of legXw) (hit(polyBox(p))?near:white).push(p);
    if (near.length) white.push(...difference(union(near),union(slipRibs)));
  } else white.push(...legXw);
  const tM2=performance.now();
  // railroad crossing approach (MUTCD 8B.27 with 3B.02): on a two-way street with no centre line, a short double yellow
  // no-passing lead-in on each approach, from just outside the crossing to 30 m back. The crossing's own stop lines and
  // RXR legend are the game's (ground/index.js paintCrossings, laid on the kit's surface).
  for (const n of Object.values(plan.osm?.nodes||{})) {
    if (n.t.railway!=='level_crossing' || (KB && dBox(n.p)>60)) continue;
    for (const cor of plan.corridors) {
      const [s,,d]=cor.A.project(n.p);if (d>3 || s<0 || s>cor.A.len) continue;
      const rows=cor.S.rows,row=q=>{let lo=0,hi=rows.length-1;while (hi-lo>1) {const m=(lo+hi)>>1;if (rows[m].s<q) lo=m;else hi=m;}return Math.abs(rows[lo].s-q)<Math.abs(rows[hi].s-q)?rows[lo]:rows[hi];};
      for (const sg of [-1,1]) {
        const a0=s+sg*3.5,a1=s+sg*30,r=row((a0+a1)/2),sec=r.sec;
        if (sec.kind!=='N' || !(sec.F?.T1>2) || !(sec.B?.T1>2) || Math.min(a0,a1)<0 || Math.max(a0,a1)>cor.A.len) continue;
        const uc=(sec.xF+sec.xB)/2,lw=PARAM.lineWidth.def;
        for (const o of [-0.15,0.15]) yellow.push([bandAlong(cor.A,Math.min(a0,a1),Math.max(a0,a1),uc+o-lw/2,uc+o+lw/2)]);
      }
    }
  }
  // crosswalks across slip roadways where a mapped marked crossing way cuts the slip axis
  for (const q of plan.slips||[]) {
    const qp=[];for (let t=0;t<=q.A.len;t+=0.5) qp.push(q.A.at(t));
    const qb=polyBox([qp]);
    for (const w of plan.osm?.cross||[]) {
      if (w.t.crossing==='unmarked' || w.t['crossing:markings']==='no') continue;
      const wb=polyBox([w.pts]);if (wb[0]>qb[2] || wb[2]<qb[0] || wb[1]>qb[3] || wb[3]<qb[1]) continue;
      let hit=null;
      for (let i=0;i+1<w.pts.length && !hit;i++) for (let t=0;t+0.5<=q.A.len && !hit;t+=0.5) {
        const X=segX(q.A.at(t),q.A.at(t+0.5),w.pts[i],w.pts[i+1]);if (X) hit=t+0.5*X[0];
      }
      if (hit==null) continue;
      const cw=PARAM.crosswalkWidth.def,g=PARAM.gutter.def,u0=q.shift-q.w/2-g,u1=q.shift+q.w/2+g;
      const bw=0.6,gp=0.6,span=u1-u0,n=Math.floor((span-0.3+gp)/(bw+gp)),used=n*bw+(n-1)*gp,st=u0+(span-used)/2;
      for (let k=0;k<n;k++) white.push([bandAlong(q.A,hit-cw/2,hit+cw/2,st+k*(bw+gp),st+k*(bw+gp)+bw)]);
    }
  }
  const tA4=performance.now();if (ENV.K1TIME) console.log('area ms: sample',(tA1-tA0).toFixed(0),'junctions',(tA2-tA1).toFixed(0),'legs',(tA3-tA2).toFixed(0),'corridors',(tA3b-tA3).toFixed(0),'marks',(tA4-tA3b).toFixed(0),'[trans',(tM1-tA3b).toFixed(0),'xwcut',(tM2-tM1).toFixed(0),'slipxw',(tA4-tM2).toFixed(0)+']');
  // surfaces
  const T=[performance.now()],tk=()=>T.push(performance.now());
  let P=intersection(union(pave.filter(touches)),box);tk();
  const IC=intersection(union(islC.filter(touches)),box),I=intersection(union(isl.filter(touches)),box);tk();
  const street=difference(P,IC);tk();
  // runtime (tags): the game draws its own gutters and curbs from the street's outline; only the street is needed
  const inner=opt.tags?null:offsetShape(P,-GUT);tk();
  const gutter=opt.tags?[]:difference(difference(P,inner),IC);tk();
  const curb=opt.tags?[]:union([...difference(offsetShape(P,CURB),P),...difference(IC,I)]);tk();
  const W=union(white.filter(touches)),Y=union(yellow.filter(touches));tk();
  // paint only on the street (never on islands or curbs): a defined boundary, not an evidence clip
  const Wc=intersection(W,street),Yc=intersection(Y,street);tk();
  if (ENV.K1TIME) console.log('compose ms',T.slice(1).map((t,i)=>(t-T[i]).toFixed(0)).join(' '),'pave',pave.length,'white',white.length);
  // lane centres from the same sections the paint comes from (traffic drives them): F lanes travel +s, B lanes -s;
  // L the left-turn bay, T1..T3 through lanes from the centre out, R the right-turn bay (2.4 m wide or more)
  const lanes=[];
  if (opt.lanes) for (const cor of plan.corridors) {
    const A=cor.A,rows=cor.S.rows;
    for (const [side,sg] of [['F',1],['B',-1]]) for (let k=1;k<=5;k++) {
      let run=[],last=-Infinity;
      const flush=()=>{if (run.length>=2) lanes.push({cor:cor.id,k:['L','T1','T2','T3','R'][k-1],pts:sg>0?run:run.reverse()});run=[];last=-Infinity;};
      for (let i=0;i<rows.length;i++) {
        const r=rows[i],b=side==='F'?r.bF:r.bB,w=(b[k]-b[k-1])*sg;
        if (w<2.4) {flush();continue;}
        if (r.s-last>=2 || i===rows.length-1 || (side==='F'?rows[i+1].bF:rows[i+1].bB)[k]*sg-(side==='F'?rows[i+1].bF:rows[i+1].bB)[k-1]*sg<2.4) {run.push(A.off(r.s,(b[k-1]+b[k])/2));last=r.s;}
      }
      flush();
    }
  }
  return {codes:{20:opt.tags?street:difference(street,gutter),21:gutter,22:curb,30:I,100:Wc,101:Yc},jns,lineRuns,zone:offsetShape(P,CURB+0.05),street,lanes,stops,cornerIsl,_Y:ENV.K1DBG?{Y,yellow}:null};
}

/** Lane-use arrow (SHSM 8 ft urban size): shaft 0.25 m wide, 1.7 m long, head 0.9 m wide 0.75 m long; a turn arrow
 *  bends its head 45 deg toward the turn side. Centre at (s,u); tv = travel sign along s; turn = -1/0/+1 in u. */
function arrowPolys(A,s,u,tv,turn) {
  const P=(a,b)=>A.off(s+tv*a,u+b);
  const sh=[P(-1.2,-0.125),P(0.5,-0.125),P(0.5,0.125),P(-1.2,0.125)];
  let head;
  if (!turn) head=[P(0.5,-0.45),P(1.25,0),P(0.5,0.45)];
  else {
    const c=Math.SQRT1_2,dir=[c,turn*c],nrm=[-turn*c,c];   // head axis rotated 45 deg toward the turn side
    const base=[0.45,turn*0.05],q=(al,lat)=>P(base[0]+dir[0]*al+nrm[0]*lat,base[1]+dir[1]*al+nrm[1]*lat);
    head=[q(0,-0.45),q(0.75,0),q(0,0.45)];
  }
  return [[sh],[head]];
}
/** Raised vs painted corner island from evidence: mostly unpaved or LiDAR island -> raised; paved -> painted. */
function islandKind(ev,I) {
  if (!ev) return 'raised';
  const ring=I[0]?.[0];if (!ring) return 'raised';
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  let n=0,paved=0;
  for (let x=x0;x<=x1;x+=0.75) for (let z=z0;z<=z1;z+=0.75) {
    if (!inRing(ring,x,z)) continue;n++;
    if (ev.v('carr',x,z)>=0.5 && ev.v('isl',x,z)<0.5) paved++;
  }
  return n && paved/n>0.7?'painted':'raised';
}
function polyBox(p) {let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for (const q of p[0]) {if (q[0]<x0) x0=q[0];if (q[0]>x1) x1=q[0];if (q[1]<z0) z0=q[1];if (q[1]>z1) z1=q[1];}return [x0,z0,x1,z1];}
function inRing(r,x,z) {let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;}
/** Fraction of [a,b] (stations) along a line run where paint is lit (> half the run's robust max). */
function coverage(ev,A,run,a,b) {
  if (!ev) return 0;
  const lo=Math.min(a,b),hi=Math.max(a,b),P=run.pts;
  if (lo<P[0][0] || hi>P[P.length-1][0]) return 0;
  const uAt=s=>{let i=1;while (i<P.length-1 && P[i][0]<s) i++;const p=P[i-1],q=P[i];const f=(s-p[0])/((q[0]-p[0])||1);return p[1]+(q[1]-p[1])*Math.max(0,Math.min(1,f));};
  const v=s=>{let m=0;for (const du of [-0.15,0,0.15]) {const [x,z]=A.off(s,uAt(s)+du);m=Math.max(m,ev.paint(x,z));}return m;};
  if (!run.__mx) {const all=[];for (let s=P[0][0];s<=P[P.length-1][0];s+=1) all.push(v(s));all.sort((x,y)=>x-y);run.__mx=all[Math.floor(all.length*0.95)]||0;}
  let n=0,lit=0;for (let s=lo;s<=hi;s+=0.5) {n++;if (v(s)>0.5*run.__mx) lit++;}
  return n?lit/n:0;
}
function bnd(sec,side) {const sg=side==='F'?1:-1,S=sec[side];let u=side==='F'?sec.xF:sec.xB;const b=[u];for (const k of ['L','T1','T2','T3','R','O']) {u+=sg*S[k];b.push(u);}return b;}
function band(A,s,u0,u1,w) {const L=[],R=[];for (let i=0;i<=8;i++) {const u=u0+(u1-u0)*i/8;L.push(A.off(s-w/2,u));R.push(A.off(s+w/2,u));}return L.concat(R.reverse());}
function bandAlong(A,s0,s1,u0,u1) {const L=[],R=[];for (let i=0;i<=6;i++) {const s=s0+(s1-s0)*i/6;L.push(A.off(s,u0));R.push(A.off(s,u1));}return L.concat(R.reverse());}

/** OSM: a marked crossing node within the leg's first 25 m, or a crossing footway across it. */
/** Marked crossing on a leg: distance from the junction centre to the crosswalk centre, or null.
 *  1) a mapped crossing WAY (footway=crossing, not unmarked) that cuts the leg axis 2-30 m out gives the station;
 *  2) else a marked crossing NODE on the leg axis (|u| < half the carriageway) marks the leg, at the standard spot. */
/** Crosswalk read from the LiDAR paint at a signalised leg with no mapped crossing (MUTCD 3B.18: optional at signals,
 *  so evidence decides): a standard-width band just outside the crossing kerb line whose paint is clearly above the
 *  same leg's pavement 10-25 m out. Returns {d, src:'paint'} (centre distance) or null. */
function paintedCrossing(ev,leg,dk,plan) {
  if (!ev) return null;
  const A=leg.cor.A,M=leg.S.M,cw=PARAM.crosswalkWidth.def;
  const band=(d0,d1)=>{let t=0,n=0;for (let d=d0;d<=d1;d+=0.3) {const s=leg.sJ+leg.dir*d,m=M.at(s),lo=boundariesAt(m,'B')[4],hi=boundariesAt(m,'F')[4];
    for (let u=lo+0.3;u<=hi-0.3;u+=0.3) {const P=A.off(s,u);if (!ev.inside(P[0],P[1])) continue;t+=ev.paint(P[0],P[1]);n++;}}return n>20?t/n:null;};
  const ref=band(dk+10,dk+25);if (ref==null) return null;
  let best=null;
  for (let x0=dk+0.3;x0<=dk+6;x0+=0.3) {const v=band(x0,x0+cw);if (v!=null && (!best || v>best.v)) best={v,x0};}
  const c=best?best.v-ref:0;
  (plan.log||[]).push(`xw-paint ${leg.cor.id.split('#')[0]} dir ${leg.dir} dk ${dk.toFixed(1)} best ${best?.x0.toFixed(1)} band ${best?.v.toFixed(3)} ref ${ref.toFixed(3)} contrast ${c.toFixed(3)}`);
  return best && c>=XW_PAINT?{d:best.x0+cw/2,src:'paint'}:null;
}
function markedCrossing(plan,jn,leg) {
  const osm=plan.osm||{},A=leg.cor.A,unmarked=t=>t.crossing==='unmarked' || t['crossing:markings']==='no';
  let best=null;
  const J=jn.J?.p??null;
  for (const w of osm.cross||[]) {
    if (unmarked(w.t)) continue;
    // only crossings near this junction can be on its leg (the leg is searched 2-30 m out)
    if (J) {w._bb ??= w.pts.reduce((b,q)=>[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])],[1e9,1e9,-1e9,-1e9]);
      if (w._bb[0]>J[0]+60 || w._bb[2]<J[0]-60 || w._bb[1]>J[1]+60 || w._bb[3]<J[1]-60) continue;}
    // the leg's axis 2-30 m out, sampled once per leg (the same points the search always used)
    if (!leg._xwAxis) {const P=[];for (let d=2;d<30.5;d+=0.5) P.push(A.at(leg.sJ+leg.dir*d));leg._xwAxis=P;}
    const LA=leg._xwAxis;
    for (let i=0;i+1<w.pts.length;i++) {
      const a=w.pts[i],b=w.pts[i+1];
      for (let k=0,d=2;d<30;d+=0.5,k++) {
        const p=LA[k],q=LA[k+1];
        const X=segX(p,q,a,b);
        if (X) {const dd=d+0.5*X[0];if (best==null || dd<best) best=dd;break;}
      }
    }
  }
  if (best!=null) return {d:best,src:'way'};
  osm._xn ??= Object.values(osm.nodes||{}).filter(n=>n.t.highway==='crossing' || n.t.crossing!=null);   // crossing nodes, once
  for (const n of osm._xn) {
    if (unmarked(n.t)) continue;
    const [s,u]=A.project(n.p);
    const dd=(s-leg.sJ)*leg.dir;
    if (dd>2 && dd<30 && Math.abs(u)<8) return {d:null,src:'node'};
  }
  return null;
}
function segX(p,q,a,b) {   // -> [t on pq, t on ab] or null
  const rx=q[0]-p[0],rz=q[1]-p[1],sx=b[0]-a[0],sz=b[1]-a[1],den=rx*sz-rz*sx;
  if (Math.abs(den)<1e-12) return null;
  const t=((a[0]-p[0])*sz-(a[1]-p[1])*sx)/den,u=((a[0]-p[0])*rz-(a[1]-p[1])*rx)/den;
  return t>=0 && t<=1 && u>=0 && u<=1?[t,u]:null;
}
