// Where the photograph shows white water. Read from the 4 m mosaic on a lattice fixed to the world, and no farther from a point than
// every tile that uses the point can see its water, so that neighbours read the same.
import {evidenceOf} from '../../world/feature-evidence.js';
import {insideRing} from '../recreation/geometry.js';
import {kindOf} from './kinds.js';

const NEAR=8,WIDE=40,STEP=4;
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const held=new WeakMap();

/**
 * seen(x,z,out[2]) -> [how white the water is here 0..1, how much the photograph tells 0..1]. It tells nothing where there is none, or
 * where no water for 40 m round is white: then the place lies in shade, or was dry that day. Nor of a narrow stream.
 */
export function whiteSeen(tile,plan) {
  if (held.has(plan)) return held.get(plan);
  const color=evidenceOf(tile).coarseColor,texels=new Map(),c=[0,0,0];
  // Light of one texel of water, less where it has a colour: sand and leaves are bright too. -1: no water, or no picture.
  const light=(i,j)=>{
    const key=i*1048576+j;
    let l=texels.get(key);
    if (l===undefined) {
      const x=(i+.5)*STEP,z=(j+.5)*STEP;
      l=-1;
      if (plan.distance(x,z)<1 && color(x,z,c)) {const most=Math.max(c[0],c[1],c[2]);l=(c[0]*.3+c[1]*.59+c[2]*.11)*(1-.7*ease(.14,.34,(most-Math.min(c[0],c[1],c[2]))/Math.max(30,most)));}
      texels.set(key,l);
    }
    return l;
  };
  const list=new Float32Array(600);
  const upper=(x,z,r,stride,share)=>{
    let n=0,all=0;
    for (let j=Math.ceil((z-r)/STEP-.5);j<=(z+r)/STEP-.5;j++) for (let i=Math.ceil((x-r)/STEP-.5);i<=(x+r)/STEP-.5;i++) {
      if (stride>1 && (i+j)&1 || ((i+.5)*STEP-x)**2+((j+.5)*STEP-z)**2>r*r) continue;
      all++;
      const l=light(i,j);
      if (l>=0) list[n++]=l;
    }
    return n<3 || n<all*.1?-1:list.subarray(0,n).sort()[Math.min(n-1,Math.floor(n*share))];
  };
  const lattice=(cell,make)=>{
    const nodes=new Map();
    return (x,z)=>{
      const u=x/cell,v=z/cell,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      let sum=0,t=0;
      for (let k=0;k<4;k++) {
        const p=i+(k&1),q=j+(k>>1),g=(k&1?a:1-a)*(k>>1?b:1-b),key=p*1048576+q;
        if (!g) continue;
        let y=nodes.get(key);
        if (y===undefined) nodes.set(key,y=make(p*cell,q*cell));
        if (y>=0) {sum+=y*g;t+=g;}
      }
      return t>1e-4?sum/t:-1;
    };
  };
  // A stream narrower than some texels of the picture is mostly its banks there.
  const broad=(x,z)=>{
    let n=0,all=0;
    for (let j=Math.ceil((z-WIDE)/STEP-.5);j<=(z+WIDE)/STEP-.5;j++) for (let i=Math.ceil((x-WIDE)/STEP-.5);i<=(x+WIDE)/STEP-.5;i++)
      if (!((i+j)&1) && ((i+.5)*STEP-x)**2+((j+.5)*STEP-z)**2<=WIDE*WIDE) {all++;if (light(i,j)>=0) n++;}
    return ease(.2,.36,n/all);
  };
  // Green or blue and not white: smooth water, which the photograph may have a little way up or down from where the survey has the step.
  const smooth=(x,z)=>{
    let n=0,all=0;
    for (let j=Math.ceil((z-NEAR)/STEP-.5);j<=(z+NEAR)/STEP-.5;j++) for (let i=Math.ceil((x-NEAR)/STEP-.5);i<=(x+NEAR)/STEP-.5;i++)
      if (light(i,j)>=0 && color((i+.5)*STEP,(j+.5)*STEP,c)) {all++;if (Math.min(c[1],c[2])-c[0]>.17*Math.max(30,c[1],c[2])) n++;}
    return all?ease(.3,.7,n/all):0;
  };
  const slick=lattice(STEP,smooth),part=lattice(16,broad),here=lattice(STEP,(x,z)=>upper(x,z,NEAR,1,.6)),round=lattice(16,(x,z)=>upper(x,z,WIDE,2,.93));
  const seen=(x,z,out=[0,0])=>{
    const l=here(x,z),most=l<0?-1:round(x,z);
    // Wet rock is pale beside dark water, and grey beside white: what is white is as bright as the brightest near it.
    out[0]=l<0?0:ease(Math.max(112,most*.62),Math.max(165,most*.86),l);out[1]=l<0?0:Math.max(ease(135,172,most),ease(150,178,l))*part(x,z);
    if (out[1]>.01 && out[0]<.99) out[1]*=1-(1-out[0])*Math.max(0,slick(x,z));
    return out;
  };
  held.set(plan,seen);
  return seen;
}

// No further: at 192 m the ground asked for lies on the height sheets (data/elevation-blocks.js) that the tile's own window is on, always.
const ONWARD=192;
/** Boxes of ground the descent of a tile's rivers is read from: none where no river runs, be it mapped as a surface or as a line. */
export function onwardOf({water=[],streams=[]},[w,n,e,s]) {
  const reaches=f=>{
    const ring=f.outer ?? f.points ?? [];
    for (let i=f.outer?0:1;i<ring.length;i++) {
      const a=ring[(i || ring.length)-1],b=ring[i];
      if (Math.max(a[0],b[0])>w-32 && Math.min(a[0],b[0])<e+32 && Math.max(a[1],b[1])>n-32 && Math.min(a[1],b[1])<s+32) return true;
    }
    // Banks all beyond the tile: it lies in the river whole, islands and all, or not at all.
    return Boolean(f.outer) && insideRing((w+e)/2,(n+s)/2,f.outer);
  };
  return streams.some(f=>f.kind==='river' && reaches(f)) || water.some(f=>f.outer && kindOf(f)==='river' && reaches(f))?[[w-ONWARD-16,n-ONWARD-16,e+ONWARD+16,s+ONWARD+16]]:[];
}
// How far the river comes down within 192 m: fall(x,z) -> 0..1. Glare and weed lie white on a slow river too; rapids take a slope. The way
// down is looked for from the water over ground no higher than it, so that a road cut behind a bank does not count. The survey holds big
// rivers as flights with a step between: a step counts for 32 m below it, fading.
function descent(tile,plan) {
  const far=tile.onward,ground=new Map(),water=new Map(),nodes=new Map(),N=ONWARD/16;
  const height=(i,j)=>{
    const key=i*1048576+j;
    let y=ground.get(key);
    if (y===undefined) {y=far(i*16,j*16);ground.set(key,y=y==null || y!==y?Infinity:y);}
    return y;
  };
  const level=(i,j)=>{
    const key=i*1048576+j;
    let y=water.get(key);
    if (y===undefined) {y=plan.distance(i*16,j*16)<-2?plan.level(i*16,j*16):-Infinity;water.set(key,y=y===y?y:-Infinity);}
    return y;
  };
  const at=(i,j)=>{
    const own=level(i,j);
    if (own===-Infinity) return -1;
    const side=2*N+1,met=new Uint8Array(side*side),list=[N*side+N];
    let low=own,lower=own,lowest=own,near=own,about=own;
    met[list[0]]=1;
    while (list.length) {
      const k=list.pop(),a=k%side-N,b=Math.floor(k/side)-N;
      for (let q=-1;q<2;q++) for (let p=-1;p<2;p++) {
        const u=a+p,v=b+q,m=(v+N)*side+u+N;
        if (u*u+v*v>N*N || met[m]) continue;
        met[m]=1;
        const y=height(i+u,j+v);
        // The third lowest: one bad reading, or two, are no way down.
        if (y<own+.3) {list.push(m);if (y<lowest) {low=lower;lower=lowest;lowest=y;} else if (y<lower) {low=lower;lower=y;} else if (y<low) low=y;}
      }
    }
    for (let q=-2;q<=2;q++) for (let p=-2;p<=2;p++) {const y=level(i+p,j+q);about=Math.max(about,y);if (p*p+q*q<2) near=Math.max(near,y);}
    return (ease(.4,1,own-low)+ease(.4,1,near-low)+ease(.4,1,about-low))/3;
  };
  // Most rivers come down nowhere near: nothing more is asked of those.
  const [w,n,e,s]=tile.bounds;
  let top=-Infinity,least=Infinity;
  for (let j=Math.floor(n/16)-2;j<=Math.ceil(s/16)+2;j++) for (let i=Math.floor(w/16)-2;i<=Math.ceil(e/16)+2;i++) top=Math.max(top,level(i,j));
  for (let j=Math.floor(n/16)-N-1;least>top-.4 && j<=Math.ceil(s/16)+N+1;j++) for (let i=Math.floor(w/16)-N-1;i<=Math.ceil(e/16)+N+1;i++) least=Math.min(least,height(i,j));
  if (!(top-least>.4)) return null;
  return (x,z)=>{
    const u=x/16,v=z/16,i=Math.floor(u),j=Math.floor(v);
    let sum=0,all=0;
    for (let k=0;k<4;k++) {
      const a=i+(k&1),b=j+(k>>1),g=(k&1?u-i:1-u+i)*(k>>1?v-j:1-v+j),key=a*1048576+b;
      if (g<=0) continue;
      let y=nodes.get(key);
      if (y===undefined) nodes.set(key,y=at(a,b));
      if (y>=0) {sum+=g*y;all+=g;}
    }
    return all?sum/all:0;
  };
}

const streaks=new WeakMap(),EDGE=72;
/**
 * Broken water in a river, as the photograph has it: seen(x,z,d,out[2]) -> [white 0..1, told 0..1], d: metres to the bank, negative. White
 * is what stands out light against the river for 40 m round and is no warmer than it (sand is), and light and dark lie close together
 * (where two flights meet, or a shoal begins, they do not). It tells nothing of a river in shade, nor by a pale bank or a bar: it
 * runs on under the shallows, and the line we hold for its edge is a few metres off. Decks over the water are left out.
 */
export function brokenWater(tile,plan) {
  if (streaks.has(plan)) return streaks.get(plan);
  const runs=tile.onward?descent(tile,plan):null;
  if (!runs) {const none=(x,z,d,out=[0,0])=>{out[0]=out[1]=0;return out;};streaks.set(plan,none);return none;}
  const color=evidenceOf(tile).coarseColor,[w,n,e,s]=tile.bounds,i0=Math.floor((w-EDGE)/STEP),j0=Math.floor((n-EDGE)/STEP),cols=Math.ceil((e+EDGE)/STEP)-i0,rows=Math.ceil((s+EDGE)/STEP)-j0;
  // state: 0 not read, 1 nothing to go by, 2 land, 3 water; flats: 0 not read, 1 no, 2 yes.
  const state=new Uint8Array(cols*rows),light=new Float32Array(cols*rows),warmth=new Float32Array(cols*rows),flats=new Uint8Array(cols*rows),wide=new Map(),c=[0,0,0],L=new Float32Array(400),W=new Float32Array(400);
  const mark=(a,b,reach)=>{
    const bx=b[0]-a[0],bz=b[1]-a[1],l=bx*bx+bz*bz || 1;
    for (let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-reach)/STEP)-j0);j<rows && (j+j0)*STEP<Math.max(a[1],b[1])+reach;j++)
      for (let i=Math.max(0,Math.floor((Math.min(a[0],b[0])-reach)/STEP)-i0);i<cols && (i+i0)*STEP<Math.max(a[0],b[0])+reach;i++) {
        const x=(i+i0+.5)*STEP-a[0],z=(j+j0+.5)*STEP-a[1],t=Math.max(0,Math.min(1,(x*bx+z*bz)/l));
        if ((x-bx*t)**2+(z-bz*t)**2<reach*reach) state[j*cols+i]=1;
      }
  };
  const {bridges=[],roads=[]}=tile.vectors ?? {};
  for (const list of [bridges,roads]) for (const f of list) {
    if (list===roads && !f.bridge) continue;
    const ring=f.outer ?? f.points ?? [],reach=f.outer?6:f.foot?8:f.rail?12:Math.max(20,(f.width ?? 0)/2+12); // (a high deck leans a good way in the photograph)
    for (let i=1;i<ring.length;i++) mark(ring[i-1],ring[i],reach);
  }
  const texel=(i,j)=>{
    i-=i0;j-=j0;
    if (i<0 || j<0 || i>=cols || j>=rows) return -1;
    const k=j*cols+i;
    if (!state[k]) {
      const x=(i+i0+.5)*STEP,z=(j+j0+.5)*STEP;
      if (!color(x,z,c)) state[k]=1;
      else {light[k]=c[0]*.3+c[1]*.59+c[2]*.11;warmth[k]=(c[0]-c[2])/Math.max(30,c[0],c[1],c[2]);state[k]=plan.distance(x,z)<-4?3:2;}
    }
    return state[k]===1?-1:k;
  };
  // The river's own light and warmth: what is darker than most of it.
  const river=(i,j)=>{
    const key=i*1048576+j;
    let v=wide.get(key);
    if (v===undefined) {
      const x=i*16,z=j*16;
      let n=0;
      for (let b=Math.ceil((z-WIDE)/STEP-.5);b<=(z+WIDE)/STEP-.5;b++) for (let a=Math.ceil((x-WIDE)/STEP-.5);a<=(x+WIDE)/STEP-.5;a++) {
        const k=(a+2*b)%4 || ((a+.5)*STEP-x)**2+((b+.5)*STEP-z)**2>WIDE*WIDE?-1:texel(a,b);
        if (k>=0 && state[k]===3) {L[n]=light[k];W[n++]=warmth[k];}
      }
      wide.set(key,v=n<5?null:[L.subarray(0,n).sort()[Math.floor(n*.3)],W.subarray(0,n).sort()[n>>1]]);
    }
    return v;
  };
  // Sand and gravel: as light as foam, but smooth for 12 m round, and not as blue.
  const flat=(i,j,k)=>{
    if (!flats[k]) {
      let low=Infinity,high=0,warm=0;
      for (let q=-1;q<2;q++) for (let p=-1;p<2;p++) {const t=texel(i+p,j+q);if (t<0) low=-1;else {low=Math.min(low,light[t]);high=Math.max(high,light[t]);warm+=warmth[t]/9;}}
      flats[k]=low>120 && high-low<14 && warm>.015?2:1;
    }
    return flats[k]===2;
  };
  // falling: does it fall here, so that it matters whether the photograph tells anything?
  const seen=(x,z,d,out=[0,0],falling=true)=>{
    out[0]=out[1]=0;
    if (d>-4) return out;
    const a=Math.floor(x/STEP),b=Math.floor(z/STEP);
    let low=Infinity,high=-Infinity;
    for (let q=-2;q<=2;q++) for (let p=-2;p<=2;p++) {
      const k=texel(a+p,b+q);
      if (k>=0 && state[k]===3) {if (light[k]<low) low=light[k];if (light[k]>high) high=light[k];}
    }
    const broken=high-low>14;
    if (!broken && !falling) return out;
    const u=x/16,v=z/16,i=Math.floor(u),j=Math.floor(v);
    let dark=0,warm=0,t=0;
    for (let k=0;k<4;k++) {const g=(k&1?u-i:1-u+i)*(k>>1?v-j:1-v+j),r=g>0?river(i+(k&1),j+(k>>1)):null;if (r) {dark+=r[0]*g;warm+=r[1]*g;t+=g;}}
    if (t<.3) return out;
    dark/=t;warm=Math.max(-.03,warm/t);out[1]=ease(36,58,dark);
    const comes=broken || out[1]>0?runs(x,z):0;
    out[1]*=Math.min(1,comes*3);
    if (!comes || !broken || high<dark+10) return out;
    let sum=0,g0=0;
    for (let q=-2;q<=2;q++) for (let p=-2;p<=2;p++) {
      const g=1-Math.hypot((a+p+.5)*STEP-x,(b+q+.5)*STEP-z)/7,k=g>0?texel(a+p,b+q):-1;
      if (k>=0 && state[k]===3) {sum+=g*ease(10,46,light[k]-dark)*(1-ease(.05,.12,warmth[k]-warm));g0+=g;}
    }
    if (!g0) return out;
    out[0]=sum/g0*ease(14,34,high-low)*ease(4,10,-d);
    out[0]*=comes;
    if (out[0]>.02 || falling) {
      let pale=0,dry=0,bar=0;
      for (let q=-4;q<=4;q++) for (let p=-4;p<=4;p++) {
        const r=p*p+q*q,k=r<20?texel(a+p,b+q):-1;
        if (k<0) continue;
        if (state[k]===2 && r<12) {dry++;pale+=ease(24,50,light[k]-dark);}
        if (light[k]>dark+30 && flat(a+p,b+q,k)) bar+=Math.max(0,1-Math.sqrt(r)/5);
      }
      const keep=(1-(dry?ease(.15,.5,pale/dry)*ease(-20,-12,d):0))*(1-ease(.2,1,bar));
      out[0]*=keep;out[1]*=keep;
    }
    return out;
  };
  streaks.set(plan,seen);
  return seen;
}
/** How white a river is drawn: where it falls along its course, as far as the photograph bears it out, and where the photograph alone has it. */
export function churnOf(along,d,white,told) {
  const falls=Math.min(1,Math.max(0,along-.014)*20)*Math.max(0,Math.min(1,(-d-1)/4));
  return Math.max(falls*(1-told*.85*(1-Math.min(1,white*2))),white*told*.9);
}
