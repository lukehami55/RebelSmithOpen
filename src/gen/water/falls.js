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
export function stepAt(plan,f,x,z,dx,dz,over=runsOver(plan,f)) {
  const half=halfOf(f),side=o=>{const px=x-dz*o,pz=z+dx*o;return plan.distance(px,pz)<-.5?plan.level(px,pz):NaN;},a=side(half+1.5),b=side(-half-1.5),both=Number.isFinite(a) && Number.isFinite(b);
  const up=both?a:side(half+10),down=both?b:side(-half-10),levels=[up,down].filter(Number.isFinite);
  if (!levels.length) return null;
  const high=Math.max(...levels),low=Math.min(...levels);
  return {high,low,half,both,o:up>down?-1:1,spill:both && high-low>LEAST && over};
}

const kept=new WeakMap();
/** Is a mapped line one that water runs over? All of it or none: a dam that stands high anywhere does not. */
function runsOver(plan,f) {
  if (f.kind==='weir') return true;
  if (f.kind!=='dam' || f.width>6 || lengthOf(f.points)>=LONG) return false;
  if (!kept.has(plan)) kept.set(plan,new Map());
  const known=kept.get(plan),key=f.points;
  if (!known.has(key)) {
    const list=samples(f.points,4);
    let most=0;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z),s=l>.2?stepAt(plan,f,(a.x+b.x)/2,(a.z+b.z)/2,(b.x-a.x)/l,(b.z-a.z)/l,true):null;
      if (s) most=Math.max(most,s.high-s.low);
    }
    known.set(key,most<LOW);
  }
  return known.get(key);
}

// Where a line bends, two pieces meet on the line that halves the corner. turn: metres along a piece, to a metre out from it, at each end.
function mitre(a,b) {
  const same=1+a.dx*b.dx+a.dz*b.dz,bend=(a.dz*b.dx-a.dx*b.dz)*a.o;
  if (same<.3) return;
  a.turn[1]=bend/same;b.turn[0]=-bend/same;
  // One crest and one foot where they meet.
  const near=Math.max(1.5,(a.high-a.low)*.4);
  if (Math.abs(a.high-b.high)<near && Math.abs(a.low-b.low)<near) {a.tops[1]=b.tops[0]=(a.high+b.high)/2;a.feet[1]=b.feet[0]=(a.low+b.low)/2;}
}
const pieceOf=(s,x,z,dx,dz,l)=>({x,z,dx,dz,l,...s,run:.68*Math.sqrt(s.high-s.low),turn:[0,0],tops:[s.high,s.high],feet:[s.low,s.low]});

/** Every piece of falling water in a tile's window: [{x,z,dx,dz,l,high,low,half,o,run,turn}]. run: how far out it lands. */
export function fallsOf(tile,plan) {
  if (held.has(plan)) return held.get(plan);
  const out=[];
  held.set(plan,out);
  for (const w of tile.vectors.works ?? []) {
    const f=/^(dam|weir)$/.test(w.kind) && overlaps(w.box,tile.padded)?lineOf(w):null;
    if (!f) continue;
    const list=samples(f.points,PIECE);
    let last=null;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      if (l<.2) continue;
      const s=stepAt(plan,f,x,z,(b.x-a.x)/l,(b.z-a.z)/l);
      const piece=s?.spill?pieceOf(s,x,z,(b.x-a.x)/l,(b.z-a.z)/l,l):null;
      if (piece) out.push(piece);
      if (piece && last?.o===piece.o) mitre(last,piece);
      last=piece;
    }
  }
  // Where no line is mapped nothing is built either: the water goes over the rock.
  const key=p=>p.map(v=>Math.round(v*50)).join(),starts=new Map(),ends=new Map();
  for (let [a,b] of plan.found ?? []) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,s=stepAt(plan,{kind:'weir',width:0,half:.3},x,z,dx,dz,true);
    if (!s?.spill) continue;
    // All of them the same way round, the lower water on one side: so each finds the next by where it ends.
    const piece=pieceOf({...s,o:1,wild:true},x,z,dx*s.o,dz*s.o,l);
    if (s.o<0) [a,b]=[b,a];
    out.push(piece);starts.set(key(a),piece);ends.set(key(b),piece);
  }
  for (const [k,a] of ends) if (starts.has(k)) mitre(a,starts.get(k));
  return out;
}

// The end (k: -1 or 1) of a piece, u metres out from its line.
const endOf=(f,k,u,more=0)=>{const a=k*Math.max(0,f.l/2+k*u*f.turn[k<0?0:1])+k*more;return [f.x-f.dz*f.o*u+f.dx*a,f.z+f.dx*f.o*u+f.dz*a];};
const lands=f=>f.half+f.run+3+Math.min(24,(f.high-f.low)*1.7);
/** How white the water is at a point, for the shader's churn: most where a fall lands, spent some metres on. */
export function whiteAt(falls,x,z) {
  let most=0;
  for (const f of falls) {
    const px=x-f.x,pz=z-f.z,u=(pz*f.dx-px*f.dz)*f.o,a=px*f.dx+pz*f.dz,s=Math.abs(a)-f.l/2-(a>0?f.turn[1]:-f.turn[0])*Math.max(0,u),end=lands(f);
    if (u<f.half || u>end || s>1.5) continue;
    most=Math.max(most,2.6*(1-(u-f.half)/(end-f.half))*Math.min(1,.5+(f.high-f.low)*.4)*(1-Math.max(0,s)/1.5));
  }
  return most;
}
/** Rings of the ground a fall whitens, to be meshed fine. */
export const landings=falls=>falls.map(f=>[[-1,f.half],[1,f.half],[1,lands(f)],[-1,lands(f)]].map(([k,u])=>endOf(f,k,u,.05)));
/** The same round falls the survey alone shows: their line may break off in the river, and the slope past its end is steep. Fine and coarse meshes must meet on level water. */
export const around=falls=>falls.filter(f=>f.wild).map(f=>[[-1,-14],[1,-14],[1,Math.max(16,lands(f))],[-1,Math.max(16,lands(f))]].map(([k,u])=>[f.x-f.dz*f.o*u+f.dx*k*(f.l/2+18),f.z+f.dx*f.o*u+f.dz*k*(f.l/2+18)]));

/** The sheets of the falls a tile owns, as a part of its water: {p:[x,z], i, y, white, flow}. null where nothing falls. */
export function fallSheets(falls,[w,n,e,s]) {
  const p=[],y=[],white=[],flow=[],index=[];
  for (const f of falls) {
    if (f.x<w || f.x>=e || f.z<n || f.z>=s) continue;
    const o=y.length;
    for (const t of ROWS) for (const k of [-1,1]) {
      p.push(...endOf(f,k,t<0?-f.half-.4:f.half-.12+f.run*t,.03));
      const top=f.tops[k<0?0:1],foot=f.feet[k<0?0:1];
      y.push(t<0?top+.01:top+.02-(top-foot+.12)*t*t);
      white.push(t<0?.2:1.4+2.6*Math.min(1,t*2));
      flow.push(-f.dz*f.o*(1+t),f.dx*f.o*(1+t));
    }
    for (let r=0;r<ROWS.length-1;r++) {const a=o+r*2;if (f.o<0) index.push(a,a+1,a+2,a+1,a+3,a+2);else index.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  return index.length?{p,i:index,y,white,flow}:null;
}
