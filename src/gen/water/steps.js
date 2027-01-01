// Where water falls. The map draws dams, weirs and gates as lines across it; the survey, and a level smoothed over it, runs down
// from one side to the other as a slope. These lines part the water: each side is levelled by its own readings alone.
import {overlaps} from '../../data/geography.js';
import {segmentDistance} from '../recreation/geometry.js';
import {area,orientedBox} from '../buildings/poly.js';

const KINDS=/^(dam|weir|lock_gate)$/,ON=14,ASHORE=16;
export const CUT=.3;

const side=(px,pz,qx,qz,x,z)=>(qx-px)*(z-pz)-(qz-pz)*(x-px);
const crosses=(ax,az,bx,bz,cx,cz,dx,dz)=>side(ax,az,bx,bz,cx,cz)>0!==side(ax,az,bx,bz,dx,dz)>0 && side(cx,cz,dx,dz,ax,az)>0!==side(cx,cz,dx,dz,bx,bz)>0;

const drawn=new WeakMap();
/** A mapped dam, weir or gate as a line with a width: one drawn as an area by its long middle, where it is long and straight. {points, width} or null. */
export function lineOf(f) {
  if (f.points) return f;
  if (!drawn.has(f)) {
    const b=orientedBox(f.outer),x=Math.cos(b.angle)*b.w/2,z=Math.sin(b.angle)*b.w/2;
    drawn.set(f,b.w>b.d*2.5 && Math.abs(area(f.outer))>b.w*b.d*.55?{...f,points:[[b.cx-x,b.cz-z],[b.cx+x,b.cz+z]],width:Math.max(1.01,Math.min(39,b.d))}:null);
  }
  return drawn.get(f);
}

/**
 * Two stretches of one crest may miss each other by a hand's breadth, and the upper river is seen through the crack. Ends of pieces [a, b] that meet
 * no other and are each other's nearest within `reach` metres become one point.
 */
export function weld(pieces,reach=.5) {
  const ends=pieces.flatMap(p=>[[p,0],[p,1]]),at=([p,k])=>p[k],far=(a,b)=>Math.hypot(at(a)[0]-at(b)[0],at(a)[1]-at(b)[1]);
  const loose=ends.filter(e=>!ends.some(q=>q!==e && far(e,q)<.01)),next=new Map();
  for (const e of loose) {
    let least=reach;
    for (const q of loose) if (q[0]!==e[0] && far(e,q)<least) {least=far(e,q);next.set(e,q);}
  }
  const pairs=[...next].filter(([a,b])=>next.get(b)===a && ends.indexOf(a)<ends.indexOf(b));
  for (const [a,b] of pairs) {const m=[(at(a)[0]+at(b)[0])/2,(at(a)[1]+at(b)[1])/2];a[0][a[1]]=m;b[0][b[1]]=m;}
  return pieces;
}

/** list: [[[x,z]...]] lines. null where there are none; else {lines, parts(x0,z0,x1,z1), near(x,z,d)}. */
export function barriers(list) {
  const lines=list.filter(p=>p.length>1);
  if (!lines.length) return null;
  return {lines,...over(lines.flatMap(p=>p.slice(1).map((b,i)=>[p[i][0],p[i][1],b[0],b[1]])))};
}
function over(segments) {
  return {
    parts(x0,z0,x1,z1) {
      if (!segments.length) return false;
      const w=Math.min(x0,x1),e=Math.max(x0,x1),n=Math.min(z0,z1),s=Math.max(z0,z1);
      for (const {0:a,1:b,2:c,3:d} of segments) if ((a<=e || c<=e) && (a>=w || c>=w) && (b<=s || d<=s) && (b>=n || d>=n) && crosses(x0,z0,x1,z1,a,b,c,d)) return true;
      return false;
    },
    /** The same of those alone that come within r of a point, for many questions asked round it. */
    round:(x,z,r)=>over(segments.filter(([a,b,c,d])=>Math.min(a,c)-r<=x && Math.max(a,c)+r>=x && Math.min(b,d)-r<=z && Math.max(b,d)+r>=z)),
    near:(x,z,r)=>segments.some(({0:a,1:b,2:c,3:d})=>Math.min(a,c)-r<x && Math.max(a,c)+r>x && Math.min(b,d)-r<z && Math.max(b,d)+r>z && segmentDistance(x,z,[a,b],[c,d])<r)};
}

/**
 * The mapped lines in a tile's window, run on to the bank where they stop just short of it, and some way up it: the levels are held at
 * nodes on land too, and round the end of a line the one side would leak into the other. wet(x,z): is there water?
 */
export function mappedSteps(tile,wet) {
  const out=[];
  for (const f of tile.vectors.works ?? []) {
    if (!KINDS.test(f.kind) || !overlaps(f.box,tile.padded,ON+ASHORE)) continue;
    const line=lineOf(f);
    if (!line) {out.push([...f.outer,f.outer[0]]);continue;}
    const p=line.points.slice(),on=(a,b)=>{
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<.1) return null;
      const at=d=>[b[0]+(b[0]-a[0])/l*d,b[1]+(b[1]-a[1])/l*d];
      let d=0;
      while (d<=ON && wet(...at(d))) d+=2;
      if (d>ON) return null;
      const dry=d;
      while (d<dry+ASHORE && !wet(...at(d+2))) d+=2;
      return d?at(d):null;
    };
    const last=on(p.at(-2),p.at(-1)),first=on(p[1],p[0]);
    if (last) p.push(last);
    if (first) p.unshift(first);
    out.push(p);
  }
  return out;
}

// RIM: nodes this near a window's edge do not see all that lies within reach. A line has a say over nodes AROUND it (levels.js): together
// they stay inside the 64 m a tile sees past its edge, so that both sides of it know the same.
// DROP: less than this is a riffle, a bank or two flights on two days as often as a fall (8 of 8 checked on photographs).
const REACH=4,DROP=2,RIM=5;
export const AROUND=2;
/**
 * Falls the map does not draw: where the survey's water within 32 m stands at two heights with little between, the line half way down.
 * raw: a reading at each node of a lattice (levels.js), use: 1 where it is of open water that may fall; near(x,z): a mapped line is by,
 * dry(c,r): the height of a node on land, or NaN.
 * Every value rests on nodes close by, so neighbours find the same line. Returns [[[x,z],[x,z]]...].
 */
export function fallsInSurvey({raw,use,size,at,near,dry=()=>NaN}) {
  const middle=new Float32Array(size*size).fill(NaN),bar=new Uint8Array(size*size);
  const buffer=new Float32Array((REACH*2+1)**2);
  let any=false;
  // Where the land beside the upper water lies no higher than it, that is no water but the river's own bank, mapped as part of it.
  const bank=(c,r,high)=>{
    const over=[];
    for (let j=Math.max(1,r-REACH);j<=Math.min(size-2,r+REACH);j++) for (let i=Math.max(1,c-REACH);i<=Math.min(size-2,c+REACH);i++) {
      const y=raw[j*size+i];
      if (use[j*size+i] && y>high) for (const [p,q] of [[1,0],[-1,0],[0,1],[0,-1]]) {const g=dry(i+p,j+q)-y;if (g>-1) over.push(g);}
    }
    return over.length>2 && over.sort((p,q)=>p-q)[over.length>>1]<.8;
  };
  for (let r=RIM;r<size-RIM;r++) for (let c=RIM;c<size-RIM;c++) {
    let lo=Infinity,hi=-Infinity,count=0;
    for (let j=Math.max(0,r-REACH);j<=Math.min(size-1,r+REACH);j++) for (let i=Math.max(0,c-REACH);i<=Math.min(size-1,c+REACH);i++) {
      const o=j*size+i;
      if (!use[o]) continue;
      const y=raw[o];
      buffer[count++]=y;if (y<lo) lo=y;if (y>hi) hi=y;
    }
    if (count<10 || hi-lo<DROP || near(...at(c,r))) continue;
    const list=buffer.subarray(0,count).sort();
    lo=list[Math.floor((list.length-1)*.08)];hi=list[Math.floor((list.length-1)*.92)];
    // Something between that stands above both waters is a bank or a road over a culvert: nothing falls there.
    const d=hi-lo;
    if (list.at(-1)>hi+.6+Math.max(0,d-5)*.3) {bar[r*size+c]=1;continue;}
    const low=list.filter(y=>y<lo+d*.2).length,high=list.filter(y=>y>hi-d*.2).length;
    // Ten metres and more is a fall on fewer readings: rock and spray hide much of it, and its line is bent.
    if (d<DROP || low+high<list.length*(d>10?.5:.7) || Math.min(low,high)<list.length*(d>10?.08:.2)) continue;
    if (bank(c,r,hi-d*.2)) {bar[r*size+c]=1;continue;}
    middle[r*size+c]=(lo+hi)/2;any=true;
  }
  if (!any) return [];
  // A line is not broken by one node that rocks or spray spoil: it takes its neighbours' middle. Once only: it adds a node to what this rests on.
  const sure=middle.slice();
  for (let r=RIM+1;r<size-RIM-1;r++) for (let c=RIM+1;c<size-RIM-1;c++) if (Number.isNaN(sure[r*size+c]) && !bar[r*size+c] && !near(...at(c,r))) {
    let sum=0,t=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const m=sure[(r+j)*size+c+i];if (!Number.isNaN(m)) {sum+=m;t++;}}
    if (t>4) middle[r*size+c]=sum/t;
  }
  // How far each node stands above its own middle; beside a bank, as the water nearest it does.
  const over=(c,r)=>{
    const m=middle[r*size+c];
    if (Number.isNaN(m)) return NaN;
    if (use[r*size+c]) return raw[r*size+c]-m || 1e-4;
    let sum=0,t=0;
    for (let j=Math.max(0,r-2);j<=Math.min(size-1,r+2);j++) for (let i=Math.max(0,c-2);i<=Math.min(size-1,c+2);i++) if (use[j*size+i]) {const g=1/((i-c)**2+(j-r)**2);sum+=raw[j*size+i]*g;t+=g;}
    return t?sum/t-m || 1e-4:NaN;
  },out=[],ends=new Map();
  for (let r=0;r<size-1;r++) for (let c=0;c<size-1;c++) {
    if (Number.isNaN(middle[r*size+c])) continue;
    const v=[[c,r],[c+1,r],[c+1,r+1],[c,r+1]],f=v.map(p=>over(...p)),cuts=[],sides=[];
    if (f.some(Number.isNaN)) continue;
    for (let k=0;k<4;k++) {
      const a=f[k],b=f[(k+1)%4];
      if (a>0===b>0) continue;
      const t=a/(a-b),q=v[k],s=v[(k+1)%4];
      sides.push([`h${c},${r}`,`v${c+1},${r}`,`h${c},${r+1}`,`v${c},${r}`][k]);cuts.push(at(q[0]+(s[0]-q[0])*t,q[1]+(s[1]-q[1])*t));
    }
    if (cuts.length===2 && Math.hypot(cuts[1][0]-cuts[0][0],cuts[1][1]-cuts[0][1])>.4) {
      out.push({cuts,sides,rim:c===RIM || r===RIM || c===size-RIM-2 || r===size-RIM-2});
      for (const k of sides) ends.set(k,(ends.get(k) ?? 0)+1);
    }
  }
  // A lone piece of a few metres is a boulder or a seam in the survey, never yet a fall. (At the rim the next piece may lie out of sight.)
  const kept=out.filter(f=>f.rim || f.sides.some(k=>ends.get(k)>1)),lines=kept.map(f=>f.cuts),open=[];
  for (const f of kept) f.sides.forEach((k,i)=>{if (ends.get(k)===1) open.push({f,at:f.cuts[i],from:f.cuts[1-i],used:false});});
  // A node that rock spoils breaks a line, and its ends lie where the fall is as high as ever: across one cell they are joined, and else run on a cell's length while water stands at two heights beside them.
  const reading=(x,z)=>{const [x0,z0]=at(0,0),cell=at(1,0)[0]-x0,c=Math.round((x-x0)/cell),r=Math.round((z-z0)/cell);return c<0 || r<0 || c>=size || r>=size || !use[r*size+c]?NaN:raw[r*size+c];};
  const cell=at(1,0)[0]-at(0,0)[0]+.01,gap=(a,b)=>Math.max(Math.abs(a.at[0]-b.at[0]),Math.abs(a.at[1]-b.at[1]));
  for (const a of open) if (!a.used) {
    const b=open.filter(q=>q.f!==a.f && !q.used && gap(a,q)<cell).sort((p,q)=>gap(a,p)-gap(a,q))[0];
    if (b && gap(a,b)>.4) {a.used=b.used=true;lines.push([a.at,b.at]);}
  }
  for (const {at:p,from,used} of open) if (!used) {
    const l=Math.hypot(p[0]-from[0],p[1]-from[1]),dx=(p[0]-from[0])/l,dz=(p[1]-from[1])/l,side=o=>reading(p[0]+dx*5-dz*o,p[1]+dz*5+dx*o);
    // (Not where another line goes by: one river falls once.)
    const end=[p[0]+dx*7.9,p[1]+dz*7.9],taken=kept.some(({cuts:[a,b]})=>Math.min(segmentDistance((p[0]+end[0])/2,(p[1]+end[1])/2,a,b),segmentDistance(...end,a,b))<3.5);
    if (!taken && Math.abs(side(12)-side(-12))>=DROP) lines.push([p,end]);
  }
  return lines;
}
