import {contains,inside,insidePolygon} from './geography.js';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const at=(p,u,d)=>[p[0]+u[0]*d,p[1]+u[1]*d];
const perpendicular=u=>[-u[1],u[0]];
const unit=v=>{const m=Math.hypot(...v);return v.map(x=>x/m);};
const supports=(p,polygons)=>polygons.some(shape=>insidePolygon(...p,shape));

// Find substantial sides along the foul territory. A short mapped chamfer
// behind home is common, so intersect the extensions of those sides.
function foulCorners(outer) {
  const corners=[];
  for (let i=0;i<outer.length;i++) for (let gap=0;gap<=1;gap++) {
    const point=outer[i], tail=outer[(i+gap)%outer.length];
    if (Math.hypot(...delta(point,tail))>13) continue;
    const a=delta(outer[(i+outer.length-1)%outer.length],point);
    const b=delta(outer[(i+gap+1)%outer.length],tail);
    const la=Math.hypot(...a), lb=Math.hypot(...b);
    if (Math.min(la,lb)<25) continue;
    const u=unit(a), v=unit(b), skew=dot(u,v);
    if (Math.abs(skew)>.24) continue;
    const origin=at(point,u,cross(delta(tail,point),v)/cross(u,v));
    if (Math.max(Math.hypot(...delta(origin,point)),Math.hypot(...delta(origin,tail)))>15) continue;
    const sign=Math.sign(cross(u,v));
    const normal=perpendicular(v).map(n=>-n*sign);
    const axis=unit([u[0]+normal[0],u[1]+normal[1]]);
    const other=perpendicular(axis).map(n=>n*sign);
    corners.push({origin,axis,other,mappedSkew:Math.abs(skew)});
  }
  return corners;
}

function soilSupport(point,axis,other,soil) {
  return [[0,0],[2,0],[-2,0],[0,2],[0,-2]].reduce((sum,[x,z])=>
    sum+Number(supports(at(at(point,axis,x),other,z),soil)),0)/5;
}

function foulLength(home,ray,inward,field,bounds) {
  // Keep the full strip just inside the mapped field and available terrain.
  for (let length=2;length<=180;length+=2) {
    const p=at(home,ray,length);
    if (!contains(bounds,...p) || !insidePolygon(...at(p,inward,-.65),field)) return length-2;
  }
  return 180;
}

function backstopPath(home,axis,other,spacing,field) {
  // Fit a representative backstop behind the plate, with both wings in
  // foul territory. Leave it absent where the mapped envelope is too tight.
  const point=(u,v)=>at(at(home,axis,u),other,v);
  for (const setback of [Math.min(6.6,spacing*.29),4.5,3.25]) {
    const shape=[[1.6,-setback],[-setback*.46,-setback],[-setback,-setback*.46],[-setback,1.6]].map(p=>point(...p));
    const supported=shape.slice(1).every((end,i)=>[0,.25,.5,.75,1].every(t=>
      insidePolygon(...end.map((value,j)=>shape[i][j]+(value-shape[i][j])*t),field)));
    if (supported) return shape;
  }
  return null;
}

export function fitBallfield(field,soil,bounds) {
  // A cropped infield can mimic a smaller diamond. Let a neighbouring chunk
  // handle the fit when its imagery contains the complete supporting outline.
  const inset=[bounds[0]+2,bounds[1]+2,bounds[2]-2,bounds[3]-2];
  if (!soil.length || soil.some(p=>p.outer.some(([x,z])=>!contains(inset,x,z)))) return null;
  const islands=soil.flatMap(p=>p.holes);
  const supportsSizes=/softball/i.test(field.sport)?[18.29,19.81]:[18.29,21.34,24.38,27.43];
  const candidates=[];
  for (const {origin,axis,other,mappedSkew} of foulCorners(field.outer)) {
    for (let x=2;x<=11;x+=1.5) for (let z=2;z<=11;z+=1.5) {
      const home=at(at(origin,axis,x),other,z);
      if (!supports(home,soil)) continue;
      for (const spacing of supportsSizes) {
        const first=at(home,axis,spacing), third=at(home,other,spacing);
        const second=at(first,other,spacing);
        const a=soilSupport(first,axis,other,soil), b=soilSupport(third,axis,other,soil);
        const c=soilSupport(second,axis,other,soil);
        if (Math.min(a,b,c)<.6) continue;
        const behind=at(at(home,axis,-4),other,-4);
        const beyond=at(at(second,axis,4),other,4);
        const farFirst=at(first,axis,5), farThird=at(third,other,5);
        if (![home,first,second,third,beyond].every(p=>insidePolygon(...p,field))) continue;
        const island=[[.42,.42],[.34,.34],[.34,.6],[.6,.34],[.6,.6]].filter(([u,v])=>{
          const point=at(at(home,axis,u*spacing),other,v*spacing);
          return islands.some(ring=>inside(...point,ring));
        }).length/5;
        const beyondSoil=soilSupport(beyond,axis,other,soil);
        if (island<.8 && beyondSoil>.4) continue;
        const score=(a+b+c)*.19+soilSupport(home,axis,other,soil)*.12+
          Math.max(1-beyondSoil,island*.88)*.13+
          (2-soilSupport(farFirst,axis,other,soil)-soilSupport(farThird,axis,other,soil))*.055+
          (1-soilSupport(behind,axis,other,soil))*.035-
          Math.abs(x-z)*.008-mappedSkew*.12;
        candidates.push({home,axis,other,spacing,score});
      }
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  const best=candidates[0];
  if (!best || best.score<.70) return null;
  const {home,axis,other,spacing,score}=best;
  // Similar shifts of the same fit are expected. A different home corner or
  // orientation with almost equal support makes it unsafe to choose a layout.
  const alternate=candidates.find(candidate=>
    (dot(axis,candidate.axis)<.94 && dot(axis,candidate.other)<.94) ||
    Math.hypot(...delta(home,candidate.home))>8);
  if (alternate && score-alternate.score<.07) return null;
  const lengths=[foulLength(home,axis,other,field,bounds),foulLength(home,other,axis,field,bounds)];
  if (Math.min(...lengths)<spacing+3) return null;
  return {home,axis,other,spacing,lengths,score,backstop:backstopPath(home,axis,other,spacing,field),
    provenance:'representative-map-and-naip-fit'};
}
