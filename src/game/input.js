// Keyboard, mouse and standard gamepad. `mapInput` is pure; `createInput` owns the listeners.
import {clamp} from './core/math.js';
import {pickPad,usePad,useKeys} from '../ui/device.js';

// [group, what it does, keyboard, pad]: tokens are actions of ui/glyphs.js or plain words.
export const controls=[
  ['Driving','Accelerate','throttle','throttle'],
  ['Driving','Brake, reverse','brake','brake'],
  ['Driving','Steer','steer','steer'],
  ['Driving','Handbrake','handbrake','handbrake'],
  ['Driving','Nitro','boost','boost'],
  ['Driving','Rocket','attack','attack'],
  ['Driving','Chase, hood or cockpit view','view','view'],
  ['Driving','Hold to look left or right in hood or cockpit view','key:Q Z',''],
  ['Driving','Headlights','lights','lights'],
  ['Driving','Horn','horn','horn'],
  ['Driving','Hold to look back','lookBack','lookBack'],
  ['Driving','Right and repair when slow, stuck or overturned','right','right'],
  ['On foot','Walk','move','move'],
  ['On foot','Sprint','boost','boost'],
  ['On foot','Jump','jump','jump'],
  ['On foot','Crouch or dive underwater','crouch','crouch'],
  ['On foot','First or third person','view','view'],
  ['On foot','Draw or holster','attack','attack'],
  ['On foot','Fire','fire','fire'],
  ['On foot','Aim','aim','aim'],
  ['On foot','Reload','reload','reload'],
  ['Drone','Fly','move','move'],
  ['Drone','Rise','rise','rise'],
  ['Drone','Hold to descend','descend','descend'],
  ['Drone','Fast','boost','boost'],
  ['Drone','Clean view on or off','view','view'],
  ['Drone','Aim a strike','attack','attack'],
  ['Drone','Confirm strike','confirm','confirm'],
  ['Drone','Cancel strike','cancel','cancel'],
  ['Everywhere','Enter or leave a vehicle or boat','enter','enter'],
  ['Everywhere','Car, on foot, drone','cycle','cycle'],
  ['Everywhere','Look around','look','look'],
  ['Everywhere','Zoom','zoom',''],
  ['Everywhere','Map','map','map'],
  ['Everywhere','Waypoint: show or hide, hold to clear','mark','mark'],
  ['Everywhere','Time of day','hour',''],
  ['Everywhere','Season','season',''],
  ['Everywhere','Sound on or off','mute',''],
  ['Everywhere','Pause','pause','pause'],
];

// Filter actions after mapping so triggers still accelerate, brake and change altitude.
const combatActions=new Set(['attack','fire','firePressed','aim','reload','confirm','cancel']);
export const kidsControls=controls.filter(([,,key])=>!combatActions.has(key));
export function suppressCombat(input) {
  for (const key of combatActions) input[key]=false;
}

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

// Triggers start moving well before they count as buttons. Each stick returns
// to neutral independently, so looking around needn't wait for the throttle.
function rememberHeld(sample,stale) {
  sample.held.forEach((v,i)=>{if (v) stale.add(i);});
  if (sample.lt>0) stale.add(6);
  if (sample.rt>0) stale.add(7);
  if (sample.lx || sample.ly) stale.add('left');
  if (sample.rx || sample.ry) stale.add('right');
}

/** Takes out of a sample whatever was already held when control came back, until it is let go. */
export function unlatch(sample,stale) {
  for (const i of stale) {
    const held=i==='left'?sample.lx || sample.ly:i==='right'?sample.rx || sample.ry:
      i===6?sample.lt:i===7?sample.rt:sample.held[i];
    if (!held) stale.delete(i);
  }
  if (!stale.size) return sample;
  const held=sample.held.map((v,i)=>v && !stale.has(i));
  const result={...sample,held,edge:i=>held[i] && sample.edge(i),lt:stale.has(6)?0:sample.lt,rt:stale.has(7)?0:sample.rt};
  if (stale.has('left')) result.lx=result.ly=0;
  if (stale.has('right')) result.rx=result.ry=0;
  result.active=!!(result.lx || result.ly || result.rx || result.ry || held.some(Boolean) || result.lt>.1 || result.rt>.1);
  return result;
}

/**
 * Everything the game reads, from raw state. mode: 'drive' | 'walk' | 'fly'.
 * raw: {keys:Set, pressed:Set (this frame), fire, aim, look:[dx,dy] pixels, wheel, pad}
 */
export function mapInput(raw,mode,targeting=false) {
  const k=raw.keys,p=raw.pressed,pad=raw.pad ?? noPad;
  const down=(...codes)=>codes.some(c=>k.has(c));
  const x=clamp((down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0)+pad.lx,-1,1);
  const y=clamp((down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0)-pad.ly,-1,1);
  const shift=down('ShiftLeft','ShiftRight') || pad.held[5] || mode!=='drive' && pad.held[10];
  const keyY=(down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0);
  const out={
    moveX:x,moveY:y,
    lookX:raw.look?.[0] ?? 0,lookY:raw.look?.[1] ?? 0,stickX:pad.rx,stickY:pad.ry,wheel:raw.wheel ?? 0,
    throttle:0,steer:0,brake:0,handbrake:false,boost:shift,
    jump:false,fire:false,firePressed:false,aim:false,rise:0,
    attack:p.has('KeyF') || pad.edge(4),reload:false,confirm:false,cancel:false,
    view:p.has('KeyV') || pad.edge(11),cycle:pad.edge(8),enter:p.has('KeyE') || pad.edge(3),
    assist:k.has('KeyE') || !!pad.held[3],shop:p.has('KeyB'),purchase:[1,2,3,4,5,6].find(n=>p.has('Digit'+n)),
    mode:p.has('Digit1')?'drive':p.has('Digit2')?'walk':p.has('Digit3')?'fly':null,
    map:p.has('KeyM') || pad.edge(12),mark:k.has('KeyX') || !!pad.held[13],mute:p.has('KeyN'),help:p.has('F1'),pause:p.has('Escape') || p.has('KeyP') || pad.edge(9),
    right:false,lights:p.has('KeyL') || mode==='drive' && pad.edge(15),horn:false,gamepad:pad.active,
  };
  if (mode==='drive') {
    out.glance=(down('KeyQ')?1:0)-(down('KeyZ')?1:0);
    out.throttle=clamp(keyY+pad.rt-pad.lt,-1,1);
    out.steer=x;
    out.brake=pad.held[0]?1:0;
    out.handbrake=down('Space') || !!pad.held[2];
    out.right=p.has('KeyR') || pad.edge(1);
    out.lookBack=down('KeyC') || !!pad.held[10];
    out.horn=down('KeyH') || !!pad.held[14];
  } else if (mode==='walk') {
    out.jump=p.has('Space') || pad.edge(0);
    out.crouch=down('KeyC') || !!pad.held[1];
    out.fire=!!raw.fire || pad.rt>.18;
    out.firePressed=!!raw.firePressed;
    out.aim=!!raw.aim || pad.lt>.18;
    out.reload=p.has('KeyR') || pad.edge(2);
  } else {
    out.rise=clamp((down('Space')?1:0)-(down('KeyC')?1:0)+pad.rt-pad.lt,-1,1);
  }
  if (targeting) {
    out.confirm=p.has('Enter') || p.has('NumpadEnter') || pad.edge(0);
    out.cancel=p.has('Escape') || pad.edge(1);
    out.pause=p.has('KeyP') || pad.edge(9);
    out.rise=0;
  }
  return out;
}

const PLAY=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','KeyE','KeyF','KeyV','KeyR','KeyM','KeyN','KeyX','KeyL','KeyH','KeyP',
  'KeyQ','KeyZ','KeyB','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Enter','NumpadEnter','Escape','F1']);

export function createInput(dom,{getGamepads=()=>navigator.getGamepads?.() ?? [],onGesture,onUnlock,onLost}={}) {
  const raw={keys:new Set(),pressed:new Set(),fire:false,firePressed:false,aim:false,look:[0,0],wheel:0,pad:null};
  let mode='drive',enabled=true,focused=true,drag=null,padHeld=[],padIndex=null,padId=null,latch=false,released=0;
  const live=()=>enabled && focused && !document.hidden;
  const stale=new Set();
  const off=[];
  const on=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);off.push(()=>target.removeEventListener(type,fn,opts));};
  const typing=t=>t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || '');
  const locked=()=>document.pointerLockElement===dom;
  function clear() {
    raw.keys.clear();raw.pressed.clear();raw.fire=raw.aim=raw.firePressed=false;raw.look[0]=raw.look[1]=0;raw.wheel=0;drag=null;raw.pad=null;
  }
  on(window,'keydown',e=>{
    if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey || !PLAY.has(e.code)) return;
    if (!live()) return;
    e.preventDefault();
    if (e.repeat) return;
    onGesture?.();
    raw.pressed.add(e.code);
    raw.keys.add(e.code);
  });
  on(window,'keyup',e=>raw.keys.delete(e.code));
  function suspend() {clear();latch=true;}
  on(window,'blur',()=>{focused=false;suspend();});
  on(window,'focus',()=>{focused=true;});
  on(document,'visibilitychange',()=>{if (document.hidden) suspend();});
  // The browser keeps Escape for itself while the pointer is locked: losing the lock is the request to pause.
  let wasLocked=false;
  on(document,'pointerlockchange',()=>{
    const now=locked();
    if (wasLocked && !now && enabled && mode==='walk' && performance.now()-released>300 && document.hasFocus()) onUnlock?.();
    wasLocked=now;
  });
  const unlock=()=>{if (locked()) {released=performance.now();document.exitPointerLock?.();}};
  on(dom,'contextmenu',e=>e.preventDefault());
  on(dom,'pointerdown',e=>{
    onGesture?.();
    if (!live()) return;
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
    if (!live()) return;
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
  // Pointer events only report the first button down and last one up.
  // Mouse events also report the second button while the other stays held.
  on(dom,'mousedown',e=>{
    if (!live() || mode!=='walk' || !locked() || (e.buttons&3)!==3) return;
    if (e.button===0) raw.fire=raw.firePressed=true;
    if (e.button===2) raw.aim=true;
  });
  on(dom,'mouseup',e=>{
    if (e.button===0) raw.fire=false;
    if (e.button===2) raw.aim=false;
  });
  on(dom,'wheel',e=>{if (live()) {e.preventDefault();raw.wheel+=e.deltaY;}},{passive:false});
  function lost() {
    if (padIndex===null) return;
    padIndex=padId=null;padHeld=[];stale.clear();suspend();
    useKeys();onLost?.();
  }
  on(window,'gamepaddisconnected',e=>{if (e.gamepad.index===padIndex) lost();});
  return {
    raw,
    get locked() {return locked();},
    setMode(value) {
      if (mode!==value) {
        if (raw.pad) rememberHeld(raw.pad,stale);
        clear();
      }
      mode=value;
      raw.fire=raw.aim=raw.firePressed=false;
      if (value!=='walk') unlock();
    },
    setEnabled(value) {
      if (value!==enabled) suspend();
      enabled=value;
      if (!value) unlock();
    },
    /** After a menu: the mouse steers again without a click. Needs a recent gesture; harmless without one. */
    relock() {if (mode==='walk' && !locked()) try {dom.requestPointerLock?.()?.catch?.(()=>{});} catch {}},
    releasePointer:unlock,
    /** Sample once per frame; clears the per-frame edges. */
    poll(targeting=false) {
      raw.pad=null;
      if (!live()) return mapInput(raw,mode,targeting);
      let pad;
      try {
        pad=pickPad(getGamepads(),padIndex);
      } catch { /* Browser suspended controller access. */ }
      if (pad) {
        if (padIndex!==pad.index || padId!==pad.id) {
          if (padIndex!==null) latch=true;
          padHeld=[];stale.clear();padIndex=pad.index;padId=pad.id;
        }
        const sample=readPad(pad,padHeld);
        padHeld=sample.held;
        if (latch) {rememberHeld(sample,stale);latch=false;}
        raw.pad=unlatch(sample,stale);
        if (raw.pad.active) {onGesture?.();usePad(pad.id,pad.mapping);}
      } else lost();
      const result=mapInput(raw,mode,targeting);
      raw.pressed.clear();raw.firePressed=false;raw.look[0]=raw.look[1]=0;raw.wheel=0;
      return result;
    },
    dispose() {clear();off.forEach(f=>f());},
  };
}
