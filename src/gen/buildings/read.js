// Read: what the sources show of one building, as plain observations with confidences.
import {inside} from './poly.js';
import {ownPlanes} from './forms.js';

export const TRUST=.45;
// Up to this size a roof is a home's or its garage's, and is looked for among the trees.
const DOMESTIC=620;

/**
 * LiDAR roof -> {ground, eave, ridge, flat, pitch, axis, confidence, good, levels, planes (building frame)} or null.
 * Plane heights are metres above `ground`: y = a*u + b*v + c.
 */
export function readRoof(roof,frame,footArea) {
  if (!roof || roof.points<10) return null;
  const sure=roof.confidence>=TRUST,home=footArea<DOMESTIC,all=!sure && !home?[]:roof.planes.map(p=>({
    a:p.a*frame.c+p.b*frame.s,b:-p.a*frame.s+p.b*frame.c,c:p.a*frame.cx+p.b*frame.cz+p.c-roof.ground,
    area:p.area,pitch:p.pitch,poly:p.polygon.map(q=>frame.local(q[0],q[1])),
  })).filter(p=>p.pitch<62 && p.poly.length>2);
  // Crowns over a roof spoil the trust in the whole cloud, not in the planes under them: where the house's own planes still
  // cover half of it, they are its roof.
  const own=home?ownPlanes(all,footArea):[],cover=own.reduce((s,p)=>s+p.area,0)/footArea;
  const through=!sure && cover>.3 && own[0].area>footArea*.15,good=sure || through,planes=!good?[]:through?own:all;
  // Ridge direction relative to the building's own long axis, folded to the nearest of its two axes.
  let axis=null;
  if (roof.axis!==null && roof.axis!==undefined && Number.isFinite(roof.axis)) {
    const t=Math.abs(((roof.axis-frame.angle)%Math.PI+Math.PI)%Math.PI);
    axis=Math.min(t,Math.PI-t)<Math.PI/4?'u':'v';
  }
  const top=through?Math.max(...own.map(p=>p.hi)):roof.ridge,eave=through?Math.max(2,Math.min(...own.filter(p=>p.area>footArea*.08 || p===own[0]).map(p=>p.lo))):roof.eave;
  const pitched=own.filter(p=>p.pitch>=9),flat=through?pitched.reduce((s,p)=>s+p.area,0)<.45*cover*footArea:roof.flat;
  return {ground:roof.ground,eave:flat && good?mainDeck(planes,eave):eave,ridge:Math.max(top,eave),p95:roof.p95,flat,pitch:through?(pitched[0] ?? own[0]).pitch:roof.pitch,axis,peaks:roof.peaks,
    density:roof.points/footArea,uncertainTip:roof.uncertainTip,
    confidence:roof.confidence,good,through:through || undefined,tree:roof.treeCover ?? 0,planes,own,cells:roof.cells ?? null,...(roof.low && {low:roof.low}),dots:good && roof.dots?dotsIn(roof.dots,frame):null,loose:!good && home && roof.dots?dotsIn(roof.dots,frame):null,levels:flat && good?readLevels(planes,footArea):null};
}

/** The foot of a flat roof, where a strip of something low beside it (a porch, a yard, an ell) was taken for it: the height most of it has. */
function mainDeck(planes,eave) {
  const ys=roofSamples({planes},()=>true).map(q=>q[2]).sort((a,b)=>a-b),mid=ys[ys.length>>1];
  return ys.length>=12 && mid>eave+1.5 && ys.filter(y=>y<mid-1.5).length<ys.length*.35?mid:eave;
}

/** Single returns of a roof in the building's own frame: [[u,v,metres above its ground]...]. */
function dotsIn(dots,frame) {
  const out=[];
  for (let i=0;i<dots.length;i+=3) {const [u,v]=frame.local(dots[i],dots[i+1]);out.push([u,v,dots[i+2]]);}
  return out;
}

// Flat roofs at clearly different heights, lowest first.
function readLevels(planes,footArea) {
  const flat=planes.filter(p=>p.pitch<9 && p.area>Math.max(28,footArea*.035)).map(p=>{
    let y=0;
    for (const [u,v] of p.poly) y+=p.a*u+p.b*v+p.c;
    return {y:y/p.poly.length,area:p.area,poly:p.poly};
  }).sort((m,n)=>m.y-n.y);
  const out=[];
  for (const f of flat) {
    const l=out.find(o=>Math.abs(o.y-f.y)<1.1);
    if (l) {l.y=(l.y*l.area+f.y*f.area)/(l.area+f.area);l.area+=f.area;l.parts.push(f);}
    else out.push({y:f.y,area:f.area,parts:[f]});
  }
  return out;
}

/**
 * Even samples over the measured planes: [[u,v,y,weight]...]. Plane outlines are convex hulls, so where
 * several claim a spot only an agreement is kept. Deterministic.
 */
export function roofSamples(obs,isInside,limit=170) {
  const boxes=obs.planes.map(p=>{
    let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
    for (const [u,v] of p.poly) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    return [u0,v0,u1,v1];
  });
  if (!boxes.length) return [];
  const U0=Math.min(...boxes.map(b=>b[0])),V0=Math.min(...boxes.map(b=>b[1])),U1=Math.max(...boxes.map(b=>b[2])),V1=Math.max(...boxes.map(b=>b[3]));
  const step=Math.max(.75,Math.sqrt((U1-U0)*(V1-V0)/limit)),sure=[],loose=[];
  for (let v=V0+step/2;v<V1;v+=step) for (let u=U0+step/2;u<U1;u+=step) {
    if (!isInside(u,v)) continue;
    let lo=Infinity,hi=-Infinity,n=0;
    obs.planes.forEach((p,i)=>{
      const b=boxes[i];
      if (u<b[0] || v<b[1] || u>b[2] || v>b[3] || !inside(u,v,p.poly)) return;
      const y=p.a*u+p.b*v+p.c;
      lo=Math.min(lo,y);hi=Math.max(hi,y);n++;
    });
    if (!n) continue;
    if (hi-lo<.25) sure.push([u,v,(lo+hi)/2,1]);
    else if (n===2) loose.push([u,v,lo,.25]);
  }
  return sure.length>loose.length*.4?sure:[...sure,...loose];
}
