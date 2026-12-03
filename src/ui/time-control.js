// The hour as a strip of sky. Drag or step it; the world behind follows.
import {el} from './dom.js';
import {clock} from './dom.js';

export const PRESETS=[['Dawn',6.6],['Morning',9.5],['Midday',13],['Golden hour',19],['Dusk',20.15],['Night',22.5]];
/** get() the hour; onDrag(h) while it moves; onPreset(h) glides there; onDone(h) to keep it. */
export function createTimeControl({get,onDrag,onPreset,onDone}) {
  const out=el('output',{textContent:clock(get())}),range=el('input',{type:'range',className:'sky',min:0,max:23.99,step:.01,'aria-label':'Time of day','data-jump':'.2'});
  const paint=h=>{
    const t=clock(h);
    if (out.textContent!==t) {out.textContent=t;range.setAttribute('aria-valuetext',t);}
    for (const b of chips.children) b.setAttribute('aria-pressed',String(Math.abs(Number(b.dataset.h)-h)<.12));
  };
  const chips=el('div',{className:'chips'},...PRESETS.map(([name,h])=>el('button',{type:'button',textContent:name,'data-h':String(h),onclick() {onPreset(h);}})));
  range.value=get();
  range.oninput=()=>{const h=Number(range.value);onDrag(h);paint(h);};
  range.onchange=()=>onDone(Number(range.value));
  paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Time of day'}),out),range,chips),
    /** The world's hour moved by itself. */
    sync() {const h=get();if (Math.abs(Number(range.value)-h)>.005) range.value=h;paint(h);}};
}
