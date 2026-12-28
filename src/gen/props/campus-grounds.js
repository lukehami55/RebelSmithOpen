// What the ground of a campus or a hospital asks for beyond furniture: steps where a walk climbs a bank, the wall with the place's name where
// its road leaves the street, and the yard behind a hall where its service road ends. Steps are poured by the hands that pour those at doors
// (buildings/stairs.js). Everything is worked out from the map and the ground within a few metres, so tiles agree.
import {hashPoint,hashString} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {lengthOf,pointAt,samples} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import {plain} from '../brands/names.js';
import {box} from '../buildings/mesh.js';
import {lettering} from '../buildings/signs.js';
import {flight,rod} from '../buildings/stairs.js';
import {FADE} from '../buildings/shell.js';
import {FINISH} from '../buildings/style.js';
import {BOARDS} from './campus.js';

const RISER=.16,FEWEST=2,DEEP=.85,SHORT=.3,LONGEST=30,FLIGHT=12,BURIED=.12;
const CONCRETE=[.5,.485,.45],RAIL=[.03,.03,.032],METAL=[FINISH.metal,FADE.fine];

/**
 * Steps along a straight line from its upper end down: {from, line, flights:[{from,start,layout,flat}]} in metres along it, or null where the
 * ground does not climb enough, bends, or would stand above the treads. Where the way is longer than the steps need, each flight begins with a landing.
 */
export function layStairs(points,height) {
  const length=lengthOf(points),a=points[0],b=points.at(-1);
  if (!(length>.8 && length<LONGEST) || Math.hypot(b[0]-a[0],b[1]-a[1])<length*.985) return null;
  const line=height(...a)>=height(...b)?points:points.slice().reverse(),at=s=>{const p=pointAt(line,s);return height(p.x,p.z);},drop=at(0)-at(length),n=Math.round(drop/RISER);
  if (n<FEWEST || drop/length>.75) return null;
  const count=Math.ceil(n/FLIGHT),span=length/count,flights=[];
  let from=at(0),left=n;
  for (let k=0;k<count;k++) {
    const risers=Math.round(left/(count-k)),rise=drop/n,treads=risers-1,run=treads?Math.max(SHORT,Math.min(DEEP,span/(treads+1))):0,flat=span-treads*run;
    if (flat<0) return null;
    flights.push({from,start:k*span+flat,flat,layout:{n:treads,rise,run,end:(k+1)*span,foot:from-risers*rise}});
    from-=risers*rise;left-=risers;
  }
  const top=s=>{const f=flights[Math.min(count-1,Math.floor(s/span))],o=s-f.start;return o<=0?f.from:f.from-Math.min(f.layout.n,Math.floor(o/(f.layout.run || 1))+1)*f.layout.rise;};
  let over=0;
  for (let s=.05;s<length;s+=.25) over=Math.max(over,at(s)-top(s));
  // A bank that swells a little above the line of the steps lifts the whole flight by that much; more than that and it is not ours to build.
  if (over>BURIED+.13) return null;
  const lift=Math.max(.015,over+.01);
  for (const f of flights) {f.from+=lift;f.layout.foot+=lift;}
  return {line,length,drop,flights};
}

function stairs(put,sink) {
  const {tile}=put;
  for (const l of tile.walkPlan?.lines ?? []) {
    if (l.path.cls!=='steps' || l.kind!=='walk' || l.crossing || !overlaps(l.path.box,tile.bounds)) continue;
    const m=pointAt(l.points,lengthOf(l.points)/2);
    if (!put.own(m.x,m.z)) continue;
    const plan=layStairs(l.points,(x,z)=>tile.height(x,z));
    if (!plan) continue;
    const [a,b]=[plan.line[0],plan.line.at(-1)],long=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/long,dz=(b[1]-a[1])/long,half=Math.max(.75,Math.min(4,l.half))+.04;
    if (samples(plan.line,1).some(p=>/^(road|building|water|parking)$/.test(tile.surfaceAt(p.x,p.z)))) continue;
    const F=(s,y,o)=>[a[0]+dz*s+dx*o,y,a[1]-dx*s+dz*o],ground=o=>{const p=F(0,0,o);return tile.height(p[0],p[2]);};
    sink.own(`b:steps-${Math.round(m.x*4)},${Math.round(m.z*4)}`,'concrete');
    for (const f of plan.flights) {
      const s0=f.start-f.flat,low=Math.min(ground(s0),ground(f.start))-.3;
      if (f.flat>.05) {
        box(sink.buf('bldgTrim'),F,-half,half,low,f.from,s0,f.start,CONCRETE,[FINISH.concrete,0],'d');
        sink.colliders.push({type:'prism',kind:'stairs',y0:low,y1:f.from,ring:[[-half,s0],[half,s0],[half,f.start],[-half,f.start]].map(([s,o])=>{const p=F(s,0,o);return [p[0],p[2]];})});
      }
      flight(sink,{F,s:0,half,from:f.from,to:ground,start:f.start,layout:f.layout,colour:CONCRETE,rail:false});
    }
    if (plan.drop>.45) rails(sink,F,plan,half);
    sink.own('');
  }
}
/** Two bars on posts, either side, along the line of the nosings; a third pair of hands down the middle of broad steps. */
function rails(sink,F,plan,half) {
  const b=sink.near('bldgTrim',FADE.trim),y0=plan.flights[0].from,y1=plan.flights.at(-1).layout.foot,o0=.12,o1=plan.length-.1,line=o=>y0+(y1-y0)*o/plan.length,n=Math.max(1,Math.round((o1-o0)/1.7));
  for (const s of half>2.3?[-half+.07,0,half-.07]:[-half+.07,half-.07]) {
    // The bars keep a hand's height over the highest tread, which stands above the straight line where the landings are.
    const up=Math.max(0,...plan.flights.map(f=>f.from-line(f.start)))*.5;
    for (let i=0;i<=n;i++) {const o=o0+(o1-o0)*i/n;box(b,F,s-.02,s+.02,line(o)-.25,line(o)+.9+up,o-.02,o+.02,RAIL,METAL,'d');}
    for (const h of [.9,.5]) rod(b,F,s,line(o0)+h+up,o0-.12,line(o1)+h+up,o1+.12,.021,RAIL,METAL);
  }
}

const within=(q,x,z)=>(!q.box || x>=q.box[0] && x<=q.box[2] && z>=q.box[1] && z<=q.box[3]) && insidePolygon(x,z,q);
/** Where the road of a campus or a hospital leaves a street of more than its own neighbourhood: {x,z,nx,nz (towards the street),place}. */
export function gateways(tile) {
  const places=(tile.vectors.zones ?? []).filter(p=>/^(education|medical)$/.test(p.subtype) && p.outer && plain(p.name ?? '').length>5 && !/elementary|preschool|child/i.test(p.name)),out=[];
  if (!places.length) return out;
  for (const node of tile.network?.nodes?.values() ?? []) {
    const street=node.edges.filter(({edge})=>!isMinor(edge) && !edge.bridge && !edge.freeway && !edge.link).sort((a,b)=>b.edge.half-a.edge.half)[0];
    if (!street || !/^(primary|secondary|tertiary|trunk)$/.test(street.edge.cls)) continue;
    for (const {edge,out:away} of node.edges) {
      if (edge===street.edge || edge.name && edge.name===street.edge.name || !/^(service|residential|unclassified|tertiary)$/.test(edge.cls) || edge.service==='driveway' || edge.service==='parking_aisle' || edge.length<35) continue;
      const line=away?edge.points:edge.points.toReversed(),p=pointAt(line,Math.min(edge.length*.6,street.edge.half+9)),deep=pointAt(line,Math.min(edge.length,60)),place=places.find(q=>within(q,deep.x,deep.z));
      if (place) out.push({x:p.x,z:p.z,nx:-p.dx,nz:-p.dz,half:edge.half,place,rank:street.edge.half+hashPoint(...fixedOf(node.x,node.z,tile.origin).map(Math.round),83)/4294967296});
    }
  }
  return out;
}
const KIND='sign.gate';
function nameWalls(put,sink) {
  const {tile}=put,done=[];
  for (const g of gateways(tile).sort((a,b)=>b.rank-a.rank || a.x-b.x || a.z-b.z)) {
    if (done.some(d=>d.place===g.place && Math.hypot(d.x-g.x,d.z-g.z)<170)) continue;
    const yaw=Math.atan2(g.nx,g.nz),side=[-g.nz,g.nx];
    let spot=null;
    for (const k of [1,-1]) for (const back of [0,3,-3]) spot ??= put.settle(KIND,g.x+side[0]*k*(g.half+3.6)+g.nx*back,g.z+side[1]*k*(g.half+3.6)+g.nz*back,side[0]*k,side[1]*k,{yaw,max:7,on:['ground'],step:.55});
    if (!spot) continue;
    done.push(g);
    if (put.reserve(KIND,spot,yaw)) nameWall(put,sink,spot,yaw,g.place);
  }
}
/** A low wall of brick or stone with a pale panel let into its face, and the name on it. */
function nameWall(put,sink,[x,z],yaw,place) {
  const {tile}=put,name=plain(place.name),words=name.split(' '),seed=hashString(String(place.id)),fx=Math.sin(yaw),fz=Math.cos(yaw),F=(s,y,o=0)=>[x+fz*s+fx*o,g+y,z-fx*s+fz*o];
  const g=Math.max(...[-1.9,0,1.9].map(s=>tile.height(x+fz*s,z-fx*s)));
  let rows=[name];
  if (name.length>17 && words.length>1) {let i=1;while (i<words.length-1 && words.slice(0,i+1).join(' ').length<=name.length*.56) i++;rows=[words.slice(0,i).join(' '),words.slice(i).join(' ')];}
  if (rows.some(r=>r.length>30)) return;
  sink.own(`b:gate-${Math.round(x*4)},${Math.round(z*4)}`,'brick');
  const b=sink.buf('bldgTrim'),masonry=[[.23,.085,.06],[.33,.3,.25],[.3,.12,.08]][seed%3],stone=[.56,.54,.49],c=[FINISH.concrete,0],m=[seed%3===1?FINISH.concrete:FINISH.brick,0],ink=BOARDS[seed%BOARDS.length];
  box(b,F,-2.05,2.05,-.6,.16,-.36,.36,stone,c,'d');
  box(b,F,-1.75,1.75,.16,1.42,-.24,.24,masonry,m,'d');
  for (const s of [-1.86,1.86]) {box(b,F,s-.28,s+.28,.16,1.62,-.3,.3,masonry,m,'d');box(b,F,s-.33,s+.33,1.62,1.72,-.35,.35,stone,c,'');}
  box(b,F,-1.58,1.58,1.42,1.52,-.29,.29,stone,c,'');
  for (const k of [1,-1]) {
    const G=(s,y,o=0)=>F(s*k,y,o*k);
    box(b,G,-1.5,1.5,.36,1.28,.235,.265,stone,c,'');
    rows.forEach((r,i)=>lettering(sink,G,0,.82+(rows.length>1?(.5-i)*.4:0)-.13,.26,r,ink,2.8,.285,.07));
  }
  put.colliders.push({type:'prism',kind:'wall',material:'brick',y0:g-.5,y1:g+1.6,ring:[[-2.1,-.32],[2.1,-.32],[2.1,.32],[-2.1,.32]].map(([s,o])=>{const p=F(s,0,o);return [p[0],p[2]];})});
  sink.own('');
}

/** The end of a service road at a big building of the grounds: {x,z,dx,dz (the way it came in),b}. */
export function yardsOf(tile) {
  const v=tile.vectors,places=(v.zones ?? []).filter(p=>/^(education|medical)$/.test(p.subtype) && p.outer),out=[];
  if (!places.length) return out;
  const halls=(v.nearBuildings ?? []).filter(b=>b.outer && b.area>900);
  for (const node of tile.network?.nodes?.values() ?? []) {
    if (node.edges.length!==1) continue;
    const {edge,out:away}=node.edges[0];
    if (edge.cls!=='service' || edge.service==='parking_aisle' || edge.service==='driveway' || edge.length<15) continue;
    const p=pointAt(away?edge.points:edge.points.toReversed(),.5);
    const b=halls.find(b=>overlaps(b.box,[p.x,p.z,p.x,p.z],16));
    if (b && places.some(q=>within(q,p.x,p.z))) out.push({x:p.x,z:p.z,dx:p.dx,dz:p.dz,half:edge.half,b});
  }
  return out;
}
function yards(put) {
  const {tile}=put,on=['ground','hard','gravel','dirt','parking'];
  for (const y of yardsOf(tile)) {
    const dice=hashPoint(...fixedOf(y.x,y.z,tile.origin).map(Math.round),89),sx=-y.dz,sz=y.dx,near=[];
    // The pen for the bins to one side of the road's end, open to it; what feeds the hall with current to the other.
    for (const [kind,k,first] of [['flats.pen',dice&1?1:-1,2.4],['utility.transformer',dice&1?-1:1,1.6]]) {
      let set=null;
      for (const side of [k,-k]) for (const along of [2.5,5.5,9,-1.5]) {
        const x=y.x+y.dx*along+sx*side*(y.half+first),z=y.z+y.dz*along+sz*side*(y.half+first),yaw=Math.atan2(-sx*side,-sz*side);
        if (set || near.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.5)) continue;
        for (let o=0;o<=3 && !set;o+=.5) {const q=[x+sx*side*o,z+sz*side*o];if (put.fits(kind,...q,yaw,{on,step:.45})) set={at:q,yaw};}
      }
      if (!set) continue;
      near.push(set.at);
      put.place(kind,set.at,set.yaw,kind==='flats.pen'?{variant:dice%3}:{},0);
      if (!put.own(...set.at)) continue;
      const [hu,hv,tall]=kind==='flats.pen'?[1.9,1.6,1.8]:[.75,.6,1.3],c=Math.cos(set.yaw),s=Math.sin(set.yaw),g=tile.height(...set.at);
      put.colliders.push({type:'prism',kind,y0:g-.3,y1:g+tall,ring:[[-hu,-hv],[hu,-hv],[hu,hv],[-hu,hv]].map(([a,q])=>[set.at[0]+a*c+q*s,set.at[1]-a*s+q*c]),instance:{kind}});
    }
  }
}

export function campusGrounds(put,sink) {
  if (!put.tile.vectors.zones?.length && !put.tile.vectors.paths?.some(p=>p.cls==='steps')) return;
  stairs(put,sink);nameWalls(put,sink);yards(put);
}
