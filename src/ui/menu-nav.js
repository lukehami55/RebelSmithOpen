// Moves focus through a menu with a pad or the arrow keys, by where things are on the screen.
import {pickPad,usePad,device} from './device.js';
import {readPad,unlatch} from '../game/input.js';

const CAN='button,input,select,a[href],[tabindex="0"]';
const shown=e=>{const r=e.getBoundingClientRect();return r.width>0 && r.height>0 && !e.disabled && getComputedStyle(e).visibility!=='hidden';};

/** root(): the element in charge now, or null. onBack(), onMenu(): B and the Menu button. onSide(dir): the bumpers. */
export function createMenuNav({root,onBack,onMenu,onSide=null,getGamepads=()=>navigator.getGamepads?.() ?? []}) {
  const stale=new Set();
  let held=[],index=null,fresh=true,hold=null,holdAt=0,lost=false;
  const list=()=>[...(root()?.querySelectorAll(CAN) ?? [])].filter(e=>!e.closest('[hidden],[inert],.map') && shown(e));
  function focus(e) {
    if (!e) return;
    e.focus({preventScroll:true});
    e.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  /** Nearest thing in a direction; straight ahead beats sideways. */
  function step(dx,dy) {
    const all=list(),now=all.includes(document.activeElement)?document.activeElement:null;
    if (!now) {focus(all.find(e=>e.matches('.primary,[data-first]')) ?? all[0]);return;}
    const a=now.getBoundingClientRect(),ax=(a.left+a.right)/2,ay=(a.top+a.bottom)/2;
    let best=null;
    for (const e of all) {
      if (e===now) continue;
      const b=e.getBoundingClientRect();
      // Gaps between the edges, so wide rows and small buttons compare fairly.
      const gx=Math.max(b.left-a.right,a.left-b.right,0),gy=Math.max(b.top-a.bottom,a.top-b.bottom,0);
      const ahead=dx?((b.left+b.right)/2-ax)*dx:((b.top+b.bottom)/2-ay)*dy;
      if (ahead<=2 || (dx?gx:gy)<=0 && (dx?gy:gx)>0) continue;
      const score=(dx?gx:gy)+(dx?gy:gx)*3+Math.abs(dx?(b.top+b.bottom)/2-ay:(b.left+b.right)/2-ax)*.12;
      if (!best || score<best.score) best={e,score};
    }
    if (best) focus(best.e);
    else if (dy) focus(dy>0?all[0]:all[all.length-1]);
  }
  function move(dx,dy) {
    const e=document.activeElement;
    if (dx && e?.type==='range' && root()?.contains(e)) {
      const d=Number(e.dataset.jump || e.step) || 1,v=Math.max(Number(e.min),Math.min(Number(e.max),Number(e.value)+dx*d));
      if (v!==Number(e.value)) {e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}
      return;
    }
    step(dx,dy);
  }
  const onKey=event=>{
    if (!root()) return;
    const t=event.target,typing=t?.tagName==='INPUT' && t.type!=='range';
    if (event.key==='Tab') { // stays inside
      const all=list(),i=all.indexOf(document.activeElement),n=i+(event.shiftKey?-1:1);
      event.preventDefault();
      focus(all[(n+all.length)%all.length]);
      return;
    }
    const arrow={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
    if (!arrow || event.defaultPrevented || typing && (arrow[0] || t.getAttribute('aria-expanded')==='true') || t?.tagName==='SELECT' && arrow[1]) return;
    if (t?.type==='range' && arrow[0]) return; // the slider's own step
    event.preventDefault();
    move(...arrow);
  };
  addEventListener('keydown',onKey);
  return {
    focusFirst() {const all=list();focus(all.find(e=>e.matches('[data-first]')) ?? all[0]);},
    /** Control came to the menu: buttons already down do not count. */
    reset() {fresh=true;hold=null;},
    move,
    /** Each frame while a menu is up. */
    update(now) {
      if (!root()) {fresh=true;return;}
      let pad=null;
      try {pad=pickPad(getGamepads(),index);} catch {/* not allowed here */}
      if (!pad) {if (index!==null) lost=true;index=null;return;}
      if (pad.index!==index) {held=[];index=pad.index;fresh=true;}
      const sample=readPad(pad,held);
      held=sample.held;
      if (fresh) {fresh=false;stale.clear();held.forEach((v,i)=>v && stale.add(i));}
      const s=unlatch(sample,stale);
      if (s.active) usePad(pad.id,pad.mapping);
      const dx=(s.held[15] || s.lx>.55?1:0)-(s.held[14] || s.lx<-.55?1:0),dy=(s.held[13] || s.ly>.55?1:0)-(s.held[12] || s.ly<-.55?1:0);
      const dir=dy?[0,dy]:dx?[dx,0]:null,key=dir?dir.join():null;
      if (key!==hold) {hold=key;holdAt=now+380;if (dir) move(...dir);}
      else if (dir && now>holdAt) {holdAt=now+(document.activeElement?.type==='range'?55:110);move(...dir);}
      if (Math.abs(s.ry)>.3) document.activeElement?.closest('.scroll')?.scrollBy(0,s.ry*18);
      if (s.edge(0)) {
        const e=document.activeElement;
        if (root().contains(e) && e.matches(CAN)) {if (e.dataset.osk!==undefined) e.dispatchEvent(new CustomEvent('padopen',{bubbles:true}));else e.click();} else step(0,1);
      }
      if (s.edge(1)) onBack();
      if (s.edge(9)) onMenu();
      if (s.edge(2)) root().querySelector('[data-x]:not([hidden])')?.click();
      if (onSide && (s.edge(4) || s.edge(5))) onSide(s.edge(5)?1:-1);
    },
    get device() {return device.kind;},
    get lost() {return lost;},
  };
}
