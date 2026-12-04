// The hour as a strip of sky, and the year as a strip of seasons. Drag or step either; the world behind follows.
import {el} from './dom.js';
import {clock} from './dom.js';
import {seasonWords} from '../render/season.js';

// Named hours by where the sun is (degrees up, climbing or sinking), so dusk is dusk in December too; the rest by the clock.
const NAMED=[['Dawn',1.5,-1],['Morning',9.5],['Midday',13],['Golden hour',8,1],['Dusk',-3,1],['Night',22.5]];
let presets=[['Dawn',6.6],['Morning',9.5],['Midday',13],['Golden hour',19],['Dusk',20.15],['Night',22.5]];
/** sun(hour) -> its elevation in degrees, here and at this time of year. */
export function setPresets(sun) {
  const find=(up,way)=>{
    const noon=12.6;
    let best=null;
    for (let h=0;h<11.5;h+=.1) {const a=sun(noon+way*h),b=sun(noon+way*(h+.1));if (a>=up && b<up) {best=noon+way*(h+.1*(a-up)/Math.max(1e-6,a-b));break;}}
    return best;
  };
  presets=NAMED.map(([name,at,way],i)=>[name,way===undefined?at:Math.max(3,Math.min(22.2,find(at,way) ?? presets[i][1]))]);
  return presets;
}
export const getPresets=()=>presets;
export const SEASONS=[['Winter',.06],['Spring',.35],['Summer',.54],['Autumn',.775]];

/** get() the hour; onDrag(h) while it moves; onPreset(h) glides there; onDone(h) to keep it. */
export function createTimeControl({get,onDrag,onPreset,onDone}) {
  const out=el('output',{textContent:clock(get())}),range=el('input',{type:'range',className:'sky',min:0,max:23.99,step:.01,'aria-label':'Time of day','data-jump':'.2'});
  const paint=h=>{
    const t=clock(h);
    if (out.textContent!==t) {out.textContent=t;range.setAttribute('aria-valuetext',t);}
    for (const [i,b] of [...chips.children].entries()) {b.dataset.h=presets[i][1];b.setAttribute('aria-pressed',String(Math.abs(presets[i][1]-h)<.12));}
  };
  const chips=el('div',{className:'chips'},...presets.map(([name],i)=>el('button',{type:'button',textContent:name,onclick() {onPreset(presets[i][1]);}})));
  range.value=get();
  range.oninput=()=>{const h=Number(range.value);onDrag(h);paint(h);};
  range.onchange=()=>onDone(Number(range.value));
  paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Time of day'}),out),range,chips),
    /** The world's hour moved by itself. */
    sync() {const h=get();if (Math.abs(Number(range.value)-h)>.005) range.value=h;paint(h);}};
}

/** The same for the year. get() the phase, 0..1. */
export function createSeasonControl({get,onDrag,onPreset}) {
  const out=el('output',{}),range=el('input',{type:'range',className:'sky year',min:0,max:.9995,step:.0005,'aria-label':'Season','data-jump':'.0055'});
  const paint=p=>{
    const w=seasonWords(p),t=`${w.name} · ${w.month} ${w.day}`;
    if (out.textContent!==t) {out.textContent=t;range.setAttribute('aria-valuetext',`${w.name}, ${w.month} ${w.day}`);}
    for (const [i,b] of [...chips.children].entries()) b.setAttribute('aria-pressed',String(Math.abs(SEASONS[i][1]-p)<.012));
  };
  const chips=el('div',{className:'chips four'},...SEASONS.map(([name,p])=>el('button',{type:'button',textContent:name,onclick() {onPreset(p);}})));
  range.value=get();
  range.oninput=()=>{const p=Number(range.value);onDrag(p);paint(p);};
  paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Season'}),out),range,chips),
    sync() {const p=get();if (Math.abs(Number(range.value)-p)>.0004) range.value=p;paint(p);}};
}
