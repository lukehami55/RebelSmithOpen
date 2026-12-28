// Venues: a playing field with stands about it. Map data only, so that every tile that sees a stand says the same of it: which field it
// looks at, which outlines are its stands, and which tile builds the whole. What the stands look like, the survey says (read.js).
import {area,centroid,edgeDistance,inside} from '../buildings/poly.js';

const FIELD=/^(american_football|soccer|baseball|softball|rugby|lacrosse|track|athletics|field_hockey|football|multi|rodeo|equestrian|)$/;
const HOUSE=/^(house|detached|residential|apartments|garage|garages|shed|roof|hotel|parking|retail|commercial|church|hospital|industrial|warehouse)$/;
const REACH=46,OUT=152,ROOM=42;
const size=r=>Math.abs(area(r));
/** Nearest the two outlines come to each other, 0 where they overlap. */
const gap=(a,b)=>a.some(q=>inside(...q,b)) || b.some(q=>inside(...q,a))?0:Math.min(...a.map(q=>edgeDistance(...q,b)),...b.map(q=>edgeDistance(...q,a)));
const boxOf=r=>r.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const meet=(a,b,d)=>a[0]<b[2]+d && a[2]>b[0]-d && a[1]<b[3]+d && a[3]>b[1]-d;
/** Share of an outline that lies on another. */
const share=(a,b)=>{
  const [w,n,e,s]=boxOf(a);
  let all=0,on=0;
  for (let j=0;j<14;j++) for (let i=0;i<14;i++) {const x=w+(e-w)*(i+.5)/14,z=n+(s-n)*(j+.5)/14;if (inside(x,z,a)) {all++;if (inside(x,z,b)) on++;}}
  return all?on/all:0;
};
const cache=new WeakMap();

/** [{id,sport,field (ring),box (what the survey is asked for),stands:[{id,outer,box,high}],stale:Set,own}] */
export function venuesOf(tile) {
  if (!cache.has(tile.vectors)) cache.set(tile.vectors,find(tile));
  return cache.get(tile.vectors);
}
/** What stands on the map under these ids is the venue's to build, or gone. */
export const venueClaims=tile=>new Set(venuesOf(tile).flatMap(v=>[...v.stands.map(b=>b.id),...v.stale]));

/** The strip of ground in front of a stand that has no field: along its long side, on the side where the races are. */
function before(b,mid,built,v) {
  const goal=[...built.filter(o=>o!==b && o.stand && o.area>600).map(o=>centroid(o.outer)),...(v.places ?? []).filter(p=>/race_?track|speedway|motorsport|rodeo/.test(p.category)).map(p=>[p.x,p.z]),...(v.pitches ?? []).filter(p=>/racing|motor|karting|speedway/.test(p.sport ?? '')).map(p=>centroid(p.outer))]
    .map(q=>({q,d:Math.hypot(q[0]-mid[0],q[1]-mid[1])})).filter(o=>o.d>45 && o.d<420).sort((x,y)=>x.d-y.d)[0]?.q;
  if (!goal) return null;
  let ux=1,uz=0,most=0;
  b.outer.forEach((p,i)=>{const q=b.outer[(i+1)%b.outer.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if (l>most) {most=l;ux=(q[0]-p[0])/l;uz=(q[1]-p[1])/l;}});
  const u=b.outer.map(q=>(q[0]-mid[0])*ux+(q[1]-mid[1])*uz),w=b.outer.map(q=>(q[1]-mid[1])*ux-(q[0]-mid[0])*uz),su=Math.max(...u)-Math.min(...u),sw=Math.max(...w)-Math.min(...w);
  // A stand is long and no deeper than its rows; a hall is not.
  if (su<sw*1.8 || sw>55) return null;
  const side=(goal[1]-mid[1])*ux-(goal[0]-mid[0])*uz>0?1:-1,from=side>0?Math.max(...w)+2:Math.min(...w)-2,at=(a,c)=>[mid[0]+ux*a-uz*c,mid[1]+uz*a+ux*c],lo=Math.min(...u),hi=Math.max(...u);
  const outer=[at(lo,from),at(hi,from),at(hi,from+side*34),at(lo,from+side*34)];
  return {p:{id:`s${b.id}`,outer,box:boxOf(outer),sport:'racing',name:''},mid:centroid(outer),size:size(outer),ground:null,open:true};
}

function find(tile) {
  const v=tile.vectors,all=v.stands ?? [],built=all.filter(b=>!HOUSE.test(b.kind)),out=[];
  if (!all.length) return out;
  const grounds=(v.grounds ?? []).filter(g=>g.kind==='stadium' && size(g.outer)<2e5);
  const pitches=(v.pitches ?? []).filter(p=>!p.covered && FIELD.test(p.sport ?? '') && size(p.outer)>2600 && size(p.outer)<40000).map(p=>({p,mid:centroid(p.outer),size:size(p.outer)})).sort((a,b)=>b.size-a.size || (a.p.id<b.p.id?-1:1));
  // One field to a place: a diamond inside its park, a pitch inside its running track.
  const fields=[];
  for (const f of pitches) if (!fields.some(q=>inside(...f.mid,q.p.outer) || inside(...q.mid,f.p.outer))) fields.push(f);
  // A ground that is one small open arena (rodeo, bull ring) with nothing mapped in it is its own field.
  // One that bears the name of a park with its field on the map is a part of that park.
  const twin=g=>g.name && grounds.some(o=>o!==g && o.name===g.name && pitches.some(f=>inside(...f.mid,o.outer)));
  for (const g of grounds) if (!twin(g) && size(g.outer)>2600 && size(g.outer)<16000 && !fields.some(f=>inside(...f.mid,g.outer) || inside(...centroid(g.outer),f.p.outer) && size(f.p.outer)<30000) && !built.some(b=>inside(...centroid(b.outer),g.outer))) {
    const p={id:g.id ?? `g${Math.round(size(g.outer))}`,outer:g.outer,box:boxOf(g.outer),sport:'rodeo',name:g.name};
    fields.push({p,mid:centroid(g.outer),size:size(g.outer),arena:true});
  }
  for (const f of fields) f.ground=grounds.filter(g=>inside(...f.mid,g.outer)).sort((a,b)=>size(a.outer)-size(b.outer))[0];
  // A running track keeps the seats away from the field; without one, and off the ground, what stands farther out is a neighbour.
  for (const f of fields) f.ring=(v.pitches ?? []).some(p=>/track|running|athletics/.test(p.sport ?? '') && inside(...f.mid,p.outer) || p===f.p && /track|athletics/.test(p.sport ?? ''));
  const of=new Map(fields.map(f=>[f,[]]));
  for (const b of all) {
    const s=size(b.outer),mid=centroid(b.outer),house=HOUSE.test(b.kind);
    // Some great bowls are mapped as shops or offices: only one that holds a field several times over is meant.
    if (house && s<12000) continue;
    let best=null;
    for (const f of fields) {
      if (!meet(b.box,f.p.box,REACH) || s<f.size*1.15 && share(b.outer,f.p.outer)>.5) continue;
      const g=gap(b.outer,f.p.outer),holds=g===0 && inside(...f.mid,b.outer);
      // An outline about a whole field is its bowl, whatever the map calls it.
      const bowl=holds && s>(house?f.size*2.2:5000) && share(f.p.outer,b.outer)>.85;
      if (g>(f.ring || f.ground && inside(...mid,f.ground.outer)?REACH:24) || house && !bowl || !b.stand && !bowl && !(b.plain && f.ground && s>250 && (share(b.outer,f.ground.outer)>.5 || f.arena && s>900))) continue;
      const rank=holds?-f.size:g;
      if (!best || rank<best.rank) best={f,rank};
    }
    if (best) of.get(best.f).push(best.rank<0 || best.f.arena && s>900?{...b,stand:true}:b);
    // Stands along a race track: they look across it, at the stand over there or at what the map calls the track.
    else if (b.stand && !house && s>600) {const f=before(b,mid,built,v);if (f) of.set(f,[b]);}
  }
  const [w,n,e,s]=tile.bounds;
  for (const [f,stands] of of) {
    if (!stands.some(b=>b.stand && size(b.outer)>200)) continue;
    // An outline round the whole ground whose stands are mapped too says nothing more.
    const list=stands.filter(b=>!(inside(...f.mid,b.outer) && stands.filter(q=>q!==b && inside(...centroid(q.outer),b.outer)).reduce((t,q)=>t+size(q.outer),0)>size(b.outer)*.25));
    // Beside a big bowl stand its ramps.
    const box=boxOf([...f.p.outer,...list.flatMap(b=>b.outer)]),lim=boxOf(f.p.outer),room=list.some(b=>size(b.outer)>18000)?32:6;
    out.push({id:f.p.id,sport:f.p.sport ?? '',name:f.ground?.name || f.p.name || '',open:Boolean(f.open),field:f.p.outer,mid:f.mid,ground:f.ground?.outer ?? null,
      box:box.map((q,i)=>i<2?Math.max(Math.min(q-room,lim[i]-ROOM),lim[i]-OUT):Math.min(Math.max(q+room,lim[i]+ROOM),lim[i]+OUT)),stands:list,others:all.filter(b=>!stands.includes(b) && !stands.some(q=>q.id===b.id) && meet(b.box,box,room)),
      stale:new Set([...stands.filter(b=>!list.includes(b)).map(b=>b.id),...(f.open?[]:v.stands ?? []).filter(b=>meet(b.box,lim,0) && size(b.outer)<f.size*1.15 && share(b.outer,f.p.outer)>.5).map(b=>b.id)]),
      // What a stand beside a track looks at is found from what a tile sees, so the tile that has the building builds it.
      own:f.open && v.buildings?v.buildings.some(b=>b.id===stands[0].id):f.mid[0]>=w && f.mid[0]<e && f.mid[1]>=n && f.mid[1]<s});
  }
  return out;
}
/** Where the laser survey is to be read whole, however far past the tile (data/lidar/venue.js). */
export const venueAsks=tile=>venuesOf(tile).filter(v=>v.own).map(v=>({id:v.id,box:v.box}));
