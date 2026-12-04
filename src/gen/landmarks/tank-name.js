// The name on a water tower: what it says, and letters that follow the tank.
import {polygon} from '../buildings/mesh.js';
import {layoutText} from '../buildings/glyphs.js';
import {luminance} from '../buildings/style.js';
import {plain} from '../brands/names.js';

const GOVERNMENT=/^(city|town|village|borough|township|charter township) of\s+/i,WORKS=/\b(water|tower|tank|standpipe|reservoir|elevated|storage|municipal|public|works|utilit(y|ies)|department|dept|division|system|board|commission|authority|company|co|corporation|inc|district|no\.? ?\d+|#\s*\d+|\d+)\b\.?/gi;
const short=t=>t.replace(/\bSaint\b/gi,'St').replace(/\bMount\b/gi,'Mt').replace(/\bFort\b(?= )/gi,'Ft');
const clean=t=>plain(t).replace(GOVERNMENT,'').replace(/#\s*\d*/g,' ').replace(WORKS,' ').replace(/\s+/g,' ').replace(/^[ ,.-]+|[ ,.-]+$/g,'').replace(/^(the|of|and)\b|\b(the|of|and)$/gi,'').trim();
const good=t=>/^[A-Za-z][A-Za-z .'&-]{2,25}$/.test(t);
/** Text for the tank: its own mapped name or whoever runs it, where that names a place; else the town it stands in. '' when unknown. */
export function tankText({name='',operator='',town=''}) {
  const government=plain(operator).match(/^(?:city|town|village|borough|township|charter township) of\s+(.+)$/i);
  const place=clean(town).replace(/\s+(township|charter)$/i,''),own=clean(name);
  // Many towers are mapped by the neighborhood they stand in; the tank says whose they are.
  const named=own && (!place || own.toLowerCase().includes(place.toLowerCase()))?own:'';
  const from=[named,government?clean(government[1]):'',place,own,clean(operator)];
  const t=from.find(good);
  return t?short(t).toUpperCase():'';
}

/** One or two lines, whichever lets the letters stand taller. */
export function layTank(text,{room,tall,want=Infinity}) {
  const words=text.split(' '),options=[[text]];
  for (let k=1;k<words.length;k++) options.push([words.slice(0,k).join(' '),words.slice(k).join(' ')]);
  let best=null;
  for (const lines of options) {
    const rows=lines.map(l=>layoutText(l,TRACK)),wide=Math.max(...rows.map(r=>r.width)),cap=Math.min(want,room/wide,tall/(lines.length*1.5-.5));
    // One line unless two let the letters stand clearly taller.
    if (!best || cap>best.cap*1.5) best={lines,rows,cap};
  }
  return best;
}
/**
 * How tall painted letters are on a tank of radius R: about a ninth of its width, 1.4 to 3 m (roughly 4.5 to 10 ft),
 * and a name wraps no more than about eighty degrees of the tank, on one line unless two let it stand half again as tall.
 */
export const tankCap=R=>Math.max(1.4,Math.min(3,R*2*.115));
const TRACK=.13;

/** Radius of a tank's outline [[r,y]...] (bottom up) at a height. */
export function radiusAt(profile,y) {
  let r=0;
  for (let i=1;i<profile.length;i++) {
    const [r0,y0]=profile[i-1],[r1,y1]=profile[i];
    if (y>=Math.min(y0,y1) && y<=Math.max(y0,y1) && Math.abs(y1-y0)>1e-6) r=Math.max(r,r0+(r1-r0)*(y-y0)/(y1-y0));
  }
  return r;
}
/** The stretch of a tank's side steep enough to letter: [low, high]. */
export function lettered(profile,share=.84) {
  const R=Math.max(...profile.map(p=>p[0])),ys=profile.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
  let a=null,b=null;
  for (let k=0;k<=120;k++) {const y=lo+(hi-lo)*k/120;if (radiusAt(profile,y)>=R*share) {a??=y;b=y;}}
  return a===null?null:[a,b];
}

const INKS=[[.02,.035,.11],[.015,.015,.018],[.015,.08,.035],[.16,.015,.02],[.02,.06,.16]];
/** Letters wrapped round the tank, facing `face` and the far side. */
export function letterTank(sink,r,x,z,profile,face) {
  const side=lettered(profile);
  if (!side || !r.text) return;
  const R=r.radius,[low,high]=side,laid=layTank(r.text,{room:R*1.45,tall:Math.min((high-low)*.62,R*.95),want:tankCap(R)}),cap=laid.cap;
  if (cap<.6) return;
  const b=sink.buf('bldgSign','all',false),ink=luminance(r.colour)>.2?INKS[[0,0,0,4,4,1,1,2,3,0][r.seed%10]]:[.86,.86,.83],n=laid.lines.length,mid=(low+high)/2,block=cap*(n*1.5-.5);
  for (const turn of [face,face+Math.PI]) laid.rows.forEach((row,i)=>{
    const base=mid+block/2-cap-i*cap*1.5;
    const at=(u,v)=>{
      const y=base+v*cap,o=radiusAt(profile,Math.max(low-.2,Math.min(high+.2,y)))+.06+R*.008,a=turn-(u-row.width/2)*cap/R;
      return [x+Math.cos(a)*o,y,z+Math.sin(a)*o];
    };
    // Each glyph in strips, so it bends with the tank both ways.
    const N=5,M=9;
    for (const q of row.quads) for (let i2=0;i2<N;i2++) for (let j=0;j<M;j++) {
      const X=k=>q.x0+(q.x1-q.x0)*k/N,Y=k=>q.y0+(q.y1-q.y0)*k/M,U=k=>q.u0+(q.u1-q.u0)*k/N,V=k=>q.v0+(q.v1-q.v0)*k/M;
      polygon(b,[at(X(i2),Y(j)),at(X(i2+1),Y(j)),at(X(i2+1),Y(j+1)),at(X(i2),Y(j+1))],ink,(_,k)=>[[U(i2)+1,V(j)],[U(i2+1)+1,V(j)],[U(i2+1)+1,V(j+1)],[U(i2)+1,V(j+1)]][k]);
    }
  });
}
