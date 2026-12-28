// Where the walks of a campus or a park meet, the corners are poured round, so that feet and the snow plough do not cut them.
import {overlaps} from '../../data/geography.js';
import * as clip from './clip.js';

const TURN=2.6,MOST=14,LEAST=.12;
/** What the corners add: small webs between walks laid by the picture (streetscape/walk-widths.js). A strip of lawn between two walks side by side is long, and stays. */
export function flares(lines,box=null) {
  const own=lines.filter(l=>l.whole && !l.crossing && l.half>=1.1 && (!box || !l.path?.box || overlaps(l.path.box,box,8))).map(l=>clip.corridor(l.points,l.half,{cap:'round'}));
  if (own.length<2) return [];
  const bare=clip.clean(clip.union(...own),.04),webs=clip.toPolygons(clip.subtract(clip.fillet(bare,TURN),bare)).filter(p=>{const a=clip.areaOf([p.outer]);return Math.abs(a)>LEAST && Math.abs(a)<MOST;});
  // Laid a little over the walks, so no crack is left between.
  return webs.map(p=>clip.offset(clip.polygonRegion([{outer:clip.fromRing(p.outer),holes:[]}]),.05));
}
