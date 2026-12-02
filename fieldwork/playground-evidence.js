import {contains,insidePolygon} from './geography.js';
import {RECREATION_CELL_SIZE as step} from './surface-evidence.js';

// Only use a broad, continuous safety-surface candidate to place a generic
// assembly. NAIP does not resolve the individual apparatus at this scale.
export function inferPlaygroundPlacement(features,bounds,surfaces) {
  const hints=[];
  const patches=Map.groupBy(surfaces.filter(p=>p.role==='playground'),p=>p.featureId);
  for (const pad of features.landmarks ?? []) {
    if (pad.kind!=='playground' || !pad.outer ||
        !contains(bounds,pad.box[0],pad.box[1]) || !contains(bounds,pad.box[2],pad.box[3])) continue;
    const cells=new Map();
    for (const patch of patches.get(pad.id) ?? []) {
      if (!['painted-blue','pale-mineral'].includes(patch.material) || patch.confidence<.79) continue;
      const [w,n,e,s]=patch.box.map(x=>Math.round(x/step));
      for (let j=n;j<s;j++) for (let i=w;i<e;i++) cells.set(`${i},${j}`,patch);
    }
    const choices=[];
    const [w,n,e,s]=pad.box;
    const mid=[(w+e)*.5,(n+s)*.5];
    for (const [key,patch] of cells) {
      const [i,j]=key.split(',').map(Number);
      const x=(i+.5)*step,z=(j+.5)*step;
      const adjoining=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>cells.get(`${i+a},${j+b}`)));
      if (adjoining.some(cell=>cell?.material!==patch.material) ||
          ![-3.35,3.35].every(dx=>[-3.35,3.35].every(dz=>insidePolygon(x+dx,z+dz,pad)))) continue;
      const confidence=adjoining.reduce((sum,p)=>sum+p.confidence,0)/adjoining.length;
      choices.push({anchor:[x,z],confidence,score:confidence-.006*Math.hypot(x-mid[0],z-mid[1])});
    }
    choices.sort((a,b)=>b.score-a.score);
    if (choices.length) hints.push({id:pad.id,anchors:choices.slice(0,6).map(({anchor:point,confidence})=>({point,confidence}))});
  }
  return hints;
}
