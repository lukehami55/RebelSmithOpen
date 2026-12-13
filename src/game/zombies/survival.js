import {GUNS,survivor,buy} from './arsenal.js';
import {advanceOperation,createOperation,linked} from './operation.js';
import {FEEDBACK,NIGHT_NURSE,IRONCLAD,addPlate,tuneRadio} from './radio.js';
// Only the host advances the round. Positions are supplied in player order, host first.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const REVIVE_SECONDS=2.5;
export const MAX_ACTIVE=24;
export const WINDUP=.42, RECOVERY=.73, FLINCH=.27;
export const POWERS=[
  {name:'Double points',color:0xffbc52,seconds:25},
  {name:'Overdrive',color:0x61dbe1,seconds:16},
  {name:'Second wind',color:0x8ce599,seconds:8},
];
export const MAX_DROPS=3;
export const redShift=round=>round%5===0;

export function createSurvival(count,terrain,random=Math.random) {
  const players=Array.from({length:count},survivor);
  const enemies=[];
  const drops=[],powers=POWERS.map(()=>0);
  const state={players,enemies,drops,powers,round:1,delay:6,left:0,over:false,operation:null};
  let planned=false,surge=0;
  let serial=0,spawnIn=0,burst=0,kills=0,pack=0;

  function supplies(dt,poses) {
    for (let k=0;k<powers.length;k++) powers[k]=Math.max(0,powers[k]-dt);
    for (let i=drops.length-1;i>=0;i--) {
      const item=drops[i];
      if ((item.ttl-=dt)<=0) {drops.splice(i,1);continue;}
      // The host consumes a case once even when both survivors touch it.
      if (!poses.some((pose,j)=>players[j].hp && distance(item,pose)<1.85 && terrain.visible(item,pose))) continue;
      powers[item.kind]=POWERS[item.kind].seconds;
      if (item.kind===2) for (const p of players) if (p.hp) {
        p.hp=p.max;p.refills++;
      }
      drops.splice(i,1);
    }
  }
  function hit(slot,id) {
    const p=players[slot],enemy=enemies.find(e=>e.id===id);
    if (!p?.hp || state.over || !enemy || enemy.fall!==null) return;
    if (p.perks&FEEDBACK) p.charge=(p.charge+1)%3;
    const double=(p.perks&FEEDBACK) && !p.charge;
    const damage=GUNS[p.gun].damage*p.levels[p.gun]*(powers[1]?3:1)*(double?2:1);
    hurt(p,enemy,damage);
    if (p.gun===0) return;
    const arc=p.gun===1;
    const near=enemies.filter(e=>e!==enemy && e.fall===null && distance(e,enemy)<(arc?6:3.5) && terrain.visible(e,enemy));
    near.sort((a,b)=>distance(a,enemy)-distance(b,enemy));
    const linked=arc?near.slice(0,2):near;
    // A brute never flinches. Keep its effect in the snapshot independently
    // so a second client still sees the hit between network frames.
    enemy.burst={id:++burst,gun:p.gun,links:arc?linked.map(e=>e.id):[],ttl:.3};
    for (const e of linked) hurt(p,e,Math.ceil(damage*.6));
  }
  function hurt(p,enemy,damage) {
    const multiplier=powers[0]?2:1;
    p.points+=10*multiplier;
    if (!enemy.brute) {
      enemy.flinch=FLINCH;
      enemy.victim=-1;
      enemy.cool=FLINCH;
    }
    if ((enemy.hp-=damage)<=0) {
      enemy.fall=0;
      p.points+=(enemy.brute?290:90)*multiplier;p.kills++;
      kills++;
      if ((kills-3)%7===0 || enemy.brute) {
        if (drops.length>=MAX_DROPS) drops.shift();
        const kind=enemy.brute?2:Math.floor(kills/7)%POWERS.length;
        drops.push({id:enemy.id,kind,x:enemy.x,y:enemy.y,z:enemy.z,ttl:22});
      }
      if (--state.left===0) {
        const bonus=redShift(state.round);
        state.round++;
        state.delay=8;
        spawnIn=0;
        for (const player of players) {
          Object.assign(player,{hp:player.max,rest:0,revive:0,refills:player.refills+1});
          if (bonus) {player.armor=75;player.points+=500;}
          else if (player.perks&IRONCLAD) addPlate(player);
        }
      }
    }
  }

  function tick(dt,poses) {
    if (state.over) return;
    supplies(dt,poses);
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
      } else if ((p.rest+=dt)>(p.perks&NIGHT_NURSE?2:5)) p.hp=Math.min(p.max,p.hp+dt*12);
    }
    if (!planned) {
      const sites=terrain.sites?.(poses[0]);
      if (sites) {
        const op=state.operation=createOperation(sites,terrain.bays?.(poses[0],sites));
        if(terrain.posts) op.posts=terrain.posts(poses[0],sites,op.bays);
      }
      planned=true;
    }
    const op=state.operation;
    if (op) {
      const called=op.called,wasLinked=linked(op);
      advanceOperation(state,dt,poses,terrain.visible);
      if (op.won) return;
      tuneRadio(state,poses,dt,terrain.visible,random,wasLinked);
      if (!called && op.called) {
        if (state.delay) {state.delay=Math.min(2,state.delay);surge=4*count;}
        else state.left+=4*count;
      }
    }
    for (let i=enemies.length-1;i>=0;i--) {
      const e=enemies[i];
      if (e.burst && (e.burst.ttl-=dt)<=0) delete e.burst;
      if (e.fall!==null && (e.fall+=dt)>1.5) enemies.splice(i,1);
    }
    if (state.delay>0) {
      state.delay=Math.max(0,state.delay-dt);
      if (state.delay) return;
      state.left=(6+3*(state.round-1))*count+surge;
      surge=pack=0;
    }
    const alive=poses.filter((_,i)=>players[i].hp>0);
    const active=enemies.filter(e=>e.fall===null);
    if ((spawnIn-=dt)<=0 && active.length<state.left && enemies.length<MAX_ACTIVE) {
      const target=alive[serial%alive.length];
      const at=terrain.spawn(target,poses,random);
      const rush=op && (op.called || op.relay>0 && !linked(op));
      spawnIn=at?Math.max(.23,1.15-.07*state.round)*(rush?.62:1)/count:.25;
      if (at) {
        // Every fifth round comes in short packs of runners. Count successful
        // spawns only, so a blocked street doesn't consume the recovery gap.
        const rushWave=redShift(state.round);
        if (rushWave) spawnIn=++pack%(3*count)===0?1.45:.18;
        const id=++serial,brute=!rushWave && state.round>=3 && id%8===0;
        const speed=Math.min(5,1.25+state.round*.22+random()*.55+(rushWave || state.round>=2 && id%4===0?1.45:0));
        enemies.push({...at,id,brute,hp:(2+Math.floor((state.round-1)/2))*(brute?4:1),fall:null,
          speed:brute?Math.min(2.6,speed*.64):speed,
          yaw:Math.atan2(target.x-at.x,target.z-at.z),phase:random(),cool:0,stuck:0,flinch:0,victim:-1});
      }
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
        if (p.hp && !p.shield && !powers[2] && distance(e,target)<(e.brute?2.15:1.8) && reach>-.05 && terrain.visible(e,target)) {
          p.shield=.4;
          p.hurtYaw=Math.atan2(e.x-target.x,e.z-target.z);
          const damage=e.brute?46:26,blocked=Math.min(p.armor,damage);
          p.armor-=blocked;
          p.hp=Math.max(0,p.hp-damage+blocked);p.rest=0;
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
      if (range<(e.brute?1.72:1.45) && terrain.visible(e,target)) {
        if (!e.cool) {e.cool=WINDUP+RECOVERY;e.victim=slot;}
        continue;
      }
      terrain.move(e,active,dt,target);
      e.stuck=distance(e,target)<range-.01*dt?0:e.stuck+dt;
      // Recycle unreachable stragglers without crediting a kill or changing the quota.
      if (e.stuck>5 || range>95) enemies.splice(enemies.indexOf(e),1);
    }
  }
  return {state,tick,hit,buy:(slot,item)=>!state.over && buy(players[slot],item)};
}
