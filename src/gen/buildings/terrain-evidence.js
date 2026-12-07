import {overlaps} from '../../data/geography.js';
import {inside} from './poly.js';

/** Compare heights inside a footprint with the geologic land cover at the same points. */
export function terrainEvidence(building,height,rocks=[]) {
  const [w,n,e,s]=building.box;
  const formations=rocks.filter(rock=>overlaps(rock.box,building.box));
  const grades=[];
  let rock=0,seen=0;
  for (let j=0;j<7;j++) for (let i=0;i<7;i++) {
    const x=w+(i+.5)*(e-w)/7,z=n+(j+.5)*(s-n)/7;
    if (!inside(x,z,building.outer) || building.holes?.some(h=>inside(x,z,h))) continue;
    const y=height(x,z);
    if (Number.isFinite(y)) grades.push(y);
    if (formations.some(q=>inside(x,z,q.outer) && !q.holes?.some(h=>inside(x,z,h)))) rock++;
    seen++;
  }
  grades.sort((a,b)=>a-b);
  const at=q=>grades[Math.floor((grades.length-1)*q)];
  const relief=grades.length>=8?at(.9)-at(.1):0;
  return {relief,rock:seen>=8?rock/seen:0};
}

export function verifiedRoof(roof) {
  return roof && (roof.roofShare>=.35 && roof.roofCoverage>=.25 || roof.confidence>=.65 && roof.roofCoverage>=.55 && roof.localHeight>=4);
}

export function geologicalFootprint(b,terrain,roof=null) {
  if (b.name || b.height || b.levels || b.kind && b.kind!=='yes' || b.parts?.length || verifiedRoof(roof)) return false;
  const span=Math.min(b.box[2]-b.box[0],b.box[3]-b.box[1]);
  return terrain.rock>=.7 && terrain.relief>=Math.max(9,span*.29);
}

/** High relief can put the footprint centre below a natural slope or a real roof. */
export function doubtfulTallRoof(roof,terrain,b) {
  if (!roof || roof.ridge<18 || terrain.relief<6 || verifiedRoof(roof)) return false;
  const mapped=Math.max(b.height || 0,(b.levels || 0)*3.4);
  return roof.ridge>Math.max(18,mapped*1.5) &&
    (roof.localHeight<roof.ridge*.58 || roof.groundShare>.4 || roof.roofCoverage<.3) &&
    (roof.roofShare<.2 || roof.confidence<.45);
}
