import {overlaps,surfaceHeight} from './geography.js';

export const fullyMeasured=terrain=>terrain?.missing===0;

export function hasMeasuredNeighbor(bounds,measured) {
  return measured.some(terrain=>overlaps(bounds,terrain.bounds,.01));
}

// Sample the same continuous field on both sides of any provisional edge.
// When we meet a survey boundary, its exact profile takes precedence.
function continuationHeight(x,z,measured) {
  let weighted=0,total=0;
  for (const terrain of measured) {
    const [w,n,e,s]=terrain.bounds;
    const u=Math.max(w,Math.min(e,x)),v=Math.max(n,Math.min(s,z));
    const distance=(u-x)**2+(v-z)**2;
    const y=surfaceHeight(terrain,u,v);
    if (!distance) return y;
    const weight=1/distance;
    total+=weight;
    weighted+=y*weight;
  }
  return weighted/total;
}

export function estimateTerrainContinuation(bounds,measured) {
  if (!hasMeasuredNeighbor(bounds,measured)) return null;
  const side=Math.max(...measured.map(terrain=>terrain.side));
  const [w,n,e,s]=bounds, last=side-1;
  const coarseSide=last%32===0 ? 33 : side;
  const coarse={bounds,side:coarseSide,heights:new Float32Array(coarseSide**2)};
  for (let j=0;j<coarseSide;j++) for (let i=0;i<coarseSide;i++) {
    const x=w+(e-w)*i/(coarseSide-1),z=n+(s-n)*j/(coarseSide-1);
    coarse.heights[j*coarseSide+i]=continuationHeight(x,z,measured);
  }
  const heights=new Float32Array(side**2);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const x=w+(e-w)*i/last,z=n+(s-n)*j/last;
    const border=i===0 || i===last || j===0 || j===last;
    heights[j*side+i]=border ? continuationHeight(x,z,measured) : surfaceHeight(coarse,x,z);
  }
  return {bounds,side,heights,elevation:'estimated terrain continuation',missing:heights.length};
}

const handoffMs=650;

export function startTerrainHandoff(estimate,survey,positions,started) {
  const source=estimate.side===survey.side ? estimate.heights : Float32Array.from(survey.heights,(_,i)=>
    surfaceHeight(estimate,positions[i*3],positions[i*3+2]));
  const display={...survey,heights:source.slice()};
  const handoff={source,survey,display,positions,started};
  advanceTerrainHandoff(handoff,started);
  return handoff;
}

export function advanceTerrainHandoff({source,survey,display,positions,started},now) {
  const fraction=Math.max(0,Math.min(1,(now-started)/handoffMs));
  const blend=fraction*fraction*(3-2*fraction);
  for (let i=0;i<source.length;i++) {
    // Use the same rounded height for the mesh and flight sampling.
    display.heights[i]=fraction===1 ? survey.heights[i] : source[i]+(survey.heights[i]-source[i])*blend;
    positions[i*3+1]=display.heights[i];
  }
  return fraction===1;
}
