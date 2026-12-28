// Where the ground needs a wall: a street cut into a slope with the yards above it, a street carried on a slope over the yards below, a
// yard levelled out of a hillside, and the walls the map draws. The survey reads each as a step smeared over three metres; a town
// builds it upright, because the ground on both sides was wanted level. Measured on 1 m surveys of Pittsburgh, Cincinnati, San Francisco
// and Manhattan at 279 mapped walls: 94 of 100 places along them show a step of half a metre and more, the ground beside it is almost
// level (.05 to .17) and the step four to ten times as steep. So a wall is a step the ground beside it does not explain.
// Pure; every decision is taken from what lies within a few metres of the place and from the house beside it, so two tiles agree.
import {samples,project} from '../../core/line.js';
import {fixedOf} from '../../core/fixed.js';
import {hashString} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {street,streetSides} from '../ground/level-walks.js';
import {kindAt} from '../rock/find.js';
import {laserGround,laserStep,upright} from './laser.js';

export const THICK=.3;
// What tells a wall from a bank: the 1 m survey (data/survey-fine.js) shows a wall as a step whose steepest metre holds four tenths of the whole
// rise and more, an earth bank as one that holds a third. Read at places whose photographs were looked at. The two-metre lattice does not know.
const SHARP=.4,STEEP=.6,SHEER=1.5; // (no earth lies at 56 degrees: whatever its share, that is laid up, or rock)
const UPRIGHT=3.3,LEANS=1.8,EDGE=4.5,TALL=3,ASIDE=3,ENOUGH=1.65; // (see probe)
const STEP=1.5,REACH=6.5,BACK=.1+THICK/2,LEAST=.45,LONG=4.5,SHORT=2.8,HOME=26,SIDE=1.5;
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const SEEN=10; // metres from a street's edge to a wall that still counts as standing along it
const HEAVY=/^(motorway|trunk|primary)/;

/**
 * o: {edges, surface(x,z): kind of what is laid there ('' open ground), built(x,z), ground(x,z): the ground as graded so far, area: the box where
 *   surface is known, known: walls between roads (roads/retaining.js), lines: [{points,half}] of the walks that lead to doors}
 * -> [{line:[{x,z,nx,nz (toward the high side),yLow,yHigh,taper,s}], parts:[{from,to (s),lot}], use:'street' (yard above)|'under' (street above)|'yard'|'mapped', stairs, length}]
 */
export function planYardWalls(tile,o) {
  const height=tile.rawHeight,{area,surface,built}=o,inside=(x,z,k=1)=>x>area[0]+k && x<area[2]-k && z>area[1]+k && z<area[3]-k;
  const homes=homesNear(tile,area),taken=placed(o.known ?? []),walls=[],give={...o,fine:fineSampler(tile.dem?.fine),laser:laserGround(tile.lidar?.steps),tile,height,inside,homes,taken,banks:[]};
  const add=run=>{for (const wall of settle(run,give)) {walls.push(wall);taken.add(wall.line);}};
  for (const run of mappedRuns(tile,give)) add(run);
  for (const run of streetRuns(tile,give)) add(run);
  for (const run of yardRuns(tile,give)) add(run);
  corners(walls,give);
  for (const wall of walls) openings(wall,o.lines ?? []);
  for (const wall of walls.slice()) walls.push(...terraced(wall,give));
  // Where the ground steps and nothing says a wall: a bank people keep planted (vegetation/plan-planting.js).
  tile.yardBanks=give.banks;
  return walls;
}

/** The 1 m survey between its places; NaN outside it. */
function fineSampler(fine) {
  if (!fine) return null;
  const {bounds:[w,n],side,heights:y}=fine;
  return (x,z)=>{
    const u=x-w,v=z-n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
    return i<0 || j<0 || i>=side-1 || j>=side-1?NaN:(y[o]*(1-a)+y[o+1]*a)*(1-b)+(y[o+side]*(1-a)+y[o+side+1]*a)*b;
  };
}
/** The house whose lot a place lies on: {id, x, z, year}. */
function homesNear(tile,area) {
  const list=(tile.vectors.nearBuildings ?? []).filter(b=>b.box && b.minHeight<2 && overlaps(b.box,area,HOME)).map(b=>{
    const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;
    return {id:b.id,box:b.box,x,z,ring:b.outer};
  });
  return (x,z)=>{
    let best=null,least=HOME;
    for (const b of list) {
      const dx=Math.max(b.box[0]-x,0,x-b.box[2]),dz=Math.max(b.box[1]-z,0,z-b.box[3]);
      if (dx>=least || dz>=least) continue;
      const d=Math.hypot(dx,dz);
      if (d<least) {least=d;best=b;}
    }
    return best;
  };
}
/** What stands already: no second wall within reach of it. */
function placed(known) {
  const pieces=[];
  const add=line=>{for (let i=1;i<line.length;i++) pieces.push([line[i-1],line[i]]);};
  for (const w of known) add(w.line);
  return {add,near(x,z,r) {
    for (const [a,b] of pieces) {
      if (x<Math.min(a.x,b.x)-r || x>Math.max(a.x,b.x)+r || z<Math.min(a.z,b.z)-r || z>Math.max(a.z,b.z)+r) continue;
      const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz || 1)));
      if (Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<r) return true;
    }
    return false;
  }};
}

/**
 * The step across a line as the 1 m survey has it: [rise of its steepest metre, share of the whole rise that is, how much of the rise is still there
 * six metres in, slope behind it, slope before it], nothing where the survey is silent. g: the ground t metres out, sign: which side is high.
 */
export function sharpness(g,sign=1) {
  const y=[],at=t=>y[Math.max(0,Math.min(y.length-1,t*2+12))]; // from 6 m before the line to 7 m behind it, twice a metre
  for (let t=-6;t<=7;t+=.5) y.push(g(t)*sign);
  if (y.some(Number.isNaN)) return [0,0,0,9,9];
  let best=-Infinity,t=0;
  for (let k=-3;k<=3.5;k+=.5) {const s=at(k+.5)-at(k-.5);if (s>best) {best=s;t=k;}}
  // (A metre between two half-metre readings: the bilinear reading is straight there.)
  const rise=Math.max(.3,at(t+2)-at(t-2));
  return [best,best/rise,(at(t+6)-at(t-2))/rise,(at(t+5)-at(t+2))/3,(at(t-2)-at(t-5))/3];
}
/** Right before a house: what the survey steps up to there is the house's own floor, not the ground. */
const fronts=({built},x,z,nx,nz)=>[1.5,2.2,2.9].some(d=>built(x+nx*d,z+nz*d) || d<2.5 && built(x-nx*d,z-nz*d));
const median=list=>{const l=list.slice().sort((a,b)=>a-b),m=l.length>>1;return l.length?l.length&1?l[m]:(l[m-1]+l[m])/2:0;};

/** Along both sides of every street, at the back of its walk. */
function* streetRuns(tile,o) {
  const {area,height,ground,homes,taken}=o;
  for (const e of o.edges) {
    if (!street(e) || !overlaps(e.box,area,e.half+8)) continue;
    const {sides}=streetSides(e,o);
    for (const side of [-1,1]) {
      const at=sides[side],wide=evened(at);
      let run=[];
      for (let i=0;i<at.length;i++) {
        const a=at[i];
        let q=null;
        if (a) {
          const d=wide[i]+BACK,{p,ux,uz}=a,g=k=>[p.x+ux*k,p.z+uz*k],x=p.x+ux*d,z=p.z+uz*d;
          const street=ground(...g(d-SIDE)),y1=height(...g(d+2.7)),y2=height(...g(d+6.4)),slope=(y2-y1)/3.7,first=y1-Math.max(-.35,Math.min(.35,slope))*1.4-street,sign=Math.sign(first) || 1;
          // Steeper than earth lies as far as the profile goes, and people on both sides of it: a tall wall, smeared.
          const sheer=(y2-street)*sign>5.4 && Math.abs(y1-street)>1.6,rise=sheer?sign*Math.min(5.5,.92*Math.abs(height(...g(d+4.5))-street)):first;
          // What a plain slope of the yard's own steepness would make of the same reach is no step.
          const over=Math.abs(y1-street)-Math.max(0,slope*sign)*3.4;
          const last=run.at(-1);
          // Where as much again follows behind it, it is a bank that goes on.
          let up=Math.abs(rise)>=LEAST && (sheer || over>=Math.max(.3,.45*Math.abs(y1-street)))?Math.min(5.5,Math.abs(rise)):0;
          const free=!(last && (last.x-x)**2+(last.z-z)**2<.25);
          // The lattice smears a low wall away: the returns may still show it, upright and half a metre high.
          let step;
          if (!up && free && o.laser && Math.abs(y1-street)>.22 && inward(tile.bounds,{x,z})>=EDGE) {
            step=laserStep(o.laser,x,z,ux*sign,uz*sign);
            if (upright(step)>=UPRIGHT && step.rise>=.5) up=Math.min(5.5,step.rise);
          }
          if (up && free) {
            q={x,z,ux,uz,sign,step,rise:up,street,yard:street+sign*up,home:homes(x+ux*5,z+uz*5),kind:kindOf(o,x,z,ux,uz),e,side,i};
            q.sharp=o.fine?sharpness(t=>o.fine(...g(d+t)),sign):null;q.front=fronts(o,x,z,ux*sign,uz*sign);
            if (taken.near(x,z,4)) q.kind='stop';
          }
        }
        const last=run.at(-1);
        if (q && last && (q.sign!==last.sign || q.i-last.i>3)) {yield {use:last.sign>0?'street':'under',list:run};run=[];}
        if (q) run.push(q);
      }
      if (run.length) yield {use:run[0].sign>0?'street':'under',list:run};
    }
  }
}
/** How far out a wall stands along a side: never nearer than the walk's back, and no jogs where that wanders or a corner is rounded. */
function evened(at) {
  const near=(i,k)=>{const q=at[i+k];return q && Math.abs(q.edge-at[i].edge)<2.5?q.edge:at[i].edge;},far=at.map((a,i)=>a?Math.max(...[-3,-2,-1,0,1,2,3].map(k=>near(i,k))):null);
  return far.map((v,i)=>{
    if (v===null) return null;
    let s=0,n=0;
    for (let k=-3;k<=3;k++) if (far[i+k]!=null && Math.abs(far[i+k]-v)<2.5) {s+=far[i+k];n++;}
    return Math.max(at[i].edge,s/n);
  });
}
/** What the line of a wall meets at a place: nothing, a walk or a drive to pass through it, or something no wall can stand on. */
function kindOf({surface,built,held},x,z,ux,uz) {
  if (held && [-2.5,0,2.5].some(d=>held(x+ux*d,z+uz*d))) return 'stop';
  for (const d of [-1.1,-.4,.4,1.1]) if (built(x+ux*d,z+uz*d)) return 'stop';
  let kind='';
  // A walk is narrower than the way from one place to the next: a little to both sides as well.
  for (const t of [0,-.5,.5]) for (const d of [-.1,.25,1]) {
    const k=surface(x+ux*d-uz*t,z+uz*d+ux*t);
    if (!k) continue;
    if (k==='sidewalk' || k==='path') kind ||= 'walk';
    else if (k==='driveway') kind='drive';
    else return 'stop';
  }
  return kind;
}

/** The walls the map draws, each stretch moved to where the survey has the step. */
function* mappedRuns(tile,o) {
  const {height,inside,taken,homes}=o;
  for (const f of tile.vectors.landmarks ?? []) {
    if (f.kind!=='retaining_wall' || !(f.points?.length>1) || !overlaps(f.box ?? boxOf(f.points),o.area)) continue;
    const list=samples(f.points,STEP).map((p,i)=>{
      const x=p.x,z=p.z;
      if (!inside(x,z,6)) return null;
      const ux=-p.dz,uz=p.dx,y=d=>height(x+ux*d,z+uz*d);
      let best=0,shift=0;
      for (let d=-2;d<=2;d+=.5) {const s=(y(d+1.5)-y(d-1.5))*(1-.06*Math.abs(d));if (Math.abs(s)>Math.abs(best)) {best=s;shift=d;}}
      return {p,ux,uz,best,shift,i};
    });
    // One side of a wall is the high one, whatever a single place says.
    const lean=Math.sign(list.reduce((t,q)=>t+(q?.best ?? 0),0)) || 1;
    let run=[];
    for (let i=0;i<list.length;i++) {
      const c=list[i];
      let q=null;
      if (c) {
        let s=0,n=0;
        for (let k=Math.max(0,i-5);k<=Math.min(list.length-1,i+5);k++) if (list[k] && list[k].best*lean>.3) {s+=list[k].shift;n++;}
        const d=n?s/n:0,x=c.p.x+c.ux*d,z=c.p.z+c.uz*d,ux=c.ux*lean,uz=c.uz*lean,low=height(x-ux*2.4,z-uz*2.4),high=height(x+ux*2.4,z+uz*2.4);
        if (high-low>.4) {q={x,z,ux,uz,sign:1,rise:high-low,street:low,yard:high,home:null,kind:kindOf(o,x,z,ux,uz),i};if (taken.near(x,z,3)) q.kind='stop';}
      }
      const last=run.at(-1);
      if (q && last && q.i-last.i>2) {yield {use:'mapped',list:run,tags:f.properties};run=[];}
      if (q) run.push(q);
    }
    if (run.length) yield {use:'mapped',list:run,tags:f.properties};
  }
}
const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/**
 * Between two yards, behind a house, round a lot: where the lattice itself shows a step on open ground. The nodes on its crest are joined
 * into straight pieces, square to the house where they nearly are. Such a wall lies wholly in one tile, so no neighbour has to agree.
 */
function* yardRuns(tile,o) {
  const {surface,built,height,homes,taken}=o,{bounds:[w,n],side,step}=tile.dem,B=tile.bounds,y=tile.dem.heights,crest=new Map();
  const i0=Math.ceil((B[0]+5-w)/step),i1=Math.floor((B[2]-5-w)/step),j0=Math.ceil((B[1]+5-n)/step),j1=Math.floor((B[3]-5-n)/step);
  const steep=(i,j)=>{const k=j*side+i;return Math.hypot(y[k+1]-y[k-1],y[k+side]-y[k-side])/(2*step);};
  for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
    const k=j*side+i,gx=y[k+1]-y[k-1],gz=y[k+side]-y[k-side],m=Math.hypot(gx,gz);
    if (m<.24*2*step) continue;
    const x=w+i*step,z=n+j*step,ux=gx/m,uz=gz/m;
    if (surface(x,z) || steep(i+Math.round(ux),j+Math.round(uz))>m/(2*step)+1e-6 || steep(i-Math.round(ux),j-Math.round(uz))>=m/(2*step)) continue;
    const g=d=>height(x+ux*d,z+uz*d),rise=g(2.3)-g(-2.3),up=(g(5.4)-g(2.3))/3.1,down=(g(-2.3)-g(-5.4))/3.1;
    if (rise-4.6*Math.max(0,up,down)<.6 || up>.36 || down>.36 || [-1.5,0,1.5].some(d=>built(x+ux*d,z+uz*d) || built(x-uz*d,z+ux*d)) || taken.near(x,z,4)) continue;
    crest.set(k,{x,z,ux,uz,k});
  }
  const seen=new Set();
  for (const first of crest.values()) {
    if (seen.has(first.k)) continue;
    const group=[],open=[first];
    seen.add(first.k);
    while (open.length) {
      const p=open.pop();
      group.push(p);
      for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
        const q=crest.get(p.k+b*side+a);
        if (q && !seen.has(q.k) && q.ux*p.ux+q.uz*p.uz>.8) {seen.add(q.k);open.push(q);}
      }
    }
    for (const list of straight(group)) {
      const mean=k=>list.reduce((t,q)=>t+q[k],0)/list.length,cx=mean('x'),cz=mean('z');
      let ux=mean('ux'),uz=mean('uz');
      const l=Math.hypot(ux,uz),home=homes(cx+ux/l*4,cz+uz/l*4);
      ux/=l;uz/=l;
      const axis=home && axisOf(home);
      if (axis) for (const [ax,az] of [axis,[-axis[1],axis[0]],[-axis[0],-axis[1]],[axis[1],-axis[0]]]) if (ax*ux+az*uz>.96) {ux=ax;uz=az;break;}
      const along=list.map(q=>(q.x-cx)*-uz+(q.z-cz)*ux),a=Math.min(...along)-step*.6,b=Math.max(...along)+step*.6,m=Math.round((b-a)/STEP),run=[];
      if (b-a<6) continue;
      for (let i=0;i<=m;i++) {
        const t=a+(b-a)*i/m,x=cx-uz*t,z=cz+ux*t,low=height(x-ux*2.5,z-uz*2.5),high=height(x+ux*2.5,z+uz*2.5);
        const q={x,z,ux,uz,sign:1,rise:high-low,street:low,yard:high,home,kind:kindOf(o,x,z,ux,uz),i,sharp:o.fine?sharpness(t=>o.fine(x+ux*t,z+uz*t)):null,front:fronts(o,x,z,ux,uz)};
        if (high-low<.5 || taken.near(x,z,3.5)) q.kind='stop';
        run.push(q);
      }
      yield {use:'yard',list:run};
    }
  }
}
/** Nodes of one crest as pieces a straight wall can follow. */
function straight(group,depth=0) {
  if (group.length<3) return [];
  const mean=k=>group.reduce((t,q)=>t+q[k],0)/group.length,cx=mean('x'),cz=mean('z');
  let xx=0,xz=0,zz=0;
  for (const q of group) {const a=q.x-cx,b=q.z-cz;xx+=a*a;xz+=a*b;zz+=b*b;}
  const angle=.5*Math.atan2(2*xz,xx-zz),dx=Math.cos(angle),dz=Math.sin(angle);
  let worst=null,most=0;
  for (const q of group) {const off=Math.abs((q.x-cx)*-dz+(q.z-cz)*dx);if (off>most) {most=off;worst=q;}}
  if (most<1.5) return [group];
  if (depth>4) return [];
  const at=(worst.x-cx)*dx+(worst.z-cz)*dz,long=group.map(q=>(q.x-cx)*dx+(q.z-cz)*dz),cut=at<Math.min(...long)+4 || at>Math.max(...long)-4?0:at;
  return [...straight(group.filter((q,i)=>long[i]<cut),depth+1),...straight(group.filter((q,i)=>long[i]>=cut),depth+1)];
}
/** The way a house stands: along its longest wall. */
function axisOf(home) {
  if (home.axis) return home.axis;
  const ring=home.ring ?? [];
  let best=0;
  ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if (l>best) {best=l;home.axis=[(q[0]-p[0])/l,(q[1]-p[1])/l];}});
  return home.axis;
}

/**
 * Is a lot's step a wall? Only where the survey shows one: a bank that should be a wall looks right, a wall that is not there does not. Nor is a
 * hump one, that falls again behind its crest, nor the steep piece of a bank that goes on above or below it.
 */
export const isWall=([steep,share,hold,behind,before],use)=>steep>=(use==='yard'?.75:STEEP) && share>=(use==='yard'?SHARP+.02:SHARP) && hold>=.35 && behind<=.28 && before<=.32;

/** A main road's cut taller than a storey, where the country's own rock lies under it: blasted, not built. */
const hewn=(lot,use,rise,origin)=>{const q=lot.list[0];return use==='street' && rise>3.5 && HEAVY.test(q.e?.cls ?? '') && Boolean(kindAt(origin,q.x,q.z));};

// The laser's own returns say it place by place (laser.js): so upright and more is a wall, below that a wall only where the survey says so too, and below
// the second no wall whatever the survey says. The next tile holds other returns: within EDGE metres of the border the survey alone decides, for both, as it does
// for steps too TALL for the few metres of returns that are looked at.
const inward=([w,n,e,s],{x,z})=>Math.min(x-w,e-x,z-n,s-z);
/** What the returns say of each place, and the height they give its step. */
function probe(list,{laser,tile}) {
  for (const q of list) {
    q.was=q.rise;q.up=null;
    const in_=laser?inward(tile.bounds,q):0;
    if (in_<EDGE || q.kind==='stop' || q.was>TALL) continue;
    const step=q.step ?? laserStep(laser,q.x,q.z,q.ux*q.sign,q.uz*q.sign);
    if (!step) continue;
    q.up=upright(step);
    q.vague=step.err>.1+.05*step.rise;
    if (q.up<LEANS) continue;
    q.rise+=(Math.min(5.5,step.rise)-q.rise)*smooth(EDGE,EDGE+6,in_);
    q.yard=q.street+q.sign*q.rise;
  }
  // A door's walk crosses in a pace or two. A mapped path that goes on along the step is the street's own walk again, or lies a little off: where the
  // returns prove the wall it does not matter.
  for (let i=0;i<list.length;i++) if (list[i].kind==='walk') {
    let k=i;
    while (k<list.length && list[k].kind==='walk') k++;
    if (k-i>=ASIDE) for (let j=i;j<k;j++) if (list[j].up>=UPRIGHT) list[j].kind='';
    i=k;
  }
}
/** Where a run stands: places the returns prove, those between them, and on from them as long as nothing speaks against it. */
function stand(at) {
  const says=q=>q.up===null || q.kind && !(q.kind==='walk' && q.up>=UPRIGHT)?q.lot.on:q.up>=UPRIGHT?q.lot.may:q.lot.on && q.up>=LEANS;
  const on=at.map(says),free=i=>at[i] && !at[i].kind && at[i].up!==null && at[i].lot.may,weak=i=>free(i) && (at[i].up>=LEANS || at[i].vague && at[i].lot.on);
  // Between proven places the returns need only not deny it.
  for (let i=0,last=-1;i<at.length;i++) if (on[i]) {
    if (last>=0 && i-last>1 && i-last<=7 && at.slice(last+1,i).every(q=>q.up>=1.2)) on.fill(true,last+1,i);
    last=i;
  }
  // One proven place alone is chance, and so are two of a low step.
  for (let i=0;i<at.length;i++) if (on[i] && !on[i-1]) {
    let k=i,sum=0,sure=false;
    for (;k<at.length && on[k];k++) {sum+=Math.min(1.2,at[k].rise);sure||=at[k].lot.on || at[k].up===null || Boolean(at[k].kind);}
    if (!sure && (k-i<2 || sum<ENOUGH)) for (let j=i;j<k;j++) on[j]=false;
    i=k;
  }
  for (let i=0,last=-1;i<at.length;i++) if (on[i]) {
    if (last>=0 && i-last>1 && i-last<=4) for (let k=last+1;k<i;k++) if (free(k) || at[k].kind==='walk') on[k]=true;
    last=i;
  }
  for (const by of [1,-1]) for (let i=by>0?1:at.length-2;i>=0 && i<at.length;i+=by) if (!on[i] && weak(i)) {
    if (on[i-by]) on[i]=true;
    else if (on[i-2*by] && free(i-by) && weak(i+by)) on[i]=on[i-by]=true; // over one place the returns are at odds about
  }
  return on;
}

/** Who sees a wall: {face: the side of the street it stands along, the same number in every tile, or undefined; back: no street}. */
function sideOf(use,list,{edges}) {
  const e=list[0].e;
  if (e) return {face:hashString(`wall ${e.osm || e.name || `${e.cls} ${e.id}`} ${list[0].side}`),back:false};
  return {back:use==='yard' && !list.some(q=>edges.some(e=>street(e) && overlaps(e.box,[q.x,q.z,q.x,q.z],e.half+SEEN) && project(e.points,q.x,q.z).distance<e.half+SEEN))};
}
/** A run of steps, lot by lot: which of them hold their ground with a wall, and the line it stands on. */
function settle({use,list,tags},o) {
  const {tile}=o,origin=tile.origin,lots=[];
  if (use!=='mapped') probe(list,o);else for (const q of list) {q.was=q.rise;q.up=null;}
  for (const q of list) {
    const key=q.home?.id ?? 'none',last=lots.at(-1);
    if (last?.key===key) last.list.push(q);else lots.push({key,home:q.home,list:[q]});
  }
  const at=[];
  for (const lot of lots) {
    // (Places only the returns showed are not the lattice's to judge, and the neighbour tile may not know them.)
    const open=lot.list.filter(q=>!q.kind || use==='mapped' && q.kind==='walk'),free=open.some(q=>!q.step)?open.filter(q=>!q.step):open,seen=free.length?free:lot.list,mean=k=>seen.reduce((t,q)=>t+q[k],0)/seen.length,rise=mean('was'),h=lot.home;
    // A lot belongs to its house, a wall without one to the town.
    const [fx,fz]=h?fixedOf(h.x,h.z,origin):fixedOf(Math.round(lot.list[0].x/40)*40,Math.round(lot.list[0].z/40)*40,origin);
    const year=tile.housing?.at?.(h?.x ?? lot.list[0].x,h?.z ?? lot.list[0].z)?.year || (tile.region?.age==='old'?1925:1965);
    lot.sharp=[0,1,2,3,4].map(k=>median(free.map(q=>q.sharp?.[k] ?? (k>2?9:0))));
    // Could a wall stand here at all? Not at a house's own foot, nor by a track.
    lot.may=use==='mapped' || seen.filter(q=>q.front).length*2<seen.length && !hewn(lot,use,rise,origin) && (Boolean(h) || lot.list.some(q=>q.e?.cls!=='track'));
    const sheer=use!=='yard' && lot.sharp[0]>=SHEER && lot.sharp[2]>=.35 && lot.sharp[2]<9 && !kindAt(origin,lot.list[0].x,lot.list[0].z);
    lot.on=free.length>1 && !free[0].step && (use==='mapped' || (isWall(lot.sharp,use) || sheer) && lot.may && Boolean(h || rise>=1));
    lot.year=year;lot.seed=[fx,fz];Object.assign(lot,sideOf(use,lot.list,o));lot.rise=lot.list.every(q=>inward(tile.bounds,q)>=EDGE)?mean('rise'):rise;lot.road=lot.list.some(q=>HEAVY.test(q.e?.cls ?? ''));
    for (const q of lot.list) {
      at.push({...q,lot});
    }
  }
  const stands=stand(at);
  at.forEach((q,i)=>{if (!stands[i] && !q.kind && q.was>=.7) o.banks.push({x:q.x,z:q.z,nx:q.ux*q.sign,nz:q.uz*q.sign,rise:q.was,use});});
  // Stretches that stand: a drive or a stop ends the wall, a door's walk is cut through it.
  const runs=[];
  let run=[];
  for (const [i,q] of at.entries()) {
    const on=stands[i] && q.kind!=='stop' && q.kind!=='drive';
    if (on) run.push(q);
    if (!on && run.length) {runs.push(run);run=[];}
  }
  if (run.length) runs.push(run);
  const out=[];
  for (const r of runs) {
    const loose=q=>q.kind && !(use==='mapped' && q.kind==='walk');
    while (r.length && loose(r.at(-1))) r.pop();
    while (r.length && loose(r[0])) r.shift();
    const made=r.length>1?lineOf(r,use,o):null;
    // (Between two drives a wall may be short: the returns have to say it is there.)
    if (made && made.length>=(r.filter(q=>q.up>=UPRIGHT).length>2?SHORT:LONG*(use==='mapped'?.7:1))) out.push(made);
  }
  for (const w of out) w.tags=tags;
  return out;
}
/** Which way along its own normals a line runs. */
const lie=list=>{let t=0;for (let i=1;i<list.length;i++) t+=(list[i].x-list[i-1].x)*-list[i].nz+(list[i].z-list[i-1].z)*list[i].nx;return Math.sign(t) || 1;};
function lineOf(run,use,o) {
  const mean=(i,k,r)=>{let s=0,n=0;for (let j=Math.max(0,i-r);j<=Math.min(run.length-1,i+r);j++) if (run[j].lot===run[i].lot || Math.abs(j-i)<3) {s+=run[j][k];n++;}return s/n;};
  // From left to right as seen from below, so every face knows its front.
  const list=run.map((q,i)=>{
    const street=mean(i,'street',2),yard=mean(i,'yard',3),nx=q.ux*q.sign,nz=q.uz*q.sign;
    return {x:q.x,z:q.z,nx,nz,yLow:Math.min(street,yard),yHigh:Math.max(street,yard),lot:q.lot,kind:q.kind};
  });
  // At an inner bend the places run back on themselves, at an outer one they fan out.
  const way=lie(list);
  for (let i=1;i<list.length-1 && use!=='yard';) {const p=list[i-1],q=list[i];if (((q.x-p.x)*-p.nz+(q.z-p.z)*p.nx)*way<.4) list.splice(i,1);else i++;}
  if (use!=='yard') for (let pass=0;pass<2;pass++) {
    const was=list.map(q=>[q.x,q.z,q.nx,q.nz]);
    for (let i=1;i<list.length-1;i++) for (const [c,k] of [[0,'x'],[1,'z'],[2,'nx'],[3,'nz']]) list[i][k]=(was[i-1][c]+2*was[i][c]+was[i+1][c])/4;
    for (const q of list) {const l=Math.hypot(q.nx,q.nz) || 1;q.nx/=l;q.nz/=l;}
  }
  const a=list[0],b=list.at(-1),m=list[list.length>>1];
  if ((b.x-a.x)*-m.nz+(b.z-a.z)*m.nx<0) list.reverse();
  return measure({line:list,use,edge:run[0].e?.id});
}
/** Lengths, tapers and the lots' pieces of a line. */
function measure(wall) {
  const {line}=wall;
  let s=0;
  line.forEach((q,i)=>{if (i) s+=Math.hypot(q.x-line[i-1].x,q.z-line[i-1].z);q.s=s;});
  wall.length=s;
  const end=q=>Math.max(1,Math.min(s*.35,5.5,(q.yHigh-q.yLow)*1.1)),e0=wall.joined?.[0]?0:end(line[0]),e1=wall.joined?.[1]?0:end(line.at(-1));
  for (const q of line) q.taper=(e0?smooth(-.15*e0,e0,q.s):1)*(e1?smooth(-.15*e1,e1,s-q.s):1);
  wall.ends=[e0,e1];
  wall.parts=[];
  for (const q of line) {const last=wall.parts.at(-1);if (last?.lot===q.lot) last.to=q.s;else {if (last) last.to=q.s;wall.parts.push({from:q.s,to:q.s,lot:q.lot});}}
  // A scrap of the next lot's wall is built with this one's.
  for (let i=0;i<wall.parts.length && wall.parts.length>1;) {
    const p=wall.parts[i];
    if (p.to-p.from>=LONG) {i++;continue;}
    if (i) wall.parts[i-1].to=p.to;else wall.parts[1].from=p.from;
    wall.parts.splice(i,1);
  }
  return wall;
}
/** Two walls that end within a few metres of one another at a street's corner are one that turns it. */
function corners(walls,{tile,surface,built}) {
  // Only this tile knows its yards' walls: near a border none of them may change a street's, which the neighbour has too.
  const B=tile.bounds,home=q=>q.x>B[0]+14 && q.x<B[2]-14 && q.z>B[1]+14 && q.z<B[3]-14;
  const ends=walls.flatMap(w=>[0,1].map(k=>{const l=w.line,q=k?l.at(-1):l[0],p=k?l[Math.max(0,l.length-3)]:l[Math.min(l.length-1,2)],d=Math.hypot(q.x-p.x,q.z-p.z) || 1;return {w,k,q,dx:(q.x-p.x)/d,dz:(q.z-p.z)/d};}));
  for (const a of ends) for (const b of ends) {
    if (a===b || a.k!==1 || b.k!==0 || a.w===b.w || a.done || b.done || Math.hypot(a.q.x-b.q.x,a.q.z-b.q.z)>7 || (a.w.use==='yard')!==(b.w.use==='yard') && !(home(a.q) && home(b.q))) continue;
    const cross=a.dx*b.dz-a.dz*b.dx;
    // Two pieces of one street: the wall runs on from the one to the other.
    if (Math.abs(cross)<.35) {
      const gap=Math.hypot(a.q.x-b.q.x,a.q.z-b.q.z),x=(a.q.x+b.q.x)/2,z=(a.q.z+b.q.z)/2;
      if (a.w.edge===b.w.edge || gap>5 || a.q.nx*b.q.nx+a.q.nz*b.q.nz<.8 || a.dx*b.dx+a.dz*b.dz>0 || Math.abs(a.q.yHigh-b.q.yHigh)+Math.abs(a.q.yLow-b.q.yLow)>1.6 || surface(x,z) || built(x,z)) continue;
      const nx=a.q.nx+b.q.nx,nz=a.q.nz+b.q.nz,n=Math.hypot(nx,nz) || 1,p={x,z,nx:nx/n,nz:nz/n,yLow:(a.q.yLow+b.q.yLow)/2,yHigh:(a.q.yHigh+b.q.yHigh)/2,kind:''};
      if ((x-a.q.x)*a.dx+(z-a.q.z)*a.dz<.1) {a.w.line.pop();b.w.line.shift();}
      a.w.line.push({...p,lot:a.q.lot});b.w.line.unshift({...p,lot:b.q.lot});
      (a.w.joined??=[])[1]=true;(b.w.joined??=[])[0]=true;
      a.done=b.done=true;
      measure(a.w);measure(b.w);
      continue;
    }
    const ex=b.q.x-a.q.x,ez=b.q.z-a.q.z,t=(ex*b.dz-ez*b.dx)/cross,u=(ex*a.dz-ez*a.dx)/cross;
    if (t<-.8 || u<-.8 || t>5.5 || u>5.5) continue;
    const x=a.q.x+a.dx*t,z=a.q.z+a.dz*t;
    if ([a.q,b.q].some(q=>[.33,.66,1].some(f=>{const px=q.x+(x-q.x)*f,pz=q.z+(z-q.z)*f;return surface(px,pz) || built(px,pz);}))) continue;
    const nx=a.q.nx+b.q.nx,nz=a.q.nz+b.q.nz,n=Math.hypot(nx,nz) || 1,p={x,z,nx:nx/n,nz:nz/n,yLow:(a.q.yLow+b.q.yLow)/2,yHigh:(a.q.yHigh+b.q.yHigh)/2,kind:'',corner:true};
    if (t<.05) a.w.line.pop();
    if (u<.05) b.w.line.shift();
    a.w.line.push({...p,lot:a.q.lot});b.w.line.unshift({...p,lot:b.q.lot});
    (a.w.joined??=[])[1]=true;(b.w.joined??=[])[0]=true;
    a.done=b.done=true;
    measure(a.w);measure(b.w);
  }
}

const STEPPED=1.65,SET=1.5;
/**
 * Before a house nobody lays up a wall two metres high where there is room for two of one: the ground goes up in steps with a bed between them. Lowers the
 * wall where that is so. -> the walls behind it
 */
function terraced(wall,{surface,built}) {
  const {line}=wall,out=[];
  if (wall.use!=='street' && wall.use!=='under') return out;
  for (const {from,to,lot} of wall.parts) {
    if (!lot.home || lot.road || lot.rise<STEPPED) continue;
    const own=line.filter(q=>q.s>=from-.01 && q.s<=to+.01),tiers=lot.rise>3.1?3:2,far=SET*(tiers-1);
    if (own.length<4 || own.some(q=>!q.corner && [.8,far,far+.9].some(d=>{const x=q.x+q.nx*d,z=q.z+q.nz*d;return built(x,z) || !q.kind && surface(x,z);}))) continue;
    const had=out.length,levels=own.map(q=>[q.yLow,q.yHigh]),stairs=wall.stairs.filter(q=>q.s>from && q.s<to);
    for (let k=1;k<tiers;k++) {
      const next=own.map((q,i)=>{const [a,b]=levels[i],d=SET*k*(q.corner?1.35:1);return {...q,x:q.x+q.nx*d,z:q.z+q.nz*d,yLow:a+(b-a)*k/tiers,yHigh:a+(b-a)*(k+1)/tiers};});
      // On the inside of a tight bend there is no room for it.
      if (next.some((q,i)=>i && (q.x-next[i-1].x)*(own[i].x-own[i-1].x)+(q.z-next[i-1].z)*(own[i].z-own[i-1].z)<=0)) {out.length=had;break;}
      const upper=measure({line:next,use:wall.use,edge:wall.edge,berm:true,stairs:[],joined:[own[0]===line[0] && wall.joined?.[0],own.at(-1)===line.at(-1) && wall.joined?.[1]]});
      next.forEach((q,i)=>{q.taper*=own[i].taper;});
      // The one flight goes through them all.
      upper.cuts=stairs.map(f=>{const x=f.x+f.dx*SET*k,z=f.z+f.dz*SET*k;let best=next[0],least=Infinity;for (let i=1;i<next.length;i++) {const a=next[i-1],b=next[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz || 1))),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if (d<least) {least=d;best={s:a.s+(b.s-a.s)*t};}}return {s:best.s,half:f.half};});
      out.push(upper);
    }
    if (out.length>had) own.forEach((q,i)=>{q.yHigh=out[had].line[i].yLow;});
  }
  return out;
}

const GO=.17,RUN=.29,MOST=3.2;
/**
 * Where a door's walk meets a wall: steps go up through it, cut into the ground behind, as long as the walk runs on straight for them.
 * Where they do not fit the wall comes down to the walk on both sides. Sets wall.stairs [{s,x,z,dx,dz (uphill),half,long,n,y0,y1}] and tapers.
 */
function openings(wall,lines) {
  const {line}=wall;
  wall.stairs=[];
  const gaps=[];
  for (let i=0;i<line.length;i++) {
    if (!line[i].kind) continue;
    let j=i;
    while (j<line.length-1 && line[j+1].kind) j++;
    // Nobody cuts a garden's steps through a wall two floors high: the way to that door is round the other side.
    if (line[i].yHigh-line[i].yLow>MOST) {i=j;continue;}
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,j+1)],stairs=stairsAt(line,a.s-1,b.s+1,lines);
    if (stairs) wall.stairs.push(stairs);
    else gaps.push([line[i].s-.4,line[j].s+.4]);
    i=j;
  }
  if (gaps.length) for (const q of line) for (const [s0,s1] of gaps) q.taper*=smooth(0,1.5,Math.max(s0-q.s,q.s-s1));
}
function stairsAt(line,s0,s1,lines) {
  for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i];
    if (b.s<s0 || a.s>s1) continue;
    for (const {points,half} of lines) for (let k=1;k<points.length;k++) {
      const [px,pz]=points[k-1],[qx,qz]=points[k],rx=qx-px,rz=qz-pz,ex=b.x-a.x,ez=b.z-a.z,den=rx*ez-rz*ex,l=Math.hypot(rx,rz);
      if (Math.abs(den)<1e-6 || l<.5) continue;
      const t=((a.x-px)*ez-(a.z-pz)*ex)/den,u=((a.x-px)*rz-(a.z-pz)*rx)/den;
      if (t<0 || t>1 || u<0 || u>=1) continue;
      const m=v=>a[v]+(b[v]-a[v])*u,up=Math.sign(rx*m('nx')+rz*m('nz')) || 1,dx=rx/l*up,dz=rz/l*up,rise=m('yHigh')-m('yLow'),room=(up>0?1-t:t)*l;
      if (dx*m('nx')+dz*m('nz')<.8 || rise<.3) return null;
      const n=Math.max(2,Math.round(rise/GO)),long=Math.min(room-.1,(n-1)*RUN+.05);
      if (long<(n-1)*.24) return null;
      return {s:m('s'),x:m('x'),z:m('z'),dx,dz,half:Math.max(.5,Math.min(1.5,half)),long,n,y0:m('yLow'),y1:m('yHigh')};
    }
  }
  return null;
}
