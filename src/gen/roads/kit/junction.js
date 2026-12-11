// Road kit: junction pieces. Legs are the corridors' approach sections at the junction; each corner is ONE kerb return:
// a circular arc of a standard radius (AASHTO 9.5) tangent to both legs' kerb lines, so pavement, gutter, curb and walk
// all turn the corner with G1 edges. The throat of a leg is the farther of its two tangent points: corridor paint stops
// there (or at its stop bar) and the junction owns everything inside. Crosswalks sit just outside the crossing road's
// kerb line (MUTCD 3B.18), stop bars 1.2 m or more upstream of the crosswalk (MUTCD 3B.16).
import {returnRadius,PARAM,snap,classOf} from './standards.js';
import {hyp,polyX,cumlen,along,project} from './geom.js';
import {cornerIsland,designSlip} from './slip.js';

/** Kerb line of a leg as a polyline from the junction outward, side = +1 right of outward travel, -1 left. */
function kerbLine(leg,side,len=70) {
  // the same samples for every caller (corners on both sides of a leg, cross-kerb tests): built once per leg and side
  const memo=(leg._kerb ??= {})[side];
  if (memo && memo.len>=len) return memo.len===len?memo.pts:memo.pts.filter(q=>q.d<=len);
  const pts=kerbLineRaw(leg,side,Math.max(len,70));(leg._kerb)[side]={len:Math.max(len,70),pts};
  return len>=70?pts:pts.filter(q=>q.d<=len);
}
function kerbLineRaw(leg,side,len) {
  const {cor,S,dir,sJ}=leg,pts=[];
  for (let d=-6;d<=len;d+=0.5) {
    const s=sJ+dir*d,sec=S.M.at(s);
    // right of outward travel: dir +1 -> F side (u>0); dir -1 -> B side (u<0)
    const useF=(side>0)===(dir>0);
    const b=useF?boundariesAt(sec,'F'):boundariesAt(sec,'B');
    pts.push({d,s,u:b[6],p:cor.A.off(s,b[6])});
  }
  return pts;
}
export function boundariesAt(sec,side) {
  const sg=side==='F'?1:-1,Sd=sec[side];let u=side==='F'?sec.xF:sec.xB;const b=[u];
  for (const k of ['L','T1','T2','T3','R','O']) {u+=sg*Sd[k];b.push(u);}
  return b;
}
/** Island edge of a leg: outer edge of its through lanes (bays and shoulders excluded) plus the island offset
 *  (AASHTO 9.6.2), as a polyline from the junction outward on the given side. */
function islandEdge(leg,side,len=170) {
  const {cor,S,dir,sJ}=leg,pts=[],off=PARAM.islandOffset.def;
  for (let d=0;d<=len;d+=0.5) {
    const s=sJ+dir*d,sec=S.M.at(s),useF=(side>0)===(dir>0);
    const b=useF?boundariesAt(sec,'F'):boundariesAt(sec,'B'),u=b[4]+Math.sign(b[4]||(useF?1:-1))*off;
    pts.push({d,s,u,p:cor.A.off(s,u)});
  }
  return pts;
}
/** Does slip end point e lie on leg L's ray (beyond the junction, within reach of its carriageway)? */
function onRay(L,e) {const [s,u]=L.cor.A.project(e);return (s-L.sJ)*L.dir>3 && Math.abs(u)<30;}

/** Offset a kerb line by r to the land side (away from the axis). */
function landOffset(leg,kl,r) {
  return kl.map(q=>{const u=q.u+Math.sign(q.u||1)*r;return {d:q.d,s:q.s,u,p:leg.cor.A.off(q.s,u)};});
}

/** Build the junction pieces. corridors: plan corridors with S (sampled model). Returns [{id, legs, corners, fill:[polys]}] */
export function buildJunctions(plan,corById,ev=null) {
  const out=[];
  for (const J of plan.junctions) {
    const legs=[];
    for (const cid of J.corridors) {
      const cor=corById.get(cid);if (!cor || !cor.S) continue;
      const sJ=cor.A.project(J.p)[0];
      for (const dir of [1,-1]) {
        const reach=dir>0?cor.A.len-sJ:sJ;
        if (reach<8) continue;
        const [x,z,tx,tz]=cor.A.at(sJ+dir*12);
        // the leg's class: the piece it leaves the junction on (its own ways' class), not the chain's highest class
        const sl=sJ+dir*12,pl=(cor.pieces ?? []).find(p=>sl>=p.s0 && sl<=p.s1);
        legs.push({cor,S:cor.S,dir,sJ,ang:Math.atan2(z-J.p[1],x-J.p[0]),cls:pl?.cls ?? cor.cls});
      }
    }
    if (legs.length<2) continue;
    // a straight-through pair of legs of one corridor with nothing else is not a junction
    if (legs.length===2 && legs[0].cor===legs[1].cor) continue;
    legs.sort((a,b)=>a.ang-b.ang);
    const corners=[],fill=[];
    for (let i=0;i<legs.length;i++) {
      const a=legs[i],b=legs[(i+1)%legs.length];
      if (a.cor===b.cor && legs.length>2) {/* same corridor both sides: still a corner (e.g. T opposite side) */}
      // which kerb of a faces b: the one whose point at 15 m is nearer b's axis point at 15 m
      const pb=b.cor.A.at(b.sJ+b.dir*15),pa=a.cor.A.at(a.sJ+a.dir*15);
      const ka=[kerbLine(a,1),kerbLine(a,-1)],kb=[kerbLine(b,1),kerbLine(b,-1)];
      const near=(K,p)=>{const q=K.find(t=>t.d>=15)||K[K.length-1];return hyp(q.p[0]-p[0],q.p[1]-p[1]);};
      let sa=near(ka[0],pb)<near(ka[1],pb)?1:-1,sb=near(kb[0],pa)<near(kb[1],pa)?1:-1;
      // the two legs of one corridor through the junction: both kerbs are equally near (the nearness test is a tie that a
      // window's rounding decides). The facing kerb is the one in the sector between the legs (legs run by angle, so the
      // sector is anticlockwise of a and clockwise of b)
      const straight=a.cor===b.cor && a.dir!==b.dir;
      if (straight) {
        const cr=(L,K)=>{const q=(K.find(t=>t.d>=15)||K[K.length-1]).p,v=[pa,pb][L===a?0:1];
          return (v[0]-J.p[0])*(q[1]-J.p[1])-(v[1]-J.p[1])*(q[0]-J.p[0]);};
        sa=cr(a,ka[0])>0?1:-1;sb=cr(b,kb[0])<0?1:-1;
      }
      const KA=sa>0?ka[0]:ka[1],KB=sb>0?kb[0]:kb[1];
      // channelised corner: a slip of this junction runs from leg a's ray to leg b's ray (either way round)
      const slip=(plan.slips||[]).find(q=>q.Jid===J.id && (()=>{const e0=q.A.at(0),e1=q.A.at(q.A.len);
        return (onRay(a,e0) && onRay(b,e1)) || (onRay(b,e0) && onRay(a,e1));})());
      if (slip) {
        // designed slip piece: the from-leg's right-turn bay lane turns on one standard arc onto the to-leg
        const e0=slip.A.at(0),aFrom=onRay(a,e0);
        const legIn=(L,side)=>({A:L.cor.A,sJ:L.sJ,dir:L.dir,edge:d=>{const s=L.sJ+L.dir*d,useF=(side>0)===(L.dir>0);
          const bb=useF?boundariesAt(L.S.M.at(s),'F'):boundariesAt(L.S.M.at(s),'B');return {u4:bb[4],sgn:useF?1:-1};}});
        const LA=aFrom?legIn(a,sa):legIn(b,sb),LB=aFrom?legIn(b,sb):legIn(a,sa);
        const mph=classOf((aFrom?a:b).cls).mph||35;
        const D=plan.designSlips===false?null:designSlip(slip,LA,LB,ev,mph);
        if (D && D.island) {
          const I=D.island,isl={...I,da:aFrom?I.da:I.db,db:aFrom?I.db:I.da,tailA:aFrom?I.tailA:I.tailB,tailB:aFrom?I.tailB:I.tailA};
          D.from=slip.from;D.to=slip.to;D.fromLeg=aFrom?a:b;D.toLeg=aFrom?b:a;D.designed=true;
          (plan.log||[]).push(`slip-design ${slip.id} Rin ${D.Rin} f ${D.f} Ta ${D.dTa.toFixed(1)} Tb ${D.dTb.toFixed(1)} at ${D.Tb.map(v=>v.toFixed(0))} to ${D.toLeg.cor.id.split("#")[0]} dir ${D.toLeg.dir} acc ${D.acc} taper ${D.taper} island ${JSON.stringify(D.ev)}`);
          corners.push({a,b,R:0,KA,KB,slip:D,island:isl,arc:[isl.apex],ta:isl.apex,tb:isl.apex,da:isl.da,db:isl.db,apex:isl.apex});
          continue;
        }
        const isl=cornerIsland(slip,islandEdge(a,sa),islandEdge(b,sb));
        if (isl) {
          corners.push({a,b,R:0,KA,KB,slip,island:isl,arc:[isl.apex],ta:isl.apex,tb:isl.apex,da:isl.da,db:isl.db,apex:isl.apex});
          continue;
        }
      }
      const R=snap('returnRadius',returnRadius(a.cls,b.cls));
      const c=fillet(a,b,KA,KB,R);
      if (!c && straight) {
        // a kerb that runs straight through: no return, the kerb itself closes the corner (from 6 m out on each leg)
        const qa=(KA.find(t=>t.d>=6)||KA[KA.length-1]).p,qb=(KB.find(t=>t.d>=6)||KB[KB.length-1]).p;
        corners.push({a,b,R:0,KA,KB,arc:[qa,qb],ta:qa,tb:qb,da:6,db:6,apex:qa,straight:true});
        continue;
      }
      if (!c) continue;
      corners.push({a,b,R,KA,KB,...c});
      fill.push([c.ring]);
    }
    // throats: per leg the farthest tangent distance
    for (const L of legs) {
      L.throat=Math.max(6,...corners.flatMap(c=>[c.a===L?c.da:null,c.b===L?c.db:null]).filter(v=>v!=null));
    }
    // core: the junction owns the pavement inside its legs' throats. Walk the corners in order: kerb return arc, then
    // along the next leg's kerb out to its throat, across the throat, and back in along its other kerb to the next return.
    const core=[];
    if (corners.length===legs.length) {
      for (let i=0;i<corners.length;i++) {
        const c=corners[i],n=corners[(i+1)%corners.length],L=c.b;   // leg shared by corner i (as b) and i+1 (as a)
        core.push(...c.arc);
        if (n.a!==L) continue;
        const sideB=c.KB,sideA=n.KA;
        const out1=sideB.filter(q=>q.d>c.db && q.d<L.throat).map(q=>q.p);
        const tB=sideB.find(q=>q.d>=L.throat)||sideB[sideB.length-1];
        const tA=sideA.find(q=>q.d>=L.throat)||sideA[sideA.length-1];
        const in2=sideA.filter(q=>q.d>n.da && q.d<L.throat).map(q=>q.p).reverse();
        core.push(...out1,tB.p,tA.p,...in2);
      }
      if (core.length>=3) fill.push([core]);
    }
    out.push({id:J.id,J,legs,corners,fill,control:J.control,core:core.length>=3?core:null});
  }
  return out;
}

/** Fillet of radius R between kerb lines KA (leg a) and KB (leg b). Returns {ring, centre, ta, tb, da, db, apex}. */
function fillet(a,b,KA,KB,R) {
  const oa=landOffset(a,KA,R),ob=landOffset(b,KB,R);
  const x=polyX(oa.map(q=>q.p),ob.map(q=>q.p));
  if (!x) return null;
  const c=[x[4],x[5]];
  // tangent points: closest points on the kerb lines
  const pa=KA.map(q=>q.p),pb=KB.map(q=>q.p);
  const ca=cumlen(pa),cbb=cumlen(pb);
  const [sa]=project(pa,ca,c),[sb]=project(pb,cbb,c);
  const ta=along(pa,ca,sa),tb=along(pb,cbb,sb);
  const apexX=polyX(pa,pb);
  if (!apexX) return null;
  const apex=[apexX[4],apexX[5]];
  // arc from ta to tb on the side facing the apex
  const a0=Math.atan2(ta[1]-c[1],ta[0]-c[0]),a1=Math.atan2(tb[1]-c[1],tb[0]-c[0]);
  let da=a1-a0;while (da>Math.PI) da-=2*Math.PI;while (da<-Math.PI) da+=2*Math.PI;
  const arc=[];const N=Math.max(6,Math.ceil(Math.abs(da)*R/0.4));
  for (let k=0;k<=N;k++) {const t=a0+da*k/N;arc.push([c[0]+R*Math.cos(t),c[1]+R*Math.sin(t)]);}
  // kerb portions from apex to the tangent points
  const segA=pa.filter((p,i)=>ca[i]>apexX[1] && ca[i]<sa),segB=pb.filter((p,i)=>cbb[i]>apexX[3] && cbb[i]<sb);
  const ring=[apex,...segA,[ta[0],ta[1]],...arc,[tb[0],tb[1]],...segB.reverse()];
  const dA=KA[Math.min(KA.length-1,Math.round(sa/0.5))]?.d ?? sa,dB=KB[Math.min(KB.length-1,Math.round(sb/0.5))]?.d ?? sb;
  return {ring,centre:c,ta,tb,da:interpD(KA,ca,sa),db:interpD(KB,cbb,sb),apex,arc};
}
function interpD(K,c,s) {let i=1;while (i<c.length-1 && c[i]<s) i++;const f=(s-c[i-1])/((c[i]-c[i-1])||1);return K[i-1].d+(K[i].d-K[i-1].d)*f;}

/** Distance along a leg from the junction to where the leg's axis meets the nearest other leg's kerb line. */
export function crossKerbDistance(jn,leg) {
  let best=Infinity;
  const ax=[];for (let d=0;d<=60;d+=0.5) ax.push(leg.cor.A.at(leg.sJ+leg.dir*d).slice(0,2));
  for (const o of jn.legs) {
    if (o.cor===leg.cor) continue;
    for (const side of [1,-1]) {
      const K=((o._kl ??= {})[side] ??= kerbLine(o,side,60).map(q=>q.p));
      const x=polyX(ax,K);
      if (x && x[1]<best) best=x[1];
    }
  }
  return Number.isFinite(best)?best:null;
}
export {kerbLine};
