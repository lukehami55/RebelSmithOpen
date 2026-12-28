// Where the walks of a campus or a park meet, the corners are poured round, so that feet and the snow plough do not cut them.
import {overlaps} from '../../data/geography.js';
import {lengthOf,samples,slice} from '../../core/line.js';
import * as clip from './clip.js';

const TURN=2.6,MOST=14,LEAST=.12,ABOUT=11,CELL=4;
/** The parts of the lines that lie about a spot where another of them passes: only there are corners to round. */
function meetings(lines) {
  const cells=new Map(),keys=(x,z)=>{const a=Math.floor((x-1)/CELL),b=Math.floor((x+1)/CELL),c=Math.floor((z-1)/CELL),d=Math.floor((z+1)/CELL),k=(i,j)=>i*1048576+j;return [k(a,c),k(b,c),k(a,d),k(b,d)];};
  const along=lines.map((l,i)=>samples(l.points,2).map(p=>{const at=keys(p.x,p.z);for (const k of at) {const was=cells.get(k);if (was===undefined) cells.set(k,i);else if (was!==i) cells.set(k,-1);}return at;})),out=[];
  lines.forEach((l,i)=>{
    const long=lengthOf(l.points),step=long/Math.max(1,along[i].length-1);let from=-1,to=-1;
    const lay=()=>{if (to>from) out.push(clip.corridor(from<=0 && to>=long?l.points:slice(l.points,from,to),l.half,{cap:'round'}));};
    along[i].forEach((at,k)=>{if (!at.some(q=>cells.get(q)===-1)) return;const a=Math.max(0,k*step-ABOUT),b=Math.min(long,k*step+ABOUT);if (to<0 || a>to) {lay();from=a;}to=b;});
    lay();
  });
  return out;
}
/** What the corners add: small webs between walks laid by the picture (streetscape/walk-widths.js). A strip of lawn between two walks side by side is long, and stays. */
export function flares(lines,box=null) {
  const own=lines.filter(l=>l.whole && !l.crossing && l.half>=1.1 && (!box || !l.path?.box || overlaps(l.path.box,box,8)));
  if (own.length<2) return [];
  const near=meetings(own);
  if (!near.length) return [];
  const bare=clip.clean(clip.union(...near),.04),webs=clip.toPolygons(clip.subtract(clip.fillet(bare,TURN),bare)).filter(p=>{const a=clip.areaOf([p.outer]);return Math.abs(a)>LEAST && Math.abs(a)<MOST;});
  // Laid a little over the walks, so no crack is left between.
  return webs.map(p=>clip.offset(clip.polygonRegion([{outer:clip.fromRing(p.outer),holes:[]}]),.05));
}
