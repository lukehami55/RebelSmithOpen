import {createSession} from './session.js';
import {zombieTerrain} from './terrain.js';
import {createZombieHud} from './hud.js';
import {GUNS,offers} from './arsenal.js';
import {createCarbine,CARBINE} from '../combat/weapon.js';
import {blendClip,PEOPLE} from '../character/crowd.js';
import {createCharacter} from '../character/character.js';
import {Vector3} from 'three';
import {WINDUP,RECOVERY,FLINCH,redShift} from './survival.js';
import {createSoundscape} from './soundscape.js';
import {createAtmosphere} from './atmosphere.js';
import {createDischarges} from './discharges.js';
import {createCases} from './cases.js';
import {createOutposts} from './outposts.js';

const shirts=[[.47,.12,.08],[.28,.27,.17],[.15,.24,.24],[.42,.34,.22],[.22,.14,.23]];
const hair=[.32,.35,.31];

const downPose=(w,hp,dt)=>w.downed=Math.min(1,Math.max(0,(w.downed || 0)+(hp?-3:1.85)*dt));

export function createZombies({room,world,scene,evacuation,assets,container,camera,walker,character,combat,people,rig,audio,hud,respawn,effects,events}) {
  const original=combat.carbine,view=rig.walkView;
  const ui=createZombieHud(container,camera,()=>hud?.units),models=new Map();
  const companion=room?createCharacter(scene,assets,{ground:(x,z,y)=>walker.standAt(x,z,y)}):null;
  const atmosphere=createAtmosphere(scene,world),sound=createSoundscape(audio);
  const discharges=createDischarges(scene,audio);
  const cases=createCases(scene);
  const outposts=createOutposts(scene,world,evacuation);
  const origin=new Vector3(),direction=new Vector3();
  let kick=0;
  let shop=false,selection=0,latched=false,guns=[],refills=0,health=100,targets=[];
  function reset() {
    sound.reset();
    outposts.clear();
    shop=false;refills=0;health=100;models.clear();targets=[];
    companion?.setVisible(false);
    walker.state.downed=0;kick=0;
    guns=GUNS.map((g,i)=>{
      const gun=createCarbine({...CARBINE,...g});
      gun.state.energy=i;
      gun.state.slot=session.slot;
      gun.state.glow=g.color;
      return gun;
    });
    combat.equip(guns[0]);guns[0].toggle();
    respawn();
  }
  const session=createSession(room,zombieTerrain(world),reset,(p,end)=>{
    if (session.frozen() || !companion?.group.visible) return;
    if (!companion.muzzle(origin)) origin.set(p.x,p.y+1.35,p.z);
    direction.copy(end).sub(origin).normalize();
    const {x,y,z}=origin;
    kick=1;
    if(!sound.discharge(session.state.players[1-session.slot].gun,p)) audio.play('shot',{x,y,z,gain:.6});
    effects.muzzle(x,y,z,direction.x,direction.y,direction.z,1);
    effects.tracer(x,y,z,end.x,end.y,end.z);
  });
  const unsubscribe=events.on('shot',session.flash);
  character.setKit(session.slot);
  companion?.setKit(1-session.slot);
  rig.setView('first');
  reset();

  // Smooth network poses on the display only. The host keeps the actual hit and movement state.
  function model(id,pose,dt) {
    let m=models.get(id);
    if (!m) {
      m={x:pose.x,y:pose.y,z:pose.z,yaw:pose.yaw,type:PEOPLE[id%PEOPLE.length],
        scale:pose.brute?1.22:1,brute:pose.brute,anim:[0,0,0,pose.brute?-id:id],
        shirt:shirts[(id*7+Math.floor(id/5))%shirts.length],hair,phase:pose.phase,time:0};
      models.set(id,m);
      if (!id) companion.facing=m.yaw;
    }
    const k=session.slot===0 && id?1:1-Math.exp(-22*dt);
    const dx=(pose.x-m.x)*k,dz=(pose.z-m.z)*k;
    m.x+=dx;m.y+=(pose.y-m.y)*k;m.z+=dz;
    const turn=id?1-Math.exp(-(pose.brute?9:18)*dt):k;
    m.yaw+=Math.atan2(Math.sin(pose.yaw-m.yaw),Math.cos(pose.yaw-m.yaw))*turn;
    m.vx=dt?dx/dt:0;m.vz=dt?dz/dt:0;
    m.phase+=id?(pose.phase-m.phase)*k:((pose.phase-m.phase+1.5)%1-.5)*k;
    m.phase=id?m.phase:(m.phase+1)%1;
    m.time+=dt;
    return m;
  }
  function draw(dt) {
    const bodies=[],live=new Set();
    targets=[];
    for (const e of session.state.enemies) {
      const m=model(e.id,e,dt);
      m.id=e.id;
      m.forward=!e.brute && (e.speed>3 || e.id%3===1);
      m.downed=Math.min(1,e.fall*(e.brute?1.36:m.forward?1.56:1.7));
      m.vanish=Math.max(0,(e.fall-1.04)/.46);
      if (e.burst && m.burst!==e.burst.id) {
        m.burst=e.burst.id;
        discharges.trigger(e,session.state.enemies);
      }
      if (e.fall===null) {
        targets.push(m);
        if (e.flinch) blendClip(m,'stagger',1-e.flinch/FLINCH,dt);
        else if (e.cool>FLINCH) blendClip(m,'lunge',WINDUP+RECOVERY-e.cool,dt);
        else blendClip(m,e.brute?'heave':e.speed>3?'rush':e.id%3===1?'limp':'shamble',m.phase,dt);
      } else blendClip(m,m.forward?'pitchForward':'fall',m.downed,dt);
      bodies.push(m);live.add(e.id);
    }
    const remote=session.remote;
    if (remote) {
      const m=model(0,remote,dt),p=session.state.players[1-session.slot];
      m.grounded=!remote.air;m.airTime=remote.air?(m.airTime || 0)+dt:0;m.vy=0;
      downPose(m,p.hp,dt);
      kick*=Math.exp(-dt*12);
      companion.update(dt,m,{facing:m.yaw,pitch:remote.pitch,strafe:true,
        weapon:{drawn:!!p.hp,aiming:remote.aim,hot:kick>.03,recoil:kick,reload:remote.reload,energy:p.gun,glow:GUNS[p.gun].color}});
      live.add(0);
      companion.setVisible(Math.hypot(m.x-walker.state.x,m.z-walker.state.z)>.65);
    }
    for (const id of models.keys()) if (!live.has(id)) models.delete(id);
    people.drawSurvivors(bodies);
  }
  function update(dt,i) {
    const w=walker.state;
    const c=combat.carbine.state;
    const pose={x:w.x,y:w.y,z:w.z,yaw:rig.look.yaw,help:i.assist && !shop,pitch:rig.look.pitch,
      phase:w.phase%1,air:!w.grounded,aim:c.aiming || c.hot>0,reload:c.reload};
    session.update(dt,pose);
    const p=session.player;
    const elapsed=session.frozen()?0:dt;
    downPose(w,p.hp,elapsed);
    sound.update(elapsed,session,pose,w.steps);
    if (p.hp+p.armor<health) rig.shake(.32);
    health=p.hp+p.armor;
    if (session.state.over || !p.hp || session.frozen()) {
      shop=false;
      if (i.enter) session.retry();
    } else {
      if (i.shop || i.cycle) {shop=!shop;sound.play('rack',.34,0,shop?1:.81);}
      if (shop) {
        if (Math.abs(i.moveY)<.35) latched=false;
        if (!latched && Math.abs(i.moveY)>.6) {selection=(selection+(i.moveY>0?5:1))%6;latched=true;sound.play('click',.24);}
        const item=i.purchase?i.purchase-1:i.enter?selection:null;
        if (item!==null) {
          const price=offers(p)[item].price;
          if (typeof price==='number' && price>p.points) {sound.play('deny',.32);hud?.note('Need '+(price-p.points)+' more points');}
          else {session.buy(item);shop=false;}
        }
      }
    }
    if (p.refills!==refills) {for (const gun of guns) gun.resupply();refills=p.refills;}
    const gun=guns[p.gun];
    gun.state.healthRatio=p.hp/p.max;
    if (gun!==combat.carbine) combat.equip(gun);
    if (!gun.state.drawn && !w.swimming) gun.toggle();
    outposts.update(elapsed,session.state.operation,Math.max(p.tuning,session.state.players[1-session.slot]?.tuning || 0));
    evacuation.update(elapsed,pose,p,session.state.operation,session.remote,session.state.players[1-session.slot]);
    ui.update(session,pose,shop,selection,i.gamepad,gun.state,hud?.mapOpen);
    draw(elapsed);
    atmosphere.update(elapsed,models,w,redShift(session.state.round) && session.state.delay<=5);
    discharges.update(elapsed);
    cases.draw(session.state.drops);
    return shop || !p.hp || session.state.over || session.frozen();
  }
  return {
    update,ready:session.ready,pause:session.pause,lamps:evacuation.lamps,
    sounds:{shot:()=>sound.discharge(session.player.gun),foley:sound.foley},
    get state() {return session.state;},
    get map() {return {operation:session.state.operation,ally:session.remote,
      down:!session.state.players[1-session.slot]?.hp,enemies:session.state.enemies};},
    get targets() {return targets;},
    hit:e=>session.hit(e.id),
    dispose() {
      character.setKit(-1);companion?.dispose();delete walker.state.downed;
      sound.dispose();atmosphere.dispose();discharges.dispose();cases.dispose();
      outposts.clear();evacuation.dispose();
      unsubscribe();combat.equip(original);rig.setView(view);
      people.drawSurvivors([]);ui.dispose();
      if (room) room.receive=null;
    },
  };
}
