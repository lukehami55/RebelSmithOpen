// Feet that stay where they are put. The gait (pose.js) says when a foot is on the ground; from heel strike to toe-off
// that foot keeps its place in the world and the leg reaches for it (two bones, knee forward), whatever the body does.
// Each foot also finds the ground under it, so steps, kerbs and slopes are stood on, and the hips sink to let the lower
// leg reach. Works in the figure's own space; world(x,y,z) and model(x,y,z) convert.
import {Quaternion,Vector3} from 'three';
import {clamp,smoothstep} from '../core/math.js';

const v0=new Vector3(),v1=new Vector3(),v2=new Vector3(),v3=new Vector3(),q0=new Quaternion(),q1=new Quaternion();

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
  const keep=q1.copy(p.wq[f]);
  const L1=p.offset[s].length(),L2=p.offset[f].length(),hip=p.wp[t],d=v2.copy(target).sub(hip),reach=d.length(),L=clamp(reach,.12,(L1+L2)*.999);
  d.normalize();
  const A=Math.acos(clamp((L1*L1+L*L-L2*L2)/(2*L1*L),-1,1)),bend=v3.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
  const knee=new Vector3().copy(d).multiplyScalar(Math.cos(A)).addScaledVector(bend,Math.sin(A)).multiplyScalar(L1).add(hip);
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
  const legs={L:{lock:null,w:0,was:0,seen:false},R:{lock:null,w:0,was:0,seen:false}};
  const at=new Vector3(),pole=new Vector3(),aimAt=new Vector3(),proc={L:new Vector3(),R:new Vector3()};
  let ready=false;
  return {
    legs,
    /** Forget every planted foot (a jump, a seat, a swim, a teleport). */
    reset() {for (const l of Object.values(legs)) {l.lock=null;l.w=0;}ready=false;},
    /**
     * After the gait has posed p and solved it. phase: of the gait; run 0..1; speed m/s; moving: legs are stepping.
     * world(v)/model(v) convert in place; ground(x,z,y) -> height or null. Returns how far the hips were lowered.
     */
    update(p,{phase,run,speed,dt,world,model,ground,still=false}) {
      const stanceEnd=.62-.26*run;
      // Where the gait wants each ankle, and the ground under it.
      let drop=0;
      const want={};
      for (const side of 'LR') {
        const f=p.index.get('foot'+side);
        proc[side].copy(p.wp[f]);
        const wp=world(at.copy(p.wp[f])),g=ground(wp.x,wp.z,wp.y+.5);
        // The ankle stands as high above the ground under it as the gait has it above the floor.
        const lift=g===null?0:g-world(v3.set(0,0,0)).y;
        want[side]={lift,ankle:proc[side].clone()};
        if (-lift>drop) drop=Math.min(.32,-lift);
      }
      const l={L:legs.L,R:legs.R};
      for (const side of 'LR') {
        const leg=l[side],u=((phase+(side==='L'?0:.5))%1+1)%1,stance=still?1:u<stanceEnd?1:0;
        // Planted from heel strike; let go a little before toe-off, and at once if the leg cannot reach.
        const hold=still?1:smoothstep(0,.05,u)*(1-smoothstep(stanceEnd-.1,stanceEnd,u));
        if (stance && !leg.lock && (!ready || u<.12 || still)) {
          const a=world(at.copy(want[side].ankle));
          leg.lock={x:a.x,z:a.z,lift:want[side].lift};
        }
        if (!stance || speed>9) leg.lock=null;
        // Standing a while, a foot left wide is brought in under the hip.
        if (still && leg.lock) {const a=world(at.copy(want[side].ankle)),k=Math.min(1,dt*3.5);leg.lock.x+=(a.x-leg.lock.x)*k;leg.lock.z+=(a.z-leg.lock.z)*k;}
        leg.w=leg.lock?hold:0;
      }
      ready=true;
      // Hips down for the lower foot.
      const sink=Math.max(0,drop);
      p.root.y-=sink;
      p.solve();
      for (const side of 'LR') {
        const leg=l[side],f=p.index.get('foot'+side),w=want[side];
        aimAt.copy(p.wp[f]);
        aimAt.y+=w.lift+sink;
        if (leg.w>.001) {
          const m=model(at.set(leg.lock.x,0,leg.lock.z));
          aimAt.x+=(m.x-aimAt.x)*leg.w;aimAt.z+=(m.z-aimAt.z)*leg.w;
        }
        if (Math.abs(aimAt.x-p.wp[f].x)+Math.abs(aimAt.y-p.wp[f].y)+Math.abs(aimAt.z-p.wp[f].z)<1e-4) continue;
        const t=p.index.get('thigh'+side);
        pole.set(p.wp[t].x*.4,0,1);
        const short=legTo(p,side,aimAt,pole);
        if (short>.04 && leg.lock) leg.lock=null; // stretched past its length: it steps
      }
      p.solve();
      return sink;
    },
  };
}
