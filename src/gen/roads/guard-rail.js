// The guard rail as it is bought: a galvanized W-beam on steel or timber posts with a block between, the box beam and the weak-post
// rail of the few states that use them, and the ends each comes with. Verges (roadside.js), bridge approaches (terminals.js) and medians
// (barriers.js) all lay this one piece.
//
// Sizes: AASHTO M 180 beam (312 mm high, 83 mm deep), W6x9 steel or 6x8 timber posts 1.905 m apart, 200 mm blocks, top of rail .76 m
// (between the 27 in of old rails and the 31 in of new ones).
import {hashString} from '../../core/rng.js';

export const TOP=.76,BAY=3.81,GALV=[.225,.233,.237],TIMBER=[.17,.142,.112],POST_STEEL=[.235,.243,.245],BLOCKS={timber:[.185,.155,.122],steel:[.12,.118,.112]};
const NECK=[.10,.104,.106];
/** The beam seen from its end: [height from its middle, metres toward the traffic, how the face leans there (up, out)]. */
const BEAM=[[-.156,.004,-.55,.83],[-.106,.083,-.35,.94],[-.052,.083,.35,.94],[0,.010,0,1],[.052,.083,-.35,.94],[.106,.083,.35,.94],[.156,.004,.55,.83]];

// FIPS codes. The weak-post rail belongs to Connecticut, New York and Pennsylvania and the box beam to New York and Wyoming (FHWA's
// acceptance letter B-64 and the states' own crash tests); the West more often sets timber posts, elsewhere both are bought, steel more.
const NY=36,WEAK=new Set([9,42]),WY=56,WEST=new Set([4,6,8,16,30,35,41,53]);
/** Which of them a road has: the same along all of it. road: a network edge or anything with a name and a rank. */
export function guardForm(state,road) {
  const pick=(hashString(`${road?.name ?? road?.ref ?? road?.cls ?? ''}`)>>>0)/4294967296,major=road?.freeway || road?.rank>=7;
  if (state===WY || state===NY && (major || pick<.45)) return {rail:'box',post:'weak',every:1};
  if (state===NY || WEAK.has(state) && !road?.freeway) return {rail:'w',post:'weak',every:1};
  return {rail:'w',post:pick<(WEST.has(state)?.6:.3)?'timber':'steel',every:2};
}

const up=(p,h)=>[p[0],p[1]+h,p[2]],out=(p,f,o)=>[p[0]+f[0]*o,p[1],p[2]+f[1]*o];
/** A box about a line from p up to height h: across and deep from its middle, toward the traffic f. Its foot stands in the ground. */
export function upright(mesh,p,f,{w,d,y0,y1,o=0,color,cap=true}) {
  const s=[-f[1],f[0]],c=(i,j,y)=>[p[0]+s[0]*w/2*i+f[0]*(o+d/2*j),p[1]+y,p[2]+s[1]*w/2*i+f[1]*(o+d/2*j)],ring=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for (let k=0;k<4;k++) {const a=ring[k],b=ring[(k+1)%4];mesh.quad(c(...a,y0),c(...b,y0),c(...b,y1),c(...a,y1),null,color);}
  if (cap) mesh.quad(c(-1,-1,y1),c(1,-1,y1),c(1,1,y1),c(-1,1,y1),null,color);
}
/** An I post: two flanges and the web between them, seen from both sides. */
function flanged(mesh,p,f,{w,d,y0,y1,o,color}) {
  const s=[-f[1],f[0]],c=(i,j,y)=>[p[0]+s[0]*i+f[0]*(o+j),p[1]+y,p[2]+s[1]*i+f[1]*(o+j)];
  const plate=(a,b)=>{mesh.quad(c(...a,y0),c(...a,y1),c(...b,y1),c(...b,y0),null,color);mesh.quad(c(...b,y0),c(...b,y1),c(...a,y1),c(...a,y0),null,color);};
  plate([-w/2,d/2],[w/2,d/2]);plate([-w/2,-d/2],[w/2,-d/2]);plate([0,-d/2],[0,d/2]);
}

/** The W-beam from a to b (points on the ground under its back), facing fa and fb; ta, tb: height of its top there; squash: how much of its own height is left there. */
export function wBeam(mesh,a,b,fa,fb,{ta=TOP,tb=TOP,sa=1,sb=1,o=0,color=GALV}={}) {
  for (const back of [0,1]) {
    const base=mesh.count,lay=(p,f,t,s)=>{for (const [h,d,ny,nf] of BEAM) {const k=back?-1:1,q=out(up(p,t-.156*s+h*s),f,o+(back?d-.004:d));mesh.vertex(...q,f[0]*nf*k,ny*k,f[1]*nf*k,0,0,back?color.map(v=>v*.8):color);}};
    lay(a,fa,ta,sa);lay(b,fb,tb,sb);
    // Which way round the strip runs depends on the side of the travel it faces.
    const n=BEAM.length,turn=((b[0]-a[0])*fa[1]-(b[2]-a[2])*fa[0]>0)===!!back;
    for (let k=0;k+1<n;k++) {const p=base+k,q=base+k+n;if (turn) mesh.i.push(p,p+1,q+1,p,q+1,q);else mesh.i.push(p,q+1,p+1,p,q,q+1);}
  }
}
/** One rail of a box beam or a cable: a square tube. */
export function tube(mesh,a,b,fa,fb,{ta,tb,h,d,o=0,color=GALV}) {
  const c=(p,f,t,i,j)=>out(up(p,t-(i?0:h)),f,o+(j-.5)*d),turn=(b[0]-a[0])*fa[1]-(b[2]-a[2])*fa[0]>0;
  const A=[[0,0],[1,0],[1,1],[0,1]].map(q=>c(a,fa,ta,...q)),B=[[0,0],[1,0],[1,1],[0,1]].map(q=>c(b,fb,tb,...q));
  for (let k=0;k<4;k++) {const n=(k+1)%4;if (turn) mesh.quad(A[k],A[n],B[n],B[k],null,color);else mesh.quad(A[k],B[k],B[n],A[n],null,color);}
}
/** A post and its block behind the rail. tall: top of the rail there. */
export function guardPost(mesh,p,f,form,tall=TOP,deep=.35) {
  if (form.post==='weak') return flanged(mesh,p,f,{w:.06,d:.076,y0:-deep,y1:form.rail==='box'?tall-.09:tall-.02,o:-.05,color:POST_STEEL});
  const timber=form.post==='timber',block={w:.15,d:.2,o:-.1,y0:tall-.335,y1:tall+.02};
  upright(mesh,p,f,{...block,color:BLOCKS[timber?'timber':'steel']});
  if (form.post==='none') return; // the far side of a rail that has two
  if (timber) upright(mesh,p,f,{w:.15,d:.2,o:-.3,y0:-deep,y1:tall+.02,color:TIMBER});
  else flanged(mesh,p,f,{w:.1,d:.15,o:-.275,y0:-deep,y1:tall,color:POST_STEEL});
}
const lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>a.map((v,k)=>lerp(v,b[k],t));
/** One bay of rail with the post at its start and those between. a, b: ground under its back; tint: this beam's own age. */
export function guardBay(mesh,a,b,fa,fb,form,{tint=1,ta=TOP,tb=TOP}={}) {
  const color=GALV.map(v=>v*tint);
  if (form.rail==='box') tube(mesh,a,b,fa,fb,{ta:ta-.05,tb:tb-.05,h:.152,d:.152,o:.076,color});
  else wBeam(mesh,a,b,fa,fb,{ta,tb,color});
  for (let k=0;k<form.every;k++) {const t=k/form.every;guardPost(mesh,mix(a,b,t),mix(fa,fb,t),form,lerp(ta,tb,t));}
}
/**
 * How a run ends at a, whose rail comes from `run` (unit vector pointing along the rail, into it). facing: traffic meets this end, so it
 * has the head that swallows the beam, striped for the driver; the far end only rounds off. Box and weak rails slope into the ground.
 */
export function guardEnd(mesh,a,f,run,form,facing) {
  const away=k=>[a[0]-run[0]*k,a[1],a[2]-run[1]*k];
  guardPost(mesh,a,f,form);
  if (form.rail==='box' || form.post==='weak') {
    const low=out(away(2.6),f,-.12);
    if (form.rail==='box') tube(mesh,low,a,f,f,{ta:.05,tb:TOP-.05,h:.152,d:.152,o:.076});
    else wBeam(mesh,low,a,f,f,{ta:.08,tb:TOP,sa:.8});
    return;
  }
  if (!facing) {
    // The rounded shoe: the beam curls back on itself.
    const p=[a,out(away(.3),f,.02),out(away(.46),f,-.1),out(away(.42),f,-.24)],turned=[f,[f[0]*.8-run[0]*.6,f[1]*.8-run[1]*.6],[-run[0],-run[1]],[-run[0]*.6-f[0]*.8,-run[1]*.6-f[1]*.8]];
    for (let k=0;k<3;k++) wBeam(mesh,p[k+1],p[k],turned[k+1],turned[k]);
    return;
  }
  const head=away(.645),face=(h,w)=>[head[0]+f[0]*(w+.03),head[1]+h,head[2]+f[1]*(w+.03)];
  wBeam(mesh,away(.3),a,f,f);
  // The neck and the head, and the yellow and black board on its face.
  upright(mesh,away(.42),f,{w:.4,d:.12,o:.04,y0:TOP-.36,y1:TOP+.03,color:NECK});
  upright(mesh,away(.61),f,{w:.05,d:.42,o:.03,y0:TOP-.46,y1:TOP+.08,color:GALV});
  const y0=TOP-.45,y1=TOP+.07,n=5,quad=(p,q,r,t,c)=>{const right=(q[0]-p[0])*run[1]-(q[2]-p[2])*run[0]<0;if (right) mesh.quad(p,q,r,t,null,c);else mesh.quad(p,t,r,q,null,c);};
  const cut=(w,k)=>Math.max(y0,Math.min(y1,y0+(k-.9+(w+.2)/.4*.9)*(y1-y0)/(n-.9)));
  for (let k=0;k<n;k++) quad(face(cut(-.2,k),-.2),face(cut(.2,k),.2),face(cut(.2,k+1),.2),face(cut(-.2,k+1),-.2),k%2?[.02,.02,.022]:[.72,.42,.03]);
}
