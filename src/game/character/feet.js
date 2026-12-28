// Feet that stay where they are put. The gait (gait.js) says when a foot is on the ground; from heel strike to toe-off
// that foot keeps its place in the world and the leg reaches for it (two bones, knee forward), whatever the body does.
// Each foot also finds the ground under it, so steps, kerbs and slopes are stood on, and the hips sink to let the lower
// leg reach. Works in the figure's own space; world(x,y,z) and model(x,y,z) convert.
import {Quaternion,Vector3} from 'three';
import {clamp,smoothstep} from '../core/math.js';

const v0=new Vector3(),v1=new Vector3(),v2=new Vector3(),v3=new Vector3(),q0=new Quaternion(),q1=new Quaternion();
const keep=new Quaternion(),knee=new Vector3();

/** Turn bone i so that its child at `child` points at `to` (both model space), keeping its twist. */
function aim(p,i,child,to) {
  const from=v0.copy(p.wp[child]).sub(p.wp[i]).normalize(),want=v1.copy(to).sub(p.wp[i]).normalize();
  q0.setFromUnitVectors(from,want);
  p.wq[i].premultiply(q0);
  const parent=p.parent[i];
  p.q[i].copy(q1.copy(p.wq[parent]).invert().multiply(p.wq[i]));
}

/** Two-bone leg to put the ankle at `target` (model space); pole: where the knee goes. Returns how far it fell short. */
export function legTo(p,side,target,pole) {
  const t=p.index.get('thigh'+side),s=p.index.get('shin'+side),f=p.index.get('foot'+side);
  // aim() uses q1 as scratch. Keep the ankle orientation separate.
  keep.copy(p.wq[f]);
  const L1=p.offset[s].length(),L2=p.offset[f].length(),hip=p.wp[t],d=v2.copy(target).sub(hip),reach=d.length(),L=clamp(reach,.12,(L1+L2)*.999);
  d.normalize();
  const A=Math.acos(clamp((L1*L1+L*L-L2*L2)/(2*L1*L),-1,1)),bend=v3.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
  knee.copy(d).multiplyScalar(Math.cos(A)).addScaledVector(bend,Math.sin(A)).multiplyScalar(L1).add(hip);
  aim(p,t,s,knee);
  p.wq[s].multiplyQuaternions(p.wq[t],p.q[s]);
  p.wp[s].copy(p.offset[s]).applyQuaternion(p.wq[t]).add(hip);
  p.wp[f].copy(p.offset[f]).applyQuaternion(p.wq[s]).add(p.wp[s]);
  aim(p,s,f,knee.copy(hip).addScaledVector(d,L));
  p.wp[f].copy(p.offset[f]).applyQuaternion(p.wq[s]).add(p.wp[s]);
  // The foot keeps the turn the gait gave it.
  p.wq[f].copy(keep);
  p.q[f].copy(q0.copy(p.wq[s]).invert().multiply(keep));
  return Math.max(0,reach-L);
}

export function createFeet() {
  const leg=()=>({lock:null,heel:false,w:0,ox:0,oz:0,gx:0,gz:0,step:0,target:new Vector3(),lift:0,up:0});
  const legs={L:leg(),R:leg()},at=new Vector3(),pole=new Vector3(),sole=new Vector3();
  let ready=false,resting=false,pivot=null;
  return {
    legs,
    reset() {for (const l of Object.values(legs)) {l.lock=null;l.w=l.lift=l.ox=l.oz=l.gx=l.gz=l.step=l.up=0;}ready=resting=false;pivot=null;},
    /** After locomotion and FK. duty: share of a cycle a foot is down; back: the cycle runs backwards. world/model are rigid transforms in place. */
    update(p,{phase,duty=.6,speed,dt,world,model,ground,still=false,back=false}) {
      const end=duty,base=world(at.set(0,0,0)).y;
      if (!still) pivot=null;
      let sink=0;
      for (const side of 'LR') {
        const l=legs[side],f=p.index.get('foot'+side),t=p.index.get('thigh'+side),s=p.index.get('shin'+side),toe=p.index.get('toe'+side);
        const u=((phase+(side==='L'?0:.5))%1+1)%1,stance=still || u<end;
        // What bears is held, not the ankle over it: the heel until the sole is flat, then the ball, about which the heel rises.
        const heelY=v0.set(0,-p.at[f].y,-.055).applyQuaternion(p.wq[f]).y,toeY=v1.set(0,-p.at[toe].y,.06).applyQuaternion(p.wq[toe]).y+p.wp[toe].y-p.wp[f].y,
          ballY=v2.set(0,-p.at[toe].y,0).applyQuaternion(p.wq[toe]).y+p.wp[toe].y-p.wp[f].y;
        const a=world(at.copy(p.wp[f])),ax=a.x,az=a.z,onHeel=heelY<Math.min(toeY,ballY)-.004;
        const spot=heel=>{const b=world(heel?sole.copy(v0).add(p.wp[f]):sole.copy(p.wp[toe]));return b;};
        let b=spot(l.lock?l.heel:onHeel);
        // Pivot in small steps at rest. Never drag both feet along with a turn.
        const drift=l.lock?(b.x-l.lock.x)**2+(b.z-l.lock.z)**2:0;
        if (!stance || speed>9) {
          // It leaves from where it stood, and comes back to the step as it swings.
          if (l.lock) {l.gx=l.ox;l.gz=l.oz;}
          l.lock=null;l.step=0;if (pivot===l) pivot=null;
        }
        // Left too far behind by a turn or a stop, it is lifted and set down where it should be.
        if (l.lock && !l.step && (still?!pivot && drift>.08**2:drift>.3**2 || l.far)) {l.step=1e-3;if (still) pivot=l;}
        const air=stance?0:back?(1-u)/(1-end):(u-end)/(1-end),left=1-smoothstep(0,.6,air);
        if (stance && !l.lock && speed<=9) {
          l.lock={x:b.x+l.ox,z:b.z+l.oz};l.heel=onHeel;
          // Slowing from a run the foot in the air is wanted on the ground midway through a step: it is set down, not dragged there.
          if (ready && !(back?u>end-.12:u<.12) && !still && !resting) l.step=1e-3;
        }
        if (l.lock && l.heel!==onHeel) {
          // From heel to ball: it is held where it has come to lie.
          b=spot(onHeel);l.heel=onHeel;l.lock.x=b.x+l.ox;l.lock.z=b.z+l.oz;
        }
        l.w=!l.lock?0:still?1:smoothstep(0,.05,u)*(1-smoothstep(end-.1,end,u));
        let rise=0,hold=1;
        if (l.step) {
          l.step=Math.min(1,l.step+dt/.18);
          rise=.04*Math.sin(l.step*Math.PI);
          l.w=hold=1-smoothstep(0,1,l.step);
          if (l.step===1) {if (pivot===l) pivot=null;l.lock.x=b.x;l.lock.z=b.z;l.step=0;l.w=hold=1;}
        }
        if (l.lock) {l.ox=(l.lock.x-b.x)*hold;l.oz=(l.lock.z-b.z)*hold;}
        else {l.ox=l.gx*left;l.oz=l.gz*left;}
        a.set(ax+l.ox,world(at.copy(p.wp[f])).y,az+l.oz);
        // Sample the *planted* position, not the free gait's ankle, which
        // can cross a kerb while the shoe is still on the lower pavement.
        const g=ground(a.x,a.z,base+.06),lift=g==null?0:clamp(g-base,-.38,.42);
        const target=l.target.copy(model(a));
        l.lift+=(!ready || l.w>.9?1:Math.min(1,dt*16))*(lift-l.lift);
        target.y+=l.lift;
        if (l.w) {
          // The ankle rises with the roll of the sole, even on a stationary step.
          target.y+=(lift-Math.min(heelY,toeY,ballY)-target.y)*l.w;
        }
        // The last step of a stop, or the first of a start, is short; it is lifted all the same.
        l.up+=((stance?0:.05*Math.sin(Math.PI*air)*smoothstep(1.4,.6,speed))-l.up)*Math.min(1,dt*16);
        target.y+=rise+l.up;
        // Lower only as far as needed to reach either target at its actual
        // horizontal extension. This avoids dropping the body a full step.
        const hip=p.wp[t],reach=(p.offset[s].length()+p.offset[f].length())*.999;
        const horizontal=(target.x-hip.x)**2+(target.z-hip.z)**2;
        sink=Math.max(sink,hip.y-target.y-Math.sqrt(Math.max(0,reach*reach-horizontal)));
      }
      ready=true;resting=still;
      sink=Math.min(.32,sink);
      if (sink>0) {p.root.y-=sink;p.solve();}
      for (const side of 'LR') {
        const l=legs[side],f=p.index.get('foot'+side);
        if (p.wp[f].distanceToSquared(l.target)<1e-9) continue;
        pole.set(side==='L'?.04:-.04,0,1).applyQuaternion(p.wq[p.index.get('hips')]);
        l.far=legTo(p,side,l.target,pole)>.03;
      }
      p.solve();
      return sink;
    },
  };
}
