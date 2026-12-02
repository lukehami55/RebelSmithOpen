import {contains,insidePolygon} from './geography.js';
import {spatialBins} from './spatial-bins.js';

const STEP=2;
const MAX_CANOPIES=560;
const BUDGET_CELL=64;
const TURF_CELL=8;
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));

function distanceSquared(x,z,[ax,az],[bx,bz]) {
  const dx=bx-ax,dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1),0,1);
  return (x-ax-dx*t)**2+(z-az-dz*t)**2;
}

export function vegetationContext(vectors,bounds) {
  const woods=spatialBins(bounds), obstacles=spatialBins(bounds), roads=spatialBins(bounds), mapped=spatialBins(bounds);
  for (const polygon of vectors.woods ?? []) woods.add(polygon,polygon.box);
  for (const group of ['buildings','water','parking','courts','farmland']) {
    for (const polygon of vectors[group] ?? []) {
      if (!polygon.towerReplacement) obstacles.add({polygon,sports:group==='courts'},polygon.box,9);
    }
  }
  for (const polygon of vectors.landmarks ?? []) {
    if (polygon.outer && ['playground','track','plaza'].includes(polygon.kind)) obstacles.add({polygon,sports:false},polygon.box,4);
  }
  for (const road of vectors.roads ?? []) {
    const stations=road.stations ?? road.points;
    const buffer=(road.width ?? 5)/2+(road.paved ? 2 : 1);
    for (let i=1;i<stations.length;i++) {
      const a=stations[i-1],b=stations[i];
      const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
      roads.add({a,b,limit:buffer**2},box,buffer);
    }
  }
  for (const point of vectors.trees ?? []) {
    const [x,z]=point;
    mapped.add(point,[x,z,x,z],7);
  }

  return {
    wooded(x,z) {
      return woods.at(x,z).some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
    },
    blocked(x,z,radius) {
      if (roads.at(x,z).some(({a,b,limit})=>distanceSquared(x,z,a,b)<=limit)) return true;
      if (mapped.at(x,z).some(([tx,tz])=>(tx-x)**2+(tz-z)**2<(radius*.48+1.8)**2)) return true;
      return obstacles.at(x,z).some(({polygon:p,sports})=>{
        const limit=(sports ? radius*.86 : clamp(radius*.45,1.1,2.7))**2;
        return insidePolygon(x,z,p) ||
          [p.outer,...p.holes].some(ring=>ring.some((a,i)=>distanceSquared(x,z,a,ring[(i+1)%ring.length])<limit));
      });
    },
  };
}

function opticalEvidence(sample,bounds,features) {
  // Anchor the two-metre sample lattice across chunk boundaries.
  const startX=Math.ceil(bounds[0]/STEP)*STEP,startZ=Math.ceil(bounds[1]/STEP)*STEP;
  const width=Math.floor((bounds[2]-startX)/STEP)+1,height=Math.floor((bounds[3]-startZ)/STEP)+1;
  if (width<9 || height<9) return null;

  const stride=width+1,length=stride*(height+1);
  const counts=new Uint32Array(length), foliage=new Uint32Array(length);
  const light=new Float64Array(length), squares=new Float64Array(length);
  for (let row=0;row<height;row++) {
    for (let col=0;col<width;col++) {
      const rgb=sample(startX+col*STEP,startZ+row*STEP);
      const [r,g,b]=rgb ?? [0,0,0];
      const luma=.2126*r+.7152*g+.0722*b;
      const valid=luma>=18 && luma<=242;
      const leafy=valid && g-r>=1.8 && g-b>=6 && g-.65*r-.35*b>=6;
      const i=(row+1)*stride+col+1;
      const a=i-stride,before=i-1,diagonal=a-1;
      counts[i]=Number(valid)+counts[a]+counts[before]-counts[diagonal];
      foliage[i]=Number(leafy)+foliage[a]+foliage[before]-foliage[diagonal];
      light[i]=(valid?luma:0)+light[a]+light[before]-light[diagonal];
      squares[i]=(valid?luma*luma:0)+squares[a]+squares[before]-squares[diagonal];
    }
  }

  function measure(col,row,radius) {
    const top=Math.max(0,row-radius)*stride, bottom=Math.min(height,row+radius+1)*stride;
    const left=Math.max(0,col-radius),right=Math.min(width,col+radius+1);
    const a=top+left,b=top+right,c=bottom+left,d=bottom+right;
    const sum=table=>table[d]-table[b]-table[c]+table[a];
    const count=sum(counts);
    const mean=sum(light)/(count || 1);
    return {coverage:sum(foliage)/(count || 1),mean,
      texture:Math.sqrt(Math.max(0,sum(squares)/(count || 1)-mean*mean)),count};
  }

  const scores=new Float32Array(width*height),dense=new Uint8Array(width*height);
  for (let row=1;row<height-1;row++) for (let col=1;col<width-1;col++) {
    const local=measure(col,row,1);
    if (local.coverage<.44 || local.count<7 || local.mean>166) continue;

    const edge=measure(col,row,5);
    const denseGrove=local.coverage>=.68 && local.mean<128 && local.texture>=11 &&
      edge.coverage>=.63 && edge.mean<119 && edge.texture>=14;
    const wooded=features.wooded(startX+col*STEP,startZ+row*STEP) || denseGrove;
    const shade=edge.mean-local.mean;
    const texture=local.texture;
    // Healthy turf is green too. Seek both shadow and roughness, with a lower
    // contrast threshold in mapped woodland where adjoining crowns merge.
    if ((!wooded && (texture<6 || shade<4.5)) || (wooded && texture<5 && shade<3.5)) continue;
    const score=.43+local.coverage*.19+clamp((texture-3)*.008,0,.14)+clamp(shade*.008,0,.16)+(wooded?.08:0);
    if (score>=(wooded?.59:.64)) {
      const index=row*width+col;
      scores[index]=Math.min(.96,score);
      dense[index]=Number(denseGrove);
    }
  }
  return {startX,startZ,width,height,scores,dense,measure};
}

function clearTurfMask(bounds,{startX,startZ,width,height,scores,measure}) {
  const west=Math.floor(bounds[0]/TURF_CELL)*TURF_CELL;
  const north=Math.floor(bounds[1]/TURF_CELL)*TURF_CELL;
  const columns=Math.ceil((bounds[2]-west)/TURF_CELL);
  const rows=Math.ceil((bounds[3]-north)/TURF_CELL);
  const mask=new Uint8Array(Math.ceil(columns*rows/8));
  let count=0;
  for (let row=0;row<rows;row++) for (let col=0;col<columns;col++) {
    const x=(west+(col+.5)*TURF_CELL-startX)/STEP;
    const z=(north+(row+.5)*TURF_CELL-startZ)/STEP;
    if (x<4 || x>=width-4 || z<4 || z>=height-4) continue;
    const local=measure(x,z,2), nearby=measure(x,z,4);
    // Require a continuous, bright green surface well beyond the cell center.
    // A missing crop, shadow, or textured canopy cannot clear a default tree.
    if (local.count!==25 || local.coverage<.96 || local.mean<88 || local.mean>182 || local.texture>10 ||
        nearby.count!==81 || nearby.coverage<.9 || nearby.texture>13 || nearby.mean-local.mean>6) continue;
    let crown=false;
    for (let sampleRow=z-2;sampleRow<=z+2;sampleRow++) {
      const middle=sampleRow*width+x;
      if (scores.subarray(middle-2,middle+3).some(score=>score>0)) {crown=true;break;}
    }
    if (crown) continue;
    const index=row*columns+col;
    mask[index>>3]|=1<<(index&7);
    count++;
  }
  return count ? {west,north,columns,rows,mask,count} : null;
}

export function isClearTurf(turf,x,z) {
  if (!turf) return false;
  const col=Math.floor((x-turf.west)/TURF_CELL), row=Math.floor((z-turf.north)/TURF_CELL);
  if (col<0 || col>=turf.columns || row<0 || row>=turf.rows) return false;
  const index=row*turf.columns+col;
  return Boolean(turf.mask[index>>3] & 1<<(index&7));
}

function interiorDistance(scores,width,height) {
  // Chamfer distance to unsupported pixels estimates crown scale. Capped
  // radii let a continuous wooded patch produce several plausible crowns.
  const distance=Float32Array.from(scores,s=>s?width+height:0);
  for (let y=1;y<height-1;y++) for (let x=1;x<width-1;x++) {
    const i=y*width+x;
    distance[i]=Math.min(distance[i],distance[i-1]+1,distance[i-width]+1,
      distance[i-width-1]+Math.SQRT2,distance[i-width+1]+Math.SQRT2);
  }
  for (let y=height-2;y>0;y--) for (let x=width-2;x>0;x--) {
    const i=y*width+x;
    distance[i]=Math.min(distance[i],distance[i+1]+1,distance[i+width]+1,
      distance[i+width-1]+Math.SQRT2,distance[i+width+1]+Math.SQRT2);
  }
  return distance;
}

const spokes=Array.from({length:12},(_,i)=>{
  const theta=i*Math.PI/6;
  return {x:Math.cos(theta),z:Math.sin(theta),cos:Math.cos(2*theta),sin:Math.sin(2*theta)};
});

const toneProbes=[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]];

function crownTone(sample,x,z,radius) {
  const colors=[];
  const spacing=Math.min(2.3,radius*.38);
  for (const [a,b] of toneProbes) {
    const rgb=sample(x+a*spacing,z+b*spacing);
    if (!rgb) continue;
    const [r,g,v]=rgb;
    // Chromaticity is less sensitive to brightness than the raw aerial RGB.
    // Reject deep shadow, bright reflections and samples outside foliage.
    if (g<55 || g>192 || g-r<1.8 || g-v<8) continue;
    colors.push((r-v)/(g+14));
  }
  if (colors.length<6) return 0;
  colors.sort((a,b)=>a-b);
  if (colors.at(-2)-colors[1]>.18) return 0;
  const middle=colors[colors.length>>1];
  return Math.round(clamp((middle-.09)*17,-3,3));
}

function outlineFit({scores,width,height},col,row,radius) {
  if (radius<3.4) return null;
  const reach=Math.min(11.5,radius*1.85+2);
  const margin=reach/STEP+1;
  if (col<margin || row<margin || col>=width-margin || row>=height-margin) return null;
  const signal=(x,z)=>{
    const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,k=j*width+i;
    return scores[k]*(1-a)*(1-b)+scores[k+1]*a*(1-b)+scores[k+width]*(1-a)*b+scores[k+width+1]*a*b;
  };
  const lengths=[];
  for (const direction of spokes) {
    const value=d=>signal(col+direction.x*d/STEP,row+direction.z*d/STEP);
    let edge=0;
    let previous=value(0);
    for (let distance=1;distance<=reach;distance++) {
      const next=value(distance);
      if (previous>.34 && next<=.34 && value(distance+1)<=.34) {
        edge=distance-1+(previous-.34)/(previous-next);
        break;
      }
      previous=next;
    }
    // Each axis needs both edges. A connected woodland interior is often
    // well evidenced as foliage but cannot support the shape of one crown.
    if (edge<2.45) return null;
    lengths.push(edge);
  }
  let average=0,cosine=0,sine=0;
  const axes=[];
  for (let i=0;i<6;i++) {
    const a=lengths[i],b=lengths[i+6];
    const distance=(a+b)*.5;
    if (Math.abs(a-b)>Math.max(1.8,distance*.5)) return null;
    const inverse=1/(distance*distance);
    const {cos,sin}=spokes[i];
    average+=inverse/6;cosine+=inverse*cos/3;sine+=inverse*sin/3;
    axes.push(distance);
  }
  const swing=Math.hypot(cosine,sine);
  if (swing>=average) return null;
  const major=1/Math.sqrt(average-swing),minor=1/Math.sqrt(average+swing);
  const aspect=major/minor;
  if (aspect<1.16 || aspect>1.85 || major>10 || minor<2.45) return null;
  const residual=axes.reduce((sum,distance,i)=>{
    const {cos,sin}=spokes[i];
    const predicted=1/Math.sqrt(average+cosine*cos+sine*sin);
    return sum+Math.abs(predicted/distance-1);
  },0)/axes.length;
  if (residual>.13) return null;
  const rotation=.5*Math.atan2(-sine,-cosine);
  // Preserve the size budget for a crown while fitting its relative widths.
  // Heights remain representative because these crops provide no elevation.
  const scale=clamp(radius/Math.sqrt(major*minor),.84,1.04);
  return [Math.round(major*scale*10)/10,Math.round(minor*scale*10)/10,Math.round(rotation*100)/100];
}

export function interpretVegetation(vectors,bounds,imageryBounds,sample,features=vegetationContext(vectors,imageryBounds)) {
  const evidence=opticalEvidence(sample,imageryBounds,features);
  if (!evidence) return {canopies:[],clearTurf:null};
  const {startX,startZ,width,height,scores,dense}=evidence;
  const distance=interiorDistance(scores,width,height), candidates=[];
  const ownershipMargin=[bounds[0]-8,bounds[1]-8,bounds[2]+8,bounds[3]+8];
  for (let row=1;row<height-1;row++) for (let col=1;col<width-1;col++) {
    const i=row*width+col;
    const depth=distance[i];
    if (depth<(dense[i] ? .98 : 1.4)) continue;
    const x=startX+col*STEP,z=startZ+row*STEP;
    if (!contains(ownershipMargin,x,z)) continue;
    const grove=Boolean(dense[i]);
    const radius=clamp(depth*STEP*(grove?1.26:1.18)+.25,grove?3.45:2.6,6.3);
    candidates.push({x,z,col,row,radius,grove,score:scores[i],priority:scores[i]+Math.min(depth,4)*.04});
  }
  candidates.sort((a,b)=>b.priority-a.priority || a.z-b.z || a.x-b.x);

  const accepted=spatialBins(imageryBounds), byCell=new Map(), overflow=[];
  for (const candidate of candidates) {
    const {x,z,radius,grove}=candidate;
    if (features.blocked(x,z,radius) || accepted.at(x,z).some(p=>
      (p.x-x)**2+(p.z-z)**2<Math.max(grove?4.1:5,(radius+p.radius)*(grove && p.grove ? .53 : .75))**2)) continue;
    accepted.add({x,z,radius,grove},[x,z,x,z],12);
    if (!contains(bounds,x,z)) continue;
    const cell=`${Math.floor(x/BUDGET_CELL)},${Math.floor(z/BUDGET_CELL)}`;
    const cellRecords=byCell.get(cell) ?? [];
    if (cellRecords.length<7) {
      cellRecords.push(candidate);
      byCell.set(cell,cellRecords);
    } else if (overflow.length<MAX_CANOPIES) overflow.push(candidate);
  }
  // Retain strong samples across the chunk before filling the remaining
  // budget. One dense grove must not use every slot in a leafy scene.
  const selected=[];
  for (let slot=0;slot<7;slot++) for (const cell of byCell.values()) {
    if (cell[slot] && selected.length<MAX_CANOPIES) selected.push(cell[slot]);
  }
  selected.push(...overflow.slice(0,MAX_CANOPIES-selected.length));
  const records=selected.map(({x,z,col,row,radius,score})=>{
    // RGB can locate crown-like patches but cannot measure tree height.
    const height=clamp(radius*2.45+1.7,7,19);
    const shape=outlineFit(evidence,col,row,radius);
    const tone=crownTone(sample,x,z,radius);
    return [x,z,Math.round(radius*10)/10,Math.round(height*10)/10,Math.round(score*1000)/1000,tone,...(shape ?? [])];
  });
  return {canopies:records,clearTurf:clearTurfMask(bounds,evidence)};
}
