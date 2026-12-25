// How the people of the street walk, jog and run. The Poser's joint curves give the body's motion; here each planted foot is then held to
// the ground: it lands on the heel, lies flat, rolls over the ball and leaves, and the ground passes under it at exactly the speed the
// figure is moved. So a step has its natural length (a longer one at a faster pace, 110 to 115 steps a minute walking, 165 to 180 running)
// and nothing slides. Used once, when the clips are baked; no cost in play.
import {Quaternion,Vector3} from 'three';
import {legTo} from './feet.js';
import {clamp,lerp,smoothstep} from '../core/math.js';

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1),TAU=Math.PI*2;
/**
 * speed: metres a second the curves are for; stride: metres in two steps for a leg of .9 m; duty: share of the cycle a foot is down;
 * bob: rise and fall of the hips; strike, off: pitch of the foot as it lands (toe up) and leaves (heel up); swing: of the arms;
 * bend: more at the elbow; stoop: lean of the back; wide: feet apart; roll: of the hips and shoulders; toes: turned out.
 */
export const GAITS={
  walk:{speed:1.32,stride:1.34,duty:.62,bob:.017,strike:.34,off:1.08,swing:1,bend:0,stoop:.01,wide:0,roll:1,toes:.1},
  brisk:{speed:1.6,stride:1.55,duty:.6,bob:.021,strike:.4,off:1.15,swing:1.3,bend:.22,stoop:.05,wide:-.01,roll:.8,toes:.06},
  stroll:{speed:1,stride:1.12,duty:.65,bob:.011,strike:.22,off:.85,swing:.62,bend:.12,stoop:.16,wide:.02,roll:1.2,toes:.2},
  amble:{speed:1.16,stride:1.24,duty:.64,bob:.014,strike:.28,off:.98,swing:.8,bend:-.08,stoop:-.04,wide:.035,roll:1.7,toes:.22},
  // After a hard fall: short steps, the weight taken quickly off the left leg.
  hobble:{speed:1,stride:1.02,duty:.62,bob:.02,strike:.2,off:.6,swing:.5,bend:.3,stoop:.2,wide:.02,roll:1.8,toes:.18,limp:.16},
  jog:{speed:3.1,stride:2.1,duty:.34,bob:.04,strike:.12,off:.85,swing:.8,bend:0,stoop:.05,wide:-.02,roll:.8,toes:.05,run:true},
  run:{speed:5,stride:3.2,duty:.25,bob:.045,strike:.05,off:1,swing:1,bend:0,stoop:.13,wide:-.02,roll:.9,toes:.04,run:true},
};

const heel=new Vector3(),v=new Vector3(),pole=new Vector3(),q=new Quaternion(),up=new Quaternion();
const fract=t=>t-Math.floor(t);

/** Get a gait ready for one skeleton: {stride, pose(u)}. u 0..1, the left heel lands at 0. */
export function gaitFor(poser,style) {
  const g={...GAITS.walk,...style},p=poser,i=n=>p.index.get(n),leg=p.offset[i('shinL')].length()+p.offset[i('footL')].length();
  const size=leg/.823,stride=g.stride*size;
  // The sole, from the ankle, in the foot's own axes: under the heel and under the ball.
  const sole=side=>{
    const f=p.at[i('foot'+side)],t=p.at[i('toe'+side)];
    return {heel:new Vector3(0,-f.y,-.05*size),ball:new Vector3(t.x-f.x,-f.y,t.z-f.z)};
  };
  const soles={L:sole('L'),R:sole('R')};
  /** Pitch of the foot through its time on the ground: toe up on landing, flat, heel up to leave. Positive is heel up. */
  const pitch=s=>s<.2?-g.strike*(1-smoothstep(0,.2,s)):g.run?g.off*smoothstep(.42,1.04,s)**1.3:g.off*(.3*smoothstep(.5,.82,s)+.7*smoothstep(.76,1.04,s));
  const body=u=>{
    const sway=0,c=Math.cos(u*TAU),s=Math.sin(u*TAU);
    p.locomotion({speed:g.speed,phase:u,sway});
    p.rot('spine',X,g.stoop*.6);p.rot('chest',X,g.stoop*.6);p.rot('neck',X,-g.stoop*.5);p.rot('head',X,-g.stoop*.45);
    p.rot('hips',Z,-s*.02*(g.roll-1));p.rot('chest',Z,s*.03*(g.roll-1));p.rot('chest',Y,c*.05*(g.swing-1));
    if (g.limp) {const k=.5+.5*c;p.rot('spine',Z,-g.limp*k);p.rot('chest',X,g.limp*.6*k);p.rot('head',Z,g.limp*.5*k);}
    // The arms: swing scaled about where they hang, never both alike.
    for (const side of 'LR') {
      const k=side==='L'?1:-1,a=-Math.cos(TAU*(u+(k>0?0:.5)-.95));
      if (g.run) continue;
      const lag=side==='L'?1:.86,A=(.2+.07*g.speed)*(g.swing-1)*lag,out=k*.03*(g.wide>0?1:0);
      p.get('upperarm'+side).premultiply(q.setFromAxisAngle(X,-A*a)).premultiply(q.setFromAxisAngle(Z,out));
      p.get('forearm'+side).premultiply(q.setFromAxisAngle(X,-(g.bend+(side==='L'?0:.05))));
    }
    p.root.set(p.root.x*(1+.5*(g.roll-1)),0,0);
    p.solve();
  };
  const phase=(u,side)=>fract(u+(side==='L'?0:.5));
  let front=0; // where the ball of a landing foot lies ahead of the hips
  const apart=side=>(side==='L'?1:-1)*(.055*size+Math.max(-.02,g.wide));
  /** The ankle of a foot that is s through its stance, and the foot's turn. */
  function planted(side,s,out,turn) {
    const a=pitch(s),so=soles[side],z=front-s*g.duty*stride,k=side==='L'?1:-1;
    turn.setFromAxisAngle(Y,k*g.toes).multiply(up.setFromAxisAngle(X,a));
    // Heel and ball lie a sole apart on the ground; whichever bears is fixed there, and the ankle turns about it.
    const base=out.set(apart(side),0,z);
    if (a<0) {
      heel.copy(so.heel).sub(so.ball).setY(0).applyAxisAngle(Y,k*g.toes);base.add(heel);
      return base.sub(v.copy(so.heel).applyQuaternion(turn));
    }
    return base.sub(v.copy(so.ball).applyQuaternion(turn));
  }
  const at={L:new Vector3(),R:new Vector3()},foot={L:new Quaternion(),R:new Quaternion()},down={};
  const e0=new Vector3(),e1=new Vector3(),d0=new Vector3(),d1=new Vector3(),turn=new Quaternion(),q0=new Quaternion(),q1=new Quaternion();
  /** Both ankles at u: planted, or swinging between leaving and landing with the gait's own lift. */
  function ankles(u) {
    for (const side of 'LR') {
      const t=phase(u,side);
      down[side]=t<g.duty;
      if (t<g.duty) {planted(side,t/g.duty,at[side],foot[side]);continue;}
      const s=(t-g.duty)/(1-g.duty);
      planted(side,1,e0,q0);planted(side,0,e1,q1);
      // Leave and land with the speed the ankle has on the ground, rolling over the ball and coming down on the heel: a Hermite path
      // between, lifted to clear the ground.
      planted(side,.96,d0,turn);planted(side,.04,d1,turn);
      const k=(1-g.duty)/(g.duty*.04),h00=2*s**3-3*s*s+1,h10=s**3-2*s*s+s,h01=-2*s**3+3*s*s,h11=s**3-s*s,way=(a,b,c,d,soft)=>a*h00+(a-c)*k*soft*h10+b*h01+(d-b)*k*soft*h11;
      at[side].set(lerp(e0.x,e1.x,s)-(side==='L'?1:-1)*.012*Math.sin(s*Math.PI),0,way(e0.z,e1.z,d0.z,d1.z,g.run?.45:.8));
      const lift=g.run?lerp(.24,.42,smoothstep(2.6,5,g.speed))*size*Math.sin(Math.min(1,s/.86)*Math.PI)**1.2*(1-.35*s):.045*size*Math.sin(Math.min(1,s*1.25)*Math.PI)+.012*Math.sin(s*Math.PI);
      at[side].y=lerp(e0.y,e1.y,smoothstep(0,.85,s))+lift;
      // The foot keeps trailing as it leaves the ground, then levels and lifts its toe for the heel.
      const a=g.run?lerp(g.off*1.12,-g.strike,smoothstep(.18,.92,s)):lerp(g.off*(1+.06*Math.sin(Math.min(1,s*3)*Math.PI)),-g.strike,smoothstep(.06,.8,s));
      foot[side].setFromAxisAngle(Y,(side==='L'?1:-1)*g.toes*(1-.3*Math.sin(s*Math.PI))).multiply(up.setFromAxisAngle(X,a));
    }
  }
  // The hips ride as high as the legs allow, on a smooth wave: lowest with both feet down (walking) or in mid stance (running). Where the
  // feet land is what lets them ride highest: neither reaching ahead nor left behind.
  const wave=u=>g.run?-Math.cos(2*TAU*(u-g.duty*.5)):-Math.cos(2*TAU*u);
  const hips=[];
  for (let k=0;k<48;k++) {body(k/48);hips.push({L:p.wp[i('thighL')].clone(),R:p.wp[i('thighR')].clone()});}
  const ride=z=>{
    front=z;
    let high=Infinity;
    for (let k=0;k<48;k++) {
      ankles(k/48);
      for (const side of 'LR') {
        const hip=hips[k][side],a=at[side],L=leg*(down[side]?(g.run?.975:.997):.999);
        high=Math.min(high,a.y+Math.sqrt(Math.max(.01,L*L-(a.x-hip.x)**2-(a.z-hip.z)**2))-hip.y-g.bob*size*wave(k/48));
      }
    }
    return high;
  };
  let height=-Infinity,best=0;
  for (let z=.2;z<.75;z+=.01) {const h=ride(z*size);if (h>height) {height=h;best=z*size;}}
  front=best;
  return {
    stride,name:g,
    pose(u) {
      body(u);ankles(u);
      p.root.y=height+g.bob*size*wave(u);p.solve();
      for (const side of 'LR') {
        const f=i('foot'+side),toe=i('toe'+side),k=side==='L'?1:-1;
        p.wq[f].copy(foot[side]);
        pole.set(k*(.05+g.toes*.8),0,1).applyQuaternion(p.wq[0]);
        legTo(p,side,at[side],pole);
        // The toes stay on the ground while the heel rises, and trail a little after.
        const t=phase(u,side),a=2*Math.asin(clamp(foot[side].x,-1,1)),s=(t-g.duty)/(1-g.duty);
        p.q[toe].setFromAxisAngle(X,a>0?-Math.min(.95,a)*(t<g.duty?1:Math.max(0,1-s*2.2)):-a*.25);
      }
      p.solve();
    },
  };
}
