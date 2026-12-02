import {contains,insidePolygon} from './geography.js';
import {vegetationContext} from './canopy.js';
import {spatialBins} from './spatial-bins.js';
import {mineralGround,naturalGroundAt} from './natural-ground.js';

export const groundFinishSpacing=8;
export const groundFinishNames=['green grass','pale grass','rough grass'];
export const substrateFinishNames=['warm mineral','neutral mineral','pale mineral'];
const probe=[-2.5,-1.25,0,1.25,2.5];

function signature(sample,x,z,mapped) {
  let count=0,grass=0,lush=0,pale=0,sum=0,squares=0;
  for (const b of probe) for (const a of probe) {
    const rgb=sample(x+a,z+b);
    if (!rgb) continue;
    const [r,g,v]=rgb, light=.2126*r+.7152*g+.0722*v;
    if (light<52 || light>199) continue;
    count++;
    sum+=light;squares+=light*light;
    if (g-r < -3 || g-v < 11) continue;
    grass++;
    if (g-r>=6 && g-v>=14) lush++;
    if (g-r<=9 && g-v>=19 && r-v>=13) pale++;
  }
  if (count<24 || grass<22) return 0;
  const light=sum/count;
  const texture=Math.sqrt(Math.max(0,squares/count-light*light));
  // Positive green chroma and neighboring agreement distinguish these
  // signatures from neutral pavement and bare soil. Pale and rough
  // interpretations need mapped land context as well.
  if (mapped && pale>=19 && texture<13.5) return 2;
  if (lush>=19 && texture<10.5) return 1;
  if (mapped && lush+pale>=21 && texture>=10.5 && texture<17 && light>83) return 3;
  return 0;
}

function inferFinishField(bounds,classify) {
  const step=groundFinishSpacing;
  const west=Math.floor(bounds[0]/step)*step-step*1.5;
  const north=Math.floor(bounds[1]/step)*step-step*1.5;
  const columns=Math.ceil((bounds[2]-west)/step)+2,rows=Math.ceil((bounds[3]-north)/step)+2;
  const source=new Uint8Array(columns*rows),cells=new Uint8Array(source.length);
  const counts=[0,0,0];
  for (let row=0;row<rows;row++) for (let col=0;col<columns;col++) {
    source[row*columns+col]=classify(west+col*step,north+row*step);
  }
  for (let row=1;row<rows-1;row++) for (let col=1;col<columns-1;col++) {
    const i=row*columns+col, kind=source[i];
    if (!kind) continue;
    const matches=Number(source[i-1]===kind)+Number(source[i+1]===kind)+
      Number(source[i-columns]===kind)+Number(source[i+columns]===kind);
    if (matches<2) continue;
    cells[i]=kind*64+26+matches*8;
    const x=west+col*step,z=north+row*step;
    if (contains(bounds,x,z)) counts[kind-1]++;
  }
  return counts.some(Boolean) ? {west,north,columns,rows,cells,counts} : null;
}

export function inferGroundFinish(vectors,bounds,imageryBounds,sample,context=vegetationContext(vectors,imageryBounds),canopies=[]) {
  const {wooded,blocked}=context;
  const open=spatialBins(imageryBounds),crown=spatialBins(imageryBounds);
  const natural=naturalGroundAt(vectors.naturalGround,imageryBounds);
  for (const land of vectors.land ?? []) if (land.kind!=='playground') open.add(land,land.box);
  for (const tree of canopies) {
    const [x,z,radius,,confidence]=tree;
    if (confidence>=.68) crown.add(tree,[x,z,x,z],radius);
  }
  return inferFinishField(bounds,(x,z)=>{
    if (wooded(x,z) || natural(x,z) || blocked(x,z,3.6)) return 0;
    // Keep neighboring chunks on the same shared sample lattice.
    const interior=Math.min(x-bounds[0],z-bounds[1],bounds[2]-x,bounds[3]-z)>groundFinishSpacing*1.5;
    if (interior && crown.at(x,z).some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r)) return 0;
    const mapped=open.at(x,z).some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
    return signature(sample,x,z,mapped);
  });
}

export function inferSubstrateFinish(vectors,bounds,imageryBounds,sample,context=vegetationContext(vectors,imageryBounds)) {
  if (!vectors.naturalGround?.some(f=>mineralGround(f.kind))) return null;
  const natural=naturalGroundAt(vectors.naturalGround,imageryBounds);
  return inferFinishField(bounds,(x,z)=>{
    const kind=natural(x,z);
    if (!mineralGround(kind) || context.blocked(x,z,5.3)) return 0;
    const votes=[0,0,0];
    for (const b of probe) for (const a of probe) {
      if (natural(x+a,z+b)!==kind) continue;
      const pixel=sample(x+a,z+b);
      if (!pixel) continue;
      const [r,g,blue]=pixel,light=.2126*r+.7152*g+.0722*blue;
      if (light<76 || light>233 || g-r>2 || blue-g>4) continue;
      if (r-g>=12 && g-blue>=5) votes[0]++;
      else if (light>=156 && r-blue>=7 && r-g<=19) votes[2]++;
      else if (r-blue<=24 && r-g<=10 && g-blue>=-2) votes[1]++;
    }
    return votes.findIndex(n=>n>=21)+1;
  });
}

// Sample categorical weights without changing the measured terrain surface.
export function groundFinishWeights(field,x,z,weights) {
  weights.fill(0);
  if (!field) return weights;
  const {columns,rows,cells}=field;
  const u=(x-field.west)/groundFinishSpacing,v=(z-field.north)/groundFinishSpacing;
  const col=Math.floor(u),row=Math.floor(v);
  if (col<0 || row<0 || col>=columns-1 || row>=rows-1) return weights;
  const i=row*columns+col,a=u-col,b=v-row;
  for (let dz=0;dz<=1;dz++) for (let dx=0;dx<=1;dx++) {
    const value=cells[i+dz*columns+dx];
    if (value) weights[(value>>6)-1]+=(value&63)/63*(dx?a:1-a)*(dz?b:1-b);
  }
  return weights;
}
