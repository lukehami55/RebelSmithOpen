// The theatre of a street of shops, with its marquee and upright sign. A hall is one high room behind one door, so its walls are no row of shops. What a
// building is comes from its own name or its mapped use together with its size, never from a list of places; in doubt it stays the plain building it was.
import {wallQuad,copingEdge} from './flat.js';
import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {ownName,lettering,against} from './signs.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale} from './style.js';
import {drawSign,recordSign} from '../brands/pieces.js';
import {Face,band as region} from '../brands/fit.js';
import {touchesWall} from './public-wall.js';
import {isHall} from './street-wall.js';

const PAINT=[FINISH.paint,0],STONE=[FINISH.concrete,0],SIGN=[FINISH.sign,0],LAMP=[FINISH.lamp,0],WARM=[1,.82,.52];
const VENUE=/^(theatre|theater|cinema|theatre_venue|movie_theater|performing_arts_theater|auditorium|music_venue)$/;
const size=p=>{const [u0,v0,u1,v1]=p.reg.box ?? [0,0,0,0];return Math.max(u1-u0,v1-v0);};
const has=(p,test)=>p.biz?.tenants?.find(t=>test.test(t.place?.category ?? '') && t.place.confidence>=.75);

/** The name over the marquee of a building that is a theatre by name and by its size, or ''. */
export function theatreName(p) {
  const long=size(p),hall=name=>isHall(name,p.b.area,long,p.massing?.height);
  const own=hall(p.b.name)?ownName({b:p.b}).split(/\s+\/\s+/)[0]:'';
  if (own) return own;
  const t=has(p,VENUE);
  return t && hall(t.text) && p.biz.tenants.length<4?t.text:'';
}

/** The name for a marquee over one bay of a building with several shops, where this one is its theatre: by its own name and use, and with room for a hall. */
export function bayHall(p,t) {
  if (!t?.text || t.brand || !VENUE.test(t.place?.category ?? '') || !(t.place.confidence>=.75)) return '';
  return isHall(t.text,p.b.area,size(p),p.massing?.height)?t.text:'';
}

// A single lobby and marquee serve the volume of the auditorium. Keep
// its dark room closed, even where a sidewalk continues along the wall.
export function hallWall(sink,p,e,f,{floor,top,grade,open,seed}) {
  const T=sink.buf('bldgTrim'),ink=scale(f.shop,.7),header=Math.min(top-.46,floor+3.62),name=e.i===p.auditorium.edge?theatreName(p):'';
  wallQuad(sink,e,0,e.len,floor,top,f.code,f.colour,seed,{top,floor});
  copingEdge(sink,e,top,f.trim);
  if (open<1.25 || e.len<3 || p.frontUses?.[e.i]==='closed') return;
  blindBays(sink,p,e,f,{from:header+(name?1.55:.55),top});
  if (e.i!==p.auditorium.edge) {
    if (e.len>8 && !touchesWall(p,e,e.len/2-1,e.len/2+1)) {
      const s=e.len/2,y=Math.max(floor-.5,grade(s)+.04);
      pane(sink,e.F,s,y,1.65,2.28,OPEN.service,ink,seed,.13);
      box(T,e.F,s-1.04,s+1.04,y+2.36,y+2.49,0,.85,f.trim,PAINT,'b');
    }
    return;
  }
  const s=p.auditorium.s,w=Math.min(s-.28,e.len-s-.28,4.6),y=Math.max(floor-.48,grade(s)+.04);
  pane(sink,e.F,s,y,2.4,2.7,OPEN.entrance,ink,seed,.19);
  for (const dir of [-1,1]) if (w>2) pane(sink,e.F,s+dir*(w+1.28)/2,y+.3,w-1.36,2.4,OPEN.lobby,ink,seed,.19);
  if (p.entryCovers?.length || header-y<3.1) return;
  if (name) {marquee(sink,p,e,{s,w,y:header-.35,depth:Math.min(open-.3,2.9),top,name,seed});return;}
  const depth=Math.min(open-.3,2.2);
  box(T,e.F,s-w,s+w,header-.55,header,0,depth,ink,PAINT,'b');
  box(T,e.F,s-w,s+w,header,header+.11,0,depth+.06,f.trim,STONE,'bd');
  const title=ownName({b:p.b}).split(/\s+\/\s+/)[0] || p.biz?.tenants?.find(t=>/theat|cinema/.test(t.place?.category))?.text;
  if (title) {
    const q=new Face(e).place(title,[region(s-w+.12,s+w-.12,header-.52,header-.02,{o:depth+.018})],{h:.36,min:.13});
    if (q) drawSign(sink,e.F,q,{ink:[.94,.88,.68]});
  }
}

const TUBES=['#a02a24','#1f3f6a','#2a5a44','#6a2a3a','#3a3134'].map(rgb),BOARD=[.7,.67,.58];
/** The canopy over the walk with a lit board on its three faces, bulbs under it, and the upright sign that is read from down the street. */
export function marquee(sink,p,e,{s,w,y,depth,top,name,seed}) {
  const T=sink.buf('bldgTrim','all',false),colour=TUBES[seed%TUBES.length],y1=y+1.25,F=e.F;
  box(T,F,s-w,s+w,y,y1,0,depth,colour,PAINT,'b');
  // The board stands a hand's width proud of its frame; it and the row of bulbs along either edge light up in the evening.
  box(T,F,s-w+.22,s+w-.22,y+.2,y1-.2,depth,depth+.05,BOARD,SIGN,'b');
  for (const side of [-1,1]) {
    const at=s+side*w,[a,b]=side<0?[at-.05,at]:[at,at+.05];
    box(T,F,a,b,y+.2,y1-.2,.35,depth-.2,BOARD,SIGN,side<0?'r':'l');
  }
  for (const v of [y+.03,y1-.09]) box(T,F,s-w-.03,s+w+.03,v,v+.06,.1,depth+.08,WARM,LAMP,'b');
  const N=sink.near('bldgTrim',FADE.trim),n=Math.max(2,Math.round(w*1.6));
  for (let i=0;i<n;i++) for (const o of depth>1.6?[.3,.72]:[.5]) {const c=s-w+2*w*(i+.5)/n;box(N,F,c-.09,c+.09,y-.04,y,depth*o-.09,depth*o+.09,WARM,[FINISH.lamp,FADE.trim],'u');}
  const face=new Face(e),q=face.place(name,[region(s-w+.3,s+w-.3,y+.24,y1-.24,{o:depth+.065})],{h:.5,min:.16});
  if (q) drawSign(sink,F,q,{ink:[.05,.04,.04]});
  upright(sink,p,e,{s,y0:y1+.45,y1:Math.min(top+1.1,y1+8.5),name,colour});
}
function upright(sink,p,e,{s,y0,y1,name,colour}) {
  // Only its own word stands on the upright, letter under letter: "The Bijou Theatre" is BIJOU there. A long name, or a low wall, has none.
  const word=name.replace(/\b(the|theat(?:er|re)s?|cinemas?|playhouse|company|community|historic|arts|center)\b/ig,' ').trim().split(/\s+/)[0]?.toUpperCase() ?? '',n=word.length;
  if (n<3 || n>10 || y1-y0<3.4) return;
  const pitch=Math.min(.86,(y1-y0-.7)/n),k=Math.min(.6,pitch*.74),hi=y0+n*pitch+.7,T=sink.buf('bldgTrim','all',false),F=e.F,o0=.22,o1=o0+Math.max(.8,k*1.7),half=.17;
  if (k<.26) return;
  box(T,F,s-half,s+half,y0,hi,o0,o1,colour,PAINT,'');
  box(T,F,s-.045,s+.045,y0+.16,hi-.16,o1,o1+.05,WARM,LAMP,'b');   // one tube down the narrow edge, the rest of it painted metal
  for (const v of [y0+.5,hi-.5]) box(T,F,s-.05,s+.05,v-.05,v+.05,0,o0,[.05,.05,.05],[FINISH.metal,0],'fb');
  const pale=against(colour,[.94,.88,.68]);
  for (const side of [1,-1]) {
    const Q=(t,v,o)=>side>0?F(s+half+o,v,(o0+o1)/2-t):F(s-half-o,v,(o0+o1)/2+t);
    for (let i=0;i<n;i++) lettering(sink,Q,0,hi-.35-(i+1)*pitch+(pitch-k)/2,k,word[i],pale,o1-o0-.12,.02,.1);
  }
  recordSign(sink,F,s-half,s+half,y0,hi,o1,0,word,'blade');
}

/** The closed wall of a hall over its lobby, as such halls were built: piers, a course over the lobby, and blind windows on their sills between. */
function blindBays(sink,p,e,f,{from,top}) {
  const T=sink.buf('bldgTrim'),high=top-.75-from;
  if (high<2.4 || e.len<6) return;
  const n=Math.max(1,Math.round((e.len-.8)/5.2)),bay=(e.len-.8)/n,rows=Math.max(1,Math.round(high/4.3)),tall=high/rows,pier=scale(f.colour,.9),deep=scale(f.colour,.62),clear=(a,b)=>!touchesWall(p,e,a,b);
  if (clear(0,e.len)) box(T,e.F,0,e.len,from-.3,from-.05,0,.12,f.trim,STONE,'bd');
  for (let i=0;i<=n;i++) {const s=.4+i*bay;if (clear(s-.34,s+.34)) box(T,e.F,s-.34,s+.34,from-.05,top-.55,0,.14,pier,PAINT,'b');}
  for (let i=0;i<n;i++) {
    const s=.4+(i+.5)*bay,w=Math.min(1.05,bay*.24);
    if (!clear(s-w-.2,s+w+.2)) continue;
    for (let k=0;k<rows;k++) {
      const y=from+k*tall+tall*.24,h=tall*.56;
      box(T,e.F,s-w,s+w,y,y+h,0,.025,deep,PAINT,'b');
      box(T,e.F,s-w-.16,s+w+.16,y-.17,y,0,.13,f.trim,STONE,'b');
      box(T,e.F,s-w-.16,s+w+.16,y+h,y+h+.24,0,.09,f.trim,STONE,'b');
    }
  }
}
