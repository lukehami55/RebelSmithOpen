// How people walk, jog and run: steps taken from recorded people (steps.js), told as a few waves a joint, blended by speed. The recording says how the
// hips ride, the back turns, the arms swing and the foot travels through the air; the foot on the ground is then held to it: it lands on the heel,
// lies flat, rolls over the ball and leaves, and the ground passes under it at exactly the speed the figure is moved, so nothing slides.
// The player's body is posed by it every frame, the street's people when their clips are baked.
import {Euler,Quaternion,Vector3} from 'three';
import {legTo} from './feet.js';
import {CHANNELS,STEPS_DATA,WAVES} from './steps.js';
import {clamp,lerp,smoothstep} from '../core/math.js';

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),TAU=Math.PI*2,PER=1+WAVES*2;
const C=Object.fromEntries(CHANNELS.map((c,i)=>[c,i]));
const KEYS={};
for (const [name,k] of Object.entries(STEPS_DATA)) {
  const raw=atob(k.waves),w=new Float32Array(raw.length/2);
  for (let i=0;i<w.length;i++) w[i]=((raw.charCodeAt(i*2)|raw.charCodeAt(i*2+1)<<8)<<16>>16)/8192;
  KEYS[name]={...k,name,w};
}
const LADDER=['slow','walk','brisk','jog','run','sprint'].map(k=>KEYS[k]);
const mixed={a:LADDER[0],b:LADDER[1],k:0,duty:.6,time:1};
/** The two recorded paces a speed lies between, how far, and the share of a cycle a foot is down and the seconds of two steps there. */
export function paceAt(v,out=mixed) {
  let i=0;
  while (i<LADDER.length-2 && v>LADDER[i+1].v) i++;
  const a=out.a=LADDER[i],b=out.b=LADDER[i+1];
  let k=clamp((v-a.v)/(b.v-a.v),0,1);
  // Nobody half walks and half runs.
  if (i===2) k=smoothstep(.05,.9,k);
  out.k=k;out.duty=lerp(a.duty,b.duty,k);out.time=lerp(a.time,b.time,k);
  // Slower than any of them the steps come slower too; between brisk and jogging a walker's quicken.
  out.s=0;
  if (v<LADDER[0].v) out.time=a.time*Math.min(2.4,(a.v/Math.max(.02,v))**.42);
  return out;
}
/** Let a pace be that much (0..1) the one of a stair, up or down. */
export function climbing(m,much,up) {m.s=much;m.c=up?KEYS.up:KEYS.down;m.duty=lerp(m.duty,m.c.duty,much);return m;}
/** The leg, hip to ankle, that the lengths below are for. */
export const LEG=.878;
/** Metres covered by two steps, and cycles a second, at a speed. */
export const strideOf=v=>v*paceAt(v).time;
export const cadenceOf=v=>v<.05?0:1/paceAt(v).time;

/**
 * The street's gaits. from: whose steps (steps.js); speed: metres a second the clip is for; stride: metres in two steps for a leg of .9 m; duty: share
 * of the cycle a foot is down; swing: of the arms; bend: more at the elbow; stoop: lean of the back; wide: feet apart; roll: of the hips and shoulders;
 * toes: turned out.
 */
export const GAITS={
  walk:{from:'easy',speed:1.32,stride:1.38,swing:1.15},
  brisk:{from:'quick',speed:1.65,stride:1.62,swing:1.1,stoop:.03,toes:.07},
  stroll:{from:'slow',speed:1,stride:1.18,swing:.8,bend:.12,stoop:.13,wide:.012,roll:1.2,toes:.18},
  amble:{from:'loose',speed:1.2,stride:1.4,swing:.95,stoop:-.02,wide:.025,roll:1.5,toes:.18},
  // After a hard fall: short steps, the weight taken quickly off the left leg.
  hobble:{from:'slow',speed:1,stride:1.08,swing:.6,bend:.3,stoop:.16,wide:.02,roll:1.6,toes:.16,limp:.14},
  jog:{from:'jog',speed:3,stride:2.2},
  run:{from:'run',speed:5,stride:3.3},
};
for (const g of Object.values(GAITS)) g.duty=KEYS[g.from].duty;

const e=new Euler(0,0,0,'YXZ'),q=new Quaternion(),up=new Quaternion(),pel=new Quaternion(),che=new Quaternion(),hea=new Quaternion(),mid=new Quaternion(),heel=new Vector3(),v=new Vector3(),d=new Vector3(),pole=new Vector3(),u1=new Vector3(),f1=new Vector3();
const fract=t=>t-Math.floor(t),SIDES=['L','R'];
const sampled={L:new Float64Array(CHANNELS.length),R:new Float64Array(CHANNELS.length)},wave=new Float64Array(PER);
function sample(m,u,out) {
  wave[0]=1;
  for (let h=1;h<=WAVES;h++) {wave[h*2-1]=Math.cos(TAU*h*u);wave[h*2]=Math.sin(TAU*h*u);}
  const A=m.a.w,B=m.b.w,k=m.k,s=m.s,S=s?m.c.w:null;
  for (let c=0,i=0;c<CHANNELS.length;c++) {
    let a=0,b=0,o=0;
    for (let h=0;h<PER;h++,i++) {a+=A[i]*wave[h];if (k) b+=B[i]*wave[h];if (s) o+=S[i]*wave[h];}
    if (k) a+=(b-a)*k;
    out[c]=s?a+(o-a)*s:a;
  }
  return out;
}
const REACH=.05,SOFT=.008,TIP=.075,BEND=.6;
/** How far the toes themselves have tipped, the foot's heel up by a: they bend first. */
const tiptoe=a=>a<=BEND?0:(a-BEND)*.62;
const PLAIN={swing:1,bend:0,stoop:0,wide:0,roll:1,toes:.1,limp:0};

/** Least squares through [cos, sin, .., value]: a mean, a cosine and a sine, the waves held a little toward nothing. */
function wavefit(rows,col) {
  const M=[[0,0,0,0],[0,.6,0,0],[0,0,.6,0]];
  for (const r of rows) {const b=[1,r[0],r[1]];for (let i=0;i<3;i++) {for (let j=0;j<3;j++) M[i][j]+=b[i]*b[j];M[i][3]+=b[i]*r[col];}}
  for (let i=0;i<3;i++) for (let k=0;k<3;k++) if (k!==i) {const f=M[k][i]/M[i][i];for (let j=i;j<4;j++) M[k][j]-=f*M[i][j];}
  return [M[0][3]/M[0][0],M[1][3]/M[1][1],M[2][3]/M[2][2]];
}

/** One skeleton's legs: pose(mix, u, stride, style, dir) puts the poser to a moment of a step. */
export function strider(p) {
  const i=n=>p.index.get(n),leg=p.offset[i('shinL')].length()+p.offset[i('footL')].length(),size=leg/.823;
  // The sole, from the ankle, in the foot's own axes: under the heel and under the ball.
  const sole=side=>{const f=p.at[i('foot'+side)],t=p.at[i('toe'+side)];return {heel:new Vector3(0,-f.y,-.05*size),ball:new Vector3(t.x-f.x,-f.y,t.z-f.z),toe:new Vector3().subVectors(t,f),h:t.y};};
  const soles={L:sole('L'),R:sole('R')},at={L:new Vector3(),R:new Vector3()},foot={L:new Quaternion(),R:new Quaternion()},down={L:0,R:0},land={L:new Vector3(),R:new Vector3()};
  const e0=new Vector3(),e1=new Vector3(),turn=new Quaternion(),own=new Float64Array(CHANNELS.length);
  const bones={hips:i('hips'),spine:i('spine'),chest:i('chest'),neck:i('neck'),head:i('head')},thigh={L:i('thighL'),R:i('thighR')};
  /** The pitch of a planted foot from the recorded one: flat until the heel truly rises. */
  const pitch=(a,s)=>a<0?a*(1-smoothstep(.1,.3,s)):Math.max(0,a-.07*(1-smoothstep(.45,.85,s)));
  /** The ankle of a foot that is s through its stance, and its turn; z0: where the ball is at half stance. */
  function planted(side,s,a,x,z0,travel,toes,out,to) {
    const so=soles[side],k=side==='L'?1:-1;
    to.setFromAxisAngle(Y,k*toes).multiply(up.setFromAxisAngle(X,a));
    // Heel and ball lie a sole apart on the ground; whichever bears is fixed there, and the ankle turns about it.
    out.set(k*x,0,z0+(.5-s)*travel);
    if (a<0) {
      heel.copy(so.heel).sub(so.ball).setY(0).applyAxisAngle(Y,k*toes);
      return out.add(heel).sub(v.copy(so.heel).applyQuaternion(to));
    }
    // The heel rises about the joint of the toes, which lie on the ground; last of all it rolls over their tips.
    const tip=tiptoe(a),cs=Math.cos(tip),sn=Math.sin(tip),l=TIP*size;
    out.y+=so.h*cs+l*sn;out.z+=so.h*sn+l*(1-cs);
    return out.sub(v.copy(so.toe).applyQuaternion(to));
  }
  const place=new Map();
  /**
   * Where a pace of the recording puts the feet of this body: ahead of the hips at half stance, apart, and how high the hips ride. Height and
   * reach are each a mean and one wave twice a cycle, fitted so that the leg over a planted foot has the bend it had in the recording.
   */
  function spots(key) {
    let o=place.get(key);
    if (o) return o;
    const m={a:key,b:key,k:0,s:0},travel=key.duty*key.stride*leg,seen=[];let x=0;
    for (let s=.02;s<1;s+=.02) {
      const c=sample(m,s*key.duty,own),w=2*TAU*s*key.duty;
      planted('L',s,pitch(c[C.foot],s),0,0,travel,.1,v0,turn);
      x+=(c[C.ax]+c[C.px])*leg;
      seen.push([Math.cos(w),Math.sin(w),v0.y-(c[C.ay]+c[C.py])*leg,(c[C.az]+c[C.pz])*leg+p.offset[thigh.L].z-v0.z]);
    }
    const h=wavefit(seen,2),z=wavefit(seen,3);
    // A runner's hips keep most of the rise and fall they were recorded with.
    if (key.duty<.5) {h[1]*=.4;h[2]*=.4;}
    // At a sprint, and a little in a brisk walk, the foot comes down nearer under the body.
    z[0]-=REACH*smoothstep(.31,.245,key.duty)+(key.duty>.5?.012*smoothstep(.6,.585,key.duty):0);
    h[0]-=p.offset[bones.hips].y+p.offset[thigh.L].y;
    o={z,x:x/seen.length+p.offset[thigh.L].x-.024*size,h};
    place.set(key,o);return o;
  }
  const mix=(m,of)=>{const a=lerp(of(spots(m.a)),of(spots(m.b)),m.k);return m.s?lerp(a,of(spots(m.c)),m.s):a;};
  /** Height of the hips over the ground, and how far back of the recorded path they are, at u. */
  const height=(m,u)=>{const cs=Math.cos(2*TAU*u),sn=Math.sin(2*TAU*u);return mix(m,o=>o.h[0]+o.h[1]*cs+o.h[2]*sn);};
  const behind=(m,u)=>{const cs=Math.cos(2*TAU*u),sn=Math.sin(2*TAU*u);return mix(m,o=>o.z[1]*cs+o.z[2]*sn);};
  const v0=new Vector3();
  function put(b,world) { // local turn from a wanted one in the figure's space
    const a=p.parent[b];
    if (a<0) p.q[b].copy(world);else p.q[b].copy(q.copy(p.wq[a]).invert()).multiply(world);
    p.wq[b].copy(world);
  }
  /** Hips, back, head and arms at u. */
  function body(m,u,style,dir,armsFree) {
    const L=sample(m,fract(u),sampled.L),R=sample(m,fract(u+.5),sampled.R),r=style.roll,c=n=>L[C[n]];
    pel.setFromEuler(e.set(c('ppitch')+style.stoop*.3,c('pyaw')+dir,c('proll')*r));
    che.setFromEuler(e.set(c('cpitch')+style.stoop,c('cyaw')*(.5+.5*Math.max(.6,style.swing)),c('croll')*r-(r-1)*c('proll')*.5));
    hea.setFromEuler(e.set(c('hpitch')*.5+style.stoop*.2,c('hyaw')*.35,c('hroll')*.5));
    if (style.limp) {const k=.5+.5*Math.cos(u*TAU);che.multiply(q.setFromAxisAngle(d.set(.45,0,-1).normalize(),style.limp*k));}
    p.root.set(c('px')*leg*(1+.4*(r-1)),height(m,u)+c('py')*leg,c('pz')*leg-behind(m,u));
    put(bones.hips,pel);put(bones.spine,mid.slerpQuaternions(pel,che,.5));put(bones.chest,che);put(bones.neck,mid.slerpQuaternions(che,hea,.55));put(bones.head,hea);
    for (const side of SIDES) {
      const o=side==='L'?L:R,k=side==='L'?1:-1,lag=side==='L'?1:.93;
      p.get('clavicle'+side).setFromAxisAngle(Y,-k*o[C.uz]*.12);
      if (!armsFree) continue;
      let ux=o[C.ux],uy=o[C.uy],uz=o[C.uz],fx=o[C.fx],fy=o[C.fy],fz=o[C.fz];
      // Swing scaled about where the arm hangs, and the elbow bent further.
      const swing=Math.atan2(uz,-uy),rest=lerp(m.a.w[C.uz*PER],m.b.w[C.uz*PER],m.k),S=(swing-rest)*(style.swing*lag-1),B=S+style.bend;
      if (S) {const cs=Math.cos(S),sn=Math.sin(S),y=uy;uy=y*cs+uz*sn;uz=uz*cs-y*sn;}
      if (B) {const cs=Math.cos(B),sn=Math.sin(B),y=fy;fy=y*cs+fz*sn;fz=fz*cs-y*sn;}
      p.arm(side,u1.set(k*(ux+.09),uy,uz),f1.set(k*(fx+.05),fy,fz),.3);
      p.curl(side,m.duty>.5?.62:1.15);
    }
  }
  return {
    leg,at,foot,down,land,
    /** grade: how steeply the ground rises that way; the feet are put along it, level, and the hips over the line of it; rise: that line where the figure is. */
    pose(m,u,stride,style=PLAIN,dir=0,armsFree=true,pelvis=dir,grade=0,rise=0) {
      p.reset();
      body(m,u,style,pelvis,armsFree);p.solve();
      const travel=m.duty*stride,z0=mix(m,o=>o.z[0]),x=Math.max(lerp(.03,.052,smoothstep(.35,.55,m.duty))*size,mix(m,o=>o.x))+style.wide,cs=Math.cos(dir),sn=Math.sin(dir),toes=style.toes,roll=Math.max(.25,Math.cos(dir*1.15));
      // Sideways people shuffle: one foot stays ahead, the other comes up to it and does not cross.
      const wide=.21*size*sn*sn*(m.duty>.5?1:0),slim=1-.8*sn*sn;
      let sink=0;p.root.y+=rise;for (const side of SIDES) p.wp[thigh[side]].y+=rise;
      for (const side of SIDES) {
        const k=side==='L'?1:-1,t=fract(u+(k>0?0:.5)),c=sampled[side],to=foot[side],out=at[side],hip=p.wp[thigh[side]];
        // The step is laid along the way the figure goes, the hips where they are.
        const on=t<m.duty;down[side]=on?1:0;
        if (on) {const s=t/m.duty;planted(side,s,pitch(c[C.foot],s)*roll,x,z0,travel,toes,out,to);}
        else {
          // Through the air as recorded, from where it left to where it will land.
          const s=(t-m.duty)/(1-m.duty),w=smoothstep(0,1,s);
          const c1=sample(m,m.duty,own),a1=pitch(c1[C.foot],1)*roll,f1=a1-c1[C.foot]*roll;
          planted(side,1,a1,x,z0,travel,toes,e0,turn);e0.sub(ankleAt(m,m.duty,k,style,c1,v0));
          const c0=sample(m,0,own),a0=pitch(c0[C.foot],0)*roll,f0=a0-c0[C.foot]*roll;
          planted(side,0,0,x,z0,travel,toes,e1,turn);
          // Where it will lie, flat.
          {const px=e1.x*slim,pz=e1.z+k*wide*Math.sign(sn);land[side].set(px*cs+pz*sn,0,pz*cs-px*sn);}planted(side,0,a0,x,z0,travel,toes,e1,turn);e1.sub(ankleAt(m,0,k,style,c0,v0));
          ankleAt(m,t,k,style,c,out).addScaledVector(e0,1-w).addScaledVector(e1,w);
          to.setFromAxisAngle(Y,k*toes).multiply(up.setFromAxisAngle(X,c[C.foot]*roll+f1*(1-w)+f0*w));
        }
        out.y+=rise+grade*(out.z+(dir?k*wide*Math.sign(sn):0));
        if (dir) {const px=out.x*slim,pz=out.z+k*wide*Math.sign(sn);out.x=px*cs+pz*sn;out.z=pz*cs-px*sn;to.premultiply(q.setFromAxisAngle(Y,pelvis));}
        // A leg that bears is never quite straight, a runner's least of all.
        const bears=m.duty<.5?.991:.998,s=on?0:(t-m.duty)/(1-m.duty),L=leg*lerp(bears,.9985,smoothstep(0,.2,Math.min(s,1-s))),far=L*L-(out.x-hip.x)**2-(out.z-hip.z)**2;
        sink+=(on?1:1-.9*smoothstep(0,.3,Math.min(s,1-s)))*Math.exp((hip.y-out.y-Math.sqrt(Math.max(0,far)))/SOFT);
      }
      // The hips give for the leg that needs it, softly: no corner in their path.
      p.root.y-=SOFT*Math.log1p(sink);
      p.solve();
      for (const side of SIDES) {
        const f=i('foot'+side),toe=i('toe'+side),k=side==='L'?1:-1,c=sampled[side],t=fract(u+(k>0?0:.5)),s=(t-m.duty)/(1-m.duty);
        p.wq[f].copy(foot[side]);
        pole.set(k*(clamp(c[C.kx],-.15,.15)+toes*.8),0,1).applyAxisAngle(Y,pelvis);
        legTo(p,side,at[side],pole);
        // The toes stay on the ground while the heel rises, and trail a little after.
        const a=2*Math.asin(clamp(up.setFromAxisAngle(Y,-pelvis-k*toes).multiply(foot[side]).x,-1,1));
        p.q[toe].setFromAxisAngle(X,a>0?-(a-tiptoe(a))*(s<0?1:Math.max(0,1-s*3)):-a*.2);
      }
      p.solve();
    },
  };
  /** The recorded ankle of a side at a moment of its own cycle, with c sampled there; the hips turned as recorded (not toward `dir`). */
  function ankleAt(m,t,k,style,c,out) {
    const o=p.offset[thigh.L];
    out.copy(o).applyQuaternion(mid.setFromEuler(e.set(c[C.ppitch]+style.stoop*.3,c[C.pyaw],c[C.proll]*style.roll)));
    return out.set(k*(out.x+(c[C.px]*(1+.4*(style.roll-1))+c[C.ax])*leg-.024*size),p.offset[bones.hips].y+height(m,t)+out.y+(c[C.py]+c[C.ay])*leg,out.z+(c[C.pz]+c[C.az])*leg-behind(m,t));
  }
}

/** Get a gait ready for one skeleton: {stride, pose(u)}. u 0..1, the left heel lands at 0. */
export function gaitFor(poser,style) {
  const g={...PLAIN,...style},legs=poser.legs,key=KEYS[g.from],stride=g.stride*legs.leg/.823;
  const m=g.from==='run'?{...paceAt(g.speed,{})}:{a:key,b:key,k:0,s:0,duty:g.duty,time:key.time};
  if (g.from==='run') m.duty=g.duty;
  return {stride,name:g,pose(u) {legs.pose(m,u,stride,g);}};
}
