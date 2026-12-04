// Swimming strokes on the poser, in the body's own frame: +y to the head, +z the belly, +x the left side.
// Each writes the joints of one pose; `strokes` blends them by how the swimmer moves. Pure.
import {Quaternion,Vector3,Euler} from 'three';
import {lerp,smoothstep} from '../core/math.js';

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1),e=new Euler(0,0,0,'YXZ'),q=new Quaternion(),u=new Vector3(),f=new Vector3();
/** Periodic Catmull-Rom through [t, [x,y,z]] keys, into out. */
function path(keys) {
  const n=keys.length;
  return (t,out)=>{
    t-=Math.floor(t);
    let i=0;
    while (i<n-1 && keys[i+1][0]<=t) i++;
    const at=k=>{const w=Math.floor(k/n),p=keys[(k%n+n)%n];return [p[0]+w,p[1]];};
    const [p0,p1,p2,p3]=[at(i-1),at(i),at(i+1),at(i+2)],s=(t-p1[0])/(p2[0]-p1[0]),s2=s*s,s3=s2*s;
    for (let c=0;c<3;c++) {
      const m1=(p2[1][c]-p0[1][c])/(p2[0]-p0[0])*(p2[0]-p1[0]),m2=(p3[1][c]-p1[1][c])/(p3[0]-p1[0])*(p2[0]-p1[0]);
      out.setComponent(c,p1[1][c]*(2*s3-3*s2+1)+m1*(s3-2*s2+s)+p2[1][c]*(-2*s3+3*s2)+m2*(s3-s2));
    }
    return out.normalize();
  };
}
// Front crawl, one arm (left; x mirrors): entry, catch with the elbow high, pull under the chest, push past the hip,
// the elbow out first, the forearm hanging as it swings forward, entry in front of the shoulder.
const CRAWL_U=path([[0,[.1,.97,.22]],[.12,[.16,.78,.6]],[.25,[.16,.12,.98]],[.38,[.16,-.78,.6]],[.47,[.25,-.93,0]],[.58,[.6,-.55,-.58]],[.72,[.72,.15,-.68]],[.86,[.42,.78,-.42]]]);
const CRAWL_F=path([[0,[.05,.97,.22]],[.12,[0,.35,.94]],[.25,[-.22,-.72,.66]],[.38,[0,-.95,.3]],[.47,[.12,-.97,.15]],[.58,[.25,-.55,.78]],[.72,[.05,.35,.94]],[.86,[0,.88,.45]]]);
// Breaststroke under water: glide, out, in under the chest, hands shoot forward, glide.
const BREAST_U=path([[0,[-.06,1,.03]],[.1,[.45,.88,.12]],[.2,[.62,.3,.72]],[.3,[.25,.25,.95]],[.4,[0,.92,.38]],[.55,[-.08,1,.03]],[.8,[-.09,1,.02]]]);
const BREAST_F=path([[0,[-.1,1,.03]],[.1,[.3,.92,.25]],[.2,[-.2,.15,.97]],[.3,[-.55,.55,.62]],[.4,[-.12,.98,.15]],[.55,[-.12,1,.02]],[.8,[-.12,1,.02]]]);

function arm(P,side,up,fore,curl) {
  const s=side==='L'?1:-1;
  P.arm(side,u.set(up.x*s,up.y,up.z),f.set(fore.x*s,fore.y,fore.z));
  P.curl(side,curl);
}
const U=new Vector3(),F=new Vector3();

/** Freestyle: phase in turns of both arms; the body rolls toward the pulling arm, the face turns to breathe every cycle. */
export function crawl(P,phase,sprint) {
  const a=phase*Math.PI*2,R=sprint?.62:.55,roll=-Math.sin(a+.25)*R;
  P.get('hips').setFromAxisAngle(X,1.42).multiply(q.setFromAxisAngle(Y,roll*.6));
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=P.rest[side],p=phase+(side==='L'?0:.5);
    arm(P,side,CRAWL_U(p,U),CRAWL_F(p,F),.25);
    P.get('clavicle'+side).setFromAxisAngle(Z,s*.25*smoothstep(.5,.75,p-Math.floor(p))*(1-smoothstep(.85,1,p-Math.floor(p))));
    // Six beats to a cycle: the hip leads, the knee bends on the way up and whips straight on the way down.
    const k=a*3+(side==='L'?0:Math.PI),A=sprint?.26:.2;
    e.set(.06-A*Math.sin(k),s*.04,-s*(r.spread-.06),'YXZ');P.get('thigh'+side).setFromEuler(e);
    P.get('shin'+side).setFromAxisAngle(X,.1+(sprint?.55:.45)*Math.max(0,Math.cos(k-.5))**1.5);
    P.get('foot'+side).setFromAxisAngle(X,.95+.12*Math.sin(k-1));
    P.get('toe'+side).setFromAxisAngle(X,.15);
  }
  P.get('spine').setFromAxisAngle(Y,roll*.25);
  P.get('chest').setFromAxisAngle(Y,roll*.18);
  // Breath to the right as the right arm recovers; otherwise the face down, eyes a little ahead.
  const b=smoothstep(.1,.25,phase%1)*(1-smoothstep(.42,.56,phase%1)),turn=sprint?.85:1;
  P.get('neck').setFromAxisAngle(X,-.22).multiply(q.setFromAxisAngle(Y,-roll*.4-b*.55*turn));
  P.get('head').setFromAxisAngle(Y,-b*.55*turn).multiply(q.setFromAxisAngle(X,-.12+.1*b));
}
/** Treading water: upright, hands sculling flat in figure eights, legs in an eggbeater. */
export function tread(P,time) {
  const t=time*3.4,sc=Math.sin(time*2.6),sw=Math.cos(time*2.6);
  e.set(.12,0,Math.sin(time*1.3)*.025);P.get('hips').setFromEuler(e);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=P.rest[side],k=t+(side==='L'?0:Math.PI);
    e.set(-1.05+.1*Math.sin(k),s*(.35+.3*Math.cos(k)),-s*(r.spread-.55),'YXZ');P.get('thigh'+side).setFromEuler(e);
    P.get('shin'+side).setFromAxisAngle(X,1.45+.3*Math.sin(k+1.2));
    P.get('foot'+side).setFromEuler(e.set(-.25,s*.3,0,'YXZ'));
    // Upper arm out and a little forward, elbow bent near a right angle, the hand sweeping out and in.
    arm(P,side,U.set(.62+.05*sc,-.65,.42),F.set(.42+.45*sc,-.18+.06*sw,.88),.2);
    P.get('hand'+side).multiply(q.setFromAxisAngle(Y,-s*.35*sc));
  }
  P.get('spine').setFromAxisAngle(X,.05);P.get('chest').setFromAxisAngle(X,-.04);
  P.get('neck').setFromAxisAngle(X,-.06);P.get('head').setFromAxisAngle(X,-.08+Math.sin(time*.7)*.04).multiply(q.setFromAxisAngle(Y,Math.sin(time*.37)*.2));
}
/**
 * Breaststroke under water with a long glide; pitch is the body's (nose down positive) about lying flat.
 * u 0..1: out .0-.12, in .12-.28, hands forward and heels up .28-.42, kick .42-.55, glide to the end.
 */
export function breast(P,phase,pitch) {
  const v=phase-Math.floor(phase),draw=smoothstep(.24,.4,v)*(1-smoothstep(.42,.5,v)),whip=smoothstep(.4,.48,v)*(1-smoothstep(.5,.6,v));
  P.get('hips').setFromAxisAngle(X,1.57+pitch-.12*draw);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=P.rest[side];
    arm(P,side,BREAST_U(v,U),BREAST_F(v,F),.12);
    // Heels drawn up, knees a little apart, feet turned out; then the whip round and together.
    e.set(-.75*draw-.1*whip+.04,s*(.55*draw+.25*whip),-s*(r.spread-.04-.2*draw-.38*whip),'YXZ');P.get('thigh'+side).setFromEuler(e);
    P.get('shin'+side).setFromAxisAngle(X,.06+1.9*draw+.5*whip);
    P.get('foot'+side).setFromEuler(e.set(.95-1.3*draw-.6*whip,s*.5*(draw+whip),0,'YXZ'));
  }
  const glide=1-smoothstep(.0,.08,v)*(1-smoothstep(.45,.6,v));
  P.get('spine').setFromAxisAngle(X,-.04-.12*draw);P.get('chest').setFromAxisAngle(X,-.04-.1*draw);
  // Head down between the arms in the glide, up a little as the arms pull.
  P.get('neck').setFromAxisAngle(X,lerp(-.28,.08,glide));P.get('head').setFromAxisAngle(X,lerp(-.2,0,glide));
}
/** Hanging still under water: near upright, leaning a little forward, hands sculling, a slow frog of the legs. */
export function hover(P,time,pitch) {
  const sc=Math.sin(time*2.2),k=time*1.9;
  P.get('hips').setFromAxisAngle(X,.25+pitch*.3);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=P.rest[side],kk=k+(side==='L'?0:Math.PI);
    arm(P,side,U.set(.5,-.6,.55),F.set(.3+.4*sc,-.05,.9),.15);
    e.set(-.55-.15*Math.sin(kk),s*.15,-s*(r.spread-.2),'YXZ');P.get('thigh'+side).setFromEuler(e);
    P.get('shin'+side).setFromAxisAngle(X,.7+.3*Math.cos(kk-.4));
    P.get('foot'+side).setFromAxisAngle(X,.6);
  }
  P.get('spine').setFromAxisAngle(X,-.05);P.get('neck').setFromAxisAngle(X,-.15);P.get('head').setFromAxisAngle(X,-.15);
}

const A=[],B=[],C=[];
const keep=(P,to)=>{while (to.length<P.q.length) to.push(new Quaternion());P.q.forEach((x,i)=>to[i].copy(x));};
const mix=(P,from,k)=>{if (k<1) P.q.forEach((x,i)=>x.copy(q.copy(from[i]).slerp(x,k)));};
/**
 * The swimming body: prone 0 upright .. 1 lying; deep 0 at the surface .. 1 under; phase in strokes; speed m/s.
 * Leaves the hips at their rest height (root at 0); the caller solves.
 */
export function strokes(P,{prone=0,deep=0,phase=0,sprint=false,pitch=0,time=0,speed=0}) {
  P.reset();
  tread(P,time);
  if (prone<.001 && deep<.001) return;
  keep(P,A);
  P.reset();
  if (deep<.999) crawl(P,phase,sprint);
  if (deep>.001) {
    keep(P,B);
    P.reset();
    const still=1-smoothstep(.25,.6,speed);
    breast(P,phase,pitch);
    if (still>.001) {keep(P,C);P.reset();hover(P,time,pitch);mix(P,C,still);}
    if (deep<.999) mix(P,B,smoothstep(0,1,deep));
  }
  // Upright treading under water reads as hovering; at the surface it is treading.
  mix(P,A,smoothstep(0,1,Math.max(prone,deep)));
}
