// One plan per lot: one axis, one slant, one pitch, one phase, and across the lot the bands where rows of stalls stand.
// Inputs are what every tile touching the lot holds alike (its whole outline, the mapped aisles, the photograph over the
// whole lot), so the plan is the same in all of them; a worker keeps it for the next tile.
// Axis: mapped aisles first, then the photograph's lines, then the outline. Bands: the photograph, else the aisles, else the
// ordinary packing of the outline (perimeter rows, double rows between aisles).
import {hashString} from '../../../core/rng.js';
import {aislePockets} from './pockets.js';
import {lineEvidence,peaks,project,bestPitch,across,phaseOf,wrap,turn,DEG} from './read-lot.js';

export const DEPTH=5.5,AISLE=7.3,PITCH=2.74;
/** A lot whose photograph shows its stall lines this clearly (comb strength) shows every row it has. */
const CLEAR=12;
const SURE=2.6,KEEP=400,VERSION=1;
const plans=new Map();

const insideAny=(polys,x,z)=>polys.some(p=>x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && inRing(x,z,p.outer) && !(p.holes ?? []).some(h=>inRing(x,z,h)));
function inRing(x,z,ring) {
  let a=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [xi,zi]=ring[i],[xj,zj]=ring[j];if ((zi>z)!==(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi) a=!a;}
  return a;
}

/** Mapped aisles of a lot: segments [{ax,az,bx,bz,l,a}] whose middle lies in it. roads: tile.vectors.roads. */
export function aislesOf(lot,roads) {
  const out=[];
  for (const r of roads) {
    if (r.cls!=='service' || r.bridge || r.tunnel || !(r.service==='parking_aisle' || !r.service)) continue;
    if (r.box[2]<lot.box[0] || r.box[0]>lot.box[2] || r.box[3]<lot.box[1] || r.box[1]>lot.box[3]) continue;
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],l=Math.hypot(bx-ax,bz-az);
      if (l<3 || !insideAny(lot.polys,(ax+bx)/2,(az+bz)/2)) continue;
      out.push({ax,az,bx,bz,l,a:wrap(Math.atan2(bz-az,bx-ax)),mapped:r.service==='parking_aisle'});
    }
  }
  return out;
}

/** Length-weighted direction of the aisles, or null: {a, share, length}. */
function aisleAxis(aisles) {
  const bins=new Float64Array(180);
  let total=0;
  for (const s of aisles) {const b=Math.floor(s.a/DEG)%180;for (let k=-3;k<=3;k++) bins[(b+k+180)%180]+=s.l*(4-Math.abs(k));total+=s.l;}
  if (total<24) return null;
  let best=0;
  for (let k=1;k<180;k++) if (bins[k]>bins[best]) best=k;
  const peak=(best+.5)*DEG;
  let sx=0,sz=0,along=0;
  for (const s of aisles) if (turn(s.a,peak)<7*DEG) {sx+=Math.cos(2*s.a)*s.l;sz+=Math.sin(2*s.a)*s.l;along+=s.l;}
  // Cross aisles run square to the rows: they count for the axis too.
  let cross=0;
  for (const s of aisles) if (turn(s.a,peak+Math.PI/2)<7*DEG) cross+=s.l;
  return {a:wrap(Math.atan2(sz,sx)/2),share:(along+cross)/total,length:along};
}

/** The outline's own way: edges by length, rows along the longer side of the lot. */
export function outlineAxis(polys) {
  const bins=new Float64Array(90);
  for (const p of polys) {
    const ring=p.outer;
    for (let i=0;i<ring.length;i++) {
      const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length],l=Math.hypot(a-x,b-z);
      if (l<2) continue;
      const deg=((Math.atan2(b-z,a-x)/DEG)%90+90)%90;
      for (let k=-2;k<=2;k++) bins[(Math.round(deg)+k+90)%90]+=l*(3-Math.abs(k));
    }
  }
  let best=0;
  for (let k=1;k<90;k++) if (bins[k]>bins[best]) best=k;
  const t=best*DEG,[u0,v0,u1,v1]=spanOf(polys,t);
  return u1-u0>=v1-v0?t:wrap(t+Math.PI/2);
}
/** [u0,v0,u1,v1] of the outline in the frame of theta. */
export function spanOf(polys,theta) {
  const c=Math.cos(theta),s=Math.sin(theta);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const p of polys) for (const [x,z] of p.outer) {const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  return [u0,v0,u1,v1];
}

/** Which photograph a block is, for keys of what is read from it: kind (naip, basemap) and survey (data/imagery.js). */
export const photoOf=b=>b?`${b.source} ${b.survey ?? b.from ?? ''}${b.stamp?'@'+b.stamp:''}`:'-';

/** Preserve positions, including holes. The same set of surveys can cover different parts of a lot. */
export function photosUnder(blocks,box) {
  if (!blocks) return 'none';
  const at=k=>`${k}=${photoOf(blocks.get(k))}`;
  if (!box) return [...blocks.keys()].sort().map(at).join(';');
  const [w,n,e,s]=box,out=[];
  for (let z=Math.floor(n/512);z<=Math.floor(s/512);z++)
    for (let x=Math.floor(w/512);x<=Math.floor(e/512);x++) out.push(at(`${x},${z}`));
  return out.join(';');
}

/**
 * The plan of one lot, the same from every tile: {key, theta, c, s, alpha, pitch, phase, depth (along the stall), dv (across the band),
 * halves:[{v0,v1,head (+1: heads at v1),lean (-1,0,1),module}], source, strength, style}, or null where no row fits.
 * context: {roads, imagery, place (origin key), blocked(x,z) for the reading}.
 */
export function planGrid(lot,context) {
  const key=`${VERSION}|${context.place}|${lot.key}|${photosUnder(context.imagery?.blocks,lot.box)}|${lot.polys.length}|${lot.box.map(v=>Math.round(v*10)).join(',')}|${lot.whole?lot.capacity || 0:0}`;
  if (context.place && plans.has(key)) return plans.get(key);
  const plan=makeGrid(lot,context);
  if (context.place) {
    if (plans.size>KEEP) plans.delete(plans.keys().next().value);
    plans.set(key,plan);
  }
  return plan;
}

function makeGrid(lot,{roads,imagery,evidence,blocked}) {
  if (!lot.mapped && !lot.whole) return null;
  const aisles=aislesOf(lot,roads),byAisle=aisleAxis(aisles),outline=outlineAxis(lot.polys);
  const ev=lineEvidence(lot.polys,imagery,{blocked});
  // Which ways to try: the aisles' alone (the photograph may only refine it), else the photograph's peaks and the outline's.
  const tries=[];
  const add=t=>{t=wrap(t);if (!tries.some(q=>turn(q,t)<1.2*DEG)) tries.push(t);};
  const marks=ev?peaks(ev.hist,4):[];
  if (byAisle && byAisle.share>.55) {
    add(byAisle.a);
    // Mapped aisles can be drawn some degrees off the paint: the photograph's own way, if near, is tried too.
    for (const m of marks) for (const t of [m.a,m.a+Math.PI/2]) if (turn(t,byAisle.a)<10*DEG) add(t);
  } else {
    for (const m of marks) {add(m.a);add(m.a+Math.PI/2);}
    add(outline);add(outline+Math.PI/2);
  }
  let best=null;
  if (ev && ev.pixels.length>150) for (const theta of tries) {
    // Square stalls, and any slant the photograph shows lines at.
    const slants=[Math.PI/2];
    for (const m of marks) {
      const d=wrap(m.a-theta),alpha=d<Math.PI/2?d:Math.PI-d;
      if (alpha>32*DEG && alpha<82*DEG && !slants.some(a=>Math.abs(a-alpha)<2*DEG)) slants.push(alpha);
    }
    // For one way of the rows, the slant whose lines line up most (a slant must clearly beat square stalls); then the way
    // whose comb stands out most.
    let pick=null;
    for (const alpha of slants) {
      const list=project(ev.pixels,theta,alpha),sin=Math.sin(alpha);
      const found=bestPitch(list,2.3/sin,3.35/sin);
      if (!found) continue;
      const weight=found.power*(alpha<Math.PI/2-1e-3?.8:1);
      if (!pick || weight>pick.weight) pick={theta,alpha,list,...found,weight,score:found.strength};
    }
    if (pick && (!best || pick.score>best.score)) best=pick;
  }
  // A pixel's own direction is rough: the slant is the one at which the lines line up best.
  if (best && best.alpha<Math.PI/2-1e-3) for (const step of [2*DEG,DEG,DEG/2]) for (const a of [best.alpha-step,best.alpha+step]) {
    if (a<30*DEG || a>84*DEG) continue;
    const list=project(ev.pixels,best.theta,a,12*DEG),sin=Math.sin(a),found=bestPitch(list,2.3/sin,3.35/sin);
    if (found && found.power>best.power) best={theta:best.theta,alpha:a,list,...found,weight:found.power*.8,score:found.strength};
  }
  const sure=best && best.score>=SURE;
  let theta=sure?best.theta:byAisle && byAisle.share>.55?byAisle.a:tries.length && ev && best && best.score>=1.8?best.theta:outline;
  const alpha=sure?best.alpha:Math.PI/2,sin=Math.sin(alpha);
  let pitch=sure?best.pitch:PITCH;
  let halves=null,source='outline',phase=0,dv=DEPTH*sin+0;
  if (sure) {
    const read=bandsOf(best.list,ev.cells,theta,alpha,pitch,lot);
    if (read) {halves=read.halves;dv=read.dv;source='photo';}
  }
  // In a weak photograph an occupied half can disappear from the line
  // histogram. Repeated mapped drives still locate the complete modules.
  if (imagery && lot.mapped && byAisle && (!sure || best.score<CLEAR) && alpha===Math.PI/2) {
    const lanes=aisles.filter(q=>q.mapped && turn(q.a,theta)<5*DEG);
    const regular=fromAisles(lanes,theta,lot,DEPTH,6.6);
    if (regular?.length>=5 && lanes.reduce((s,l)=>s+l.l,0)>50) {
      // A detached wing of the same lot may have no mapped aisles.
      // At a boundary there can be a second painted half beyond the
      // outermost mapped aisle. Keep it attached to its shared spine.
      for (const h of halves ?? []) {
        const v=h.head>0?h.v1:h.v0;
        const mate=regular.find(m=>m.head===-h.head && Math.abs((m.head>0?m.v1:m.v0)-v)<1.25);
        if (!mate || regular.some(q=>q!==mate && q.v0<h.v1+4.8 && q.v1>h.v0-4.8)) continue;
        const spine=mate.head>0?mate.v1:mate.v0;
        regular.push({...h,v0:h.head>0?spine-DEPTH:spine,v1:h.head>0?spine:spine+DEPTH,module:mate.module});
      }
      const separate=(halves ?? []).filter(h=>!regular.some(q=>q.v0<h.v1+4.8 && q.v1>h.v0-4.8));
      for (const h of separate) {
        const v=h.head>0?h.v1:h.v0;
        regular.push({...h,v0:h.head>0?v-DEPTH:v,v1:h.head>0?v:v+DEPTH,module:'photo'+h.module});
      }
      halves=regular.sort((a,b)=>a.v0-b.v0);dv=DEPTH;source='aisles';
    }
  }
  if (!halves && byAisle) {halves=fromAisles(aisles,theta,lot,dv);if (halves) source='aisles';}
  // Unmapped paving the photograph does not settle is laid along its drives (driveRuns), never packed by a guess at its outline.
  if (!halves && !lot.mapped) return null;
  if (!halves && lot.capacity && !sure && !aisles.length && theta===outline) {
    const fit=capacityFit(lot,theta,dv);
    if (fit) ({halves,theta,pitch,phase}=fit);
  }
  if (!halves) halves=fromOutline(lot,theta,dv);
  if (!halves?.length) return null;
  const c=Math.cos(theta),s=Math.sin(theta);
  // Where the lines fall: from the photograph over every row it shows.
  if (sure) {
    const headOf=q=>{
      for (const h of halves) if (q.v>=h.v0-.6 && q.v<=h.v1+.6 && (h.lean===q.lean || alpha>=Math.PI/2-1e-3)) return {v:h.head>0?h.v1:h.v0,cot:Math.cos(alpha)/sin*(q.lean || 0)};
      return null;
    };
    const found=phaseOf(best.list,pitch,headOf);
    if (found && found.sure>.08) phase=found.phase;
    // Which way each slanted half leans, by its own lines.
    if (alpha<Math.PI/2-1e-3) for (const h of halves) {
      let plus=0,minus=0;
      for (const q of best.list) if (q.v>=h.v0 && q.v<=h.v1) {if (q.lean===1) plus+=q.w;else if (q.lean===-1) minus+=q.w;}
      h.lean=plus>=minus?1:-1;
    }
  }
  const style=hashString(lot.key)%100<20?'hairpin':'single';
  const grid={key:lot.key,theta,c,s,alpha,pitch,phase,depth:dv/sin,dv,halves,source,strength:best?.score ?? 0,style};
  if (lot.mapped && imagery && source==='aisles' && halves.length>=5 && alpha===Math.PI/2) registerBanks(grid,lot,imagery);
  stripeLimits(grid,lot,imagery);
  grid.pockets=[];
  grid.runs=sideRuns(lot,roads,grid,ev);
  return grid;
}

/**
 * Sections of a lot whose rows run another way than its grid: a row each side of every straight mapped aisle that does
 * not run with the grid, read from the same photograph (pitch, slant, phase). Where the lot's photograph is clear a row
 * needs its support; where it is not, an aisle mapped as one has its rows. -> [{key, run:{u0,u1,v}, grid}] longest first.
 */
function sideRuns(lot,roads,main,ev) {
  const out=[],A=AISLE/2;
  for (const r of roads) {
    if (r.cls!=='service' || r.bridge || r.tunnel || !(r.service==='parking_aisle' || !r.service)) continue;
    if (r.box[2]<lot.box[0]-6 || r.box[0]>lot.box[2]+6 || r.box[3]<lot.box[1]-6 || r.box[1]>lot.box[3]+6) continue;
    for (const run of straightRuns(r.points,8,.5)) {
      const {ax,az,bx,bz,l}=run,own=wrap(Math.atan2(bz-az,bx-ax));
      // An aisle in the lot, or a lane along its edge that its rows face.
      if (!insideAny(lot.polys,(ax+bx)/2,(az+bz)/2) && !lot.polys.some(p=>ringNear(p.outer,(ax+bx)/2,(az+bz)/2,6))) continue;
      // An aisle along the lot's rows keeps the lot's axis; its rows are the grid's own where the grid has them.
      const parallel=main.source!=='outline' && turn(own,main.theta)<8*DEG,theta=parallel?main.theta:own;
      const c=Math.cos(theta),s=Math.sin(theta),v=(-ax*s+az*c-bx*s+bz*c)/2,ua=ax*c+az*s,ub=bx*c+bz*s,u0=Math.min(ua,ub),u1=Math.max(ua,ub);
      const key=`${lot.key}|a:${r.id ?? ''}:${Math.round(ax)},${Math.round(az)}`;
      // Even a parallel row may step back from its module where a short
      // bank has its own kerb. Keep these separate from the long runs.
      if (lot.mapped && r.service==='parking_aisle' && main.source==='aisles' && main.alpha===Math.PI/2)
        main.pockets.push(...aislePockets(lot,{u0,u1,v},{key,theta,c,s,pitch:PITCH,depth:DEPTH,alpha:Math.PI/2,style:main.style,source:'aisle'}));
      const sides=[{v0:v-A-DEPTH,v1:v-A,head:-1,lean:0,module:0},{v0:v+A,v1:v+A+DEPTH,head:1,lean:0,module:1}].filter(h=>!parallel ||
        !main.halves.some(m=>Math.abs((m.head>0?m.v0:m.v1)-(h.head>0?h.v0:h.v1))<2.6 || m.v0<h.v1-.5 && m.v1>h.v0+.5));
      if (!sides.length) continue;
      const read=readRun(ev,theta,u0,u1,sides,{alphas:[Math.PI/2,...(main.alpha<Math.PI/2-1e-3?[main.alpha]:[]),60*DEG,45*DEG],pitch:parallel?main.pitch:PITCH,phase:parallel?main.phase:0,keep:parallel});
      // An aisle mapped as one has rows each side wherever they fit, unless the lot's photograph shows its lines very clearly: then a
      // side without lines is empty paving (single rows facing their aisles are common). Faint lines say nothing either way. A lane the map does not call an aisle always needs the lines.
      let {halves}=read;
      if (r.service==='parking_aisle' && !(main.source==='photo' && main.strength>=CLEAR)) for (const h of sides) if (!halves.some(q=>q.module===h.module)) halves.push({...h,lean:halves[0]?.lean ?? 0});
      if (!halves.length) continue;
      out.push({key,run:{u0,u1,v},length:l,grid:runGrid(key,theta,read,halves,main.style,read.source ?? 'aisle')});
    }
  }
  return out.sort((a,b)=>b.length-a.length || (a.key<b.key?-1:1));
}
/**
 * What a slant asks of a module (US practice): square stalls 5.5 m deep on a 7.3 m two-way aisle; slanted ones a longer line
 * (about 6.1 m) whose depth across the row is less, on a one-way aisle that narrows with the slant (5.5 m at 60 degrees, 4 m at 45).
 */
export const depthFor=alpha=>alpha>=85*DEG?DEPTH:Math.max(4.2,6.1*Math.sin(alpha));
export const aisleFor=alpha=>alpha>=85*DEG?AISLE:alpha>=60*DEG?5.5+(alpha/DEG-60)/25*1.8:Math.max(3.8,4+(alpha/DEG-45)/15*1.5);
/** A plan for rows read along one run: halves set to the depth their slant asks. */
export function runGrid(key,theta,read,halves,style,source) {
  const {alpha,pitch,phase}=read,sin=Math.sin(alpha),dv=depthFor(alpha);
  for (const h of halves) {if (h.head>0) h.v1=h.v0+dv;else h.v0=h.v1-dv;}
  return {key,theta,c:Math.cos(theta),s:Math.sin(theta),alpha,pitch,phase,depth:dv/sin,dv,halves,source,strength:read.score ?? 0,style:style ?? (hashString(key)%100<20?'hairpin':'single')};
}

/**
 * Rows along one straight aisle or drive, from the photograph over their own bands: which sides show painted lines at a stall's
 * pitch, their slant, lean, pitch and phase. ev: line pixels covering the bands, or null. (Parked cars were tried as evidence: no
 * reading of them told a row of cars from shade, stains or bare paint well enough.)
 * keep: square rows keep the given pitch and phase (rows along an aisle of the lot's own grid).
 * -> {halves, alpha, pitch, phase, score, power, source}
 */
/** Slants to try for rows running at theta: square, and any the photograph's line directions show. */
export function slantsOf(ev,theta) {
  const out=[Math.PI/2];
  for (const m of ev?peaks(ev.hist,4):[]) {
    const d=wrap(m.a-theta),alpha=d<Math.PI/2?d:Math.PI-d;
    if (alpha>32*DEG && alpha<82*DEG && !out.some(a=>Math.abs(a-alpha)<2*DEG)) out.push(alpha);
  }
  return out;
}
export function readRun(ev,theta,u0,u1,sides,{alphas=null,pitch=PITCH,phase=0,keep=false}={}) {
  alphas ??=slantsOf(ev,theta);
  const c=Math.cos(theta),s=Math.sin(theta),lo=Math.min(...sides.map(h=>h.v0))-.5,hi=Math.max(...sides.map(h=>h.v1))+.5;
  const near=ev?ev.pixels.filter(p=>{const pu=p.x*c+p.z*s,pv=-p.x*s+p.z*c;return pu>u0-1 && pu<u1+1 && pv>lo && pv<hi;}):[];
  let best=null,alpha=Math.PI/2;
  if (near.length>=(u1-u0)*2) for (const a of alphas) {
    const list=project(near,theta,a),found=bestPitch(list,2.3/Math.sin(a),3.35/Math.sin(a));
    const score=found?found.strength*(a<Math.PI/2-1e-3?.85:1):0;
    if (found && (!best || score>best.score)) best={alpha:a,list,...found,score};
  }
  const halves=[];
  if (best && best.score>=2.8) {
    alpha=best.alpha;pitch=keep && alpha>=Math.PI/2-1e-3?pitch:best.pitch;
    for (const h0 of sides) {
      const h={...h0},mine=best.list.filter(q=>q.lean!==2 && q.v>=h.v0 && q.v<=h.v1),found=mine.length>=Math.min(60,(u1-u0)*1.1)?bestPitch(mine,best.pitch-.02,best.pitch+.02):null;
      if (!found || found.power<best.power/sides.length*.3) continue;
      if (alpha<Math.PI/2-1e-3) {let plus=0,minus=0;for (const q of mine) {if (q.lean===1) plus+=q.w;else if (q.lean===-1) minus+=q.w;}h.lean=plus>=minus?1:-1;}
      h.by='lines';halves.push(h);
    }
    if (halves.length && !(keep && alpha>=Math.PI/2-1e-3)) {
      const sin=Math.sin(alpha),found=phaseOf(best.list,pitch,q=>{for (const h of halves) if (q.v>=h.v0-.6 && q.v<=h.v1+.6 && (h.lean===q.lean || alpha>=Math.PI/2-1e-3)) return {v:h.head>0?h.v1:h.v0,cot:Math.cos(alpha)/sin*(q.lean || 0)};return null;});
      if (found && found.sure>.08) phase=found.phase;
    }
    if (!halves.length) {alpha=Math.PI/2;pitch=keep?pitch:PITCH;}
  }
  halves.sort((a,b)=>a.v0-b.v0);
  return {halves,alpha,pitch,phase,score:best?.score ?? 0,power:best?.power ?? 0,source:halves.length?'aisle-photo':null};
}
function ringNear(ring,x,z,r) {
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
    if (Math.hypot(ax+dx*t-x,az+dz*t-z)<r) return true;
  }
  return false;
}
/** Straight runs of a line, each at least `least` metres: [{ax,az,bx,bz,l}]. No point of a run strays `stray` m from its chord. */
export function straightRuns(pts,least,stray=.7) {
  const out=[];
  let i0=0;
  const take=j=>{
    const [ax,az]=pts[i0],[bx,bz]=pts[j],l=Math.hypot(bx-ax,bz-az);
    if (l<least) return;
    const ux=(bx-ax)/l,uz=(bz-az)/l;
    for (let k=i0+1;k<j;k++) if (Math.abs((pts[k][0]-ax)*-uz+(pts[k][1]-az)*ux)>stray) return;
    out.push({ax,az,bx,bz,l});
  };
  for (let i=2;i<pts.length;i++) {
    const a0=Math.atan2(pts[i0+1][1]-pts[i0][1],pts[i0+1][0]-pts[i0][0]),ai=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);
    if (turn(ai,a0)>5*DEG) {take(i-1);i0=i-1;}
  }
  if (pts.length>1) take(pts.length-1);
  return out;
}

/** Bands across the lot where the photograph shows a comb of stall lines: halves of rows, each with its head side. */
function bandsOf(list,cells,theta,alpha,pitch,lot) {
  const read=across(list,cells,theta,pitch);
  if (!read) return null;
  const {v0,bin,rows,spines,length}=read,n=rows.length,smooth=new Float64Array(n);
  for (let b=0;b<n;b++) {let s=0,k=0;for (let d=-1;d<=1;d++) if (b+d>=0 && b+d<n) {s+=rows[b+d];k++;}smooth[b]=s/k;}
  // How strong a row reads here: most bins are aisles and say nothing, so the measure is taken over those that say something.
  const valid=[];
  for (let b=0;b<n;b++) if (length[b]>=14 && smooth[b]>0) valid.push(smooth[b]);
  if (valid.length<6) return null;
  valid.sort((a,b)=>a-b);
  const ref=valid[Math.floor(valid.length*.8)],cut=ref*.36;
  if (!(ref>0)) return null;
  const spans=[];
  let start=-1;
  for (let b=0;b<=n;b++) {
    const on=b<n && smooth[b]>cut && length[b]>=6;
    if (on && start<0) start=b;
    if (!on && start>=0) {
      const last=spans.at(-1);
      if (last && start-last[1]<=2) last[1]=b;else spans.push([start,b]);
      start=-1;
    }
  }
  const widths=spans.map(([a,b])=>(b-a)*bin).filter(w=>w>=3);
  if (!widths.length) return null;
  // Depth of a row across the band, from rows that are clearly single or double.
  const est=[];
  for (const w of widths) {if (w>=8.4 && w<=13.6) est.push(w/2);else if (w>=4 && w<=6.8) est.push(w);}
  est.sort((a,b)=>a-b);
  const sin=Math.sin(alpha),dv=Math.max(4.4*Math.min(1,sin+.1),Math.min(6.4,est.length?est[est.length>>1]:DEPTH*sin));
  // A line along the rows (a spine or a head line) counts where it stands out of what is round it.
  const halves=[],spineAt=(a,b)=>{
    let best=-1,at=(a+b)/2,sum=0,count=0;
    for (let k=Math.floor((a-v0)/bin)-4;k<=Math.ceil((b-v0)/bin)+4;k++) if (k>=0 && k<n) {sum+=spines[k];count++;}
    for (let k=Math.floor((a-v0)/bin);k<=Math.ceil((b-v0)/bin);k++) if (k>=0 && k<n && spines[k]>best) {best=spines[k];at=v0+(k+.5)*bin;}
    return best>.5 && best>3*sum/Math.max(1,count)?{at,best}:{at:(a+b)/2,best:0};
  };
  let module=0;
  for (const [a,b] of spans) {
    const lo=v0+a*bin,hi=v0+b*bin,w=hi-lo;
    if (w<3) continue;
    if (w>=dv*1.5) {
      // Double rows: two halves nose to nose on the spine, or more where the band is wider still.
      const count=Math.max(1,Math.round(w/(dv*2)));
      for (let m=0;m<count;m++) {
        const mid=lo+(m+.5)*w/count,sp=spineAt(mid-1.2,mid+1.2),spine=sp.best>0?sp.at:mid;
        halves.push({v0:spine-dv,v1:spine,head:1,lean:0,module},{v0:spine,v1:spine+dv,head:-1,lean:0,module});
        module++;
      }
    } else {
      // One row: its head where a line runs along it, else on the side away from open lot.
      const mid=(lo+hi)/2,a0=spineAt(lo-1,lo+1),b0=spineAt(hi-1,hi+1);
      let head=b0.best>a0.best*1.3?1:a0.best>b0.best*1.3?-1:0;
      if (!head) {
        const k0=Math.floor((lo-4-v0)/bin),k1=Math.floor((hi+4-v0)/bin),l0=k0>=0 && k0<n?length[k0]:0,l1=k1>=0 && k1<n?length[k1]:0;
        head=l1<l0?1:-1;
      }
      const vh=head>0?(b0.best>0?Math.max(mid+dv/2-.8,Math.min(mid+dv/2+.8,b0.at)):mid+dv/2):(a0.best>0?Math.min(mid-dv/2+.8,Math.max(mid-dv/2-.8,a0.at)):mid-dv/2);
      halves.push(head>0?{v0:vh-dv,v1:vh,head,lean:0,module}:{v0:vh,v1:vh+dv,head,lean:0,module});
      module++;
    }
  }
  // Two halves may not stand on one another, nor leave less than an aisle between their fronts.
  halves.sort((a,b)=>a.v0-b.v0);
  const kept=[];
  for (const h of halves) {
    const last=kept.at(-1);
    if (last && h.v0<last.v1-.3 && !(last.module===h.module)) continue;
    if (last && last.module!==h.module && last.head<0 && h.head>0 && h.v0-last.v1<4.8) continue;
    kept.push(h);
  }
  return kept.length?{halves:kept,dv}:null;
}

/** Rows that mapped aisles running along the axis imply: a row each side of every aisle, halves meeting nose to nose between two. */
export function fromAisles(aisles,theta,lot,dv,aisle=AISLE) {
  const c=Math.cos(theta),s=Math.sin(theta),along=aisles.filter(q=>turn(q.a,theta)<8*DEG).map(q=>({v:-(q.ax+q.bx)/2*s+(q.az+q.bz)/2*c,l:q.l}));
  if (!along.length) return null;
  along.sort((a,b)=>a.v-b.v);
  const groups=[];
  for (const q of along) {
    const g=groups.at(-1);
    if (g && q.v-g.v/g.l<3.2) {g.v+=q.v*q.l;g.l+=q.l;} else groups.push({v:q.v*q.l,l:q.l});
  }
  const centres=groups.filter(g=>g.l>=10).map(g=>({v:g.v/g.l,l:g.l}));
  if (!centres.length) return null;
  const halves=[],A=aisle/2;
  let module=0;
  const [,lo,,hi]=spanOf(lot.polys,theta);
  // Below the first aisle and above the last: rows toward the lot's edge.
  if (centres[0].v-A-dv>lo-1) halves.push({v0:centres[0].v-A-dv,v1:centres[0].v-A,head:-1,lean:0,module:module++,outer:true});
  for (let i=0;i<centres.length;i++) {
    const a=centres[i],b=centres[i+1],top=a.v+A;
    if (!b) {if (top+dv<hi+1) halves.push({v0:top,v1:top+dv,head:1,lean:0,module:module++,outer:true});break;}
    const gap=b.v-A-top;
    if (gap>=dv*2-.8) {
      const d=Math.min(dv,gap/2),m=module++;
      // Heads meet on a spine midway; a wider gap leaves a strip between them.
      if (gap<=dv*2+.6) {const mid=(top+b.v-A)/2;halves.push({v0:mid-d,v1:mid,head:1,lean:0,module:m},{v0:mid,v1:mid+d,head:-1,lean:0,module:m});}
      else halves.push({v0:top,v1:top+dv,head:1,lean:0,module:m},{v0:b.v-A-dv,v1:b.v-A,head:-1,lean:0,module:module++});
    } else if (gap>=dv-.3) {
      // Room for one row: it faces the busier aisle.
      if (a.l>=b.l) halves.push({v0:top,v1:top+Math.min(dv,gap),head:1,lean:0,module:module++});
      else halves.push({v0:b.v-A-Math.min(dv,gap),v1:b.v-A,head:-1,lean:0,module:module++});
    }
  }
  return halves;
}

// Only resolve a weak outline reading. A complete rectangular lot with
// a credible car count can distinguish two otherwise plausible axes.
// Centre the separators within the edges, leaving the same end margins
// from either tile. Access lanes, obstructions and the final paving still
// remove individual bays at placement time.
function capacityFit(lot,outline,dv) {
  const count=lot.capacity;
  if (!lot.whole || !Number.isInteger(count) || count<4 || count>140 ||
      lot.polys.length!==1 || lot.polys[0].holes?.length) return null;
  let best=null;
  for (const theta of [outline,wrap(outline+Math.PI/2)]) {
    const [u0,v0,u1,v1]=spanOf(lot.polys,theta),span=u1-u0;
    if (!(lot.area>=span*(v1-v0)*.94)) return null;
    const halves=fromOutline(lot,theta,dv);
    if (!halves.length) continue;
    const n=Math.round(count/halves.length);
    if (n<4 || Math.abs(n*halves.length-count)>Math.max(1,count*.05)) continue;
    const pitch=(span-.5)/n;
    if (pitch<2.5 || pitch>3.08) continue;
    const score=Math.abs(pitch-PITCH)+(theta===outline?0:.12);
    if (!best || score<best.score) best={score,theta,pitch,phase:u0+.25,halves};
  }
  return best;
}

/** An ordinary lot: a row along each long edge, double rows between, an aisle in front of every row; the slack shared at both edges. */
function fromOutline(lot,theta,dv) {
  const [,lo,,hi]=spanOf(lot.polys,theta),inset=.3,width=hi-lo-inset*2,mod=dv*2+AISLE;
  if (width<dv+AISLE) return [];
  if (width<dv*2+AISLE) {
    // One row and its aisle: the row on the side with more edge.
    return [{v0:lo+inset,v1:lo+inset+dv,head:-1,lean:0,module:0}];
  }
  const doubles=Math.floor((width-dv*2-AISLE)/mod),used=dv*2+AISLE+doubles*mod,start=lo+inset+(width-used)/2,halves=[];
  let module=0,v=start;
  halves.push({v0:v,v1:v+dv,head:-1,lean:0,module:module++});
  v+=dv+AISLE;
  for (let k=0;k<doubles;k++) {halves.push({v0:v,v1:v+dv,head:1,lean:0,module},{v0:v+dv,v1:v+dv*2,head:-1,lean:0,module});module++;v+=dv*2+AISLE;}
  halves.push({v0:v,v1:v+dv,head:1,lean:0,module:module++});
  return halves;
}
export {insideAny};

// Align a repeated series of mapped aisles to the photograph. Cars and paint
// make the bays busier than the intervening lanes. The map constrains the
// search to the same module and both halves always move together.
function registerBanks(grid,lot,imagery) {
  const {c,s,theta,halves,dv}=grid,[lo,,hi]=spanOf(lot.polys,theta);
  if (hi-lo>420 || hi-lo<26 || halves.length>60) return;
  const rgb=[0,0,0],cache=new Map();
  function at(i) {
    if (cache.has(i)) return cache.get(i);
    let sum=0,n=0;
    const v=i*.5;
    for (let u=lo+1;u<hi-1;u+=1.25) {
      const x=c*u-s*v,z=s*u+c*v;
      if (!insideAny(lot.polys,x,z)) continue;
      n++;
      const color=imagery.color(x,z,rgb);
      if (!color) continue;
      const L=rgb[0]+rgb[1]+rgb[2];
      if (!imagery.color(x+c,z+s,rgb)) continue;
      const plus=rgb[0]+rgb[1]+rgb[2];
      if (!imagery.color(x-c,z-s,rgb)) continue;
      sum+=Math.min(25,Math.abs(2*L-plus-rgb[0]-rgb[1]-rgb[2])/6);
    }
    const q=sum/Math.max(n,21);
    cache.set(i,q);
    return q;
  }
  const pairs=[];
  for (let i=0;i<halves.length-1;i++) {
    const a=halves[i],b=halves[i+1];
    if (a.head!==1 || b.head!==-1 || Math.abs(a.v1-b.v0)>4.5) continue;
    const mid=(a.v1+b.v0)/2,k=Math.round(mid*2),scores=[];
    for (let d=-7;d<=7;d++) {
      let value=0;
      for (const sign of [-1,1]) {
        for (let j=2;j<=9;j++) value+=at(k+d+j*sign)/16;
        for (let j=12;j<=16;j++) value-=at(k+d+j*sign)/10;
      }
      scores.push(value);
    }
    const peak=Math.max(...scores),shift=(scores.indexOf(peak)-7)*.5;
    pairs.push({a,b,mid,shift,peak,scores,index:i});
  }
  if (pairs.length<2) return;
  const votes=pairs.filter(p=>p.peak>1).map(p=>p.shift).sort((a,b)=>a-b);
  if (!votes.length) return;
  const shared=votes[votes.length>>1];
  for (const {a,b,mid,scores,index} of pairs) {
    const left=halves[index-1],right=halves[index+2];
    const min=left?left.v1+4.8+dv:-Infinity;
    const max=right?right.v0-4.8-dv:Infinity;
    let best=-Infinity,spine=mid;
    for (let i=0;i<scores.length;i++) {
      const shift=(i-7)*.5,fit=scores[i]-.3*Math.abs(shift-shared)-.07*Math.abs(shift);
      if (mid+shift>=min && mid+shift<=max && fit>best) {best=fit;spine=mid+shift;}
    }
    if (best===-Infinity) continue;
    a.v0=spine-dv;a.v1=b.v0=spine;b.v1=spine+dv;b.module=a.module;
  }
  for (const module of new Set(halves.map(h=>h.module))) {
    const group=halves.filter(h=>h.module===module);
    const read=bankPhase(group,grid,lot,imagery,lo,hi);
    if (read && (read.score>1.2 || Math.abs(read.pitch-grid.pitch)<.08 || Math.abs(grid.pitch-PITCH)>.1 || !grid.phase))
      for (const h of group) h.read=read;
  }
}

// A narrow planted break or a cross lane can put the next bank out of
// phase with the preceding one. Use the same comb for both halves.
function bankPhase(group,grid,lot,imagery,lo,hi) {
  const {c,s}=grid,rgb=[0,0,0],width=Math.ceil((hi-lo)*2);
  const light=new Float32Array(width),field=new Float32Array(width);
  let count=0;
  for (const h of group) for (let r=-2;r<=2;r++) {
    const v=(h.v0+h.v1)/2+r,sample=[];
    for (let i=0;i<width;i++) {
      const u=lo+i*.5,x=c*u-s*v,z=s*u+c*v;
      light[i]=0;
      if (!insideAny(lot.polys,x,z) || !imagery.color(x,z,rgb)) continue;
      sample.push(light[i]=(rgb[0]+rgb[1]+rgb[2])/3);
    }
    if (sample.length<30) continue;
    sample.sort((a,b)=>a-b);
    const base=sample[sample.length>>1];
    for (let i=2;i<width-2;i++) {
      const p=light[i],a=light[i-2],b=light[i+2];
      if (!p || !a || !b) continue;
      const ridge=p-(a+b)/2;
      field[i]+=Math.abs(p-base)>24?-Math.min(20,Math.abs(p-base)-18):Math.max(-6,Math.min(20,ridge));
      count++;
    }
  }
  if (count<200) return null;
  let best=null;
  for (let pitch=2.52;pitch<=3.13;pitch+=.01) {
    const k=2*Math.PI/pitch,dx=Math.cos(k*.5),dy=Math.sin(k*.5);
    let x=1,y=0,r=0,h=0;
    for (const q of field) {
      r+=x*q;h+=y*q;
      const t=x*dx-y*dy;y=x*dy+y*dx;x=t;
    }
    const score=Math.hypot(r,h)/count/(1+Math.abs(pitch-PITCH)*1.5);
    if (!best || score>best.score) best={pitch,phase:(lo+Math.atan2(h,r)/k)%pitch,score};
  }
  return best.score>.35?best:null;
}

// Exposed edges of a clearly striped lot. Pool the dividers over the whole
// row. A single has no mate to locate its head line. Choose its setback by
// how well a standard depth covers the stripe band. At an end, stop where
// the repeated dividers stop (often before the outline, at a flush bed).
function stripeLimits(grid,lot,imagery) {
  if (!lot.mapped || !imagery || grid.source!=='photo' || grid.strength<CLEAR || grid.alpha<89*DEG) return;
  const {theta,c,s,phase,pitch,dv,halves}=grid,[lo,,hi]=spanOf(lot.polys,theta);
  if (hi-lo<40 || hi-lo>420) return;
  const rgb=[0,0,0],lum=(u,v)=>{
    const p=imagery.color(c*u-s*v,s*u+c*v,rgb);
    return p?(p[0]+p[1]+p[2])/3:NaN;
  };
  for (const h of halves) {
    const mid=(h.v0+h.v1)/2,lines=[],profile=new Float64Array(17);
    for (let k=Math.floor((lo-phase)/pitch);k<=Math.ceil((hi-phase)/pitch);k++) {
      const u=k*pitch+phase;
      if (!insideAny(lot.polys,u*c-mid*s,u*s+mid*c)) continue;
      let strength=0;
      for (let i=0;i<17;i++) {
        const v=mid+(i-8)*.5;
        const ridge=lum(u,v)-(lum(u-.75,v)+lum(u+.75,v))/2;
        if (!Number.isFinite(ridge)) continue;
        const w=Math.max(-20,Math.min(20,ridge));
        profile[i]+=w;
        if (i>=4 && i<=12) strength+=w/9;
      }
      lines.push({k,strength});
    }
    const strong=lines.filter(q=>q.strength>=6);
    if (strong.length<12 || strong.length<lines.length*.55) continue;
    const peak=Math.max(...profile);
    if (peak<lines.length*6) continue;
    if (!halves.some(q=>q!==h && q.module===h.module)) {
      const a=profile.findIndex(v=>v>peak*.45),b=profile.findLastIndex(v=>v>peak*.45);
      const shift=(a+b-16)*.25;
      if (a>0 && b<16 && Math.abs((b-a)*.5-dv)<=1 && Math.abs(shift)>=.5 && Math.abs(shift)<=1.25 &&
          !halves.some(q=>q!==h && q.v0<h.v1+shift+4.8 && q.v1>h.v0+shift-4.8)) {
        h.v0+=shift;h.v1+=shift;
      }
    }
    // Require a second stripe at the expected pitch before treating a bright
    // kerb as an end. Leave a lone weak end alone.
    const ends=strong.filter((q,i)=>strong[i-1]?.k===q.k-1 || strong[i+1]?.k===q.k+1);
    if (ends.length>=10) {
      if (ends[0].k-lines[0].k>=2) h.first=ends[0].k;
      if (lines.at(-1).k-ends.at(-1).k>=2) h.last=ends.at(-1).k-1;
    }
  }
}
