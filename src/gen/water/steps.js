// Where water falls. The map draws dams, weirs and gates as lines across it; the survey, and a level smoothed over it, runs down
// from one side to the other as a slope. These lines part the water: each side is levelled by its own readings alone.
import {overlaps} from '../../data/geography.js';
import {segmentDistance} from '../recreation/geometry.js';
import {area,orientedBox} from '../buildings/poly.js';

const KINDS=/^(dam|weir|lock_gate)$/,ON=14;
export const CUT=.3;

const crosses=(ax,az,bx,bz,cx,cz,dx,dz)=>{
  const side=(px,pz,qx,qz,x,z)=>(qx-px)*(z-pz)-(qz-pz)*(x-px);
  return side(ax,az,bx,bz,cx,cz)>0!==side(ax,az,bx,bz,dx,dz)>0 && side(cx,cz,dx,dz,ax,az)>0!==side(cx,cz,dx,dz,bx,bz)>0;
};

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

/** list: [[[x,z]...]] lines. null where there are none; else {lines, parts(x0,z0,x1,z1), near(x,z,d)}. */
export function barriers(list) {
  const lines=list.filter(p=>p.length>1);
  if (!lines.length) return null;
  const segments=lines.flatMap(p=>p.slice(1).map((b,i)=>[p[i][0],p[i][1],b[0],b[1]]));
  return {lines,
    parts(x0,z0,x1,z1) {
      const w=Math.min(x0,x1),e=Math.max(x0,x1),n=Math.min(z0,z1),s=Math.max(z0,z1);
      for (const [a,b,c,d] of segments) if ((a<=e || c<=e) && (a>=w || c>=w) && (b<=s || d<=s) && (b>=n || d>=n) && crosses(x0,z0,x1,z1,a,b,c,d)) return true;
      return false;
    },
    near:(x,z,r)=>segments.some(([a,b,c,d])=>Math.min(a,c)-r<x && Math.max(a,c)+r>x && Math.min(b,d)-r<z && Math.max(b,d)+r>z && segmentDistance(x,z,[a,b],[c,d])<r)};
}

/** The mapped lines in a tile's window, run on to the bank where they stop just short of it. wet(x,z): is there water? */
export function mappedSteps(tile,wet) {
  const out=[];
  for (const f of tile.vectors.works ?? []) {
    if (!KINDS.test(f.kind) || !overlaps(f.box,tile.padded,ON)) continue;
    const line=lineOf(f);
    if (!line) {out.push([...f.outer,f.outer[0]]);continue;}
    const p=line.points.slice(),on=(a,b)=>{
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<.1) return null;
      const at=d=>[b[0]+(b[0]-a[0])/l*d,b[1]+(b[1]-a[1])/l*d];
      if (!wet(...b)) return null;
      for (let d=2;d<=ON;d+=2) if (!wet(...at(d))) return at(d);
      return null;
    };
    const last=on(p.at(-2),p.at(-1)),first=on(p[1],p[0]);
    if (last) p.push(last);
    if (first) p.unshift(first);
    out.push(p);
  }
  return out;
}

const REACH=5,DROP=1.2;
/**
 * Falls the map does not draw: where the survey's water within 40 m stands at two heights with little between, the line half way down.
 * raw: a reading at each node of a lattice (levels.js), use: 1 where it is of open water that may fall; near(x,z): a mapped line is by.
 * Every value rests on nodes close by, so neighbours find the same line. Returns [[[x,z],[x,z]]...].
 */
export function fallsInSurvey({raw,use,size,at,near}) {
  const middle=new Float32Array(size*size).fill(NaN);
  let any=false;
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    let lo=Infinity,hi=-Infinity;
    const list=[];
    for (let j=Math.max(0,r-REACH);j<=Math.min(size-1,r+REACH);j++) for (let i=Math.max(0,c-REACH);i<=Math.min(size-1,c+REACH);i++) {
      const o=j*size+i;
      if (!use[o]) continue;
      const y=raw[o];
      list.push(y);if (y<lo) lo=y;if (y>hi) hi=y;
    }
    if (list.length<12 || hi-lo<DROP || near(...at(c,r))) continue;
    list.sort((a,b)=>a-b);
    lo=list[Math.floor((list.length-1)*.08)];hi=list[Math.floor((list.length-1)*.92)];
    const d=hi-lo,low=list.filter(y=>y<lo+d*.2).length,high=list.filter(y=>y>hi-d*.2).length;
    if (d<DROP || low+high<list.length*.68 || Math.min(low,high)<list.length*.15) continue;
    middle[r*size+c]=(lo+hi)/2;any=true;
  }
  if (!any) return [];
  // How far each node stands above its own middle; beside a bank, as the water nearest it does.
  const over=(c,r)=>{
    const m=middle[r*size+c];
    if (Number.isNaN(m)) return NaN;
    if (use[r*size+c]) return raw[r*size+c]-m || 1e-4;
    let sum=0,t=0;
    for (let j=Math.max(0,r-2);j<=Math.min(size-1,r+2);j++) for (let i=Math.max(0,c-2);i<=Math.min(size-1,c+2);i++) if (use[j*size+i]) {const g=1/((i-c)**2+(j-r)**2);sum+=raw[j*size+i]*g;t+=g;}
    return t?sum/t-m || 1e-4:NaN;
  },out=[];
  for (let r=0;r<size-1;r++) for (let c=0;c<size-1;c++) {
    if (Number.isNaN(middle[r*size+c])) continue;
    const v=[[c,r],[c+1,r],[c+1,r+1],[c,r+1]],f=v.map(p=>over(...p)),cuts=[];
    if (f.some(Number.isNaN)) continue;
    for (let k=0;k<4;k++) {
      const a=f[k],b=f[(k+1)%4];
      if (a>0===b>0) continue;
      const t=a/(a-b),q=v[k],s=v[(k+1)%4];
      cuts.push(at(q[0]+(s[0]-q[0])*t,q[1]+(s[1]-q[1])*t));
    }
    if (cuts.length===2 && Math.hypot(cuts[1][0]-cuts[0][0],cuts[1][1]-cuts[0][1])>.4) out.push(cuts);
  }
  return out;
}
