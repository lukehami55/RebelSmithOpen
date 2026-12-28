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

const EDGE=.08,wide={edge:0,shift:0,y:0,tilt:0};
export function createFeet() {
  const leg=()=>({lock:null,heel:false,w:0,ox:0,oz:0,gx:0,gz:0,step:0,target:new Vector3(),lift:0,off:0,up:0,air:0,y:0,x0:0,z0:0,x1:0,z1:0,rx:1e9,rz:0,y1:0,sx:0,sz:0,edge:0,tilt:0,tilt1:0,clear:0});
  const legs={L:leg(),R:leg()},at=new Vector3(),pole=new Vector3(),sole=new Vector3(),low=new Vector3(),T=new Quaternion(),side3=new Vector3();
  /** The line of the ground through the footholds: how steep along the way of the steps, its height where the figure is over the figure's own, and how far steps are put ahead (+) of where the gait has them. */
  const line={grade:0,rise:0,fit:0};
  for (const l of [legs.L,legs.R]) Object.assign(l,{sole:new Quaternion(),px:0,pz:0,fx:0,fz:0,ahead:0,goal:0,stood:true});
  /** Critically damped: what is left of x after dt. */
  const lift={v:0},give={v:0},tip={v:0},spring=(s,x,w,dt)=>{const c=s.v+w*x,k=Math.exp(-w*dt);s.v=(s.v-w*c*dt)*k;return (x+c*dt)*k;};
  let sunk=0,ready=false,resting=false,pivot=null,was=null,body=null;
  /** The ground where a foot is to come down, its ankle at (x,z), pointing along (fx,fz): on a stair it is put whole on one tread, or as far as the tread goes. */
  function tread(ground,x,z,fx,fz,y,grade,toe,heel) {
    const h=s=>ground(x+fx*s,z+fz*s,y+.06+grade*s) ?? y,a=h(-heel-.07),b=h(toe+.07),mid=h(toe*.4),o=wide;
    o.edge=o.shift=0;o.y=mid;o.tilt=0;
    if (Math.abs(a-mid)<EDGE*.5 && Math.abs(b-mid)<EDGE*.5 && Math.abs(a-b)<EDGE*.5 && Math.abs(mid-y)<EDGE) {o.tilt=clamp((b-a)/(toe+heel+.14),-.45,.45);o.y=mid-o.tilt*toe*.4;return o;}
    // The edges next to the middle of the foot.
    const edge=way=>{let was=mid;for (let s=.04;s<.4;s+=.04) {const n=h(toe*.4+way*s);if (Math.abs(n-was)>EDGE) {let l=s-.04,r=s;for (let i=0;i<2;i++) {const m=(l+r)/2;if (Math.abs(h(toe*.4+way*m)-was)>EDGE) r=m;else l=m;}o.edge=Math.max(o.edge,Math.abs(n-was));o.up=n>was;return toe*.4+way*l;}was=n;}return way*9;};
    const front=edge(1),up=o.up,back=edge(-1);
    if (!o.edge) {o.tilt=clamp((b-a)/(toe+heel+.14),-.45,.45);o.y=mid-o.tilt*toe*.4;return o;}
    const f=front-.025-toe,k=back+.025+heel;
    // Too short a tread: the toes to the riser going up, the heel to it going down.
    o.shift=k>f?(front<9 && up?f:k):clamp(0,k,f);
    return o;
  }
  return {
    legs,line,
    /** Before locomotion: the height of that line where the figure is, over the figure's own now. */
    rise(y) {return line.rise=body===null?0:clamp(body-y,-.3,.3);},
    /** The same as a height of its own: on a stair it climbs evenly. */
    height:()=>body,
    reset() {for (const l of Object.values(legs)) {l.lock=null;l.w=l.lift=l.off=l.ox=l.oz=l.gx=l.gz=l.step=l.up=l.sx=l.sz=l.edge=l.tilt=l.clear=0;l.rx=1e9;}line.grade=line.rise=line.fit=0;ready=resting=false;pivot=was=body=null;sunk=give.v=tip.v=0;},
    /** After locomotion and FK. duty: share of a cycle a foot is down; back: the cycle runs backwards; dir: where the steps go, from ahead. world/model are rigid transforms in place. */
    update(p,{phase,duty=.6,speed,dt,world,model,ground,still=false,back=false,dir=0}) {
      const o=world(at.set(0,0,0)),base=o.y,bx=o.x,bz=o.z,end=duty,size=p.at[p.index.get('footL')].y/.09;
      const go=world(at.set(Math.sin(dir),0,Math.cos(dir))),gx=go.x-bx,gz=go.z-bz,TOE=p.at[p.index.get('toeL')].z-p.at[p.index.get('footL')].z+.07,HEEL=.06;
      // How fast it goes and steps, to know where the next foot will come down.
      const vx=was && dt>0?(bx-was.x)/dt:0,vz=was && dt>0?(bz-was.z)/dt:0,rate=was && dt>0?Math.abs(phase-was.phase-Math.round(phase-was.phase))/dt:0;
      was??={};was.x=bx;was.z=bz;was.phase=phase;
      if (!still) pivot=null;
      let sink=0;
      for (const side of 'LR') {
        const l=legs[side],f=p.index.get('foot'+side),t=p.index.get('thigh'+side),s=p.index.get('shin'+side),toe=p.index.get('toe'+side);
        const u=((phase+(side==='L'?0:.5))%1+1)%1,stance=still || u<end;
        // What bears is held, not the ankle over it: the heel until the sole is flat, then the ball, about which the heel rises.
        const heelY=v0.set(0,-p.at[f].y,-.055).applyQuaternion(p.wq[f]).y,toeY=v1.set(0,-p.at[toe].y,.06).applyQuaternion(p.wq[toe]).y+p.wp[toe].y-p.wp[f].y,
          ballY=v2.set(0,-p.at[toe].y,0).applyQuaternion(p.wq[toe]).y+p.wp[toe].y-p.wp[f].y;
        const own=p.wp[f].x*Math.sin(dir)+p.wp[f].z*Math.cos(dir),plane=line.rise+(still?0:line.grade*own);
        const a=world(at.copy(p.wp[f])),ax=a.x,ay=a.y,az=a.z,onHeel=heelY<Math.min(toeY,ballY)-.004;
        const spot=heel=>world(heel?sole.copy(v0).add(p.wp[f]):sole.copy(p.wp[toe]));
        // Which way the foot points on the ground.
        const n=side3.set(0,0,1).applyQuaternion(p.wq[f]).setY(0).normalize(),tip=world(at.set(n.x,0,n.z)),fx=tip.x-bx,fz=tip.z-bz;
        let b=spot(l.lock?l.heel:onHeel);
        // Pivot in small steps at rest. Never drag both feet along with a turn.
        const drift=l.lock?(b.x+l.sx-l.lock.x)**2+(b.z+l.sz-l.lock.z)**2:0;
        if (!stance || speed>9) {
          // It leaves from where it stood, and comes back to the step as it swings.
          if (l.lock) {l.gx=l.ox;l.gz=l.oz;l.x0=ax+l.ox;l.z0=az+l.oz;l.rx=1e9;l.clear=0;l.y-=l.tilt*l.ahead;l.y1=l.y;}
          l.lock=null;l.step=0;if (pivot===l) pivot=null;
        }
        const air=stance?0:back?(1-u)/(1-end):(u-end)/(1-end),left=1-smoothstep(0,.6,air);
        const place=(x,z)=>{const r=tread(ground,x,z,fx,fz,base+clamp(line.grade*((x-bx)*gx+(z-bz)*gz),-.5,.5),line.grade*(fx*gx+fz*gz),TOE,HEEL);l.sx=fx*r.shift;l.sz=fz*r.shift;l.edge=r.edge;l.tilt1=r.tilt;return r;};
        // Left too far behind by a turn or a stop, it is lifted and set down where it should be.
        if (l.lock && !l.step && (still?!pivot && drift>.08**2:drift>.3**2 || l.far)) {l.step=1e-3;if (still) pivot=l;place(ax,az);}
        if (!stance) {
          // Where it will come down: found as it leaves, and again when that turns out to be elsewhere.
          const T1=rate>.05?Math.min(.8,(1-air)*(1-end)/rate):0,m=p.legs.land[side],w=world(at.set(m.x,0,m.z)),x=w.x+vx*T1,z=w.z+vz*T1;
          if (l.rx>1e8 || air<.85 && Math.hypot(x-l.rx,z-l.rz)>(l.edge?.1:.05)) {const first=l.rx>1e8;l.rx=x;l.rz=z;const r=place(x,z);l.goal=r.y;if (first) {l.y1=r.y;l.px=l.sx;l.pz=l.sz;}}
          const k=Math.min(1,dt*(10+30*air));l.y1+=(l.goal-l.y1)*k;const fast=air>.8?1:k,tx=l.edge?l.rx+l.sx-x:0,tz=l.edge?l.rz+l.sz-z:0;l.px+=(tx-l.px)*fast;l.pz+=(tz-l.pz)*fast;
          l.x1=x+l.px;l.z1=z+l.pz;
        }
        if (stance && !l.lock && speed<=9) {
          if (!ready) place(ax,az);
          l.lock={x:b.x+l.ox,z:b.z+l.oz};l.heel=onHeel;
          // Slowing from a run the foot in the air is wanted on the ground midway through a step: it is set down, not dragged there.
          if (ready && !(back?u>end-.12:u<.12) && !still && !resting) l.step=1e-3;
        }
        if (l.lock && l.heel!==onHeel) {
          // From heel to ball: it is held where it has come to lie.
          l.ox=l.lock.x-b.x;l.oz=l.lock.z-b.z;b=spot(onHeel);l.heel=onHeel;l.lock.x=b.x+l.ox;l.lock.z=b.z+l.oz;
        }
        // From the ankle to what is held, the sole flat.
        {const h=l.ahead=l.heel?-.055:TOE-.07;l.fx=fx*h;l.fz=fz*h;}
        l.w=!l.lock?0:still?1:smoothstep(0,.05,u)*(1-smoothstep(end-.1,end,u));
        let rise=0,hold=1;
        if (l.step) {
          l.step=Math.min(1,l.step+dt/.18);
          rise=.04*Math.sin(l.step*Math.PI);
          l.w=hold=1-smoothstep(0,1,l.step);
          if (l.step===1) {if (pivot===l) pivot=null;l.lock.x=b.x+l.sx;l.lock.z=b.z+l.sz;l.step=0;l.w=hold=1;}
        }
        if (l.lock) {l.ox=(l.lock.x-b.x)*hold+l.sx*(1-hold);l.oz=(l.lock.z-b.z)*hold+l.sz*(1-hold);}
        else {const k=smoothstep(.1,.95,air);l.ox=l.gx*left+l.px*k;l.oz=l.gz*left+l.pz*k;}
        a.set(ax+l.ox,ay,az+l.oz);
        const target=l.target.copy(model(a));
        // On slanting ground the sole slants with it.
        l.tilt+=((stance && l.lock || air>.3?l.tilt1:0)-l.tilt)*Math.min(1,dt*14);
        const slant=Math.abs(l.tilt)>.004;
        low.copy(heelY<=toeY && heelY<=ballY?v0:toeY<ballY?v1.add(p.wp[toe]).sub(p.wp[f]):v2.add(p.wp[toe]).sub(p.wp[f]));
        const bear=v3.copy(onHeel?v0:v2.copy(p.wp[toe]).sub(p.wp[f])),lean=(low.x-bear.x)*n.x+(low.z-bear.z)*n.z;
        if (slant) {T.setFromAxisAngle(pole.set(n.z,0,-n.x),-Math.atan(l.tilt));p.wq[f].premultiply(T);low.applyQuaternion(T);target.x+=bear.x;target.z+=bear.z;bear.applyQuaternion(T);target.x-=bear.x;target.z-=bear.z;}
        l.sole.copy(p.wq[f]);
        // The ground under what bears; in the air the line from the tread it left to the one it goes to.
        let lift;
        if (stance) {const g=ground(b.x+l.ox,b.z+l.oz,base+.06);lift=g==null?0:clamp(g-base,-.38,.42);l.y=base+lift;}
        else {
          const dx=l.x1-l.x0,dz=l.z1-l.z0,d=dx*dx+dz*dz,k=d>.01?clamp(((ax+l.ox-l.x0)*dx+(az+l.oz-l.z0)*dz)/d,0,1):smoothstep(0,1,air);
          lift=clamp(l.y+(l.y1-l.y)*k-base,-.5,.6);
          // Over the edges between them, toes and heel.
          if ((l.edge || Math.abs(l.y1-l.y)>EDGE) && air>.04 && air<.985) {
            const over=smoothstep(0,.2,air)*(1-smoothstep(.85,1,air));
            for (const [h,s] of [[toeY,TOE],[heelY,-HEEL]]) {const g=ground(ax+l.ox+fx*s,az+l.oz+fz*s,base+.1+Math.max(0,lift));if (g!=null) l.clear=clamp(g+.02-base-(target.y-plane+lift+h),l.clear,.3);}
            rise+=l.clear*over;
          }
        }
        if (stance!==l.stood) {l.off=ready?l.lift-lift:0;l.stood=stance;}
        l.off*=!ready || l.w>.9?0:Math.max(0,1-dt*16);l.lift=lift+l.off;
        target.y+=l.lift-plane;
        if (l.w) {
          // The ankle rises with the roll of the sole, even on a stationary step.
          target.y+=(lift+l.tilt*lean-low.y-target.y)*l.w;
        }
        // The last step of a stop, or the first of a start, is short; it is lifted all the same.
        l.up+=((stance?0:.05*Math.sin(Math.PI*air)*smoothstep(1.4,.6,speed)*(1-smoothstep(.1,.3,Math.abs(line.grade))))-l.up)*Math.min(1,dt*16);
        target.y+=rise+l.up;l.air=air;
        // Lower only as far as needed to reach either target at its actual
        // horizontal extension. This avoids dropping the body a full step.
        const hip=p.wp[t],reach=(p.offset[s].length()+p.offset[f].length())*.999;
        const horizontal=(target.x-hip.x)**2+(target.z-hip.z)**2;
        sink=Math.max(sink,hip.y-target.y-Math.sqrt(Math.max(0,reach*reach-horizontal)));
      }
      ready=true;resting=still;
      follow(base,bx,bz,gx,gz,(vx*gx+vz*gz),still,back,dt);
      // Softly: a leg may be a hand short for a moment, the hips do not jump for it.
      sink=Math.min(.32,sink);sunk=sink<1e-4 && sunk<1e-3?0:Math.max(0,sink+spring(give,sunk-sink,sink>sunk?40:22,dt));const short=sink-sunk;sink=sunk;
      if (sink>0) {p.root.y-=sink;p.solve();}
      for (const side of 'LR') {
        const l=legs[side],f=p.index.get('foot'+side);
        if (p.wp[f].distanceToSquared(l.target)<1e-9 && Math.abs(l.tilt)<=.004) continue;
        p.wq[f].copy(l.sole);
        pole.set(side==='L'?.04:-.04,0,1).applyQuaternion(p.wq[p.index.get('hips')]);
        l.far=legTo(p,side,l.target,pole)>.03 && short<.01;
      }
      p.solve();
      return sink;
    },
  };
  /** Keep the line through the foot that bears and the one that comes next (or came last): the hips ride along it, not up each riser. */
  function follow(base,x,z,gx,gz,v,still,back,dt) {
    const {L,R}=legs,a=L.lock,b=R.lock,to=(l,air)=>({s:((air?l.x1:l.lock.x-l.fx)-x)*gx+((air?l.z1:l.lock.z-l.fz)-z)*gz,y:air?l.y1:l.y-l.tilt*l.ahead});
    let grade=0,want=base;
    // Standing: as high as the lower foot lets them.
    if (still && a && b) {const p=to(L),q=to(R);want=Math.min(p.y-L.tilt*p.s,q.y-R.tilt*q.s);}
    // Both feet in the air: as it was.
    if (!still && !a && !b) {grade=line.grade;want=body ?? base;} else if (!still) {
      const p=to(L,!a),q=to(R,!b),d=q.s-p.s;
      // Close together they do not tell how steep it is.
      grade=Math.abs(d)>.12?clamp((q.y-p.y)/d,-.95,.95):line.grade;
      const o=a && b?null:a?p:q;
      want=o?o.y-grade*o.s:(p.y+q.y)/2-grade*(p.s+q.s)/2;
      if (Math.abs(grade)<.004) grade=0;
    }
    line.grade=grade+spring(tip,line.grade-grade,17,dt);if (!grade && Math.abs(line.grade)<1e-3) line.grade=tip.v=0;
    if (body===null) {body=base;lift.v=0;}
    body=clamp(want,base-.3,base+.3)+spring(lift,body+line.grade*v*dt-clamp(want,base-.3,base+.3),15,dt);
    if (Math.abs(body-base)<1e-4 && !line.grade) {body=base;lift.v=0;}
    const l=a && b?null:a?R:L;
    line.fit+=((still || !l || !l.edge?0:(l.sx*gx+l.sz*gz)*(back?-1:1))-line.fit)*Math.min(1,dt*6);
  }
}
