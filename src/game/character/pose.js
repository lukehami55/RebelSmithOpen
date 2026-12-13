// Procedural human motion on the game skeleton. Every bone rests with an identity
// rotation (world axes: +z forward, +y up, +x left), so joint angles are direct.
// Leg curves follow published normal gait kinematics (hip, knee, ankle over one cycle).
import {Quaternion,Vector3,Euler,Matrix4} from 'three';
import {clamp,lerp,smoothstep} from '../core/math.js';
import {strokes} from './strokes.js';

const DEG=Math.PI/180;
const spline=keys=>{ // periodic Catmull-Rom through [phase, degrees]
  const n=keys.length;
  return t=>{
    t-=Math.floor(t);
    let i=0;
    while (i<n-1 && keys[i+1][0]<=t) i++;
    const at=k=>{const w=Math.floor(k/n),q=keys[(k%n+n)%n];return [q[0]+w,q[1]];};
    const [p0,p1,p2,p3]=[at(i-1),at(i),at(i+1),at(i+2)],u=(t-p1[0])/(p2[0]-p1[0]);
    const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*(p2[0]-p1[0]),m2=(p3[1]-p1[1])/(p3[0]-p1[0])*(p2[0]-p1[0]),u2=u*u,u3=u2*u;
    return (p1[1]*(2*u3-3*u2+1)+m1*(u3-2*u2+u)+p2[1]*(-2*u3+3*u2)+m2*(u3-u2))*DEG;
  };
};
const WALK={
  hip:spline([[0,27],[.1,24],[.2,15],[.3,5],[.4,-5],[.5,-12],[.6,-5],[.7,14],[.8,28],[.9,31]]),
  knee:spline([[0,4],[.12,16],[.25,10],[.4,4],[.5,9],[.6,33],[.72,61],[.82,40],[.92,9]]),
  ankle:spline([[0,0],[.07,-6],[.2,3],[.4,9],[.48,6],[.6,-17],[.7,-6],[.82,1]]),
};
const RUN={
  hip:spline([[0,38],[.1,32],[.2,14],[.35,-14],[.46,-10],[.62,22],[.78,52],[.9,48]]),
  knee:spline([[0,18],[.12,40],[.24,27],[.36,17],[.5,62],[.64,108],[.78,76],[.9,30]]),
  ankle:spline([[0,4],[.15,20],[.28,-4],[.38,-24],[.5,-9],[.7,0]]),
};

/** Stride length (two steps) and cycles per second at a speed. */
export const strideOf=v=>.86+.43*v;
export const cadenceOf=v=>v<.05?0:v/strideOf(v);

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
const q0=new Quaternion(),q1=new Quaternion(),v0=new Vector3(),v1=new Vector3(),v2=new Vector3(),v3=new Vector3(),eu=new Euler(0,0,0,'YXZ');

const m4=new Matrix4(),bx=new Vector3(),by=new Vector3(),bz=new Vector3();
function basis(dir,palm,out) {
  bz.copy(dir).normalize();by.copy(palm).addScaledVector(bz,-palm.dot(bz)).normalize();bx.crossVectors(by,bz);
  return out.setFromRotationMatrix(m4.makeBasis(bx,by,bz));
}

export class Poser {
  /** bones: [{name,parent,at:[x,y,z]}] in rest world metres. */
  constructor(bones) {
    this.bones=bones;
    this.index=new Map(bones.map((b,i)=>[b.name,i]));
    this.parent=bones.map(b=>b.parent?this.index.get(b.parent):-1);
    this.at=bones.map(b=>new Vector3(...b.at));
    this.offset=bones.map((b,i)=>this.parent[i]<0?this.at[i].clone():this.at[i].clone().sub(this.at[this.parent[i]]));
    this.q=bones.map(()=>new Quaternion());
    this.wq=bones.map(()=>new Quaternion());
    this.wp=bones.map(()=>new Vector3());
    this.root=new Vector3();
    this.rest={};
    for (const s of 'LR') {
      const d=(a,b)=>this.at[this.index.get(b+s)].clone().sub(this.at[this.index.get(a+s)]);
      this.rest[s]={upper:d('upperarm','forearm').normalize(),fore:d('forearm','hand').normalize(),hand:d('hand','fingers').normalize(),
        lu:d('upperarm','forearm').length(),lf:d('forearm','hand').length(),spread:Math.atan2(Math.abs(d('thigh','foot').x),-d('thigh','foot').y),
        knee:Math.atan2(d('thigh','shin').z,-d('thigh','shin').y),shin:Math.atan2(d('shin','foot').z,-d('shin','foot').y)};
    }
    this.heel=.09;
    this.foot=this.index.get('footL');
  }
  reset() {for (const q of this.q) q.identity();this.root.set(0,0,0);}
  get(name) {return this.q[this.index.get(name)];}
  rot(name,axis,angle) {this.get(name).multiply(q0.setFromAxisAngle(axis,angle));}

  /** Forward kinematics into wq / wp (model space). */
  solve() {
    for (let i=0;i<this.bones.length;i++) {
      const p=this.parent[i];
      if (p<0) {this.wq[i].copy(this.q[i]);this.wp[i].copy(this.offset[i]).add(this.root);}
      else {this.wq[i].multiplyQuaternions(this.wq[p],this.q[i]);this.wp[i].copy(this.offset[i]).applyQuaternion(this.wq[p]).add(this.wp[p]);}
    }
  }

  /** Aim an arm by world-ish directions relative to the chest. */
  arm(side,upper,fore) {
    const r=this.rest[side],u=this.get('upperarm'+side),f=this.get('forearm'+side);
    u.setFromUnitVectors(r.upper,v0.copy(upper).normalize());
    q1.copy(u).invert();
    f.setFromUnitVectors(r.fore,v0.copy(fore).normalize().applyQuaternion(q1));
    // Turn the palm toward the body, shared between forearm and wrist.
    const twist=side==='L'?.5:-.5;
    f.multiply(q0.setFromAxisAngle(r.fore,twist));
    this.get('hand'+side).setFromAxisAngle(r.fore,twist);
  }
  /** Close the fingers: 0 flat .. 1.4 fist. */
  curl(side,angle) {this.get('fingers'+side).setFromAxisAngle(v0.set(.829,side==='L'?-.222:.222,side==='L'?-.514:.514).normalize(),angle);}
  /** Hand orientation that points the knuckles along `dir` with the palm facing `palm` (model space). */
  handFacing(side,dir,palm,out) {
    const s=side==='L'?1:-1;
    basis(v0.set(.307*s,-.587,.749),v1.set(-.82*s,-.57,-.1),q0);
    basis(v0.copy(dir),v1.copy(palm),out);
    return out.multiply(q0.invert());
  }

  /**
   * Full-body locomotion. speed m/s, phase 0..1 (left heel strike at 0), crouch/lean optional.
   * `sway` is time in seconds for breathing; `turn` leans into corners; `dir` move direction relative to facing.
   */
  locomotion({speed=0,phase=0,sway=0,lean=0,dir=0,back=false,armsFree=1}) {
    this.reset();
    const move=smoothstep(.05,.7,speed),run=smoothstep(2.1,3.6,speed),sprint=smoothstep(4.6,6.6,speed),amp=move*lerp(clamp(.62+speed*.28,.55,1.08),clamp(.72+speed*.055,.8,1.1),run);
    const ph=back?1-phase:phase;
    const breath=Math.sin(sway*1.7)*(1-move)*.012;
    const H=this.get('hips');
    // Pelvis: turn with the swing leg, drop on the swing side, lean forward with speed.
    const c=Math.cos(ph*Math.PI*2),s=Math.sin(ph*Math.PI*2);
    eu.set((lerp(.03,.14,run)*move+Math.min(.05,speed*.006)),dir-c*.085*amp+lean*.1,-s*.045*amp*(1-run*.4)-lean*.35);
    H.setFromEuler(eu);
    for (const side of 'LR') {
      const p=ph+(side==='L'?0:.5),sg=side==='L'?1:-1,r=this.rest[side];
      const hip=lerp(WALK.hip(p),RUN.hip(p),run)*amp,knee=lerp(WALK.knee(p),RUN.knee(p),run)*amp,ankle=lerp(WALK.ankle(p),RUN.ankle(p),run)*amp;
      const stand=(1-move),straight=r.knee; // undo the bend and spread of the rest pose
      eu.set(-hip+straight*.8-lerp(.03,.14,run)*move,sg*.07*stand,-sg*(r.spread-.035-.03*stand),'YXZ');
      this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,knee+.05+(r.shin-r.knee)*.5);
      eu.set(-ankle+hip-knee-straight*.5+(hip<0?hip*0:0),sg*.04,sg*(r.spread-.05),'YXZ');
      // Keep the sole near level, then roll through it.
      const flat=-ankle*1.15+(knee+.05)*-1+hip;
      eu.x=lerp(-.04,flat,move);
      this.get('foot'+side).setFromEuler(eu);
      const push=smoothstep(.42,.58,p-Math.floor(p))*(1-smoothstep(.62,.72,p-Math.floor(p)))*amp*(1-run*.5);
      this.get('toe'+side).setFromAxisAngle(X,-push*.42);
      // Arms swing against the leg on their own side: back as its leg reaches forward. The elbow bends more in front;
      // a jog carries it near a right angle, a sprint drives the hand to the chin and opens the elbow behind.
      if (armsFree>0) {
        const u=2*Math.PI*(p-lerp(.95,.84,run)),fwd=.5-.5*Math.cos(u),k=move*lerp(Math.min(1,.55+speed*.25),1,run);
        const mid=lerp(-.03,lerp(-.24,-.17,sprint),run),A=lerp(.2+.07*speed,lerp(.46,.8,sprint),run);
        const swing=(mid-A*Math.cos(u))*k-.04*(1-move);
        const bend=lerp(.2+.28*fwd*k,lerp(1.3+.55*fwd,1.05+1.05*fwd,sprint),run*move)+.05;
        const out=sg*(lerp(.12,.18,run)+.04*(1-move));
        v1.set(out,-Math.cos(swing),Math.sin(swing)).normalize();
        const a=swing+bend;
        v2.set(out*.35-sg*lerp(.03,.22,run)*fwd*Math.sin(a),-Math.cos(a),Math.sin(a)).normalize();
        this.arm(side,v1,v2);
      }
      this.curl(side,lerp(.45,lerp(.75,1.05,sprint),run*move));
      this.get('clavicle'+side).setFromAxisAngle(Y,-sg*c*.05*amp);
    }
    // Torso counter-turns, stays over the feet, breathes.
    eu.set(-.02+breath-lerp(0,.04,run)*move,-dir*.5+c*lerp(.07,.1,run)*amp,s*.02*amp+lean*.12,'YXZ');
    this.get('spine').setFromEuler(eu);
    eu.set(.02+breath*1.4+lerp(0,.05,run)*move,-dir*.5+c*lerp(.07,.12,run)*amp,lean*.14,'YXZ');
    this.get('chest').setFromEuler(eu);
    eu.set(-lerp(0,.1,run)*move+.02,-c*.03*amp,lean*.05,'YXZ');
    this.get('neck').setFromEuler(eu);
    eu.set(-.03+Math.sin(sway*.43)*.02*(1-move),Math.sin(sway*.31)*.12*(1-move)-c*.02*amp,0,'YXZ');
    this.get('head').setFromEuler(eu);
    this.root.x=s*.018*amp*(1-run)+Math.sin(sway*.9)*.006*(1-move);
    this.ground(run*move,ph);
  }
  /** Set the hips height so the lower foot touches the ground; running leaves it between steps. */
  ground(run=0,phase=0) {
    this.root.y=0;
    this.solve();
    let low=Infinity;
    for (const s of 'LR') {
      const f=this.index.get('foot'+s),t=this.index.get('toe'+s);
      v0.set(0,-this.at[f].y,-.055).applyQuaternion(this.wq[f]).add(this.wp[f]);
      v1.set(0,-this.at[t].y,.06).applyQuaternion(this.wq[t]).add(this.wp[t]);
      v2.set(0,-this.at[t].y,0).applyQuaternion(this.wq[f]).add(this.wp[t]);
      low=Math.min(low,v0.y,v1.y,v2.y);
    }
    const step=(phase*2)%1,flight=run*Math.max(0,Math.sin((step-.72)/.28*Math.PI))*(step>.72?.055:0);
    this.root.y=-low+flight;
    this.solve();
  }
  jump(k,rise) {
    // k 0..1 in the air; rise > 0 while going up.
    this.reset();
    const tuck=.35+.35*(1-Math.abs(rise));
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],lead=side==='L'?1:.45;
      eu.set(-.75*tuck*lead-.05,0,-sg*(r.spread-.05),'YXZ');
      this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,1.15*tuck*(lead*.6+.4));
      this.get('foot'+side).setFromAxisAngle(X,.35);
      this.arm(side,v1.set(sg*.55,-.75,.15+.3*lead),v2.set(sg*.25,-.35,.75));
    }
    this.get('spine').setFromAxisAngle(X,.12);this.get('chest').setFromAxisAngle(X,.06);this.get('head').setFromAxisAngle(X,-.1);
    this.root.y=-.02*k;
    this.solve();
  }
  /** A dive: k 0 crouched to spring, 1 stretched head first. Hips about their rest height; the body's pitch is the caller's. */
  dive(k) {
    this.reset();
    const crouch=1-smoothstep(0,.25,k),stretch=smoothstep(.15,.6,k);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side];
      eu.set(-1.0*crouch+.12*stretch,0,-sg*(r.spread-.03),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,1.35*crouch+.05);
      this.get('foot'+side).setFromAxisAngle(X,-.35*crouch+.6*stretch);
      // Arms swing from behind to over the head, hands together.
      const a=lerp(-.6,3.0,smoothstep(.05,.55,k));
      v1.set(sg*.1,-Math.cos(a),Math.sin(a)).normalize();
      this.arm(side,v1,v2.copy(v1).add(v3.set(-sg*.12,0,0)).normalize());
      this.curl(side,.15);
    }
    this.get('spine').setFromAxisAngle(X,.55*crouch-.05*stretch);this.get('chest').setFromAxisAngle(X,.2*crouch);
    this.get('neck').setFromAxisAngle(X,-.2*crouch+.25*stretch);this.get('head').setFromAxisAngle(X,.2*stretch);
    this.root.set(0,0,0);
    this.solve();
  }
  /**
   * In the water, the hips at their rest height. prone 0 upright .. 1 lying; deep 0 at the surface .. 1 under (or sub);
   * phase in strokes; pitch of the body under water, down positive; climb 0..1 while hauling out, else null.
   */
  swim({prone=0,deep=null,phase=0,sprint=false,sub=false,pitch=0,time=0,climb=null,speed=0,ladder=false}) {
    if (climb!==null) return ladder?this.rungs(climb):this.haul(climb);
    strokes(this,{prone,deep:deep ?? (sub?1:0),phase,sprint,pitch,time,speed});
    this.root.set(0,0,0);
    this.solve();
  }
  /** Up a ladder: hands over hands on the rails, a foot a rung, the last step onto the deck. u 0..1. */
  rungs(u) {
    this.reset();
    const steps=3.5,k=u*steps,off=smoothstep(.82,1,u);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],ph=k*Math.PI+(side==='L'?0:Math.PI/2),up=.5+.5*Math.sin(ph);
      eu.set(-(.2+1.1*up)*(1-off),0,-sg*(r.spread-.08),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,(.3+1.3*up)*(1-off)+.05);
      this.get('foot'+side).setFromAxisAngle(X,.1*(1-off));
      const hand=.5+.5*Math.sin(ph+Math.PI/2);
      v1.set(sg*.28,.2+.6*hand,.55).normalize();v2.set(sg*.05,.5+.4*hand,.75).normalize();
      v1.lerp(v3.set(sg*.15,-1,.05),off).normalize();v2.lerp(v3.set(sg*.06,-.96,.2),off).normalize();
      this.arm(side,v1,v2);this.curl(side,1.1*(1-off)+.3);
    }
    this.get('spine').setFromAxisAngle(X,.15*(1-off));this.get('head').setFromAxisAngle(X,-.15*(1-off));
    this.root.set(0,0,0);
    this.solve();
  }
  /** Hauling out: hands on the edge, press, a knee up, stand. */
  haul(u) {
    this.reset();
    const reach=1-smoothstep(.12,.42,u),press=smoothstep(.2,.5,u)*(1-smoothstep(.78,1,u)),knee=smoothstep(.42,.66,u)*(1-smoothstep(.8,1,u));
    eu.set(.3*reach+.5*press,0,0);this.get('hips').setFromEuler(eu);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],lead=side==='R';
      v1.set(sg*.22,.75,.65).multiplyScalar(reach).addScaledVector(v2.set(sg*.42,-.85,.3),press).addScaledVector(v2.set(sg*.14,-1,.04),1-reach-press);
      v3.set(sg*.05,.6,.8).multiplyScalar(reach).addScaledVector(v2.set(sg*.05,-.95,.25),press).addScaledVector(v2.set(sg*.06,-.96,.25),1-reach-press);
      this.arm(side,v1,v2.copy(v3));this.curl(side,.4);
      eu.set(.1*reach-(lead?1.7:.25)*knee,0,-sg*(r.spread-.08),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,.25+(lead?1.5:.5)*knee);this.get('foot'+side).setFromAxisAngle(X,.5*(1-smoothstep(.6,.95,u)));
    }
    this.get('spine').setFromAxisAngle(X,.12+.25*press);this.get('head').setFromAxisAngle(X,-.3*reach-.2*press);
    this.root.set(0,0,0);
    this.solve();
  }
  /** Crouched, arms over the head. */
  cower(t) {
    this.reset();
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side];
      eu.set(side==='L'?-1.75:-.55,0,-sg*(r.spread-.1),'YXZ');
      this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,side==='L'?1.95:2.05);
      this.get('foot'+side).setFromAxisAngle(X,side==='L'?-.2:.55);
      this.arm(side,v1.set(sg*.35,.35,.85),v2.set(-sg*.35,.75,-.55));
    }
    this.get('spine').setFromAxisAngle(X,.45+Math.sin(t*9)*.012);this.get('chest').setFromAxisAngle(X,.35);this.get('neck').setFromAxisAngle(X,.3);this.get('head').setFromAxisAngle(X,.25);
    this.ground();
  }
  /** Knocked down: 0 standing .. 1 prone (negative turn) or supine. */
  fall(k,turn=1) {
    this.reset();
    const a=smoothstep(0,.85,k),bounce=Math.sin(clamp((k-.8)/.2,0,1)*Math.PI)*.04;
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side];
      eu.set(-.5*Math.sin(a*Math.PI)-(side==='L'?.28:.08)*a,0,-sg*(r.spread-.16),'YXZ');
      this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,.8*Math.sin(a*Math.PI)+(side==='L'?.55:.12)*a);
      this.arm(side,v1.set(sg*(.35+.55*a),-.8+.55*a,-.35*a+.25*(1-a)),v2.set(sg*(.2+.35*a),-.5+.7*a,.15-.3*a));
    }
    this.get('spine').setFromAxisAngle(X,-.15*Math.sin(a*Math.PI));
    this.get('head').setFromAxisAngle(X,.25*Math.sin(a*Math.PI)-.1*a).multiply(q0.setFromAxisAngle(Y,.4*a));
    this.get('hips').setFromAxisAngle(X,-a*Math.PI/2*.97*turn);
    if (turn<0) {
      // Brace, buckle at the knees and let one shoulder hit first.
      const fold=Math.sin(a*Math.PI);
      this.rot('thighL',X,-.64*fold);
      this.rot('shinL',X,.6*fold);
      this.rot('chest',Y,.32*fold);
      this.rot('head',Y,.87*a);
      this.arm('L',v1.set(.54,-.64+.98*a,.45+.46*fold),v2.set(.73,-.48,.12));
      this.arm('R',v1.set(-.32,-.7+.41*a,.3+.48*fold),v2.set(-.51,-.49,.05));
    }
    this.ground();
    this.root.y=lerp(this.root.y,.14-this.offset[0].y+bounce,smoothstep(.45,.95,k));
    this.root.z=-a*.35*turn;
    this.solve();
  }

  /** Two-bone IK: put a hand at a model-space point. pole points where the elbow should go. */
  reach(side,point,pole,handQ=null) {
    const ui=this.index.get('upperarm'+side),fi=this.index.get('forearm'+side),hi=this.index.get('hand'+side),r=this.rest[side];
    const shoulder=this.wp[ui],d=v0.copy(point).sub(shoulder);
    const L=clamp(d.length(),.12,(r.lu+r.lf)*.995);
    d.normalize();
    const cosA=clamp((r.lu*r.lu+L*L-r.lf*r.lf)/(2*r.lu*L),-1,1),A=Math.acos(cosA);
    const bend=v1.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
    const elbow=v2.copy(d).multiplyScalar(Math.cos(A)).addScaledVector(bend,Math.sin(A)); // unit upper direction
    const pu=this.wq[this.parent[ui]];
    q1.copy(pu).invert();
    this.q[ui].setFromUnitVectors(r.upper,v3.copy(elbow).applyQuaternion(q1));
    this.wq[ui].multiplyQuaternions(pu,this.q[ui]);
    this.wp[fi].copy(this.offset[fi]).applyQuaternion(this.wq[ui]).add(shoulder);
    const fore=v3.copy(shoulder).addScaledVector(d,L).sub(this.wp[fi]).normalize();
    q1.copy(this.wq[ui]).invert();
    this.q[fi].setFromUnitVectors(r.fore,fore.applyQuaternion(q1));
    this.wq[fi].multiplyQuaternions(this.wq[ui],this.q[fi]);
    this.wp[hi].copy(this.offset[hi]).applyQuaternion(this.wq[fi]).add(this.wp[fi]);
    if (handQ) {
      q1.copy(this.wq[fi]).invert();
      this.q[hi].multiplyQuaternions(q1,handQ);
      this.wq[hi].copy(handQ);
    }
  }
}
