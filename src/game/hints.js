// The one line at the top that teaches the controls. A control is named until it has been used once, on any day; what a player leaves
// alone gives way to the next line after a while and comes round again. Plain logic: the HUD draws what line() returns.
import {device} from '../ui/device.js';

const KEY='rebelsmith-controls-v2',HOLD=14,REST=1.2; // seconds a line stands before the next one's turn, and between two
const some=(...v)=>v.some(q=>Math.abs(q ?? 0)>.15),turned=i=>some(i.stickX,i.stickY) || Math.abs(i.lookX ?? 0)+Math.abs(i.lookY ?? 0)>1;

/** [id, line, was it used in this input?]. Order is the order of teaching. */
const LESSONS={
  drive:[
    ['throttle','{throttle} Accelerate · {brake} Brake · {steer} Steer',i=>i.throttle>.1],
    ['view','{view} Change the view',i=>i.view],
    ['map','{map} Map',i=>i.map],
    ['leave','{enter} Get out of the car',i=>i.enter],
    ['cycle','{cycle} Car, on foot or drone',i=>i.mode || i.cycle],
    ['pause','{pause} Pause and settings',()=>false],
  ],
  walk:[
    ['move','{move} Walk · {boost} Sprint',i=>some(i.moveX,i.moveY)],
    ['look-walk',(pad,locked)=>pad?'{look} Look around':locked?'{look} Move to look around':'{pin} Click, then move the mouse to look around',(i,locked)=>turned(i) && (locked || i.gamepad)],
    ['map','{map} Map',i=>i.map],
    ['cycle','{cycle} Car, on foot or drone',i=>i.mode || i.cycle],
    ['pause','{pause} Pause and settings',()=>false],
  ],
  fly:[
    ['move-fly','{move} Fly · {boost} Fast',i=>some(i.moveX,i.moveY)],
    ['look-fly',pad=>pad?'{look} Look and turn':'{pan} Drag the mouse to look and turn',turned],
    ['rise','{rise} Rise · {descend} Descend',i=>some(i.rise)],
    ['view-fly','{view} Clean view on or off',i=>i.view],
    ['map','{map} Map',i=>i.map],
    ['cycle','{cycle} Car, on foot or drone',i=>i.mode || i.cycle],
    ['pause','{pause} Pause and settings',()=>false],
  ],
};
// What a match on foot does not offer.
const FREE=new Set(['cycle','leave']);

export function createHints(storage=null) {
  const known=new Set();
  try {for (const id of JSON.parse(storage?.getItem(KEY) || '[]')) known.add(id);} catch { /* No storage: they are kept for this visit. */ }
  let mode='',at=null,held=0,rest=0;
  function learn(id) {
    if (known.has(id)) return;
    known.add(id);
    try {storage?.setItem(KEY,JSON.stringify([...known]));} catch { /* Private window. */ }
    if (at===id) {at=null;rest=REST;}
  }
  return {
    known,learn,
    /** What the player did this frame. locked: the mouse steers the view. */
    used(i,now,locked=false) {for (const [id,,did] of LESSONS[now] ?? []) if (!known.has(id) && did(i,locked)) learn(id);},
    /** The line to show, or ''. seen: it is on screen, so its time runs. */
    line(now,dt,{seen=true,locked=false,match=false}={}) {
      if (now!==mode) {mode=now;at=null;held=rest=0;}
      if (rest>0) {rest-=dt;return '';}
      const open=(LESSONS[mode] ?? []).filter(([id])=>!known.has(id) && !(match && FREE.has(id)));
      if (!open.length) return '';
      if (seen) held+=dt;
      let k=open.findIndex(([id])=>id===at);
      if (k<0 || held>HOLD) {k=(k+1)%open.length;at=open[k][0];held=0;}
      const text=open[k][1];
      return typeof text==='function'?text(device.kind==='pad',locked):text;
    },
  };
}
