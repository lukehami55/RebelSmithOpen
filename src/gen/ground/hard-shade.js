// Shaded lawn is as grey as asphalt in a photograph. What tells them apart: the laser's own light where the survey has enough of the open
// ground (data/lidar/glow.js), and else how dark a place is beside the streets of the same picture, with a tall crown next to it.
import {makeScores} from './hard-model.js';
import {boxSum} from './hard-read.js';
import {GLOW_STEP} from '../../data/lidar/glow.js';

const ENOUGH=60,APART=.8,PULSES=4,CROWN=6,STRETCH=5,BARE=.75,SCRAP=18;
const ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
const quartiles=list=>{list.sort((a,b)=>a-b);return [.25,.5,.75].map(q=>list[Math.floor(list.length*q)]);};

/**
 * Where on the way from this tile's mapped pavement (0) to its open lawn (1) a cell's returns lie, or NaN where the laser says nothing:
 * too few pulses, or a survey that does not tell the two apart here. lattice: {cols,rows,bounds} of 2 m cells; pavement(o), lawn(o).
 */
export function laserTurf(glow,{cols,rows,bounds:[w,n]},pavement,lawn) {
  const none=()=>NaN;
  if (!glow) return none;
  const dc=Math.round((w-glow.bounds[0])/GLOW_STEP),dr=Math.round((n-glow.bounds[1])/GLOW_STEP),at=(c,r)=>{const i=c+dc,j=r+dr;return i<0 || j<0 || i>=glow.cols || j>=glow.rows?-1:j*glow.cols+i;};
  const hard=[],soft=[];
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const q=at(c,r),o=r*cols+c;
    if (q<0 || !glow.seen[q]) continue;
    if (pavement(o)) hard.push(glow.mean[q]);else if (lawn(o)) soft.push(glow.mean[q]);
  }
  if (hard.length<ENOUGH || soft.length<ENOUGH) return none;
  // Mapped lots hold concrete and planted islands too, both as strong as turf: their asphalt is the weak end.
  const [a]=quartiles(hard),[b0,b,b1]=quartiles(soft);
  if (b-a<APART*(b1-b0)) return none;
  return (c,r)=>{
    let sum=0,seen=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const q=at(c+i,r+j);if (q>=0) {sum+=glow.mean[q]*glow.seen[q];seen+=glow.seen[q];}}
    return seen<PULSES?NaN:(sum/seen-a)/(b-a);
  };
}

/**
 * Whether a tall crown stands over a cell or on the sunny side of it, some 16 m to the south: (column,row) of a lattice of 2 m cells.
 * survey: its returns over 3.4 m (data/lidar/index.js), or null; crowns: [{x,z,radius}] where there is no survey (the far ground).
 */
export function crownsBeside({cols,rows,bounds:[w,n]},survey,crowns=null) {
  if (!survey?.high && !crowns?.length) return ()=>false;
  const tall=new Float32Array(cols*rows),each=(x0,x1,z0,z1,test)=>{for (let r=Math.max(0,z0);r<=Math.min(rows-1,z1);r++) for (let c=Math.max(0,x0);c<=Math.min(cols-1,x1);c++) if (test(c,r)) tall[r*cols+c]=1;};
  if (survey?.high) {
    const {high,cols:k}=survey,dx=w-survey.bounds[0],dz=n-survey.bounds[1];
    each(Math.ceil(-dx/2),(k-2-dx)/2,Math.ceil(-dz/2),(survey.rows-2-dz)/2,(c,r)=>{const q=(dz+r*2)*k+dx+c*2;return high[q] || high[q+1] || high[q+k] || high[q+k+1];});
  } else for (const t of crowns) {
    const x=(t.x-w)/2-.5,z=(t.z-n)/2-.5,R=t.radius/2;
    each(Math.ceil(x-R),x+R,Math.ceil(z-R),z+R,(c,r)=>(c-x)**2+(r-z)**2<R*R);
  }
  const sum=boxSum(tall,cols,rows,5);
  const beside=(c,r)=>sum[Math.min(rows-1,r+3)*cols+c]>=CROWN;
  // Under a crown, or where its shadow falls first.
  beside.under=(c,r)=>{for (let q=Math.max(0,r-1);q<=Math.min(rows-1,r+3);q++) if (tall[q*cols+c]) return true;return false;};
  return beside;
}

/**
 * 0..1: how plainly a cell read as paved is lawn in the shade. turf: laserTurf or NaN; lawn, street: its light over that of the lawns and of the
 * streets round about that lie in the sun; crown: crownsBeside; loose: read as stone or earth; town: the share of the ground round about that is built on.
 */
export function shaded({turf,lawn,street,crown,loose,town=0}) {
  // Between the close-set houses of a city the yards are paved, however dark; elsewhere what nobody mapped there is lawn.
  const doubt=1-ramp(town,.3,.4);
  // Concrete, brick and white stone send back as much as turf does; but shaded turf is no brighter than turf in the sun.
  if (turf===turf) return turf>1.7?0:doubt*ramp(turf,.8,.9)*(1-ramp(lawn,1.25,1.37));
  return crown?doubt*(loose?.7:1-ramp(street,.62,.76)):0;
}

/**
 * Takes from `kept` (cells read as paved) what is lawn in the shade. Told by the whole of a stretch, some 22 m across, never cell by cell: a gravel
 * drive has its grassy edges, and a lawn its bare spots. Not where most of the sunlit ground is bare: in a desert what is grey is no turf.
 * cell(o): the cell of `read` (hard-read.js); open(o): nobody's, by the map; sure(o): mapped paving.
 */
export function dropShaded(kept,{cols,rows},{read,cell,open,sure,crown,turf=()=>NaN}) {
  if (!kept.includes(1)) return;
  const size=cols*rows,layer=()=>new Float32Array(size),says=layer(),told=layer(),left=layer(),f=new Float32Array(32),sum=l=>boxSum(l,cols,rows,STRETCH);let green=0,bare=0;
  for (let o=0;o<size;o++) {
    const i=cell(o),c=o%cols,r=o/cols|0;
    if (!open(o) || sure(o) || !read.known(i)) continue;
    // A crown is no lawn: a desert has its trees too.
    const v=read.veg(i);
    if ((v>.4 || v<.3 && read.street(i)>.75) && !crown.under?.(c,r)) v>.4?green++:bare++;
    if (!kept[o]) continue;
    read.at(i,f);
    const m=makeScores(f);
    told[o]=1;says[o]=shaded({turf:turf(c,r),lawn:read.lawn(i),street:read.street(i),town:f[23],crown:crown(c,r),loose:Math.max(m[2],m[3])>Math.max(m[0],m[1])});
  }
  if (bare>(bare+green)*BARE) return;
  const v=sum(says),n=sum(told),lawn=o=>kept[o] && !sure(o);
  for (let o=0;o<size;o++) if (kept[o]) {if (lawn(o) && v[o]>n[o]*.5) kept[o]=0;else left[o]=1;}
  // What is left of a stretch, if it is a scrap, goes with it.
  const still=sum(left);
  for (let o=0;o<size;o++) if (lawn(o) && v[o]>n[o]*.3 && still[o]<SCRAP) kept[o]=0;
}
