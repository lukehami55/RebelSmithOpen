// Road kit: channelised right-turn pieces (AASHTO 9.6 "turning roadways with corner islands"; MUTCD 3B.23 islands).
// A *_link way whose two ends land on two different legs of one junction is a slip roadway of that junction: a one-way,
// one-lane turning roadway of standard width, whose alignment is fitted (tangent / arc / spiral) to the mapped link, and
// whose corner island is CONSTRUCTED from three bounded lines -- the two legs' through-lane edges plus the island offset,
// and the slip's inner edge plus the same offset -- with standard nose radii. Evidence only chooses bounded parameters
// (width, a small lateral shift, raised vs painted); the island is never traced from a mask.
import {filletAlignment,fitAlignment,Alignment} from './align.js';
import {PARAM,snap,bayTaper} from './standards.js';
import {hyp,polyX,cumlen} from './geom.js';
import {kerbs} from './evidence.js';
const ENV=globalThis.process?.env ?? {};

const isLink=c=>/_link$/.test(c.cls||'');
function distPoly(pts,q) {
  let best=Infinity;
  for (let i=1;i<pts.length;i++) {
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-12;
    const f=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/L2));
    best=Math.min(best,hyp(a[0]+dx*f-q[0],a[1]+dz*f-q[1]));
  }
  return best;
}

/** Find slip roadways. Mutates net: removes slip links from corridors and the junctions they created. Returns slips. */
export function findSlips(net,maxR=160) {
  const byId=new Map(net.corridors.map(c=>[c.id,c]));
  const mainJ=net.junctions.filter(j=>j.corridors.filter(id=>byId.get(id) && !isLink(byId.get(id))).length>=2);
  const out=[];
  for (const L of net.corridors.filter(isLink)) {
    const p0=L.pts[0],p1=L.pts[L.pts.length-1];
    let J=null,bd=maxR;
    for (const j of mainJ) {const d=Math.max(hyp(p0[0]-j.p[0],p0[1]-j.p[1]),hyp(p1[0]-j.p[0],p1[1]-j.p[1]));if (d<bd) {bd=d;J=j;}}
    if (!J) continue;
    const near=p=>{let bc=null,b2=25;for (const id of J.corridors) {const c=byId.get(id);if (!c || isLink(c)) continue;const d=distPoly(c.pts,p);if (d<b2) {b2=d;bc=c;}}return bc;};
    const a=near(p0),b=near(p1);
    if (!a || !b || a===b) continue;
    out.push({id:L.id,link:L,Jid:J.id,Jp:J.p,from:a.id,to:b.id,pts:L.pts,cls:L.cls});
  }
  const sid=new Set(out.map(s=>s.id));
  net.corridors=net.corridors.filter(c=>!sid.has(c.id));
  net.junctions=net.junctions.filter(j=>!j.corridors.some(id=>sid.has(id)));
  for (const j of net.junctions) j.slips=out.filter(s=>s.Jid===j.id).map(s=>s.id);
  return out;
}

/** Fit a slip: alignment from the link, then width and lateral shift from the LiDAR kerbs along its middle. */
export function fitSlip(ev,s) {
  const A=ev?.tier==='none'?filletAlignment(s.pts,15):fitAlignment(s.pts,null,{mph:15});
  const W=[],C=[];
  for (let t=A.len*0.25;t<=A.len*0.75;t+=2) {
    const P=ev.profile(A,t,-8,8,0.1,1.5,0.75);
    const k=kerbs(P,0.5,false);
    if (!k || k.openL || k.openR) continue;
    const w=k.kR-k.kL;if (w<3 || w>9) continue;
    W.push(w);C.push((k.kR+k.kL)/2);
  }
  const med=v=>{const a=v.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
  const wm=med(W),cm=med(C);
  // pavement width = lane + both gutters; the lane itself takes the standard turning-roadway width
  const w=snap('slipWidth',wm!=null?Math.max(PARAM.slipWidth.min,Math.min(PARAM.slipWidth.max,wm-2*PARAM.gutter.def)):PARAM.slipWidth.def);
  const shift=cm!=null?Math.max(-1.5,Math.min(1.5,Math.round(cm/0.15)*0.15)):0;
  return {...s,A,w,shift,evidence:{n:W.length,width:wm,centre:cm}};
}

/** Pavement ribbon of a slip: lane + gutters on both sides, plus the island offset on the island side. */
export function slipRibbon(s,islandSide) {
  const A=s.A,g=PARAM.gutter.def,off=PARAM.islandOffset.def;
  const lo=s.shift-s.w/2-g-(islandSide<0?off:0),hi=s.shift+s.w/2+g+(islandSide>0?off:0);
  const L=[],R=[];
  for (let t=0;t<=A.len+1e-6;t+=0.5) {L.push(A.off(Math.min(t,A.len),lo));R.push(A.off(Math.min(t,A.len),hi));}
  return L.concat(R.reverse());
}

/** Which side (+1 right / -1 left of the slip's travel) faces the junction centre. */
export function islandSide(s) {
  const [,u]=s.A.project(s.Jp);return u>=0?1:-1;
}

/** Corner island between legs a and b for slip s. la/lb: island edge polylines of the legs (through edge + offset,
 *  from the junction outward). Returns {ring, apex, da, db} or null. */
export function cornerIsland(s,la,lb) {
  const side=islandSide(s),off=PARAM.islandOffset.def;
  const ls=[];for (let t=0;t<=s.A.len+1e-6;t+=0.5) ls.push(s.A.off(Math.min(t,s.A.len),s.shift+side*(s.w/2+PARAM.gutter.def+off)));
  const pa=la.map(q=>q.p),pb=lb.map(q=>q.p);
  const xab=polyX(pa,pb);if (!xab) return null;
  const xas=polyX(pa,ls),xbs=polyX(pb,ls);
  if (!xas || !xbs) return null;
  const ca=cumlen(pa),cb=cumlen(pb),cs=cumlen(ls);
  const sub=(p,c,t0,t1)=>{const o=[];for (let i=0;i<p.length;i++) if (c[i]>Math.min(t0,t1) && c[i]<Math.max(t0,t1)) o.push(p[i]);return t0<=t1?o:o.reverse();};
  const ring=[[xab[4],xab[5]],...sub(pa,ca,xab[1],xas[1]),[xas[4],xas[5]],...sub(ls,cs,xas[3],xbs[3]),[xbs[4],xbs[5]],...sub(pb,cb,xbs[1],xab[3])];
  const dAt=(L,c,t)=>{let i=1;while (i<c.length-1 && c[i]<t) i++;return L[i-1].d+(L[i].d-L[i-1].d)*Math.max(0,Math.min(1,(t-c[i-1])/((c[i]-c[i-1])||1)));};
  return {ring,apex:[xab[4],xab[5]],da:dAt(la,ca,xab[1]),db:dAt(lb,cb,xab[3]),tailA:dAt(la,ca,xas[1]),tailB:dAt(lb,cb,xbs[1])};
}

const inPoly=(r,x,z)=>{let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};

/** Designed slip roadway (the slip diverge / merge piece). The slip lane is the right-turn bay lane of leg a (centre at
 *  the through edge + w/2) which leaves leg a at the tangent point Ta, turns on ONE circular arc of standard radius,
 *  and joins leg b's outermost lane line at Tb; downstream of Tb it runs on as a parallel acceleration lane of standard
 *  length (0 = yield entry) and ends in a merge taper. The corner island is the region between the two legs' island
 *  edges and the slip's island-side edge + island offset. The radius is chosen within the legal range by the LiDAR
 *  island (best overlap of the constructed island with the raised-island raster), else by the mapped link; the island
 *  length must be legal. LA/LB: {A, sJ, dir, edge(d)->{u4, sgn}} (u4 = through-lane outer edge on the slip's side).
 *  Returns {A, w, shift:0, Jp, Ta, Tb, dTa, dTb, Rin, acc, taper, island:{ring, apex, da, db, tailA, tailB}|null, ev}. */
export function designSlip(q,LA,LB,ev,mph=35) {
  const w=q.w,g=PARAM.gutter.def,off=PARAM.islandOffset.def;
  const lane=(L,d)=>{const e=L.edge(d);return L.A.off(L.sJ+L.dir*d,e.u4+e.sgn*(w/2));};
  const line=L=>{const p=lane(L,20),r=lane(L,50),dx=r[0]-p[0],dz=r[1]-p[1],n=Math.hypot(dx,dz)||1;return {p,t:[dx/n,dz/n]};};
  const la=line(LA),lb=line(LB);
  const cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const den=cr(la.t,lb.t);if (Math.abs(den)<0.05) return null;
  const dx=lb.p[0]-la.p[0],dz=lb.p[1]-la.p[1],a=(dx*lb.t[1]-dz*lb.t[0])/den;
  const X=[la.p[0]+la.t[0]*a,la.p[1]+la.t[1]*a];
  const phi=Math.acos(Math.max(-1,Math.min(1,la.t[0]*lb.t[0]+la.t[1]*lb.t[1]))),turn=Math.PI-phi;
  const edgePts=L=>{const o=[];for (let d=0;d<=170;d+=0.5) {const e=L.edge(d),u=e.u4+e.sgn*off;o.push({d,p:L.A.off(L.sJ+L.dir*d,u)});}return o;};
  const EA=edgePts(LA),EB=edgePts(LB);
  const dOn=(L,P)=>(L.A.project(P)[0]-L.sJ)*L.dir;
  const th0=Math.atan2(-la.t[1],-la.t[0]);
  // turn sense: from heading -la.t to heading +lb.t
  const sg=Math.sign(cr([-la.t[0],-la.t[1]],lb.t))||1;
  // three-centred 2:1 compound curve (AASHTO 9.6 / exhibit 9-xx minimum turning roadway designs): end arcs of radius
  // 2*Rc each deflect f*turn, the central arc of radius Rc takes the rest; f = 0 is the simple curve.
  const build=(Rin,f,acc,close=false)=>{
    const Rc=Rin+w/2,R1=f>0?2*Rc:Rc,d1=f*turn,d2=turn-2*d1;
    const arcs=f>0?[{L:R1*d1,k:sg/R1},{L:Rc*d2,k:sg/Rc},{L:R1*d1,k:sg/R1}]:[{L:Rc*turn,k:sg/Rc}];
    // integrate the curve in world orientation from the origin
    let x=0,z=0,th=th0;
    for (const c of arcs) {const t1=th+c.k*c.L;x+=(Math.sin(t1)-Math.sin(th))/c.k;z+=-(Math.cos(t1)-Math.cos(th))/c.k;th=t1;}
    const E=[x,z],Ta_=-cr(E,lb.t)/cr(la.t,lb.t);
    const Ta=[X[0]+la.t[0]*Ta_,X[1]+la.t[1]*Ta_],Tb=[Ta[0]+E[0],Ta[1]+E[1]];
    // a yield entry (no acceleration lane) still closes its outer edge onto leg b: a short C2 closing at 1:4 over the
    // half of the slip roadway that stands outside leg b's kerb (it used to end square, 3-4 m proud of the kerb)
    // and the diverge opens the same way upstream of Ta (where leg a has a right-turn bay the opening lies inside it)
    const C=4*(w/2+PARAM.gutter.def),open=close?C:0,ovl=Math.max(2,open),taper=acc>0?bayTaper(w,mph):close?C:0,arcL=arcs.reduce((a,c)=>a+c.L,0);
    const A=new Alignment(Ta[0]+la.t[0]*ovl,Ta[1]+la.t[1]*ovl,th0,[{L:ovl,k0:0,k1:0},...arcs.map(c=>({L:c.L,k0:c.k,k1:c.k})),{L:Math.max(0.5,acc+taper),k0:0,k1:0}]);
    const s={...q,A,w,shift:0,Rin,Rc,R1,f,Ta,Tb,acc,taper,open,ovl,arcEnd:ovl+arcL,dTa:dOn(LA,Ta),dTb:dOn(LB,Tb)};
    s.island=cornerIsland(s,EA,EB);
    return s;
  };
  // evidence cells around the corner (LiDAR raised island, carriageway)
  const cells=[];
  if (ev && ev.tier!=='none') for (let x=X[0]-60;x<=X[0]+60;x+=0.5) for (let z=X[1]-60;z<=X[1]+60;z+=0.5) {
    if (!ev.inside(x,z)) continue;
    const v=(x-X[0])*(la.t[0]+lb.t[0])+(z-X[1])*(la.t[1]+lb.t[1]);if (v<0) continue;   // corner half-plane
    cells.push([x,z,ev.v('isl',x,z)>=0.5,ev.v('carr',x,z)>=0.5]);
  }
  const nL=cells.filter(c=>c[2]).length*0.25;
  const linkErr=s=>{let e=0,n=0;for (const p of q.pts) {const [t,,d]=s.A.project(p);if (t>0.5 && t<s.arcEnd) {e+=Math.min(d,8);n++;}}return n?e/n:8;};
  const ribbonOf=s=>{const L=[],R=[];for (let t=s.ovl;t<=s.arcEnd;t+=1) {L.push(s.A.off(t,-w/2));R.push(s.A.off(t,w/2));}return L.concat(R.reverse());};
  const bbox=r=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for (const [x,z] of r) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}return [x0,z0,x1,z1];};
  const inB=(b,x,z)=>x>=b[0] && x<=b[2] && z>=b[1] && z<=b[3];
  let best=null;
  // no evidence (runtime tags mode): the mapped link alone scores, so a coarse pass then a fine one around its best
  const R=PARAM.slipRadius,coarse=ev?.tier==='none';
  const cands=[];
  if (!coarse) {for (const f of [0,0.15,0.25]) for (let Rin=R.min;Rin<=R.max+1e-6;Rin+=R.step) cands.push([f,Rin]);}
  else {
    let cb=null;
    for (const f of [0,0.25]) for (let Rin=R.min;Rin<=R.max+1e-6;Rin+=2) {const s=build(Rin,f,0);const e=s.island?linkErr(s):9;if (!cb || e<cb[2]) cb=[f,Rin,e];}
    if (cb) for (let d=-1.5;d<=1.5+1e-6;d+=R.step) {const Rin=cb[1]+d;if (Rin>=R.min && Rin<=R.max) cands.push([cb[0],Rin]);}
  }
  for (const [f,Rin] of cands) {
    const s=build(Rin,f,0),I=s.island;
    let legal=!!I,len=0;
    // a refuge, not a sliver: the corner island must reach the desirable area (AASHTO 9.6.3, 75 sq ft)
    if (I) {len=Math.max(I.tailA-I.da,I.tailB-I.db);legal=len>=PARAM.slipIslandLen.min && len<=PARAM.slipIslandLen.max && s.dTa>0 && s.dTb>0 && Math.abs(ringArea(I.ring))>=PARAM.islandMinArea.def;}
    let score,dbg='';
    if (nL>=8 && I) {
      // designed island must be the LiDAR island; the designed slip lane must be on carriageway, not on the island
      const rb=ribbonOf(s),bI=bbox(I.ring),bR=bbox(rb);
      let tp=0,fp=0,fn=0,rOn=0,rN=0;
      for (const [x,z,l,c] of cells) {
        if (inB(bI,x,z) && inPoly(I.ring,x,z)) {if (l) tp++;else fp++;}
        else if (inB(bR,x,z) && inPoly(rb,x,z)) {rN++;if (l) fn++;if (c && !l) rOn++;}
      }
      score=tp/((tp+fp+fn)||1)+0.5*(rN?rOn/rN:0);dbg=`tp ${tp} fp ${fp} fn ${fn} rOn ${rOn}/${rN}`;
    } else score=-linkErr(s)/8;
    if (!legal) score-=10;
    if (ENV.K1SLIPDBG && q.id.includes(ENV.K1SLIPDBG)) console.log('SLIPC',Rin,f,score.toFixed(3),len.toFixed(1),s.dTa.toFixed(1),s.dTb.toFixed(1),legal,dbg);
    if (!best || score>best.score) best={s,score,len,legal};
  }
  if (!best) return null;
  // merge side: a parallel acceleration lane where the paved surface continues outside leg b's through lanes
  let run=0;
  if (ev) for (let d=best.s.dTb;d<=best.s.dTb+70;d+=1) {const p=lane(LB,d);if (ev.v('carr',p[0],p[1])>=0.5) run=d-best.s.dTb;else break;}
  const acc=Math.floor(run/PARAM.accelLength.step+1e-6)*PARAM.accelLength.step;
  const out=build(best.s.Rin,best.s.f,Math.min(PARAM.accelLength.max,acc),true);
  out.LA=LA;out.LB=LB;
  out.ev={score:+best.score.toFixed(2),lidarIsland:+nL.toFixed(1),linkErr:+linkErr(out).toFixed(2),islandLen:+best.len.toFixed(1),legal:best.legal,accRun:run};
  return out;
}

const ringArea=r=>{let a=0;for (let i=0;i<r.length;i++) {const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};

/** Ribbon of a designed slip: lane + gutters (+ island offset on the island side) from the diverge overlap through the
 *  arc and the acceleration lane; over the merge taper the outer edge closes onto the island-side edge (C2), and over
 *  the diverge opening it opens from it. */
export function designedRibbon(s,islandSide) {
  const A=s.A,g=PARAM.gutter.def,off=PARAM.islandOffset.def;
  const lo0=-s.w/2-g-(islandSide<0?off:0),hi0=s.w/2+g+(islandSide>0?off:0);
  const L=[],R=[],t1=A.len-s.taper;
  for (let t=0;t<=A.len+1e-6;t+=0.5) {
    let lo=lo0,hi=hi0;
    const f=s.taper>0 && t>t1?smooth((t-t1)/s.taper):s.open>0 && t<s.open?smooth(1-t/s.open):0;
    if (f>0) {if (islandSide>0) lo=lo0+(hi0-off-lo0)*f;else hi=hi0-(hi0-(lo0+off))*f;}
    L.push(A.off(t,lo));R.push(A.off(t,hi));
  }
  return L.concat(R.reverse());
}
