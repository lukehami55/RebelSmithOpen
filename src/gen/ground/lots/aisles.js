// Rows along mapped parking aisles. An aisle says where a module is: a row of stalls lies on each side of it, its
// noses away from the lane. What the picture is asked is only how: the stalls' slant, the spacing of their lines,
// where the lines fall and how far from the lane the row begins. A straight run is read whole where every tile that owns
// some of it can see all of it, else in pieces fixed along it, so tiles agree. Where the photograph is too soft to show
// lines, a lot's aisle still gets ordinary rows on ground that is plainly paved.
import {CHUNK} from './field.js';
import {insidePolygon} from '../../../data/geography.js';

const TILE=256,HALO=64,PIECE=48,MARGIN=6,STEP=.5,BIN=.25,DEPTH=5.5,DEPTH_SLANT=5.8;
// Stall slants as shear (along the row per metre across it): 90, 75, 70, 60, 50 and 45 degrees.
const SHEARS=[0,.27,-.27,.36,-.36,.58,-.58,.84,-.84,1,-1];
const WIDTHS=Array.from({length:12},(_,i)=>2.42+i*.05);

/** Straight runs of a line: [{ax,az,dx,dz,length}] where it turns less than 4 degrees in all. */
export function straightRuns(points,least=12) {
  const out=[];
  let start=0;
  const dir=(i)=>{const [ax,az]=points[i],[bx,bz]=points[i+1],l=Math.hypot(bx-ax,bz-az) || 1;return [(bx-ax)/l,(bz-az)/l,l];};
  for (let i=1;i<=points.length-1;i++) {
    const last=i===points.length-1;
    let bend=false;
    if (!last) {const [a,b]=dir(start),[c,d]=dir(i);bend=a*c+b*d<Math.cos(4*Math.PI/180);}
    if (last || bend) {
      const [ax,az]=points[start],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
      if (l>=least) out.push({ax,az,dx:(bx-ax)/l,dz:(bz-az)/l,length:l});
      start=i;
    }
  }
  return out;
}

/** Does every tile that may own a stall of this run hold all of it, with margins, inside its padded window? */
function seenWhole({ax,az,dx,dz,length}) {
  const xs=[],zs=[];
  for (const [s,v] of [[-MARGIN,-13],[-MARGIN,13],[length+MARGIN,-13],[length+MARGIN,13]]) {xs.push(ax+dx*s-dz*v);zs.push(az+dz*s+dx*v);}
  const w=Math.min(...xs),e=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
  for (let tz=Math.floor(n/TILE);tz<=Math.floor(s/TILE);tz++) for (let tx=Math.floor(w/TILE);tx<=Math.floor(e/TILE);tx++)
    if (w<tx*TILE-HALO+2 || e>(tx+1)*TILE+HALO-2 || n<tz*TILE-HALO+2 || s>(tz+1)*TILE+HALO-2) return false;
  return true;
}

/**
 * Where a piece is read from and which tiles lay its stalls. A choice about a row (its slant, its partner) may rest only on
 * rows every one of those tiles reads too, so the tiles at a seam make the same choice: one decision per lot.
 */
function zone(run,s0,s1,side) {
  const at=(s,v)=>[run.ax+run.dx*s-run.dz*v*side,run.az+run.dz*s+run.dx*v*side],box=pts=>[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
  const read=box([at(s0-MARGIN,-13),at(s0-MARGIN,13),at(s1+MARGIN,-13),at(s1+MARGIN,13)]),[w,n,e,s]=box([at(s0-1,0),at(s1+1,0),at(s0-1,10),at(s1+1,10)]),own=[];
  for (let tz=Math.floor(n/TILE);tz<=Math.floor(s/TILE);tz++) for (let tx=Math.floor(w/TILE);tx<=Math.floor(e/TILE);tx++) own.push([tx,tz]);
  return {read,own};
}
/** Does every tile that lays row a's stalls read row b whole? */
const heldFor=(a,b)=>a.zone.own.every(([tx,tz])=>{const [w,n,e,s]=b.zone.read;return w>tx*TILE-HALO+2 && e<(tx+1)*TILE+HALO-2 && n>tz*TILE-HALO+2 && s<(tz+1)*TILE+HALO-2;});

/** Does the band a row would fill beside this piece lie in a mapped lot all along? */
function mapped(lots,run,s0,s1,side) {
  const pts=[s0+2,(s0+s1)/2,s1-2].map(s=>[run.ax+run.dx*s-run.dz*6.4*side,run.az+run.dz*s+run.dx*6.4*side]);
  return lots.some(l=>pts.every(([x,z])=>x>l.box[0] && x<l.box[2] && z>l.box[1] && z<l.box[3] && insidePolygon(x,z,{outer:l.outer,holes:l.holes ?? []})));
}

/** Contrast at a point (NaN off hard ground), from the world-fixed chunks of the lot field. */
function sampler(field) {
  return (x,z)=>{
    const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),c=field.chunk(cx,cz);
    if (!c) return NaN;
    const i=Math.floor(x-cx*CHUNK),j=Math.floor(z-cz*CHUNK);
    if (!c.hard[j*CHUNK+i]) return NaN;
    const k=CHUNK/STEP;
    return c.contrast[Math.floor((z-cz*CHUNK)/STEP)*k+Math.floor((x-cx*CHUNK)/STEP)];
  };
}

/**
 * Rows read along aisles. aisles: [{points,id}]; inside(x,z): the point lies where this tile can read.
 * -> rows as solve.js gives them: {x,z,ux,uz,side,pitch,count,shear,score,weight,module,depth,aisle}; rows.decided: the sides of straight
 * pieces the picture was asked about, rows or none: [{ax,az,dx,dz,length,nx,nz}] (see settled).
 */
export function readAisles(field,aisles,inside) {
  const at=sampler(field),out=[],decided=[],runs=aisles.flatMap(a=>straightRuns(a.points));
  // A car module: another lane runs alongside, a row's depth or two away. Truck and bus lots are deeper.
  const module=(run,s0,s1,side)=>runs.some(o=>{
    if (o===run || Math.abs(o.dx*run.dx+o.dz*run.dz)<.98) return false;
    const mx=run.ax+run.dx*(s0+s1)/2,mz=run.az+run.dz*(s0+s1)/2,ex=o.ax-mx,ez=o.az-mz,along=ex*o.dx+ez*o.dz,px=o.ax-o.dx*along,pz=o.az-o.dz*along;
    const across=((px-mx)*-run.dz+(pz-mz)*run.dx)*side;
    return across>9 && across<24 && -along>-4 && -along<o.length+4;
  });
  for (const aisle of aisles) {
    const read=[];
    for (const run of straightRuns(aisle.points)) {
      // A run every tile that owns some of it can see whole is read whole; a longer one in pieces fixed along it.
      const pieces=seenWhole(run)?1:Math.max(1,Math.round(run.length/PIECE)),size=run.length/pieces;
      for (let k=0;k<pieces;k++) {
        const s0=k*size,s1=(k+1)*size;
        // Whole or not at all: a piece read from part of its ground would differ from tile to tile.
        if (![[s0-MARGIN,0],[s1+MARGIN,0],[s0-MARGIN,13],[s1+MARGIN,-13],[s0-MARGIN,-13],[s1+MARGIN,13]].every(([s,v])=>inside(run.ax+run.dx*s-run.dz*v,run.az+run.dz*s+run.dx*v))) continue;
        for (const side of [1,-1]) {
          const row=readSide(at,run,s0,s1,side,SHEARS,aisle.lot && (module(run,s0,s1,side) || mapped(field.lots ?? [],run,s0,s1,side) && 'mapped'));
          if (row) read.push({row,run,s0,s1,side,zone:zone(run,s0,s1,side)});
          // Looked at: whether stalls are there or not, the picture has said so.
          if (row!==undefined) decided.push({ax:run.ax+run.dx*s0,az:run.az+run.dz*s0,dx:run.dx,dz:run.dz,length:s1-s0,nx:-run.dz*side,nz:run.dx*side});
        }
      }
    }
    // One aisle, one slant: both sides lean the way traffic runs, and the surer reading of what all its tiles see decides.
    for (const q of read) {
      const votes=new Map();
      for (const {row,zone} of read) if (!row.inferred && heldFor(q,{zone})) votes.set(row.local,(votes.get(row.local) ?? 0)+row.score*row.count);
      const total=[...votes.values()].reduce((a,b)=>a+b,0),[shear,weight]=[...votes].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0] ?? [0,0];
      let row=q.row;
      // A vote turns a row; where its slant finds nothing there, the row keeps its own reading.
      if (!row.inferred && row.local!==shear && weight>total*.55) row=readSide(at,q.run,q.s0,q.s1,q.side,[shear]) ?? row;
      if (row) out.push({...row,aisle:aisle.id,run:q.run,s0:q.s0,s1:q.s1,zone:q.zone});
    }
  }
  // One lot, one stall angle: aisles side by side lean by the same amount, each its own way.
  for (const r of out) {
    const votes=new Map();
    for (const o of out) if (!o.inferred && Math.abs(o.ux*r.ux+o.uz*r.uz)>.99 && Math.hypot(o.x-r.x,o.z-r.z)<70 && heldFor(r,o)) votes.set(Math.abs(o.local),(votes.get(Math.abs(o.local)) ?? 0)+o.score*o.count);
    const total=[...votes.values()].reduce((a,b)=>a+b,0),[mag,weight]=[...votes].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0] ?? [0,0];
    if (!r.inferred && votes.size && Math.abs(r.local)!==mag && weight>total*.6) r.refit=mag;
  }
  for (let i=0;i<out.length;i++) {
    const r=out[i];
    if (r.refit===undefined) continue;
    const again=readSide(at,r.run,r.s0,r.s1,r.side,r.refit?[r.refit,-r.refit]:[0]);
    out[i]=again?{...again,aisle:r.aisle,zone:r.zone}:r;
  }
  out.splice(0,out.length,...out.filter(Boolean));
  pairUp(out);
  out.decided=decided;
  return out;
}

/** One side of one piece: the best comb, the band it fills, the lattice of its lines. */
function readSide(at,run,s0,s1,side,shears=SHEARS,lot=false) {
  const {ax,az,dx,dz}=run,nx=-dz*side,nz=dx*side,u0=s0-MARGIN,u1=s1+MARGIN,nu=Math.round((u1-u0)/STEP),V0=1.25,nv=22;
  // The ground beside the lane, unrolled: u along the run, v away from its middle.
  const grid=new Float32Array(nu*nv);
  let known=0;
  for (let j=0;j<nv;j++) {
    const v=V0+j*STEP;
    for (let i=0;i<nu;i++) {
      const u=u0+(i+.5)*STEP,value=at(ax+dx*u+nx*v,az+dz*u+nz*v);
      grid[j*nu+i]=value;
      if (value===value) known++;
    }
  }
  if (known<nu*nv*.35) return undefined;
  // Which comb answers best over a broad band: slant and spacing.
  const best=comb(grid,nu,nv,u0,2.4,8.6,V0,shears);
  if (!best || best.a<.075) return lot?inferred(grid,nu,nv,run,s0,s1,side,V0,lot==='mapped'?1:0):null;
  // How far the band of stalls runs across: where this comb is heard, line by line.
  const across=[];
  for (let j=0;j<nv;j++) across.push(line(grid,nu,j,best,u0,V0));
  // The band begins where the comb starts to answer after the lane, which does not: the edge, not the loudest stretch.
  const slant=Math.abs(best.shear)>.2,depth=slant?DEPTH_SLANT:DEPTH,deep=depth*(slant?1/Math.hypot(1,best.shear):1),mean=(a,b)=>{
    let s=0,n=0;
    for (let j=Math.max(0,Math.round((a-V0)/STEP));j<=Math.min(nv-1,Math.round((b-V0)/STEP));j++) {s+=across[j];n++;}
    return n?s/n:0;
  };
  let front=0,edge=-Infinity;
  for (let v=1.6;v<=6.2;v+=.25) {const e=mean(v,v+deep)-mean(v-2.5,v-.25)*.8;if (e>edge) {edge=e;front=v;}}
  if (mean(front,front+deep)<Math.max(...across)*.35) return null;
  // Stalls: centres between lines. A line stands where t=u-shear*(v-vc) is a whole number of pitches past the phase.
  const vc=front+depth/2*(slant?1/Math.hypot(1,best.shear):1),p=best.pitch,first=(best.phase/(2*Math.PI))*p+p/2;
  const k0=Math.ceil((s0-first)/p),k1=Math.ceil((s1-first)/p)-1;
  if (k1<k0) return null;
  // Where along the band the comb is heard, stall by stall.
  const seen=[];
  for (let k=k0;k<=k1;k++) seen.push(local(grid,nu,nv,best,u0,V0,first+k*p,front,depth));
  const um=first+(k0+k1)/2*p,x=ax+dx*um+nx*vc,z=az+dz*um+nz*vc;
  return {x,z,mx:x,mz:z,ux:dx,uz:dz,side:side,face:1,nx,nz,pitch:p,count:k1-k0+1,shear:best.shear*side,local:best.shear,score:best.a,weight:best.a*Math.sqrt(s1-s0),depth,deep,front,seen,module:{},double:false,slope:0};
}

/**
 * A side of a mapped parking aisle whose ground is plainly lot pavement, where the photograph is too soft to show lines:
 * an ordinary row, square, 2.74 m stalls counted from the start of the run, beginning 3.6 m from the lane's middle.
 */
function inferred(grid,nu,nv,run,s0,s1,side,V0,trim=0) {
  const front=3.6,pitch=2.74;
  let hard=0,n=0;
  for (let j=0;j<nv;j++) {const v=V0+j*STEP;if (v<front+.4 || v>front+5) continue;for (let i=0;i<nu;i++) {n++;hard+=grid[j*nu+i]===grid[j*nu+i]?1:0;}}
  // Crowns hide some of it; most must be plainly paved.
  if (hard<n*.7) return null;
  // Without a lane alongside, the row's ends are where cars turn: a stall short each end.
  const k0=Math.ceil(s0/pitch-.5)+trim,k1=Math.ceil(s1/pitch-.5)-1-trim;
  if (k1-k0<3) return null;
  const um=((k0+k1)/2+.5)*pitch,vc=front+DEPTH/2,nx=-run.dz*side,nz=run.dx*side;
  return {x:run.ax+run.dx*um+nx*vc,z:run.az+run.dz*um+nz*vc,ux:run.dx,uz:run.dz,side,face:1,nx,nz,pitch,count:k1-k0+1,shear:0,local:0,score:.05,weight:.05,depth:DEPTH,deep:DEPTH,front,
    // The mapped module is the evidence, heard along the whole run: parked cars hide the paving, they do not speak against a stall.
    seen:new Array(k1-k0+1).fill(.04),module:{},double:false,slope:0,inferred:true};
}

// The comb's wave at each bin depends only on where the bins start and the pitch (a slant and its mirror share both): worked out once.
const waves=new Map();
function waveOf(t0,pitch,nb) {
  const key=`${t0}|${pitch}`;
  let wave=waves.get(key);
  if (!wave || wave.cos.length<nb) {
    const n=Math.max(nb,wave?.cos.length*2 || 256),cos=new Float64Array(n),sin=new Float64Array(n);
    for (let q=0;q<n;q++) {const angle=2*Math.PI*(t0+(q+.5)*BIN)/pitch;cos[q]=Math.cos(angle);sin[q]=Math.sin(angle);}
    waves.set(key,wave={cos,sin});
  }
  return wave;
}
/** Strongest comb over v in [a,b]: {a, pitch, shear, phase}. Samples are binned along t=u-shear*(v-vc). */
function comb(grid,nu,nv,u0,a,b,V0,shears) {
  const j0=Math.max(0,Math.round((a-V0)/STEP)),j1=Math.min(nv-1,Math.round((b-V0)/STEP)),vc=(a+b)/2,span=nu*STEP+Math.abs(b-a)+2,nb=Math.ceil(span/BIN);
  const sum=new Float64Array(nb),count=new Float64Array(nb);
  let best=null;
  for (const shear of shears) {
    sum.fill(0);count.fill(0);
    const t0=-Math.abs(shear)*(b-a)/2-1;
    for (let j=j0;j<=j1;j++) {
      const v=V0+j*STEP,o=j*nu;
      for (let i=0;i<nu;i++) {
        const value=grid[o+i];
        if (value!==value) continue;
        const t=(i+.5)*STEP-shear*(v-vc),q=Math.floor((t-t0)/BIN);
        if (q>=0 && q<nb) {sum[q]+=value;count[q]++;}
      }
    }
    let n=0;
    for (let q=0;q<nb;q++) n+=count[q];
    if (n<60) continue;
    const stretch=Math.hypot(1,shear);
    for (const w of WIDTHS) {
      const pitch=w*stretch,{cos,sin}=waveOf(t0,pitch,nb);
      let re=0,im=0;
      for (let q=0;q<nb;q++) if (count[q]) {re+=sum[q]*cos[q];im+=sum[q]*sin[q];}
      // A slant must earn its place: square stalls are the usual answer.
      const amp=Math.hypot(re,im)/n*(shear?.93:1);
      if (!best || amp>best.a) best={a:amp,pitch,shear,phase:Math.atan2(im,re),vc,u0};
    }
  }
  if (!best) return null;
  // Phase of the bins' frame, moved to u measured along the run (t=u-u0-... at v=vc).
  best.phase=best.phase+2*Math.PI*u0/best.pitch;
  return best;
}
/** One line across: how strongly it answers the chosen comb. */
function line(grid,nu,j,c,u0,V0) {
  const v=V0+j*STEP,o=j*nu;
  let re=0,im=0,n=0;
  for (let i=0;i<nu;i++) {
    const value=grid[o+i];
    if (value!==value) continue;
    const t=u0+(i+.5)*STEP-c.shear*(v-c.vc),angle=2*Math.PI*t/c.pitch;
    re+=value*Math.cos(angle);im+=value*Math.sin(angle);n++;
  }
  return n>12?Math.hypot(re,im)/n:0;
}
/** Agreement with the comb's own phase over one stall: positive where its lines are there. */
function local(grid,nu,nv,c,u0,V0,uc,front,depth) {
  let s=0,n=0;
  for (let j=0;j<nv;j++) {
    const v=V0+j*STEP;
    if (v<front || v>front+depth) continue;
    const o=j*nu;
    for (let du=-c.pitch;du<=c.pitch;du+=STEP) {
      const i=Math.floor((uc+du-u0)/STEP);
      if (i<0 || i>=nu) continue;
      const value=grid[o+i];
      if (value!==value) continue;
      const t=u0+(i+.5)*STEP-c.shear*(v-c.vc);
      s+=value*Math.cos(2*Math.PI*t/c.pitch-c.phase);n++;
    }
  }
  return n>8?s/n:NaN;
}

/**
 * Two rows read from opposite lanes that meet nose to nose are one module: the ground between their lane edges is
 * shared out evenly, so their heads meet on one line. Rows are moved across only.
 */
export function pairUp(rows) {
  // In an order of the world's, and only with a row that every tile laying either of them reads too.
  const order=rows.toSorted((a,b)=>a.x-b.x || a.z-b.z);
  for (const a of order) for (const b of order) {
    if (a===b || a.paired || b.paired || a.nx*b.nx+a.nz*b.nz>-.995 || a.zone && b.zone && !(heldFor(a,b) && heldFor(b,a))) continue;
    const dx=b.x-a.x,dz=b.z-a.z,across=dx*a.nx+dz*a.nz,along=Math.abs(dx*a.ux+dz*a.uz);
    if (across<2 || across>a.deep+b.deep+2.5 || along>(a.count*a.pitch+b.count*b.pitch)/2-3) continue;
    // Lane edges of the two rows, measured along a's normal.
    const fa=-a.deep/2,fb=across+b.deep/2,w=fb-fa;
    if (w<8.8 || w>13.2) continue;
    const half=w/2;
    for (const [r,c,k] of [[a,fa+half/2,1],[b,fb-half/2,-1]]) {
      const shift=c-(r===a?0:across);
      r.x+=a.nx*shift;r.z+=a.nz*shift;r.mx=r.x;r.mz=r.z;
      r.depth=half*(Math.abs(r.local)>.2?Math.hypot(1,r.local):1);r.deep=half;r.paired=true;
    }
    // One set of lines for both halves: the less sure row takes the surer one's spacing and phase.
    if (Math.abs(a.pitch/b.pitch-1)<.03 && a.local===-b.local*(a.ux*b.ux+a.uz*b.uz)) {
      const [lead,follow]=a.score>=b.score?[a,b]:[b,a],p=lead.pitch;
      const phase=r=>{const m=(r.x*lead.ux+r.z*lead.uz)-(r.count%2?0:p/2);return ((m%p)+p)%p;};
      let shift=phase(lead)-phase(follow);
      shift-=Math.round(shift/p)*p;
      follow.x+=lead.ux*shift;follow.z+=lead.uz*shift;follow.mx=follow.x;follow.mz=follow.z;follow.pitch=p;
    }
  }
}

/** Has the aisle reader looked at the ground on this side (outward nx,nz) of a lane through x,z? */
export function settled(decided,x,z,nx,nz) {
  for (const d of decided ?? []) {
    const ex=x-d.ax,ez=z-d.az,s=ex*d.dx+ez*d.dz,off=Math.abs(-ex*d.dz+ez*d.dx);
    if (s>-1 && s<d.length+1 && off<2 && nx*d.nx+nz*d.nz>.9) return true;
  }
  return false;
}
