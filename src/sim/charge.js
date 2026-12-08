// Playing on a computer without the launcher's camera, only when the page is opened with ?click: hold the button (or Space) to
// charge, release to let go. Drag up or down while holding for a higher or a flatter one. Aim stays on the arrows. What it makes
// is an ordinary tracker message, so the game takes it exactly as it takes a real throw.
import {el} from './dom.js';

/** Seconds from nothing to full. */
const FILL=1.3;
/** Share of the ordinary throw at no charge and at full. Power goes as the charge to the 1.5: a tap barely lets go of it, about nine
 *  tenths of the way is the ordinary one, a full charge a fifth more. */
const LEAST=.04,MOST=1.2,CURVE=1.5;
/** Pixels of drag for the highest or lowest line, and those lines' angles: dragging sets the angle it leaves at, from a little
 *  under level to steeply up (high enough to clear a house), whatever the ordinary throw's own angle. */
const DRAG=140,LOWEST=-6*Math.PI/180,HIGHEST=45*Math.PI/180;
/** The angle it leaves at, for a lean -1..1 from an ordinary angle a0 (no lean). Pure. */
export const angleOf=(a0,tilt)=>tilt>=0?a0+(HIGHEST-a0)*tilt:a0+(a0-LOWEST)*tilt;

/** Is the page asking for it? */
export const clicking=params=>params.has('click');

/** A tracker message like sample, at power 0..1 and tilt -1..1 (up: higher). Pure. */
export function chargedShot(sample,power,tilt=0) {
  const k=LEAST+(MOST-LEAST)*Math.max(0,Math.min(1,power))**CURVE,t=Math.max(-1,Math.min(1,tilt));
  const [side,up,forward]=sample.motion,flat=Math.hypot(side,forward),v=Math.hypot(side,up,forward)*k,a=angleOf(Math.atan2(up,flat),t),across=Math.cos(a)*v/flat;
  const motion=[side*across,Math.sin(a)*v,forward*across];
  return {...sample,motion,speed:v};
}

/** word: 'throw' or 'shot'. onShot(message). Returns {node, enable(on)}. */
export function createCharge({sample,word,onShot}) {
  const fill=el('i',{className:'charge-fill'}),label=el('span',{textContent:`Hold to ${word}`}),lean=el('small',{className:'charge-lean'});
  const node=el('button',{type:'button',className:'key wide charge',title:`Hold to charge, release to ${word}. Drag up or down while holding for a higher or flatter one. Space works too.`},fill,label,lean);
  let held=null,frame=0;
  // Held from when the key or button really went down to when it really came up (the events' own times): a busy frame that handles
  // the release late does not make a tap stronger.
  const power=(at=performance.now())=>Math.max(0,Math.min(1,(at-held.t)/1000/FILL));
  const when=event=>event?.timeStamp>0 && event.timeStamp<=performance.now()+1?event.timeStamp:performance.now();
  function draw() {
    if (!held) return;
    const p=power();
    fill.style.transform=`scaleX(${p.toFixed(3)})`;
    label.textContent=`${Math.round(p*100)}%`;
    // The angle it will leave at, once it is leaned off the ordinary one.
    const deg=Math.round(angleOf(Math.atan2(sample.motion[1],Math.hypot(sample.motion[0],sample.motion[2])),held.tilt)*180/Math.PI);
    lean.textContent=Math.abs(held.tilt)>.08?`${deg}° ${deg>=0?'up':'down'}`:'';
    frame=requestAnimationFrame(draw);
  }
  function begin(y,at=performance.now()) {
    if (held || node.disabled || node.offsetParent===null) return false;
    held={t:at,y,tilt:0};
    node.classList.add('held');
    draw();
    return true;
  }
  function end(fire,at=performance.now()) {
    if (!held) return;
    const p=power(at),tilt=held.tilt;
    held=null;cancelAnimationFrame(frame);
    node.classList.remove('held');
    fill.style.transform='scaleX(0)';label.textContent=`Hold to ${word}`;lean.textContent='';
    if (fire) onShot(chargedShot(sample,p,tilt));
  }
  node.addEventListener('pointerdown',event=>{if (begin(event.clientY,when(event))) node.setPointerCapture?.(event.pointerId);});
  node.addEventListener('pointermove',event=>{if (held && held.y!==null) held.tilt=Math.max(-1,Math.min(1,(held.y-event.clientY)/DRAG));});
  node.addEventListener('pointerup',event=>end(true,when(event)));
  node.addEventListener('pointercancel',()=>end(false));
  node.addEventListener('click',event=>event.preventDefault());
  addEventListener('keydown',event=>{
    if (event.code!=='Space' || event.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (begin(null,when(event))) event.preventDefault();
  });
  addEventListener('keyup',event=>{if (event.code==='Space' && held) {event.preventDefault();end(true,when(event));}});
  addEventListener('blur',()=>end(false));
  return {node,enable(on) {node.disabled=!on;if (!on) end(false);}};
}
