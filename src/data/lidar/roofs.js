// Roof shape of one footprint from its returns: robust heights and up to eight fitted planes.
import {hashPoint,rng} from '../../core/rng.js';
import {heightCells} from './cells.js';

const MAX_PLANES=8,TOLERANCE=.16;

/** Least squares y = a*x + b*z + c over `list` (indices into x,z,y). null when the points are collinear. */
export function fitPlane(x,z,y,list) {
  const n=list.length;
  if (n<3) return null;
  let mx=0,mz=0,my=0;
  for (const i of list) {mx+=x[i];mz+=z[i];my+=y[i];}
  mx/=n;mz/=n;my/=n;
  let xx=0,zz=0,xz=0,xy=0,zy=0;
  for (const i of list) {
    const u=x[i]-mx,v=z[i]-mz,w=y[i]-my;
    xx+=u*u;zz+=v*v;xz+=u*v;xy+=u*w;zy+=v*w;
  }
  const det=xx*zz-xz*xz;
  if (det<1e-6*Math.max(1,(xx+zz)**2)) return null;
  const a=(xy*zz-zy*xz)/det,b=(zy*xx-xy*xz)/det;
  return {a,b,c:my-a*mx-b*mz};
}

export function convexHull(list) {
  const sorted=[...list].sort((p,q)=>p[0]-q[0] || p[1]-q[1]);
  if (sorted.length<3) return sorted;
  const half=input=>{
    const out=[];
    for (const p of input) {
      while (out.length>1) {
        const [ax,az]=out.at(-2),[bx,bz]=out.at(-1);
        if ((bx-ax)*(p[1]-az)-(bz-az)*(p[0]-ax)>0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted),...half(sorted.reverse())];
}
export const ringArea=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return sum+x*b-a*z;},0))/2;

/** Grid-linked components of `list`; the biggest first. */
function biggestPatch(x,z,list,reach) {
  const cells=new Map(),key=(a,b)=>a*100003+b;
  for (const i of list) {
    const k=key(Math.floor(x[i]/reach),Math.floor(z[i]/reach));
    if (!cells.has(k)) cells.set(k,[]);
    cells.get(k).push(i);
  }
  let best=[];
  const seen=new Set();
  for (const start of cells.keys()) {
    if (seen.has(start)) continue;
    const stack=[start],patch=[];
    seen.add(start);
    while (stack.length) {
      const k=stack.pop();
      for (const i of cells.get(k)) patch.push(i);
      for (const a of [-1,0,1]) for (const b of [-1,0,1]) {
        const q=k+a*100003+b;
        if (cells.has(q) && !seen.has(q)) {seen.add(q);stack.push(q);}
      }
    }
    if (patch.length>best.length) best=patch;
  }
  return best;
}

/** Sequential planes by locally seeded consensus. Deterministic for a given point order and seed. */
export function segmentPlanes(x,z,y,{seed=1,spacing=.8,minPoints=8,maxPlanes=MAX_PLANES,tolerance=TOLERANCE}={}) {
  const random=rng(seed),planes=[];
  let left=Array.from(x,(_,i)=>i);
  const total=left.length,floor=Math.max(minPoints,total*.035),reach=Math.max(1.6,spacing*2.4);
  while (planes.length<maxPlanes && left.length>=floor) {
    let best=null,bestScore=0;
    const tries=Math.min(48,12+left.length);
    for (let t=0;t<tries;t++) {
      const i=left[Math.floor(random()*left.length)],near=[];
      for (const k of left) if (Math.abs(x[k]-x[i])<reach && Math.abs(z[k]-z[i])<reach) near.push(k);
      if (near.length<4) continue;
      const plane=fitPlane(x,z,y,near);
      if (!plane || Math.hypot(plane.a,plane.b)>2.4) continue;
      let score=0;
      for (const k of left) {
        const r=Math.abs(plane.a*x[k]+plane.b*z[k]+plane.c-y[k]);
        if (r<tolerance) score+=1-.5*r/tolerance;
      }
      if (score>bestScore) {bestScore=score;best=plane;}
    }
    if (!best || bestScore<floor*.6) break;
    let members=[];
    for (let round=0;round<3;round++) {
      const lean=Math.hypot(best.a,best.b,1);
      members=left.filter(k=>Math.abs(best.a*x[k]+best.b*z[k]+best.c-y[k])<tolerance*lean);
      members=biggestPatch(x,z,members,reach);
      const next=fitPlane(x,z,y,members);
      if (!next) break;
      best=next;
    }
    if (members.length<floor) {
      // Too small to stand alone: set it aside so the search can move on.
      const drop=new Set(members.length?members:left.slice(0,4));
      left=left.filter(k=>!drop.has(k));
      continue;
    }
    planes.push({...best,members});
    const taken=new Set(members);
    left=left.filter(k=>!taken.has(k));
  }
  // Ridges are claimed by whichever plane came first: give each point to its closest plane among its neighbours.
  const all=planes.flatMap(p=>p.members),share=planes.map(()=>[]);
  const boxes=planes.map(({members})=>{
    const b=[Infinity,Infinity,-Infinity,-Infinity];
    for (const i of members) {b[0]=Math.min(b[0],x[i]);b[1]=Math.min(b[1],z[i]);b[2]=Math.max(b[2],x[i]);b[3]=Math.max(b[3],z[i]);}
    return b;
  });
  for (const i of all) {
    let pick=-1,error=Infinity;
    planes.forEach((p,k)=>{
      const b=boxes[k];
      if (x[i]<b[0]-.3 || x[i]>b[2]+.3 || z[i]<b[1]-.3 || z[i]>b[3]+.3) return;
      const r=Math.abs(p.a*x[i]+p.b*z[i]+p.c-y[i]);
      if (r<error) {error=r;pick=k;}
    });
    share[pick].push(i);
  }
  return planes.map((p,k)=>({...(fitPlane(x,z,y,share[k]) ?? p),members:share[k]})).filter(p=>p.members.length>=floor*.6);
}

const quantile=(sorted,q)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*q))];

/**
 * `list` are indices of points standing in the footprint. Heights are metres above `ground`, plus absolute *Y.
 * confidence runs 0..1; under about .45 the footprint was too sparse or tree covered to trust its planes.
 */
export function measureRoof(points,list,building,ground,profile) {
  const raised=list.filter(i=>points.hag[i]>1.8 && points.hag[i]<320);
  const footprint=building.area ?? ringArea(building.outer);
  if (list.length>=12 && raised.length<list.length*.25) return {absent:true};
  if (raised.length<10) return null;
  const roofClass=raised.filter(i=>points.cls[i]===6);
  const classed=profile.buildings && roofClass.length>=Math.max(10,raised.length*.3);
  const hard=classed?roofClass:raised.filter(i=>!(points.cls[i]>=3 && points.cls[i]<=5) && points.rn[i]===points.nr[i]);
  if (hard.length<10) return null;
  let multi=0;
  for (const i of raised) multi+=Number(points.nr[i]>1);
  multi/=raised.length;
  const step=Math.max(1,Math.ceil(hard.length/1400)),used=hard.filter((_,i)=>i%step===0);
  const x=Float64Array.from(used,i=>points.x[i]),z=Float64Array.from(used,i=>points.z[i]),y=Float64Array.from(used,i=>points.y[i]);
  const spacing=Math.sqrt(footprint/used.length);
  const [cx,cz]=[(building.box[0]+building.box[2])/2,(building.box[1]+building.box[3])/2];
  const planes=segmentPlanes(x,z,y,{seed:hashPoint(cx,cz,31),spacing});
  const held=new Set(planes.flatMap(p=>p.members));
  const fitted=held.size/used.length;
  // Rough leftovers (branches, equipment) do not set eave or ridge when planes explain most of the roof.
  const heights=(fitted>.5?[...held]:[...y.keys()]).map(i=>y[i]).sort((a,b)=>a-b);
  const all=[...y].sort((a,b)=>a-b);
  const localHeights=used.map(i=>points.hag[i]).sort((a,b)=>a-b);
  const perPoint=footprint/used.length;
  const described=planes.map(({a,b,c,members})=>{
    const pitch=Math.atan(Math.hypot(a,b))*180/Math.PI;
    return {a,b,c,area:Math.min(footprint,members.length*perPoint),pitch,
      // Compass bearing the surface faces, downslope; north is -z.
      azimuth:pitch<2?null:(Math.atan2(-a,b)*180/Math.PI+360)%360,
      polygon:convexHull(members.map(i=>[x[i],z[i]])),points:members.length};
  }).sort((a,b)=>b.area-a.area);
  const sum=described.reduce((s,p)=>s+p.area,0) || 1;
  const pitched=described.filter(p=>p.pitch>=9),pitchedShare=pitched.reduce((s,p)=>s+p.area,0)/sum;
  const flat=pitchedShare<.45;
  const eaveY=Math.max(eaveHeight(planes,y,used.length,flat) ?? quantile(heights,.06),ground+2),ridgeY=Math.max(eaveY,quantile(heights,.97));
  const coverage=Math.min(1,used.length*Math.min(3,perPoint)/Math.max(12,footprint*.8));
  const enough=Math.min(1,used.length/40);
  const confidence=Math.max(0,Math.min(1,(.25+.75*fitted)*(1-.75*Math.max(0,multi-.1))*(.4+.6*enough)*(classed?1:.9)*coverage));
  const roofShare=roofClass.length/raised.length,groundShare=list.reduce((n,i)=>n+Number(points.cls[i]===2),0)/list.length;
  return {ground,eave:eaveY-ground,ridge:ridgeY-ground,p95:quantile(all,.95)-ground,eaveY,ridgeY,
    shape:flat?'flat':'pitched',flat,axis:flat?null:ridgeAxis(pitched),pitch:pitched[0]?.pitch ?? described[0]?.pitch ?? 0,
    planes:described,cells:heightCells(points,hard,building),confidence,points:used.length,treeCover:multi,fitted,roofShare,groundShare,
    localHeight:quantile(localHeights,.8),roofCoverage:Math.min(1,described.reduce((s,p)=>s+Math.min(p.area,ringArea(p.polygon)),0)/footprint)};
}

/** The low edge of the planes that make up the roof proper; a porch or a hedge does not count. */
function eaveHeight(planes,y,total,flat) {
  let best=null;
  for (const {members} of planes) {
    if (members.length<total*(flat?.22:.08)) continue;
    const edge=quantile(members.map(i=>y[i]).sort((a,b)=>a-b),flat?.15:.05);
    best=best===null?edge:Math.min(best,edge);
  }
  return best;
}

/** Direction of the ridge as an angle in [0,pi): atan2(dz,dx). Opposing slopes vote together. */
function ridgeAxis(planes) {
  let sin=0,cos=0;
  for (const {a,b,area} of planes) {
    const along=Math.atan2(a,-b); // perpendicular to the gradient (a,b)
    sin+=area*Math.sin(2*along);
    cos+=area*Math.cos(2*along);
  }
  const angle=Math.atan2(sin,cos)/2;
  return (angle+Math.PI)%Math.PI;
}
