import {pointAt} from '../../core/line.js';
import {paintWords} from '../ground/lots/lettering.js';
import {laneOffsets} from '../roads/offsets.js';
import {layoutOf} from '../roads/sections.js';
import {bikeSymbolShape,chevronShape,laneArrow} from '../roads/symbols.js';

const WHITE=[.86,.86,.83],GREEN=[.125,.41,.225],RED=[.50,.13,.09];
const rect=(a,b,l,r)=>[[a,l],[b,l],[b,r],[a,r]];

export function paintSeparators(paint,approaches) {
  const yellow=[.87,.62,.11];
  for (const {lines,bars,guides=[],arrow} of approaches ?? []) {
    if (arrow) paint.shape(arrow.origin,arrow.dx,arrow.dz,laneArrow('l','standard'),WHITE);
    for (const line of guides) paint.ribbon(line,0,.17,WHITE);
    for (const line of lines) paint.ribbon(line,0,.12,yellow);
    for (const bar of bars) paint.ribbon(bar,0,.24,yellow);
  }
}

export function bikeSymbol(paint,p) {
  // One outline, laid once (roads/symbols.js); paint that cannot lay shapes gets the parts.
  if (paint.shape) {paint.shape([p.x,p.z],p.dx,p.dz,bikeSymbolShape(),WHITE);return;}
  const part=s=>paint.polygon([p.x,p.z],p.dx,p.dz,s,WHITE);
  for (const r of [-.32,.32]) for (let i=0;i<10;i++) {
    const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
    part([[.26*Math.sin(a),r+.2*Math.cos(a)],[.26*Math.sin(b),r+.2*Math.cos(b)],[.16*Math.sin(b),r+.12*Math.cos(b)],[.16*Math.sin(a),r+.12*Math.cos(a)]]);
  }
  part([[0,-.32],[.34,-.12],[.34,-.04],[0,-.22]]);
  part([[0,-.02],[.28,-.16],[.33,-.09],[.07,.04]]);
  part([[0,.32],[.4,.12],[.43,.18],[0,.39]]);
  part([[.02,-.06],[.31,.13],[.37,.11],[.09,-.13]]);
  part(rect(.30,.38,-.26,-.07));part(rect(.39,.46,.02,.19));
}

export function paintBands(paint,e,a,b) {
  if (b-a<3) return;
  for (const band of e.streetBands ?? []) {
    const {width,side,kind,buffer}=band,boundary=side*(e.half-(band.inset ?? .12)-width),o=boundary+side*width*.5;
    paint.lift=-.006;
    for (const [from,to] of band.ranges) if (Math.min(b,to)>Math.max(a,from)) paint.ribbon(e.points,o,width,kind==='bus'?RED:GREEN,Math.max(a,from),Math.min(b,to));
    paint.lift=0;
    if (kind!=='sharrow') paint.ribbon(e.points,boundary,.14,WHITE,a,b);
    if (buffer>.2) paint.ribbon(e.points,boundary-side*buffer,.12,WHITE,a,b);
    if (kind==='shoulder' && !band.symbol) continue;
    const lane=kind==='sharrow'?sharrowAt(e,side):o;
    if (lane===null) continue;
    // Every 250 ft (MUTCD 9C.07): at 18 streets with a mapped bicycle lane or shared lane the photographs show a sign at 3.
    for (let s=a+Math.min(9,(b-a)/2);s<b-2;s+=76) {
      const q=pointAt(e.points,s),offset=lane;
      const p={x:q.x-q.dz*offset,z:q.z+q.dx*offset,dx:q.dx*(band.direction ?? side),dz:q.dz*(band.direction ?? side)};
      // The whole legend on the band's own pavement, tail to tip and side to side.
      if (paint.off && [[-.6,0],[2.4,0],[3.4,0],[.2,-.45],[.2,.45]].some(([f,r])=>paint.off(p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r))) continue;
      const i0=paint.index.length;
      if (kind==='bus') paintWords(paint,{...p,lines:['BUS'],size:.85},WHITE);
      else {
        bikeSymbol(paint,p);
        if (kind==='sharrow') paint.shape([p.x,p.z],p.dx,p.dz,chevronShape(),WHITE);
        else paint.shape([p.x+p.dx*1.2,p.z+p.dz*1.2],p.dx,p.dz,laneArrow('s','bike'),WHITE);
      }
      (paint.symbols ??=[]).push([i0,paint.index.length]);   // curbside legends: the road kit keeps them (kit/game-hook.js)
    }
  }
}

/** A shared-lane marking stands in the middle of the travel lane at that kerb (outside any cars parked there), and only where the whole
 *  stencil (1 m wide) clears every painted line; null where it cannot. */
export function sharrowAt(e,side) {
  let at=side*Math.max(1,e.half-(e.kerb?.[side>0?'right':'left']?3.7:2.3));
  if (e.lanes) {
    const o=laneOffsets(e),list=e.oneway?o.forward:side>0?o.forward:o.backward.map(v=>-v);
    if (list.length) at=side>0?Math.max(...list):Math.min(...list);
  }
  const lines=e.lanes?layoutOf(e):[];
  return lines.some(l=>Math.abs(l.off-at)<.62)?null:at;
}

/**
 * A crosswalk from p (the middle of its near edge on the street's centreline; p.dx,p.dz along the street, away from the near edge) across
 * the street: `half` each way, or shape {left,right} kerbs, leaning shape.k metres along the street per metre to the right (a skewed
 * junction's crosswalk runs from corner to corner). Its bars run with the traffic and its lines along it, as MUTCD 3B.18 draws them.
 * Nothing is painted where the pavement gives way to walk or grass (paint.off), nor inside a crosswalk this one yields to (paint.avoid).
 */
export function crosswalk(paint,p,half,{style='continental',width=2.75,pitch=1.22,colour='white',rainbow=false,skew=false,paired=false,tracks,contrast}={},shape={}) {
  const k=shape.k ?? 0;
  let lo=-(shape.left ?? half)+.3,hi=(shape.right ?? half)-.3;
  // Local (f along the street, r across) to the leaning frame, and to the ground.
  const lean=([f,r])=>[f+k*r,r],world=([f,r])=>[p.x+p.dx*(f+k*r)-p.dz*r,p.z+p.dz*(f+k*r)+p.dx*r];
  const off=q=>paint.off?.(...world(q)),inside=q=>paint.avoid?.(...world(q));
  if (hi-lo<1) return;
  const ink=colour==='yellow'?[.87,.62,.11]:WHITE;
  const weather=Number.isFinite(contrast)?Math.max(0,Math.min(1,(85-contrast)/70)):.45;
  // A piece is laid whole on the pavement, or not at all (corners a hair inside, so a bar meets the kerb, not the walk).
  const poly=(s,c=ink)=>{
    const m=s.reduce((a,q)=>[a[0]+q[0]/s.length,a[1]+q[1]/s.length],[0,0]),probe=s.map(q=>[q[0]+(m[0]-q[0])*.15,q[1]+(m[1]-q[1])*.15]);
    if (probe.some(q=>off(q) || inside(q))) return;
    // The two wheel paths of each lane polish the paint. Tint the existing
    // bars and short line cells, leaving the outline and all themed fills alone.
    if (c===ink && tracks?.length && !rainbow && style!=='brick' && style!=='decorative') {
      let hit=0;
      for (const centre of tracks) {
        const d=Math.abs(Math.abs(m[1]-centre)-.88);
        hit=Math.max(hit,1-d/.64);
      }
      const keep=1-.105*weather-hit*(.09+.15*weather);
      c=[c[0]*keep,c[1]*keep,c[2]*keep];
    }
    paint.polygon([p.x,p.z],p.dx,p.dz,s.map(lean),c);
  };
  // Long transverse lines cross the road crown: laid in short cells that follow the grade and stop at the kerb.
  const panel=(a,b,l,r,c=ink)=>{
    const nx=Math.ceil((b-a)/1.4),nz=Math.ceil((r-l)/.7);
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++)
      poly(rect(a+(b-a)*i/nx,a+(b-a)*(i+1)/nx,l+(r-l)*j/nz,l+(r-l)*(j+1)/nz),c);
  };
  if (rainbow) {
    const colours=[[.61,.095,.09],[.76,.28,.06],[.8,.62,.09],[.12,.42,.18],[.085,.26,.53],[.37,.14,.48]];
    colours.forEach((c,i)=>panel(width*i/6,width*(i+1)/6,lo,hi,c));
  } else if (style==='surface') {
    // The contrasting paving itself marks the crossing. No white bars.
    panel(0,width,lo,hi,[.34,.32,.28]);
  } else if (style==='brick' || style==='decorative') {
    panel(0,width,lo,hi,style==='brick'?[.39,.18,.115]:[.15,.28,.39]);
    for (let v=lo+.4;v<hi-.2;v+=pitch/2) poly([[.12,v-.06],[width-.12,v+.08],[width-.12,v+.18],[.12,v+.04]],[.56,.5,.39]);
  } else if (style!=='lines') {
    // Bars centred on the street's middle, as many as fit between the kerbs.
    // A paired zebra groups two straight bars per repeat, with a wider
    // interval before the next pair. Keep the same approximate paint area.
    if (paired) pitch*=2;
    const n=Math.floor((hi-lo)/pitch),shift=!paired && (style==='zebra' || skew)?pitch*.35:0,w=pitch*(paired?.32:.245),first=(lo+hi)/2-(n-1)/2*pitch;
    // Continue by whole repeats up to each measured ramp. Keep all
    // original centres fixed even if only one end is visible on a tile.
    const extra=(side,last)=>shape.flare?.[side]?Math.max(0,Math.floor((shape.flare[side]-last-w-.3)/pitch)):0;
    const before=extra('left',-first),after=extra('right',first+(n-1)*pitch);
    for (let i=-before;i<n+after;i++) {
      const r=first+i*pitch;
      if (paired) {
        poly(rect(0,width,r-w,r-pitch*.075));
        poly(rect(0,width,r+pitch*.075,r+w));
      } else poly([[0,r-w-shift/2],[width,r-w+shift/2],[width,r+w+shift/2],[0,r+w-shift/2]]);
    }
  }
  if (style==='lines' || style==='ladder' || style==='brick' || style==='decorative') for (const d of [0,width]) panel(d-.1,d+.1,lo,hi);
}

/**
 * Kerb to kerb: how far a crosswalk (as crosswalk() lays it: from p, leaning k, kerbs left and right) runs on past its street's own kerbs
 * where the pavement does (a corner's flare), until the pavement ends (off) or another crosswalk begins (blocked), at most 7 m.
 * Returns {left,right}.
 */
export function kerbReach(p,width,{k=0,left,right},off,blocked=()=>false) {
  const world=(f,r)=>[p.x+p.dx*(f+k*r)-p.dz*r,p.z+p.dz*(f+k*r)+p.dx*r],out={left,right};
  for (const side of [-1,1]) {
    let edge=side<0?-left:right;
    for (let d=.25;d<=4;d+=.25) {
      const r=edge+side*.25;
      if ([.25,width/2,width-.25].some(f=>off(...world(f,r+side*.3)) || blocked(...world(f,r+side*.3)))) break;
      edge=r;
    }
    if (side<0) out.left=-edge;else out.right=edge;
  }
  return out;
}

export function schoolLegend(paint,p,width=2.7) {
  const strokes={polygon:(origin,dx,dz,shape,ink)=>paint.polygon(origin,dx,dz,shape.map(([f,r])=>[f*2.2,r]),ink)};
  paintWords(strokes,{...p,lines:['SCHOOL'],size:width/6.75},WHITE);
}

export function yieldTeeth(paint,p,left,right,pitch=.85) {
  const count=Math.floor((right-left)/pitch);
  for (let i=0;i<count;i++) {
    const r=(left+right)/2+(i-(count-1)/2)*pitch;
    paint.polygon([p.x,p.z],p.dx,p.dz,[[0,r-.28],[0,r+.28],[.75,r]],WHITE);
  }
}
