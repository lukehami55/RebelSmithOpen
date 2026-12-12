import {GUNS,survivor,buy} from './arsenal.js';
// Only the host advances the round. Positions are supplied in player order, host first.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const REVIVE_SECONDS=2.5;
export const MAX_ACTIVE=24;
export const WINDUP=.42, RECOVERY=.73, FLINCH=.27;

export function createSurvival(count,terrain,random=Math.random) {
  const players=Array.from({length:count},survivor);
  const enemies=[];
  const state={players,enemies,round:1,delay:6,left:0,over:false};
  let serial=0,spawnIn=0,burst=0;
  function hit(slot,id) {
    const p=players[slot],enemy=enemies.find(e=>e.id===id);
    if (!p?.hp || state.over || !enemy || enemy.fall!==null) return;
    const damage=GUNS[p.gun].damage*p.levels[p.gun];
    hurt(p,enemy,damage);
    if (p.gun===0) return;
    const arc=p.gun===1;
    const near=enemies.filter(e=>e!==enemy && e.fall===null && distance(e,enemy)<(arc?6:3.5) && terrain.visible(e,enemy));
    near.sort((a,b)=>distance(a,enemy)-distance(b,enemy));
    const linked=arc?near.slice(0,2):near;
    enemy.burst={id:++burst,gun:p.gun,links:arc?linked.map(e=>e.id):[]};
    for (const e of linked) hurt(p,e,Math.ceil(damage*.6));
  }
  function hurt(p,enemy,damage) {
    p.points+=10;
    enemy.flinch=FLINCH;
    enemy.victim=-1;
    enemy.cool=Math.max(enemy.cool,FLINCH);
    if ((enemy.hp-=damage)<=0) {
      enemy.fall=0;
      p.points+=90;p.kills++;
      if (--state.left===0) {
        state.round++;
        state.delay=8;
        spawnIn=0;
        for (const player of players) Object.assign(player,{hp:player.max,rest:0,revive:0,refills:player.refills+1});
      }
    }
  }

  function tick(dt,poses) {
    if (state.over) return;
    for (let i=0;i<count;i++) {
      const p=players[i],other=players[1-i];
      p.shield=Math.max(0,p.shield-dt);
      if (!p.hp) {
        const near=other?.hp && poses[1-i].help && distance(poses[i],poses[1-i])<3 && terrain.visible(poses[i],poses[1-i]);
        p.revive=near?p.revive+dt:0;
        if (p.revive>=REVIVE_SECONDS) {
          Object.assign(p,{hp:70,rest:0,revive:0,shield:2});
          other.points+=150;
        }
      } else if ((p.rest+=dt)>5) p.hp=Math.min(p.max,p.hp+dt*12);
    }
    for (let i=enemies.length-1;i>=0;i--) {
      const e=enemies[i];
      if (e.burst && (e.fall===null?!e.flinch:e.fall>.3)) delete e.burst;
      if (e.fall!==null && (e.fall+=dt)>1.5) enemies.splice(i,1);
    }
    if (state.delay>0) {
      state.delay=Math.max(0,state.delay-dt);
      if (state.delay) return;
      state.left=(6+3*(state.round-1))*count;
    }
    const alive=poses.filter((_,i)=>players[i].hp>0);
    const active=enemies.filter(e=>e.fall===null);
    if ((spawnIn-=dt)<=0 && active.length<state.left && enemies.length<MAX_ACTIVE) {
      const target=alive[serial%alive.length];
      const at=terrain.spawn(target,poses,random);
      spawnIn=at?Math.max(.23,1.15-.07*state.round)/count:.25;
      if (at) enemies.push({...at,id:++serial,hp:2+Math.floor((state.round-1)/2),fall:null,
        speed:Math.min(5,1.25+state.round*.22+random()*.55+(state.round>=2 && serial%4===0?1.45:0)),
        yaw:Math.atan2(target.x-at.x,target.z-at.z),phase:random(),cool:0,stuck:0,flinch:0,victim:-1});
    }

    for (const e of active) {
      e.cool=Math.max(0,e.cool-dt);
      e.flinch=Math.max(0,e.flinch-dt);
      if (e.flinch) continue;
      // Lock direction and victim on the backswing. A sidestep, cover or a
      // stagger before contact makes the swing miss on both clients.
      if (e.victim>=0) {
        if (e.cool>RECOVERY) continue;
        const p=players[e.victim],target=poses[e.victim];
        e.victim=-1;
        const reach=(target.x-e.x)*Math.sin(e.yaw)+(target.z-e.z)*Math.cos(e.yaw);
        if (p.hp && !p.shield && distance(e,target)<1.8 && reach>-.05 && terrain.visible(e,target)) {
          p.shield=.4;
          p.hurtYaw=Math.atan2(e.x-target.x,e.z-target.z);
          p.hp=Math.max(0,p.hp-26);p.rest=0;
          if (players.every(player=>!player.hp)) {state.over=true;break;}
        }
        continue;
      }
      if (e.cool>FLINCH) continue;
      let slot=-1,range=Infinity;
      poses.forEach((pose,i)=>{
        const d=distance(e,pose);
        if (players[i].hp && d<range) {range=d;slot=i;}
      });
      if (slot<0) break;
      const target=poses[slot];
      e.yaw=Math.atan2(target.x-e.x,target.z-e.z);
      if (range<1.45 && terrain.visible(e,target)) {
        if (!e.cool) {e.cool=WINDUP+RECOVERY;e.victim=slot;}
        continue;
      }
      terrain.move(e,active,dt);
      e.stuck=distance(e,target)<range-.01*dt?0:e.stuck+dt;
      // Recycle unreachable stragglers without crediting a kill or changing the quota.
      if (e.stuck>5 || range>95) enemies.splice(enemies.indexOf(e),1);
    }
  }
  return {state,tick,hit,buy:(slot,item)=>!state.over && buy(players[slot],item)};
}
