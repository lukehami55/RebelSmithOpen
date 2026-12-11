// Road kit: swept paths of turning movements (AASHTO Green Book 2018, 2.1.3 design vehicles and their minimum turning
// paths). The through-lane gate (runtime.js islandGate) keeps islands off the kit's lanes; these envelopes do the same for
// a left turn through a junction and for a right turn on a channelised slip, so a median nose or corner island the
// design vehicle would run over is trimmed back the same way (AASHTO 9.10.3: median ends shaped to the control radius).
//
// Design vehicle: SU-30 where either road is a collector or above (AASHTO 2.1.1), P on local streets.
//   P:     width 2.13 m (7 ft), wheelbase 3.35 m (11 ft), centreline turning radius 6.4 m (21 ft),
//          minimum inside radius 4.4 m (14.4 ft), minimum design turning radius 7.3 m (24 ft)
//   SU-30: width 2.44 m (8 ft), wheelbase 6.1 m (20 ft), centreline turning radius 11.6 m (38 ft),
//          minimum inside radius 8.6 m (28.4 ft), minimum design turning radius 12.8 m (42 ft)
// A left turn runs on the template's centreline radius, tangent to the inbound left lane and the outbound lane next to the
// separator (MUTCD 2B.37 / AASHTO 9.9: turn from the left lane into the left lane). Its envelope widens from the vehicle's
// half width at the tangent points to the inside and outside template radii mid-turn (a smooth stand-in for the
// template's tracked path). A slip is tested along its own designed curve with the off-tracking of its radius.
import {boundariesAt} from './junction.js';

export const VEHICLES={
  P:{w:2.13,wb:3.35,ctr:6.4,rin:4.4,rout:7.3},
  SU:{w:2.44,wb:6.1,ctr:11.6,rin:8.6,rout:12.8},
};
const LOCAL=/^(residential|service|unclassified|living_street|track)$/;
export const vehicleFor=(...cls)=>cls.some(c=>c && !LOCAL.test(c))?VEHICLES.SU:VEHICLES.P;

const pieceAt=(cor,s)=>(cor.pieces ?? []).find(p=>s>=p.s0-1e-6 && s<=p.s1+1e-6);

/** Envelopes [[ring]] of the left turns of every junction and of every designed slip. */
export function turnSweeps(jns) {
  const out=[];
  for (const jn of jns ?? []) {
    const legs=jn.legs ?? [];
    for (const a of legs) for (const b of legs) {
      if (a===b || (a.cor===b.cor && a.dir!==b.dir)) continue;   // U-turn / straight through
      const env=leftTurn(a,b);
      if (env) out.push({kind:'left',ring:env,jn:jn.id});
    }
    for (const c of jn.corners ?? []) if (c.slip?.designed && c.islandKind && c.islandKind!=='none') {
      const env=slipSweep(c.slip,vehicleFor(c.a?.cls,c.b?.cls));
      if (env) out.push({kind:'slip',ring:env,jn:jn.id});
    }
  }
  if (globalThis.__k1sweeps) globalThis.__k1lastSweeps=out.map(q=>({...q}));
  return out;
}

function laneRay(L,inbound) {
  const s=L.sJ+L.dir*Math.max(6,L.throat ?? 6),pc=pieceAt(L.cor,s);
  const side=inbound?(L.dir>0?'B':'F'):(L.dir>0?'F':'B');
  if (!pc || !(pc[side]?.n>0)) return null;
  const sec=L.S.M.at(s),b=boundariesAt(sec,side);
  const u=inbound && sec[side].L>0.5?(b[0]+b[1])/2:(b[1]+b[2])/2;
  const A=L.cor.A,[,,tx,tz]=A.at(s),p=A.off(s,u),q=A.off(s,u+1),du=[q[0]-p[0],q[1]-p[1]];
  const sg=inbound?-L.dir:L.dir,dir=[sg*tx,sg*tz];
  // left of travel: F travels +s with its lanes at u > 0, so its left is -u; B travels -s, its left is +u
  const left=side==='F'?[-du[0],-du[1]]:[du[0],du[1]];
  return {p,dir,left};
}

function leftTurn(a,b) {
  const I=laneRay(a,true),O=laneRay(b,false);
  if (!I || !O) return null;
  if (I.dir[0]*O.dir[0]+I.dir[1]*O.dir[1]>0.95) return null;   // no turn
  if (O.dir[0]*I.left[0]+O.dir[1]*I.left[1]<0.3) return null;  // not to the left
  const V=vehicleFor(a.cls,b.cls),R=V.ctr;
  // centre: R to the left of both lane lines
  const p1=[I.p[0]+I.left[0]*R,I.p[1]+I.left[1]*R],p2=[O.p[0]+O.left[0]*R,O.p[1]+O.left[1]*R];
  const cr=(u,v)=>u[0]*v[1]-u[1]*v[0],den=cr(I.dir,O.dir);
  if (Math.abs(den)<0.1) return null;
  const t=cr([p2[0]-p1[0],p2[1]-p1[1]],O.dir)/den,C=[p1[0]+I.dir[0]*t,p1[1]+I.dir[1]*t];
  const T1=[C[0]-I.left[0]*R,C[1]-I.left[1]*R],T2=[C[0]-O.left[0]*R,C[1]-O.left[1]*R];
  // the arc must lie ahead of the inbound throat and before the outbound one (the turn happens in the junction)
  if ((T1[0]-I.p[0])*I.dir[0]+(T1[1]-I.p[1])*I.dir[1]<-2) return null;
  if ((O.p[0]-T2[0])*O.dir[0]+(O.p[1]-T2[1])*O.dir[1]<-2) return null;
  const a1=Math.atan2(T1[1]-C[1],T1[0]-C[0]);let d=Math.atan2(T2[1]-C[1],T2[0]-C[0])-a1;
  while (d>Math.PI) d-=2*Math.PI;while (d<-Math.PI) d+=2*Math.PI;
  return sector(C,a1,d,R,V,I,O);
}

/** The envelope: arc band from the vehicle's half width at the tangent points to the template radii mid-turn, plus the
 *  straight runs from each throat to its tangent point. */
function sector(C,a1,d,R,V,I,O) {
  const n=Math.max(8,Math.ceil(Math.abs(d)*R/0.5)),h=V.w/2,inner=[],outer=[];
  for (let k=0;k<=n;k++) {
    const f=k/n,g=Math.sin(Math.PI*f),th=a1+d*f;
    const ri=R-h-(R-h-V.rin)*g,ro=R+h+Math.max(0,V.rout-R-h)*g;
    inner.push([C[0]+ri*Math.cos(th),C[1]+ri*Math.sin(th)]);outer.push([C[0]+ro*Math.cos(th),C[1]+ro*Math.sin(th)]);
  }
  // straight runs: from the inbound lane point to the arc start, from the arc end to the outbound lane point
  const run=(P,dir,left,first)=>{const q=first?inner[0]:inner[n];return [[P[0]+left[0]*h,P[1]+left[1]*h],[P[0]-left[0]*h,P[1]-left[1]*h]];};
  const s0=run(I.p,I.dir,I.left,true),s1=run(O.p,O.dir,O.left,false);
  // ring: inbound right edge -> outer arc -> outbound right edge, outbound left edge -> inner arc back -> inbound left edge
  return [s0[1],...outer,s1[1],s1[0],...inner.slice().reverse(),s0[0]];
}

/** A designed slip (slip.js designSlip) swept by the design vehicle: its lane centreline, widened inward by the
 *  off-tracking of the local radius (R - sqrt(R^2 - WB^2)). */
function slipSweep(s,V) {
  const A=s.A,h=V.w/2,L=[],Rr=[];
  if (!A || !(s.arcEnd>s.ovl)) return null;
  for (let t=s.ovl;t<=s.arcEnd+1e-6;t+=0.5) {
    const [x,z,tx,tz]=A.at(t),[x2,z2,tx2,tz2]=A.at(Math.min(A.len,t+0.5));
    const turn=tx*tz2-tz*tx2,k=Math.abs(turn)/0.5,Rk=k>1e-4?1/k:1e4;
    const off=Rk>V.wb?Rk-Math.sqrt(Rk*Rk-V.wb*V.wb):V.wb;
    const p=A.off(t,0),q=A.off(t,1),du=[q[0]-p[0],q[1]-p[1]];
    // inside of the turn: the side the heading turns to (rotate the tangent toward it)
    const inSide=(turn>0?1:-1)*Math.sign(du[0]*(-tz)+du[1]*tx) || 1;
    L.push(A.off(t,inSide*(h+off)));Rr.push(A.off(t,-inSide*h));
  }
  return L.concat(Rr.reverse());
}
