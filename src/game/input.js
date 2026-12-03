// Keyboard, mouse and standard gamepad. `mapInput` is pure; `createInput` owns the listeners.
import {clamp} from './core/math.js';

export const controls=[
  ['Drive','RT gas, LT brake/reverse, left stick steer','W A S D / arrows'],
  ['Brake / handbrake','A brake, hold X handbrake','Space handbrake'],
  ['Nitro / sprint / flight boost','RB or left-stick click','Shift'],
  ['Car, person, drone','View/Back cycles','1 / 2 / 3'],
  ['Enter or leave any vehicle or boat','Y','E'],
  ['Look','Right stick','Drag while driving or flying, mouse look on foot'],
  ['Zoom','','Mouse wheel'],
  ['Walk / strafe','Left stick','W A S D / arrows'],
  ['Jump','A','Space'],
  ['First / third person, hood view','Right-stick click','V'],
  ['Equip / holster carbine','LB','F'],
  ['Fire / aim','RT / LT','Left / right mouse'],
  ['Reload','X','R'],
  ['Dive while swimming','B','C'],
  ['Drone rise / descend','RT / LT','Space / C'],
  ['Car rocket / drone targeting','LB','F'],
  ['Move strike target','Left stick','W A S D or click the map'],
  ['Confirm / cancel strike','A / LB','Enter / Escape'],
  ['Right the car','','R'],
  ['Lights / horn','','L / H'],
  ['Map','','M'],
  ['Mute','','N'],
  ['Controls','','F1'],
];

/** Radial dead zone that keeps direction. */
export function stick(x=0,y=0,zone=.16) {
  x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;
  const l=Math.hypot(x,y);
  if (l<=zone) return [0,0];
  const k=Math.min(1,(l-zone)/(1-zone))/l;
  return [x*k,y*k];
}

/** One gamepad sample -> sticks, triggers and buttons. `previous` is the held array of the last sample. */
export function readPad(pad,previous=[]) {
  const value=i=>{const b=pad.buttons?.[i];return clamp(Number(typeof b==='number'?b:b?.value ?? (b?.pressed?1:0)) || 0,0,1);};
  const held=Array.from({length:17},(_,i)=>value(i)>.5),edge=i=>held[i] && !previous[i];
  const [lx,ly]=stick(pad.axes?.[0],pad.axes?.[1]),[rx,ry]=stick(pad.axes?.[2],pad.axes?.[3]);
  const trigger=i=>Math.max(0,(value(i)-.045)/.955);
  return {held,edge,lx,ly,rx,ry,rt:trigger(7),lt:trigger(6),
    active:lx!==0 || ly!==0 || rx!==0 || ry!==0 || held.some(Boolean) || trigger(6)>.1 || trigger(7)>.1};
}
const noPad={held:[],edge:()=>false,lx:0,ly:0,rx:0,ry:0,rt:0,lt:0,active:false};

/**
 * Everything the game reads, from raw state. mode: 'drive' | 'walk' | 'fly'.
 * raw: {keys:Set, pressed:Set (this frame), fire, aim, look:[dx,dy] pixels, wheel, pad}
 */
export function mapInput(raw,mode,targeting=false) {
  const k=raw.keys,p=raw.pressed,pad=raw.pad ?? noPad;
  const down=(...codes)=>codes.some(c=>k.has(c));
  const x=clamp((down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0)+pad.lx,-1,1);
  const y=clamp((down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0)-pad.ly,-1,1);
  const shift=down('ShiftLeft','ShiftRight') || pad.held[5] || pad.held[10];
  const keyY=(down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0);
  const out={
    moveX:x,moveY:y,
    lookX:raw.look?.[0] ?? 0,lookY:raw.look?.[1] ?? 0,stickX:pad.rx,stickY:pad.ry,wheel:raw.wheel ?? 0,
    throttle:0,steer:0,brake:0,handbrake:false,boost:shift,
    jump:false,fire:false,firePressed:false,aim:false,rise:0,
    attack:p.has('KeyF') || pad.edge(4),reload:false,confirm:false,cancel:false,
    view:p.has('KeyV') || pad.edge(11),cycle:pad.edge(8),enter:p.has('KeyE') || pad.edge(3),
    mode:p.has('Digit1')?'drive':p.has('Digit2')?'walk':p.has('Digit3')?'fly':null,
    map:p.has('KeyM'),mute:p.has('KeyN'),help:p.has('F1'),pause:p.has('Escape') || p.has('KeyP') || pad.edge(9),
    right:false,lights:p.has('KeyL'),horn:false,gamepad:pad.active,
  };
  if (mode==='drive') {
    out.throttle=clamp(keyY+pad.rt-pad.lt,-1,1);
    out.steer=x;
    out.brake=pad.held[0]?1:0;
    out.handbrake=down('Space') || !!pad.held[2];
    out.right=p.has('KeyR');
    out.horn=down('KeyH');
  } else if (mode==='walk') {
    out.jump=p.has('Space') || pad.edge(0);
    out.crouch=down('KeyC','ControlLeft') || !!pad.held[1];
    out.fire=!!raw.fire || pad.rt>.18;
    out.firePressed=!!raw.firePressed;
    out.aim=!!raw.aim || pad.lt>.18;
    out.reload=p.has('KeyR') || pad.edge(2);
  } else {
    out.rise=clamp((down('Space')?1:0)-(down('KeyC','ControlLeft')?1:0)+pad.rt-pad.lt,-1,1);
  }
  if (targeting) {
    out.confirm=p.has('Enter') || p.has('NumpadEnter') || pad.edge(0);
    out.cancel=p.has('Escape');
    out.pause=p.has('KeyP') || pad.edge(9);
    out.rise=0;
  }
  return out;
}

const PLAY=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','KeyE','KeyF','KeyV','KeyR','KeyM','KeyN','KeyL','KeyH','KeyP',
  'Digit1','Digit2','Digit3','Enter','NumpadEnter','Escape','F1']);

export function createInput(dom,{getGamepads=()=>navigator.getGamepads?.() ?? [],onGesture}={}) {
  const raw={keys:new Set(),pressed:new Set(),fire:false,firePressed:false,aim:false,look:[0,0],wheel:0,pad:null};
  let mode='drive',enabled=true,drag=null,padHeld=[],padIndex=null;
  const off=[];
  const on=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);off.push(()=>target.removeEventListener(type,fn,opts));};
  const typing=t=>t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || '');
  const locked=()=>document.pointerLockElement===dom;
  function clear() {
    raw.keys.clear();raw.pressed.clear();raw.fire=raw.aim=raw.firePressed=false;raw.look[0]=raw.look[1]=0;raw.wheel=0;drag=null;
  }
  on(window,'keydown',e=>{
    if (typing(e.target) || e.ctrlKey && e.code!=='ControlLeft' || e.altKey || e.metaKey || !PLAY.has(e.code)) return;
    if (enabled) e.preventDefault();
    onGesture?.();
    if (!e.repeat) raw.pressed.add(e.code);
    if (enabled) raw.keys.add(e.code);
  });
  on(window,'keyup',e=>raw.keys.delete(e.code));
  on(window,'blur',clear);
  on(document,'visibilitychange',()=>{if (document.hidden) clear();});
  on(dom,'contextmenu',e=>e.preventDefault());
  on(dom,'pointerdown',e=>{
    onGesture?.();
    if (!enabled) return;
    if (mode==='walk') {
      if (e.button===0) {raw.fire=locked() || e.pointerType!=='mouse';raw.firePressed=raw.fire;}
      if (e.button===2) raw.aim=true;
      if (!locked()) {try {dom.requestPointerLock?.()?.catch?.(()=>{});} catch {}}
    }
    if (e.button===0 || e.button===2) {
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      if (!locked()) try {dom.setPointerCapture(e.pointerId);} catch {}
    }
  });
  on(dom,'pointermove',e=>{
    if (!enabled) return;
    if (locked()) {raw.look[0]+=e.movementX || 0;raw.look[1]+=e.movementY || 0;return;}
    if (!drag || drag.id!==e.pointerId) return;
    raw.look[0]+=e.clientX-drag.x;raw.look[1]+=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;
  });
  const up=e=>{
    if (e.button===0 || e.type==='pointercancel') raw.fire=false;
    if (e.button===2 || e.type==='pointercancel') raw.aim=false;
    if (drag?.id===e.pointerId) drag=null;
  };
  on(dom,'pointerup',up);on(dom,'pointercancel',up);
  on(dom,'wheel',e=>{e.preventDefault();raw.wheel+=e.deltaY;},{passive:false});
  return {
    raw,
    get locked() {return locked();},
    setMode(value) {
      mode=value;
      raw.fire=raw.aim=raw.firePressed=false;
      if (value!=='walk' && locked()) document.exitPointerLock?.();
    },
    setEnabled(value) {enabled=value;if (!value) {clear();if (locked()) document.exitPointerLock?.();}},
    releasePointer() {if (locked()) document.exitPointerLock?.();},
    /** Sample once per frame; clears the per-frame edges. */
    poll(targeting=false) {
      raw.pad=null;
      try {
        const pads=Array.from(getGamepads() ?? []).filter(p=>p && p.connected!==false);
        const pad=pads.find(p=>p.index===padIndex) ?? pads.find(p=>p.mapping==='standard') ?? pads.find(p=>/xbox|xinput/i.test(p.id || ''));
        if (pad) {
          if (padIndex!==pad.index) padHeld=[];
          padIndex=pad.index;
          raw.pad=readPad(pad,padHeld);
          padHeld=raw.pad.held;
          if (raw.pad.active) onGesture?.();
        } else padIndex=null;
      } catch {padIndex=null;}
      const result=mapInput(raw,mode,targeting);
      raw.pressed.clear();raw.firePressed=false;raw.look[0]=raw.look[1]=0;raw.wheel=0;
      return result;
    },
    dispose() {clear();off.forEach(f=>f());},
  };
}
