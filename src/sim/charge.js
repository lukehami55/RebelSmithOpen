// Playing on a computer without the launcher's camera, only when the page is opened with ?click: hold the button (or Space) to
// charge, release to let go. Drag up or down while holding for a higher or a flatter one. Aim stays on the arrows. What it makes
// is an ordinary tracker message, so the game takes it exactly as it takes a real throw.
import {el} from './dom.js';

/** Seconds from nothing to full. */
const FILL=1.3;
/** Share of the ordinary throw at no charge and at full: about four fifths of the way is the ordinary one. */
const LEAST=.3,MOST=1.2;
/** Pixels of drag for the highest or flattest line, and how much higher or flatter that is. */
const DRAG=120,TILT=.6;

/** Is the page asking for it? */
export const clicking=params=>params.has('click');

/** A tracker message like sample, at power 0..1 and tilt -1..1 (up: higher). Pure. */
export function chargedShot(sample,power,tilt=0) {
  const k=LEAST+(MOST-LEAST)*Math.max(0,Math.min(1,power)),t=Math.max(-1,Math.min(1,tilt));
  const [side,up,forward]=sample.motion,motion=[side*k,up*k*(1+TILT*t),forward*k];
  return {...sample,motion,speed:Math.hypot(...motion)};
}

/** word: 'throw' or 'shot'. onShot(message). Returns {node, enable(on)}. */
export function createCharge({sample,word,onShot}) {
  const fill=el('i',{className:'charge-fill'}),label=el('span',{textContent:`Hold to ${word}`}),lean=el('small',{className:'charge-lean'});
  const node=el('button',{type:'button',className:'key wide charge',title:`Hold to charge, release to ${word}. Drag up or down while holding for a higher or flatter one. Space works too.`},fill,label,lean);
  let held=null,frame=0;
  const power=()=>Math.min(1,(performance.now()-held.t)/1000/FILL);
  function draw() {
    if (!held) return;
    const p=power();
    fill.style.transform=`scaleX(${p.toFixed(3)})`;
    label.textContent=`${Math.round(p*100)}%`;
    lean.textContent=held.tilt>.15?'higher':held.tilt<-.15?'flatter':'';
    frame=requestAnimationFrame(draw);
  }
  function begin(y) {
    if (held || node.disabled || node.offsetParent===null) return false;
    held={t:performance.now(),y,tilt:0};
    node.classList.add('held');
    draw();
    return true;
  }
  function end(fire) {
    if (!held) return;
    const p=power(),tilt=held.tilt;
    held=null;cancelAnimationFrame(frame);
    node.classList.remove('held');
    fill.style.transform='scaleX(0)';label.textContent=`Hold to ${word}`;lean.textContent='';
    if (fire) onShot(chargedShot(sample,p,tilt));
  }
  node.addEventListener('pointerdown',event=>{if (begin(event.clientY)) node.setPointerCapture?.(event.pointerId);});
  node.addEventListener('pointermove',event=>{if (held && held.y!==null) held.tilt=Math.max(-1,Math.min(1,(held.y-event.clientY)/DRAG));});
  node.addEventListener('pointerup',()=>end(true));
  node.addEventListener('pointercancel',()=>end(false));
  node.addEventListener('click',event=>event.preventDefault());
  addEventListener('keydown',event=>{
    if (event.code!=='Space' || event.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (begin(null)) event.preventDefault();
  });
  addEventListener('keyup',event=>{if (event.code==='Space' && held) {event.preventDefault();end(true);}});
  addEventListener('blur',()=>end(false));
  return {node,enable(on) {node.disabled=!on;if (!on) end(false);}};
}
