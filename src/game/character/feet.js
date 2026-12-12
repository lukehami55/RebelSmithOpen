// Feet that stay where they are put. The gait (pose.js) says when a foot is on the ground; from heel strike to toe-off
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
  const leg=()=>({lock:null,w:0,target:new Vector3(),lift:0});
  const legs={L:leg(),R:leg()},at=new Vector3(),pole=new Vector3();
  let ready=false,resting=false,pivot=null,step=0;
  return {
    legs,
    reset() {for (const l of Object.values(legs)) {l.lock=null;l.w=0;l.lift=0;}ready=resting=false;pivot=null;},
    /** After locomotion and FK. world/model are rigid transforms in place. */
    update(p,{phase,run,speed,dt,world,model,ground,still=false}) {
      const end=.62-.26*run,base=world(at.set(0,0,0)).y;
      if (!still) pivot=null;
      let sink=0;
      for (const side of 'LR') {
        const l=legs[side],f=p.index.get('foot'+side),t=p.index.get('thigh'+side),s=p.index.get('shin'+side);
        const u=((phase+(side==='L'?0:.5))%1+1)%1;
        const a=world(at.copy(p.wp[f])),stance=still || u<end;
        // Pivot in small steps at rest. Never drag both feet along with a turn.
        const drift=l.lock?(a.x-l.lock.x)**2+(a.z-l.lock.z)**2:0;
        if (!stance || speed>9 || drift>.48**2) {l.lock=null;if (pivot===l) pivot=null;}
        if (still && !pivot && l.lock && drift>.08**2) {pivot=l;step=0;}
        if (stance && !l.lock && speed<=9 && (!ready || u<.12 || still || resting)) l.lock={x:a.x,z:a.z};
        l.w=!l.lock?0:still?1:smoothstep(0,.05,u)*(1-smoothstep(end-.1,end,u));
        let rise=0;
        if (pivot===l) {
          step=Math.min(1,step+dt/.18);
          rise=.04*Math.sin(step*Math.PI);
          l.w=1-smoothstep(0,1,step);
          if (step===1) {pivot=null;l.lock.x=a.x;l.lock.z=a.z;l.w=1;}
        }
        if (l.w) {
          a.x+=(l.lock.x-a.x)*l.w;a.z+=(l.lock.z-a.z)*l.w;
        }
        // Sample the *planted* position, not the free gait's ankle, which
        // can cross a kerb while the shoe is still on the lower pavement.
        const g=ground(a.x,a.z,base+.06),lift=g==null?0:clamp(g-base,-.38,.42);
        const target=l.target.copy(model(a));
        l.lift+=(!ready || l.w>.9?1:Math.min(1,dt*16))*(lift-l.lift);
        target.y+=l.lift;
        if (l.w) {
          // Match the heel/toe contact used by Poser.ground. The ankle
          // rises with the roll of the sole, even on a stationary step.
          const toe=p.index.get('toe'+side);
          const heelY=v0.set(0,-p.at[f].y,-.055).applyQuaternion(p.wq[f]).y;
          const toeY=v1.set(0,-p.at[toe].y,.06).applyQuaternion(p.wq[toe]).y+p.wp[toe].y-p.wp[f].y;
          const ballY=v2.set(0,-p.at[toe].y,0).applyQuaternion(p.wq[f]).y+p.wp[toe].y-p.wp[f].y;
          target.y+=(lift-Math.min(heelY,toeY,ballY)-target.y)*l.w;
        }
        target.y+=rise;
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
        if (legTo(p,side,l.target,pole)>.04) l.lock=null;
      }
      p.solve();
      return sink;
    },
  };
}
