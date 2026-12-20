// Where the feet go. The game moves a point; the body follows it with weight, and a foot that stands stays where it stands until it is
// lifted. Pure: no scene, only ground(x,z). A step is slow to leave, hangs, and comes down hard.
import {clamp,mix,smooth,wrap,Follow} from './rig.js';

export const WIDE=8.9,TOE=.15,LIFT=4.3; // half the stance, how far the toes point out, how high a foot is carried
const ease=s=>s*s*s*(s*(s*6-15)+10);

const foot=side=>({side,x:0,y:0,z:0,yaw:0,nx:0,ny:1,nz:0,h:0,pitch:0,swing:-1,time:1,from:null,to:null,high:LIFT,force:1,since:9,bed:{},read:-9});

export function createGait({onStep}={}) {
  const feet=[foot(1),foot(-1)],body={x:0,z:0,yaw:0,vx:0,vz:0,spin:0},fx=new Follow(.55,.95,.6),fz=new Follow(.55,.95,.6),fy=new Follow(.42,.95,.4);
  let last=1,rest=0,px=0,pz=0,vx=0,vz=0,clock=0,queue=null;
  const at=(out,x,z,yaw,side,wide=WIDE)=>{out.x=x+Math.cos(yaw)*side*wide+Math.sin(yaw)*.6;out.z=z-Math.sin(yaw)*side*wide+Math.cos(yaw)*.6;out.yaw=yaw+side*TOE;return out;};
  /** Height and lie of the ground under a sole: it rests on the higher of heel and toes, and gives with the slope up to a point. */
  function lie(f,x,z,yaw,ground) {
    const s=Math.sin(yaw),c=Math.cos(yaw),g=(a,b)=>ground(x+s*a+c*b,z+c*a-s*b);
    const m=g(1.5,0),h=g(-3,0),t=g(6.5,0),l=g(1.5,3),r=g(1.5,-3);
    const ahead=clamp((t-h)/9.5,-.6,.6),side=clamp((l-r)/6,-.5,.5);
    f.ahead=ahead;f.lean=side;
    f.y=Math.max(m,(h+t)/2,(l+r)/2);
    return f;
  }
  function plant(x,z,yaw,ground) {
    Object.assign(body,{x,z,yaw,vx:0,vz:0,spin:0});
    fx.set(x);fz.set(z);fy.set(yaw);
    px=x;pz=z;vx=vz=0;rest=0;queue=null;
    for (const f of feet) {Object.assign(f,foot(f.side));at(f,x,z,yaw,f.side);lie(f,f.x,f.z,f.yaw,ground);}
  }
  function lift(f,time,high=LIFT,force=1) {
    Object.assign(f,{swing:0,time,high,force,from:{x:f.x,y:f.y,z:f.z,yaw:f.yaw,ahead:f.ahead,lean:f.lean},to:{x:f.x,y:f.y,z:f.z,yaw:f.yaw}});
    last=f.side;
  }
  return {
    feet,body,
    get moving() {return feet.some(f=>f.swing>=0);},
    get speed() {return Math.hypot(body.vx,body.vz);},
    plant,
    /** One foot goes up and comes down hard, a little ahead. */
    stomp(side,{high=9.5,time=1.75,ahead=3}={}) {queue={side,high,time,ahead,force:2.6};},
    /** A step to catch the body: the way and how far. */
    catchStep(side,dx,dz,time=.8) {queue={side,high:2,time,dx,dz,force:1.5};},
    update(dt,want,ground,limp=0,held=false) {
      clock+=dt;
      // The speed asked for, read from how the point moves, without the jolt of a single frame.
      const jump=Math.hypot(want.x-px,want.z-pz)>30;
      if (!jump) {const k=1-Math.exp(-dt*3.5);vx+=((want.x-px)/dt-vx)*k;vz+=((want.z-pz)/dt-vz)*k;}
      px=want.x;pz=want.z;
      const x0=body.x,z0=body.z,y0=body.yaw,fast=Math.hypot(vx,vz);
      if (!held) {
        body.x=fx.step(want.x,dt);body.z=fz.step(want.z,dt);
        // it turns as its feet let it, never on the spot
        const stand=wrap((feet[0].yaw-TOE)-(feet[1].yaw+TOE))/2+feet[1].yaw+TOE,turn=wrap(want.yaw-body.yaw),most=Math.hypot(vx,vz)>1.2?2:.6;
        body.yaw=fy.step(body.yaw+clamp(turn,Math.min(0,-most-wrap(body.yaw-stand)),Math.max(0,most-wrap(body.yaw-stand))),dt);
      }
      body.vx=(body.x-x0)/dt;body.vz=(body.z-z0)/dt;body.spin=wrap(body.yaw-y0)/dt;
      const v=Math.hypot(body.vx,body.vz),aim=clamp(wrap(want.yaw-body.yaw),-.55,.55),Ts=mix(2.15,1.6,smooth(2,10.5,v))*(1+limp*.12),sw=Ts*.64,up=feet.find(f=>f.swing>=0);
      for (const f of feet) f.since+=dt;
      rest+=dt;
      if (!up && !held) {
        let next=null,time=sw,high=LIFT,force=1;
        if (queue) {next=feet.find(f=>f.side===queue.side);({time,high,force}=queue);next.extra=queue;queue=null;}
        else if (rest>=(v>1.2?Ts*.36:.3)*(1+limp*(last===1?.3:0))) {
          const off=f=>{const q=at({},body.x+body.vx*.5,body.z+body.vz*.5,body.yaw+aim,f.side);return Math.hypot(q.x-f.x,q.z-f.z)+Math.abs(wrap(q.yaw-f.yaw))*13;};
          const other=feet.find(f=>f.side!==last),same=feet.find(f=>f.side===last),a=off(other),b=off(same);
          if (v>1.2 || fast>1.5) next=other;else if (Math.max(a,b)>2.1) {next=a>=b*.8?other:same;time=1.2;high=LIFT*.75;force=.75;}
        }
        if (next) {lift(next,time,high,force);rest=0;}
      }
      for (const f of feet) if (f.swing>=0) {
        f.swing+=dt/f.time;
        const s=Math.min(1,f.swing),left=(1-s)*f.time;
        if (s<.72 || !f.set) { // the landing place is watched until the foot starts down
          const lead=left+(2*Ts-sw)/2,e=f.extra,yaw=body.yaw+(v>1.2?body.spin*Math.min(1.1,lead):aim);
          const q=at({},body.x+body.vx*lead,body.z+body.vz*lead,yaw,f.side);
          if (e?.ahead) {q.x+=Math.sin(yaw)*e.ahead;q.z+=Math.cos(yaw)*e.ahead;}
          if (e?.dx!==undefined) {q.x+=e.dx;q.z+=e.dz;}
          // never farther than the leg can carry it
          const dx=q.x-body.x,dz=q.z-body.z,d=Math.hypot(dx,dz),most=WIDE+11.5;
          if (d>most) {q.x=body.x+dx/d*most;q.z=body.z+dz/d*most;}
          if (f.set) {const k=1-Math.exp(-dt*9);f.to.x+=(q.x-f.to.x)*k;f.to.z+=(q.z-f.to.z)*k;f.to.yaw+=wrap(q.yaw-f.to.yaw)*k;}
          else {Object.assign(f.to,q);f.set=true;}
          lie(f.to,f.to.x,f.to.z,f.to.yaw,ground);
        }
        // along: late to leave, early to arrive; up: a slow heave, a hang, a fall
        const g=ease(clamp((s-.06)/.86,0,1)),top=f.high,h=s<.5?ease(s/.5):1-((s-.5)/.5)**2.5;
        f.x=mix(f.from.x,f.to.x,g);f.z=mix(f.from.z,f.to.z,g);f.yaw=f.from.yaw+wrap(f.to.yaw-f.from.yaw)*g;
        f.ahead=mix(f.from.ahead,f.to.ahead,g);f.lean=mix(f.from.lean,f.to.lean,g);
        const line=mix(f.from.y,f.to.y,g),over=ground(f.x,f.z)+.6*h;
        f.h=Math.max(0,h*top);
        f.y=Math.max(line+f.h,h>.2?over:-1e9);
        // heel first off, toes hang, heel first down
        f.pitch=s<.3?mix(f.back ?? 0,.62,smooth(0,.3,s)):mix(.62,-.16,smooth(.3,.9,s));
        if (f.swing>=1) {
          Object.assign(f,{swing:-1,set:false,h:0,x:f.to.x,z:f.to.z,y:f.to.y,yaw:f.to.yaw,ahead:f.to.ahead,lean:f.to.lean,since:0,read:-9,extra:null});
          rest=0;
          onStep?.({side:f.side>0?'L':'R',x:f.x,y:f.y,z:f.z,force:f.force*(1+v*.045)});
        }
      } else {
        // the sole comes flat after the heel; the heel comes up when the body has gone on
        const s=Math.sin(body.yaw),c=Math.cos(body.yaw),behind=-((f.x-body.x)*s+(f.z-body.z)*c);
        f.back=smooth(4.5,12,behind)*.62;
        f.pitch=mix(-.16,f.back,smooth(0,.2,f.since));
        if (f.since>.2) {
          f.pitch=f.back;
          // the ground may change under it: a finer survey arrives, a street breaks up
          if (clock-f.read>.25) {f.read=clock;lie(f.bed,f.x,f.z,f.yaw,ground);}
          const k=1-Math.exp(-dt*5);
          f.y+=(f.bed.y-f.y)*k;f.ahead+=(f.bed.ahead-f.ahead)*k;f.lean+=(f.bed.lean-f.lean)*k;
        }
      }
    },
  };
}
