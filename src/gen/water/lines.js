// Streams are mapped as bare lines. One is built only where the survey shows its
// channel, shifted sideways onto the bottom of that channel.
import {lengthOf,walker} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {corridor} from '../ground/clip.js';

const WIDTH={stream:2.4,river:8,canal:5,drain:1.6,ditch:1.5},STEP=5,REACH=7,SUNK=.28,RUN=5,BESIDE=22,ACROSS=12,ASIDE=30,KNOWN=33;

/** The line every `step` metres of its own length, whatever part of it is given: from, how far along it the part begins. */
function marks(points,from,step) {
  const at=walker(points),total=lengthOf(points),out=[at(0)];
  for (let s=Math.ceil((from+.5)/step)*step-from;s<total-.5;s+=step) out.push(at(s));
  out.push(at(total));
  // Along the line as it runs there, not as its last corner has it.
  return out.map((p,i)=>{
    const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z) || 1;
    return {x:p.x,z:p.z,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l};
  });
}
// The lowest ground across the line: {y, o: how far to its side}.
function bottom(p,height) {
  let y=Infinity,o=0;
  for (let k=-REACH;k<=REACH;k++) {
    const h=height(p.x-p.dz*k,p.z+p.dx*k)+Math.abs(k)*.02;
    if (h<y) {y=h;o=k;}
  }
  return {y,o};
}

// Over 8 m of the line: LEAST, the least a fall drops; STEEP, what is one however long the slope goes on. Two are no nearer than APART marks.
const LEAST=2.2,STEEP=4,MARK=2,APART=7,ABOVE=12;
/**
 * Where a mapped line goes over a step in the survey: [{x,z,dx,dz,drop}]. What rises on the way down is a bank with a culvert under it, or a
 * line that lies beside its water: no fall. Each rests on the 26 m round it alone.
 */
export function stepsOnLine(points,height,from=0) {
  const list=marks(points,from,MARK),out=[],y=new Float64Array(list.length),d=new Float64Array(list.length);
  let lo=Infinity,hi=-Infinity;
  for (let i=0;i<list.length;i++) {y[i]=bottom(list[i],height).y;if (y[i]<lo) lo=y[i];if (y[i]>hi) hi=y[i];}
  if (!(hi-lo>=LEAST)) return out;
  for (let i=2;i<list.length-2;i++) d[i]=Math.abs(y[i-2]-y[i+2]);
  for (let i=6;i<list.length-6;i++) {
    if (d[i]<LEAST || d[i]<STEEP && d[i]<.5*Math.abs(y[i-6]-y[i+6])) continue;
    let most=true;
    for (let k=Math.max(2,i-APART);most && k<=Math.min(list.length-3,i+APART);k++) if (d[k]>d[i] || d[k]===d[i] && k<i) most=false;
    if (!most) continue;
    const down=y[i-2]>y[i+2]?1:-1;
    let low=Infinity,rise=0;
    for (let k=-ABOVE;k<=6;k++) {const h=y[i+k*down];if (h===undefined) continue;rise=Math.max(rise,h-low);low=Math.min(low,h);}
    if (rise>.6+d[i]*.1) continue;
    const half=(y[i-2]+y[i+2])/2;
    let k=i-2;
    while (k<i+1 && (y[k+1]-half)*down>0) k++;
    const t=Math.max(0,Math.min(1,(y[k]-half)/((y[k]-y[k+1]) || 1))),a=list[k],b=list[k+1];
    out.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx:list[i].dx*down,dz:list[i].dz*down,drop:d[i]});
  }
  return out;
}

// Water the map has as a line alone may be a river all the same: the survey holds its surface as a flat between two banks (or a bank
// and the brink of a fall). {o, half} or null.
// From BROAD metres a river, not a brook; from AREA on it is treated in all as one the map has drawn: narrower, the lattice of levels.js holds too little of it.
export const BROAD=10,AREA=36;
const BROADEST=60,LEVEL=.3,BANK=.8,GAP=12;
function flatAcross(p,y,o,height) {
  const at=k=>height(p.x-p.dz*k,p.z+p.dx*k)-y,edge=s=>{let k=0;while (k<=BROADEST && Math.abs(at(o+s*(k+1)))<LEVEL) k++;return k<=BROADEST && (Math.max(at(o+s*(k+4)),at(o+s*(k+8)))>BANK || at(o+s*(k+4))<-LEAST)?k+.5:NaN;};
  const a=edge(-1),b=edge(1);
  return a+b>=BROAD?{o:o+(b-a)/2,half:(a+b)/2}:null;
}

/**
 * Runs of a line that lie in a surveyed channel, as lists of [x,z,half its width]. height(x,z) is raw ground; steps: where it falls, and
 * runs whatever the rock beside it; broad: it may be wider than `width`, where the survey shows it; seen(x,z): does it show that place at all? Past
 * the rim of a window it repeats its last row, as flat as any river.
 */
export function channelRuns(points,width,height,inside=()=>false,{from=0,steps=[],broad=false,seen=()=>true}={}) {
  const list=marks(points,from,STEP),out=[],known=(x,z)=>seen(x,z)?height(x,z):NaN;
  const read=list.map(p=>{
    const {y,o}=bottom(p,height),bed=height(p.x-p.dz*o,p.z+p.dx*o);
    const side=s=>Math.max(...[2.5,4,5.5].map(d=>height(p.x-p.dz*(o+s*(width/2+d)),p.z+p.dx*(o+s*(width/2+d)))));
    return {o,sunk:steps.some(f=>Math.hypot(f.x-p.x,f.z-p.z)<BESIDE)?1:Math.min(side(1),side(-1))-bed,p,flat:broad && y<Infinity?flatAcross(p,bed,o,known):null};
  });
  const middle=(list,f)=>list.map(f).sort((a,b)=>a-b)[list.length>>1];
  const flats=read.map((_,i)=>{const w=broad?read.slice(Math.max(0,i-5),i+6).filter(q=>q.flat):[];return w.length>4?{o:middle(w,q=>q.flat.o),half:middle(w,q=>q.flat.half)}:null;});
  // Over a fall nothing is flat: there it is as wide as above and below.
  const wide=flats.map((f,i)=>{
    if (f || !broad || !steps.some(q=>Math.hypot(q.x-list[i].x,q.z-list[i].z)<GAP*STEP)) return f;
    let a=i,b=i;
    while (a>=0 && !flats[a]) a--;
    while (b<flats.length && !flats[b]) b++;
    if (a<0 || b>=flats.length || b-a>GAP) return null;
    const t=(i-a)/(b-a);
    return {o:flats[a].o+(flats[b].o-flats[a].o)*t,half:flats[a].half+(flats[b].half-flats[a].half)*t};
  });
  // A weak reading borrows from its neighbours; a wide gap ends the run.
  const smooth=read.map((r,i)=>{
    const w=read.slice(Math.max(0,i-2),i+3);
    if (wide[i]) return {p:r.p,sunk:1,...wide[i]};
    return {p:r.p,sunk:middle(w,q=>q.sunk),o:w.reduce((s,q)=>s+q.o,0)/w.length,half:width/2};
  }),even=(i,k)=>{const w=smooth.slice(Math.max(0,i-2),i+3);return w.reduce((s,q)=>s+q[k],0)/w.length;};
  let run=[];
  const flush=()=>{if (run.length>=RUN) out.push(run);run=[];};
  smooth.forEach(({p,sunk,o,half},i)=>{
    if (broad) {o=even(i,'o');half=even(i,'half');}
    const x=p.x-p.dz*o,z=p.z+p.dx*o;
    if (sunk<SUNK || inside(x,z)) flush();
    else run.push([x,z,half]);
  });
  flush();
  return out;
}

/** Is a piece of a run a river, not a brook? */
const isBroad=(a,b)=>a[2]+b[2]>BROAD;

const lined=new WeakMap();
/**
 * The water of a tile that the map holds as a line, once streamRegions has run. runs: [{run, falls}], falls: the places [{i, x, z}] on its
 * pieces i-1..i where it falls; spare: where a line falls in water mapped as an area, or as wide as one, for where the survey of that shows nothing (steps.js),
 * each a list of pieces [[x,z],[x,z]] across the water.
 */
export const linedWater=tile=>lined.get(tile) ?? {runs:[],spare:[]};

/** Corridors of the streams in a window, and of the rivers mapped as no more than a line: {narrow, broad}. inside(x,z): already mapped as open water. */
export function streamRegions(tile,inside) {
  const narrow=[],broad=[],water={runs:[],spare:[]},[w,n,e,s]=tile.padded;
  lined.set(tile,water);
  for (const line of tile.vectors.streams) {
    const width=WIDTH[line.kind];
    if (!width || !overlaps(line.box,tile.padded) || line.points.length<2) continue;
    for (const {points,from} of clipToWindow(line.points,tile.padded)) {
      const steps=line.kind==='canal'?[]:stepsOnLine(points,tile.rawHeight,from).filter(f=>overlaps([f.x,f.z,f.x,f.z],tile.padded,-KNOWN));
      for (const run of channelRuns(points,width,tile.rawHeight,inside,{from,steps,broad:line.kind==='river',seen:(x,z)=>x>=w && x<=e && z>=n && z<=s})) {
        // Piece by piece: a neighbour sees another part of the run.
        let thin=[];
        for (let i=1;i<=run.length;i++) {
          const wide=i<run.length && isBroad(run[i-1],run[i]);
          if (i<run.length && !wide) {if (!thin.length) thin.push(run[i-1]);thin.push(run[i]);continue;}
          if (thin.length) narrow.push(corridor(thin,width/2,{cap:'round'}));
          thin=[];
          if (wide) broad.push(corridor([run[i-1],run[i]],(run[i-1][2]+run[i][2])/2,{cap:'round'}));
        }
        const falls=steps.map(f=>placeOn(run,f)).filter(Boolean),far=f=>run[f.i-1][2]+run[f.i][2]>AREA;
        water.runs.push({run,falls:falls.filter(f=>!far(f))});
        for (const f of falls) if (far(f)) water.spare.push(acrossRun(run,f));
      }
      for (const f of steps) if (inside(f.x,f.z)) water.spare.push(acrossWater(f,inside));
    }
  }
  return {narrow,broad};
}
// Where on a run a step of its line lies: {i, x, z} on its piece i-1..i, or null.
function placeOn(run,f) {
  let best=null,least=Infinity;
  for (let i=1;i<run.length;i++) {
    const [ax,az]=run[i-1],[bx,bz]=run[i],l=Math.hypot(bx-ax,bz-az) || 1,t=Math.max(0,Math.min(1,((f.x-ax)*(bx-ax)+(f.z-az)*(bz-az))/l/l)),x=ax+(bx-ax)*t,z=az+(bz-az)*t,d=Math.hypot(x-f.x,z-f.z);
    if (d<least && d<REACH+2+run[i][2]) {least=d;best={i,x,z};}
  }
  return best;
}
/** A fall's line, square across the water as it was built. */
export function acrossRun(run,{i,x,z}) {
  const [ax,az,a]=run[i-1],[bx,bz,b]=run[i],l=Math.hypot(bx-ax,bz-az) || 1;
  return cutsOf({x,z,dx:(bx-ax)/l,dz:(bz-az)/l},-(a+b)/2,(a+b)/2);
}
// The same from bank to bank of mapped water, where that is not far: a broad river's falls are no straight line.
function acrossWater(f,inside) {
  const bank=s=>{let o=0;while (o<=ASIDE && inside(f.x-f.dz*o*s,f.z+f.dx*o*s)) o++;return o;},a=bank(-1),b=bank(1);
  return Math.max(a,b)>ASIDE?[]:cutsOf(f,-a,b);
}
function cutsOf(f,a,b) {
  const n=Math.max(1,Math.round((b-a)/2)),at=o=>[f.x-f.dz*o,f.z+f.dx*o],cuts=[a-ACROSS,...Array.from({length:n+1},(_,i)=>a+(b-a)*i/n),b+ACROSS];
  return cuts.slice(1).map((o,i)=>[at(cuts[i]),at(o)]);
}

// Segments that touch the window, so a long river is not sampled end to end.
function clipToWindow(points,box) {
  const out=[];
  let run=[],from=0,gone=0;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],hit=overlaps([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0])+.01,Math.max(a[1],b[1])+.01],box,12);
    if (hit) {
      if (!run.length) {run.push(a);from=gone;}
      run.push(b);
    } else if (run.length) {out.push({points:run,from});run=[];}
    gone+=Math.hypot(b[0]-a[0],b[1]-a[1]);
  }
  if (run.length) out.push({points:run,from});
  return out;
}

/** Downstream direction near a point, from mapped lines (drawn downstream), or null. */
export function flowLines(tile) {
  const list=[];
  for (const line of tile.vectors.streams) {
    if (!overlaps(line.box,tile.padded,60)) continue;
    for (let i=1;i<line.points.length;i++) {
      const [ax,az]=line.points[i-1],[bx,bz]=line.points[i],l=Math.hypot(bx-ax,bz-az);
      if (l>.5) list.push({ax,az,dx:(bx-ax)/l,dz:(bz-az)/l,l,k:line.kind==='river'?1:.6});
    }
  }
  if (!list.length) return null;
  return (x,z)=>{
    let sx=0,sz=0,w=0;
    for (const s of list) {
      const t=Math.max(0,Math.min(s.l,(x-s.ax)*s.dx+(z-s.az)*s.dz)),d=Math.hypot(x-s.ax-s.dx*t,z-s.az-s.dz*t);
      if (d>190) continue;
      const g=s.k*Math.min(s.l,60)/(40+d*d);
      sx+=s.dx*g;sz+=s.dz*g;w+=g;
    }
    const l=Math.hypot(sx,sz);
    return l>1e-6 && w>2e-4?[sx/l,sz/l]:null;
  };
}
