// Playing on a computer without the launcher's camera: point at the fire, hold the button (or Space) to draw back, let go to throw.
// What it makes is an ordinary tracker message, so the game takes it exactly as it takes a real throw.
import {el} from '../dom.js';
import {clamp} from '../../game/core/math.js';

/** Seconds from nothing to a full throw, and the speeds of those. */
const FILL=1.05,SOFT=4,HARD=17;
/** The message for a throw at a point of the picture (0..1, y up) with power 0..1. Pure. */
export function pointedShot(x,y,power) {
  const speed=SOFT+(HARD-SOFT)*clamp(power,0,1);
  return {type:'shot',x,y,speed,motion:[(x-.5)*speed*.3,speed*.12,speed*.96],depth:3.35,height:.4+y*2,contactX:(x-.5)*3.6};
}

export function createPointer({canvas,onShot}) {
  const ring=el('i'),node=el('div',{className:'fire-aim',hidden:true},ring);
  let on=false,held=0,frame=0,x=.5,y=.6;
  const place=e=>{x=clamp(e.clientX/innerWidth,0,1);y=clamp(1-e.clientY/innerHeight,0,1);node.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;};
  const power=()=>clamp((performance.now()-held)/1000/FILL,0,1);
  function draw() {if (!held) return;ring.style.setProperty('--k',power().toFixed(3));frame=requestAnimationFrame(draw);}
  function begin() {if (!on || held) return;held=performance.now();node.classList.add('held');draw();}
  function end(fire) {
    if (!held) return;
    const p=power();
    held=0;cancelAnimationFrame(frame);node.classList.remove('held');ring.style.setProperty('--k','0');
    if (fire && on) onShot(pointedShot(x,y,p));
  }
  canvas.addEventListener('pointermove',place);
  canvas.addEventListener('pointerdown',e=>{if (e.button) return;place(e);canvas.setPointerCapture?.(e.pointerId);begin();});
  canvas.addEventListener('pointerup',e=>{place(e);end(true);});
  canvas.addEventListener('pointercancel',()=>end(false));
  addEventListener('keydown',e=>{if (e.code!=='Space' || !on || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) return;e.preventDefault();if (!e.repeat) begin();});
  addEventListener('keyup',e=>{if (e.code==='Space' && held) {e.preventDefault();end(true);}});
  addEventListener('blur',()=>end(false));
  return {node,enable(v) {on=v;node.hidden=!v;canvas.style.cursor=v?'none':'';if (!v) end(false);}};
}
