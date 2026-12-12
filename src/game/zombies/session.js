import {createSurvival,MAX_ACTIVE} from './survival.js';
import {validPosition} from '../room.js';

function validSnapshot(s) {
  return s && Array.isArray(s.players) && s.players.length===2 &&
    s.players.every(p=>p && [p.hp,p.max,p.points,p.kills,p.revive,p.refills].every(Number.isFinite) &&
      [0,1,2].includes(p.gun) && Array.isArray(p.levels) && p.levels.length===3 && p.levels.every(Number.isInteger)) &&
    [s.round,s.delay,s.left].every(Number.isFinite) && Array.isArray(s.enemies) && s.enemies.length<=MAX_ACTIVE &&
    s.enemies.every(e=>validPosition(e) && Number.isSafeInteger(e.id) && e.id>0 && Number.isFinite(e.phase) && Number.isFinite(e.cool) &&
      (e.fall===null || Number.isFinite(e.fall)));
}

// A ready pose is repeated until both games have finished loading. Only the host
// resolves hits, purchases, downs and restarts. Each player simulates their own movement.
export function createSession(room,terrain,onRestart,onFlash) {
  const slot=room && !room.host?1:0;
  const fresh=()=>createSurvival(room?2:1,terrain);
  let run=fresh(),state=run.state,remote=null,started=false,remotePaused=false,paused=false;
  let sendIn=0,attempt=1,received=false;
  const waiting=()=>!started || !!room && (!remote || slot===1 && !received);
  const frozen=()=>waiting() || paused || remotePaused;
  function restart() {
    run=fresh();state=run.state;
    attempt++;remote=null;received=false;sendIn=0;
    onRestart();
  }
  if (room) room.receive=data=>{
    if (data.type==='restart' && slot===1 && data.attempt===attempt+1) {restart();return;}
    if (data.attempt!==attempt) return;
    if (data.type==='pause') {remotePaused=!!data.paused;return;}
    if (data.type==='flash' && remote && validPosition(data.end)) {onFlash?.(remote,data.end);return;}
    if (data.type==='frame' && validPosition(data.pose)) {
      const {x,y,z,yaw,help}=data.pose;
      remote={x,y,z,yaw,help:!!help};
      if (slot===1 && validSnapshot(data.state)) {state=data.state;received=true;}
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
    flash({hit}) {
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
      if (room && (sendIn-=dt)<=0) {
        sendIn=.05;
        room.send({type:'frame',attempt,pose,state:slot===0?state:undefined},true);
      }
    },
  };
}
