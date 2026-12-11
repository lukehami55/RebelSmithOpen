import {pointAt} from '../../core/line.js';
import {paintWords} from '../ground/lots/lettering.js';
import {laneOffsets} from '../roads/offsets.js';
import {layoutOf} from '../roads/sections.js';
import {bikeSymbolShape,chevronShape,laneArrow} from '../roads/symbols.js';

const WHITE=[.86,.86,.83],GREEN=[.125,.41,.225],RED=[.50,.13,.09];
const rect=(a,b,l,r)=>[[a,l],[b,l],[b,r],[a,r]];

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
    for (let s=a+Math.min(9,(b-a)/2);s<b-2;s+=42) {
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

export function crosswalk(paint,p,half,{style='continental',width=2.75,pitch=1.22,colour='white',rainbow=false,skew=false}={}) {
  // A bar that would fall inside another crosswalk this one yields to (paint.avoid) is left out: no two crosswalks overlap.
  const inside=s=>paint.avoid && s.some(([f,r])=>paint.avoid(p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r));
  const ink=colour==='yellow'?[.87,.62,.11]:WHITE,poly=(s,c=ink)=>{if (!inside(s)) paint.polygon([p.x,p.z],p.dx,p.dz,s,c);},room=half-.3;
  // Long transverse bars cross the road crown. Sample the grade between the kerbs.
  const panel=(a,b,l,r,c=ink)=>{
    const nx=Math.ceil((b-a)/1.4),nz=Math.ceil((r-l)/1.4);
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++)
      poly(rect(a+(b-a)*i/nx,a+(b-a)*(i+1)/nx,l+(r-l)*j/nz,l+(r-l)*(j+1)/nz),c);
  };
  if (rainbow) {
    const colours=[[.61,.095,.09],[.76,.28,.06],[.8,.62,.09],[.12,.42,.18],[.085,.26,.53],[.37,.14,.48]];
    colours.forEach((c,i)=>panel(width*i/6,width*(i+1)/6,-room,room,c));
  } else if (style==='brick' || style==='decorative') {
    panel(0,width,-room,room,style==='brick'?[.39,.18,.115]:[.15,.28,.39]);
    for (let v=-room+.4;v<room-.2;v+=pitch/2) poly([[.12,v-.06],[width-.12,v+.08],[width-.12,v+.18],[.12,v+.04]],[.56,.5,.39]);
  } else if (style!=='lines') {
    const n=Math.floor(2*room/pitch),shift=style==='zebra' || skew?pitch*.35:0;
    for (let i=0;i<n;i++) {
      const r=(i-(n-1)/2)*pitch,w=pitch*.245;
      // A bar that would lie on the corner's grass or walk is left out.
      const f=width/2,x=p.x+p.dx*f-p.dz*r,z=p.z+p.dz*f+p.dx*r;
      if (paint.off?.(x,z) || paint.off?.(p.x+p.dx*.2-p.dz*r,p.z+p.dz*.2+p.dx*r)) continue;
      poly([[0,r-w-shift/2],[width,r-w+shift/2],[width,r+w+shift/2],[0,r+w-shift/2]]);
    }
  }
  if (style==='lines' || style==='ladder' || style==='brick' || style==='decorative') for (const d of [0,width]) panel(d-.1,d+.1,-room,room);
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
