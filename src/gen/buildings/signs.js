// Flat lettering. Names come from place records or the map (brands/match.js); nothing here makes one up.
import {polygon} from './mesh.js';
import {layoutText} from './glyphs.js';
import {plain} from '../brands/names.js';

/** The name this building carries, or ''. */
export function ownName(p) {
  const anchor=p.biz?.anchor;
  if (anchor?.text) return anchor.text;
  const mapped=plain(p.b.name);
  return mapped && mapped.length<34?mapped:'';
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
