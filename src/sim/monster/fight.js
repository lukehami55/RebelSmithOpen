// The scene of the fight: the town with everything that breaks in it, the monster on its road, the player's stand, the shells, and
// the acts they play together, from the first tremor to the fall. round.js decides, this shows it. main.js owns the screens.
import * as THREE from 'three';
import {createEffects} from '../../game/fx/effects.js';
import {createDestruction} from '../../game/destruction/index.js';
import {createWrecks} from '../sandbox/wrecks.js';
import {rehearse} from '../sandbox/rehearse.js';
import {createBeacon} from './beacon.js';
import {createBoarding} from './boarding.js';
import {createBirds} from './birds.js';
import {STONE,createBlows} from './blows.js';
import {createCanopy} from './canopy.js';
import {createCars} from './cars.js';
import {RISING,UNDER,createEmerge,risen} from './emerge.js';
import {GATE} from './giant.js';
import {TITAN,laid} from './figure.js';
import {createFoe} from './foes.js';
import {footing} from './footing.js';
import {createHurled} from './hurled.js';
import {createLane} from './lane.js';
import {OFF,overIt,roomTo} from './lying.js';
import {ENOUGH,TALL,costOf,lostFor,momentsOf} from './sightline.js';
import {createOutline} from './outline.js';
import {createPrints} from './prints.js';
import {createHeapMaterial,createLitter} from './ruins.js';
import {createHelicopter} from './helicopter.js';
import {PACES} from './passage.js';
import {createRoofs} from './roofs.js';
import {createRound,judge,lanesOf,savedOf} from './round.js';
import {createShells} from './shells.js';
import {createStand} from './stand.js';
import {SPIN,STEADY} from './ship.js';
import {aimOf,powerOf,targetOf} from './throw.js';
import {createWrecking,worthOf} from './wrecking.js';
import {buildMound} from '../../game/destruction/walls.js';
import {ringGap} from '../../world/destruction.js';
import {lays} from '../../render/moving.js';

/** Seconds the dust of its fall goes on rising. */
const CLOUD=1.8;
/** Seconds the picture looks ahead of a fall that leaps: what stand.js takes to follow. */
const LEAD=.5;
/** Metres its horns stand over what is struck of its head. */
const HORNS=3.5;
/** Seconds it sways before a throw decides. */
const SEEN=1.4;
/** Seconds a throw made under the red lamp waits at least until it staggers round to where it may fall, and between two that waited. */
const TURNS=.5,APART=.16;
/** How far toward where it would fall the picture is turned while it sways, metres. */
const ASIDE=19;
/** The share of the picture's height it takes, in each of its three parts: it comes to fill it. */
const FILLS=[.6,.66,.74];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,smooth=k=>k*k*(3-2*k);

/** Back to the first stand, and out to where the fall is seen again: as fast as is still a flight and not a leap, m/s and m/sÂ². */
const RETURN={most:150,hard:72};
/** On the way to the replay: where the beaten one goes back in the picture the way is short, and little of it may be lost from sight. */
const NEARER={free:50,each:.0024};
/** What a wall beside the place a fall is seen again from, or a bridge over it, counts against what shows from there. */
const WALL=1.4;
/** How much it counts, of what a fall is seen again from, that it shows as it lies and not only as it goes over. */
const LYING=.45;
/** hooks: round(type,e) as round.js emits, hit(out,{x,y,z}), missed(). The picture is one shot: nothing here cuts it. */
export async function createFight({stage,arena,detail,quality,base,sound:sounds,calm,room=2,monster='titan',hooks}) {
  // Its cries are the voice of the one that is out.
  const sound={...sounds,say(kind,options={}) {const cry=foe?.cries[kind];sounds.say(cry?cry[0]:kind,cry?{...options,rate:(options.rate ?? 1)*cry[1]}:options);}};
  const {scene,renderer,camera,fleet,world}=stage,{view}=arena,ground=footing(view),effects=createEffects(scene,view,{detail,room}),fuel=[];
  const heard=(type,e)=>{
    if (type==='fuel') fuel.push({...e,t:.14});
    if (type==='collapse') cars.unfloored(e);
    if (type!=='reset') sound.event(type,e);
  };
  // What it burns on the road is a mark on it, not a black pool: seen from this far off a scorch is kept small.
  const mark=effects.decals.add;
  effects.decals.add=(kind,x,y,z,nx,ny,nz,size,...more)=>mark(kind,x,y,z,nx,ny,nz,kind==='scorch'?Math.min(3.2,size*.45):size,...more);
  const surface=createHeapMaterial(),destruct=createDestruction({scene,world:view,effects,renderer,camera,detail,undo:true,heaps:surface,events:{on() {},emit:heard}});
  const wrecks=createWrecks({view,fleet,effects,sound:(kind,gain,rate,x,y,z)=>sound.event('crash',{x,y,z,kind,speed:9*gain})});
  const cars=createCars({fleet,view,wrecks,depth:destruct.heap.depth}),prints=createPrints(scene,ground),birds=createBirds(scene),lane=createLane(scene,arena.topAt),beacon=createBeacon(scene,effects.glow),canopy=createCanopy(view),roofs=createRoofs({arena}),heli=createHelicopter(scene),fig=()=>giant.figure ?? TITAN,stand=createStand({camera,arena,canopy,ground,roofs,heli,figure:fig,calm}),outline=createOutline(scene);
  const emerge=createEmerge({scene,effects,view,ground,surface,quality:quality==='low'?.5:1}),boarding=createBoarding({scene,camera,arena,canopy,effects,world,calm,roofs,heli});
  const eye=()=>camera.position;
  const litter=createLitter(scene,{depth:destruct.heap.depth,ground:(x,z)=>(view.bareGroundAt ?? view.groundAt)(x,z),quality:quality==='low'?.5:1});
  const wrecking=createWrecking({world,view,destruct,effects,cars,prints,eye,quality:quality==='low'?.5:1,hooks:{
    felled(e) {litter.add(e,(x,z)=>ringGap(e.ring,x,z)<1);if (state!=='replay') hooks.felled?.(e);stand.shock(clamp(e.height/90,.06,.4));},
  }});
  /** The one that is out: its body, the one that moves it, and what is its own (foes.js). */
  let creature=null,giant=null,blows=null,foe=null,out_=null;
  const doings={
    step(e,far) {sound.say('step',{at:e,gain:e.force});stand.jolt(.8*e.force,far);if (Math.random()<.35) {const t=nearTree(e);if (t) birds.rise(t.x,t.y,t.z,5,Math.atan2(t.x-e.x,t.z-e.z),5);}},
    strike(e) {sound.say('hit',{at:e,gain:.35,rate:.9});},
    plunge(e) {sound.event('splash',{...e,speed:9});sound.say('hit',{at:e,gain:.3,rate:.7});},
    breath(k,m) {if (k>0 && !burning) {burning=true;sound.say('fire',{at:m,gain:1.1});}if (k===0) burning=false;},
    land:e=>landed(e),
    /** A wing comes down; a gust of them reaches the helicopter; all that they have, for three seconds. */
    beat(e,far) {if (far<190 && state!=='choose') sound.say('beat',{at:e,gain:e.force*clamp(1.25-far/190,.15,1),rate:.9});},
    gust(k) {stand.knock({k,side:Math.random()<.5?-1:1,gust:true,from:giant.at});stand.shock(.25+.4*k);sound.say('slow',{gain:.5+.8*k,rate:.7});},
    gale() {sound.say('gale',{at:giant.at,gain:1.1});sound.say('roar',{at:creature.mouth,gain:.9});},
  };
  /** Another monster, or the first: only one of them is on the card at a time. */
  async function use(id) {
    if (out_===id) return;
    const made=await createFoe(id,{scene,base,quality,renderer,arena,view,ground,wrecking,destruct,effects,eye,goal:()=>stand.goal,hooks:doings});
    creature?.dispose();
    ({creature,giant,foe}=made);out_=id;
    blows=createBlows({effects,creature,quality:quality==='low'?.5:1});
    lane.shape(giant.airy?'flyer':'giant');
  }
  /** Where it stands or will stand when it falls: one that flies has yet to come down to it. */
  const foot=()=>giant.foot ?? giant.at,falling=()=>({...giant.at,...foot()});
  const hurled=createHurled({scene,effects});
  await use(monster);
  const shells=createShells({scene,camera,effects,hooks:{land:arrive}});
  let way=null,pin=null,round=null,state='idle',clock=0,slow=1,slowLeft=0,burning=false,town=null,fallMark=null,lanes=[],laying=null,under=[],ended=0,landmark=null,hardest=0,stray=0,beat=0,cloud=null,closing=null,films=[],shade=0,shadeAt=0,fell=0,minutes;
  const ray=new THREE.Raycaster(),q2=new THREE.Vector2(),past=new THREE.PerspectiveCamera(),poses=Array.from({length:120},()=>({t:-9,fov:45,p:new THREE.Vector3(),q:new THREE.Quaternion()}));
  let posed=0,time=0;

  function nearTree({x,z}) {
    let best=null,least=60;
    for (const c of view.colliders(x,z,42)) if (c.kind==='tree' && !c.gone) {const d=Math.hypot(c.x-x,c.z-z);if (d>9 && d<least) {least=d;best=c;}}
    return best && {x:best.x,y:best.y1+3,z:best.z};
  }
  /** A moment of the picture's time slowed: never longer than it takes to see it. */
  function linger(k,seconds) {if (!calm) {slow=Math.min(slow,k);slowLeft=Math.max(slowLeft,seconds);}}

  // --- throwing -----------------------------------------------------------------
  const town3=(o,d,far)=>{const h=view.raycast(o.x,o.y,o.z,d.x,d.y,d.z,far);return h?h.t:Infinity;};
  function local(target) {
    const c=Math.cos(giant.at.yaw),s=Math.sin(giant.at.yaw),dx=target.x-giant.at.x,dz=target.z-giant.at.z,l={x:dx*c-dz*s,y:target.y-giant.at.y,z:dx*s+dz*c};
    return ()=>{
      // An open spot moves with the limb it is on; the rest of the body with its feet.
      if (target.weak==='rock') return hurled.spot ?? target;
      if (target.weak) {const w=creature.weak().find(w=>w.id===target.weak);if (w) return w;}
      const c=Math.cos(giant.at.yaw),s=Math.sin(giant.at.yaw);
      return {x:giant.at.x+l.x*c+l.z*s,y:giant.at.y+l.y,z:giant.at.z-l.x*s+l.z*c};
    };
  }
  /** What a throw can meet, and what is open: the body, and the piece it has thrown. */
  const all=()=>hurled.flying?[...creature.volumes(),...hurled.volumes]:creature.volumes(),spots=()=>hurled.spot?[...creature.weak(),hurled.spot]:creature.weak();
  function launch(shot) {
    if (state!=='play') return false;
    const aim=aimOf(shot),target=aimed(aim,shot);
    // Thrown before it could be seen that it sways, it is not yet the choice of where it falls.
    const last=round.state==='reel' && round.reeling>SEEN,shell={last,free:tossed(),speed:aim.speed,power:powerOf(aim.speed),target,follow:target.part!==null?local(target):null,side:clamp((aim.x-.5)*1.4,-1,1)};
    // Under the red lamp a throw at it is not lost and brings down no house: it leaves as the lamp turns green, and that is soon.
    const may=round.state==='reel' && lane.shown && target.part!==null?lanes.findIndex(l=>l.good):-1;
    if (may>=0 && (waits.length || !lane.good || !last)) {
      if (!waits.length) {round.thrown(true);round.ask(may,Math.max(TURNS,SEEN-round.reeling));apart=0;}
      if (waits.length<3) waits.push(shell);
      return true;
    }
    round.thrown();
    away(shell);
    return true;
  }
  /** What was thrown under the red lamp, the first one first. */
  const waits=[];
  let apart=0;
  function lets(dt) {
    if (!waits.length) return;
    if (round.state!=='reel') {waits.length=0;return;}
    if (!lane.good || round.reeling<=SEEN || (apart-=dt)>0) return;
    apart=APART;round.hold();away({...waits.shift(),last:true});
  }
  function away(shell) {
    shells.fire(shell);
    if (round.state==='reel') under=beneath(lanes[round.lane]);
    sound.say('gun');sound.say('slow',{gain:.5});
    stand.jolt(.5,130);
  }
  /**
   * What the ball was thrown at. While the helicopter spins the picture turns under a throw that is already on its way: then it counts as
   * thrown at the picture the player saw as it left their hand (its flight through the room before), or at the moment nearest to that in
   * which it was on the monster. So nothing thrown during a spin is lost, or comes down where nobody aimed.
   */
  const tossed=()=>stand.ship.since<STEADY;
  function aimed({x,y,speed},shot) {
    const list=all(),open=spots(),at=q2.set(x*2-1,y*2-1);
    const on=cam=>{ray.setFromCamera(at,cam);return targetOf({o:ray.ray.origin,d:ray.ray.direction},list,open,town3,round.aim);};
    if (stand.ship.since>SPIN+.5) return on(camera);
    const left=clamp((shot.depth>.3?shot.depth:3.2)/speed,.05,.9)+.08;let best=null;
    for (const back of [0,.12,-.12,.25,-.25,.4,.6,.85]) {
      const when=left+back;if (when<0) continue;
      const p=poses.reduce((a,b)=>Math.abs(time-when-b.t)<Math.abs(time-when-a.t)?b:a);
      if (time-p.t>2) continue;
      past.fov=p.fov;past.aspect=camera.aspect;past.updateProjectionMatrix();past.position.copy(p.p);past.quaternion.copy(p.q);past.updateMatrixWorld();
      const target=on(past),worth=(target.weak?3:target.part!==null?2:0)-Math.abs(back)*.6;
      if (!best || worth>best.worth) best={target,worth};
    }
    const found=best?.target ?? on(camera);
    if (found.part!==null || found.weak || !tossed()) return found;
    // Nowhere near it, while it could not be aimed at all: then it goes to the monster, if that can be seen from here.
    const c=list.find(v=>v.part==='chest'),o=camera.position,d={x:(c.ax+c.bx)/2-o.x,y:(c.ay+c.by)/2-o.y,z:(c.az+c.bz)/2-o.z},l=Math.hypot(d.x,d.y,d.z);
    const straight=targetOf({o,d:{x:d.x/l,y:d.y/l,z:d.z/l}},list,open,town3,round.aim);
    return straight.part!==null?straight:found;
  }
  function arrive(shell,{x,y,z,part,dx,dy,dz}) {
    if (part==='rock' || shell.target.weak==='rock') {
      if (!hurled.spot) {effects.explosion(x,y,z,6,{kind:'building'});sound.event('explosion',{x,y,z});round.missed();if (shell.free) round.excuse();return;} // another was there before it
      smash(shell,{x,y,z,dx,dy,dz});
      return;
    }
    if (part===null) {
      if (shell.free) round.excuse();else stray++;
      scars.push({x,y,z,r:14});
      round.missed();
      const w=view.waterAt(x,z);
      if (w && w.y>y-.4) {spout(x,w.y,z);sound.event('splash',{x,y:w.y,z,speed:9});hooks.missed();return;}
      destruct.blast(x,y,z,{radius:6.5,power:150},'rocket');
      effects.explosion(x,y,z,6,{kind:'ground'});
      sound.event('explosion',{x,y,z});
      hooks.missed();
      return;
    }
    // Was it the open spot? Where the shell came down decides, not what was aimed at.
    let weak=null,least=1.25*round.aim;
    for (const w of creature.weak()) if (w.state!=='armoured') {const k=Math.hypot(x-w.x,y-w.y,z-w.z)/w.r;if (k<least && !(round.spots[weak]>0 && !(round.spots[w.id]>0))) {least=k;weak=w.id;}}
    weak??=shell.target.weak;
    const early=round.state==='reel' && !shell.last,out=early?{kind:'shrug',great:false}:round.hit({part,weak,power:shell.power});
    if (early) {round.hits++;round.missed();}
    hardest=Math.max(hardest,shell.speed);
    creature.hurt=1-round.hp/100;
    creature.hit({part,x,y,z,dx,dy,dz,strength:out.great?5:2+.9*shell.power});
    const big=out.great || out.kind==='last',off=Math.hypot(x-eye().x,y-eye().y,z-eye().z);
    blows.burst({x,y,z,dx,dy,dz},out.kind==='last'?1.4:big?1:out.kind==='broken'?.35:.05+.12*shell.power,off,struck());
    sound.event('explosion',{x,y,z});
    if (out.kind!=='last') for (let k=0;k<(big?22:9);k++) effects.debris.piece('chunk',{x:x-dx,y,z:z-dz,vx:-dx*9*Math.random()+(Math.random()-.5)*14,vy:2+Math.random()*11,vz:-dz*9*Math.random()+(Math.random()-.5)*14,size:[.3+Math.random()*.6,.25+Math.random()*.3,.3+Math.random()*.5],color:STONE(),life:20,trail:Math.random()<.2?1:0},Math.random);
    sound.say('hit',{at:{x,y,z},gain:big?1.2:.8});
    sound.say(big?'pain':'grunt',{at:{x,y,z},gain:big?1.1:.8,delay:.12});
    if (big) {effects.glow.flash(x,y,z,Math.min(40,off*.24)*(out.kind==='last'?.55:1),.22,[1,.6,.25],Math.min(2,off*.014));stand.shock(.8);linger(.3,.75);stand.jolt(1.4);} else {stand.shock(.42);stand.jolt(.6);linger(.5,.2);}
    // Nothing it is doing: then it is thrown back by it, in mid-stride.
    if (out.kind==='body' || out.kind==='broken') creature.act('recoil',{side:lever(x,z)});
    hooks.hit(out,{x,y,z});
  }

  /** What the fire of a blow has to know of the one that is struck (blows.js): how big it is, and where its head is, and will be as it leaps. */
  function struck() {
    const face=[];for (const v of creature.volumes()) if (v.part==='head') {const f={x:(v.ax+v.bx)/2,y:(v.ay+v.by)/2,z:(v.az+v.bz)/2,r:v.r+(giant.airy?3.4:1)};face.push(f);if (giant.airy) face.push({...f,y:f.y+5},{...f,y:f.y+10});}
    const c=creature.volumes().find(v=>v.part==='chest');
    return {of:Math.max(.62,Math.min(1,fig().tall/58)),eye:eye(),face,chest:c && {x:(c.ax+c.bx)/2,y:(c.ay+c.by)/2,z:(c.az+c.bz)/2,r:c.r}};
  }
  /** Which side of it a blow came down on: 'L' or 'R', its own. */
  const lever=(x,z)=>(x-giant.at.x)*Math.cos(giant.at.yaw)-(z-giant.at.z)*Math.sin(giant.at.yaw)>0?'R':'L';
  /** The piece it threw is struck in the air: it goes up, and what is left of it goes back where it came from. */
  function smash(shell,{x,y,z,dx,dz}) {
    const flown=hurled.progress,was=hurled.flying,h=creature.volumes().find(v=>v.part==='chest');
    hardest=Math.max(hardest,shell.speed);
    if (was) {hurled.burst(dx,dz,Math.hypot(x-eye().x,y-eye().y,z-eye().z)<32);hurled.shower(eye(),flown);}else blows.burst({x,y,z,dx,dy:0,dz},1);
    hurled.take();
    const out=round.hit({part:'rock',weak:'rock',power:shell.power});
    sound.event('explosion',{x,y,z});sound.say('crack',{at:{x,y,z},gain:1.2});sound.say('pain',{at:giant.at,gain:1,delay:.35});
    const off=Math.hypot(x-eye().x,y-eye().y,z-eye().z);
    effects.glow.flash(x,y,z,Math.min(46,off*.3),.45,[1,.7,.36],Math.min(3,off*.03));stand.shock(.5+.5*flown);stand.jolt(2);linger(.28,.8);
    creature.hurt=1-round.hp/100;
    // Its splinters go home.
    late.push({t:.4,f() {if (state!=='play') return;const a=creature.volumes().find(v=>v.part==='chest') ?? h,p={x:(a.ax+a.bx)/2,y:(a.ay+a.by)/2,z:(a.az+a.bz)/2},e=eye(),l=Math.hypot(p.x-e.x,p.z-e.z) || 1,ux=(p.x-e.x)/l,uz=(p.z-e.z)/l;p.x-=ux*a.r;p.z-=uz*a.r;creature.hit({part:'chest',...p,dx:ux,dy:0,dz:uz,strength:3});blows.burst({...p,dx:ux,dy:0,dz:uz},.4,150,struck());}});
    hooks.hit(out,{x,y,z});
  }
  /** Where the piece goes by: under the tail, which is to the left of the picture, or before the nose; how close, and with that how hard. */
  let going=null,reached=0; // how many have been thrown: the first that is let through strikes, whatever it is like
  function passing() {
    const e=camera.matrixWorld.elements,l=Math.hypot(e[0],e[2]) || 1,rx=e[0]/l,rz=e[2]/l,size=.8+Math.random()*.42,close=Math.random(),clip=reached++===0 || close>.25;
    // What strikes comes so near that it is seen almost until it does; what misses goes by further off.
    const m=4.3*size+(clip?1.5+(1-close)*1.6:4+(1-close)*4),side=Math.random()<.68?1:-1,on=side*-m*.8;
    going={side,size,clip,k:clip?clamp(.82+(size-.8)*.3+.08*close,.82,1):clamp((size-.35)*(.62+.5*close),.3,1),q:{x:rx*on,y:-m*.56,z:rz*on}};
    return going;
  }
  /** It was not struck: it goes by so close that its wind throws the helicopter aside, or catches it at the tail and spins it. It flies on. */
  function strikeHome() {
    const e=eye(),R=Math.random,{side,k,clip}=going ?? passing(),q=going.q,x=e.x+q.x,y=e.y+q.y+2.4,z=e.z+q.z,v=hurled.pass();
    going=null;stand.knock({k,side,gust:!clip,from:giant.at});
    // What it tears off itself and the ship goes by the door; its dust comes after it.
    for (let n=0;n<(clip?52:20);n++) {const s=.12+R()*R()*.75;effects.debris.piece(n%3?'chunk':'slab',{x:x+(R()-.5)*4,y:y+(R()-.5)*3,z:z+(R()-.5)*4,vx:v.x*(.5+.6*R())+(R()-.5)*16,vy:v.y*.5+(R()-.35)*12,vz:v.z*(.5+.6*R())+(R()-.5)*16,size:n%2?[.21,.07,.1]:[s,s*.4,s*.8],color:n%4<2?[.29,.14,.1]:[.3,.29,.27],life:9,trail:n%5===0?1.2:0},R);}
    // Where it scrapes along the metal it strikes sparks.
    if (clip) for (let n=0;n<40;n++) effects.particles.fire({x:x+(R()-.5)*1.4,y:y+(R()-.5)*1.4,z:z+(R()-.5)*1.4,vx:v.x*.5*R()+(R()-.5)*17,vy:v.y*.3+(R()-.3)*11,vz:v.z*.5*R()+(R()-.5)*17,size:.05+.05*R(),sizeEnd:.015,r:5,g:2.9,b:1,r2:2.6,g2:.6,b2:.08,life:.25+R()*.55,lift:-9.8,drag:.7,fadeIn:.004,stretch:.09});
    for (let n=0;n<22;n++) effects.smoke({x:x+(R()-.5)*6,y:y+(R()-.5)*4-1,z:z+(R()-.5)*6,vx:v.x*.35+(R()-.5)*8,vy:(R()-.5)*5,vz:v.z*.35+(R()-.5)*8,size:1.4+R()*1.6,sizeEnd:5+R()*5,r:.36,g:.34,b:.31,r2:.5,g2:.49,b2:.47,alpha:.34,life:1+R()*1.3,drag:1.1,spin:R()-.5,wind:.6,fadeIn:.05});
    if (clip) {sound.event('explosion',{x,y,z});sound.event('crash',{x,y,z,kind:'metal',speed:12});}
    else sound.event('crash',{x,y,z,kind:'metal',speed:4});
    sound.say('slow',{gain:1.3,rate:.7});
    stand.shock(clip?.75*k+.2:.35);stand.jolt(clip?2.4*k:1.1,60);shoved=true;
  }
  const late=[];
  let shoved=false;

  // --- what the round says --------------------------------------------------------
  function told(type,e) {
    switch (type) {
      case 'act': giant.act(e);if (e.name==='hurl') hurled.reach(giant.claw);if (e.name==='charge') sound.say('roar',{at:creature.mouth,gain:1.1,rate:1.1});if (e.name==='breath') {sound.say('inhale',{at:creature.mouth,gain:.8,rate:3/Math.max(3,e.seconds)});sound.say('inhale',{at:creature.mouth,gain:1,rate:1,delay:Math.max(0,e.seconds-3)});}break;
      case 'done': giant.leave();if (!hurled.passed) hurled.take();break;
      case 'stage':
        if (e.name==='hurl' && e.stage==='air') {const {q,size}=passing();hurled.loose(()=>{const p=eye();return {x:p.x+q.x,y:p.y+q.y,z:p.z+q.z};},e.seconds,size);sound.say('roar',{at:giant.at,gain:.7,rate:1.25});sound.say('slow',{gain:.6});}
        else if (e.name==='hurl' && e.stage==='home') {if (hurled.flying) strikeHome();}
        else if (e.name==='charge' && e.stage==='home') {giant.tell('stomp',{side:'L'});sound.say('roar',{at:creature.mouth,gain:1.2});stand.knock({k:.7,side:-1,gust:true,from:giant.at});stand.shock(.8);shoved=true;}
        break;
      case 'temper': giant.act({name:'roar',seconds:3.4});sound.say('roar',{at:creature.mouth,gain:1.15});stand.shock(.5);stand.widen(5);shoved=true;hurled.take();break;
      case 'open': if (e.id!=='rock') creature.setWeak(e.id,'open');sound.cue(true);break;
      case 'shut': if (e.id!=='rock') creature.setWeak(e.id,round.broken.has(e.id)?'broken':'armoured');break;
      case 'break': creature.setWeak(e.id,'broken');sound.say('crack',{at:giant.at,gain:1});break;
      case 'stagger': giant.stagger(e);sound.say('roar',{at:giant.at,gain:.8,rate:.9,delay:2.7});break;
      case 'reel': startReel();break;
      case 'lane': lane.show(e.index);giant.lean(lanes[e.index].yaw);break;
      case 'topple': topple(lanes[e.index],e.struck);break;
      case 'ruin': startRuin();break;
    }
    hooks.round(type,e);
  }
  function startReel() {
    giant.reel();
    wrecking.damp(foot().x,foot().z,75);
    sound.say('pain',{at:giant.at,gain:1,rate:.7});
    const began=performance.now();
    lanes=lanesOf(giant.falls(giant.airy?inSight(stand.goal):undefined)).map(l=>({...l}));lanes.took=performance.now()-began;
    // It sways first toward the worst of them, so that waiting is a choice too.
    round.sway(lanes.length,Math.min(1,lanes.length-1));giant.lean(lanes[round.lane].yaw);hurled.take();
    // What is counted is what will go: the same measure as when it falls.
    for (const l of lanes) {const b=beneath(l);l.under=b.length;l.struck=b;l.kept=b.some(e=>e.kept);l.cost=b.reduce((t,e)=>t+worthOf(e),0);}
    laying=lane.lay(foot(),judge(lanes));
    // It is close now, and from low down: it could reach the player.
    const g=foot(),e=eye(),b=Math.atan2(e.x-g.x,e.z-g.z);
    // And from there every one of its falls is to be seen, to where it lies, whatever of the houses stands after all.
    const falls=giant.airy?lanes.map(l=>momentsFor(falling(),l.yaw,l.struck)):[],hides=(x,y,z)=>{const each=falls.map(f=>costOf(lost(x,y,z,f)));return .5*Math.max(...each)+.5*each.reduce((t,v)=>t+v,0)/each.length;};
    closing=scout(g.x,g.z,b,[...(giant.airy?fig().shows.map(([h,,w])=>[g.x,g.y+h,g.z,w*3]):[[g.x,g.y+52,g.z,1.2],[g.x,g.y+38,g.z,1],[g.x,g.y+20,g.z,.6]]),...lanes.flatMap(l=>[[g.x+Math.sin(l.yaw)*34,g.y+24,g.z+Math.cos(l.yaw)*34,.35],[g.x+Math.sin(l.yaw)*40,g.y+7,g.z+Math.cos(l.yaw)*40,.5]])],[88,100,78,116],giant.airy?[13,20,28,38,50,66,84]:[13,20,28,38,50],{turns:[0,.3,-.3,.6,-.6,.95,-.95,1.3,-1.3],stay:-.08,low:giant.airy?40:28,steep:giant.airy?.007:.015,toll:tollFrom(e,46,.0035),beside:giant.airy?(x,y,z)=>.7*WALL*hemmed(x,y,z,g)+hides(x,y,z):null,
      free:(x,z)=>lanes.every(l=>{const dx=x-g.x,dz=z-g.z,s=Math.sin(l.yaw),c=Math.cos(l.yaw);return Math.abs(dx*c-dz*s)>22 || dx*s+dz*c<0;})});
    films=[];
  }
  /** How much of it would show from there (as far as that is known before the houses are gone) once it lies, by the way it falls: 0..1. */
  const inSight=({x,y,z})=>{const at=falling();canopy.forget();const known=new Map();return yaw=>{
    if (known.has(yaw)) return known.get(yaw);
    // All of it is asked about only where its end is seen: this is done in one picture.
    const struck=beneath({yaw});let seen=whole(shows(x,y,z,fig().lies(at,yaw).map(p=>[p.x,p.y,p.z,p.weight]),struck));
    if (seen>=.35) seen=Math.max(0,seen-costOf(lost(x,y,z,momentsFor(at,yaw,struck,null,{rough:true}))));
    known.set(yaw,seen);return seen;};};
  /** Something stands between: a low place from which it shows now and for the next stretch of its road. */
  function better() {
    const points=[],over=s=>{const p=giant.along(s),a=fig().aside(s);return {...p,x:p.x-p.dz*a,z:p.z+p.dx*a,y:ground(p.x,p.z)?.y ?? 0};}; // beside its road, if it flies there
    if (giant.airy) for (const [d,w] of [[0,1],[22,.8],[44,.6]]) {const p=over(giant.s+d),y=p.y+fig().above(giant.s+d);points.push([p.x,y+22,p.z,w],[p.x,y+15,p.z,w],[p.x+p.dz*26,y+18,p.z-p.dx*26,w*.5],[p.x-p.dz*26,y+18,p.z+p.dx*26,w*.5]);}
    else for (const [d,w] of [[0,1],[22,.8],[44,.6]]) {const p=giant.along(giant.s+d),y=ground(p.x,p.z)?.y ?? giant.at.y;points.push([p.x,y+50,p.z,w],[p.x,y+36,p.z,w],[p.x,y+17,p.z,w*.6]);}
    // And as it is now: at a tower beside its road it is still there for a while, and only then comes back. Where it sits, or does not show, that counts most.
    if (giant.airy) {const {x,y,z}=giant.at,h=fig().tall,k=giant.mode==='perch'?5:stand.hidden>.45?3:1;points.push([x,y+h*.66,z,1.3*k],[x,y+h*.35,z,.5*k]);}
    const m=over(giant.s+30);
    return scout(m.x,m.z,Math.atan2(m.dx,m.dz),points,[90,106,124,74],[12,19,27,36,48],{turns:[.14,-.14,.36,-.36,.62,-.62,.95,-.95,1.3,-1.3],free:()=>true,stay:stand.tight?0:.1,way:(x,y,z)=>.6*stand.blind({x,y,z},giant.at)+.25*stand.crowd(x,y,z,giant.at)});
  }
  /** Can the way in that goes with an act be seen from where the player is, or will be in a moment? For a lunge: which knee. */
  function fit(name) {
    const e=stand.goal,clear=(x,y,z)=>{const dx=x-e.x,dy=y-e.y,dz=z-e.z,l=Math.hypot(dx,dy,dz);return !view.raycast(e.x,e.y,e.z,dx/l,dy/l,dz/l,l-9) && canopy.shows(e.x,e.y,e.z,x,y,z,6)>(name==='lunge'?.5:.4);};
    if (giant.fit) return giant.fit(name,clear);
    const spot=(id,on=0)=>{const w=creature.weak().find(w=>w.id===id),a=giant.along(giant.s+on),b=giant.along(giant.s);return clear(w.x+a.x-b.x,w.y,w.z+a.z-b.z);};
    if (name!=='lunge') return spot('chest') && (name!=='charge' || spot('chest',26));
    const seen=id=>spot(id) && spot(id,14);
    const l=seen('kneeL'),r=seen('kneeR');
    return l && r?true:l?1:r?-1:false;
  }
  const beneath=l=>l?wrecking.about(foot().x+Math.sin(l.yaw)*33,foot().z+Math.cos(l.yaw)*33,40).filter(e=>underBody(e,l.yaw)):[];
  function underBody(e,yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw);
    for (let d=8;d<=64;d+=5) {const x=foot().x+s*d,z=foot().z+c*d;if (Math.hypot(e.x-x,e.z-z)<e.r+9 && gapTo(e.ring,x,z)<9.5) return true;}
    return underHead(e,yaw);
  }
  /** Its neck and head as they will lie, which are off the straight way when it falls to one side of where it faced. */
  const headed=(yaw,d)=>giant.airy?[foot().x+Math.sin(yaw)*(d+17),0,foot().z+Math.cos(yaw)*(d+17)]:laid(giant.at,yaw,d,0);
  function underHead(e,yaw) {
    for (let d=27;d<=49;d+=5.5) {const [x,,z]=headed(yaw,d);if (Math.hypot(e.x-x,e.z-z)<e.r+9 && gapTo(e.ring,x,z)<9.5) return true;}
    return false;
  }
  function gapTo(ring,x,z) {
    let best=Infinity,inside=false;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=clamp(((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1),0,1);best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));if (bz>z!==az>z && x<(ax-bx)*(z-bz)/(az-bz)+bx) inside=!inside;}
    return inside?0:best;
  }
  function topple(l) {
    state='fall';ended=0;closing=null;horns.off=null;horns.v=0;fell=l.fell;crushed=Boolean(l.kept);
    if (crushed) wrecking.safe=false;
    fallMark={town:destruct.mark(),cars:cars.crushed,lane:l,at:falling(),stand:stand.at,gone:new Set(wrecking.town.filter(e=>wrecking.gone(e))),spans:wrecking.spans.length};
    if (giant.airy) fallMark.down=new Set(view.colliders(fallMark.at.x,fallMark.at.z,190).filter(c=>c.gone));
    lane.hide();
    // All that lies under it as it falls from here, what its head comes down on first: that is what the picture is of.
    const [hx,,hz]=headed(l.yaw,40);
    headAt={x:hx,z:hz}; // until it lies, where its head will (see roll())
    for (const e of beneath(l)) if (!under.includes(e)) under.push(e);
    under.sort((a,b)=>ringGap(a.ring,hx,hz)-ringGap(b.ring,hx,hz));
    // What its head comes down into begins to go as it goes over, not as the head reaches it: a tower takes seconds to come down,
    // and the head would lie at the foot of what still stands of it.
    for (const e of under) e.early=underHead(e,l.yaw);
    giant.topple(l.yaw);
    sound.say('roar',{at:giant.at,gain:1.1,rate:.72});
    linger(.5,1.6);
    // Seen from where it was struck, unless something stands between, or it comes down on that very place.
    const p=camera.position,from=fallMark.at,on=clamp((p.x-from.x)*Math.sin(l.yaw)+(p.z-from.z)*Math.cos(l.yaw),0,66);
    const below=Math.hypot(p.x-from.x-Math.sin(l.yaw)*on,p.z-from.z-Math.cos(l.yaw)*on)<46,now=below?0:whole(shows(p.x,p.y,p.z,body(from,l.yaw),l.struck))-hidden(p.x,p.y,p.z,from,l);
    // Where the fall is seen best of all, for watching it again: looked for later, a little at a time.
    fallMark.film={search:filmOf(from,l),best:null};
    fallMark.strip=stripOf(from,l);
    // Better seen from a little further round: it is flown there while the monster goes over (films: what was found while it swayed).
    const near=films[lanes.indexOf(l)];
    search={now,best:near?.best ?? near?.first ?? null,search:near && !near.best && !near.first?near.search:near?null:nearFilm(from,l,p)};
  }
  const stripOf=(at,l)=>({x:at.x,z:at.z,y:at.y,s:Math.sin(l.yaw),c:Math.cos(l.yaw),length:fig().length,half:fig().half,top:fig().room.top});
  /** It is down: everything under it goes at once, the street jumps, and the dust of it rolls out. */
  function landed({x,z,yaw,length=62,width=18}) {
    const s=Math.sin(yaw),c=Math.cos(yaw),y=ground(x,z)?.y ?? giant.at.y,h=creature.volumes().find(v=>v.part==='head');
    headAt=h && {x:(h.ax+h.bx)/2,z:(h.az+h.bz)/2};
    for (const e of under) {if (!e.fall) wrecking.prepare(e,press(e,yaw));e.fall?.release();}
    for (let d=-length*.42;d<=length*.42;d+=7) {
      const px=x+s*d,pz=z+c*d,g=ground(px,pz)?.y ?? y;
      wrecking.trample(px,pz,width*.5,s,c,14);
      if (d>-length*.3) wrecking.bridge(px,pz,width*.5,s,c);
      for (const side of [-1,1]) for (let k=0;k<3;k++) roll(px,g,pz,c*side,-s*side,width,1);
      cars.step(px,pz,1.3,width*.55,60);
    }
    for (let k=0;k<40;k++) {const a=Math.random()*6.283,d=Math.random()*length*.5;effects.debris.piece(k%2?'slab':'chunk',{x:x+s*(Math.random()-.5)*length+Math.cos(a)*9,y:y+1,z:z+c*(Math.random()-.5)*length+Math.sin(a)*9,vx:Math.cos(a)*(5+9*Math.random()),vy:6+9*Math.random(),vz:Math.sin(a)*(5+9*Math.random()),size:[.5+Math.random(),.25,.5+Math.random()*.8],color:[.13,.13,.135],life:30+d*0},Math.random);}
    wrecking.graze(creature.volumes(),{x,z});
    cloud={x,z,s,c,y,length,width,left:CLOUD,clock:0};linger(.4,.9);
    wrecking.shake(x,z,120,9);
    stand.shock(1);stand.jolt(3,120);
    sound.say('fall',{at:{x,y,z},gain:1.3});
    const t=nearTree({x,z});if (t) birds.rise(t.x,t.y,t.z,24,Math.random()*6,26);
    hooks.down?.();
  }
  /** A shell into water: a column of it stands up, and falls back. */
  function spout(x,y,z) {
    const R=Math.random;
    for (let k=0;k<46;k++) {const a=R()*6.283,q=R(),v=(1-q)*5;effects.smoke({x:x+Math.cos(a)*1.6,y:y+.3,z:z+Math.sin(a)*1.6,vx:Math.cos(a)*v,vy:8+q*27,vz:Math.sin(a)*v,size:1.4+R()*1.6,sizeEnd:4+R()*4,r:.74,g:.79,b:.82,alpha:.34,life:1.7+q*1.6,drag:.4,lift:-12,spin:R()-.5,wind:.2,fadeIn:.03});}
  }
  /** Dust driven out from under it along the ground, (ux,uz) the way. k 1â€¦0: how hard. */
  function roll(x,y,z,ux,uz,width,k) {
    // Toward the picture it stays low and goes soon, so that it does not stand between the eye and the body; and so does all of it
    // about the head, which is what the picture is of.
    const e=camera.position;
    if ((e.x-x)*ux+(e.z-z)*uz>0 || headAt && Math.hypot(headAt.x-x,headAt.z-z)<18) k*=.3;
    const R=Math.random,v=(9+R()*19)*(.35+.65*k),q=.86+.2*R(),w=view.waterAt(x,z);
    if (w && w.y>y+1) { // out of water it is spray: up, white, and down again
      effects.smoke({x:x+ux*width*.4,y:w.y+.5,z:z+uz*width*.4,vx:ux*v*.7+(R()-.5)*6,vy:(7+R()*23)*(.3+.7*k),vz:uz*v*.7+(R()-.5)*6,size:4+R()*4,sizeEnd:10+R()*9,r:.72,g:.77,b:.8,alpha:.26+.2*R(),life:1.8+R()*1.6,drag:.55,lift:-11,spin:R()-.5,wind:.3,fadeIn:.04});
      return;
    }
    effects.smoke({x:x+ux*width*.4,y:y+1+R()*3*k,z:z+uz*width*.4,vx:ux*v+(R()-.5)*9,vy:1+R()*(2+5*k),vz:uz*v+(R()-.5)*9,size:4+R()*3,sizeEnd:(15+R()*10)*(.55+.45*k),r:.43*q,g:.395*q,b:.34*q,r2:.58*q,g2:.55*q,b2:.5*q,alpha:(.5+.2*R())*(.45+.55*k),life:2.2+R()*1.6+1.4*k,drag:1.05,lift:.12,spin:(R()-.5)*.5,wind:.35,fadeIn:.05});
  }
  /** And goes on boiling up along the whole of it for a while. */
  function boil(dt) {
    if (!cloud || (cloud.left-=dt)<0) {cloud=null;return;}
    for (cloud.clock+=dt;cloud.clock>.028;cloud.clock-=.028) {const d=(Math.random()-.5)*cloud.length*1.05,side=Math.random()<.5?-1:1;roll(cloud.x+cloud.s*d,cloud.y,cloud.z+cloud.c*d,cloud.c*side,-cloud.s*side,cloud.width,cloud.left/CLOUD);}
  }
  // What its head comes down into goes as it is struck, however much else is falling, and all of it at once: struck at the roof a
  // tower comes down from there, its lowest floors last, seconds after (fall.js), and the head would lie at the foot of what stands.
  // Its dust stays low and goes soon, for the head lies in it.
  const press=(e,yaw)=>{const head=underHead(e,yaw);return {dx:Math.sin(yaw),dz:Math.cos(yaw),x:foot().x,z:foot().z,y:e.base+(head?3:e.height),r:10,h:40,speed:34,lean:.3,by:'fall',urgent:head,dust:head?.1:undefined};};

  /** From where the ruin is seen, looked for while the monster still has some way to go to it. */
  function ruinFrom({x,y,z},from) {
    const {mark,a,tall,by}=ruinOf(),yaw=Math.atan2(a.x-x,a.z-z),up=Math.min(tall,66);
    // One that flies ends up on it, or before its wall: near that, whatever way it has come.
    if (giant.airy) {
      const q=giant.post(wrecking.landmark(),pin),y=q.sits?q.y:q.y-14,c=Math.cos(yaw)*14,s=Math.sin(yaw)*14;
      return scout(q.x,q.z,yaw,[[q.x,y+24,q.z,1.4],[q.x,y+13,q.z,1],[q.x+c,y+17,q.z-s,.6],[q.x-c,y+17,q.z+s,.6],[a.x,by+tall*.75,a.z,.4]],[98,116,84,134],[24,36,50,66,90],{turns:[1.15,-1.15,.75,-.75,1.6,-1.6,2.2,-2.2,2.8,-2.8],doomed:[],low:50,steep:.006,toll:tollFrom(from,120,.0014)});
    }
    // Of a tower that is what stands beside the monster, not its top; and its own walls do not hide it.
    const own=wrecking.kept.map(e=>({ring:e.ring,height:e.height,own:true}));
    return scout((x+a.x)/2,(z+a.z)/2,yaw,[[x,y+50,z,1],[x,y+28,z,1],[x,y+10,z,.5],[a.x,by+up*.9,a.z,1],[a.x,by+up*.45,a.z,.9]],[112,134,96,160],[10,18,28,42,60,84],{doomed:own,way:(px,py,pz)=>.35*stand.crowd(px,py,pz,{x:(x+a.x)/2,z:(z+a.z)/2}),toll:tollFrom(from,60,.0028)});
  }
  const ruinOf=()=>{const mark=wrecking.landmark(),a=mark ?? {x:pin.x,z:pin.z};return {mark,a,tall:mark?mark.height:8,by:mark?mark.base:ground(a.x,a.z)?.y ?? 0};};
  /** What stood there lies there: dust goes on rolling out from its foot, low and wide, and thin smoke rises here and there out of the rubble. */
  let smoulder=null;
  function smoke_(dt) {
    if (!smoulder || state==='away') return;
    const {ring,x,z,vents}=smoulder,R=Math.random,t=smoulder.t+=dt;
    for (smoulder.clock+=dt;smoulder.clock>.03;smoulder.clock-=.03) {
      const i=Math.floor(R()*ring.length),[ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],k=R(),px=ax+(bx-ax)*k,pz=az+(bz-az)*k,l=Math.hypot(px-x,pz-z) || 1,g=view.groundAt(px,pz)?.y,left=clamp(1-t/9,0,1);
      for (let n=0;n<smoulder.much;n++) if (g!==undefined && R()<left+.06) roll(px+(R()-.5)*8,g,pz+(R()-.5)*8,(px-x)/l,(pz-z)/l,6,.25+.75*left);
      if (R()<.2) {const v=vents[Math.floor(R()*vents.length)];effects.smoke({x:v.x+(R()-.5)*3,y:v.y,z:v.z+(R()-.5)*3,vx:(R()-.5)*1.2,vy:1.6+R()*1.6,vz:(R()-.5)*1.2,size:1.6+R(),sizeEnd:7+R()*6,r:.4,g:.385,b:.36,r2:.56,g2:.55,b2:.53,alpha:.13+.09*R(),life:4+R()*2.5,drag:.35,lift:.5,spin:(R()-.5)*.4,wind:.8,fadeIn:.12});}
    }
  }
  function smoulderAt({ring,x,z,base,height=20}) {
    const inside=k=>{const [px,pz]=ring[Math.floor(k*ring.length)%ring.length],q=.25+.5*Math.random();return {x:x+(px-x)*q,y:(view.groundAt(x,z)?.y ?? base)+3.5,z:z+(pz-z)*q};};
    smoulder={ring,x,z,t:0,clock:0,much:Math.round(clamp(Math.sqrt(height*Math.max(...ring.map(([a,b])=>Math.hypot(a-x,b-z))))/28,1,3)),vents:[.05,.3,.55,.8].map(inside)};
  }
  let waited=0,turned=0,worries=0;
  function startRuin() {
    state='ruin';ended=waited=turned=worries=0;landmark=wrecking.landmark();wrecking.safe=false;
    giant.leave();lane.hide();
    const a=landmark ?? {x:pin.x,z:pin.z};
    if (giant.ruin) giant.ruin(landmark,pin);
    else giant.face(Math.atan2(a.x-giant.at.x,a.z-giant.at.z));
    if (landmark) {const dx=landmark.x-giant.at.x,dz=landmark.z-giant.at.z,l=Math.hypot(dx,dz) || 1;wrecking.prepare(landmark,{dx:dx/l,dz:dz/l,y:landmark.base+Math.min(landmark.height*.6,32),r:9,h:14,speed:12,by:'end',urgent:true});if (landmark.fall) destruct.hurry(destruct.build.buildingOf(landmark.c));}
    giant.tell('roar');sound.say('roar',{at:creature.mouth,gain:1.1,rate:1});
    search=afar?{now:-1,best:afar.best,search:afar.best?null:afar.search}:{now:-1,best:null,search:ruinFrom(giant.at,eye())};
  }
  function ruin(dt) {
    // It waits with its blow until the helicopter has nearly come round to where it is seen from, and until what it strikes can fall.
    const was=ended,comes=search || stand.riding && stand.left>2.2;
    filming();waited+=dt;if (landmark?.fall?.ready===false) destruct.work(5);if (ended>1.9 || !comes && (!landmark?.fall || landmark.fall.ready || waited>11)) ended+=dt;
    if (giant.airy && !comes && !ended && (worries+=dt)>2.6) {worries=0;giant.tell('swipe',{side:'R'});}
    // On the way there the picture stays on the monster, and only then takes in what it is after.
    if (!search && !(stand.riding && stand.left>1.5)) turned=Math.min(1,turned+dt/2.4);
    const once=t=>was<t && ended>=t;
    if (once(2.1)) giant.tell('swipe',{side:'L'});
    if (once(3.7)) {landmark?.fall?.release();if (!landmark) pound(pin.x,pin.z);}
    if (once(4.3) && landmark?.ring) smoulderAt(landmark);
    if (once(4.9)) giant.tell('stomp',{side:'L'});
    if (once(6.2)) {for (const e of wrecking.about(pin.x,pin.z,24).slice(0,2)) {const dx=e.x-giant.at.x,dz=e.z-giant.at.z,l=Math.hypot(dx,dz) || 1;wrecking.prepare(e,{dx:dx/l,dz:dz/l,by:'end'})?.release();}if (!landmark) pound(pin.x,pin.z);}
    if (once(7.4)) {giant.face(giant.heading);giant.tell('roar');sound.say('roar',{at:creature.mouth,gain:1.2,rate:.92});stand.shock(.5);}
    if (ended>10.5) round.over('lost');
  }
  /** Nothing stands there: then it is the ground that is struck, and what goes up is earth and dust. */
  function pound(x,z) {
    const y=view.groundAt(x,z)?.y ?? 0,R=Math.random;
    for (let k=0;k<44;k++) {const a=R()*6.283,d=R()*5;roll(x+Math.cos(a)*d,y,z+Math.sin(a)*d,Math.cos(a),Math.sin(a),6,.4+.6*R());}
    for (let k=0;k<30;k++) {const a=R()*6.283,s=.15+R()*R()*.8,v=5+R()*11;effects.debris.piece(k%2?'slab':'chunk',{x,y:y+.6,z,vx:Math.cos(a)*v,vy:5+R()*12,vz:Math.sin(a)*v,size:[s,s*.5,s*.8],color:[.17,.145,.115],life:24},R);}
    stand.shock(.6);stand.jolt(2,120);sound.event('explosion',{x,y,z});
  }

  // --- where it is filmed from, when not from the stand ------------------------------------
  /** A search goes on for a few milliseconds of a frame, or to its end. */
  const some=(search,ms=2.5)=>{let r;for (let at=performance.now(),end=at+ms;;) {r=search.next();const now=performance.now();if (now-at>12) destruct.slow.push(`search ${Math.round(now-at)}`);if (r.done || now>end) return r;at=now;}},whole=search=>{let r;do r=search.next(); while (!r.done);return r.value;};
  /** How open the way is over L metres, 0..1. A low house it is falling on hardly counts, for that goes at once; a tower does: it
   *  stands before the picture for most of the fall, and what it leaves stands there after. */
  function open(x,y,z,dx,dy,dz,L,doomed) {
    let left=1;
    for (let t=0,n=0;n<4;n++) {
      const h=view.raycast(x+dx*t,y+dy*t,z+dz*t,dx,dy,dz,L-t);
      if (!h) return left;
      const falls=d=>doomed.find(e=>ringGap(e.ring,x+dx*d,z+dz*d)<1.5);
      t+=h.t;
      const e=falls(t);
      // One that stands before the picture and not about the place itself goes last of all: it hides the fall of a small one until that is over.
      if (!e || giant.airy && t<L-26) return 0;
      left*=e.own?1:e.height<13?.8:e.height<26?.4:.1;
      while (t<L && falls(t)) t+=2.5;
      if (t>=L) return left;
    }
    return 0;
  }
  /** The place to see a fall again from is looked for when the houses under it are gone; but they stand again when it begins. Does one of them stand
   *  in this way, L metres long? */
  function stood(x,y,z,dx,dy,dz,L,doomed) {
    for (const e of doomed) {
      if (!wrecking.gone(e)) continue; // of one that stands the picture itself tells
      const m=clamp((e.x-x)*dx+(e.z-z)*dz,0,L);if (Math.hypot(e.x-x-dx*m,e.z-z-dz*m)>e.r+4) continue;
      for (let t=0;t<=L;t+=2.5) if (y+dy*t<e.base+e.height && ringGap(e.ring,x+dx*t,z+dz*t)<1) return true;
    }
    return false;
  }
  /** How much of what matters shows from a place, 0..1. points: [x,y,z,weight,near,up]; up: it is there before what it falls on goes. */
  function* shows(x,y,z,points,doomed=under) {
    let seen=0,all=0;
    // A point may say how near to it a thing may stand and still not hide it (its own breadth): else 11 m, for what is foretold.
    for (const [tx,ty,tz,w,near=11,up] of points) {
      const dx=tx-x,dy=ty-y,dz=tz-z,L=Math.hypot(dx,dy,dz);
      const way=giant.airy && stood(x,y,z,dx/L,dy/L,dz/L,L-(up?near:26),doomed)?0:open(x,y,z,dx/L,dy/L,dz/L,L-near,up?[]:doomed);
      if (way) seen+=w*way*canopy.shows(x,y,z,tx,ty,tz);
      all+=w;
      yield;
    }
    return seen/all;
  }
  /** Is the way to a part of it free, as things stand? `gone`: houses that are down by then, and hide nothing any more. */
  function clearTo(x,y,z,[tx,ty,tz,,near],gone=[]) {
    const dx=tx-x,dy=ty-y,dz=tz-z,L=Math.hypot(dx,dy,dz),u=dx/L,v=dy/L,w=dz/L;
    for (let t=0,n=0;n<4;n++) {
      const h=view.raycast(x+u*t,y+v*t,z+w*t,u,v,w,L-near-t);
      if (!h) return true;
      t+=h.t;
      const e=gone.find(e=>ringGap(e.ring,x+u*t,z+w*t)<1.5);
      if (!e) return false;
      while (t<L && ringGap(e.ring,x+u*t,z+w*t)<1.5) t+=2.5;
      if (t>=L-near) return true;
    }
    return false;
  }
  /** A fall along yaw, moment by moment (sightline.js). What it comes down into cannot stand before it: from where the roof is seen, it is seen as that goes. */
  const momentsFor=(at,yaw,struck=[],lies=null,how={})=>momentsOf(giant.course(at,yaw),yaw,lies ?? fig().lies(at,yaw).map(p=>{const in_=struck.filter(e=>ringGap(e.ring,p.x,p.z)<2);return {...p,y:Math.max(p.y,...in_.map(e=>e.base+e.height+2)),under:Math.max(0,...in_.map(e=>e.height))};}),how);
  /** For how long on end it would be out of sight from there, seconds: as if every house stood that stands now. */
  const lost=(x,y,z,moments)=>{const free=new Map();return lostFor(moments,(p,down)=>{if (down===1 && p[5]>TALL) return false;if (!free.has(p)) free.set(p,clearTo(x,y,z,p));return free.get(p);});};
  /** And what that takes from a place to see that fall from. */
  const hidden=(x,y,z,at,l)=>giant.airy?costOf(lost(x,y,z,l.moments ??= momentsFor(at,l.yaw,l.struck))):0;
  /** The same of the fall that was, seen again: the town stands once more as it begins, and what came down comes down again. */
  function again(x,y,z) {
    const {at,lane:l}=fallMark,fell=fallMark.fell ?? wrecking.town.filter(e=>wrecking.gone(e) && !fallMark.gone.has(e)),low=fell.filter(e=>e.height<26);
    const moments=fallMark.moments?.lies===fallMark.lies?fallMark.moments.list:(fallMark.moments={lies:fallMark.lies,list:momentsFor(at,l.yaw,[],fallMark.lies?.map(([x,y,z,weight])=>({x,y,z,weight})) ?? null,{stands:1.2})}).list;
    return lostFor(moments,(p,down)=>{
      if (!clearTo(x,y,z,p,down>1?fell:down?low:[])) return false;
      if (down>1) return true;
      const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z,L=Math.hypot(dx,dy,dz);return !stood(x,y,z,dx/L,dy/L,dz/L,L-p[4],down?fell.filter(e=>e.height>=26):fell);
    });
  }
  const AGAIN=[.35,1.3];
  /** How much of it shows from there as it lies, with what came down gone. */
  const lyingFrom=(x,y,z)=>{const fell=fallMark.fell ?? [];let seen=0,all=0;for (const p of fallMark.lies) {all+=p[3];if (clearTo(x,y,z,p,fell)) seen+=p[3]*canopy.shows(x,y,z,p[0],p[1],p[2]);}return seen/all;};
  /** Is a wall that stands so near that the helicopter sways into it there? The view from such a place is open, and then the picture is of the inside. */
  function atWall(x,y,z,near=6) {
    return view.colliders(x,z,near).some(c=>!c.gone && /^(building|tank|roof|wall)$/.test(c.kind ?? 'building') && y<c.y1+3 && y>c.y0-3 && (c.ring?ringGap(c.ring,x,z):Math.hypot(x-c.x,z-c.z)-c.r)<near);
  }
  /** Looks for a place about (cx,cz) the points show from, low rather than high and from the side rather than along yaw.
   *  free(x,z): out of the way of something; stay: what the place it has now is worth besides what shows from it; low, steep: how high
   *  it may be before that counts against it, and how much a metre does; toll(x,y,z): what the way there costs. */
  function* scout(cx,cz,yaw,points,backs,highs,{turns=[1.15,-1.15,.75,-.75,1.6,-1.6,2.2,-2.2],free=null,stay=0,toll=null,doomed=under,apart=null,low=30,steep=.011,hide=null,judge=null,way=null,beside=null}={}) {
    // judge(x,y,z): a sum of its own for what shows from a place, in place of the points' (still the middle of the search).
    // beside(x,y,z): what stands right beside a place and takes up the picture. It counts where the eye is now as well.
    let best=null;
    const tall=high=>high*.0026+Math.max(0,high-low)*steep;
    canopy.forget();
    if (stay) {const {x,y,z}=eye();best={x,y,z,score:(yield* (judge?judge(x,y,z):shows(x,y,z,points,doomed)))+stay-tall(y-(view.groundAt(x,z)?.y ?? y))-(beside?beside(x,y,z):0)};}
    for (const back of backs) for (const turn of turns) {
      const a=yaw+turn,x=cx+Math.sin(a)*back,z=cz+Math.cos(a)*back,g=view.groundAt(x,z);
      if (!g || apart && !apart(x,z)) continue;
      const roof=arena.topAt(x,z)?.y ?? g.y;
      yield;
      for (const high of highs) {
        const y=g.y+high;
        if (roof>y-3 || canopy.near(x,y,z,4,2)) continue;
        const score=(yield* (judge?judge(x,y,z):shows(x,y,z,points,doomed)))*(hide?1-hide({x,y,z}):1)-tall(high)-(free?Math.abs(turn)*.1+(free(x,z)?0:.16):0)-Math.abs(back-backs[0])*.0013-(toll?toll(x,y,z):0);
        if (best && score<=best.score) continue;
        // way(x,y,z): what is lost on the way there. Asked only of a place that is the best so far.
        const all=score-(way?way(x,y,z):0)-(beside?beside(x,y,z):0)-(giant.airy && atWall(x,y,z)?.6:0);
        if (!best || all>best.score) best={x,y,z,score:all};
      }
    }
    return best ?? {x:cx+Math.cos(yaw)*backs[0],y:(ground(cx,cz)?.y ?? 0)+48,z:cz-Math.sin(yaw)*backs[0],score:0};
  }
  /** So much a metre of the way there past the first few: every place is flown to, and has to be reached in time. */
  const tollFrom=({x:x0,y:y0,z:z0},free,each)=>(x,y,z)=>Math.max(0,Math.hypot(x-x0,y-y0,z-z0)-free)*each;
  /** What matters of it as it goes over and lies, by its own figure. */
  const body=(at,yaw)=>fig().falls(at,yaw),head=(at,yaw)=>fig().lies(at,yaw).filter(p=>p.face).map(({x,y,z,weight})=>[x,y,z,weight]);
  /** The middle of a fall: what is not to be lost from sight on the way to where it is filmed from. */
  const midst=(at,yaw)=>giant.airy?{x:at.x+Math.sin(yaw)*24,y:at.y,z:at.z+Math.cos(yaw)*24}:null;
  /** Is a way there worth flying, with so much of it to be seen from here? Not one that climbs over towers, from where the picture is of the cabin's
   *  floor and a roof, nor one that loses it for long; unless there is next to nothing to lose. */
  const fair=shown=>giant.airy?({lift,unseen,seconds})=>shown<.3 || lift<28 && unseen<2.4*seconds:null;
  /** A place near by from which a fall is seen better than from where it is. */
  const nearFilm=(at,l,from,wide=false,not=[])=>{
    const s=Math.sin(l.yaw),c=Math.cos(l.yaw),L=fig().length,apart=(x,z)=>{if (not.some(q=>Math.hypot(x-q.x,z-q.z)<30)) return false;const on=clamp((x-at.x)*s+(z-at.z)*c,0,L);return Math.hypot(x-at.x-s*on,z-at.z-c*on)>50;},b=Math.atan2(from.x-at.x,from.z-at.z);
    const beside=giant.airy?(x,y,z)=>hidden(x,y,z,at,l):null,m=midst(at,l.yaw),way=!giant.airy?(x,y,z)=>.7*stand.blind({x,y,z},at):m && ((x,y,z)=>.25*stand.blind({x,y,z},m,from)+.2*stand.crowd(x,y,z,m));
    // (The fall is over before a way round a corner is: a place that loses sight of it meanwhile is worth little, however well it shows from there.)
    // Between high walls it shows from none of those: from higher, then, and from further round.
    if (wide) return scout(at.x+s*24,at.z+c*24,b,body(at,l.yaw),[84,104,66,126],[28,46,64,84],{turns:[0,.5,-.5,1,-1,1.5,-1.5,2.1,-2.1,2.8],doomed:l.struck,apart,low:60,steep:.006,toll:tollFrom(from,60,.0022),way,beside});
    return scout(at.x+s*20,at.z+c*20,b,body(at,l.yaw),[92,108,78],[12,20,30,44],{turns:[0,.35,-.35,.7,-.7,1.1,-1.1],doomed:l.struck,apart,low:32,toll:tollFrom(from,24,.0052),way,beside});
  };
  /** How much of the sides of a picture from there to m is a wall or a tree right beside the eye, or a bridge over it, 0..1. Down the middle of a street hardly any. */
  function hemmed(x,y,z,m) {
    const a=Math.atan2(m.x-x,m.z-z);let n=0;
    for (const turn of [-.62,-.36,.36,.62]) for (const dip of [-.05,.14,.36]) {
      const u=Math.sin(a+turn)*Math.cos(dip),v=Math.sin(dip),w=Math.cos(a+turn)*Math.cos(dip),h=view.raycast(x,y,z,u,v,w,44),leaves=d=>canopy.shows(x,y,z,x+u*d,y+v*d,z+w*d,0)<.5;
      n+=Math.max(h?1-h.t/44:0,leaves(14)?.8:leaves(28)?.5:leaves(44)?.2:0);
    }
    return n/12;
  }
  /** What has come down since it was beaten is air now, and walls again when the town is given back: does any of that stand within near metres of here
   *  then? A house, or the part of a tower that was torn off. */
  function returns(x,y,z,near,but=null) {
    for (const c of view.colliders(x,z,near)) if (c.gone && /^(building|tank|roof|wall)$/.test(c.kind ?? 'building') && !fallMark.down.has(c) && !but?.some(e=>e.id===c.id) && y<c.y1+near && y>c.y0-near && (c.ring?ringGap(c.ring,x,z):Math.hypot(x-c.x,z-c.z)-c.r)<near) return true;
    return false;
  }
  /** Is the helicopter in such a place, or has one on its way yet? */
  function among() {
    const e=eye(),q=stand.riding?stand.goal:e,n=Math.ceil(Math.hypot(q.x-e.x,q.y-e.y,q.z-e.z)/4);
    for (let k=0;k<=n;k++) {const u=n?k/n:0;if (returns(e.x+(q.x-e.x)*u,e.y+(q.y-e.y)*u,e.z+(q.z-e.z)*u,4)) return true;}
    return false;
  }
  /** What that takes from a place a fall is to be seen again from: all, if it is in there; much, if it stands before the picture. */
  function walled(x,y,z,m) {
    if (returns(x,y,z,9)) return 2;
    const L=Math.hypot(m.x-x,m.z-z);
    for (let d=9;d<L-26;d+=5) if (returns(x+(m.x-x)*d/L,y+(m.y+12-y)*d/L,z+(m.z-z)*d/L,1,fallMark.lane.struck)) return .5; // (what it falls on is counted in shows)
    return 0;
  }
  /** Looks for where a fall is seen best: from any side of it, near and low first, never where it comes down. */
  const filmOf=(at,l,ruins=true)=>{
    const s=Math.sin(l.yaw),c=Math.cos(l.yaw),apart=(x,z)=>{const on=clamp((x-at.x)*s+(z-at.z)*c,0,66);return Math.hypot(x-at.x-s*on,z-at.z-c*on)>52;};
    // The replay looks where the chest goes (see replay()): that line must be open too, or a near house fills the middle of the picture.
    const aim=[0,.35,.7,1].map(k=>[at.x+s*30*k,at.y+30-21*k,at.z+c*30*k,.8]);
    // Not from right beside a wall that takes up a side of the picture, nor from where it is reached only over the towers; from where the player
    // is already, if nothing is much better.
    const m=midst(at,l.yaw),far=m?{stay:-.12,toll:(x,y,z)=>tollFrom(camera.position,NEARER.free,NEARER.each)(x,y,z),way:(x,y,z)=>.2*stand.blind({x,y,z},m)+.2*stand.crowd(x,y,z,m),beside:(x,y,z)=>WALL*hemmed(x,y,z,m)+walled(x,y,z,m)+costOf(again(x,y,z),...AGAIN)}:{};
    const pts=[...body(at,l.yaw),...aim,...(m?[[at.x,at.y+25,at.z,1.1,undefined,true],[at.x,at.y+9,at.z,.8,undefined,true]]:[])];
    // And it lies in the picture for half of it: what really stands then is known while the town is in ruins.
    if (m && ruins) far.judge=function* (x,y,z) {const over=yield* shows(x,y,z,pts,l.struck);return fallMark.lies && over>.2?(1-LYING)*over+LYING*(yield* shows(x,y,z,fallMark.lies,[])):over;};
    else if (m) far.judge=function* (x,y,z) {const over=yield* shows(x,y,z,pts,l.struck);return fallMark.lies && over>.2?(1-LYING)*over+LYING*lyingFrom(x,y,z):over;};
    return scout(at.x+s*24,at.z+c*24,l.yaw,pts,[88,106,74,124],giant.airy?[9,19,28,42,60,84]:[7,12,19,28,42,60],{turns:[1.15,-1.15,.75,-.75,1.6,-1.6,.42,-.42,2.2,-2.2,0,2.7,-2.7],doomed:l.struck,apart,low:giant.airy?60:45,steep:giant.airy?.006:.011,...far});
  };
  /** The search goes on while the scene does, and the picture flies to what it finds: {now: how much shows from here, best, search}. */
  let search=null,settle=null,afar=null,spare=null;
  function filming() {
    if (!search) return;
    if (!search.best && search.search) {const r=some(search.search);if (!r.done) return;search.best=r.value;}
    const {best,now}=search;search=null;
    if (fallMark) fallMark.flew={now:+now.toFixed(2),best:best && +best.score.toFixed(2)};
    if (best && best.score>now+.06) stand.go(best,{pace:PACES.quick,seconds:2.8,strip:fallMark?.strip,...fallMark && giant.airy?{sight:midst(fallMark.at,fallMark.lane.yaw),only:fair(now),refused:w=>{fallMark.flew.refused=[w.lift,w.unseen,w.seconds].map(v=>+v.toFixed(1));}}:{m:giant.at}});
  }
  /** What it falls among is taken to give way, and now and then it stands. So while what flew goes over, a place is looked for from which it would
   *  show as it lies even then. Would it not from here, that is where the helicopter goes at once: if all does give way, nothing is lost by it. */
  function sparing() {
    if (!giant.airy || search || stand.choosing || !fallMark || giant.landing || spare?.done) return;
    const {at,lane:l}=fallMark,m=midst(at,l.yaw);
    if (!spare) {
      const e=stand.goal,p={x:e.x,y:e.y,z:e.z},s=Math.sin(l.yaw),c=Math.cos(l.yaw),L=fig().length,pts=fig().lies(at,l.yaw).map(q=>[q.x,q.y,q.z,q.weight,8]),shown=whole(shows(p.x,p.y,p.z,pts,[]));
      spare={shown,done:shown>=.5,best:null,flown:false};
      if (spare.done) return;
      // A house it comes down into cannot stand before it: from where its roof is seen, it is seen as that goes.
      const over=pts.map(([x,y,z,...q])=>[x,Math.max(y,...under.filter(e=>ringGap(e.ring,x,z)<2).map(e=>e.base+e.height+2)),z,...q]);
      spare.search=scout(at.x+s*44,at.z+c*44,l.yaw,over,[58,76,46,96],[20,32,44,62,84],{turns:[1.57,-1.57,1.2,-1.2,1.95,-1.95,.8,-.8],doomed:[],low:34,steep:.005,toll:tollFrom(p,40,.0016),way:(x,y,z)=>.5*stand.blind({x,y,z},{...m,y:m.y+22}),
        apart:(x,z)=>{const on=clamp((x-at.x)*s+(z-at.z)*c,0,L);return Math.hypot(x-at.x-s*on,z-at.z-c*on)>46;}});
    }
    const r=some(spare.search,3);
    if (!r.done) return;
    spare.done=true;spare.best=r.value;spare.took=ended;
    // (Not away over the roofs, nor round a corner from which the fall itself is not seen.)
    // Meanwhile it is still in the air: it is that, and not where it will lie, that is to be seen on the way.
    if (spare.shown<.35 && spare.best.score>spare.shown+.25) stand.go(spare.best,{pace:PACES.quick,seconds:2.4,strip:fallMark.strip,sight:{...m,y:m.y+22},only:({lift,unseen,seconds})=>{spare.way=[lift,unseen,seconds].map(v=>+v.toFixed(1));return spare.flown=lift<28 && unseen<.5*seconds;}});
  }
  /** As a foot to stand on for what is looked at as if it stood (stand.js): then the look is at its back as it lies. */
  const lowFoot=()=>giant.at.y+10-fig().tall*.66;
  /** Once it lies still, the truth: what of it shows from here past what really stands now (a house that was to fall on it may not
   *  have). If its head or most of it is hidden, the helicopter flies on to a place beside it, low and to the side, from which it shows. */
  function settling() {
    if (!giant.landing || shownDown<.3 || stand.riding || settle?.done) return;
    if (!settle) {
      // Each part at its middle (the head at its ends too), as it really lies, each no nearer than its own breadth to what may hide it: the body
      // counts 0.6 and the head 0.4, so a place with no head in it is never chosen over one with.
      const parts=creature.volumes(),bodyR=parts.filter(v=>v.part!=='head').reduce((s,v)=>s+v.r,0),heads=parts.filter(v=>v.part==='head').length*3,pts=[];
      for (const v of parts) for (const k of v.part==='head'?[0,.5,1]:[.5]) pts.push([v.ax+(v.bx-v.ax)*k,v.ay+(v.by-v.ay)*k,v.az+(v.bz-v.az)*k,v.part==='head'?.4/heads:.6*v.r/bodyR,v.r+1.5,v.part==='head']);
      fallMark.lies=pts.map(q=>q.slice(0,5));
      const p=camera.position,face_=pts.filter(q=>q[5]),rest=pts.filter(q=>!q[5]),close=roomTo(parts,p)<OFF*.6,body=close?0:whole(shows(p.x,p.y,p.z,rest,[])),face=close?0:heads?whole(shows(p.x,p.y,p.z,face_,[])):1;
      settle={body,face,done:body>=.55 && face>=.5};
      if (settle.done) return;
      // And none that is in it or close upon it: everything shows from in there, and the picture is of the inside of its plates.
      const off=q=>roomTo(parts,q)>=OFF,seen=q=>{if (!off(q)) return {...q,face:0,score:0};const b=whole(shows(q.x,q.y,q.z,rest,[])),f=heads?whole(shows(q.x,q.y,q.z,face_,[])):1;return {...q,face:f,score:.6*b+.4*f};};
      let cx=0,cz=0,w=0;for (const [x,,z,k] of pts) {cx+=x*k;cz+=z*k;w+=k;}cx/=w;cz/=w;
      const yaw=fallMark.lane.yaw,s=Math.sin(yaw),c=Math.cos(yaw),from=giant.airy?fallMark.at:giant.at,L=fig().length;
      Object.assign(settle,{seen,cx,cz});
      if (spare?.best && !spare.flown && better_(settle.seen(spare.best))) return; // known already, and only now wanted
      settle.search=scout(cx,cz,yaw,pts,giant.airy?[58,76,46,96]:[58,76,46],giant.airy?[10,20,32,44,62,84]:[10,20,32,44],{turns:[1.57,-1.57,1.2,-1.2,1.95,-1.95,.8,-.8],doomed:[],low:34,steep:.005,toll:tollFrom(p,40,.0016),hide:q=>off(q)?0:1,way:giant.airy?(x,y,z)=>.5*stand.blind({x,y,z},{...midst(from,yaw),y:lowFoot()}):null,
        apart:(x,z)=>{const on=clamp((x-from.x)*s+(z-from.z)*c,0,L);return Math.hypot(x-from.x-s*on,z-from.z-c*on)>22;}});
    }
    const r=some(settle.search,5);
    if (!r.done) return;
    // What the place found shows, as it really lies: one that shows the head where this does not is worth the way for that alone.
    better_(settle.seen(r.value));
    settle.done=true;
  }
  /** Flies to a place from which more of it shows as it lies, if that is worth the way. */
  function better_(q) {
    const {body,face}=settle;
    settle.took=ended;settle.best=q;
    if (q.face>=.5 && face<.5 && q.score>=.36*body+.2 || q.score>.6*body+.4*face+.1 && (!giant.airy || q.score>.35)) {search=null;stand.go(q,{pace:PACES.quick,seconds:2.4,past:overIt(creature.volumes()),...giant.airy?{sight:{...midst(fallMark.at,fallMark.lane.yaw),y:lowFoot()},only:fair(body)}:{m:{x:settle.cx,y:lowFoot(),z:settle.cz}}});settle.done=settle.flown=true;}
    return settle.done;
  }

  // --- the beginning ----------------------------------------------------------------
  /** Seconds after it stands until the player may throw: its roar. */
  const ROARS=2.5;
  let out=0,boarded=false,calls=0,pit=[],haste=1,sunAt=0;
  const day=()=>clamp(stage.sky.light.direction.y*3.2+.12,.07,1);
  /** The houses that stand on what is thrown up go with it. go: now. */
  function undermine(go=false) {
    const p=emerge.at;
    if (!p || emerge.wet || giant.airy) return;
    if (!pit.length) for (const e of wrecking.about(p.x,p.z,emerge.rim+1.5)) if (!e.kept) {const dx=e.x-p.x,dz=e.z-p.z,l=Math.hypot(dx,dz) || 1;const fall=wrecking.prepare(e,{dx:dx/l,dz:dz/l,speed:9,by:'foot',urgent:true});if (fall) pit.push(fall);if (pit.length>3) break;}
    if (go) for (const f of pit) f.release();
  }
  /** While the player chooses: the ground lies cracked and trembles, now and then birds go up from it. */
  function waiting(dt) {
    boarding.update(dt,{day:day(),sun:stage.sky.light.direction});
    if (giant.airy) {giant.wait(dt);outline.update(dt,smooth(1-clamp(boarding.near*1.6,0,1)));return;}
    emerge.show({cracks:.4+.03*Math.sin(clock*.9),lift:.035+.02*Math.max(0,Math.sin(clock*1.35))**3,heat:.3,day:day()},dt);
    emerge.stir(.12,dt);
    outline.update(dt,smooth(1-clamp(boarding.near*1.6,0,1)));
    if ((calls-=dt)<0) {calls=11+Math.random()*8;const p=emerge.at;if (p) birds.rise(p.x,p.y+14,p.z,14,Math.random()*6.283,26);}
  }
  /** It comes: the road breaks open or the water throws it up, it heaves itself out, and roars at the player. True when that is done. */
  function coming(dt) {
    const was=out;
    out+=dt;
    if (giant.airy) { // out of the sky, not out of the ground
      if (!was) {sound.say('call',{at:giant.at,gain:1.1});stand.jolt(.4);const p=emerge.at;birds.rise(p.x,p.y+20,p.z,34,giant.along(0).yaw,40);}
      giant.come(out,dt);
      if (was<giant.ends-.35 && out>=giant.ends-.35) sound.say('roar',{at:creature.mouth,gain:1.25});
      if (was<giant.ends+.3 && out>=giant.ends+.3) stand.shock(.4);
      return out>giant.ends+(boarding.hurried?1.3:ROARS);
    }
    const once=t=>was<t && out>=t,p=emerge.at,up=giant.deep?clamp((out-.6)/7.4,0,1):risen(out),end=giant.deep?8:RISING;
    if (once(.05)) {sound.say('call',{at:p,gain:1});stand.jolt(1.2);birds.rise(p.x,p.y+16,p.z,34,giant.along(0).yaw,38);}
    if (once(.45)) {undermine(true);sound.say('step',{at:p,gain:1.3});stand.shock(.35);}
    if (once(1.1)) {creature.object.visible=true;sound.say(giant.deep?'step':'crack',{at:p,gain:1.3});if (giant.deep) sound.event('splash',{x:p.x,y:p.water,z:p.z});else sound.event('collapse',{...p,height:26});stand.shock(.7);stand.jolt(2.2);wrecking.shake(p.x,p.z,70,6);}
    if (once(3.2)) {sound.say('step',{at:p,gain:1.4});stand.shock(.55);stand.jolt(1.8);birds.rise(p.x-22,p.y+12,p.z+14,18,giant.along(0).yaw+.7,24);}
    if (once(end-.35)) {giant.face(giant.heading);giant.tell('roar');sound.say('roar',{at:creature.mouth,gain:1.25});}
    if (once(end+.35)) stand.shock(.45);
    if (giant.deep) {if (out>.6) giant.come(dt,GATE/7.4);} else creature.sink=UNDER*(1-up);
    const calmer=1-clamp((out-end+.4)/2,0,1);
    emerge.show({cracks:.42+.58*smooth(clamp(out/1.7,0,1)),lift:.04+.96*smooth(clamp((out-.35)/3.4,0,1)),heat:.3+.7*calmer,day:day()},dt);
    if (calmer>0) emerge.stir((out<.45?.35:1)*calmer,dt,giant.deep?giant.at:undefined);
    emerge.runOff(creature.volumes(),up<1?up:.99*calmer,dt);
    return out>end+(boarding.hurried?1.3:ROARS);
  }
  /** What the picture is of as it comes: its place, but not the depth it stands in under water. */
  const mark_=()=>giant.deep?{x:giant.at.x,y:Math.max(giant.at.y,emerge.at.water-9),z:giant.at.z}:giant.at;
  /** From PLAY to the first throw, in one picture. */
  function board(dt) {
    outline.update(dt,0);
    if (!boarded && boarding.left<6) undermine();
    if (!boarded) {boarded=boarding.update(dt,{day:day(),sun:stage.sky.light.direction,settle:q=>stand.frame(q,mark_(),{seek:false})});if (boarded) heli.casts(false);}
    else stand.frame(dt,mark_(),{seek:false});
    if (giant.airy && !(out>0)) giant.wait(dt);
    if (boarding.left>0 && !boarded && !boarding.hurried) {
      if (giant.airy) return false;
      emerge.show({cracks:.42,lift:.045,heat:.3,day:day()},dt);emerge.stir(.12+.2*clamp(1-boarding.left/6,0,1),dt);
      return false;
    }
    // In a hurry it comes as much faster as it must to stand there when the player does.
    const end=giant.airy?giant.ends:giant.deep?8:RISING;
    if (boarding.hurried && !boarded) {const want=clamp((end+.4-out)/Math.max(.6,boarding.rest_),1,2.8);haste+=(want-haste)*Math.min(1,dt*3);} else haste+=(1-haste)*Math.min(1,dt*1.5);
    return coming(dt*haste) && boarded;
  }
  /** It stands there: when the round is played again. stay: the picture goes on from where it is. */
  function standing(still=false,stay=false) {
    boarding.skip();outline.update(0,0);
    giant.begin(way,round);
    out=99;boarded=true;
    if (!giant.airy) emerge.show({cracks:1,lift:1,heat:.3,day:day()},0);
    if (!still) undermine(true);
    if (stay) stand.onto(giant.at);
    else {stand.reset();stand.hold(giant.at);}
  }

  // --- each frame ----------------------------------------------------------------------
  function world1(dt,sooner=1) {
    for (let i=fuel.length-1;i>=0;i--) if ((fuel[i].t-=dt)<=0) {const e=fuel.splice(i,1)[0];destruct.blast(e.x,e.y,e.z,e,'fuel');}
    destruct.update(dt);wrecking.update(dt);wrecks.update(dt);cars.update(dt);birds.update(dt);lane.update(dt);
    boil(dt);smoke_(dt);emerge.update(dt,day());litter.update(dt);blows.update(dt,eye());effects.update(dt*sooner,camera);
    // Its shadow walks with it (render/watch.js); where nothing is laid over, the maps are drawn anew every third frame.
    if (!lays.on && ++beat%3===0 && creature.object.visible) world.castersNear(giant.at.x,giant.at.y+28,giant.at.z,58);
  }
  /** Returns the seconds the picture moved on by. */
  function update(real) {
    let dt=real;
    if (slowLeft>0) {slowLeft-=real;dt*=slow;} else slow=Math.min(1,slow+real*2.5),dt*=slow;
    clock+=dt;
    // The ways are laid over the roofs a row at a time, a few ms a frame.
    for (const end=performance.now()+3;laying && performance.now()<end;) if (laying.next().done) {laying=null;lane.show(round.lane);hooks.round('lane',{index:round.lane});}
    if (state==='choose') {waiting(dt);world1(dt);return dt;}
    if (state==='board' && board(dt) || state==='ready' && !held && (!stand.riding || stand.left<1.1) && stand.gazing<.03 && (ended+=dt)>.4) {state='play';ended=0;giant.leave();round.start();hooks.begin();}
    if (state==='ready') {stand.frame(dt,giant.at,{seek:false});if (!giant.airy) emerge.show({cracks:1,lift:1,heat:.3,day:day()},dt);}
    else if (state==='play') {
      round.update(dt,giant.airy || round.act && !/^(charge|lunge)$/.test(round.act.name)?1:wrecking.advance(giant.s,Math.max(4,round.speed),giant.at));
      for (let i=late.length-1;i>=0;i--) if ((late[i].t-=dt)<=0) late.splice(i,1)[0].f();
      // It strikes as it goes out of the picture, for it is as long as a house and its fore end is there first.
      if (hurled.flying && hurled.left<.42) strikeHome();
      if (closing) {const r=some(closing);if (r.done) {closing=null;if (round.state==='reel') {
        const from=r.value;stand.go(from,{pace:PACES.quick,seconds:3.4,m:giant.at});
        // And from where near there each of its falls would be seen best, looked for while there is still time.
        films=lanes.map(l=>({search:nearFilm(falling(),l,from),best:null,lane:l,from,not:[]}));
      } else {
        // Another place only when it is one (what it is worth to stay is counted already), and no search again right after.
        const p=stand.position,q=r.value;
        seekIn=2.2;if (q.score>.34 && Math.hypot(q.x-p.x,q.y-camera.position.y,q.z-p.z)>7) stand.shift(q,giant.at);
      }}}
      else if (films.length) {const f=films.find(f=>!f.best);if (f) {
        const r=some(f.trial ?? f.search,giant.airy?3:1.5);
        if (r.done && f.trial) {
          // A place it would not be flown to is none: another, and for want of any it stays where it is.
          const {score}=f.found;f.trial=null;
          if (fair(f.now)(r.value)) f.best=f.found;
          else {f.not.push(f.found);f.first=null;if (f.not.length<4) f.search=nearFilm(falling(),f.lane,f.from,f.not.length>1,f.not);else f.best={...f.from,score:0};}
          f.tried=[...f.tried ?? [],[score,r.value.lift,r.value.unseen,r.value.seconds].map(v=>+v.toFixed(2))];
        } else if (r.done && giant.airy && !f.first && !f.not.length && r.value.score<.45) {f.first=r.value;f.search=nearFilm(falling(),f.lane,f.from,true);}
        else if (r.done) {
          const q=f.first && f.first.score>=r.value.score?f.first:r.value;
          if (!giant.airy) f.best=q;
          else {
            const at=falling(),e=f.from;f.now ??= whole(shows(e.x,e.y,e.z,body(at,f.lane.yaw),f.lane.struck))-hidden(e.x,e.y,e.z,at,f.lane);
            if (q.score<=f.now+.06) f.best=q;else {f.found=q;f.trial=stand.trial(e,q,{pace:PACES.quick,seconds:2.8,strip:stripOf(at,f.lane),sight:midst(at,f.lane.yaw)});}
          }
        }
      }}
      // Hidden now: at once. Seen to be hidden soon: before it is, but never while the player aims at something that is open.
      else if ((seekIn-=dt)<0 && round.state==='walk' && !giant.close && (stand.hidden>.45 || stand.tight || stand.soon>.45 && (!round.act || round.act.name==='roar'))) closing=better();
      if (!afar && (giant.s>way.length-70 || round.left<16) && round.state==='walk') {const e=giant.along(way.length);afar={search:ruinFrom({x:e.x,y:ground(e.x,e.z)?.y ?? giant.at.y,z:e.z},stand.goal),best:null};}
      else if (afar?.search && !afar.best && !closing) {const r=some(afar.search,1.5);if (r.done) afar.best=r.value;}
      lets(dt);
      if (round.held && wrecking.waiting<3) next(lanes[round.lane]);
    } else if (state==='fall') {
      ended+=dt;filming();sparing();settling();if (settle?.done) seekFilm(2);
      next(fallMark.lane);
      destruct.work(5);
      if (ended>.8) crush();
      if (giant.landing) {
        shownDown+=dt;still_=stand.riding || settle && !settle.done?0:still_+dt;
        if (shownDown>3.6 && still_>(settle?.flown?1.3:.2) || shownDown>12) round.over(crushed?'lost':'won');
      }
    } else if (state==='ruin') ruin(dt);
    else if (state==='over') {seekFilm(3);if (film?.started && film.t<7.2) {film.t+=dt;crush();}}
    else if (state==='away') awaying(dt);
    if (state!=='board' || out>0) {giant.update(dt);lighten(dt);}
    hurled.update(dt);
    shells.update(dt,state==='play'?all():[]);
    const reeling=round.state==='reel',l=reeling && lane.shown?lanes[round.lane]:null,aside=l && [Math.sin(l.yaw)*ASIDE,Math.cos(l.yaw)*ASIDE];
    if (state==='play') {stand.update(dt,giant.airy?giant.lead(LEAD*.9):giant.at,giant.s,reeling?giant.airy?{height:fig().middle+.05,fill:.6,aside}:{height:fig().middle+.02,fill:.55,aside}:{urge:shoved,fill:FILLS[round.temper],close:giant.close,bound:giant.bound,aims:Boolean(giant.airy) && (giant.diving || round.act?.stage==='open' && creature.weak().some(w=>w.state==='open'))});shoved=false;}
    else if (state==='fall' && giant.airy) shoot(dt,giant.lead(LEAD),{height:.5,fill:.62+.12*smooth(clamp(ended/3,0,1)),above:crown(dt)});
    else if (state==='fall') {const l=fallMark.lane,k=smooth(clamp(ended/3,0,1));shoot(dt,{x:giant.at.x+Math.sin(l.yaw)*28*k,y:giant.at.y,z:giant.at.z+Math.cos(l.yaw)*28*k},{height:.5-.3*k,fill:.62+.2*k});}
    else if (state==='ruin' && giant.airy) {const k=smooth(clamp((ended-2.4)/1.8,0,1));shoot(dt,{x:giant.at.x*.75+pin.x*.25,y:giant.lead(LEAD).y-6-14*k,z:giant.at.z*.75+pin.z*.25},{height:.5,fill:.5-.19*k});} // it, and then what is left under it too
    else if (state==='ruin') {const k=smooth(turned)*.5;shoot(dt,{x:lerp(giant.at.x,pin.x,k),y:giant.at.y,z:lerp(giant.at.z,pin.z,k)},{height:.5-.16*k,fill:.6-.32*k});}
    else if (state==='away' && wound) shoot(dt,giant.lead(LEAD),{height:.5,fill:filled(),above:crown(dt)});
    else if (state==='over' || state==='away') stand.frame(dt,seen.m,seen.how);
    aboard_(real,dt);
    const open=state==='play' && round.act?.stage!=='fire' && round.act?(hurled.spot?{nx:0,ny:0,nz:0,...hurled.spot,r:3}:creature.weak().find(w=>w.state==='open')):null;
    beacon.update(real,open,open?1-round.act.t/round.act.seconds:0,eye());
    // Out of sight of the town, while it looks into the sky, the smoke goes over sooner.
    world1(dt,state==='away' && stand.gazing>.4 && !stand.level?2.4:1);
    return dt;
  }
  /** As it goes back the picture is again as wide as when it fell. */
  const filled=()=>.62+.12*smooth(clamp((giant.winding ?? 0)/3,0,1));
  /** The top of its horns, LEAD seconds on: the picture keeps some air over that (stand.js). What of it goes up and down besides its middle is taken to go on as it does. */
  const horns={off:null,v:0},SOONER=[.25,.5];
  function crown(dt) {
    const h=creature.volumes().find(v=>v.part==='head'),p=giant.lead(LEAD),top=Math.max(h.ay,h.by)+h.r+HORNS,off=top-giant.at.y;
    if (horns.off!==null && dt>0) horns.v+=(clamp((off-horns.off)/dt,-30,30)-horns.v)*Math.min(1,dt*8);
    horns.off=off;
    // Going back it leaves the ground with a push that its middle's way does not tell of.
    // And up it goes faster than the picture follows: that sets out for where it will be a moment later still.
    const y=Math.max(p.y,...SOONER.map(t=>giant.lead(LEAD+t).y))+off+horns.v*LEAD;return {now:top-HORNS,x:(h.ax+h.bx)/2+p.x-giant.at.x,y:giant.winding!=null?Math.max(top,y):y,z:(h.az+h.bz)/2+p.z-giant.at.z};
  }
  /** The picture of what goes on now, kept for when nothing goes on any more. */
  const seen={m:{x:0,y:0,z:0},how:{seek:false}};
  function shoot(dt,m,how) {Object.assign(seen.m,m);seen.how={...how,seek:false};stand.frame(dt,seen.m,seen.how);}
  /** What the helicopter does besides flying: its engine, the light in it, the lamp, the smoke it blows aside; and the pictures a throw is held against. */
  function aboard_(real,dt) {
    time+=real;
    const e=camera.position,p=poses[posed=(posed+1)%poses.length];p.t=time;p.fov=camera.fov;p.p.copy(e);p.q.copy(camera.quaternion);
    if (!boarded) return;
    if ((sunAt-=real)<0) {sunAt=.2;const d=stage.sky.light.direction;heli.sunlit(view.raycast(e.x+d.x*6,e.y+d.y*6,e.z+d.z*6,d.x,d.y,d.z,500)?0:1);}
    heli.warn(state==='play' && (hurled.flying && hurled.left<1.1 || stand.ship.spinning>.1));
    // While it sways, a throw decides where it falls: the lamps by the door say when, and the picture turns to where it would come down (below).
    heli.signal(state==='play' && round.state==='reel' && lane.shown?lane.good:null);
    boarding.hover(real,{day:day(),sun:stage.sky.light.direction});
    effects.particles.wash=e;
  }
  // --- back, without a cut ----------------------------------------------------------------
  let held=false,sky=false,then_=null,still_=0,skyFor=0;
  /** The best place to see the fall from again: a little of the search each frame. */
  function seekFilm(ms) {const f=fallMark?.film;if (f && !f.best) {
    const r=some(f.search,ms);if (!r.done) return;
    f.best=r.value;
    // Seen best of all from where it has just been seen: from there again.
    const over=q=>whole(shows(q.x,q.y,q.z,body(fallMark.at,fallMark.lane.yaw),fallMark.lane.struck)),lying=q=>fallMark.lies?whole(shows(q.x,q.y,q.z,fallMark.lies,[])):0;
    if (giant.airy && giant.landing) {const {x,y,z}=eye(),m=midst(fallMark.at,fallMark.lane.yaw),score=(fallMark.lies?(1-LYING)*over({x,y,z})+LYING*lying({x,y,z}):over({x,y,z}))-.06-WALL*hemmed(x,y,z,m)-.2*stand.crowd(x,y,z,m)-walled(x,y,z,m)-costOf(again(x,y,z),...AGAIN);if (score>f.best.score) f.best={x,y,z,score};f.best.over=over(f.best);f.best.lying=lying(f.best);f.best.lost=again(f.best.x,f.best.y,f.best.z);}
  }}
  /** What must not be in the picture when the town is given back: the monster as it is and as it will be, every house that is gone and where
   *  its shadow will fall, the road it has trodden, and what was struck by a throw that went wide. */
  let remains=null;
  const scars=[];
  function standing() {
    const list=[];
    for (const v of creature.volumes()) list.push({x:v.ax,y:v.ay+v.r,z:v.az,r:v.r+4,solid:true},{x:v.bx,y:v.by+v.r,z:v.bz,r:v.r+4,solid:true});
    const stood=p=>{const f=fig(),y=ground(p.x,p.z)?.y ?? giant.at.y;for (const h of [.3,1]) list.push({x:p.x,y:y+h*f.tall,z:p.z,r:f.wide*.6,solid:true});};
    if (then_!=='replay') stood(way.at(0));
    for (let s=0;s<=Math.min(way.length,giant.s+20);s+=14) {const p=way.at(s);list.push({x:p.x,y:(ground(p.x,p.z)?.y ?? giant.at.y)+1,z:p.z,r:15});}
    list.push(...scars);
    const sun=stage.sky.light.direction,far=Math.min(5,Math.hypot(sun.x,sun.z)/Math.max(.05,sun.y));
    if (then_==='replay') {const {at}=fallMark,f=fig();for (const a of [-.5,0,.5]) for (const h of [.4,1]) list.push({x:at.x+a*f.wide,y:at.y+h*f.tall,z:at.z,solid:true},{x:at.x,y:at.y+h*f.tall,z:at.z+a*f.wide,solid:true});}
    for (const e of wrecking.town ?? []) if (wrecking.gone(e) && e.ring) {
      const l=Math.hypot(sun.x,sun.z) || 1,h=Math.min(260,(e.c.y1-e.base)*far);for (const k of [.5,1]) list.push({x:e.x-sun.x/l*h*k,y:e.base+1,z:e.z-sun.z/l*h*k,r:12});
      e.ring.forEach(([x,z],i)=>{const [u,w]=e.ring[(i+1)%e.ring.length],n=Math.min(6,Math.ceil(Math.hypot(u-x,w-z)/20));for (let k=0;k<n;k++) list.push({x:x+(u-x)*k/n,y:e.c.y1,z:z+(w-z)*k/n});});
    }
    return list;
  }
  /** It rises a little and the look goes aside, to where the town stands as it stood: out of the picture the rest of it is given back. */
  function awaying(dt) {
    if (wound) {winding(dt);return;}
    if (then_==='replay') seekFilm(8);
    sky=stand.up(remains ??= standing()) && (then_!=='replay' || Boolean(fallMark.film.best));
    skyFor=stand.gazing>.98?skyFor+dt:0;
    // Smoke that hangs there is let go over first, if that is soon.
    if (sky && skyFor<2.5) {const d=camera.getWorldDirection(B),e=camera.position;if (effects.particles.through(camera,e.x+d.x*160,e.y+d.y*160,e.z+d.z*160,1)<.9) sky=false;}
  }
  /** One that leapt and fell goes back the way it came, in the picture, while the helicopter flies the short way to where that is seen again: so the
   *  look never leaves it. What its fall broke is given back under the dust that wells up where it lay, once nothing of that can be seen. */
  let wound=null;
  function winding(dt) {
    const w=wound,f=fallMark.film;w.t+=dt;seekFilm(8);
    if (f.best && !w.flown) {
      w.flown=true;
      const e=eye(),here={x:e.x,y:e.y,z:e.z},l=fallMark.lane,m=midst(fallMark.at,l.yaw);
      if (Math.hypot(e.x-f.best.x,e.y-f.best.y,e.z-f.best.z)>2) {
        // A way there on which it is lost from sight is not worth it, if it can be seen from here as well.
        const fits=whole(shows(e.x,e.y,e.z,body(fallMark.at,l.yaw),l.struck))-WALL*hemmed(e.x,e.y,e.z,m)-walled(e.x,e.y,e.z,m)-costOf(again(e.x,e.y,e.z),...AGAIN)>.55;
        stand.go(f.best,{pace:RETURN,seconds:2.6,strip:fallMark.strip,sight:m,only:fits?({lift,unseen,seconds})=>lift<24 && unseen<1.2*seconds:null,refused:()=>{f.best={...here,score:f.best.score,over:f.best.over,lost:again(here.x,here.y,here.z)};}});
      }
    }
    if (sky) return;
    if (w.t>.15) giant.rewind();
    const at=giant.winding ?? (w.t>.15?0:Infinity);
    // Not while the helicopter is where a wall will stand again, or has one on its way.
    if (!w.dust && at<giant.struck+.9 && (w.t>10 || f.best && !among())) {w.dust=veil();w.since=0;}
    if (!w.dust) return;
    w.since+=dt;
    if (w.since<.35 || at>giant.struck-.7) return;
    w.seen=w.dust.reduce((n,q)=>Math.max(n,bareOf(q)),0);
    // A little shows yet: more of it, a few times; and at last it is so all the same.
    if (w.seen>.14 && w.since<2.6) {if (w.since>w.more) {w.more=w.since+.35;for (const q of w.dust) if (bareOf(q)>.14) cloak(q,1);}return;}
    if (w.seen>.14) fallMark.bare=+w.seen.toFixed(2);
    sky=Boolean(f.best);
  }
  /** What is to be hidden as the town is given back: every house its fall has brought down, the bridges it broke, and the way it ploughed. */
  function veil() {
    const list=[],{at,lane:l,gone,spans}=fallMark,s=Math.sin(l.yaw),c=Math.cos(l.yaw);
    for (const e of wrecking.town) if (wrecking.gone(e) && !gone.has(e)) list.push({x:e.x,z:e.z,r:e.r+2,y:e.base,h:e.height+2,ring:e.ring});
    for (const q of wrecking.spans.slice(spans)) {const w=view.waterAt(q.x,q.z),y=Math.max(w?.y ?? -Infinity,view.groundAt(q.x,q.z)?.y ?? at.y);if (!list.some(o=>!o.ring && Math.hypot(o.x-q.x,o.z-q.z)<q.r*.8)) list.push({x:q.x,z:q.z,r:q.r+4,y,h:Math.max(8,at.y+5-y)});}
    for (const d of [20,36,52]) {const x=at.x+s*d,z=at.z+c*d,g=view.groundAt(x,z)?.y ?? at.y,w=view.waterAt(x,z);if (!(w && w.y>g+1)) list.push({x,z,r:12,y:g,h:5,low:true});}
    for (const q of list) cloak(q,q.low?.4:1);
    fallMark.veil=list.filter(q=>!q.low).map(q=>[q.ring?'house':'bridge',Math.round(q.r),Math.round(q.h)].join(' '));
    return list;
  }
  /** One puff of it: up from lower down to where it is to hang, P metres wide. */
  function puff(x,y,z,top,P,k) {
    const R=Math.random,up=.35+.3*R(),q=.86+.22*R();
    effects.smoke({x,y:y+top*up,z,vx:(R()-.5)*3,vy:top*(1-up)*3.4,vz:(R()-.5)*3,size:P*.5,sizeEnd:P*(1.15+.35*R()),ease:5,r:.45*q,g:.415*q,b:.36*q,r2:.58*q,g2:.55*q,b2:.5*q,alpha:.96*k,life:2.2+R()*1.2,delay:R()*.26,drag:3.4,lift:.1,spin:(R()-.5)*.4,wind:.15,fadeIn:.13});
  }
  /** Before the walls of a house that is to stand there again, those that are seen from here, and over its roof if that is: close to them, so that what is
   *  in the street before it stays before the dust. */
  function shroud({ring,x,z,y,h},k) {
    const e=eye(),R=Math.random,walls=[];let long=0;
    ring.forEach(([ax,az],i)=>{
      const [bx,bz]=ring[(i+1)%ring.length],l=Math.hypot(bx-ax,bz-az);if (l<.5) return;
      let nx=(bz-az)/l,nz=-(bx-ax)/l;if (ringGap(ring,(ax+bx)/2+nx,(az+bz)/2+nz)<.5) {nx=-nx;nz=-nz;} // out of it
      if ((e.x-(ax+bx)/2)*nx+(e.z-(az+bz)/2)*nz>0) {walls.push({ax,az,ux:(bx-ax)/l,uz:(bz-az)/l,nx,nz,l});long+=l;}
    });
    const P=clamp(Math.max(long*.16,h*.17,Math.sqrt(long*h/75)),6,17),step=P*.47;
    for (const off of [.3,.05]) {let from=0;for (const w of walls) {let a=from;for (;a<=w.l;a+=step) for (let b=P*.2;b<=h+P*.25;b+=step*(.85+.3*R())) {
      const u=a+(R()-.5)*step*.6;puff(w.ax+w.ux*u+w.nx*P*off,y,w.az+w.uz*u+w.nz*P*off,b,P,k);
    }from=a-w.l;}}
    if (e.y>y+h-2) {const r=Math.max(...ring.map(([px,pz])=>Math.hypot(px-x,pz-z)));for (let a=-r;a<=r;a+=step) for (let b=-r;b<=r;b+=step) if (ringGap(ring,x+a,z+b)<1) puff(x+a,y,z+b,h+P*.1,P,k);}
  }
  /** Dust that wells up out of a place and stands before all of it, as the picture sees it, for about two seconds. */
  function cloak(q,k) {
    if (q.ring) {shroud(q,k);return;}
    const {x,z,r,y,h}=q,R=Math.random,e=eye(),l=Math.hypot(e.x-x,e.z-z) || 1,nx=(e.x-x)/l,nz=(e.z-z)/l,P=clamp(Math.max(r*.62,h*.32),8,26),step=P*.46,wide=r+P*.25;
    for (const before of [1.02,.55,.1]) for (let a=-wide-P*.7;a<=wide+P*.7;a+=step) for (let b=P*.15,past=Math.max(0,Math.abs(a)-wide)/(P*.7),most=(h+P*.3)*(1-.75*past*past);b<=most;b+=step*(.8+.4*R())) {
      if (R()<past*.55) continue; // its edge is ragged, and lower
      const u=a+(R()-.5)*step,out=r*before;puff(x+nx*out-nz*u,y,z+nz*out+nx*u,b+(R()-.5)*step,P,k);
    }
  }
  /** How much is seen yet of a place that is to change, 0..1: of its worst point that is in the picture and has nothing before it that stands. */
  function bareOf({x,z,r,y,h,ring,low}) {
    if (low) return 0; // the ground it lay on: what changes there is flat
    const e=eye();let most=0;
    for (const [px,pz] of [[x,z],...(ring?ring.filter((_,i)=>i%Math.ceil(ring.length/6)===0):[[x+r*.6,z],[x-r*.6,z],[x,z+r*.6],[x,z-r*.6]])]) for (const k of [.25,.6,.95]) {
      const p={x:px,y:y+h*k,z:pz};if (!stand.sees([p])) continue;
      const dx=px-e.x,dy=p.y-e.y,dz=pz-e.z,d=Math.hypot(dx,dy,dz),hit=view.raycast(e.x,e.y,e.z,dx/d,dy/d,dz/d,d-2);
      if (!hit) most=Math.max(most,effects.particles.through(camera,px,p.y,pz,.5));
    }
    return most;
  }
  /** In a street the sun does not reach its face is still read: a light of its own, as much as the shade asks for. */
  function lighten(dt) {
    if ((shadeAt-=dt)<0) {
      shadeAt=.3;
      const h=creature.mouth,d=stage.sky.light.direction,e=eye(),to=Math.hypot(e.x-h.x,e.z-h.z) || 1,back=(d.x*(e.x-h.x)+d.z*(e.z-h.z))/to; // behind it the sun lights only its back
      const dark=view.raycast(h.x+d.x*9,h.y+d.y*9+3,h.z+d.z*9,d.x,d.y,d.z,420)?1:clamp(.35-back*.8,.15,.9);
      shade=dark;
    }
    creature.fill+=(shade-creature.fill)*Math.min(1,dt*1.6);
  }
  let shownDown=0,crushed=false,seekIn=0;
  /** What lies under the fall is worked out while it goes over, the nearest first. */
  function next(l) {
    for (const e of under) if (!e.fall && !wrecking.gone(e)) {if (wrecking.waiting<3) wrecking.prepare(e,press(e,l.yaw));return;}
  }

  /** A house gives way where the falling body first touches it, not when all of it is down. */
  function crush() {
    const parts=creature.volumes();
    for (const e of under) if (e.fall?.ready && !e.fall.go) {
      if (e.early) {e.fall.release();continue;}
      const top=e.base+e.height;
      for (const v of parts) for (const k of [0,.5,1]) {
        const y=v.ay+(v.by-v.ay)*k-v.r*.7;
        if (e.fall.go || y>top) continue;
        const x=v.ax+(v.bx-v.ax)*k,z=v.az+(v.bz-v.az)*k;
        if (ringGap(e.ring,x,z)>v.r*.3) continue;
        e.fall.release();
        for (let n=0;n<18;n++) {const a=Math.random()*6.283,d=v.r*(1+Math.random()*2.5);roll(x+Math.cos(a)*d,top-2,z+Math.sin(a)*d,Math.cos(a),Math.sin(a),v.r,Math.random());}
      }
    }
  }

  // --- the fall again, from outside ------------------------------------------------------
  let film=null,headAt=null;
  const B=new THREE.Vector3();
  function startReplay() {
    if (giant.airy) fallMark.fell ??= wrecking.town.filter(e=>wrecking.gone(e) && !fallMark.gone.has(e));
    destruct.back(fallMark.town);cars.back(fallMark.cars);if (!wound) effects.clear();fuel.length=0;wrecking.restore();litter.keep(wrecking.gone);
    const {at,lane:l}=fallMark;
    if (wound) {
      fallMark.spans=0; // from here on those are counted anew
      wrecking.safe=!l.kept;under=beneath(l);
      film={t:-1.2,from:fallMark.film.best,started:false,lane:l,wound:true};
      return;
    }
    creature.reset();
    if (giant.back) giant.back(at);else {creature.place(at.x,at.z,at.yaw);Object.assign(giant.at,at);}
    creature.hurt=1;
    for (const id of round.broken) creature.setWeak(id,'broken');
    wrecking.safe=!l.kept;under=beneath(l);
    film={t:-1.2,from:fallMark.film.best,started:false,lane:l};
    Object.assign(seen.m,{x:at.x,y:at.y,z:at.z});seen.how={height:30/58,fill:.62,seek:false};stand.onto(giant.at);
  }
  /** Where it is seen from was chosen while much of the town lay in ruins, and all of that stands again: is there a house in that very place
   *  now, or before it? Then another is looked for, as things stand. */
  function stillGood() {
    const {at,lane:l}=fallMark,q=film.from;
    if (!film.checked) {film.checked=true;if ((arena.topAt(q.x,q.z)?.y ?? -Infinity)>q.y-3 || whole(shows(q.x,q.y,q.z,body(at,l.yaw),l.struck))<Math.min(q.score,q.over ?? 1)-.08 || giant.airy && again(q.x,q.y,q.z)>Math.max(ENOUGH+.1,(q.lost ?? 0)+.3)) film.search=filmOf(at,l,false);}
    if (film.search) {const r=some(film.search,8);if (!r.done) return false;film.search=null;const v=r.value;if (giant.airy) v.lost=again(v.x,v.y,v.z);
      // (Not for one that loses more of it than the first.)
      if (!giant.airy || v.lost<=Math.max(ENOUGH,again(q.x,q.y,q.z))) film.from=fallMark.film.best=v;}
    return true;
  }
  /** While the look is still in the sky: until what will fall is ready. */
  function readyReplay() {next(film.lane);destruct.work(6);return stillGood() && under.every(e=>e.fall?.ready || wrecking.gone(e));}
  /** And down to where it is seen best. */
  function rollReplay() {
    state='replay';
    if (film.wound) {
      // It is on its way there or is there already; only if another place was found since is it flown on.
      const to=stand.riding?stand.goal:eye(),q=film.from;wound=null;
      if (Math.hypot(to.x-q.x,to.y-q.y,to.z-q.z)>4) stand.go(q,{pace:RETURN,seconds:2.2,strip:fallMark.strip,sight:midst(fallMark.at,film.lane.yaw)});
      return;
    }
    stand.go(film.from,{pace:RETURN,seconds:2.6,m:giant.at});stand.down(1.6);
  }
  function replay(real) {
    // What goes back is no slower than it was; only its fall is.
    film.pace=film.wound?film.started?Math.max(.62,(film.pace ?? 1)-real*.8):1:.62;
    const dt=real*film.pace;
    clock+=dt;
    // It begins when the helicopter is all but there, and it stands again.
    if (film.t>-1.2 || giant.winding!=null && film.wound?film.t>-1.2:stand.left<.9 && !(stand.riding && !stand.left)) film.t+=dt;
    if (!film.started && film.t>-.5) {film.started=true;giant.topple(film.lane.yaw);sound.say('roar',{at:giant.at,gain:1,rate:.6});}
    const {at,lane:l}=fallMark,k=smooth(clamp(film.t/3.4,0,1)),s=Math.sin(l.yaw),c=Math.cos(l.yaw);
    giant.update(dt);lighten(dt);
    if (film.t>.3) crush();
    if (giant.airy) shoot(film.started?dt:real,giant.lead(LEAD),{height:.5,fill:giant.winding!=null?filled():.62+.12*k,above:crown(dt)});
    else shoot(film.started?dt:real,{x:at.x+s*30*k,y:at.y,z:at.z+c*30*k},{height:(30-21*k)/58,fill:.62+.12*k});
    aboard_(real,dt);world1(dt);
    return {dt,progress:clamp((film.t+1.2)/8.4,0,1),done:film.t>7.2};
  }

  function clean() {
    shells.clear();hurled.clear();blows.reset();litter.keep(wrecking.gone);beacon.clear();lane.clear();birds.clear();prints.clear();effects.clear();
    fuel.length=late.length=waits.length=0;slow=1;slowLeft=0;closing=null;films=[];shoved=crushed=false;pit=[];out=calls=0;boarded=false;fell=seekIn=0;under=[];laying=cloud=search=settle=spare=headAt=afar=going=then_=smoulder=wound=null;scars.length=0;reached=0;fallMark=null;film=null;held=sky=false;haste=1;shownDown=still_=skyFor=0;heli.warn(false);ended=0;hardest=stray=0;
  }
  /** A round of its own, and the giant where it begins. */
  function arm(under,stay=false) {
    const first=[];
    round=createRound({length:way.length,minutes,first,fit,emit:told,patience:giant.airy?8:0});
    giant.begin(way,round,{under});first.push(...giant.opener);
    for (const id of ['chest','throat','kneeL','kneeR','back']) creature.setWeak(id,'armoured');
    creature.hurt=0;creature.object.visible=!under || Boolean(giant.airy);
    stand.reset({stay});
    if (under) stand.hold(giant.at);
  }
  const GLANCES=7;
  return {
    destruct,effects,stand,get giant() {return giant;},get creature() {return creature;},get foe() {return foe;},use,wrecking,cars,shells,lane,birds,hurled,litter,emerge,boarding,
    get round() {return round;},/** For the look tool: how the fall is seen, and whether it was flown on to see it better. */get rescue() {return fallMark && {settle:settle && {body:settle.body,face:settle.face,flown:settle.flown ?? false,best:settle.best?.score ?? null,took:settle.took ?? null},
      flew:fallMark?.flew ?? null,spare:spare && {shown:spare.shown,best:spare.best?.score ?? null,flown:spare.flown,took:spare.took ?? null,way:spare.way ?? null},/** How much was seen yet of what was given back in the picture, if too much. */bare:fallMark?.bare ?? 0,/** What was. */veil:fallMark?.veil ?? [],/** What the place of the replay shows as it goes over, and as it lies. */film:fallMark?.film?.best && [fallMark.film.best.score,fallMark.film.best.over,fallMark.film.best.lying,fallMark.film.best.lost].map(v=>v===undefined?null:+v.toFixed(2)),under:fallMark && under.map(e=>{const {x:hx,z:hz}=fig().lies(fallMark.at,fallMark.lane.yaw)[0];return {id:e.id,h:Math.round(e.height),head:Math.round(ringGap(e.ring,hx,hz)),ready:e.fall?.ready ?? null,go:e.fall?.go ?? null,gone:wrecking.gone(e),wait:e.fall?Math.round(performance.now()-e.fall.at):null};}),falling:destruct.wreck.moving,waiting:wrecking.waiting};},get lanes() {return lanes;},get tossed() {return tossed();},/** Throws that wait for the green lamp. */get waits() {return waits.length;},get films() {return films;},get state() {return state;},get town() {return wrecking.town;},
    /** A new place: nothing of the last one is kept. */
    reset() {clean();emerge.clear();boarding.clear();roofs.clear();outline.set([]);outline.update(0,0);cars.restore();state='idle';town=null;round=null;creature.reset();creature.object.visible=false;},
    /** The long look at the town before the first round, in slices: where to stand, what is on the road. */
    *prepare(chosen,landmarkAt) {
      way=chosen;pin=landmarkAt;
      wrecking.survey(way,pin,{gate:GATE});
      yield;
      if (giant.survey) yield* giant.survey(way);
      yield* stand.survey(way);
      // The bays of every house it may touch, worked out now: made the first time a limb strikes one, they cost a big house tens of ms.
      for (const e of wrecking.town) {const b=destruct.build.buildingOf(e.c);if (b) {destruct.build.cellsOf(b);yield;}}
      town=destruct.mark();
      // Where it will come out, what is to be protected, and the way from the one to the other.
      giant.begin(way,createRound({length:way.length}),{under:true});
      const p=giant.along(giant.deep?8-giant.gate:0),room=wrecking.about(p.x,p.z,40).reduce((m,e)=>Math.min(m,ringGap(e.ring,p.x,p.z)),40);
      emerge.set(p,room+3);
      yield;
      const list=wrecking.kept.flatMap(wrecking.parts),ends=list.flatMap(e=>e.ring),mid=ends.length?[0,1].map(i=>(Math.min(...ends.map(q=>q[i]))+Math.max(...ends.map(q=>q[i])))/2):[pin.x,pin.z],base=list.length?Math.min(...list.map(e=>e.base)):ground(...mid)?.y ?? 0;
      outline.set(list);
      yield* boarding.prepare({building:{x:mid[0],z:mid[1],r:ends.length?Math.max(...ends.map(([x,z])=>Math.hypot(x-mid[0],z-mid[1]))):9,rings:list.map(e=>e.ring),base,height:list.length?Math.max(...list.map(e=>e.base+e.height))-base:7},
        spot:{x:p.x,y:emerge.at.water!==null && emerge.wet?emerge.at.water:emerge.at.y,z:p.z},stand:stand.stands[0]});
    },
    /** One of everything the fight draws, so that nothing is linked during it. Returns what takes it away again. */
    rehearse() {
      const end=rehearse({stage,destruct,ring:1,discView:{show() {},broke() {},trail:{add() {}}}});
      const p=way.at(0);
      creature.place(p.x,p.z,p.yaw);creature.programs();shells.show(true);beacon.rehearse(true);lane.rehearse(true);prints.add(p.x,p.z,0);birds.rise(p.x,view.groundAt(p.x,p.z)?.y+30,p.z,3);birds.update(2);
      effects.explosion(p.x,(view.groundAt(p.x,p.z)?.y ?? 0)+2,p.z,4,{kind:'fuel'});
      const gy=view.groundAt(p.x,p.z)?.y ?? 0,ring=[[-4,-4],[4,-4],[4,4],[-4,4]].map(([a,b])=>[p.x+a,p.z+b]),{mesh:mound}=buildMound({ring,base:gy,depth:()=>1,ground:()=>gy,top:1,material:'concrete',seed:1,id:'rehearsal'},surface);
      mound.frustumCulled=false;scene.add(mound);hurled.rehearse(true,{x:p.x,y:gy+6,z:p.z});litter.rehearse(true,{x:p.x,y:gy+3,z:p.z});
      // The rocks that come off it are drawn only once some do, and their shadow is made by a program of its own.
      const rocks=scene.getObjectByName('creature.rocks'),was=rocks && {visible:rocks.visible,count:rocks.count};
      if (rocks) {rocks.setMatrixAt(0,new THREE.Matrix4().setPosition(p.x,creature.at.y,p.z));Object.assign(rocks,{visible:true,count:1});}
      emerge.rehearse(true,{x:p.x,y:gy+4,z:p.z});heli.show(true);outline.update(0,1);
      return ()=>{emerge.rehearse(false);outline.update(0,0);if (rocks) Object.assign(rocks,was);mound.removeFromParent();mound.geometry.dispose();hurled.rehearse(false);litter.rehearse(false);end();shells.show(false);beacon.clear();lane.rehearse(false);prints.clear();birds.clear();effects.clear();};
    },
    /** While the player chooses: the tour from its beginning, nothing of the monster yet. */
    choose() {
      clean();arm(true);effects.particles.wash=null;
      state='choose';boarding.rest();
      if (!giant.airy) emerge.show({cracks:.4,lift:.035,heat:.3,day:day()},0);
    },
    /** PLAY. chosen: the minutes it takes to get there (round.js TIMES). */
    board(chosen=minutes) {if (state==='choose') {minutes=chosen;arm(true);boarding.start();state='board';}},
    /** The rest of the way there as fast as it can be flown, out of whatever it does now. */
    skip() {if (state==='board' && !boarded && !boarding.hurried) {const a=poses[posed],b=poses[(posed+poses.length-3)%poses.length],t=Math.max(.01,a.t-b.t);boarding.hurry(a.t-b.t<.5 && b.t>0?{x:(a.p.x-b.p.x)/t,y:(a.p.y-b.p.y)/t,z:(a.p.z-b.p.z)/t}:null);}},
    /** Behind the loading screen: as at the beginning of the fight. still: only for its pictures, nothing falls. */
    begin(chosen=minutes,still=false) {minutes=chosen;clean();arm(false);standing(still);state='ready';},
    /** Try Again and Watch the fall, in the same shot: it pulls up into the sky (leave), there the town is given back (cleared: nothing of it
     *  is in the picture), and once that stands it flies down to where it goes on. */
    leave(to) {if (to==='replay' && !fallMark) return;then_=to;sky=false;skyFor=0;held=true;remains=null;wound=to==='replay' && giant.airy?{t:0,more:.6,dust:null,flown:false}:null;if (wound) film=null;if (state==='play' || state==='ready') Object.assign(seen.m,giant.at),seen.how={seek:false};state='away';waits.length=0;lane.hide();hurled.clear();shells.clear();heli.warn(false);},
    get cleared() {return state==='away' && sky;},
    /** The same round from its beginning, while the look is in the sky. */
    anew() {clean();arm(false,true);standing(false,true);boarded=true;held=true;state='ready';},
    /** And there. */
    home() {held=false;ended=0;stand.home(giant.at,{pace:RETURN,seconds:3});stand.down(2.1);},
    /** The giant's first moment in the town, before anything moves. */
    look() {if (state==='choose') boarding.look();else {stand.hold(giant.at);giant.update(.001);}},
    get stands() {return stand.stands.length+GLANCES;},
    /** How loud the blades are to the player. */
    get rotor() {return state==='board' && !boarded?boarding.rotor:state==='choose'?0:1;},
    /** The wide view from stand k on the road before it; after those, pictures of the way there. */
    glance(k) {if (k>=stand.stands.length) {boarding.glance((k-stand.stands.length)/(GLANCES-1));return;}const s=stand.stands[k],p=way.at((s.s0+s.s1)/2);stand.post(s);stand.widen(25);stand.frame(.001,{x:p.x,y:ground(p.x,p.z)?.y ?? giant.at.y,z:p.z},{seek:false});},
    /** The first view, for the arrival to come down to. */
    get first() {const {x,y,z,yaw}=boarding.first;return {x,y,z,yaw};},
    /** The town whole again, where it stands. */
    restore() {destruct.back(town);cars.restore();wrecking.restore();litter.keep(wrecking.gone);},
    launch,update,startReplay,readyReplay,rollReplay,replay,
    over() {state='over';},
    get result() {
      const all=wrecking.town,lost=all.filter(e=>wrecking.gone(e));
      return {saved:savedOf(lost.length,all.length),lost:lost.length,buildings:all.length,hardest,stray,hits:round.hits,throws:round.throws,opens:round.opens,chances:round.chances,fell,crushed,seconds:round.clock};
    },
    dispose() {destruct.dispose();creature.dispose();},
  };
}
