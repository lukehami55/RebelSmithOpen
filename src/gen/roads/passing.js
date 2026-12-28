// Where a two-lane road may not be passed on: the solid yellow of crests, bends and junctions beside the broken line of open stretches.
// MUTCD (11th edition) 3B.03: a driver may pass only while they see, 3.5 ft over the road to 3.5 ft over the road, the distance of table 3B-1
// for the street's speed; else that direction has a solid line. Each direction is judged for itself, along the whole street and
// not the tile: every place looked at is fixed to its own piece of the network, so two tiles that share a street paint it alike.
import {lengthOf,pointAt,walker} from '../../core/line.js';
import {sightDecides} from './marking-rules.js';
const MPH=.44704,FT=.3048,EYE=3.5*FT;
const SIGHT=[[25,450],[30,500],[35,550],[40,600],[45,700],[50,800],[55,900],[60,1000],[65,1100],[70,1200]]; // table 3B-1: mph, feet
export const SPACING=8,GAP=400*FT,MARGIN=10*MPH; // drivers go faster than the sign (the table wants the speed 85 of 100 keep to)
/** Least sight distance for passing, metres, at a street's speed (m/s). */
export function passingSight(speed) {
  let feet=SIGHT[0][1];
  for (const [mph,ft] of SIGHT) if (speed/MPH>mph-2.5) feet=ft;
  return feet*FT;
}

/**
 * Judges both directions along a street. stations: [{s,x,z,y,need,stop}] in order (need: metres of sight asked there; stop: solid whatever is
 * seen). aside: how far from the middle of the road the eye still looks past the inside of a bend. Returns {ahead,back}: per station 1 where that direction may not pass.
 */
export function judge(stations,{aside=12,slack=.15,least=0,gap=GAP}={}) {
  const n=stations.length,out={};
  const hidden=(i,dir)=>{
    const from=stations[i],eye=from.y+EYE;
    let top=-Infinity,end=i;
    for (let j=i+dir;j>=0 && j<n;j+=dir) {
      const q=stations[j],d=Math.abs(q.s-from.s);
      if (d>from.need) break;
      if (q.y===null || from.y===null) {end=j;continue;} // ground not known: only the bend speaks
      // Over the crest: the other car's 3.5 ft against the highest ground so far.
      if ((q.y+EYE+slack-eye)/d<top) return true;
      top=Math.max(top,(q.y-eye)/d);
      end=j;
    }
    // Round the bend: how far the road lies off the straight line of sight.
    const to=stations[end],l=Math.hypot(to.x-from.x,to.z-from.z) || 1,ux=(to.x-from.x)/l,uz=(to.z-from.z)/l;
    for (let j=i+dir;j!==end && j>=0 && j<n;j+=dir) if (Math.abs((stations[j].x-from.x)*uz-(stations[j].z-from.z)*ux)>aside) return true;
    return false;
  };
  for (const [name,dir] of [['ahead',1],['back',-1]]) {
    const on=stations.map((q,i)=>q.stop?.[name] || hidden(i,dir)?1:0);
    runs(on,0,(a,b)=>{if (a>0 && b<n && stations[b].s-stations[a-1].s<gap) on.fill(1,a,b);});
    // A short zone begins sooner.
    if (least) runs(on,1,(a,b)=>{
      if (dir>0) while (a>0 && stations[b-1].s-stations[a-1].s<least) on[--a]=1;
      else while (b<n && stations[b].s-stations[a].s<least) on[b++]=1;
    });
    out[name]=on;
  }
  return out;
}
/** Calls each(a,b) for every stretch [a,b) of equal value; found before any is changed. */
function runs(list,value,each) {
  const found=[];
  for (let i=0;i<list.length;) {
    let j=i;
    while (j<list.length && list[j]===list[i]) j++;
    if (list[i]===value) found.push([i,j]);
    i=j;
  }
  for (const [a,b] of found) each(a,b);
}

const MINOR=/^(service|unknown|track)$/,ROAD=/^(trunk|primary|secondary|tertiary|unclassified|residential)$/;
// How far past a window its lines are decided: the longest look, and a gap that may be closed.
const REACH=500;
const outward=(edge,end)=>{ // the way a piece leaves one of its ends, over its first metres
  const p=end==='a'?edge.points:edge.points.toReversed();
  let i=1;
  while (i<p.length-1 && Math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1])<9) i++;
  const l=Math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]) || 1;
  return [(p[i][0]-p[0][0])/l,(p[i][1]-p[0][1])/l];
};
/** The piece the road goes straight on by, past one end: {edge,end (where it is entered)} or null. */
function onward(edge,end) {
  const me=outward(edge,end);
  let best=null;
  for (const {edge:o,out} of edge[end].edges) {
    if (o===edge || MINOR.test(o.cls) || o.link || o.oneway) continue;
    const u=outward(o,out?'a':'b'),dot=u[0]*me[0]+u[1]*me[1]-(o.cls===edge.cls?.2:0)-(o.name && o.name===edge.name?.2:0);
    if (dot<-.8 && (!best || dot<best.dot)) best={edge:o,end:out?'a':'b',dot};
  }
  return best;
}
const next=(edge,end)=>{const on=onward(edge,end),back=on && onward(on.edge,on.end);return back?.edge===edge?on:null;};

/** Distances along a road at which a track crosses it. A road may run beside its railway for miles: pieces of it far from a rail are passed over whole. */
function crossed(road,rail,step=24) {
  const out=[];
  for (let i=1,s=0;i<road.length;i+=step) {
    const end=Math.min(road.length-1,i+step-1);
    let w=Infinity,n=Infinity,e=-Infinity,z=-Infinity,own=0;
    for (let k=i-1;k<=end;k++) {
      const [x,y]=road[k];
      w=Math.min(w,x);e=Math.max(e,x);n=Math.min(n,y);z=Math.max(z,y);
      if (k>=i) own+=Math.hypot(x-road[k-1][0],y-road[k-1][1]);
    }
    for (let j=1;j<rail.length;j++) {
      const [ax,az]=rail[j-1],[bx,bz]=rail[j],vx=bx-ax,vz=bz-az;
      if (Math.max(ax,bx)<w || Math.min(ax,bx)>e || Math.max(az,bz)<n || Math.min(az,bz)>z) continue;
      for (let k=i,at=s;k<=end;k++) {
        const [px,pz]=road[k-1],rx=road[k][0]-px,rz=road[k][1]-pz,den=rx*vz-rz*vx,l=Math.hypot(rx,rz);
        const u=((ax-px)*vz-(az-pz)*vx)/den,v=((ax-px)*rz-(az-pz)*rx)/den;
        if (Math.abs(den)>1e-9 && u>=0 && u<=1 && v>=0 && v<=1) out.push(at+u*l);
        at+=l;
      }
    }
    s+=own;
  }
  return out;
}

const JUNCTION=500*FT,LEAST=500*FT;
/**
 * Says of every road in a window whose broken line rests on nothing but its kind where each direction may not pass:
 * edge.passing={ahead,back}, stretches [from,to] in metres along it. height(x,z): the ground, past the window too (null: unknown).
 * Beside sight: solid 500 ft before a stop at a greater road and before a track; and both ways about a crossing with a road of the collectors or above.
 */
export function planPassing(network,{height,rails=[],box}) {
  const inside=e=>!box || e.box[0]<box[2] && e.box[2]>box[0] && e.box[1]<box[3] && e.box[3]>box[1],done=new Set();
  const wide=box?.map((v,i)=>i<2?v-REACH:v+REACH),matters=p=>!box || p.x>wide[0] && p.x<wide[2] && p.z>wide[1] && p.z<wide[3];
  for (const first of network.edges) {
    if (done.has(first) || !inside(first) || !sightDecides(first)) continue;
    // The street through this piece, both ways, as far as anything there can tell on a piece in the window.
    const run=[{edge:first,flip:false}],seen=new Set([first]);
    for (const way of ['b','a']) for (let on=next(first,way),past=0;on && !seen.has(on.edge) && past<REACH;) {
      seen.add(on.edge);
      const piece={edge:on.edge,flip:way==='b'?on.end==='b':on.end==='a'};
      if (way==='b') run.push(piece);else run.unshift(piece);
      past=inside(on.edge)?0:past+on.edge.length;
      on=next(on.edge,on.end==='a'?'b':'a');
    }
    const stations=[],marks=[];
    let s=0;
    for (const [i,{edge,flip}] of run.entries()) {
      // Stations are the piece's own, wherever the street was entered: every tile looks from the same places.
      const n=Math.max(1,Math.round(edge.length/SPACING)),open=sightDecides(edge),need=passingSight((edge.speed || 24.6)+MARGIN);
      const y=edge.bridge?[height(...edge.points[0]),height(...edge.points.at(-1))]:null;
      const own=[],walk=walker(edge.points);
      for (let k=0;k<n;k++) {
        const at=(k+.5)/n*edge.length,p=walk(at),t=at/edge.length;
        if (!matters(p)) continue;
        own.push({s:s+(flip?edge.length-at:at),x:p.x,z:p.z,y:y?y[0]===null || y[1]===null?null:y[0]*(1-t)+y[1]*t:height(p.x,p.z),need,edge,at,open,flip});
      }
      stations.push(...(flip?own.reverse():own));
      if (!edge.bridge) for (const r of rails) if (!r.bridge && r.box[0]<edge.box[2] && r.box[2]>edge.box[0] && r.box[1]<edge.box[3] && r.box[3]>edge.box[1])
        for (const at of crossed(edge.points,r.points)) marks.push({s:s+(flip?edge.length-at:at),before:JUNCTION});
      s+=edge.length;
      const node=edge[flip?'a':'b'],after=run[i+1]?.edge,sides=node.edges.filter(q=>q.edge!==edge && q.edge!==after && !MINOR.test(q.edge.cls)).map(q=>q.edge.rank);
      if (sides.length) marks.push({s,both:Math.max(...sides)>=5?JUNCTION:0,before:!after || Math.max(...sides)>Math.min(edge.rank,after.rank)?JUNCTION:0});
      if (i===0) {
        const start=edge[flip?'b':'a'],met=start.edges.filter(q=>q.edge!==edge && !MINOR.test(q.edge.cls)).map(q=>q.edge.rank);
        if (met.length) marks.push({s:0,both:Math.max(...met)>=5?JUNCTION:0,before:JUNCTION});
      }
    }
    for (const q of stations) {
      const near=marks.filter(m=>Math.abs(m.s-q.s)<Math.max(m.both ?? 0,m.before));
      if (!q.open) q.stop={ahead:true,back:true};
      else if (near.length) q.stop={ahead:near.some(m=>Math.abs(m.s-q.s)<m.both || m.s>=q.s && m.s-q.s<m.before),back:near.some(m=>Math.abs(m.s-q.s)<m.both || m.s<=q.s && q.s-m.s<m.before)};
    }
    const {ahead,back}=judge(stations,{least:LEAST});
    for (const {edge,flip} of run) {
      done.add(edge);
      if (!inside(edge) || !sightDecides(edge)) continue;
      const own=stations.map((q,i)=>({q,i})).filter(({q})=>q.edge===edge).sort((p,q)=>p.q.at-q.q.at),half=edge.length/Math.max(1,Math.round(edge.length/SPACING))/2;
      const stretches=on=>{
        const out=[];
        for (const {q,i} of own) if (on[i]) {if (out.length && out.at(-1)[1]>q.at-half-.01) out.at(-1)[1]=q.at+half;else out.push([q.at-half,q.at+half]);}
        if (out.length && out.at(-1)[1]>edge.length-.01) out.at(-1)[1]=edge.length;
        return out;
      };
      edge.passing=flip?{ahead:stretches(back),back:stretches(ahead)}:{ahead:stretches(ahead),back:stretches(back)};
    }
  }
}

/** Places along the open roads of a window whose ground decides its lines, past its edges: [x,z] every 100 m. */
export function sightPlaces(roads,box,thin=()=>true) {
  const may=r=>ROAD.test(r.cls) && !r.oneway && !r.link,wide=box.map((v,i)=>i<2?v-REACH:v+REACH),at=new Map(),out=[];
  const within=([x,z],b)=>x>b[0] && x<b[2] && z>b[1] && z<b[3];
  const queue=roads.filter(r=>may(r) && r.cls!=='residential' && r.box[0]<box[2] && r.box[2]>box[0] && r.box[1]<box[3] && r.box[3]>box[1] && thin(r)),seen=new Set(queue);
  if (!queue.length) return out;
  for (const r of roads) if (may(r)) for (const j of r.joints ?? []) {if (!at.has(j.key)) at.set(j.key,[]);at.get(j.key).push(r);}
  while (queue.length) {
    const r=queue.pop(),l=lengthOf(r.points);
    for (let s=0;s<=l+99;s+=100) {const p=pointAt(r.points,Math.min(l,s));if (within([p.x,p.z],wide)) out.push([p.x,p.z]);}
    for (const j of r.joints ?? []) if (within(r.points[j.i],wide)) for (const o of at.get(j.key) ?? []) if (!seen.has(o) && (o.cls===r.cls || o.name && o.name===r.name)) {seen.add(o);queue.push(o);}
  }
  return out;
}
