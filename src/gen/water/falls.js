// Water that goes over a step: the thin sheet that leaves the crest and drops to the lower water, and the white water where it
// lands. Both are the water's own surface (surface.js), of its own material: no draw and no shader of their own.
import {lengthOf,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {lineOf} from './steps.js';

const PIECE=2,LEAST=.35,LOW=4.5,LONG=220,ROWS=[-.35,0,.3,.55,.8,1],held=new WeakMap();
export const HALF={dam:2.6,weir:.7,lock_gate:.45};
/** Half the width of what is built along a mapped line. */
export const halfOf=f=>f.half ?? (f.width>1 && f.width<40?f.width/2:HALF[f.kind] ?? .7);

/**
 * The water beside a piece of a line: {high, low, o, spill}. o: 1 or -1, the side it falls to; spill: it runs over the top. Water stands
 * against both sides of a weir, and of a low dam that is run over; a bank of earth has dry ground on its lower side, and a long dam
 * across a great river has gates.
 */
export function stepAt(plan,f,x,z,dx,dz) {
  const half=halfOf(f),side=o=>{const px=x-dz*o,pz=z+dx*o;return plan.distance(px,pz)<-.5?plan.level(px,pz):NaN;},a=side(half+1.5),b=side(-half-1.5),both=Number.isFinite(a) && Number.isFinite(b);
  const up=both?a:side(half+10),down=both?b:side(-half-10),levels=[up,down].filter(Number.isFinite);
  if (!levels.length) return null;
  const high=Math.max(...levels),low=Math.min(...levels);
  return {high,low,half,o:up>down?-1:1,spill:both && high-low>LEAST && (f.kind==='weir' || f.kind==='dam' && high-low<LOW && !(f.width>6) && lengthOf(f.points)<LONG)};
}

/** Every piece of falling water in a tile's window: [{x,z,dx,dz,l,high,low,half,o,run}]. run: how far out it lands. */
export function fallsOf(tile,plan) {
  if (held.has(plan)) return held.get(plan);
  const out=[];
  held.set(plan,out);
  for (const w of tile.vectors.works ?? []) {
    const f=/^(dam|weir)$/.test(w.kind) && overlaps(w.box,tile.padded)?lineOf(w):null;
    if (!f) continue;
    const list=samples(f.points,PIECE);
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      if (l<.2) continue;
      const s=stepAt(plan,f,x,z,(b.x-a.x)/l,(b.z-a.z)/l);
      if (s?.spill) out.push({x,z,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,l,...s,run:.68*Math.sqrt(s.high-s.low)});
    }
  }
  // Where no line is mapped nothing is built either: the water goes over the rock.
  for (const [a,b] of plan.found ?? []) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,s=stepAt(plan,{kind:'weir',width:0,half:.3},x,z,dx,dz);
    if (s?.spill) out.push({x,z,dx,dz,l,...s,run:.68*Math.sqrt(s.high-s.low)});
  }
  return out;
}

const across=(f,u)=>[f.x-f.dz*f.o*u,f.z+f.dx*f.o*u],lands=f=>f.half+f.run+3+(f.high-f.low)*1.7;
/** How white the water is at a point, for the shader's churn: most where a fall lands, spent some metres on. */
export function whiteAt(falls,x,z) {
  let most=0;
  for (const f of falls) {
    const px=x-f.x,pz=z-f.z,u=(pz*f.dx-px*f.dz)*f.o,s=Math.abs(px*f.dx+pz*f.dz)-f.l/2,end=lands(f);
    if (u<f.half || u>end || s>1.5) continue;
    most=Math.max(most,2.6*(1-(u-f.half)/(end-f.half))*Math.min(1,.5+(f.high-f.low)*.4)*(1-Math.max(0,s)/1.5));
  }
  return most;
}
/** Rings of the ground a fall whitens, to be meshed fine. */
export const landings=falls=>falls.map(f=>[[-1,f.half],[1,f.half],[1,lands(f)],[-1,lands(f)]].map(([k,u])=>{const [x,z]=across(f,u);return [x+f.dx*k*(f.l/2+.05),z+f.dz*k*(f.l/2+.05)];}));

/** The sheets of the falls a tile owns, as a part of its water: {p:[x,z], i, y, white, flow}. null where nothing falls. */
export function fallSheets(falls,[w,n,e,s]) {
  const p=[],y=[],white=[],flow=[],index=[];
  for (const f of falls) {
    if (f.x<w || f.x>=e || f.z<n || f.z>=s) continue;
    const o=y.length;
    for (const t of ROWS) for (const k of [-1,1]) {
      const [x,z]=across(f,t<0?-f.half-.4:f.half-.12+f.run*t);
      p.push(x+f.dx*k*(f.l/2+.03),z+f.dz*k*(f.l/2+.03));
      y.push(t<0?f.high+.01:f.high+.02-(f.high-f.low+.12)*t*t);
      white.push(t<0?.2:1.4+2.6*Math.min(1,t*2));
      flow.push(-f.dz*f.o*(1+t),f.dx*f.o*(1+t));
    }
    for (let r=0;r<ROWS.length-1;r++) {const a=o+r*2;if (f.o>0) index.push(a,a+1,a+2,a+1,a+3,a+2);else index.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  return index.length?{p,i:index,y,white,flow}:null;
}
