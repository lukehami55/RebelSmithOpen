// The long blank walls of warehouses and works, as they are painted and pierced: tilt-up panels under bands of colour with a row of high
// windows and downpipes, ribbed sheds with a masonry foot and a trim colour. One scheme for a building, from its own seed, near and far.
import {wallQuad} from './flat.js';
import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix,luminance} from './style.js';

const PAINTS=['#2f5f93','#a23b2e','#c9962b','#3f6b4d','#4b5560','#7a4a35','#2f7f86','#8b8f92'].map(rgb),PANEL=7.6;
const WORKS=['#c9b47a','#c4bba6','#8a6455','#8b928a','#a7a197','#b3a48e'].map(rgb),HEADS=['#6f3228','#4b5355','#7b5a45','#3f5a50'].map(rgb);
/** The paint scheme of a shed: {kind, foot, band, pale}. kind: 'bands' | 'blocks' | 'works' | 'plain' | 'ribbed' */
export function shedScheme(p,{code,colour}=p.finish) {
  const k=((p.seed ?? 0)*7+3)%10,year=p.f?.year || p.built?.year || 1980,A=p.f?.area ?? 0,pale=luminance(colour)>.28?colour:mix(colour,[.62,.6,.55],.55);
  const paint=PAINTS[(p.seed ?? 0)%PAINTS.length];
  if (code===WALL.metal) return {kind:'ribbed',foot:k<4?rgb('#8d877c'):null,paint:mix(paint,colour,.25),wall:colour};
  if (year>=1996 && A>2600 && k<7) return {kind:'blocks',paint:mix(paint,[.4,.4,.4],.35),wall:mix(pale,[.72,.72,.7],.5),dark:rgb(k%2?'#6f757a':'#8c8578')};
  // Before the tilt-up: block or brick under paint, a row of steel windows beneath the roof all round.
  if (year<1966 && k<8) return {kind:'works',wall:WORKS[(p.seed ?? 0)%WORKS.length],paint:HEADS[k%HEADS.length],foot:null};
  if (k<9) return {kind:'bands',paint,second:k%3===0?PAINTS[(p.seed+3)%PAINTS.length]:null,wall:pale,foot:scale(pale,.72)};
  return {kind:'plain',wall:colour,foot:scale(colour,.78),paint:scale(colour,.55)};
}

const worksHead=H=>Math.max(2.9,H-Math.max(1.35,Math.min(2.6,H*.28)));
/** How high over the floor a name may reach on such a wall: under the bands of colour. */
export const nameTop=(q,H)=>q.kind==='works'?worksHead(H)-.15:q.kind==='bands' && H>4.4?H-Math.min(1.5,H*.16)*1.75-(q.second && H>6?.85:.15):q.kind==='blocks' && H>5.5?H-1.9:H-.5;
/** The painted fields of a wall len long and H high: [{a,b (along), lo,hi (up), colour, foot}]. The far shell draws the same ones. */
export function shedFields(q,len,H,seed) {
  const out=[],put=(a,b,lo,hi,colour,foot=false)=>{if (hi-lo>.01) out.push({a,b,lo,hi,colour,foot});};
  if (q.kind==='ribbed') {
    const foot=q.foot && H>4?1.15:0;
    if (foot) put(0,len,0,foot,q.foot,true);
    put(0,len,foot,H,q.wall);
  } else if (q.kind==='blocks' && H>5.5 && len>16) {
    // Every few panels one stands out in a darker paint from the ground to the parapet; a line of colour ties the others.
    const n=Math.max(2,Math.round(len/PANEL)),w=len/n,dark=i=>i===0 || i===n-1 || n>6 && (i+seed)%5===0;
    let a=0;
    for (let i=1;i<=n;i++) if (i===n || dark(i)!==dark(a)) {
      const l=a*w,r=i*w;
      if (dark(a)) put(l,r,0,H,q.dark);
      else {put(l,r,0,1.1,scale(q.wall,.62));put(l,r,1.1,H-1.75,q.wall);put(l,r,H-1.75,H-1.3,q.paint);put(l,r,H-1.3,H,q.wall);}
      a=i;
    }
  } else if (q.kind==='works' && H>3.8) {const head=worksHead(H);put(0,len,0,head,q.wall);put(0,len,head,H,q.paint);
  } else if (q.kind==='bands' && H>4.4) {
    const deep=Math.min(1.5,H*.16),t=H-deep*.75,foot=Math.min(1.25,H*.2),m=t-deep-.3;
    put(0,len,0,foot,q.foot);
    if (q.second && H>6) {put(0,len,foot,m-.42,q.wall);put(0,len,m-.42,m,q.second);put(0,len,m,t-deep,q.wall);} else put(0,len,foot,t-deep,q.wall);
    put(0,len,t-deep,t,q.paint);put(0,len,t,H,q.wall);
  } else {const foot=Math.min(2.4,H*.3);put(0,len,0,foot,q.foot ?? scale(q.wall,.8));put(0,len,foot,H,q.wall);}
  return out;
}

/** The painted wall between s0 and s1 with its trims, downpipes and high windows. o: {y0,y1 (top),code,seed,scheme,high (windows)} */
export function shedWall(sink,e,s0,s1,{y0,y1,code,seed,scheme:q,high=true,clear=null}) {
  const H=y1-y0,len=s1-s0,T=sink.buf('bldgTrim','all',false),fields=shedFields(q,len,H,seed);
  for (const f of fields) wallQuad(sink,e,s0+f.a,s0+f.b,y0+f.lo,y0+f.hi,f.foot?WALL.block:code,f.colour,seed,{top:y1,floor:y0});
  if (q.kind==='ribbed') {
    // Corner trims and the eave in the owner's colour.
    const foot=y0+(fields[0].foot?fields[0].hi:0);
    if (len>5) for (const [a,b] of [[s0,s0+.24],[s1-.24,s1]]) box(T,e.F,a,b,foot,y1-.05,0,.05,q.paint,[FINISH.metal,0],'bud');
    box(T,e.F,s0,s1,y1-.42,y1-.02,0,.06,q.paint,[FINISH.metal,0],'bd');
  }
  if (q.kind==='works' && H>3.8) {
    const lo=worksHead(H),h=H-lo-.65,n=Math.max(1,Math.round(len/4.4)),w=len/n;
    if (h>.55 && len>3) for (let i=0;i<n;i++) if ((i*5+seed)%7) pane(sink,e.F,s0+w*(i+.5),y0+lo+.2,w-.7,h,OPEN.punched,[.13,.13,.13],seed+i&255,.1);
    box(T,e.F,s0,s1,y0+lo-.06,y0+lo+.08,0,.05,scale(q.paint,.8),[FINISH.concrete,0],'bd');
    return;
  }
  // A wall that carries the name keeps clear of pipes and glass.
  if (len<9 || !high) return;
  // A downpipe at every other panel joint, from a scupper at the roof.
  const N=sink.near('bldgTrim',FADE.trim),n=Math.max(1,Math.round(len/(PANEL*2)));
  if (q.kind!=='ribbed') for (let i=1;i<n;i++) {const s=s0+len*i/n;box(N,e.F,s-.07,s+.07,y0+.1,y1-.75,0,.13,scale(q.wall,.82),[FINISH.metal,FADE.trim],'bud');box(N,e.F,s-.2,s+.2,y1-.8,y1-.45,0,.2,scale(q.wall,.7),[FINISH.metal,FADE.trim],'b');}
  // High windows, over every door and clear of the office's own.
  if (H<7.4) return;
  const m=Math.min(14,Math.max(1,Math.round(len/PANEL))),y=y0+Math.min(H-2.9,Math.max(4.4,H*.55));
  for (let i=0;i<m;i++) {
    const s=s0+len*(i+.5)/m;
    if (m>2 && (i*3+seed)%4===0 || clear && s>clear[0]-1.4 && s<clear[1]+1.4) continue;
    pane(sink,e.F,s,y,Math.min(2.3,len/m-1.6),.95,OPEN.punched,[.16,.16,.16],seed+i&255,.12);
  }
}
