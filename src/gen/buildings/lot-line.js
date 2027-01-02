// The side of a tall building over a lower neighbour. Nobody can look out where two walls touch, but above the neighbour's roof the rooms have
// windows like everywhere else. A side kept closed all the way up is the exception, and even that has a stair's window on every landing.
import {inside} from './poly.js';

/** Sides of walls this high and more are looked at, metres; and the least that has to stand clear: two storeys. */
export const TALL=14;
const LEAST=6.4,STEP=3.4,STANDS=6;

/**
 * Where a wall stands clear of what is built within `reach` of it: [{s0,s1,y}], y: the highest roof beside that stretch (world height).
 * beside(x,z): the buildings about a spot, with their outline, box and height; height(x,z): the ground. Pure.
 */
export function clearRuns(beside,height,id,e,{floor,top,reach=2.5}) {
  if (top-floor<TALL || e.len<STEP) return [];
  const n=Math.max(1,Math.round(e.len/STEP)),out=[];
  for (let i=0;i<n;i++) {
    let y=floor;
    for (const t of [.15,.5,.85]) for (let o=.35;o<reach;o+=.7) {
      const [x,z]=e.at(e.len*(i+t)/n,o);
      for (const b of beside(x,z)) if (b.id!==id && b.area>=14 && x>b.box[0] && z>b.box[1] && x<b.box[2] && z<b.box[3] && inside(x,z,b.outer)) y=Math.max(y,height(x,z)+(b.height || STANDS));
    }
    const s0=e.len*i/n,s1=e.len*(i+1)/n,last=out.at(-1);
    if (last && Math.abs(last.y-y)<1) {last.s1=s1;last.y=Math.max(last.y,y);} else out.push({s0,s1,y});
  }
  return out.filter(q=>q.s1-q.s0>=STEP*.9 && top-q.y>=LEAST);
}

/**
 * The windows of a clear stretch: {y0,y1,rows}, or null. Where the band lies hangs on the storeys the wall is divided by, as with every other
 * panel of these fronts; floors, the count of floors that is known, says only how many rows stand in it.
 */
export function clearRows(y,{floor,top,storeys,floors=storeys}) {
  const y1=top-1.2,high=y1-floor,fits=n=>high/n>2.8 && high/n<4.6,fh=high/(fits(storeys)?storeys:Math.max(1,Math.round(high/3.5)));
  const k=Math.max(1,Math.ceil((y+.5-floor)/fh)),all=Math.round(high/fh);
  if (k>=all) return null;
  const y0=floor+k*fh;
  return {y0,y1,rows:fits(floors)?Math.max(1,Math.round((y1-y0)*floors/high)):all-k};
}

/** One side in seven is kept closed. */
export const keptClosed=(seed,i)=>(seed*5+i*3)%7===0;
