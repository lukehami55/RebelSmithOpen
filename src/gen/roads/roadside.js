// Roadside components share the span kit's steel packet and the ground collision pass.
import {samples,project,dist} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {coveredMouth} from '../../data/roads.js';
import {SpanKit} from './span-kit.js';
import {BAY,TOP,guardBay,guardEnd,guardForm} from './guard-rail.js';
import {hashPoint} from '../../core/rng.js';

const CONCRETE=[.36,.346,.32],SHADE=[.018,.021,.024];
// A rail shorter than four bays (15 m) guards nothing, and one or two bays where the bank is a little lower do not interrupt it.
const LEAST=4,BRIDGED=2;
const point=(p,o,h=0)=>[p.x-p.dz*o,p.y+h,p.z+p.dx*o];

// Only a daylight end gets a portal. Internal segment boundaries and cuts by
// the vector reader have no entrance. Never cut the terrain or a road above it.
export function tunnelEnds(way,tunnels,roads) {
  return [way.points[0],way.points.at(-1)].map((p,i)=>{
    const meets=r=>dist(r.points[0],p)<1.5 || dist(r.points.at(-1),p)<1.5;
    return !tunnels.some(r=>r!==way && meets(r)) && (roads.some(meets) ||
      (way.complete && (i?way.to===1:way.from===0)));
  });
}

function bore(kit,tile,way) {
  const portals=tunnelEnds(way,tile.vectors.tunnels,tile.vectors.roads);
  const half=Math.max(2.1,Math.min(14,(way.width || (way.cls==='motorway'?10:way.oneway?5:7.4))*.5));
  const path=samples(way.points,5),length=path.at(-1).s;
  if (length<4) return;
  const clear=way.cls==='service'?3.8:4.9;
  for (const p of path) {
    const reach=Math.min(portals[0]?p.s:Infinity,portals[1]?length-p.s:Infinity);
    p.y=tile.field.base(p.x,p.z)-Math.min(1,reach/24)*(clear+2);
  }
  // Continuous dark invert and lining below grade. The surface above remains intact.
  for (let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    kit.beam(point(a,0,-.1),point(b,0,-.1),half*2,.18,SHADE);
    for (const side of [-1,1]) {
      const edge=p=>point(p,side*half,Math.min(clear/2,(tile.field.base(p.x,p.z)-p.y)/2));
      const h=Math.min(clear,tile.field.base(a.x,a.z)-a.y,tile.field.base(b.x,b.z)-b.y);
      if (h>.2) kit.beam(edge(a),edge(b),.22,h,SHADE);
    }
  }
  for (const [i,p] of [path[0],path.at(-1)].entries()) {
    if (!portals[i] || !kit.own(p.x,p.z) || !coveredMouth(way,i,tile.rawHeight,true)) continue;
    const sign=i?-1:1;
    const pos=(d,o,h)=>[p.x+sign*p.dx*d-p.dz*o,p.y+h,p.z+sign*p.dz*d+p.dx*o];
    // Recessed shadow behind the ring, a projecting coping and two splayed wings.
    // Leave a daylight sightline through a short underpass.
    if (length>60) kit.beam(pos(1.8,-half,clear/2-.2),pos(1.8,half,clear/2-.2),.18,clear+.5,SHADE);
    kit.beam(pos(.85,-half-.65,clear+.35),pos(.85,half+.65,clear+.35),2.45,.72,CONCRETE);
    kit.beam(pos(-.39,-half-.72,clear+.7),pos(-.39,half+.72,clear+.7),.28,.16,[.51,.49,.44]);
    for (const side of [-1,1]) {
      kit.beam(pos(-.3,side*(half+.3),clear/2-.35),pos(2,side*(half+.3),clear/2-.35),.62,clear+.7,CONCRETE);
      kit.beam(pos(-.3,side*(half+.3),.8),pos(-3.6,side*(half+1.5),.25),.4,2.1,CONCRETE);
      kit.post(pos(0,side*(half+.3),0),.32,p.y-.4,p.y+clear);
    }
  }
}

/**
 * drop: metres the ground falls from the edge of the road to 7 m out, deep: to 13 and to 17 m. Rails stand over banks, not beside ditches:
 * where photographs show one the ground is three metres and more down by 13 m, however gently it sets out; where it is two down at seven
 * and up again behind that, none stands. A bend alone has arrows, not a rail.
 * A freeway's bank often begins only behind a broad level shoulder, and how wide the paving is read hangs on the photograph: there `drop` is
 * the greatest fall over seven metres that begins within reach of a car leaving the road.
 */
export function roadsideKind(edge,side,turn,drop,ease=1,deep=[drop,drop]) {
  if (edge.bridge || edge.tunnel || edge.curbed || edge.rank<4 || edge.roundabout) return null;
  const high=drop>=1.4*ease && (deep[0]>=(edge.rank>=6?3.3:4.2)*ease || edge.freeway && deep[1]>=4.4*ease);
  // The left of a divided highway is owned by the median planner, but for a median that falls away.
  if (edge.oneway && side<0 && edge.freeway) return high?'guard':null;
  // The tag describes earthworks, not a rail. Only relax the drop threshold
  // on major routes, on the falling side. A panel needs both adjacent probes.
  const bank=edge.streetTags?.embankment==='yes' || edge.facts?.tags?.embankment==='yes';
  if (high || drop>2.2*ease && deep[1]>=.8*drop || bank && edge.rank>=7 && drop>=1.5*ease ||
      (edge.rank>=5 || edge.rural) && turn*side<-.16*ease && drop>.8*ease && deep[0]>.8*ease) return 'guard';
  return null;
}

function protection(kit,tile,edge,obstacles) {
  if (edge.bridge || edge.roundabout || !overlaps(edge.box,tile.bounds,edge.half+14)) return;
  brink(kit,tile,edge,obstacles);
  if (edge.curbed || edge.rank<4 || edge.length<15) return;
  const path=samples(edge.points,BAY),length=edge.length;
  // A bridge terminal already extends up to 15.2 m along its approach.
  const room=node=>node.edges.some(q=>q.edge.bridge)?16:node.edges.length>2?12:2;
  const start=room(edge.a),end=length-room(edge.b);
  const nearby=obstacles.filter(q=>overlaps(q.box,edge.box,edge.half+14));
  const divided=edge.freeway && edge.oneway,middle=divided?(tile.medians?.runs ?? []).filter(r=>r.kind!=='raised'):[];
  for (const side of [-1,1]) {
    const states=path.map((p,i)=>{
      if (p.s<start || p.s>end || !overlaps([p.x,p.z,p.x,p.z],tile.bounds,edge.half+28)) return null;
      const at=o=>[p.x-side*p.dz*(edge.half+o),p.z+side*p.dx*(edge.half+o)];
      const a=path[Math.max(0,i-2)],b=path[Math.min(path.length-1,i+2)];
      const brink=tile.rawHeight(...at(.5)),first=brink-tile.rawHeight(...at(7)),deep=first>.4 || edge.freeway?[brink-tile.rawHeight(...at(13)),brink-tile.rawHeight(...at(17))]:[0,0],
        fall=edge.freeway?Math.max(first,deep[0]-(brink-tile.rawHeight(...at(6.5)))):first,turn=a.dx*b.dz-a.dz*b.dx;
      const sure=Boolean(roadsideKind(edge,side,turn,fall,1,deep));
      if (!sure && !roadsideKind(edge,side,turn,fall,.6,deep)) return null;
      const [x,z]=at(1.1);
      if (tile.surfaceAt(x,z)!=='ground' || tile.clearance(x,z)<.45 || side<0 && middle.some(m=>m.list?.some(q=>Math.hypot(q.x+q.dz*q.o-x,q.z-q.dx*q.o-z)<3.5)) ||
          nearby.some(g=>project(g.points,x,z)?.distance<4) ||
          tile.structures?.at(x,z)?.some(q=>q.d<q.edge.half+2)) return null;
      return {x,z,y:tile.height(x,z),f:[side*p.dz,-side*p.dx],sure};
    });
    // Traffic on the right of a two-way street runs with the line, on the left against it.
    guardRuns(kit,tile,states,edge,side<0 && !edge.oneway);
  }
}

// A drop no car and nobody on foot survives has a rail whatever the street: 3 m down within 4 m of the kerb or the walk, 5 within nine.
const SHEER=3,PIT=5,CLOSE=2;
/** Along town streets at the rim of a gorge or over a tall bank, on the ground as finished. A wall that carries the street brings its own rail. */
function brink(kit,tile,edge,obstacles) {
  if (edge.freeway || edge.rank<1 || edge.service==='driveway' || edge.service==='parking_aisle' || edge.tunnel) return;
  const fine=samples(edge.points,BAY/3),nearby=obstacles.filter(q=>overlaps(q.box,edge.box,edge.half+14));
  for (const side of [-1,1]) {
    // The posts are set out along the rim itself: round a tight bend it is half as long again as the street's middle.
    let last=null;
    const path=fine.filter(p=>{
      const x=p.x-side*p.dz*(edge.half+1),z=p.z+side*p.dx*(edge.half+1);
      if (last && Math.hypot(x-last[0],z-last[1])<BAY-.4) return false;
      last=[x,z];
      return true;
    });
    const states=path.map(p=>{
      if (!overlaps([p.x,p.z,p.x,p.z],tile.bounds,edge.half+16)) return null;
      const at=o=>[p.x-side*p.dz*(edge.half+o),p.z+side*p.dx*(edge.half+o)],here=tile.height(...at(-.4));
      // Quick no: most streets lie on level ground.
      if (here-tile.height(...at(9))<PIT-1) return null;
      let lip=null;
      for (const place of [.15,.45,.75,1.1,1.6,2.2,2.8,3.4]) {
        let o=place,[x,z]=at(o);
        if (tile.surfaceAt(x,z)!=='ground') continue;
        lip??=o;
        if (o<.7 || tile.clearance(x,z)<.35) continue;
        let y=tile.height(x,z);
        // Where the ground falls away from the kerb itself the posts stand on the kerb's back.
        if (here-y>.6 && lip!==null && o-lip<1.2) {[x,z]=at(lip+.12);y=here+.1;o=lip+.12;}
        const d3=y-Math.min(tile.height(...at(o+3)),tile.height(...at(o+4))),d9=y-Math.min(tile.height(...at(o+7)),tile.height(...at(o+9)));
        if (here-y>1 || d3<SHEER*.7 || d9<PIT*.8) return null;
        if ([2,4,6].some(k=>tile.surfaceAt(...at(o+k))==='building') || nearby.some(g=>project(g.points,x,z)?.distance<4) || tile.structures?.at(x,z)?.some(q=>q.d<q.edge.half+2) ||
            (tile.yardWalls ?? []).some(w=>w.line.some(q=>(q.x-x)**2+(q.z-z)**2<4))) return null;
        return {x,z,y,f:[side*p.dz,-side*p.dx],sure:d3>=SHEER && d9>=PIT};
      }
      return null;
    });
    guardRuns(kit,tile,states,edge,side<0 && !edge.oneway,CLOSE);
  }
}

/** Stations of a rail, null where none can stand -> its bays and ends. back: the traffic beside it comes from the last station's end. */
function guardRuns(kit,tile,states,road,back,least=LEAST) {
  const joined=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z);return Math.abs(a.y-b.y)<=1.25 && l>=2 && l<=6;};
  // Stretches where the need is only nearly there: short ones between two sure ones are carried through, the rest is let go.
  for (let i=0;i<states.length;i++) {
    if (!states[i] || states[i].sure) continue;
    let j=i;
    while (states[j] && !states[j].sure) j++;
    if (!(i && states[i-1] && states[j] && j-i<=BRIDGED)) for (let k=i;k<j;k++) states[k]=null;
    i=j;
  }
  for (let i=0;i<states.length;i++) {
    if (!states[i]) continue;
    let j=i;
    while (states[j+1] && joined(states[j],states[j+1])) j++;
    if (j-i>=least) guardRun(kit,tile,states.slice(i,j+1),road,back);
    i=j;
  }
}
function guardRun(kit,tile,run,road,back) {
  const G=run.map(p=>[p.x,p.y,p.z]),form=guardForm(tile.housing?.at(run[0].x,run[0].z)?.state,road);
  for (let i=1;i<run.length;i++) {
    const a=run[i-1],b=run[i];
    if (!kit.own((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    // Bays are replaced one at a time, so neighbours are not of one age.
    const tint=.9+.2*(hashPoint(Math.round(a.x),Math.round(a.z),61)>>>0)/4294967296;
    guardBay(kit.steel,G[i-1],G[i],a.f,b.f,form,{tint});
    const l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,foot=(q,k)=>[q.x-dz*.1*k,q.z+dx*.1*k];
    kit.colliders.push({type:'prism',kind:'wall',material:'metal',y0:Math.min(a.y,b.y)-.25,y1:Math.max(a.y,b.y)+TOP+.02,ring:[foot(a,-1),foot(b,-1),foot(b,1),foot(a,1)]});
  }
  for (const [k,next,facing] of [[0,1,!back],[run.length-1,run.length-2,back]]) {
    const a=run[k],b=run[next],l=Math.hypot(b.x-a.x,b.z-a.z);
    if (kit.own((a.x+b.x)/2,(a.z+b.z)/2)) guardEnd(kit.steel,G[k],a.f,[(b.x-a.x)/l,(b.z-a.z)/l],form,facing);
  }
}

/** Rails and concrete barriers the map draws beside a road: their own line, in the standard piece. A median's is planned with its carriageways. */
function mappedGuard(kit,tile,guard,medians) {
  if (!overlaps(guard.box,tile.bounds,6) || guard.kind==='cable_barrier') return;
  const path=samples(guard.points,BAY),concrete=guard.kind==='jersey_barrier';
  const near=tile.network.edges.filter(e=>!e.tunnel && !e.foot && overlaps(e.box,guard.box,e.half+16));
  let votes=0,road=null,least=Infinity;
  for (const p of path) for (const e of near) {
    const q=project(e.points,p.x,p.z);
    if (!q || q.distance>e.half+16) continue;
    if (q.distance-e.half<least) {least=q.distance-e.half;road=e;}
    votes+=Math.sign((q.x-p.x)*-p.dz+(q.z-p.z)*p.dx)/(1+Math.max(0,q.distance-e.half));
  }
  const side=votes<0?-1:1;
  const states=path.map(p=>{
    if (!overlaps([p.x,p.z,p.x,p.z],tile.bounds,28) || tile.surfaceAt(p.x,p.z)!=='ground' || tile.clearance(p.x,p.z)<.3 ||
        medians.some(m=>m.list.some(q=>Math.hypot(q.x+q.dz*q.o-p.x,q.z-q.dx*q.o-p.z)<4)) || tile.structures?.at(p.x,p.z)?.some(q=>q.d<q.edge.half+1)) return null;
    return {x:p.x,z:p.z,y:tile.height(p.x,p.z),f:[-side*p.dz,side*p.dx],sure:true,kind:'jersey'};
  });
  if (concrete) panels(kit,states);
  else {
    const q=road && project(road.points,path[0].x,path[0].z);
    // People drive on the right, so the nearest lane of a two-way road has the rail on its own right hand.
    guardRuns(kit,tile,states,road,q && road.oneway?q.dx*path[0].dx+q.dz*path[0].dz<0:side>0);
  }
}

// A noise barrier supplies its own alignment. Never offset a road centreline
// to guess where it is or duplicate it for the opposite carriageway.
function noiseWall(kit,tile,wall) {
  if (!overlaps(wall.box,tile.bounds,6)) return;
  const states=samples(wall.points,3.81).map(({x,z})=>{
    if (!overlaps([x,z,x,z],tile.bounds,6) || tile.surfaceAt(x,z)!=='ground' || tile.clearance(x,z)<.45) return null;
    return {x,z,y:tile.height(x,z),kind:'sound'};
  });
  panels(kit,states);
}

const JERSEY=[[.3,-.2],[.3,.08],[.18,.33],[.1,.81]];
/** Cast walls, a bay at a time: the sound wall between its posts, the safety barrier's own section. */
function panels(kit,states) {
  for (let i=1;i<states.length;i++) {
    const a=states[i-1],b=states[i];
    if (!a || a.kind!==b?.kind || Math.abs(a.y-b.y)>1.25) continue;
    const l=Math.hypot(b.x-a.x,b.z-a.z);
    if (l<2 || l>6 || !kit.own((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    const sound=a.kind==='sound',height=sound?4.2:.81,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,w=sound?.17:.2;
    const P=(t,h)=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+h,a.z+(b.z-a.z)*t];
    if (sound) {
      kit.beam(P(0,1.9),P(1,1.9),.2,4.5,CONCRETE);
      kit.beam(P(0,4.17),P(1,4.17),.29,.12,[.49,.47,.43]);
      kit.beam(P(0,-.3),P(0,height),.34,.34,[.29,.28,.26]);
    } else {
      const at=(q,o,h)=>[q.x-dz*o,q.y+h,q.z+dx*o],m=kit.steel;
      for (const k of [-1,1]) for (let j=1;j<JERSEY.length;j++) {
        const [o,h]=JERSEY[j-1],[u,v]=JERSEY[j],c=[at(a,o*k,h),at(b,o*k,h),at(b,u*k,v),at(a,u*k,v)];
        m.quad(...(k<0?c:c.toReversed()),null,CONCRETE);
      }
      m.quad(at(a,-.1,.81),at(b,-.1,.81),at(b,.1,.81),at(a,.1,.81),null,CONCRETE);
      for (const [q,open,k] of [[a,!states[i-2],1],[b,!states[i+1],-1]]) if (open) for (let j=1;j<JERSEY.length;j++) {
        const [o,h]=JERSEY[j-1],[u,v]=JERSEY[j],c=[at(q,-o,h),at(q,o,h),at(q,u,v),at(q,-u,v)];
        m.quad(...(k<0?c:c.toReversed()),null,CONCRETE);
      }
    }
    const foot=(q,k)=>[q.x-dz*w*k,q.z+dx*w*k];
    kit.colliders.push({type:'prism',kind:'wall',material:'concrete',y0:Math.min(a.y,b.y)-.25,
      y1:Math.max(a.y,b.y)+height,ring:[foot(a,-1),foot(b,-1),foot(b,1),foot(a,1)]});
  }
}

export function roadside(tile) {
  const [w,n,e,s]=tile.bounds,{vectors:v}=tile;
  const kit=new SpanKit((x,z)=>x>=w && x<e && z>=n && z<s,tile.field.base);
  for (const r of v.tunnels ?? []) if (overlaps(r.box,tile.bounds,18)) bore(kit,tile,r);
  for (const wall of v.noiseBarriers ?? []) noiseWall(kit,tile,wall);
  const obstacles=[...v.guards ?? [],...v.barriers ?? [],...v.noiseBarriers ?? []].filter(q=>q.box && q.points?.length>1);
  const planned=(tile.medians?.runs ?? []).filter(r=>r.kind!=='raised');
  for (const guard of v.guards ?? []) if (guard.points?.length>1) mappedGuard(kit,tile,guard,planned);
  for (const edge of tile.network.edges) protection(kit,tile,edge,obstacles);
  return {meshes:kit.packets(),colliders:kit.colliders};
}
