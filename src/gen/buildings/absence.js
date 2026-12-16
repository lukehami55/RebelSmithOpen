// A low cloud is evidence about the flight, not necessarily today's footprint.
import {inside} from './poly.js';
import {BLOCK} from '../../data/imagery.js';
import {readEvidence} from '../ground/evidence.js';
import {decide} from '../../world/feature-evidence.js';

/** Only called for a footprint with enough returns to establish an absence. */
export function confirmedGone(b,tile) {
  const {imagery,lidar}=tile;
  const record=value=>decide(tile,'absent',b.id,value);
  const year=lidar.year,photo=imagery?.yearOf?.(b.box) ?? imagery?.year;
  const latest=Math.max(photo || 0,b.sourceYear || 0);
  if (latest && year>latest) return record(true);
  if (photo && b.sourceYear>photo && b.sourceYear>year) return record(false);
  return record(openGround(b,tile));
}

export function openGround(b,tile) {
  const {imagery}=tile,[w,n,e,s]=b.box;
  if (!imagery?.ndvi || !imagery.color) return false;

  // Sample a fixed grid over the entire original ring, excluding courtyards.
  // No tile-wide street statistics, synthetic infrared or missing pixels.
  const evidence=readEvidence(tile),rgb=[0,0,0];
  let samples=0,open=0;
  for (let j=0;j<9;j++) for (let i=0;i<9;i++) {
    const x=w+(e-w)*(i+.5)/9,z=n+(s-n)*(j+.5)/9;
    if (!inside(x,z,b.outer) || b.holes?.some(h=>inside(x,z,h))) continue;
    if (imagery.blockAt && imagery.blockAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK))?.source!=='naip') return false;
    const v=imagery.ndvi(x,z),colour=imagery.color(x,z,rgb);
    if (!Number.isFinite(v) || !colour) return false;
    const [r,g,blue]=colour,{paved,green}=evidence.stats(x,z);
    // Dry grass and soil can be nearly lifeless. Count warm ground only
    // where the return isn't dark shadow or a strongly red tile roof.
    const grass=v>.24 || v>paved+Math.max(.09,(green-paved)*.4) && 2*g>r+blue+6;
    const soil=r>95 && r-blue>r*.22 && g>=r*.74 && g<r && g>blue+6 && v>-.08;
    samples++;
    if (grass || soil) open++;
  }
  return samples>=9 && open>=samples*.7;
}
