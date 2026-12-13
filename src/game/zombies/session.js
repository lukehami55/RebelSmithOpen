import {createSurvival,MAX_ACTIVE,MAX_DROPS,POWERS} from './survival.js';
import {validPosition} from '../room.js';
import {validOperation} from './operation.js';
import {validBays} from './evacuation.js';
import {validRadio} from './radio.js';

function validSnapshot(s) {
  return s && Array.isArray(s.players) && s.players.length===2 &&
    validOperation(s.operation) && (!s.operation || validBays(s.operation.bays)) &&
    s.players.every(p=>p && validRadio(p) && [p.hp,p.max,p.armor,p.points,p.kills,p.revive,p.refills].every(Number.isFinite) &&
      [0,1,2].includes(p.gun) && Array.isArray(p.levels) && p.levels.length===3 && p.levels.every(Number.isInteger)) &&
    [s.round,s.delay,s.left].every(Number.isFinite) && Array.isArray(s.enemies) && s.enemies.length<=MAX_ACTIVE &&
    Array.isArray(s.powers) && s.powers.length===POWERS.length && s.powers.every(Number.isFinite) &&
    Array.isArray(s.drops) && s.drops.length<=MAX_DROPS && s.drops.every(d=>d && Number.isSafeInteger(d.id) && [d.x,d.y,d.z,d.ttl].every(Number.isFinite) &&
      Number.isInteger(d.kind) && d.kind>=0 && d.kind<POWERS.length) &&
    s.enemies.every(e=>validPosition(e) && Number.isSafeInteger(e.id) && e.id>0 && Number.isFinite(e.phase) && Number.isFinite(e.cool) &&
      (!e.burst || (e.burst.gun===1 || e.burst.gun===2) && Number.isSafeInteger(e.burst.id) &&
        Array.isArray(e.burst.links) && e.burst.links.length<=2 && e.burst.links.every(Number.isSafeInteger)) &&
      (e.fall===null || Number.isFinite(e.fall)));
}

// A ready pose is repeated until both games have finished loading. Only the host
// resolves hits, purchases, downs and restarts. Each player simulates their own movement.
export function createSession(room,terrain,onRestart,onFlash) {
  const slot=room && !room.host?1:0;
  const fresh=()=>createSurvival(room?2:1,terrain);
  let run=fresh(),state=run.state,remote=null,started=false,remotePaused=false,paused=false;
  let sendIn=0,attempt=1,received=false,sentRoute=false;
  const waiting=()=>!started || !!room && (!remote || slot===1 && !received);
  const frozen=()=>waiting() || paused || remotePaused;
  function restart() {
    run=fresh();state=run.state;
    attempt++;remote=null;received=false;sendIn=0;sentRoute=false;
    onRestart();
  }
  if (room) room.receive=data=>{
    if (data.type==='restart' && slot===1 && data.attempt===attempt+1) {restart();return;}
    if (data.attempt!==attempt) return;
    if (data.type==='pause') {remotePaused=!!data.paused;return;}
    if (data.type==='flash' && remote && validPosition(data.end)) {onFlash?.(remote,data.end);return;}
    if (data.type==='frame' && validPosition(data.pose)) {
      const {x,y,z,yaw,help}=data.pose;
      const {pitch,phase,reload,aim,air}=data.pose;
      const bounded=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(-max,n)):0;
      remote={x,y,z,yaw,help:!!help,pitch:bounded(pitch,1.57),phase:bounded(phase,1),
        reload:bounded(reload,1),aim:!!aim,air:!!air};
      if (slot===1) {
        const op=data.state?.operation;
        if(op && op.sites===undefined && state.operation) {
          const {sites,bays,posts}=state.operation;
          data.state.operation={...op,sites,bays,posts};
        }
        if(validSnapshot(data.state)) {state=data.state;received=true;}
      }
    } else if (slot===0 && !frozen()) {
      if (data.type==='hit') run.hit(1,data.id);
      if (data.type==='buy') run.buy(1,data.item);
    }
  };
  return {
    slot,waiting,frozen,
    get state() {return state;},
    get remote() {return remote;},
    get player() {return state.players[slot];},
    ready() {started=true;},
    flash({hit,end}) {
      hit ??= end;
      if (!hit || !room || frozen()) return;
      const {x,y,z}=hit;
      room.send({type:'flash',attempt,end:{x,y,z,yaw:0}},true);
    },
    pause(value) {
      paused=value;
      room?.send({type:'pause',attempt,paused});
    },
    hit(id) {
      if (frozen()) return;
      if (slot===0) run.hit(0,id);
      else room.send({type:'hit',attempt,id});
    },
    buy(item) {
      if (frozen()) return;
      if (slot===0) run.buy(0,item);
      else room.send({type:'buy',attempt,item});
    },
    retry() {
      if (slot!==0 || !state.over || frozen()) return;
      restart();
      room?.send({type:'restart',attempt});
    },
    update(dt,pose) {
      if (!started) return;
      if (!frozen() && slot===0) run.tick(dt,room?[pose,remote]:[pose]);
      if (room && (sendIn-=dt)<=1e-8) {
        // Preserve fractional frames without queuing bursts after a stall.
        sendIn=sendIn<=-.05?.05:.05+sendIn;
        // The data channel is ordered and reliable. Never skip the first
        // complete layout under backpressure. After that only the objective
        // timers and flags change for the remainder of this attempt.
        let snapshot=slot===0?state:undefined;
        const route=snapshot?.operation;
        if(route && sentRoute) {
          const {hold,relay,depot,flight,called,won}=route;
          snapshot={...state,operation:{hold,relay,depot,flight,called,won}};
        }
        room.send({type:'frame',attempt,pose,state:snapshot},!route || sentRoute);
        if(route) sentRoute=true;
      }
    },
  };
}
