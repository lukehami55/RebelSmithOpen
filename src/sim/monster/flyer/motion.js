// How the flyer moves. mover.js says where its middle is, how fast it goes and what it is about; this makes a flying animal of that: wings
// that beat from the shoulder outward and fold on the way up, a body that rises and sinks with every beat and leans into its turns, a head that stays
// on what it looks at while all of that goes on under it, feet that reach, hold and stand, and a fall. Knows the skeleton, no scene.
// What it does is said in a few numbers (HOW), each carried by a spring, so that nothing ever jumps from one thing to the next.
import {Quaternion,Vector3} from 'three';
import {Follow,RAD,clamp,mix,smooth,turnOf} from '../creature/rig.js';

/** The middle of its body in the bind pose, metres up; its feet hang FEET metres under that. */
export const HUB=30.4,FEET=16;

const TAU=Math.PI*2,SEGMENTS=['1','2','3'],TOES=['t1','t2','t3','t4'];
/** Everything that can be asked of it, with the value it has when nobody asks, and its spring: cycles a second, damping. */
const HOW={
  beat:[.5,.55,.9],     // how far the wings swing, 0 glides … 1 all it has
  rate:[.42,.6,.9],     // beats a second
  fold:[0,.72,.85],      // 0 spread … 1 drawn in
  foldL:[0,1.1,.6],foldR:[0,1.1,.6], // one wing more than the other
  raise:[3,.8,.75],     // degrees the wings stand above level
  curl:[0,.45,.95],     // degrees each joint of the tail is bent to its left: laid round where there is a wall behind it
  sweep:[0,.8,.85],     // degrees they are drawn back at the shoulder
  pitch:[0,.6,.78],     // degrees, nose up
  bank:[0,.62,.8],      // degrees, left wing up
  legs:[-1,.95,.72],    // -1 trailed behind, 0 hanging, 1 thrust out before it
  grip:[.6,1.7,.7],     // 0 toes spread … 1 closed
  stand:[0,.72,.92],    // 1: its feet and wrists are on something
  lie:[0,1.2,.9],       // 1: it lies there
  crest:[.12,1.1,.55],  // the sail on its head, 0 laid back … 1 up
  jaw:[3,2.3,.6],       // degrees
  rear:[0,.95,.65],     // degrees the neck is drawn up and back
  reach:[0,1.3,.62],    // degrees the head is thrust down and out
  shake:[0,1.6,.8],     // how hard it tugs at what it has in its beak
};
/** What it does of itself on top, by name: length in seconds, and what it asks for at t. */
const bump=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
const ACTS={
  roar:{length:3.4,do(t,h) {const k=bump(t,.1,.7,2.5,3.3);h.jaw+=40*bump(t,.45,.75,2.3,2.9);h.crest=mix(h.crest,1.05,k);h.rear+=22*bump(t,0,.45,.6,1)-10*bump(t,.7,1,2.4,3);h.beat+=.25*k;h.foldL-=.05*k;}},
  // Down on a roof with its feet: thrown out before it, closed at STRUCK, and away.
  snatch:{length:3.3,strike:2.1,do(t,h) {const k=bump(t,.5,1.5,2.2,3.1);h.legs=mix(h.legs,.42,k);h.grip=mix(h.grip,t<2.08?0:1,bump(t,.4,1,3,3.3));h.pitch+=9*bump(t,1.3,2,2.2,2.9);h.beat+=.3*bump(t,1.7,2.2,3,3.3);h.crest=mix(h.crest,.7,k);h.jaw+=16*bump(t,1.5,1.9,2.5,3);}},
  // What it holds is swung back and let go of.
  fling:{length:1.7,do(t,h) {h.legs=mix(h.legs,t<.45?-.75:1.25,bump(t,0,.2,.9,1.6));h.grip=mix(h.grip,t<.62?1:0,bump(t,0,.1,1.2,1.7));h.pitch+=16*bump(t,.3,.7,.9,1.5);h.jaw+=26*bump(t,.4,.7,1.1,1.6);h.beat+=.12;}},
  // Its beak into the roof, a wrench to one side, and up with what it has.
  swipe:{length:3.1,strike:.85,do(t,h,m) {h.rear+=30*bump(t,0,.45,.55,.8);h.reach+=62*bump(t,.5,.85,1.6,2.2);h.jaw+=30*bump(t,.15,.5,.72,.86)+16*bump(t,1.9,2.2,2.6,3);h.shake+=1*bump(t,.9,1.1,1.6,1.9);h.crest=mix(h.crest,.9,bump(t,0,.4,2.4,3));h.aside+=m*26*bump(t,.3,.8,1.7,2.4);}},
  recoil:{length:1.5,do(t,h,m) {const k=bump(t,0,.12,.4,1.4);h.jaw+=22*k;h.rear+=16*k;h.pitch+=7*k;h['fold'+(m>0?'L':'R')]+=.32*k;h.crest=mix(h.crest,.9,k);}},
  // Struck where it is open: the wing on that side goes, it rolls off that way and drops, and beats its way out of it.
  stagger:{length:4.2,hard:true,do(t,h,m) {const k=bump(t,0,.25,1.5,2.6),out=bump(t,1.6,2.3,3.4,4.2);h['fold'+(m>0?'L':'R')]+=.8*k;h['fold'+(m>0?'R':'L')]+=.18*k;h.bank+=-m*48*bump(t,.05,.6,1.2,2.4);h.pitch+=-20*bump(t,.3,.9,1.3,2)+22*out;h.jaw+=36*bump(t,.05,.2,1.2,1.9);h.crest=mix(h.crest,1,k);h.legs=mix(h.legs,.1,k);h.grip=mix(h.grip,.1,k);h.beat=mix(h.beat,1,Math.max(out,.4*k));h.rate=mix(h.rate,.84,out);h.rear+=20*k;}},
};
ACTS.buckle=ACTS.stagger;

const v0=new Vector3(),v1=new Vector3(),q0=new Quaternion(),q1=new Quaternion(),UP=new Vector3(0,1,0);

export function createFlight(rig,events) {
  rig.bend={armL:[0,.4,-1],armR:[0,.4,-1],foreL:[0,.4,-1],foreR:[0,.4,-1],thighL:[0,0,1],thighR:[0,0,1],shinL:[0,0,1],shinR:[0,0,1]};
  const origin=new Vector3(),at={x:0,y:0,z:0,yaw:0},I=rig.index;
  const how={},asked={},springs={};
  for (const k in HOW) {asked[k]=how[k]=HOW[k][0];springs[k]=new Follow(HOW[k][1],HOW[k][2],.2,HOW[k][0]);}
  how.aside=0;
  const gaze=[new Follow(.9,.75,.4),new Follow(.9,.75,.4)],aside=new Follow(1.3,.6,.2),knock=[0,1,2].map(()=>new Follow(.75,.5,0)),turnLag=new Follow(.5,.7,.2),bob=new Follow(2.2,.9,.2);
  const tail=Array.from({length:8},(_,k)=>[0,1].map(()=>new Follow(.85-.05*k,.5-.02*k,.1)));
  const skin=['mcL','mcR','mbL','mbR','maL','maR','mpL','mpR'].map(n=>({i:I[n],n:n.slice(0,2),e:n.endsWith('L')?1:-1,s:new Follow(1.5,.35,.2)}));
  let ground=(x,z)=>0,act=null,phase=1.2,clock=Math.random()*9,breath=0,blink=2,yawWas=0,spin=0,hurt=0,struck=false,beatWas=0,twitch={x:0,y:0,next:1};
  const plant={L:new Vector3(),R:new Vector3(),l:new Vector3(),r:new Vector3(),on:false};

  function place(x,z,yaw,g) {
    ground=g ?? ground;act=null;
    Object.assign(at,{x,z,yaw,y:ground(x,z)});
    yawWas=yaw;spin=0;plant.on=false;
    for (const k in HOW) springs[k].set(HOW[k][0]);
    for (const f of [...gaze,aside,...knock,turnLag,bob]) f.set(0);
    for (const t of tail) t.forEach(f=>f.set(0));
    for (const s of skin) s.s.set(0);
    settle(1/60,{x,y:at.y+HUB,z,yaw});
  }
  function start(name,{side='L',strength=1,seconds}={}) {
    const def=ACTS[name],m=side==='R' || side===-1 || side==='right'?-1:1;
    if (!def || act && !def.hard && act.t<act.length*.8) return false;
    act={name,def,m,t:0,strength:clamp(strength,.3,1.4),length:def.length,opts:{seconds}};struck=false;
    return true;
  }

  /** The wing on one side: m 1 left, -1 right. All in degrees about the bones' own axes in the bind pose. */
  function wing(M,m,stroke,cosine) {
    const A=how.beat,set=(n,nod,turn,lean)=>turnOf(rig.local[I[n+M]],nod,turn*m,lean*m);
    const lag=d=>Math.sin(phase-d),up=Math.max(0,cosine)**1.2;
    // On the way up it draws the wing in, so that it cuts the air; on the way down all of it is out.
    const f=clamp(how.fold+how['fold'+M]+A*.36*up*(1-how.fold),0,1.02),open=1-f*.8;
    const n=(a,b)=>(Math.sin(clock*a+b+m)*.6+Math.sin(clock*a*1.7+b*2)*.4)*(1-A*.6);
    set('clav',0,-5*A*cosine,3*A*stroke+how.raise*.15);
    set('arm',-A*13*cosine*open+6*f,how.sweep+46*f-4*A*cosine,how.raise+A*(36*stroke+3)*open+n(.7,1)*1.2-10*f*how.lie);
    set('fore',0,-88*f-how.sweep*.4,A*15*lag(.6)*open+n(.9,4)*1.1-3*A);
    set('hand',-A*6*Math.cos(phase-.7)*open,68*f,A*13*lag(1.05)*open+n(1.1,2)*1.4);
    // The fingers bend back as the air holds them, the tips last of all, and close like a fan when the wing is drawn in.
    const turnOut={fa:62,fb:18,fc:-13};
    for (const [d,name] of ['fa','fb','fc'].entries()) SEGMENTS.forEach((s,k)=>{
      const late=1.45+k*.42+d*.12,bow=A*(5.5+2.2*k)*lag(late)*open+(1.5+k)*open+n(1.3+d*.2,d+k)*(1+k*.6);
      set(name+s,0,(k?-13*f:turnOut[name]*f)+(k?0:how.sweep*.2),bow);
    });
    return f;
  }

  function settle(dt,want) {
    clock+=dt;hurt=motion.hurt;
    for (const k in HOW) asked[k]=want.how?.[k] ?? HOW[k][0];
    asked.aside=0;
    if (act) {
      act.t+=dt;
      const s=act.strength,plain={...asked};
      act.def.do(act.t,asked,act.m);
      if (s!==1) for (const k in asked) asked[k]=plain[k]+(asked[k]-plain[k])*s;
      if (act.def.strike && !struck && act.t>=act.def.strike) {struck=true;blow(act);}
      if (act.t>=act.length) act=null;
    }
    // Wounded it carries its wings lower, beats faster and gapes.
    asked.raise-=hurt*5*(1-asked.stand);asked.rate*=1+.14*hurt;asked.jaw+=hurt*6;
    for (const k in HOW) how[k]=springs[k].step(asked[k],dt);
    how.aside=aside.step(asked.aside,dt);
    phase=(phase+TAU*Math.max(.05,how.rate)*dt)%TAU;
    const stroke=Math.sin(phase),cosine=Math.cos(phase),A=clamp(how.beat,0,1.15)*(1-how.stand)*(1-how.lie);
    how.beat=A;
    if (beatWas>0 && cosine<=0 && A>.2) events.beat?.({force:A});
    beatWas=cosine;
    const yaw=want.yaw,turned=Math.atan2(Math.sin(yaw-yawWas),Math.cos(yaw-yawWas))/Math.max(dt,1e-3);
    yawWas=yaw;spin+=(clamp(turned,-2,2)-spin)*Math.min(1,dt*4);
    Object.assign(at,{x:want.x,z:want.z,yaw,y:want.y-HUB});
    // Its middle: every beat lifts it, and it sinks between them; blows throw it a little out of its way.
    const lift=bob.step(A*1.35*cosine,dt),kx=knock[0].step(0,dt),ky=knock[1].step(0,dt),kz=knock[2].step(0,dt);
    origin.set(want.x+kx,want.y-HUB+lift+ky,want.z+kz);
    for (const q of rig.local) q.identity();
    for (const s of rig.shift) s.set(0,0,0);
    q0.setFromAxisAngle(UP,yaw);
    turnOf(q1,-how.pitch+A*3.2*Math.sin(phase-.5),0,how.bank);
    rig.local[I.root].multiplyQuaternions(q0,q1);
    // Breath, the keel's muscles, the small life of the trunk.
    breath+=dt*(.22+.2*A+.15*hurt);
    const inhale=.5-.5*Math.cos(breath*TAU),calm=1-how.lie*.8,T=(n,a,b,c)=>turnOf(rig.local[I[n]],a,b,c);
    const wave=(a,b)=>(Math.sin(clock*a+b)*.6+Math.sin(clock*a*1.73+b*2.1)*.4)*calm;
    rig.scale[I.keel].set(1+.05*inhale,1+.035*inhale+.02*A*stroke,1);
    rig.scale[I.craw].setScalar(1+.09*inhale+how.jaw*.002);
    T('spine',A*2.5*Math.sin(phase-.9)-inhale,-spin*5+wave(.3,1)*1.2,wave(.24,3)*1.2);
    T('chest',A*2*Math.sin(phase-.6)-inhale*1.4,-spin*4,wave(.27,5));
    T('hips',-A*4*Math.sin(phase-1.3)+12*how.stand,spin*6,wave(.21,2)*1.4);
    const fL=wing('L',1,stroke,cosine),fR=wing('R',-1,stroke,cosine);
    // The skin between: the air fills it from below on the way down and glides, and it goes slack when the wing is drawn in.
    for (const s of skin) {
      const f=s.e>0?fL:fR,load=(1-f)*(.35+A*(.9*-cosine))*(1-how.lie)*(1-how.stand),k={mc:2.6,mb:1.7,ma:1.2,mp:.7}[s.n];
      rig.shift[s.i].y=s.s.step(load,dt)*k+(1-f)*.12*Math.sin(clock*9+s.i)*(.4+A);
    }
    legs(want,dt);
    rig.solve();
    tailed(dt,yaw);
    if (how.stand>.01 || how.lie>.01) hold(want,dt,yaw);
    head(want,dt,yaw);
  }

  // --- feet -----------------------------------------------------------------------------------------------------------------------
  function legs() {
    const k=how.legs,back=clamp(-k,0,1.2),out=clamp(k,0,1.3);
    for (const [M,m] of [['L',1],['R',-1]]) {
      const n=Math.sin(clock*.8+m)*2;
      turnOf(rig.local[I['thigh'+M]],66*back-38*out+n,0,m*(4*out-2*back));
      turnOf(rig.local[I['shin'+M]],-14*back-36*out+n*.5,0,0);
      turnOf(rig.local[I['foot'+M]],44*back-8*out,0,0);
      for (const [i,t] of TOES.entries()) {
        const e=i===3?-1:1,g=how.grip,spread=1-g;
        turnOf(rig.local[I[t+'x'+M]],e*(g*46-14*spread*(.3+out)),[-9,0,9,0][i]*m*-spread,0);
        turnOf(rig.local[I[t+'y'+M]],e*(g*52+6),0,0);
      }
      for (const t of ['ta','tb']) {turnOf(rig.local[I[t+'x'+M]],how.stand*-24+8,0,0);turnOf(rig.local[I[t+'y'+M]],how.stand*20+14,0,0);}
    }
  }
  /** On a roof it stands on its feet and its wrists, each kept where it was set down; lying, all of it goes down on to what is under it. */
  function hold(want,dt,yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw),w=smooth(0,1,clamp(how.stand,0,1)),lie=smooth(0,1,clamp(how.lie,0,1)),floor=want.floor ?? ground;
    if (w>.01) {
      if (!plant.on) {
        plant.on=true;
        for (const [M,m,l] of [['L',1,'l'],['R',-1,'r']]) {
          set(plant[M],want.x+c*m*5.6-s*4,want.z-s*m*5.6-c*4,1.7,floor);
          set(plant[l],want.x+c*m*11.5+s*9.5,want.z-s*m*11.5+c*9.5,1.5,floor);
        }
      }
      for (const [M,m,l] of [['L',1,'l'],['R',-1,'r']]) {
        v0.copy(plant[M]).sub(origin);v0.y+=3.6;v0.x-=s*2.4;v0.z-=c*2.4; // the ankle stands over and behind the toes
        rig.reach('thigh'+M,'shin'+M,'foot'+M,v0,v1.set(s+c*m*.25,.2,c-s*m*.25),w);
        level('foot'+M,yaw,0,w);
        for (const t of TOES) {const i=I[t+'x'+M];rig.lay(i,I[t+'y'+M],plant[M].y-1-origin.y,w*.8);}
        v0.copy(plant[l]).sub(origin);
        rig.reach('arm'+M,'fore'+M,'hand'+M,v0,v1.set(c*m*.55-s*.7,.75,-s*m*.55-c*.7),w,.97);
        // The long fingers stand up and back beside it, furled.
        q0.setFromAxisAngle(UP,yaw);turnOf(q1,40,m*74,m*6);q0.multiply(q1);
        q1.copy(rig.q[I['hand'+M]]).slerp(q0,w);rig.aim(I['hand'+M],q1);
      }
    } else plant.on=false;
    if (lie>.01) {
      const under=(x,z)=>floor(x+origin.x,z+origin.z)-origin.y;
      for (const [M,m] of [['L',1],['R',-1]]) {
        const rest=(a,b,over,k=1)=>{const p=rig.p[I[b]];rig.lay(I[a],I[b],under(p.x,p.z)+over,lie*k);};
        rest('arm'+M,'fore'+M,m>0?5.4:2.2);rest('fore'+M,'hand'+M,1.5); // one elbow stands up yet, and the wing hangs from it
        for (const f of ['fa','fb','fc']) {rest(f+'1'+M,f+'2'+M,.8);rest(f+'2'+M,f+'3'+M,.6,.9);}
        rest('thigh'+M,'shin'+M,2);rest('shin'+M,'foot'+M,1.7);rest('foot'+M,'t2x'+M,.9);
        for (const t of TOES) rest(t+'x'+M,t+'y'+M,.6);
      }
      // The skin lies on what is under it, with the fingers, and not where its hand would hold it.
      for (const {i,n} of skin) {
        const p=rig.p[i],j=rig.parent[i],over=n==='mp'?.45:.12,up=under(p.x,p.z)+(n==='mp'?1.4:.7)-p.y;
        if (Math.abs(up)<.01 || n==='mp' && up<0) continue;
        v0.set(0,up*lie*(1-over),0).applyQuaternion(q0.copy(rig.q[j]).invert());rig.shift[i].add(v0);rig.solve(i);
      }
      for (let k=1;k<7;k++) {const p=rig.p[I['tail'+(k+1)]];rig.lay(I['tail'+k],I['tail'+(k+1)],under(p.x,p.z)+[1.7,1.4,1.2,1,.8,.7,.6][k],lie*.9);}
    }
  }
  function set(out,x,z,over,floor) {out.set(x,(floor(x,z) ?? at.y)+over,z);}
  /** Turns a bone toward its bind pose, level on the ground. */
  function level(name,yaw,nod,w) {q0.setFromAxisAngle(UP,yaw);turnOf(q1,nod,0,0);q0.multiply(q1);q1.copy(rig.q[I[name]]).slerp(q0,w);rig.aim(I[name],q1);}

  // --- the ends of it --------------------------------------------------------------------------------------------------------------
  /** The tail steers and arrives last: it hangs behind every turn and every change of slope. */
  function tailed(dt,yaw) {
    const free=(1-how.lie)*(1-how.stand*.4),lag=turnLag.step(spin,dt);
    for (let k=0;k<8;k++) {
      const [a,b]=tail[k],g=k/7;
      const nod=a.step(-how.pitch*.05*free+how.stand*(2-5*g)+Math.sin(clock*1.1-k*.55)*1.4*free+how.beat*2.4*Math.sin(phase-1.6-k*.4),dt),side=b.step(-lag*9*free+Math.sin(clock*.7-k*.5)*2.2*(1-how.lie)-how.curl,dt);
      turnOf(rig.local[I['tail'+k]],nod,side,0);
    }
    rig.solve(I.tail0);
  }
  /** Its neck gives way under its head: whatever the body does, the head stays on what it looks at. */
  function head(want,dt,yaw) {
    const chest=I.chest,h=rig.p[I.head];
    if ((twitch.next-=dt)<0) twitch={x:(Math.random()-.5)*16,y:(Math.random()-.5)*8,next:.7+Math.random()*2.2};
    if (want.look && how.lie<.5) v0.set(want.look.x-origin.x-h.x,want.look.y-origin.y-h.y,want.look.z-origin.z-h.z).normalize();
    else v0.set(Math.sin(yaw),how.lie>.5?-.05:-.06+how.pitch*.002,Math.cos(yaw));
    v0.applyQuaternion(q0.copy(rig.q[chest]).invert());
    const most=how.lie>.3?24:82,az=clamp(Math.atan2(v0.x,v0.z)/RAD,-most,most),el=clamp(Math.asin(clamp(v0.y,-1,1))/RAD,-74,64);
    const alive=1-how.lie,a=gaze[0].step(az+twitch.x*(1-Math.min(1,Math.abs(az)/60))*alive,dt)+how.aside,e=gaze[1].step(el*(1-how.lie)+twitch.y*.6*alive,dt);
    const up=how.rear,down=how.reach,tug=how.shake*Math.sin(clock*17)*15,S=[.2,.24,.27,.29];
    const nods=[-e*S[0]-up*.62+down*.5,-e*S[1]-up*.2+down*.34,-e*S[2]+up*.3+down*.1,-e*S[3]+up*.52-down*.02];
    ['neck1','neck2','neck3','head'].forEach((n,k)=>turnOf(rig.local[I[n]],nods[k],a*S[k]+tug*S[k],-how.bank*.12*(1-how.stand)*alive+(k===3?tug*.7+a*.08:0)));
    turnOf(rig.local[I.jaw],Math.max(0,how.jaw)+Math.sin(clock*13)*how.jaw*.03,0,0);
    turnOf(rig.local[I.tongue1],-how.jaw*.25+Math.sin(clock*2)*2,0,0);turnOf(rig.local[I.tongue2],-how.jaw*.35,Math.sin(clock*1.4)*4,0);
    turnOf(rig.local[I.crest],-58*(1-clamp(how.crest,0,1.15))+Math.sin(clock*7)*2*how.crest,0,0);
    blink-=dt;if (blink<-.22) blink=1.6+Math.random()*4;
    const shut=how.lie>.6?.82:blink<0?Math.sin(clamp(-blink/.22,0,1)*Math.PI):.08+.16*clamp(how.crest,0,1);
    for (const M of ['L','R']) turnOf(rig.local[I['lid'+M]],shut*62-14,0,0);
    rig.solve(I.neck1);
    // Down, the jaw rests on what is there.
    if (how.lie>.05) {const p=rig.p[I.head],y=((want.floor ?? ground)(p.x+origin.x,p.z+origin.z) ?? at.y)-origin.y;for (const [i,k,o] of [['neck1','neck2',2.8],['neck2','neck3',2.5],['neck3','head',2.8]]) rig.lay(I[i],I[k],y+o,smooth(0,1,how.lie));level('head',yaw,4,smooth(0,1,how.lie)*.9);}
  }

  /** Where a blow of its own lands: its feet, or its beak. */
  function blow(a) {
    const s=Math.sin(at.yaw),c=Math.cos(at.yaw);
    if (a.name==='snatch') {v0.set(0,0,0);for (const M of ['L','R']) v0.add(rig.p[I['t2y'+M]]);v0.multiplyScalar(.5).add(origin);events.strike({x:v0.x,y:v0.y-1,z:v0.z,r:6,dx:s,dz:c,by:'foot'});}
    else {rig.carry(v0,'head',0,34.4,27).add(origin);events.strike({x:v0.x,y:v0.y,z:v0.z,r:4.4,dx:c*a.m*.7+s*.7,dz:-s*a.m*.7+c*.7,by:'beak'});}
  }

  const motion={
    origin,at,hurt:0,tight:[0,0],stream:0,
    place,start,
    update(dt,want) {if (want.ground) ground=want.ground;settle(dt,want.y===undefined?{...want,y:ground(want.x,want.z)+HUB}:want);},
    stop() {if (act && !act.def.hard) act=null;},
    get action() {return act?.name ?? null;},get progress() {return act?act.t/act.length:0;},
    /** Between its feet, where what it carries hangs. */
    claw(out) {out.set(0,0,0);for (const M of ['L','R']) for (const t of ['t2y','t4y']) out.add(rig.p[I[t+M]]);return out.multiplyScalar(.25).add(origin);},
    /** For the tests, and for what is told by the beat. */
    get how() {return how;},get phase() {return phase;},get feet() {return plant.on?plant:null;},
    flinch(part,dx,dy,dz,strength,lever) {
      const s=Math.min(5,strength),b=Math.sin(at.yaw),c=Math.cos(at.yaw),ahead=dx*b+dz*c,side=dx*c-dz*b;
      knock[0].v+=dx*2.4*s;knock[1].v+=dy*2.4*s-.6*s;knock[2].v+=dz*2.4*s;
      springs.bank.v-=(side*22+lever*16)*s;springs.pitch.v-=ahead*14*s;
      springs.jaw.v+=70*s;springs.crest.v+=2*s;gaze[0].v+=side*36*s;gaze[1].v+=26*s;
      if (/^(arm|wing)/.test(part)) springs['fold'+part.at(-1)].v+=.9*s;
    },
  };
  return motion;
}
