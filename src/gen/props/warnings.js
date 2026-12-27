// The plates that warn and tell along open roads, by the federal manual's own arithmetic (MUTCD): a curve sign as far ahead of a bend as a
// driver needs to slow for it (tables 2C-4 and 2C-5), chevrons round the outside of a sharp one (2C-6), an arrow board where a road runs
// out at a crossing one (2C.12), and the speed limit where a driver first comes onto a road (2B.13).
// A bend is read from the mapped line, so every tile that sees it reads the same one.
import {pointAt,samples} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {heading,isMinor} from '../roads/network.js';
import {designSpeed} from '../roads/gores.js';

const STEP=5,CHORD=20;                   // metres between readings of a line, and how far to either side a reading looks
const GRIP=2.1;                          // sideways pull a bend is signed for, m/s2: ball-bank 12 degrees and a little banking
const SLOWER=4.47,SHARP=6.7,TURN=.22;    // 10 and 15 mph below the limit; radians in all under which a bend is only a bow in the line
const ahead=v=>30+Math.max(0,v-13.4)*3.1; // metres before the bend: 100 feet at 30 mph, 225 at 55
const spacing=v=>v<9?24:v<13.5?36:48;    // between chevrons, by the speed the bend allows

/** The street line through an edge as far as `reach` metres past both its ends, over nodes where nothing but it goes on: {points, from}. */
function through(edge,reach) {
  const grow=end=>{
    const out=[];let e=edge,k=end,far=0;
    while (far<reach) {
      const node=e[k],next=node?.edges?.filter(q=>q.edge!==e && !isMinor(q.edge)) ?? [];
      if (next.length!==1 || next[0].edge.freeway!==edge.freeway || out.length>400) break;
      const {edge:n,out:forth}=next[0],points=forth?n.points:n.points.toReversed();
      if (n===edge) break;
      out.push(...points.slice(1));far+=n.length;e=n;k=forth?'b':'a';
    }
    return out;
  };
  const before=grow('a').reverse(),points=[...before,...edge.points,...grow('b')];
  let from=0;
  for (let i=1;i<=before.length;i++) from+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
  return {points,from};
}
/** The bends of a line that a driver at `speed` must slow for: [{s0, s1, turn (+ to the right), speed: what it allows}]. */
export function bendsOf(points,speed) {
  // Most roads are straight: a line whose own corners come to less than a bend holds none.
  let length=0,turned=0,was=null;
  for (let i=1;i<points.length;i++) {
    const x=points[i][0]-points[i-1][0],z=points[i][1]-points[i-1][1];
    if (was) turned+=Math.abs(Math.atan2(was[0]*z-was[1]*x,was[0]*x+was[1]*z));
    if (x || z) was=[x,z];
    length+=Math.hypot(x,z);
  }
  const n=Math.floor(length/STEP),bends=[];
  if (n<2*CHORD/STEP || turned<=TURN) return bends;
  const step=length/n,at=samples(points,step),w=CHORD/STEP;
  let run=null;
  for (let k=w;k<=n-w;k++) {
    const a=at[k-w],b=at[k],c=at[k+w],ux=b.x-a.x,uz=b.z-a.z,vx=c.x-b.x,vz=c.z-b.z;
    const bend=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz)/(w*step),slow=Math.sqrt(GRIP/Math.max(1e-5,Math.abs(bend)));
    if (speed-slow<SLOWER || run && Math.sign(bend)!==Math.sign(run.turn)) {if (run) bends.push(run);run=null;}
    if (speed-slow<SLOWER) continue;
    run??={s0:k*step,s1:0,turn:0,speed:99};
    run.s1=k*step;run.turn+=bend*step;run.speed=Math.min(run.speed,slow);
  }
  if (run) bends.push(run);
  return bends.filter(b=>Math.abs(b.turn)>TURN);
}

const open=e=>e.rank>=4 && !isMinor(e) && !e.freeway && !e.link && !e.roundabout && !e.bridge && !e.tunnel;

/** Every plate wanted along the given edges: [{kind, x, z, ox, oz (away from the road), yaw, variant}]. */
export function warningsOf(edges) {
  const out=[];
  const plate=(kind,edge,s,way,extra={})=>{
    const p=pointAt(edge.points,s),side=extra.side ?? 1,rx=-p.dz*way*side,rz=p.dx*way*side,off=edge.half+(edge.curbed?.7:1.6);
    out.push({kind,x:p.x+rx*off,z:p.z+rz*off,ox:rx,oz:rz,yaw:Math.atan2(-p.dx*way,-p.dz*way),variant:extra.variant ?? 0,edge});
  };
  for (const edge of edges) {
    if (!open(edge)) continue;
    const speed=designSpeed(edge),mph=Math.round(speed*2.237/5)*5;
    if (speed>=13 && !(edge.density>3)) {
      const {points,from}=through(edge,140),bends=bendsOf(points,speed);
      bends.forEach((b,i)=>{
        for (const way of edge.oneway?[1]:[1,-1]) {
          // One sign serves bends that follow each other closely.
          const before=way>0?bends[i-1]:bends[i+1],gap=before?way>0?b.s0-before.s1:before.s0-b.s1:1e9;
          const s=(way>0?b.s0-ahead(speed):b.s1+ahead(speed))-from;
          if (gap>120 && s>=Math.max(6,edge.trimA ?? 0) && s<=edge.length-Math.max(6,edge.trimB ?? 0)) plate(b.turn*way>0?'sign.curve':'sign.curve.left',edge,s,way);
          if (speed-b.speed<SHARP) continue;
          // Chevrons stand on the outside: at a bend to the right, on the left of who meets it.
          for (let d=b.s0+spacing(b.speed)/2;d<b.s1;d+=spacing(b.speed)) {
            const q=d-from;
            if (q>(edge.trimA ?? 0)+3 && q<edge.length-(edge.trimB ?? 0)-3) plate(b.turn*way>0?'sign.chevron':'sign.chevron.left',edge,q,way,{side:b.turn*way>0?-1:1});
          }
        }
      });
    }
    for (const end of ['a','b']) {
      const node=edge[end],way=end==='a'?1:-1,streets=node?.edges?.filter(q=>q.edge!==edge && !isMinor(q.edge)) ?? [];
      if (streets.length<2) continue;
      const [hx,hz]=heading(edge,end),trim=(end==='a'?edge.trimA:edge.trimB) ?? 6;
      const cross=streets.filter(q=>{const [x,z]=heading(q.edge,q.out?'a':'b');return Math.abs(hx*x+hz*z)<.5;});
      // The road ends at this one: the board faces it from across the way.
      if (streets.length===2 && cross.length===2 && speed>=15 && edge.rank>=5 && !(edge.density>1.5) && !edge.oneway) {
        const far=cross[0].edge.half+1.8;
        out.push({kind:'sign.arrows',x:node.x-hx*far,z:node.z-hz*far,ox:-hx,oz:-hz,yaw:Math.atan2(hx,hz),variant:0,edge});
      }
      // Coming onto this street from a greater one: its limit, once the corner is behind. Half the lesser streets go without.
      const from=Math.max(...cross.map(q=>q.edge.rank),0),s=trim+(speed>15?60:28);
      if (from>=Math.max(5,edge.rank) && edge.posted!==false && edge.length>s+30 && (!edge.oneway || way>0) &&
          (edge.rank>=5 || hashString(`${edge.osm ?? edge.id}/${end}`)%2)) plate('sign.speed',edge,way>0?s:edge.length-s,way,{variant:mph});
    }
  }
  return out;
}

/** Sets them down where they fit: put as in props/index.js. */
export function warningSigns(put,edges) {
  for (const q of warningsOf(edges)) {
    const spot=put.settle(q.kind,q.x,q.z,q.ox,q.oz,{max:2.4});
    if (spot && put.clear(spot[0],spot[1],q.kind==='sign.speed'?6:3)) put.place(q.kind,spot,q.yaw,{variant:q.variant},.04,2.4);
  }
}
