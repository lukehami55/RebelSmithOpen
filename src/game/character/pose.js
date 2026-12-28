// Procedural human motion on the game skeleton. Every bone rests with an identity
// rotation (world axes: +z forward, +y up, +x left), so joint angles are direct.
// Walking and running are recorded people's (gait.js); standing, falling, jumping and the rest are posed here.
import {Quaternion,Vector3,Euler,Matrix4} from 'three';
import {clamp,lerp,smoothstep} from '../core/math.js';
import {legTo} from './feet.js';
import {strokes} from './strokes.js';
import {LEG,cadenceOf,climbing,paceAt,strider,strideOf} from './gait.js';

export {cadenceOf,strideOf};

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
    this.legs=strider(this);
    this.held={at:{L:new Vector3(),R:new Vector3()},turn:{L:new Quaternion(),R:new Quaternion()}};
    this.stood={L:new Vector3(),R:new Vector3()};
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

  /** Aim an arm by directions relative to the chest; palm: how far the forearm, and as much again the wrist, turn the palm in. */
  arm(side,upper,fore,palm=.5) {
    const r=this.rest[side],u=this.get('upperarm'+side),f=this.get('forearm'+side);
    u.setFromUnitVectors(r.upper,v0.copy(upper).normalize());
    q1.copy(u).invert();
    f.setFromUnitVectors(r.fore,v0.copy(fore).normalize().applyQuaternion(q1));
    // Turn the palm toward the body, shared between forearm and wrist.
    const twist=(side==='L'?1:-1)*palm;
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

  /** Standing at ease, breathing. sway: seconds. */
  stand(sway=0,armsFree=true,ease=0) {
    this.reset();
    const breath=Math.sin(sway*1.7)*.012;
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side];
      this.get('thigh'+side).setFromEuler(eu.set(r.knee*.8,sg*.07,-sg*(r.spread-.045),'YXZ'));
      this.get('shin'+side).setFromAxisAngle(X,.05+(r.shin-r.knee)*.5);
      this.get('foot'+side).setFromEuler(eu.set(-.04,sg*.13,sg*(r.spread-.05),'YXZ'));
      if (armsFree) {
        const out=sg*.16,swing=-.04,a=swing+.25;
        this.arm(side,v1.set(out,-Math.cos(swing),Math.sin(swing)).normalize(),v2.set(out*.35,-Math.cos(a),Math.sin(a)).normalize(),.25);
      }
      this.curl(side,.6);
    }
    this.get('spine').setFromEuler(eu.set(-.02+breath,0,0,'YXZ'));this.get('chest').setFromEuler(eu.set(.02+breath*1.4,0,0,'YXZ'));
    this.get('neck').setFromAxisAngle(X,.02);this.get('head').setFromEuler(eu.set(-.03+Math.sin(sway*.43)*.02,Math.sin(sway*.31)*.12,0,'YXZ'));
    this.root.x=Math.sin(sway*.9)*.006;
    this.ground();
    if (!ease) return;
    // Left standing, the weight goes onto one leg and after a while onto the other: that hip out and up, the other knee slack, the shoulders
    // level again above it. The feet are held where they are by whoever poses them (feet.js, or here).
    const n=Math.floor(sway/7.3),u=sway/7.3-n,side=i=>Math.sin(i*2.4+.7)>0?1:-1,k=ease*lerp(side(n-1),side(n),smoothstep(0,.17,u))*(.82+.18*Math.sin(n*5.1)),slow=Math.sin(sway*.52)*ease;
    for (const s of 'LR') this.stood[s].copy(this.wp[this.index.get('foot'+s)]);
    const turn=this.held.turn;
    for (const s of 'LR') turn[s].copy(this.wq[this.index.get('foot'+s)]);
    this.root.x+=.062*k;this.root.y-=.014*Math.abs(k);this.root.z-=.008*ease;
    this.get('hips').premultiply(q0.setFromEuler(eu.set(.02*ease,-.08*k,.1*k,'YXZ')));
    this.get('spine').premultiply(q0.setFromEuler(eu.set(.03*ease,.04*k,-.12*k,'YXZ')));this.get('chest').premultiply(q0.setFromEuler(eu.set(.02*ease+.008*slow,.05*k,-.035*k,'YXZ')));
    this.get('head').premultiply(q0.setFromEuler(eu.set(-.03*ease+.03*slow,.1*Math.sin(n*3.3)*ease,.045*k,'YXZ')));
    if (armsFree) for (const s of 'LR') {const sg=s==='L'?1:-1;this.get('upperarm'+s).premultiply(q0.setFromEuler(eu.set(-.03*slow*sg-.04*ease,0,-.03*k,'YXZ')));this.get('forearm'+s).premultiply(q0.setFromAxisAngle(X,-.1*ease*(1+sg*k*.7)));}
    this.solve();
    for (const s of 'LR') {const f=this.index.get('foot'+s);this.wq[f].copy(turn[s]);legTo(this,s,this.stood[s],v3.set(s==='L'?.12:-.12,0,1));}
    this.solve();
  }
  /** Look aside (left positive) and down: head, neck and a little of the shoulders. */
  turnHead(yaw,pitch) {
    for (const [b,k] of [['chest',.18],['neck',.32],['head',.5]]) this.get(b).premultiply(q0.setFromEuler(eu.set(pitch*(b==='chest'?0:k),yaw*k,0,'YXZ')));
    this.solve();
  }
  /**
   * Standing, walking, running at `speed` m/s; phase 0..1 (left heel lands at 0). `sway` is time in seconds for breathing; ease: how far the weight has settled
   * on one leg when standing; `lean` into a corner; `dir` the way of travel from the way faced; back: walking backwards, which is walking forwards in reverse; own: steps as long as this body's legs make them; short: of how much of their length.
   */
  locomotion({speed=0,phase=0,sway=0,lean=0,dir=0,back=false,ease=0,armsFree=1,own=false,short=1,grade=0,rise=0}) {
    const move=smoothstep(.04,.75,speed);
    if (!move) {this.duty=.62;this.stand(sway,armsFree>0,ease);if (rise) {this.root.y+=rise;this.solve();}return this.lean(0,lean);}
    const ph=back?1-phase:phase,m=paceAt(speed),stride=speed*m.time*short*(own?this.legs.leg/LEG:1);
    // A stair or steep ground has steps of its own, less so at a run.
    const steep=smoothstep(.1,.55,Math.abs(grade))*(1-.6*smoothstep(2.6,4.5,speed));
    if (steep) climbing(m,steep,grade>0);
    this.duty=m.duty;
    const across=Math.sin(dir)**2*(m.duty>.5?1:0),hips=clamp(dir*.62,-.7,.7)*(1-.75*across);
    if (move<1) {
      this.stand(sway,armsFree>0,ease);
      const still=this.still ??= this.q.map(()=>new Quaternion()),feet=this.stood,x=this.root.x,y=this.root.y+rise;
      this.q.forEach((q,i)=>still[i].copy(q));
      for (const s of 'LR') feet[s].copy(this.wp[this.index.get('foot'+s)]);
      this.legs.pose(m,ph,stride,undefined,dir,armsFree>0,hips,grade,rise);
      this.q.forEach((q,i)=>q.slerp(still[i],1-move));
      this.root.set(this.root.x*move+x*(1-move),this.root.y*move+y*(1-move),this.root.z*move);this.solve();
      // A short step is a low one: the feet between where they stand and where they stride.
      for (const s of 'LR') {const at=this.legs.at[s];feet[s].set(lerp(feet[s].x,at.x,move),lerp(feet[s].y+rise+grade*at.z,at.y,move),at.z);
        legTo(this,s,feet[s],v3.set(s==='L'?.12:-.12,0,1));}
      this.solve();
    } else this.legs.pose(m,ph,stride,undefined,dir,armsFree>0,hips,grade,rise);
    this.lean(0,lean);
  }
  /** Tip the whole body over its feet, forward and to a side (left up is positive); the feet stay where they are and the head stays level. */
  lean(fore,side) {
    if (Math.abs(fore)+Math.abs(side)<1e-4) return;
    const h=this.wp[0].y,{at,turn}=this.held;
    for (const s of 'LR') {const f=this.index.get('foot'+s);at[s].copy(this.wp[f]);turn[s].copy(this.wq[f]);}
    const tip=q1.setFromEuler(eu.set(fore,0,-side,'YXZ'));
    this.root.x+=Math.sin(side)*h;this.root.z+=Math.sin(fore)*h*.75;this.root.y-=h*(2-Math.cos(side)-Math.cos(fore));
    this.q[0].premultiply(tip);
    this.get('head').premultiply(q0.setFromEuler(eu.set(-fore*.6,0,side*.7,'YXZ')));
    this.solve();
    for (const s of 'LR') {
      const f=this.index.get('foot'+s);this.wq[f].copy(turn[s]);
      legTo(this,s,at[s],v3.set(s==='L'?.08:-.08,0,1).applyQuaternion(this.wq[0]));
    }
    this.solve();
  }
  /** Set the hips height so the lower foot touches the ground. */
  ground() {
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
    this.root.y=-low;
    this.solve();
  }
  /** In the air. rise 1 going up .. -1 coming down; go: 0 from standing, 1 at a run; lead: the side whose leg goes ahead (1 left). */
  jump(k,rise,go=0,lead=1) {
    this.reset();
    const up=smoothstep(-.1,.9,rise),land=smoothstep(.1,-.9,rise),top=1-Math.max(up,land);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],first=sg===lead;
      // From a stand: legs trail, fold a little, reach for the ground. At a run: one knee driven ahead, the other leg left behind, then they pass.
      const still=[.12*up+.5*top+.42*land,.3*up+.95*top+.55*land],ran=first?[.95*up+.85*top+.55*land,1.25*up+.95*top+.4*land]:[-.42*up-.3*top+.12*land,.35*up+.95*top+.75*land];
      const hip=lerp(still[0],ran[0],go),knee=lerp(still[1],ran[1],go);
      this.get('thigh'+side).setFromEuler(eu.set(-hip,0,-sg*(r.spread-.05),'YXZ'));
      this.get('shin'+side).setFromAxisAngle(X,knee);
      this.get('foot'+side).setFromAxisAngle(X,.65*up+.4*top-.05*land+(hip-knee)*.25*land);
      // Arms go up with a standing jump and out to land; at a run they work against the legs.
      const fore=lerp(.75*up+.45*top+.3*land,first?-.55*up-.35*top+.05*land:.95*up+.7*top+.45*land,go),out=lerp(.2+.3*land,.2+.25*land,go),bend=lerp(.9*up+.7*top+.6*land,1.35*up+1.2*top+.9*land,go);
      this.arm(side,v1.set(sg*out,-Math.cos(fore),Math.sin(fore)),v2.set(sg*out*.5,-Math.cos(fore+bend),Math.sin(fore+bend)));this.curl(side,.8);
    }
    const twist=.14*go*lead*(1-land);
    this.get('hips').setFromEuler(eu.set(.05+.1*land,-twist,0));
    this.get('spine').setFromEuler(eu.set(.04+.12*top+.1*land,twist,0));this.get('chest').setFromEuler(eu.set(.03+.05*top,twist*.8,0));this.get('head').setFromEuler(eu.set(-.08-.1*top+.05*land,-twist*.6,0));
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
