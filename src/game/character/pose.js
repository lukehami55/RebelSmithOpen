// Procedural human motion on the game skeleton. Every bone rests with an identity
// rotation (world axes: +z forward, +y up, +x left), so joint angles are direct.
// Leg curves follow published normal gait kinematics (hip, knee, ankle over one cycle).
import {Quaternion,Vector3,Euler,Matrix4} from 'three';
import {clamp,lerp,smoothstep} from '../core/math.js';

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
    const move=smoothstep(.05,.7,speed),run=smoothstep(2.1,3.6,speed),amp=move*lerp(clamp(.62+speed*.28,.55,1.08),clamp(.72+speed*.055,.8,1.1),run);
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
      // Arms swing against the leg on their own side.
      if (armsFree>0) {
        // Forward angle of the upper arm: opposite to the leg, elbows carried back when running.
        const swing=-(lerp(WALK.hip(p)-.14,(RUN.hip(p)-.3)*1.15,run))*amp*lerp(.95,1.1,run)-.22*run*move;
        const bend=lerp(.2,1.5,run)+Math.max(0,swing)*lerp(.55,.35,run)+.12*move*(1-run);
        const out=sg*lerp(.13,.2,run);
        v1.set(out,-Math.cos(swing),Math.sin(swing)).normalize();
        const a=swing+bend;
        v2.set(out*.25-sg*lerp(.02,.3,run)*Math.max(0,Math.sin(a)),-Math.cos(a),Math.sin(a)).normalize();
        this.arm(side,v1,v2);
      }
      this.curl(side,lerp(.5,1.0,run*move));
      this.get('clavicle'+side).setFromAxisAngle(Y,-sg*c*.05*amp);
    }
    // Torso counter-turns, stays over the feet, breathes.
    eu.set(-.02+breath-lerp(0,.04,run)*move,-dir*.5+c*.07*amp,s*.02*amp+lean*.12,'YXZ');
    this.get('spine').setFromEuler(eu);
    eu.set(.02+breath*1.4+lerp(0,.05,run)*move,-dir*.5+c*.07*amp,lean*.14,'YXZ');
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
  /**
   * In the water, the hips at their rest height. prone 0 upright .. 1 lying; phase in strokes; sub: under water,
   * pitch down positive; climb 0..1 while hauling out, else null.
   */
  swim({prone=0,phase=0,sprint=false,sub=false,pitch=0,time=0,climb=null,speed=0}) {
    if (climb!==null) return this.haul(climb);
    // Upright: an eggbeater kick, hands sculling at the surface.
    this.reset();
    const t=time*4.6,scull=Math.sin(time*2.9);
    eu.set(.14,0,Math.sin(time*1.3)*.03);this.get('hips').setFromEuler(eu);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],k=t+(side==='L'?0:Math.PI);
      eu.set(-.62+.26*Math.sin(k),sg*.12,-sg*(r.spread-.3-.08*Math.cos(k)),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,.95-.42*Math.sin(k+.6));
      this.get('foot'+side).setFromAxisAngle(X,.45);
      this.arm(side,v1.set(sg*(.72+.1*scull),-.42,.42),v2.set(sg*(.35+.35*scull),.0,.8));this.curl(side,.15);
    }
    this.get('spine').setFromAxisAngle(X,.06);this.get('head').setFromAxisAngle(X,-.16);
    if (prone>.001) {
      const keep=(this.hold ??=this.q.map(()=>new Quaternion()));
      this.q.forEach((q,i)=>keep[i].copy(q));
      this.reset();
      if (sub) this.breast(phase,pitch); else this.crawl(phase,sprint,time,speed);
      const k=smoothstep(0,1,prone);
      this.q.forEach((q,i)=>{const b=q0.copy(q);q.slerpQuaternions(keep[i],b,k);});
    }
    this.root.set(0,0,0);
    this.solve();
  }
  /** Front crawl, one cycle of both arms per turn of phase; lying on the water, +z of the body down. */
  crawl(phase,sprint,time,speed) {
    const a=phase*Math.PI*2,roll=-Math.sin(a)*(sprint?.5:.44),beats=sprint?3:2,amp=sprint?.3:.22;
    this.get('hips').setFromAxisAngle(X,1.41).multiply(q0.setFromAxisAngle(Y,roll));
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side],p=a+(side==='L'?0:Math.PI),s=Math.sin(p),c=Math.cos(p),kick=Math.sin(a*beats*2+(side==='L'?0:Math.PI));
      if (s>=0) { // under water: elbow high, hand down and back along the body
        this.arm(side,v1.set(sg*(.16+.2*s),c,s*.8),v2.set(-sg*.12*s,Math.cos(p+.55*s),Math.sin(p+.55*s)));
      } else { // over: elbow lifted out to the side, hand swinging past the ear
        this.arm(side,v1.set(sg*(.18-.62*s),c*.9+.1,s*.95),v2.set(sg*(.1+.1*s),.3+.8*c,.42+.5*s));
      }
      this.curl(side,.12);
      this.get('clavicle'+side).setFromAxisAngle(Z,sg*.22*Math.max(0,c));
      eu.set(amp*kick+.04,0,-sg*(r.spread-.05),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,.16+Math.max(0,-kick)*amp*1.5);
      this.get('foot'+side).setFromAxisAngle(X,.75+.15*kick);
    }
    this.get('spine').setFromAxisAngle(X,-.06).multiply(q0.setFromAxisAngle(Y,-roll*.35));
    this.get('chest').setFromAxisAngle(X,-.06).multiply(q0.setFromAxisAngle(Y,roll*.1));
    // Eyes ahead; every second stroke the face turns to breathe.
    const breathe=smoothstep(.35,.9,Math.sin(phase*Math.PI));
    this.get('neck').setFromAxisAngle(X,-.42).multiply(q0.setFromAxisAngle(Y,-roll*.4));
    this.get('head').setFromAxisAngle(Y,-breathe*.95).multiply(q0.setFromAxisAngle(X,-.36));
    void time;void speed;
  }
  /** Breaststroke below the surface: pull, gather, kick, glide. */
  breast(phase,pitch) {
    const u=phase-Math.floor(phase),out=smoothstep(.0,.26,u)*(1-smoothstep(.3,.5,u)),gather=smoothstep(.26,.46,u)*(1-smoothstep(.5,.68,u)),tuck=smoothstep(.22,.5,u)*(1-smoothstep(.52,.64,u)),whip=smoothstep(.5,.6,u)*(1-smoothstep(.64,.8,u));
    this.get('hips').setFromAxisAngle(X,1.5+pitch-.1*gather);
    for (const side of 'LR') {
      const sg=side==='L'?1:-1,r=this.rest[side];
      v1.set(sg*.13,1,.06).multiplyScalar(1-out-gather).addScaledVector(v2.set(sg*.85,.45,.25),out).addScaledVector(v2.set(sg*.5,-.62,.42),gather);
      v3.set(sg*.02,1,.04).multiplyScalar(1-out-gather).addScaledVector(v2.set(sg*.62,.6,.4),out).addScaledVector(v2.set(-sg*.34,.72,.5),gather);
      this.arm(side,v1,v2.copy(v3));this.curl(side,.1);
      eu.set(-.85*tuck+.06,sg*(.5*tuck+.2*whip),-sg*(r.spread-.05-.42*tuck-.38*whip),'YXZ');this.get('thigh'+side).setFromEuler(eu);
      this.get('shin'+side).setFromAxisAngle(X,.1+1.75*tuck+.25*whip);
      this.get('foot'+side).setFromAxisAngle(X,.75-1.0*tuck-.4*whip);
    }
    this.get('spine').setFromAxisAngle(X,-.08-.12*gather);this.get('chest').setFromAxisAngle(X,-.06-.1*gather);
    this.get('neck').setFromAxisAngle(X,-.3);this.get('head').setFromAxisAngle(X,-.28);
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
  /** Knocked down: 0 standing .. 1 flat on the back. */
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
    this.ground();
    // Lying: the back rests on the ground.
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
