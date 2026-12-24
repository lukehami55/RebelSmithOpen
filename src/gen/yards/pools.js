// Read: swimming pools in back yards, from the photograph alone. Water is greener-blue than anything else in a yard and swallows
// near infrared; blue roofs, tarps and cars shine in infrared, and cast shadow is dark in every band. No single test tells them
// apart in every survey, so each blob gets a score from all of these together (weights: logistic regression over 12,900 blobs hand-sorted
// in 111 random tiles of 14 regions, and scored on other places). Few false pools matter more than a missed one.
import {describe} from '../recreation/evidence.js';
import {insideRing} from '../recreation/geometry.js';
import {pixelReader} from '../ground/pixels.js';

const STEP=.5,EDGE=48,LEVELS=[.07,.12,.19,.28],REACH=26,CELL=8;
/** What a blob is weighed by, in the order of WEIGHTS. */
export const FEATURES=['teal','tealTop','water','waterTop','waterOver','tealOver','light','lightOver','size','sizeOff','fill','ratio','ringRoof','roof','front','dark','deep','strong','dry','blue','small'];
export const WEIGHTS={bias:-11.38,w:[-4.89,11.20,-10.73,-3.10,14.58,7.06,3.04,1.28,0.20,-0.44,4.79,0.29,0.61,-5.21,-3.52,4.48,10.50,-6.63,-14.01,-4.44,-0.47]};
/** A blob this sure is taken for a pool: every third yard has one where summers are long, one in twenty elsewhere, so there less will do. */
export const SURE={warm:.8,cool:2};
const WARM=new Set(['florida','california','texas','desert','hawaii']);

const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/** Distance from a house's walls and how far in front of it a spot lies, for the nearest house: {d, front, house} */
function nearestHouse(houses,x,z) {
  let best=null;
  for (const h of houses) {
    const f=h.frame,dx=x-f.x,dz=z-f.z;
    if (Math.abs(dx)+Math.abs(dz)>95) continue;
    const u=dx*f.ux+dz*f.uz,v=dz*f.ux-dx*f.uz,d=Math.hypot(Math.max(0,Math.abs(u)-f.hu),Math.max(0,Math.abs(v)-f.hv));
    if (!best || d<best.d) best={d,front:Math.max(0,u-f.hu),house:h};
  }
  return best;
}

/** Every blue-green blob near a house with its measurements `f` (see FEATURES), of every level of blue. */
export function poolBlobs(tile,houses) {
  if (!tile.imagery || !houses.length) return [];
  const [w,n]=tile.bounds.map(v=>v-EDGE),cols=Math.round((tile.bounds[2]-tile.bounds[0]+2*EDGE)/STEP),rows=Math.round((tile.bounds[3]-tile.bounds[1]+2*EDGE)/STEP),N=cols*rows;
  // Only ground within reach of a house is looked at; well outside the tile only behind homes this tile has a hand in (seams.js).
  const cw=Math.ceil(cols*STEP/CELL),ch=Math.ceil(rows*STEP/CELL),near=new Uint8Array(cw*ch);
  const rim=(EDGE-16)/CELL;
  for (const {frame:f,mine=true} of houses) {
    const r=Math.hypot(f.hu,f.hv)+REACH,i0=mine?0:rim,i1=cw-1-i0,j0=i0,j1=ch-1-j0;
    for (let j=Math.max(j0,Math.floor((f.z-r-n)/CELL));j<=Math.min(j1,Math.floor((f.z+r-n)/CELL));j++) for (let i=Math.max(i0,Math.floor((f.x-r-w)/CELL));i<=Math.min(i1,Math.floor((f.x+r-w)/CELL));i++) near[j*cw+i]=1;
  }
  const p=pixelReader(tile.imagery),raw=[0,1,2,3].map(()=>new Float32Array(N)),known=new Uint8Array(N);
  for (let j=0,o=0;j<rows;j++) for (let i=0;i<cols;i++,o++) {
    if (!near[Math.floor(j*STEP/CELL)*cw+Math.floor(i*STEP/CELL)] || !p.at(w+(i+.5)*STEP,n+(j+.5)*STEP)) continue;
    known[o]=1;raw[0][o]=p.r;raw[1][o]=p.g;raw[2][o]=p.b;raw[3][o]=p.nir===p.nir?p.nir:p.g;
  }
  // Evened over 1.5 m: the sharpened rims of the photograph are not water. Done where it is asked for: most of a town is neither blue nor
  // green-blue, and its red and green alone say so.
  const teal=new Float32Array(N),water=new Float32Array(N),light=new Float32Array(N),deep=new Float32Array(N),blue=new Float32Array(N),done=new Uint8Array(N),hot=[];
  const mean=(q,o)=>{const a=o-cols,b=o+cols;return (q[a-1]+q[a]+q[a+1]+q[o-1]+q[o]+q[o+1]+q[b-1]+q[b]+q[b+1])/9;};
  const even=(o,r=mean(raw[0],o),g=mean(raw[1],o))=>{
    const b=mean(raw[2],o),ir=mean(raw[3],o),l=(r+g+b)/3;
    done[o]=1;light[o]=l;teal[o]=(Math.min(g,b*1.02)-r)/(l+18);water[o]=(g-ir)/(g+ir+8);deep[o]=(g-ir)/100;blue[o]=(b-g)/(l+18);
  };
  for (let j=1;j<rows-1;j++) for (let i=1;i<cols-1;i++) {
    const o=j*cols+i;
    if (!known[o]) continue;
    const r=mean(raw[0],o),g=mean(raw[1],o);
    // At the least light and the lowest level.
    if (g-r<=LEVELS[0]*56) continue;
    even(o,r,g);
    if (teal[o]>LEVELS[0] && water[o]>-.12 && light[o]>38) hot.push(o);
  }
  if (!hot.length) return [];
  const roofs=roofMask(tile,w,n,cols,rows),out=[],seen=new Uint8Array(N),stamp=new Int32Array(N);
  let id=0;
  LEVELS.forEach((level,k)=>{
    const bit=k+1,open=o=>teal[o]>level && water[o]>-.12 && light[o]>38 && roofs[o]<2,stack=[];
    for (const s of hot) {
      if (seen[s]>=bit || !open(s)) continue;
      const cells=[];
      let count=0;
      stack.push(s);seen[s]=bit;
      while (stack.length) {
        const o=stack.pop();
        if (++count<=1200) cells.push(o);
        for (const q of [o-1,o+1,o-cols,o+cols]) if (seen[q]<bit && known[q] && open(q)) {seen[q]=bit;stack.push(q);}
      }
      if (count<20 || count>1040) continue;
      const blob=measure(cells,++id);
      if (blob) out.push(blob);
    }
  });
  return out;

  function measure(cells,id) {
    const shape=describe(cells,cols,STEP,[w,n]),home=nearestHouse(houses,shape.u,shape.v);
    // Too long, too large or too blue for any pool: not worth a closer look.
    if (!home || home.d>REACH || shape.area>=200 || shape.long>=26) return null;
    let i0=cols,i1=0,j0=rows,j1=0,sums=[0,0,0,0,0,0];
    const tones=[],waters=[];
    for (const o of cells) {
      const i=o%cols,j=(o-i)/cols;
      stamp[o]=id;
      i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j);
      sums[0]+=teal[o];sums[1]+=water[o];sums[2]+=light[o];sums[3]+=deep[o];sums[4]+=blue[o];sums[5]+=roofs[o]?1:0;
      tones.push(teal[o]);waters.push(water[o]);
    }
    if (sums[4]/cells.length<=-.16) return null;
    // The ground round it, 1.5 to 3 m out.
    let ring=0,rt=0,rw=0,rl=0,rr=0;
    for (let j=Math.max(1,j0-6);j<=Math.min(rows-2,j1+6);j++) for (let i=Math.max(1,i0-6);i<=Math.min(cols-2,i1+6);i++) {
      const o=j*cols+i;
      if (stamp[o]===id || !known[o] || (i+j)%2) continue;
      let gap=9;
      for (let r=1;r<=6 && gap>6;r++) for (const q of [o-r,o+r,o-r*cols,o+r*cols,o-r*cols-r,o-r*cols+r,o+r*cols-r,o+r*cols+r]) if (q>=0 && q<N && stamp[q]===id) {gap=r;break;}
      if (gap<3 || gap>6) continue;
      if (!done[o]) even(o);
      ring++;rt+=teal[o];rw+=water[o];rl+=light[o];rr+=roofs[o]?1:0;
    }
    ring||=1;
    const m=cells.length,at=(list,q)=>Float32Array.from(list).sort()[Math.floor((list.length-1)*q)],[t,wa,l,dp,bl,rf]=sums.map(v=>v/m),area=shape.area;
    const f=[t,at(tones,.8),wa,at(waters,.8),wa-rw/ring,t-rt/ring,l/100,(l-rl/ring)/100,Math.log(area/25),Math.abs(Math.log(area/30)),shape.fill,Math.min(3,shape.long/shape.short)/3,rr/ring,rf,Math.min(2,home.front/8),Math.max(0,.7-l/100),dp,t*l/100,Math.max(0,.1-wa),Math.max(0,bl-.03),Math.max(0,12-area)/12];
    let score=WEIGHTS.bias;
    for (let k=0;k<WEIGHTS.w.length;k++) score+=WEIGHTS.w[k]*f[k];
    return {x:shape.u,z:shape.v,ux:shape.ux,uz:shape.uz,long:shape.long,short:shape.short,area,fill:shape.fill,l,score,f,house:home.house,gap:home.d,front:home.front,green:-bl};
  }
}

/** 0 open, 1 the outer 1.5 m of a drawn roof (eaves and screen rooms are drawn as roof now and then), 2 well inside one. */
function roofMask(tile,w,n,cols,rows) {
  const mask=new Uint8Array(cols*rows);
  for (const b of tile.vectors.nearBuildings) {
    if ((b.area ?? 99)<30 || (b.minHeight ?? 0)>1) continue;
    const i0=Math.max(0,Math.floor((b.box[0]-w)/STEP)),i1=Math.min(cols-1,Math.ceil((b.box[2]-w)/STEP)),j0=Math.max(0,Math.floor((b.box[1]-n)/STEP)),j1=Math.min(rows-1,Math.ceil((b.box[3]-n)/STEP)),ring=b.outer;
    if (i0>i1 || j0>j1) continue;
    for (let j=j0;j<=j1;j++) {
      const z=n+(j+.5)*STEP,cuts=[];
      for (let k=0,q=ring.length-1;k<ring.length;q=k++) {const a=ring[k],c=ring[q];if (a[1]>z!==c[1]>z) cuts.push(a[0]+(z-a[1])/(c[1]-a[1])*(c[0]-a[0]));}
      cuts.sort((a,b)=>a-b);
      for (let k=1;k<cuts.length;k+=2) for (let i=Math.max(i0,Math.ceil((cuts[k-1]-w)/STEP-.5));i<=i1 && w+(i+.5)*STEP<cuts[k];i++) mask[j*cols+i]=1;
    }
  }
  const inner=[];
  for (let j=3;j<rows-3;j++) for (let i=3;i<cols-3;i++) {const o=j*cols+i;if (mask[o] && mask[o-3] && mask[o+3] && mask[o-3*cols] && mask[o+3*cols]) inner.push(o);}
  for (const o of inner) mask[o]=2;
  return mask;
}

const TRADE=/commercial|industrial|retail|business|works|depot/,within=(zones,x,z,test)=>zones.some(p=>test.test(p.kind ?? '') && p.outer && x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insideRing(x,z,p.outer));
const FLORIDA=12;

/**
 * Pools in yards: [{x,z,ux,uz,long,short,area,fill,l,score,house,caged}]. caged: under a screen room, which in Florida shows as water
 * with its colour hazed over hard by the back wall.
 */
export function detectPools(tile,houses) {
  const v=tile.vectors,known=[...v.water,...v.pitches,...v.playgrounds,...v.pools],zones=v.zones ?? [],kept=[],[cx,cz]=[(tile.bounds[0]+tile.bounds[2])/2,(tile.bounds[1]+tile.bounds[3])/2];
  const florida=(tile.housing?.at(cx,cz)?.state ?? (tile.region?.biome==='florida'?FLORIDA:0))===FLORIDA,sure=florida || WARM.has(tile.region?.biome)?SURE.warm:SURE.cool;
  for (const b of poolBlobs(tile,houses).filter(b=>b.score>sure && b.area<200 && b.long<26 && b.green<.16).sort((a,b)=>b.score-a.score || a.x-b.x)) {
    if (known.some(p=>b.x>p.box[0]-4 && b.x<p.box[2]+4 && b.z>p.box[1]-4 && b.z<p.box[3]+4)) continue;
    // Blue things behind shops and sheds are bins, tarps and tanks.
    if (within(zones,b.x,b.z,TRADE) && !within(zones,b.x,b.z,/residential/)) continue;
    // One pool at every level of blue: the surest reading stands.
    if (kept.some(q=>Math.hypot(q.x-b.x,q.z-b.z)<Math.max(5,(q.long+b.long)*.42))) continue;
    b.caged=florida && b.f[0]<.26 && b.l>60 && b.gap<8;
    kept.push(b);
  }
  return kept;
}
