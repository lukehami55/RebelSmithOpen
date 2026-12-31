// What a setup is drawn with: the plate, the rule that climbs to the way out, the dark round the panel, the sounds. The numbers are those of
// RebelSmith's own setup screens (docs/SETUP-LOOK.md), in a picture of 1440 by 810.
import {loadSettings} from '../settings.js';
import {el} from './dom.js';

export const WIDTH=670;
const svg=(w,h,className,body)=>`<svg class="${className}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const fade=(id,from,to)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

/** A shape whose corners are cut: wide at the top left and the bottom right, less at the others. */
function shape(x,y,w,h,cut) {
  const a=Math.min(cut,.2*w),b=Math.min(cut,.26*h),r=x+w,l=y+h;
  return [[x+a,y],[r-.45*a,y],[r,y+.45*b],[r,l-b],[r-a,l],[x+.45*a,l],[x,l-.45*b],[x,y+b]].map(p=>p.map(v=>+v.toFixed(2)).join()).join(' ');
}
function plate(h) {
  const cut=Math.max(15,Math.min(26,h*.06)),at=(i,c,fill)=>`<polygon points="${shape(i,i,WIDTH-2*i,h-2*i,c)}" fill="${fill}"/>`;
  return `<defs>${fade('rs-a','#9cadb8','#677682')}${fade('rs-b','#677682','#313c44')}${fade('rs-c','#1e262b','#0d1114')}
    <linearGradient id="rs-s" x2="0" y2="1"><stop stop-color="#040709" stop-opacity=".54"/><stop offset="1" stop-opacity=".69"/></linearGradient></defs>
    <g transform="translate(0 5)">${at(0,cut,'url(#rs-s)')}</g>${at(0,cut,'url(#rs-a)')}${at(1.2,cut-1,'url(#rs-b)')}${at(3,cut-2,'url(#rs-c)')}`;
}
/** The rule, its glow, and the light that crosses it now and then: nine strokes that narrow to the hot spot, each with its bloom. */
function rule() {
  const path='M26 92H548L594 3H657',length=522+Math.hypot(46,89)+63;
  const line=(width,color,extra='')=>`<path d="${path}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const runs=[];
  const run=(back,front,width,color)=>runs.push(line(width,color,`class="rs-light" stroke-dasharray="${(back+front).toFixed(1)} 3000" style="--from:${(48+back).toFixed(1)};--to:${(back-length-132).toFixed(1)}"`));
  for (let i=0;i<9;i++) {
    const t=i/8,r=1-t;
    run(6+126*r*r,4+44*r*r,2.6,`rgb(255 255 255 / ${(.06+.36*t*t).toFixed(3)})`);
    run(2+50*r,2+23*r,3+36*t*r,`rgb(139 247 24 / ${(.025+.07*t).toFixed(3)})`);
  }
  return `<g fill="none">${line(8,'rgb(94 226 2 / .08)')}${line(4.5,'rgb(94 226 2 / .22)')}${line(2.4,'#9af11e')}${runs.join('')}</g>`;
}
/** Behind a panel of this height. */
export const panelArt=height=>el('div',{className:'rs-plate',innerHTML:svg(WIDTH,height,'',plate(height)+rule())});

/** The dark side the panel stands on and the light rim round what is on the left: two sheets twice the picture's size. */
export function shade() {
  const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);},W=512,H=288;
  const sheet=(className,alpha)=>{
    const c=el('canvas',{className,width:W,height:H,'aria-hidden':'true'}),ctx=c.getContext('2d'),image=ctx.createImageData(W,H);
    for (let y=0,i=0;y<H;y++) for (let x=0;x<W;x++,i+=4) image.data.set([13,17,20,Math.round(255*alpha((x+.5)*2/W-.5,(y+.5)*2/H-.5))],i);
    ctx.putImageData(image,0,0);
    return c;
  };
  return [sheet('setup-rim',(u,v)=>.34*smooth((((u-.248)/.285)**2+((v-.49)/.59)**2-.21)/1.12)),sheet('setup-dark',u=>smooth((u*1280-464)/306))];
}

let audio=null;
const clips={};
/** 'tap' for a choice, 'open' for Play, 'back' for the way out. The first touch wakes the sound, so nothing waits for it. */
export function sound(name) {
  if (typeof AudioContext==='undefined' || loadSettings(new URLSearchParams(location.search)).sound==='off') return;
  audio ??= new AudioContext();
  audio.resume().catch(()=>{});
  const clip=clips[name] ??= fetch(`${import.meta.env.BASE_URL}assets/setup/${name}.wav`).then(r=>{if (!r.ok) throw new Error(r.status);return r.arrayBuffer();}).then(b=>audio.decodeAudioData(b));
  clip.then(buffer=>{
    const source=audio.createBufferSource(),level=audio.createGain();
    source.buffer=buffer;level.gain.value=.46;
    source.connect(level).connect(audio.destination);source.start();
  }).catch(error=>console.warn('setup sound',name,error));
}
