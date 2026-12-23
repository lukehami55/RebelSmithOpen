// The hour as a strip of sky (drag or step it; the world behind follows), and the season as four to pick from.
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
const USUAL=SEASONS.map(([,p])=>p);
/** Spring and autumn come weeks apart from north to south: each button goes to the day they are at their best here.
 *  year(phase) -> {autumn,bloom,leaf} (render/season-climate.js). Where a season hardly shows, its usual date stands. */
export function setSeasonDays(year) {
  const best=(a,b,score,least)=>{let at=null,most=least;for (let d=a;d<=b;d++) {const v=score(year(d/365));if (v>most) {most=v;at=d/365;}}return at;};
  SEASONS[1][1]=best(60,165,s=>s.bloom*(.6+.4*s.leaf),.2) ?? USUAL[1];
  SEASONS[3][1]=best(262,342,s=>s.autumn*(.35+.65*s.leaf),.25) ?? USUAL[3];
  return SEASONS;
}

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

/** The year: a season picked, not dragged. get() the phase, 0..1; onPick(phase); pending() while the picked season's shaders are being
 *  made (the world keeps the old one until they are, then changes in one step). */
export function createSeasonControl({get,onPick,pending=()=>false}) {
  const out=el('output',{}),note=el('p',{className:'status',role:'status'});
  const paint=p=>{
    const w=seasonWords(p),t=`${w.name} · ${w.month} ${w.day}`,wait=pending();
    if (out.textContent!==t) out.textContent=t;
    for (const [i,b] of [...chips.children].entries()) b.setAttribute('aria-pressed',String(Math.abs(SEASONS[i][1]-p)<.012));
    const say=wait?'Loading season…':'';
    if (note.textContent!==say) note.textContent=say;
  };
  const chips=el('div',{className:'chips four',role:'group','aria-label':'Season'},...SEASONS.map((season,i)=>el('button',{type:'button',textContent:season[0],onclick() {onPick(SEASONS[i][1]);paint(get());}})));
  paint(get());
  return {root:el('section',{className:'time'},el('div',{className:'time-head'},el('h2',{textContent:'Season'}),out),chips,note),
    sync() {paint(get());}};
}
