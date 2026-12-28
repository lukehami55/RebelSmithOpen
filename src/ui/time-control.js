// The hour as a strip of sky (drag or step it; the world behind follows), the season as four to pick from and the weather as six.
import {el} from './dom.js';
import {clock} from './dom.js';
import {seasonBest,seasonWords} from '../render/season.js';
import {WEATHERS} from '../render/weather-kinds.js';

// Named hours by where the sun is (degrees up, climbing or sinking), so dusk is dusk in December too; the rest by the clock.
// The T key and a night game go by these; the menu has the strip alone.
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
const SEASONS=[['Winter',.06],['Spring',.35],['Summer',.54],['Autumn',.775]];
/** The four to pick from. Spring and autumn are the days this place flowers and turns, weeks apart from north to south. */
export const getSeasons=()=>SEASONS.map(([name,p])=>[name,seasonBest()[name.toLowerCase()] ?? p]);

/** Where the strip is to be dark, dusky and light: the sun's own day here, as a gradient. sun(hour) -> degrees up. */
export function skyStrip(sun) {
  const tones=[[-90,'#0a1026'],[-12,'#121a3c'],[-6,'#3a2f5c'],[-1,'#b3623f'],[4,'#e8b27a'],[12,'#7db5ea'],[35,'#a9d3f7'],[90,'#b4daf9']],rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const stops=[];
  for (let h=0;h<=24;h+=.5) {
    const e=sun(h),i=Math.max(1,tones.findIndex(([at])=>at>=e)),[a,from]=tones[i-1],[b,to]=tones[i],k=Math.max(0,Math.min(1,(e-a)/(b-a))),x=rgb(from),y=rgb(to);
    stops.push(`rgb(${x.map((v,j)=>Math.round(v+(y[j]-v)*k)).join(' ')}) ${(h/.24).toFixed(1)}%`);
  }
  return `linear-gradient(90deg,${stops.join(',')})`;
}

/** get() the hour; onDrag(h) while it moves; onDone(h) to keep it; sun(h): how high the sun stands here, for the strip's own day and night.
 *  Arrows go a quarter of an hour, Page Up and Down an hour, Home and End to midnight. */
export function createTimeControl({get,onDrag,onDone,sun=null}) {
  const out=el('output',{textContent:clock(get())}),range=el('input',{type:'range',className:'sky',min:0,max:23.99,step:.01,'aria-label':'Time of day','data-jump':'.25'});
  const ticks=el('div',{className:'hours','aria-hidden':'true'},...['12 AM','6','12 PM','6','12 AM'].map(t=>el('span',{textContent:t})));
  let strip='';
  const paint=h=>{
    const t=clock(h);
    if (out.textContent!==t) {out.textContent=t;range.setAttribute('aria-valuetext',t);}
  };
  const lay=()=>{const next=sun?skyStrip(sun):'';if (next!==strip) {strip=next;range.style.setProperty('--sky',next);}};
  range.value=get();
  range.setAttribute('aria-valuetext',clock(get()));
  range.oninput=()=>{const h=Number(range.value);onDrag(h);paint(h);};
  range.onchange=()=>onDone(Number(range.value));
  range.onkeydown=e=>{
    const by={ArrowLeft:-.25,ArrowRight:.25,PageDown:-1,PageUp:1}[e.key],to=e.key==='Home'?0:e.key==='End'?23.99:by?Math.max(0,Math.min(23.99,Math.round((Number(range.value)+by)*4)/4)):null;
    if (to===null) return;
    e.preventDefault();
    range.value=to;onDrag(to);paint(to);onDone(to);
  };
  lay();paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Time of day'}),out),range,ticks),
    /** The world's hour moved by itself. */
    sync() {const h=get();if (Math.abs(Number(range.value)-h)>.005) range.value=h;lay();paint(h);}};
}

/** The weather: six to pick from. get() the one there is; words() what it is now in small words (rain or snow, how warm); onPick(name). */
export function createWeatherControl({get,words,onPick}) {
  const out=el('output',{});
  const chips=el('div',{className:'chips',role:'group','aria-label':'Weather'},...WEATHERS.map(([key,name])=>el('button',{type:'button',textContent:name,onclick() {onPick(key);paint();}})));
  function paint() {
    const now=get(),t=words();
    if (out.textContent!==t) out.textContent=t;
    for (const [i,b] of [...chips.children].entries()) {const on=String(WEATHERS[i][0]===now);if (b.getAttribute('aria-pressed')!==on) b.setAttribute('aria-pressed',on);}
  }
  paint();
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Weather'}),out),chips),sync:paint};
}

/** The year: a season picked, not dragged. get() the phase, 0..1; onPick(phase); pending() while the picked season's shaders are being
 *  made (the world keeps the old one until they are, then changes in one step). */
export function createSeasonControl({get,onPick,pending=()=>false}) {
  const out=el('output',{}),note=el('p',{className:'status',role:'status'});
  const paint=p=>{
    const list=getSeasons();
    const w=seasonWords(p),t=`${w.name} · ${w.month} ${w.day}`,wait=pending();
    if (out.textContent!==t) out.textContent=t;
    for (const [i,b] of [...chips.children].entries()) b.setAttribute('aria-pressed',String(Math.abs(list[i][1]-p)<.012));
    const say=wait?'Loading season…':'';
    if (note.textContent!==say) note.textContent=say;
  };
  const chips=el('div',{className:'chips four',role:'group','aria-label':'Season'},...SEASONS.map(([name],i)=>el('button',{type:'button',textContent:name,onclick() {onPick(getSeasons()[i][1]);paint(get());}})));
  paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Season'}),out),chips,note),
    sync() {paint(get());}};
}
