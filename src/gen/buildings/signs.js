// Flat lettering. Names come from place records or the map (brands/match.js); nothing here makes one up.
import {polygon} from './mesh.js';
import {layoutText} from './glyphs.js';
import {luminance} from './style.js';
import {plain} from '../brands/names.js';

/** The name this building carries, or ''. */
export function ownName(p) {
  const anchor=p.biz?.anchor;
  if (anchor?.text) return anchor.text;
  const mapped=plain(p.b.name);
  return mapped && mapped.length<34?mapped:'';
}

// Keep the original pigment where it reads. All inputs are linear RGB.
// Test the backing actually painted, which may be a cabinet instead of brick.
const darkInk=[.008,.012,.017],lightInk=[.96,.95,.91];
export function against(wall,ink) {
  if (!wall) return ink;
  const a=luminance(wall)+.05,b=luminance(ink)+.05;
  if (Math.max(a,b)>=4*Math.min(a,b)) return ink;
  return a*a>(luminance(darkInk)+.05)*(luminance(lightInk)+.05)?darkInk:lightInk;
}

/** Centred lettering on a face: F(s,y,o), cap height h, at most maxW wide. Returns its width. */
export function lettering(sink,F,s,y,h,text,colour,maxW,o=.06,min=.12) {
  if (!text) return 0;
  const t=layoutText(text);
  const k=Math.min(h,maxW/Math.max(.1,t.width));
  if (k<min) return 0;
  const b=sink.buf('bldgSign','all',false),x0=s-t.width*k/2,yy=y+(h-k)/2;
  for (const q of t.quads) polygon(b,[F(x0+q.x0*k,yy+q.y0*k,o),F(x0+q.x1*k,yy+q.y0*k,o),F(x0+q.x1*k,yy+q.y1*k,o),F(x0+q.x0*k,yy+q.y1*k,o)],colour,
    (_,i)=>[[q.u0,q.v0],[q.u1,q.v0],[q.u1,q.v1],[q.u0,q.v1]][i]);
  return t.width*k;
}

/** A street number where the face has room for one near (s, y0..y1). */
export function number(sink,face,text,{s,y0,y1,h,wall,room=1,o=.06}) {
  const q=face.place(text,[{poly:[[s-room,y0],[s+room,y0],[s+room,y1],[s-room,y1]],o,s,at:.3,margin:.02}],{h,min:.12});
  if (q) lettering(sink,face.e.F,q.s,q.y-q.k/2,q.k,text,against(wall,[.02,.02,.024]),9,o,.1);
  return q;
}
