// Skyways: enclosed walks between buildings, over streets. Read from the map in two forms, a walk drawn as a bridge
// whose ends run into buildings, or a narrow outline drawn across a street from wall to wall; planned once from the map
// alone (every tile that sees one decides the same), built as a glazed box on a deck, with a truss when it spans far.
import {lengthOf,samples,slice,tidy} from '../../core/line.js';
import {inside,edgeDistance,orientedBox} from './poly.js';
import {box,polygon} from './mesh.js';
import {strut} from '../landmarks/shapes.js';
import {facadeQuad} from './flat.js';
import {FINISH,rgb,scale} from './style.js';
import {fitEnds,massesNear,roofRoom} from './skyway-ends.js';

const FOOT=/^(footway|path|pedestrian|corridor|steps|cycleway)$/,NAMED=/sky ?(way|walk|bridge|link)|pedway|walkway|connector|bridge|crosswalk/i;
const REACH=3,LEAST=4,MOST=130,STOREY=4.2;
export const SKY={floor:5.4,clear:4.9,glass:2.55,deck:.55,roof:.45,width:4.2};

const solid=b=>b.outer && b.solid!==false && b.area>140;
/** The outline a point lies in or close against: {b, d} (d negative inside), or null. */
const CELL=32,bins=new WeakMap();
/** Outlines near a point, from a grid kept per list. */
function near(built,x,z) {
  let g=bins.get(built);
  if (!g) {
    bins.set(built,g=new Map());
    for (const b of built) {
      if (!b.box) continue;
      for (let j=Math.floor((b.box[1]-REACH)/CELL);j<=Math.floor((b.box[3]+REACH)/CELL);j++) for (let i=Math.floor((b.box[0]-REACH)/CELL);i<=Math.floor((b.box[2]+REACH)/CELL);i++) {
        const k=i*65536+j;
        if (!g.has(k)) g.set(k,[]);
        g.get(k).push(b);
      }
    }
  }
  return g.get(Math.floor(x/CELL)*65536+Math.floor(z/CELL)) ?? [];
}
function wallAt(built,x,z,reach=REACH,skip=null) {
  let best=null;
  for (const b of near(built,x,z)) {
    if (skip?.(b)) continue;
    if (x<b.box[0]-reach || x>b.box[2]+reach || z<b.box[1]-reach || z>b.box[3]+reach || !solid(b)) continue;
    const d=inside(x,z,b.outer)?-edgeDistance(x,z,b.outer):edgeDistance(x,z,b.outer);
    if (d<reach && (!best || d<best.d)) best={b,d};
  }
  return best;
}

/** A walk is a skyway where it leaves one building above the street and enters another: its open stretch, or null. */
export function skywayOfPath(p,built) {
  if (!FOOT.test(p.cls) || !(p.bridge || (p.indoor || p.covered) && p.level>0) || p.level<0 || p.crosswalk) return null;
  const L=lengthOf(p.points);
  if (L<LEAST) return null;
  const list=samples(p.points,1),at=list.map(q=>wallAt(built,q.x,q.z,1.2)),inner=at.map(w=>w && w.d<.4);
  const first=inner.indexOf(true),last=inner.lastIndexOf(true);
  // Both ends in buildings, the open run between them.
  if (first<0 || first===last) return null;
  let a=first,b=last;
  while (a<last && inner[a+1]) a++;
  while (b>a && inner[b-1]) b--;
  if (b<=a) return null;
  const s0=list[a].s,s1=list[b].s,from=at[a].b,to=at[b].b,open=s1-s0;
  if (open<2.5 || open>MOST || from===to && !NAMED.test(p.name ?? '')) return null;
  // What lies outside the run must lie inside: a walk that comes down to the street is a footbridge.
  if (list.some((q,i)=>(i<a || i>b) && !inner[i] && (at[i]?.d ?? 9)>2)) return null;
  return {s0,s1,from:from.id,to:to.id};
}

/** A narrow outline drawn across a street from one building to another: its centre line, or null. */
export function skywayOfOutline(b,built,roads,walks=[]) {
  if (b.part || b.area<16 || b.area>1600 || /^(roof|canopy|carport|parking|garage)$/.test(b.kind)) return null;
  const o=orientedBox(b.outer);
  if (o.d<2.2 || o.d>10 || o.w<7 || o.w/o.d<1.5 || b.area<o.w*o.d*.72) return null;
  const c=Math.cos(o.angle),s=Math.sin(o.angle),end=k=>[o.cx+c*k*(o.w/2+.8),o.cz+s*k*(o.w/2+.8)];
  const self=q=>q.id===b.id || !q.outer || q.box[0]>=b.box[0]-.01 && q.box[2]<=b.box[2]+.01 && q.box[1]>=b.box[1]-.01 && q.box[3]<=b.box[3]+.01;
  const ends=[-1,1].map(k=>wallAt(built,...end(k),1.6,self));
  if (!ends[0] || !ends[1] || ends[0].b===ends[1].b && o.w<30) return null;
  // A street passes under it, across.
  let under=false;
  for (const r of roads) {
    if (r.bridge || r.level>0 || r.service==='driveway' || r.box[0]>b.box[2] || r.box[2]<b.box[0] || r.box[1]>b.box[3] || r.box[3]<b.box[1]) continue;
    for (const q of samples(r.points,1)) {
      if (!inside(q.x,q.z,b.outer)) continue;
      const u=(q.x-o.cx)*c+(q.z-o.cz)*s;
      if (Math.abs(u)<o.w/2-1.5) {under=true;break;}
    }
    if (under) break;
  }
  // Or a walk, right through from one long side to the other: the link between two halls of a campus or a hospital.
  for (const p of under || b.height>0 && b.height<5?[]:walks) {
    if (p.bridge || p.tunnel || p.indoor || p.level>0 || p.box && (p.box[0]>b.box[2] || p.box[2]<b.box[0] || p.box[1]>b.box[3] || p.box[3]<b.box[1])) continue;
    let on=false,left=false,right=false;
    for (const q of samples(p.points,1)) {
      const u=(q.x-o.cx)*c+(q.z-o.cz)*s,v=(q.z-o.cz)*c-(q.x-o.cx)*s;
      if (Math.abs(u)>o.w/2-1 || Math.abs(v)>o.d/2+3) continue;
      if (v<-o.d/2) left=true;else if (v>o.d/2) right=true;else on=true;
    }
    if (on && left && right) {under=true;break;}
  }
  if (!under) return null;
  return {points:[end(-1),end(1)],width:o.d,from:ends[0].b.id,to:ends[1].b.id};
}

/**
 * Every skyway the tile can see: [{id, points, width, level, top (map height or 0), from, to}]. Paths found are marked
 * `skyway` so the bridge planner leaves them; outlines found are taken out of the buildings.
 */
export function planSkyways(tile) {
  if (tile.skyways) return tile.skyways;
  const v=tile.vectors,built=v.built?.length?v.built:[...(v.nearBuildings ?? v.buildings)],out=[],seen=new Set();
  for (const p of v.paths ?? []) {
    const q=skywayOfPath(p,built);
    if (!q) continue;
    p.skyway=true;
    const pts=tidy(slice(p.points,Math.max(0,q.s0-.9),Math.min(lengthOf(p.points),q.s1+.9)),.35);
    out.push({id:`sky:${p.id}`,points:pts,width:p.width>1.5 && p.width<9?p.width+1.2:SKY.width,level:p.level || 1,top:0,from:q.from,to:q.to});
  }
  const taken=new Set();
  for (const list of [v.buildings,v.nearBuildings ?? []]) for (const b of list) {
    if (seen.has(b.id) || (b.minHeight ?? 0)>12) continue;
    seen.add(b.id);
    const q=skywayOfOutline(b,built,v.roads ?? [],v.paths ?? []);
    if (!q) continue;
    taken.add(b.id);
    // The same skyway drawn as a walk too.
    const mid=[(q.points[0][0]+q.points[1][0])/2,(q.points[0][1]+q.points[1][1])/2];
    const twin=out.findIndex(s=>s.points.some((p,i)=>i && segment(mid,s.points[i-1],p)<q.width));
    const rec={id:`sky:${b.id}`,points:q.points,width:q.width,level:twin>=0?out[twin].level:1,top:b.height>5 && b.height<40?b.height:0,low:b.minHeight>3?b.minHeight:0,from:q.from,to:q.to,lidar:b.id};
    if (twin>=0) out.splice(twin,1,rec);else out.push(rec);
  }
  for (const key of ['buildings','nearBuildings']) if (v[key] && taken.size) v[key]=v[key].filter(b=>!taken.has(b.id));
  // Streets far off know it is no wall.
  for (const b of v.built ?? []) if (taken.has(b.id) || b.area<1600 && b.area>16 && skywayOfOutline(b,built,v.roads ?? [],v.paths ?? [])) b.solid=false;
  tile.skyways=out;
  return out;
}
const segment=([x,z],a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};

/** Heights of one skyway: floor (deck top) and roof, from the survey over it, the map, or the level it is drawn at. */
export function heightsOf(s,tile) {
  const g=samples(s.points,2).map(q=>tile.height(q.x,q.z)),lo=Math.min(...g),hi=Math.max(...g),ends=[tile.height(...s.points[0]),tile.height(...s.points.at(-1))];
  const seen=s.lidar && tile.lidar?.roofs?.[s.lidar];
  let floor;
  if (seen?.confidence>.35 && seen.ridge>5) floor=seen.ground+seen.ridge-SKY.roof-SKY.glass-.55;
  else if (s.low) floor=lo+s.low+SKY.deck;
  else if (s.top) floor=lo+s.top-SKY.roof-SKY.glass-.55;
  else floor=Math.max(...ends)+SKY.floor+Math.max(0,s.level-2)*STOREY;
  // Never lower than a truck clears, wherever the street under it is.
  floor=Math.max(floor,hi+SKY.clear+SKY.deck);
  return {floor,roof:floor+SKY.glass+.55+SKY.roof,ground:lo,least:hi+SKY.clear+SKY.deck};
}

const GLASS=rgb('#5b6b72'),FRAME=rgb('#3d4144'),DECK=rgb('#9c978d'),TRUSS=rgb('#6e7478'),METAL=[FINISH.metal,0],CONCRETE=[FINISH.concrete,0];
/** A skyway as built: its line carried into the walls it joins, deck and roof heights, and where the walls are. */
const placed=new WeakMap();
export function placeSkyway(k,tile,plan) {
  let m=placed.get(tile);
  if (!m) placed.set(tile,m=new Map());
  if (!m.has(k)) m.set(k,placeOnce(k,tile,plan));
  return m.get(k);
}
function placeOnce(k,tile,plan) {
  let {floor,least}=heightsOf(k,tile);
  const xs=k.points.map(p=>p[0]),zs=k.points.map(p=>p[1]),box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  const fit=fitEnds(k.points,k.width/2,floor,massesNear(plan,tile,box)),room=roofRoom(fit.ends);
  // Under the lower roof it joins, never under what a truck clears.
  if (room<Infinity) floor=Math.max(Math.min(floor,room-.3-(SKY.glass+.55+SKY.roof)),least);
  return {points:fit.points,ends:fit.ends,floor,roof:floor+SKY.glass+.55+SKY.roof};
}

/** Where skyways pass and join walls, for signs to keep off: [{a:[x,z], b:[x,z], half, y0, y1}] per straight run. */
const joins=new WeakMap();
export function skywayJoins(tile,plan) {
  if (joins.has(tile)) return joins.get(tile);
  const out=[];
  for (const k of planSkyways(tile)) {
    const {points,floor,roof}=placeSkyway(k,tile,plan);
    for (let i=1;i<points.length;i++) out.push({a:points[i-1],b:points[i],half:k.width/2+.6,y0:floor-SKY.deck-.5,y1:roof+.5});
  }
  joins.set(tile,out);
  return out;
}
/** Stretches of a wall edge (s along it) that a skyway crosses or meets: [[s0,s1,y0,y1]]. */
export function joinsOn(e,list) {
  const out=[];
  for (const j of list) {
    const dx=j.b[0]-j.a[0],dz=j.b[1]-j.a[1],L=Math.hypot(dx,dz);
    if (L<.1) continue;
    let s0=Infinity,s1=-Infinity;
    for (let s=0;s<=e.len+.01;s+=.25) {
      const [x,z]=e.at(s,0),t=((x-j.a[0])*dx+(z-j.a[1])*dz)/L,o=Math.abs((x-j.a[0])*dz-(z-j.a[1])*dx)/L;
      if (t>-1 && t<L+1 && o<j.half) {s0=Math.min(s0,s);s1=Math.max(s1,s);}
    }
    if (s1>=s0) out.push([s0-.3,s1+.3,j.y0,j.y1]);
  }
  return out;
}

/** Builds the skyways whose middle lies in this tile. -> structures for the game */
export function buildSkyways(sink,tile,plan) {
  const [w,n,e,s]=tile.bounds,out=[];
  for (const k of planSkyways(tile)) {
    const [mx,mz]=midpoint(k.points,lengthOf(k.points));
    if (mx<w || mx>=e || mz<n || mz>=s) continue;
    const {points,ends,floor,roof}=placeSkyway(k,tile,plan),L=lengthOf(points);
    const id=`b:${k.id}`,W=k.width/2,long=L>26,first=sink.colliders.length;
    sink.own(id,'glass');
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<.3) continue;
      const rx=(b[0]-a[0])/l,rz=(b[1]-a[1])/l,ext=i<points.length-1?W:0,pre=i>1?W:0;
      // Face frame along the run: s along, o out from the middle, y absolute.
      const F=(t,y,o)=>[a[0]+rx*t-rz*o,y,a[1]+rz*t+rx*o];
      span(sink,F,-pre,l+ext,W,floor,roof,long);
      sink.colliders.push({type:'prism',ring:[[-pre,-W],[l+ext,-W],[l+ext,W],[-pre,W]].map(([t,o])=>{const p=F(t,0,o);return [p[0],p[2]];}),y0:floor-SKY.deck,y1:roof,kind:'building',material:'glass'});
    }
    for (const end of ends) if (end.met) collar(sink,end,W,floor,roof);
    sink.own('');
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    out.push({id,kind:'skyway',name:'',material:'glass',height:roof-floor+SKY.deck,floors:1,centre:[mx,(floor+roof)/2,mz],box:[Math.min(...xs)-W,floor-SKY.deck,Math.min(...zs)-W,Math.max(...xs)+W,roof,Math.max(...zs)+W],
      ring:sink.colliders.slice(first).flatMap(c=>c.ring).slice(0,8),base:floor-SKY.deck,roof,colours:{wall:GLASS,roof:DECK},certain:{wall:.5,roof:.5},windows:new Float32Array([mx,floor+1.4,mz]),
      ends:ends.map(e=>e.met?[...e.at,...e.u]:null)});
  }
  return out;
}
/** The flashing where the walk goes into the wall: a frame round the box, standing a hand off the face. */
function collar(sink,{at,u},W,floor,roof) {
  const T=sink.buf('bldgTrim'),F=(t,y,o)=>[at[0]+u[0]*t-u[1]*o,y,at[1]+u[1]*t+u[0]*o],y0=floor-SKY.deck-.14,y1=roof+.14,o=W+.16,c=scale(FRAME,1.15);
  box(T,F,-.26,.02,y1-.2,y1,-o,o,c,METAL,'r');
  box(T,F,-.26,.02,y0,y0+.2,-o,o,c,METAL,'r');
  for (const k of [-1,1]) box(T,F,-.26,.02,y0+.2,y1-.2,k>0?W-.02:-o,k>0?o:-W+.02,c,METAL,'r');
}
const midpoint=(pts,L)=>{let s=L/2;for (let i=1;i<pts.length;i++) {const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if (s<=l) return [a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l];s-=l;}return pts.at(-1);};

/** One straight run: deck, spandrels, glazing with mullions, fascia and roof; a truss each side on a long span. */
function span(sink,F,t0,t1,W,floor,roof,long) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',190),len=t1-t0,sill=floor+.85,head=sill+SKY.glass-.85,fascia=roof-SKY.roof;
  // Deck under the walk, with its soffit.
  box(T,F,t0,t1,floor-SKY.deck,floor,-W-.08,W+.08,DECK,CONCRETE,'');
  for (const side of [-1,1]) {
    const G=(t,y,o=0)=>F(t0+(side>0?t:len-t),y,side*(W+o));
    // Spandrel, glass and fascia: the glass is a curtain wall of its own, lit inside at night.
    box(T,G,0,len,floor,sill,-.12,0,scale(DECK,1.05),CONCRETE,'bd');
    const e={F:G,len};
    // The opposite bank of glass sits a corridor width behind this one.
    // Store the width in decimetres in the unused per-building seed.
    const base=sill-.94,storey=fascia-base,bays=Math.max(1,Math.round(len/1.6));
    facadeQuad(sink,e,0,len,sill,head,{floorH:storey,bay:1.6,style:9,colour:GLASS,seed:Math.min(255,Math.round(W*20)),base},'all',storey);
    box(T,G,0,len,head,fascia,-.1,.02,FRAME,METAL,'bu');
    for (let i=0;i<=bays;i++) {
      const t=len*i/bays;
      box(N,G,t-.035,t+.035,sill,head,0,.06,FRAME,[FINISH.metal,190],'bud');
    }
    if (long) truss(sink,G,len,floor-SKY.deck,fascia);
  }
  // The facade shades its own interior and lights. Only the roof's metal
  // soffit is exposed from below, at the edge of the overhang.
  const lip=W+.12;
  box(T,F,t0,t1,fascia,roof,-lip,lip,scale(FRAME,1.2),METAL,'u');
  polygon(sink.buf('bldgRoof'),[F(t0,roof,lip),F(t1,roof,lip),F(t1,roof,-lip),F(t0,roof,-lip)],rgb('#8d8b86'),(_,i)=>[i<2?lip:-lip,i===1 || i===2?t1:t0],[3*256+7]);
}
/** Warren truss on the outside of a long span. */
function truss(sink,G,len,y0,y1,o=.09) {
  const T=sink.buf('bldgTrim'),n=Math.max(2,Math.round(len/(y1-y0))),step=len/n;
  for (const y of [y0+.12,y1-.12]) strut(T,G(0,y,o),G(len,y,o),.09,TRUSS,METAL);
  for (let i=0;i<n;i++) strut(T,G(i*step,i%2?y1-.12:y0+.12,o),G((i+1)*step,i%2?y0+.12:y1-.12,o),.07,TRUSS,METAL);
}

/** The same box, from afar. */
export function farSkyways(sink,tile,plan) {
  const [w,n,e,s]=tile.bounds,b=sink.buf('bldgFar','far',false),height=tile.height ?? tile.rawHeight;
  for (const k of planSkyways(tile)) {
    const [mx,mz]=midpoint(k.points,lengthOf(k.points));
    if (mx<w || mx>=e || mz<n || mz>=s) continue;
    const {points,floor,roof}=placeSkyway(k,{...tile,height},plan),W=k.width/2;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],c=points[i],l=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if (l<.3) continue;
      const rx=(c[0]-a[0])/l,rz=(c[1]-a[1])/l,F=(t,y,o)=>[a[0]+rx*t-rz*o,y,a[1]+rz*t+rx*o];
      for (const side of [-1,1]) {
        const p=[F(0,floor-SKY.deck,side*W),F(l,floor-SKY.deck,side*W),F(l,roof,side*W),F(0,roof,side*W)];
        polygon(b,side>0?p:p.reverse(),scale(GLASS,.9),null,[0,0,0,0]);
      }
      polygon(b,[F(0,roof,W),F(l,roof,W),F(l,roof,-W),F(0,roof,-W)],rgb('#8d8b86'),null,[0,0,0,2]);
      polygon(b,[F(0,floor-SKY.deck,-W),F(l,floor-SKY.deck,-W),F(l,floor-SKY.deck,W),F(0,floor-SKY.deck,W)],DECK,null,[0,0,0,0]);
    }
  }
}
