// Where a sign goes. A face offers regions (a band of wall, a gable, a tower, a roof skirt) as convex outlines in its own
// plane, less what stands on it or in front of it; a sign takes the first that holds it well, smaller, in two lines, as
// bare letters, or turned out from the wall, and is left off where nothing holds it.
import {layoutText} from '../buildings/glyphs.js';

const LEAST=.2,MARGIN=.14,DROP=.22;
/** Extent of a line about its middle, in cap heights: descenders hang below the line. */
const DESCENDS=/[gjpqy,]/;

// Names repeat on the shop, directory and adjacent tiles. Only keep layout
// metrics (no vertices, face positions or place records) in a bounded cache.
const metrics=new Map();
/** One line, and the two-line split that comes out most even. Read only. */
export function layouts(text) {
  if (metrics.has(text)) return metrics.get(text);
  const words=text.split(' '),width=layoutText(text).width,out=[{lines:[text],wide:width}];
  let best=null;
  for (let k=1;k<words.length;k++) {
    const lines=[words.slice(0,k).join(' '),words.slice(k).join(' ')],wide=Math.max(...lines.map(l=>layoutText(l).width));
    if (!best || wide<best.wide) best={lines,wide};
  }
  if (best && best.wide<width*.8) out.push(best);
  for (const o of out) {
    o.tall=1+(o.lines.length-1)*1.42;
    o.drop=DESCENDS.test(o.lines.at(-1))?DROP:0;
  }
  if (metrics.size>=256) metrics.clear();
  metrics.set(text,out);
  return out;
}
/** Plate of a layout at cap height k: half width, height below and above the middle of the letters. */
export function plateOf(l,k,panel) {
  if (l.mark) return {hw:(l.wide/2+.12)*k,lo:.85*k,hi:.85*k};
  const px=panel?.4:.02,py=panel?.34:.02;
  return {hw:(l.wide/2+px)*k,lo:(l.tall/2+Math.max(py,l.drop+(panel?.14:.02)))*k,hi:(l.tall/2+py)*k};
}
const inset=(poly,s,y,m)=>{
  for (let i=0;i<poly.length;i++) {
    const [ax,ay]=poly[i],[bx,by]=poly[(i+1)%poly.length],l=Math.hypot(bx-ax,by-ay);
    if (l>1e-6 && ((bx-ax)*(y-ay)-(by-ay)*(s-ax))/l<m) return false;
  }
  return true;
};
export const rect=(s0,s1,y0,y1)=>[[s0,y0],[s1,y0],[s1,y1],[s0,y1]];

/** What is on one face: blocks a sign must keep clear of, and signs already placed. */
export class Face {
  constructor(e) {this.e=e;this.blocks=[];}
  block(s0,s1,y0,y1) {if (s1>s0 && y1>y0) this.blocks.push([s0,s1,y0,y1]);return this;}
  clear(s0,s1,y0,y1,gap=.08) {return !this.blocks.some(b=>s0<b[1]+gap && s1>b[0]-gap && y0<b[3]+gap && y1>b[2]-gap);}
  /**
   * regions: [{poly (counter-clockwise), o, wall, s?, at? (0 low..1 high), panel? (cabinet colour or null), h?, maxW?, margin?, weight?}]
   * -> {region, lines, k, s, y (middle of the letters), panel, plate} or null. The place is taken.
   */
  place(text,regions,{h,maxW=Infinity,min=LEAST,panel=null,layout=null}={}) {
    if (!text) return null;
    const all=layout?[layout]:layouts(text);
    let best=null;
    for (const r of regions) {
      if (!r || r.poly.length<3) continue;
      const want=r.h ?? h,q=this.within(r,all,{want,maxW:Math.min(maxW,r.maxW ?? Infinity),min:Math.max(min,r.min ?? 0),panel:r.panel===undefined?panel:r.panel});
      if (!q) continue;
      const score=Math.min(1,q.k/want)*(r.weight ?? 1);
      if (!best || score>best.score+.12) best={...q,score,region:r};
      if (best.region===r && q.k>want*.72) break;
    }
    if (!best) return null;
    const {s,y,plate}=best;
    this.block(s-plate.hw,s+plate.hw,y-plate.lo,y+plate.hi);
    return best;
  }
  within(r,all,{want,maxW,min,panel}) {
    const ss=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),s0=Math.min(...ss),s1=Math.max(...ss),y0=Math.min(...ys),y1=Math.max(...ys),m=r.margin ?? MARGIN,c=r.s ?? (s0+s1)/2,at=r.at ?? .5;
    let best=null;
    for (const l of all) {
      const width=l.wide+(l.mark ? .24 : panel ? .8 : .04),height=l.tall+(l.mark ? .16 : panel ? .68 : .04);
      const top=Math.min(want,maxW/width,(s1-s0-m*2)/width,(y1-y0-m*2)/height);
      for (let k=top;k>=min;k*=.92) {
        if (best && k*(l.lines.length>1?.82:1)<=best.k*(best.lines.length>1?.82:1)) break;
        const plate=plateOf(l,k,panel),spot=this.spot(r.poly,plate,m,{s0,s1,y0,y1,c,at});
        if (spot) {best={...spot,k,lines:l.lines,layout:l,panel,plate};break;}
      }
    }
    return best;
  }
  spot(poly,p,m,{s0,s1,y0,y1,c,at}) {
    const a=s0+m+p.hw,b=s1-m-p.hw,lo=y0+m+p.lo,hi=y1-m-p.hi;
    if (a>b+1e-6 || lo>hi+1e-6) return null;
    const mid=Math.max(a,Math.min(b,c)),y=lo+(hi-lo)*at;
    // The limits above already account for every edge of an axis-aligned
    // band. Sloping gables still need the full polygon test.
    const band=poly.length===4 && poly[0][0]===s0 && poly[0][1]===y0 && poly[1][0]===s1 && poly[1][1]===y0 &&
      poly[2][0]===s1 && poly[2][1]===y1 && poly[3][0]===s0 && poly[3][1]===y1 && at>=0 && at<=1;
    for (const ds of [0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,3.4,-3.4,4.8,-4.8,6.5,-6.5]) {
      const s=mid+ds;
      if (s<a-1e-6 || s>b+1e-6) continue;
      for (const t of [y,lo,hi,(lo+hi)/2,lo*.75+hi*.25,lo*.25+hi*.75]) {
        if (!this.clear(s-p.hw,s+p.hw,t-p.lo,t+p.hi)) continue;
        if (band || [[s-p.hw,t-p.lo],[s+p.hw,t-p.lo],[s+p.hw,t+p.hi],[s-p.hw,t+p.hi]].every(q=>inset(poly,q[0],q[1],m-1e-6))) return {s,y:t};
      }
    }
    return null;
  }
}
/** A band of wall as a region, or null. */
export const band=(s0,s1,y0,y1,o={})=>s1-s0>.5 && y1-y0>.3?{poly:rect(s0,s1,y0,y1),o:.07,...o}:null;
/** The face of a gable between its beam and its rakes: base (s-h..s+h at y), rise. */
export const gable=(s,h,y,rise,o={})=>({poly:[[s-h,y],[s+h,y],[s,y+rise]],o:.07,at:0,...o});
