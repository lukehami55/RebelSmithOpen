// How it moves: the gait under it, poses on top, springs through everything, legs that reach the ground and a body that can fall over.
// Knows the skeleton (rig.js) and numbers, no scene. All in metres about `origin`, which follows the creature.
import {Quaternion,Vector3} from 'three';
import {Follow,RAD,clamp,mix,smooth,turnOf,wrap} from './rig.js';
import {STAND,actOf,add,sample} from './acts.js';
import {WIDE,createGait} from './gait.js';

const HIPS=24,KNEEL=13.2,ANKLE=new Vector3(0,3.9,-2.1),BALL=new Vector3(.1,.1,2.8),HEEL=new Vector3(0,.1,-3.4),UP=new Vector3(0,1,0);
const TAIL=9,TAIL_R=[6.6,5.6,4.7,3.9,3.2,2.6,2.05,1.55,1.1,.7];
// [cycles a second, damping, eagerness] and how much of the body's own turning a part is left behind by
const SPRINGS={hips:[1.1,.8,.5],spine1:[1.15,.72,.5],spine2:[1.1,.68,.45],chest:[1.05,.64,.4],neck1:[1.2,.62,.3],neck2:[1.25,.58,.25],head:[1.35,.56,.2],jaw:[2.4,.62,.6],
  clav:[1.5,.7,.5],arm:[1.45,.62,.45],fore:[1.5,.56,.2],hand:[1.5,.48,-.1],finger:[2,.5,0],move:[.95,.75,.4]};
const DRAG={spine2:.04,chest:.06,neck1:.08,neck2:.1,head:.12,armL:.12,armR:.12,foreL:.04,foreR:.04};
// Flesh that hangs on the bones and arrives after them: cycles a second, damping, the farthest it goes in metres.
const FLESH={gut:[1.25,.2,.75],ribs:[1.9,.24,.2],craw:[1.5,.2,.45],quadL:[1.8,.24,.32],quadR:[1.8,.24,.32],bicepsL:[2,.24,.26],bicepsR:[2,.24,.26]};
const HANDS=['f1','f2','f3','th'],kind=n=>n.replace(/[LR]$/,'').replace(/^(f\d|th)[abc]$/,'finger');

const v0=new Vector3(),v1=new Vector3(),v2=new Vector3(),v3=new Vector3(),q0=new Quaternion(),q1=new Quaternion(),q2=new Quaternion();

export function createMotion(rig,events) {
  rig.bend={armL:[0,0,-1],armR:[0,0,-1],foreL:[0,0,-1],foreR:[0,0,-1]};
  const gait=createGait({onStep:e=>{landed(e.side==='L'?1:-1,e.force);events.step(e);}}),origin=new Vector3(),at={x:0,y:0,z:0,yaw:0};
  const limbs=rig.names.filter(n=>SPRINGS[kind(n)]),springs={},target={};
  for (const n of [...limbs,'move']) springs[n]=SPRINGS[kind(n)] && [0,1,2].map(()=>new Follow(...SPRINGS[kind(n)]));
  // the tail is slower the farther out, and least damped: it arrives last and swings through
  const tail=Array.from({length:TAIL},(_,k)=>[0,1].map(()=>new Follow(.72-.045*k,.46-.015*k,.1)));
  const bob=new Follow(1.0,.5,0),surge=new Follow(.8,.6,0),guard=new Follow(1.05,.7,.4),tuck=[new Follow(.55,.95,0),new Follow(.55,.95,0)],palm=new Follow(1.3,.9,.4),high=new Follow(.9,.8,.3,HIPS),side=new Follow(.5,.8,.3),lungs=new Follow(1.2,.7,.3),eyes=[new Follow(5,.9,1),new Follow(5,.9,1)];
  const look=[new Follow(.75,.8,.4),new Follow(.75,.8,.4)];
  const step={left:0,right:0},flesh=Object.entries(FLESH).map(([name,[f,z,most]])=>({i:rig.index[name],w:2*Math.PI*f,z,most,at:new Vector3(),v:new Vector3(),was:new Vector3(),fresh:true})),load=[new Follow(1.6,.8,0),new Follow(1.6,.8,0)];
  let ground=(x,z)=>0,act=null,held=null,clock=0,tight=[0,0],breath=0,blink=3,pace=0,down=null,yawWas=0,vWas=0,lean=0,glance={x:0,y:0,next:2},hurt=0,air=0,worn=0;

  function landed(s,force) {bob.v-=3.6*force;surge.v-=Math.min(3,gait.speed*.4)*force;step[s>0?'left':'right']=1;springs.chest[0].v+=9*force;springs.head[0].v+=12*force;springs.jaw[0].v+=10*force;springs.spine1[2].v+=4*force*s;
    for (const n of ['armL','armR']) springs[n][0].v+=8*force;}

  function place(x,z,yaw,g) {
    ground=g ?? ground;
    act=null;down=null;held=null;palm.set(0);
    gait.plant(x,z,yaw,ground);
    Object.assign(at,{x,z,yaw,y:ground(x,z)});
    yawWas=yaw;vWas=0;lean=0;
    for (const n in springs) springs[n].forEach((s,k)=>s.set(STAND[n]?.[k] ?? 0));
    for (const t of tail) t.forEach(s=>s.set(0));
    for (const f of flesh) f.fresh=true;
    bob.set(0);surge.set(0);guard.set(0);tuck.forEach((t,k)=>t.set(tight[k]));high.set(at.y+HIPS-2.1);side.set(0);lungs.set(0);look[0].set(0);look[1].set(0);
    for (const n of ['L','R']) for (const f of HANDS) for (const p of 'abc') springs[f+p+n][2].set(0);
    update(1/60,{x,z,yaw});
  }

  // --- acts --------------------------------------------------------------------------------------------------------------------
  const busy=()=>act && !(act.leaving || act.t>=(act.def.free || Infinity));
  function start(name,opts={}) {
    const BREAKS=/^(stagger|buckle)$/,s=opts.side==='R' || opts.side==='right' || opts.side===-1?'R':'L';
    if (name==='rise') {if (!down || down.stage!=='lying' || down.t<.6) return false;down.stage='rising';down.t=0;down.from=down.roll;act={name,t:0,def:{},length:6.4};return true;}
    if (down) return false;
    if (name==='topple') {act=null;fall(opts.yaw ?? at.yaw);return true;}
    const def=actOf(name,s);
    if (!def) return false;
    if (!BREAKS.test(name) && busy()) return false;
    if (BREAKS.test(name) && act && BREAKS.test(act.name) && act.t<.5) return false;
    if (name==='stomp' && gait.moving) {gait.stomp(s==='L'?1:-1,{time:1.9});}
    else if (name==='stomp') gait.stomp(s==='L'?1:-1);
    const strength=clamp(opts.strength ?? 1,.2,1.6);
    const into=def.in && Math.max(def.in,opts.inhale ?? 0);
    act={name,def,in:into,side:s,t:0,opts,strength:name==='stagger'?strength:1,length:def.length || into+(opts.seconds ?? (name==='breath'?3:1e9))+def.out,struck:0,was:act && !down?{...act}:null,fade:0,leaving:false};
    if (name==='stagger') {
      const a=at.yaw+Math.PI/2*(s==='L'?1:-1);
      gait.catchStep(s==='L'?1:-1,Math.sin(a)*4.2*strength,Math.cos(a)*4.2*strength,.75);
      bob.v-=3*strength;
    }
    // The leg it goes down on is drawn back for the knee to come under it.
    if (name==='buckle') {gait.catchStep(s==='L'?1:-1,-Math.sin(at.yaw)*7.5,-Math.cos(at.yaw)*7.5,.72);bob.v-=2;}
    return true;
  }
  function stop() {if (act && act.def.in!==undefined && !act.leaving) {act.leaving=true;act.out=0;} else if (act && act.def.length) {act.leaving=true;act.out=0;act.cut=true;}}

  function playAct(dt) {
    const pose=target;
    if (!act || down) return 0;
    act.t+=dt;
    act.fade=Math.min(1,act.fade+dt/.35);
    if (act.was) { // what it was doing gives way
      act.was.t+=dt;
      if (act.fade<1) apply(act.was,pose,1-act.fade);else act.was=null;
    }
    const w=act.fade<1 && act.name!=='stagger'?smooth(0,1,act.fade):1;
    apply(act,pose,w*act.strength);
    if (act.def.strike && act.t>=act.def.strike[0] && act.t<=act.def.strike[1]) return 1;
    if (act.leaving) {act.out+=dt;if (act.out>=(act.cut?.8:act.def.out)) finish();} else if (act.t>=act.length) finish();
    return 0;
  }
  function apply(a,pose,w) {
    const d=a.def;
    if (d.in===undefined) {sample(d,a.t,pose,w*(a.leaving?1-smooth(0,.8,a.out):1));return;}
    if (!a.leaving && a.t>=a.length-d.out) {a.leaving=true;a.out=0;}
    const off=a.leaving?1-smooth(0,d.out,a.out):1;
    if (a.t<a.in) {
      // a long breath: the same start, then it swells where it is until the thrust
      const [from]=d.keys.at(-2),thrust=d.in-from,wait=a.in-thrust;
      sample(d,a.t>=wait?a.t-wait+from:from && Math.min(1,a.t/Math.min(wait,from*1.7))*from,pose,w*off);
      if (d.swell && a.in>d.in) add(d.swell,pose,w*off*smooth(0,wait,a.t)*(1-smooth(wait,a.in,a.t)));
    } else {const h=smooth(0,.5,a.t-a.in);sample(d,d.in,pose,w*off*(1-h));add(d.hold,pose,w*off*h);}
    if (a.name==='reel') sway(a,pose,w*off);
  }
  const finish=()=>{act=null;};
  /** Beaten, it goes round over its feet, each time a little too far, and a foot has to catch it. */
  function sway(a,pose,w) {
    const t=a.t,x=Math.sin(t*1.15)*.75+Math.sin(t*.71+1)*.45,z=Math.sin(t*.83+.6)*.7+Math.sin(t*1.37)*.3;
    add({move:[x*3.2,-Math.abs(x)*.6,z*2],hips:[z*2,0,-x*3],spine1:[z*3,x*2,-x*4],spine2:[z*3,x*3,-x*5],chest:[z*3,x*4,-x*5],neck1:[0,-x*5,x*3],neck2:[0,-x*6,x*4],head:[Math.sin(t*1.9)*4,-x*7,x*8],armL:[z*7,0,x*5],armR:[z*7,0,x*5],tail:[0,-x*16,0]},pose,w);
    if (w>.9 && !gait.moving && t>(a.catch ?? 2.6)) {const e=x>0?1:-1,q=at.yaw+Math.PI/2*e;a.catch=t+2.4+Math.random()*1.6;gait.catchStep(e,Math.sin(q)*2.2+Math.sin(at.yaw)*z*2,Math.cos(q)*2.2+Math.cos(at.yaw)*z*2,1.05);}
  }

  // --- going down and getting up ------------------------------------------------------------------------------------------------
  // 0 stands, 1 kneels, 2 lies along `way`. The body turns toward the fall as it goes, as far as it has time to; the rest of the
  // difference is how it lies: on its belly, on a shoulder, or on its side.
  function fall(yaw) {
    const gap=wrap(yaw-at.yaw),twist=Math.sign(gap)*Math.min(Math.abs(gap),.35+Math.abs(gap)*.5),feet=gait.feet.map(f=>({x:f.x,z:f.z,yaw:f.yaw,over:Math.max(0,f.y-ground(f.x,f.z))})),hips=rig.p[rig.index.hips];
    const px=(feet[0].x+feet[1].x)/2,pz=(feet[0].z+feet[1].z)/2;
    down={stage:'falling',t:0,u:0,yaw,from:at.yaw,twist,roll:gap,body:at.yaw,px:mix(at.x,px,.5),pz:mix(at.z,pz,.5),feet,angle:0,spin:0,slam:0,knees:false,hips:new Vector3().copy(hips).add(origin),off:null};
    bob.v=0;
  }
  function slope(x,z,yaw) { // the lie of the ground under a body stretched out from its hips
    const s=Math.sin(yaw),c=Math.cos(yaw),h=ground(x,z)+7.2,f=Math.max(ground(x+s*15,z+c*15),ground(x+s*19,z+c*19)-.8,ground(x+s*11,z+c*11)-.8)+9.6;
    return Math.PI/2+Math.atan2(h-f,15);
  }
  function drop(dt) {
    const d=down,k=1-Math.abs(Math.sin(d.roll)); // 1 on the belly
    d.t+=dt;
    const hx=d.px+Math.sin(d.yaw)*17.5,hz=d.pz+Math.cos(d.yaw)*17.5,flat=slope(hx,hz,d.yaw);
    if (d.stage==='falling') {
      const turned=smooth(.1,2.9,d.t);
      d.body=d.from+d.twist*turned;
      d.roll=wrap(d.yaw-d.body);
      if (d.t<1.5) {d.u=clamp((d.t-.3)/1.1,0,1)**1.9;d.angle=-.10*Math.sin(clamp(d.t/.55,0,1)*Math.PI)+.34*smooth(.45,1.5,d.t);d.spin=.16;
        if (d.u>=.98 && !d.knees) {d.knees=true;bob.v-=5;for (const s of [1,-1]) {const a=d.body+s*Math.PI/2;events.step({side:s>0?'L':'R',x:d.px+Math.sin(a)*8+Math.sin(d.body)*6,y:ground(d.px,d.pz),z:d.pz+Math.cos(a)*8+Math.cos(d.body)*6,force:1.8});}}}
      else if (!d.slam) {
        d.u=1;
        d.spin+=dt*.62*Math.sin(Math.max(.2,d.angle));
        d.angle+=d.spin*dt;
        if (d.angle>=flat) {
          d.angle=flat;d.slam=1;d.bounce=d.spin;d.stage='lying';d.t=0;
          const l=56,m=Math.sin(d.yaw)*24,n=Math.cos(d.yaw)*24;
          for (const s of ['armL','armR']) springs[s][0].v-=90;
          springs.head[0].v+=60;springs.jaw[0].v+=120;
          events.land({x:d.px+m,z:d.pz+n,yaw:d.yaw,length:l,width:26});
        }
      }
      if (d.knees && !d.slam) d.u=1+clamp((d.angle-.34)/(flat-.34),0,1);
    } else if (d.stage==='lying') {
      // it gives once, and is still
      d.u=2;d.angle=flat-.055*Math.exp(-d.t*3.2)*Math.abs(Math.sin(d.t*6.5));
      d.body=d.yaw-d.roll;
    } else {
      // on to its belly, up on its arms, a knee under, and heaves itself upright
      const t=d.t,r=smooth(0,1.5,t);
      d.roll=d.from*(1-r);d.body=d.yaw-d.roll;
      const up=smooth(1.2,3.5,t);
      d.u=t<3.5?2-up:1-smooth(3.6,6.0,t);
      d.angle=mix(flat,.5,up)*(1-smooth(3.9,6.3,t));
      if (act) act.t=t;
      if (t>=6.4) {
        const f=d.feet,yaw=d.yaw;
        down=null;act=null;
        gait.plant(d.px,d.pz,yaw,ground);
        gait.feet.forEach((g,i)=>Object.assign(g,{x:f[i].x,y:ground(f[i].x,f[i].z),z:f[i].z,yaw:f[i].yaw}));
        Object.assign(at,{x:d.px,z:d.pz,yaw});yawWas=yaw;
      }
    }
    return k;
  }

  // --- every frame ---------------------------------------------------------------------------------------------------------------
  function update(dt,want) {
    if (want.ground) ground=(x,z)=>{const y=want.ground(x,z);return Number.isFinite(y)?y:at.y;};
    clock+=dt;
    for (const k in target) {const t=target[k];t[0]=t[1]=t[2]=0;}
    const kneels=act?.def.kneels,still=kneels && !act.leaving && act.t>kneels[0] && act.t<kneels[1];
    gait.update(dt,want,ground,hurt,Boolean(down) || Boolean(still));
    const b=gait.body;
    if (!down) {at.x=b.x;at.z=b.z;at.yaw=b.yaw;} else {at.x=down.px;at.z=down.pz;at.yaw=down.body;}
    const striking=playAct(dt);
    const fallen=down?drop(dt):0;
    at.y+=(ground(at.x,at.z)-at.y)*(1-Math.exp(-dt*4));
    // set down before the ground under it was known: it stands there anew
    if (Math.abs(ground(at.x,at.z)-at.y)>15) {if (down) at.y=ground(at.x,at.z);else {place(at.x,at.z,at.yaw);return;}}
    origin.set(at.x,at.y,at.z);
    const yaw=down?down.body:at.yaw,s=Math.sin(yaw),c=Math.cos(yaw),[L,R]=gait.feet;
    const v=down?0:b.vx*s+b.vz*c;
    // --- poses: how it stands, breathes, walks
    add(STAND,target,1);
    const T=n=>target[n] ??= [0,0,0];
    const effort=clamp(.25+Math.abs(v)*.05+hurt*.5+(act?.2:0),0,1);
    breath+=dt*(.16+.16*effort);
    const inhale=.5-.5*Math.cos(breath*2*Math.PI),n=(a,b)=>Math.sin(clock*a+b)*.6+Math.sin(clock*a*1.73+b*2.1)*.4;
    const awake=down?(down.stage==='lying'?.12:.4):1;
    T('lungs')[0]+=(inhale*4.5-1)*(.6+effort*.7)*Math.max(.5,awake);
    T('chest')[0]-=inhale*1.6*awake;T('spine2')[0]-=inhale*.7*awake;T('neck1')[0]+=inhale*1.3*awake;T('jaw')[0]+=(2+4*effort)*(1-inhale)*awake;
    T('clavL')[2]+=inhale*2*awake;T('clavR')[2]-=inhale*2*awake;
    T('chest')[1]+=n(.31,1)*1.4*awake;T('spine1')[2]+=n(.27,4)*.8*awake;T('head')[2]+=n(.4,2)*2*awake;
    for (const [m,e] of [['L',1],['R',-1]]) {
      T('arm'+m)[0]+=n(.5,3+e)*2*awake;T('fore'+m)[0]+=n(.43,5+e)*3*awake;T('hand'+m)[0]+=n(.6,e)*3*awake;T('curl'+m)[0]+=n(.7,2*e)*5*awake;
      T('arm'+m)[2]+=e*hurt*3;
    }
    // how far one foot is before the other, and who carries
    const fore=down?0:((L.x-R.x)*s+(L.z-R.z)*c)/2,go=smooth(.3,4,Math.abs(v)),swing=clamp(fore/8,-1,1);
    const carry=down?0:L.swing>=0?-1:R.swing>=0?1:0;
    pace+=dt*.21;
    const idle=Math.sin(pace)+.35*Math.sin(pace*2.3+1),bias=carry?carry*.5*WIDE:go>.3?0:idle*1.5;
    T('hips')[1]-=swing*9;T('spine1')[1]+=swing*4;T('spine2')[1]+=swing*5;T('chest')[1]+=swing*8;T('neck1')[1]-=swing*2;T('neck2')[1]-=swing*3;T('head')[1]-=swing*3;
    T('hips')[2]+=carry*3.2;T('spine1')[2]-=carry*2.4;T('spine2')[2]-=carry*3;T('chest')[2]-=carry*2.6;T('neck2')[2]+=carry*2;T('head')[2]+=carry*2.5;
    T('armL')[0]+=swing*13;T('armR')[0]-=swing*13;T('foreL')[0]+=swing*5-5*go;T('foreR')[0]-=swing*5+5*go;T('clavL')[1]+=swing*3;T('clavR')[1]+=swing*3;
    // it leans into its speed, back against stopping
    lean+=((v-vWas)/dt-lean)*(1-Math.exp(-dt*3));vWas=v;
    const l=clamp(v*.75+lean*2.2,-9,11);
    T('hips')[0]+=l*.3;T('spine1')[0]+=l*.4;T('spine2')[0]+=l*.4;T('chest')[0]+=l*.3;T('neck1')[0]-=l*.4;T('neck2')[0]-=l*.4;T('head')[0]-=l*.5;
    if (hurt) {T('chest')[0]+=hurt*6;T('neck1')[0]+=hurt*7;T('head')[0]+=hurt*3;T('jaw')[0]+=hurt*6;T('spine1')[2]-=hurt*(carry>0?3:0);}
    if (down) bodyDown(T,fallen);
    watch(dt,want.look,yaw,T);
    // --- the springs
    const turned=wrap(yaw-yawWas)/RAD;yawWas=yaw;
    for (const n of limbs) {
      const t=target[n],p=springs[n],k=DRAG[n];
      if (k) p[1].y-=turned*k;
      const m=kind(n)==='finger'?fingers(n):null;
      const a=p[0].step(m?m[0]:t?.[0] ?? 0,dt),b=p[1].step(t?.[1] ?? 0,dt),e=p[2].step(m?m[1]:t?.[2] ?? 0,dt);
      turnOf(rig.local[rig.index[n]],a,b,e);
    }
    const tl=T('tail');
    tail.forEach((f,k)=>{
      const far=k/(TAIL-1);
      f[1].y-=turned*(.23-.017*k);
      f[1].y+=(springs.hips[1].v*dt)*-.12;
      const wave=Math.sin(clock*.55-k*.42)*(2.4+3*go)*awake+Math.sin(clock*.23-k*.3+1)*2*awake-swing*(1.6-far);
      const b=f[1].step(wave+tl[1]/TAIL*(.7+.6*far),dt),a=f[0].step(tl[0]/TAIL+Math.sin(clock*.4-k*.5)*.9*awake,dt);
      turnOf(rig.local[rig.index['tail'+k]],a,b,0);
    });
    const lung=lungs.step(T('lungs')[0],dt);
    air=lung;
    rig.scale[rig.index.ribs].set(1+lung*.005,1+lung*.004,1+lung*.011);
    rig.scale[rig.index.gut].set(1+lung*.003,1,1-lung*.006);
    rig.scale[rig.index.craw].setScalar(1+Math.max(0,lung)*.006+Math.max(0,springs.jaw[0].y)*.0035);
    // --- where the hips are
    const mv=springs.move,mx=mv[0].step(T('move')[0],dt),my=mv[1].step(T('move')[1],dt),mz=mv[2].step(T('move')[2],dt),hips=rig.index.hips;
    const drop_=bob.step(0,dt),sx=side.step(bias*(down?0:1),dt),sz=surge.step(0,dt);
    const P=rig.shift[hips],turn=rig.local[hips];
    q0.setFromAxisAngle(UP,yaw);
    if (!down) {
      const x=at.x+c*(sx+mx)+s*(mz+sz-1.3+go*.9),z=at.z-s*(sx+mx)+c*(mz+sz-1.3+go*.9);
      const low=Math.min(L.swing>=0?1e9:L.y,R.swing>=0?1e9:R.y,1e8),mean=low>1e7?at.y:mix(low,L.swing>=0?R.y:R.swing>=0?L.y:(L.y+R.y)/2,.5);
      // over the standing foot it is highest, between two feet lowest: a pendulum turned over
      const under=carry?gait.feet[carry>0?0:1]:null,past=under?((under.x-b.x)*s+(under.z-b.z)*c)/9:1;
      let y=mean+HIPS-1.6-go*(.2+1.2*Math.min(1,past*past))-hurt*1.2;
      // never higher than its standing legs reach; a foot just down draws it there within a moment
      let top=1e9,most=1e9;
      for (const f of gait.feet) if (f.swing<0) {
        const e=f.side*6.7,hx=x+c*e,hz=z-s*e,d2=(hx-f.x)**2+(hz-f.z)**2,reach=f.y+5.6+f.pitch*3+Math.sqrt(Math.max(60,20.6**2-d2));
        top=Math.min(top,reach);most=Math.min(most,reach+.35+5*Math.max(0,.2-f.since));
      }
      y=Math.min(high.step(Math.min(y,top),dt)+drop_+my,most);
      P.set(x-origin.x,y-origin.y,z-origin.z).sub(rig.offset[hips]);
      turn.premultiply(q0);
    } else {
      const d=down,dx=Math.sin(d.yaw),dz=Math.cos(d.yaw),u=d.u,belly=Math.abs(Math.cos(d.roll)),rest=mix(8.3,7.2,belly);
      const along=u<1?mix(0,3.2,u):mix(3.2,17.5,Math.sin((u-1)*Math.PI/2)**1.15),x=d.px+dx*along,z=d.pz+dz*along;
      const g=ground(x,z),y=u<1?mix(at.y+HIPS-1.2,g+KNEEL,u):mix(g+KNEEL,g+rest,smooth(0,1,u-1));
      high.set(y);
      P.set(x,y+drop_*.6,z);
      // from whatever pose it had
      d.off ??= d.hips.clone().sub(P);
      P.addScaledVector(d.off,1-smooth(0,1.2,d.stage==='falling'?d.t:9)).sub(origin).sub(rig.offset[hips]);
      q1.setFromAxisAngle(v0.set(dz,0,-dx),d.angle*(u<1?.75:mix(.75,1,u-1)));
      turn.premultiply(q0).premultiply(q1);
    }
    rig.solve();
    // --- legs
    for (const f of gait.feet) leg(f,yaw,down);
    if (down) lie(dt);
    const shut=guard.step(T('guard')[0],dt);
    if (shut>.01) for (const [m,e,x,y,z] of [['L',1,-5.5,35,22.5],['R',-1,5.5,31,20.5]]) { // one forearm over the other, elbows low
      rig.carry(goal,'chest',x,y,z);rig.way(pole,'chest',e*.75,-.65,-.1);
      rig.reach('arm'+m,'fore'+m,'hand'+m,goal,pole,Math.min(1,shut));
    }
    // Between close walls the forearms are carried before it; a blow is still a blow.
    const spare=down || act && /^(swipe|stomp|buckle|stagger|breath|roar|shield)$/.test(act.name)?0:1;
    for (const [i,m,e] of [[0,'L',1],[1,'R',-1]]) {
      const w=tuck[i].step(tight[i]*spare,dt)*(1-shut);
      if (w<.01 || down) continue;
      rig.carry(goal,'chest',e*(8.6+swing*e),29.5+swing*e*1.6,20.5+swing*e*2.2);rig.way(pole,'chest',e*.42,-.85,-.35);
      rig.reach('arm'+m,'fore'+m,'hand'+m,goal,pole,Math.min(.94,w));
    }
    plant(palm.step(down?0:T('plant')[0],dt));
    tailClear();
    soften(dt);
    if (striking) strike(dt);else was=null;
    lids(dt);
  }

  /** What is soft swings on after the bones have stopped, and what works swells: the thigh that carries, the arm that bends. */
  function soften(dt) {
    for (const f of flesh) {
      const j=rig.parent[f.i],p=v0.copy(rig.offset[f.i]).applyQuaternion(rig.q[j]).add(rig.p[j]).add(origin);
      if (f.fresh || f.was.distanceToSquared(p)>25) {f.at.copy(p);f.v.set(0,0,0);f.was.copy(p);f.fresh=false;}
      const k=f.w*f.w;
      for (const a of ['x','y','z']) f.v[a]+=(k*(p[a]-f.at[a])+2*f.z*f.w*((p[a]-f.was[a])/dt-f.v[a]))*dt;
      f.was.copy(p);f.at.addScaledVector(f.v,dt);
      const d=v1.copy(f.at).sub(p),l=d.length();
      if (l>1e-5) d.multiplyScalar(f.most*Math.tanh(l/f.most)/l);
      rig.shift[f.i].copy(d.applyQuaternion(q0.copy(rig.q[j]).invert()));
    }
    for (const [k,m] of [[0,'L'],[1,'R']]) {
      const bent=(a,b,c)=>1-rig.p[rig.index[a]].distanceTo(rig.p[rig.index[c]])/(rig.offset[rig.index[b]].length()+rig.offset[rig.index[c]].length());
      const q=load[k].step(down || gait.feet[k].swing>=0?0:1,dt)*(.05+.5*bent('thigh'+m,'shin'+m,'foot'+m)),b=.42*bent('arm'+m,'fore'+m,'hand'+m);
      rig.scale[rig.index['quad'+m]].set(1+q,1,1+q);rig.scale[rig.index['biceps'+m]].set(1+b,1,1+b);
    }
  }

  function fingers(n) {
    const m=n.at(-1),e=m==='L'?1:-1,curl=target['curl'+m]?.[0] ?? 0,part='abc'.indexOf(n.at(-2)),f=n.slice(0,2);
    return f==='th'?[-curl*.35,-e*curl*(.35+.2*part)]:[f==='f1'?-curl*.12:f==='f3'?curl*.12:0,-e*curl*(.7+.35*part)];
  }

  function watch(dt,p,yaw,T) {
    const head=rig.index.head;
    let a=0,b=0;
    const hold=act && (act.name==='swipe' || act.name==='tail' || act.name==='stagger' || act.name==='buckle' || act.name==='recoil' || act.name==='shield')?.4:1;
    const aim=act?.name==='breath' && act.opts.target?act.opts.target:p;
    if (aim && !(down && down.stage!=='rising')) {
      const h=v0.copy(rig.p[head]).add(origin),dx=aim.x-h.x,dz=aim.z-h.z,flat=Math.hypot(dx,dz);
      a=clamp(wrap(Math.atan2(dx,dz)-yaw)/RAD,-78,78)*hold;b=clamp(Math.atan2(h.y-aim.y,flat)/RAD,-30,52)*hold;
    } else if (!down) {
      if ((glance.next-=dt)<0) glance={x:(Math.random()-.5)*64,y:Math.random()*16-2,next:2.5+Math.random()*4};
      a=glance.x;b=glance.y;
    }
    const x=look[0].step(a,dt),y=look[1].step(b,dt);
    T('chest')[1]+=x*.1;T('neck1')[1]+=x*.22;T('neck2')[1]+=x*.28;T('head')[1]+=x*.4;
    T('chest')[0]+=y*.08;T('neck1')[0]+=y*.24;T('neck2')[0]+=y*.28;T('head')[0]+=y*.4;
    // the eyes are there first
    const ex=eyes[0].step(clamp(a-x,-24,24)+Math.sin(clock*1.9)*1.2,dt),ey=eyes[1].step(clamp(b-y,-16,16),dt);
    turnOf(rig.local[rig.index.eyeL],ey,ex,0);turnOf(rig.local[rig.index.eyeR],ey,ex,0);
  }
  function lids(dt) {
    blink-=dt;
    if (blink<-.34) blink=2.2+Math.random()*5;
    const shut=down?.stage==='lying'?.8:blink<0?Math.sin(-blink/.34*Math.PI):act?.name==='shield'?.6:hurt*.25;
    for (const [m,e] of [['L',1],['R',-1]]) rig.local[rig.index['lid'+m]].setFromAxisAngle(v0.set(.613,0,-.79*e),shut*1.2);
  }

  const pole=new Vector3(),goal=new Vector3(),foot=new Quaternion(),lying=new Quaternion();
  function leg(f,yaw,d) {
    const m=f.side>0?'L':'R',F=d?d.feet[f.side>0?0:1]:f,u=d?d.u:0;
    const kneel=d?smooth(0,1,u):0;
    let pitch=d?mix(0,.95,kneel):f.pitch;
    const hip=rig.p[rig.index['thigh'+m]],base=v3.set(F.x-origin.x,(d?ground(F.x,F.z)+F.over*(1-smooth(0,.45,d.stage==='falling'?d.t:9)):f.y)-origin.y,F.z-origin.z);
    const sole=foot.setFromAxisAngle(UP,F.yaw);
    if (!d) {q1.set(-Math.sin(Math.atan(f.ahead)/2),0,0,Math.cos(Math.atan(f.ahead)/2));q2.set(0,0,Math.sin(Math.atan(f.lean)/2),Math.cos(Math.atan(f.lean)/2));sole.multiply(q1).multiply(q2);}
    const ankle=p=>{const o=p>0?BALL:HEEL;return goal.copy(ANKLE).sub(o).applyQuaternion(q1.set(Math.sin(p/2),0,0,Math.cos(p/2))).add(o).applyQuaternion(sole).add(base);};
    ankle(pitch);
    // the heel comes up before the leg is drawn out straight
    if (!d && f.swing<0) for (let k=0;k<7 && pitch<.8 && goal.distanceTo(hip)>20.2;k++) ankle(pitch=Math.max(pitch,0)+.1);
    q1.set(Math.sin(pitch/2),0,0,Math.cos(pitch/2));
    sole.multiply(q1);
    const out=f.side*.36,y=(yaw+F.yaw)/2;
    pole.set(Math.sin(y)+Math.cos(y)*out,0,Math.cos(y)-Math.sin(y)*out);
    if (u>1) { // the legs are drawn out behind
      const w=smooth(1.05,1.85,u),dx=Math.sin(d.yaw),dz=Math.cos(d.yaw),body=q2.copy(rig.q[rig.index.hips]);
      const wide=v0.set(f.side*7.6,0,0).applyQuaternion(body),high=Math.max(0,wide.y);
      const x=rig.p[rig.index.hips].x+wide.x*.9-dx*18.2,z=rig.p[rig.index.hips].z+wide.z*.9-dz*18.2,g=ground(x+origin.x,z+origin.z)-origin.y;
      goal.lerp(v1.set(x,g+2.9+high*.55,z),w);
      v1.set(f.side*.35,0,1).applyQuaternion(body);
      pole.lerp(v1,w);
      lying.copy(body).multiply(q1.set(Math.sin(.62),0,0,Math.cos(.62)));
      sole.slerp(lying,w);
    }
    rig.reach('thigh'+m,'shin'+m,'foot'+m,goal,pole,1,.996);
    rig.aim(rig.index['foot'+m],sole);
    // the toes stay down while the heel lifts, hang when the foot is in the air, and spread under weight
    const air=d?0:smooth(0,1.2,f.h),bent=pitch>0?pitch/RAD:0,hold=d?smooth(1.9,1.1,u):1;
    for (const [k,t] of [[1,'t1'],[2,'t2'],[3,'t3'],[4,'t4']]) {
      const i=rig.index[t+m];
      turnOf(rig.local[i],mix(-bent*hold,12+4*k,air)+(pitch<0 && !d?-3:0),0,0);
      rig.solve(i);
    }
  }

  // --- the body on the ground ------------------------------------------------------------------------------------------------------
  function bodyDown(T,belly) {
    const d=down,r=clamp(d.roll/1.2,-1,1),a=smooth(0,.5,d.t);
    if (d.stage==='falling') {
      const reach=smooth(1.0,2.1,d.t),loose=1-reach;
      const flail=Math.sin(d.t*3.1)*smooth(0,.8,d.t);
      add({spine1:[-6,0,0],spine2:[-8,0,0],chest:[-12,0,0],neck1:[-8,0,0],head:[-16,0,0],jaw:[26,0,0],armL:[-30+flail*16,0,44],armR:[-30-flail*16,0,-44],foreL:[-28,0,0],foreR:[-28,0,0],tail:[-30,0,0]},T,a*loose);
      add({spine1:[4,0,0],spine2:[5,0,0],chest:[6,0,0],neck1:[-14,0,0],neck2:[-12,0,0],head:[-14,0,0],jaw:[20,0,0],armL:[-92,-8,24],armR:[-92,8,-24],foreL:[4,0,0],foreR:[4,0,0],handL:[-42,0,0],handR:[-42,0,0],curlL:[-12,0,0],curlR:[-12,0,0],tail:[34,0,0]},T,reach*(.35+.65*belly));
      add({armL:[-60,0,r>0?88:6],armR:[-60,0,r<0?-88:-6],neck1:[0,0,-r*10],head:[0,0,-r*12]},T,reach*(1-belly));
    } else {
      const up=d.stage==='rising'?d.t:0,flat=d.stage==='rising'?1-smooth(.2,1.5,up):1,push=smooth(.6,1.5,up)*(1-smooth(3.2,4.4,up)),heave=smooth(3.2,4.2,up)*(1-smooth(5.2,6.3,up));
      add({neck1:[-6,r*6,0],neck2:[-5,r*8,0],head:[-6,r*22,-r*6],jaw:[14,0,0],armL:[-112,-6,38],armR:[-128,6,-30],foreL:[-34,0,0],foreR:[-46,0,0],handL:[4,0,0],handR:[4,0,0],curlL:[10,0,0],curlR:[10,0,0]},T,flat*(.3+.7*belly));
      add({armL:[-50,0,r>0?84:-14],armR:[-50,0,r<0?-84:14],foreL:[-30,0,0],foreR:[-30,0,0]},T,flat*(1-belly));
      add({spine1:[-4,0,0],spine2:[-8,0,0],chest:[-12,0,0],neck1:[-27,0,0],neck2:[-24,0,0],head:[-26,0,0],armL:[-66,0,16],armR:[-66,0,-16],foreL:[-34,0,0],foreR:[-34,0,0],handL:[-50,0,0],handR:[-50,0,0],curlL:[-6,0,0],curlR:[-6,0,0]},T,push);
      add({spine1:[12,0,0],spine2:[12,0,0],chest:[12,0,0],neck1:[-6,0,0],head:[10,0,0],armL:[-34,0,12],armR:[-34,0,-12],foreL:[-34,0,0],foreR:[-34,0,0]},T,heave);
    }
  }
  /** One palm on the ground beside the knee: where it first comes down it stays. */
  function plant(w) {
    if (w<.02) {held=null;return;}
    if (act?.name==='buckle') {
      const e=act.side==='L'?1:-1,a=at.yaw;
      held ??= {e,x:at.x+Math.sin(a)*15+Math.cos(a)*e*10.5,z:at.z+Math.cos(a)*15-Math.sin(a)*e*10.5,yaw:a,hit:false};
      if (!held.hit && act.t>1.02) {held.hit=true;const kx=at.x+Math.cos(a)*e*9+Math.sin(a)*3,kz=at.z-Math.sin(a)*e*9+Math.cos(a)*3;events.step({side:act.side,x:kx,y:ground(kx,kz),z:kz,force:2});}
    }
    if (!held) return;
    const m=held.e>0?'L':'R',sh=rig.p[rig.index['arm'+m]];
    goal.set(held.x-origin.x,ground(held.x,held.z)-origin.y+3,held.z-origin.z);
    if (goal.distanceTo(sh)>26) goal.sub(sh).setLength(26).add(sh);
    pole.set(Math.cos(held.yaw)*held.e-Math.sin(held.yaw)*.6,.35,-Math.sin(held.yaw)*held.e-Math.cos(held.yaw)*.6);
    rig.reach('arm'+m,'fore'+m,'hand'+m,goal,pole,Math.min(1,smooth(0,.95,w)));
  }
  const floor=(p)=>ground(p.x+origin.x,p.z+origin.z)-origin.y;
  const rest=(a,b,r,w,lift)=>{const i=rig.index[a],k=rig.index[b];rig.lay(i,k,floor(rig.p[k])+r,w,lift);};
  function lie(dt) {
    const d=down,w=d.stage==='falling'?smooth(1.75,2,d.u)*.6:d.stage==='lying'?smooth(-.2,.5,d.t):1-smooth(.2,1.2,d.t);
    worn=w;
    // getting up, the neck stays stretched out ahead of the chest and comes up with it
    const up=d.stage==='rising',n=up?1-smooth(2,3.2,d.t):w;
    const neck=(a,b,r,w)=>rest(a,b,up?Math.max(r,rig.p[rig.index[a]].y-floor(rig.p[rig.index[b]])-1.6):r,w);
    neck('neck1','neck2',5.8,n*.9);neck('neck2','head',4.9,n*.9);neck('head','tongue2',2.7,n*.8);
    rest('neck2','head',4.5,1,true);rest('head','tongue2',2.1,1,true);
    for (const m of 'LR') {
      rest('arm'+m,'fore'+m,2.9,w*.85);rest('fore'+m,'hand'+m,1.9,w*.95);rest('hand'+m,'f2a'+m,1.2,w*.9);
      rest('arm'+m,'fore'+m,2.7,1,true);rest('fore'+m,'hand'+m,1.8,1,true);rest('hand'+m,'f2a'+m,1.1,1,true);
      for (const f of ['f1','f2','f3']) rest(f+'a'+m,f+'b'+m,.9,1,true);
    }
    if (d.stage==='rising' && d.t>.6 && d.t<4.4) hands(smooth(.6,1.5,d.t)*(1-smooth(3.4,4.4,d.t)));
  }
  /** Both palms push against the ground ahead of the shoulders. */
  function hands(w) {
    for (const [m,e] of [['L',1],['R',-1]]) {
      const a=down.yaw,sh=rig.p[rig.index['arm'+m]],x=down.px+Math.sin(a)*36+Math.cos(a)*e*12-origin.x,z=down.pz+Math.cos(a)*36-Math.sin(a)*e*12-origin.z;
      goal.set(x,ground(x+origin.x,z+origin.z)-origin.y+3.2,z);
      if (goal.distanceTo(sh)>27) goal.sub(sh).setLength(27).add(sh);
      pole.set(Math.cos(a)*e-Math.sin(a)*.4,.5,-Math.sin(a)*e-Math.cos(a)*.4);
      rig.reach('arm'+m,'fore'+m,'hand'+m,goal,pole,w);
    }
  }
  function tailClear() {
    for (let k=0;k<TAIL-1;k++) {
      const i=rig.index['tail'+k],n=rig.index['tail'+(k+1)],f=floor(rig.p[n])+TAIL_R[k+1]*.94;
      rig.lay(i,n,f,1,true);
      // and its weight lies on the ground where it can
      const over=rig.p[n].y-f;
      if (over>0 && (k>4 || down)) rig.lay(i,n,f,down?.5*Math.min(1,down.u):smooth(0,6,over)*.3);
    }
  }

  // --- what its claws, tail and feet sweep through ------------------------------------------------------------------------------------
  let was=null,lastStrike=0;
  function strike(dt) {
    const list=act.name==='tail'?[4,6,8].map(k=>['tail',rig.p[rig.index['tail'+k]],TAIL_R[k]+1]):[['claws',v0.copy(rig.p[rig.index['f2c'+act.side]]).lerp(rig.p[rig.index['hand'+act.side]],.3),4.2],['claws',v1.copy(rig.p[rig.index['fore'+act.side]]).lerp(rig.p[rig.index['hand'+act.side]],.7),3.2]];
    const now=list.map(([,p])=>p.clone().add(origin));
    lastStrike+=dt;
    if (was && lastStrike>=.055) {
      now.forEach((p,i)=>{
        const dx=(p.x-was[i].x)/lastStrike,dz=(p.z-was[i].z)/lastStrike,speed=Math.hypot(dx,dz);
        if (speed>9) events.strike({part:list[i][0],x:p.x,y:p.y,z:p.z,r:list[i][2],dx:dx/speed,dz:dz/speed,force:speed/30});
      });
      was=now;lastStrike=0;
    } else if (!was) {was=now;lastStrike=0;}
  }

  return {
    at,origin,gait,place,update,start,stop,
    get action() {return down?(down.stage==='rising'?'rise':'topple'):act?.name ?? null;},
    get progress() {return down?(down.stage==='falling'?clamp(down.t/3.4,0,.99):down.stage==='lying'?1:clamp(down.t/6.4,0,1)):act?clamp(act.t/act.length,0,1):0;},
    get act() {return act;},get down() {return down;},get air() {return air;},
    set hurt(v) {hurt=v;},set tight(v) {tight=v;},
    /** Blowing: 0 none, below 0 drawing breath, 0..1 the stream. */
    get stream() {return act?.name==='breath' && !act.leaving?(act.t<act.in-.12?-smooth(0,act.in-.12,act.t):smooth(0,.25,act.t-act.in+.12)):0;},
    /** A blow: on top of whatever it does, the part gives, then what it hangs from. dir in the world. */
    flinch(part,dx,dy,dz,strength,lever=0) {
      const s=Math.sin(at.yaw),c=Math.cos(at.yaw),ahead=dx*s+dz*c,left=dx*c-dz*s,k=clamp(strength,.1,6)*(down?.3:1);
      const kick=(n,a,b,e)=>{const p=springs[n];p[0].v+=a*k;p[1].v+=b*k;p[2].v+=e*k;},mid=/head|neck/.test(part)?.5:1;
      kick('spine1',ahead*18*mid,lever*22,-left*16*mid);kick('spine2',ahead*26*mid,lever*30,-left*22*mid);kick('chest',ahead*40*mid,lever*44,-left*32*mid);
      const h=/head|neck/.test(part)?3:1;
      kick('neck1',-ahead*18+ahead*30*(h-1),left*14*h,left*10);kick('neck2',-ahead*24+ahead*36*(h-1),left*22*h,left*16);kick('head',-ahead*42+ahead*50*(h-1),left*36*h,left*30);
      kick('jaw',70+60*(h-1),0,0);
      for (const [m,e] of [['L',1],['R',-1]]) {const own=part==='arm'+m?3:1;kick('arm'+m,ahead*38*own,0,(e*30-left*22)*own);kick('fore'+m,-50*own,0,0);kick('hand'+m,-40*own,0,0);}
      bob.v-=1.6*k*(/shin|thigh|hips/.test(part)?2:1);
      springs.move[0].v+=left*3.2*k;springs.move[2].v+=ahead*3.2*k;
      for (let i=0;i<4;i++) tail[i][1].v-=left*9*k;
      if (/shin/.test(part)) kick('hips',0,0,-left*18);
    },
  };
}
