// Where the ground needs a wall: a street cut into a slope with the yards above it, a street carried on a slope over the yards below, a
// yard levelled out of a hillside, and the walls the map draws. The survey reads each as a step smeared over three metres; a town
// builds it upright, because the ground on both sides was wanted level. Measured on 1 m surveys of Pittsburgh, Cincinnati, San Francisco
// and Manhattan at 279 mapped walls: 94 of 100 places along them show a step of half a metre and more, the ground beside it is almost
// level (.05 to .17) and the step four to ten times as steep. So a wall is a step the ground beside it does not explain.
// Pure; every decision is taken from what lies within a few metres of the place and from the house beside it, so two tiles agree.
import {samples,project} from '../../core/line.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {street,walkSide} from '../ground/level-walks.js';

export const THICK=.3;
const STEP=1.5,REACH=6.5,BACK=.1+THICK/2,LEAST=.45,TALL=1.8,LONG=4.5,HOME=26,SIDE=1.5;
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const unit=(a,b,salt)=>hashPoint(Math.round(a),Math.round(b),salt)/4294967296;

/**
 * o: {edges, surface(x,z): kind of what is laid there ('' open ground), built(x,z), ground(x,z): the ground as graded so far, area: the box where
 *   surface is known, known: walls between roads (roads/retaining.js), lines: [{points,half}] of the walks that lead to doors}
 * -> [{line:[{x,z,nx,nz (toward the high side),yLow,yHigh,taper,s}], parts:[{from,to (s),lot}], use:'street' (yard above)|'under' (street above)|'yard'|'mapped', stairs, length}]
 */
export function planYardWalls(tile,o) {
  const height=tile.rawHeight,{area,surface,built}=o,inside=(x,z,k=1)=>x>area[0]+k && x<area[2]-k && z>area[1]+k && z<area[3]-k;
  const homes=homesNear(tile,area),taken=placed(o.known ?? []),walls=[],give={...o,tile,height,inside,homes,taken};
  const add=run=>{for (const wall of settle(run,give)) {walls.push(wall);taken.add(wall.line);}};
  for (const run of mappedRuns(tile,give)) add(run);
  for (const run of streetRuns(tile,give)) add(run);
  for (const run of yardRuns(tile,give)) add(run);
  corners(walls,give);
  for (const wall of walls) openings(wall,o.lines ?? []);
  return walls;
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

/** Along both sides of every street, at the back of its walk. */
function* streetRuns(tile,o) {
  const {area,height,ground,homes,taken}=o;
  for (const e of o.edges) {
    if (!street(e) || !overlaps(e.box,area,e.half+8)) continue;
    const list=samples(e.points,STEP);
    for (const side of [-1,1]) {
      const at=walkSide(e,list,side,o,LEAST),wide=evened(at);
      let run=[];
      for (let i=0;i<at.length;i++) {
        const a=at[i];
        let q=null;
        if (a) {
          const d=wide[i]+BACK,{p,ux,uz}=a,g=k=>[p.x+ux*k,p.z+uz*k],x=p.x+ux*d,z=p.z+uz*d;
          const street=ground(...g(d-SIDE)),y1=height(...g(d+2.7)),y2=height(...g(d+6.4)),slope=(y2-y1)/3.7,near=height(...g(d-1)),first=y1-Math.max(-.35,Math.min(.35,slope))*1.4-street,sign=Math.sign(first) || 1;
          // Steeper than earth lies as far as the profile goes, and people on both sides of it: a tall wall, smeared.
          const sheer=(y2-street)*sign>5.4 && Math.abs(y1-street)>1.6,rise=sheer?sign*Math.min(5.5,.92*Math.abs(height(...g(d+4.5))-street)):first;
          // What a plain slope of the yard's own steepness would make of the same reach is no step.
          const over=Math.abs(y1-street)-Math.max(0,slope*sign)*3.4,peak=Math.max(Math.abs(y1-height(...g(d+.7))),Math.abs(height(...g(d+1.7))-height(...g(d-.3))),Math.abs(height(...g(d+.7))-near))/2,moved=(near-street)*sign;
          const last=run.at(-1);
          // Where as much again follows behind it, it is a bank that goes on.
          if (Math.abs(rise)>=LEAST && (sheer || over>=Math.max(.3,.45*Math.abs(y1-street))) && !(last && (last.x-x)**2+(last.z-z)**2<.25)) {
            q={x,z,ux,uz,sign,rise:Math.min(5.5,Math.abs(rise)),peak:moved>1 && e.curbed?Math.max(peak,moved/2+.2*moved):peak,street,yard:street+sign*Math.min(5.5,Math.abs(rise)),home:homes(x+ux*5,z+uz*5),kind:kindOf(o,x,z,ux,uz),e,side,i};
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
        if (high-low>.4) {q={x,z,ux,uz,sign:1,rise:high-low,peak:9,street:low,yard:high,home:null,kind:kindOf(o,x,z,ux,uz),i};if (taken.near(x,z,3)) q.kind='stop';}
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
        const t=a+(b-a)*i/m,x=cx-uz*t,z=cz+ux*t,low=height(x-ux*2.5,z-uz*2.5),high=height(x+ux*2.5,z+uz*2.5),peak=Math.max(...[-1,0,1].map(d=>height(x+ux*(d+1),z+uz*(d+1))-height(x+ux*(d-1),z+uz*(d-1))))/2;
        const q={x,z,ux,uz,sign:1,rise:high-low,peak,street:low,yard:high,home,kind:kindOf(o,x,z,ux,uz),i};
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
 * How surely a lot's step is a wall. The survey smears a wall over some four metres whatever its height, so its steepest two metres rise by
 * a share of the whole: at nine of ten mapped walls (453 places, 1.8 to 9 m high) more than .22 of it a metre, .29 in the middle. An earth bank as
 * high is laid back and stays below that, and one of two metres stands up to one in two.
 */
function chance(rise,peak,year) {
  if (rise>=TALL) return peak<.5?0:peak>=.21*rise?1:peak>=.175*rise?.35:0;
  const old=year<1946?.78:year<1965?.6:.42;
  return rise>=1.1?Math.max(old,peak>=.5?.85:0):old;
}

/** A run of steps, lot by lot: which of them hold their ground with a wall, and the line it stands on. */
function settle({use,list,tags},o) {
  const {tile}=o,origin=tile.origin,lots=[];
  for (const q of list) {
    const key=q.home?.id ?? 'none',last=lots.at(-1);
    if (last?.key===key) last.list.push(q);else lots.push({key,home:q.home,list:[q]});
  }
  const at=[];
  for (const lot of lots) {
    const free=lot.list.filter(q=>!q.kind),mean=k=>free.reduce((t,q)=>t+q[k],0)/(free.length || 1),rise=mean('rise'),peak=mean('peak'),h=lot.home;
    // A lot belongs to its house, a wall without one to the town.
    const [fx,fz]=h?fixedOf(h.x,h.z,origin):fixedOf(Math.round(lot.list[0].x/40)*40,Math.round(lot.list[0].z/40)*40,origin);
    const year=(h && tile.housing?.at?.(h.x,h.z)?.year) || (tile.region?.age==='old'?1925:1965),street=unit(fx/90,fz/90,7101),own=unit(fx,fz,7103);
    let sure=use==='mapped'?1:h || rise>=1 && lot.list.some(q=>q.e?.cls!=='track')?chance(rise,peak,year):0;
    if (use==='under' && rise<TALL) sure*=h?.35:.6;
    if (use==='yard') sure=h?rise<1.1?.35:rise<TALL?Math.min(sure,peak>=.42?.75:.45):sure:peak>=.66?1:0;
    lot.on=free.length>1 && (sure===1 || own<sure*(.72+.56*street));
    lot.year=year;lot.seed=[fx,fz];lot.rise=rise;
    for (const q of lot.list) at.push({...q,lot});
  }
  // Stretches that stand: a drive or a stop ends the wall, a door's walk is cut through it.
  const runs=[];
  let run=[];
  for (const q of at) {
    const on=q.lot.on && q.kind!=='stop' && q.kind!=='drive';
    if (on) run.push(q);
    if (!on && run.length) {runs.push(run);run=[];}
  }
  if (run.length) runs.push(run);
  const out=[];
  for (const r of runs) {
    while (r.length && r.at(-1).kind) r.pop();
    while (r.length && r[0].kind) r.shift();
    const made=r.length>1?lineOf(r,use,o):null;
    if (made && made.length>=LONG*(use==='mapped'?.7:1)) out.push(made);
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
