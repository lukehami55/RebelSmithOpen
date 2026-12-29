// Plan: observations to recipes. Pure data in, pure data out; nothing needs heights.
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,boxesOverlap,cut,grow,insideRing,insideShape,join,lineDistance,makeFrame,meet,rectFrame,segmentDistance} from './geometry.js';
import {patch} from './evidence.js';
import {oncePerPicture} from '../ground/pixels.js';
import {planCourt} from './plan-court.js';
import {fitDiamondFixtures} from './fixtures.js';
import {planDiamond} from './plan-diamond.js';
import {planField} from './plan-field.js';
import {paintZones,schoolGround} from './school-ground.js';
import {readBowls,readPump} from './read-skate.js';
import {readPlaza} from './plaza.js';
import {withBowls,withPump} from './skate.js';
import {planSkate,planTrack} from './plan-ground.js';
import {planDogPark,planMinor,planSplash} from './plan-minor.js';
import {planGolf} from '../golf/plan.js';
import {planRanges} from '../ranges/plan.js';
import {onNetLine} from '../ranges/read.js';
import {planDisc} from '../golf/disc.js';
import {planPlayground} from './plan-playground.js';
import {planPool,planPoolDeck} from './plan-pool.js';
import {nearRink,planRink,roofed} from './rink.js';
import {buildRink,rinkSolids} from './rink-build.js';
import {openGates} from './gates.js';
import {halfOf} from '../streetscape/walks.js';
import {planPromenade} from './promenade.js';
import {planDocks,planParks} from './plan-park.js';
import {runFence} from './fence.js';
import {venuesOf} from '../venues/find.js';

/** Was the ground mapped with its warning track? Then the picture shows soil and not grass just inside the line. */
function bareRim(tile,ring) {
  const c=[0,0,0];let bare=0,all=0;
  for (const g of grow({outer:ring,holes:[]},-2)) g.outer.forEach(([x,z],i)=>{const [a,b]=g.outer[(i+1)%g.outer.length],n=Math.ceil(Math.hypot(a-x,b-z)/4);for (let k=0;k<n;k++) if (tile.imagery?.color(x+(a-x)*k/n,z+(b-z)*k/n,c)) {all++;if (c[0]>=c[1]*.98) bare++;}});
  return all>20 && bare>all*.5;
}
/**
 * The dirt of these shapes as the picture has it, a finish, or null where it shows too little: lawn, lines, shade and the shapes' own edges are left out.
 * mixed: this share is taken for something else, the least red first; a track is a narrow band with grey seats and walls against it.
 */
function soilSeen(tile,name,shapes,least,mixed=0) {
  const inner=shapes.flatMap(g=>grow(g,-1));
  if (!tile.imagery || !inner.length) return null;
  const boxes=inner.map(g=>boundsOf(g.outer)),box=boxes.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
  return oncePerPicture(tile.imagery,`soil ${name}`,box,()=>{
    const got=[];let all=0;
    inner.forEach((g,i)=>{const [w,n,e,s]=boxes[i];for (let z=Math.ceil(n);z<s;z++) for (let x=Math.ceil(w);x<e;x++) if (insideShape(x,z,g)) {all++;const c=tile.imagery.color(x,z);if (c && c[0]>c[1]*1.03 && c[1]>c[2]) got.push([c[0],c[1],c[2],c[0]*.21+c[1]*.72+c[2]*.07]);}});
    if (all<60 || got.length<all*least) return null;
    if (mixed) got.sort((a,b)=>a[0]/a[1]-b[0]/b[1]).splice(0,Math.floor(got.length*mixed));
    got.sort((a,b)=>a[3]-b[3]);
    const lit=got[Math.floor(got.length*.75)][3]*.72,sun=got.filter(c=>c[3]>lit),mid=k=>sun.map(c=>c[k]).sort((a,b)=>a-b)[sun.length>>1];
    return `soil@${[0,1,2].map(k=>Math.round(mid(k))).join('@')}`;
  });
}
/** Between the lawn of a ballpark and its seats lies the warning track, of red-brown clay or cinder; so is the infield where the picture has it that red. */
function warningTrack(r,v,rgb,tile) {
  if (!r.big || !r.regions.some(g=>g.kind==='infield')) return;
  const skin=r.regions.filter(g=>g.kind==='infield'),own=soilSeen(tile,`${r.id} infield`,skin,.4) ?? (rgb?.[0]>rgb?.[2]*1.45?'infield-red':null);
  if (own) {for (const g of skin) g.finish=own;for (const q of r.pieces) if (q.kind==='sport.mound') q.tint=own;}
  const field={outer:v.field,holes:[]},core=bareRim(tile,v.field)?grow(field,-2.5):[field],ring=grow(field,4.5).flatMap(g=>cut(g,...core,...r.regions)),soil=soilSeen(tile,`${r.id} track`,ring,.15,.55) ?? 'infield-red',front=join(v.stands.flatMap(b=>grow({outer:b.outer,holes:[]},7)));
  for (const g of ring) for (const f of [...front,...cut(field,...core)]) for (const q of meet(g,f)) if (areaOf(q)>4) r.regions.push({kind:'infield',...q,finish:soil});
  // The kit draws all the soil of the ground; what lies between is lawn, however the picture blurs the two (ground/cover.js).
  r.lawn={outer:grow(field,5)[0].outer,box:boundsOf(grow(field,5)[0].outer)};
}

export function planRecreation(input,tile) {
  const obs={golf:null,splash:[],minor:[],dogParks:[],disc:[],...input};
  // Seeds are read on the Earth (core/fixed.js), so each kit needs to know where the world's metres start.
  for (const list of Object.values(obs)) if (Array.isArray(list)) for (const o of list) if (o && typeof o==='object') for (const q of [o,o.obs,o.pitch]) if (q && typeof q==='object') q.origin=tile.origin;
  // Where the venue kit builds the stands, the field brings none of its own.
  const venues=venuesOf(tile).filter(v=>!v.open),watched=(r,x,z)=>venues.find(v=>insideRing(x,z,v.field) && (r.pieces=r.pieces.filter(p=>!/^sport\.(bleacher|lightPole)$/.test(p.kind))));
  const recipes=[],off=site(tile,tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2)),buildings=tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2);
  const around=box=>buildings.filter(b=>overlaps(b.box,box,1)).map(b=>({outer:b.outer,holes:[]}));
  for (const pad of obs.pads) recipes.push(planCourt(pad));
  for (const {obs:o,pitch} of obs.diamonds) {const r=fitDiamondFixtures(planDiamond(o,pitch,tile),tile),[w,n,e,s]=boundsOf(pitch.outer),v=watched(r,(w+e)/2,(n+s)/2);if (v) warningTrack(r,v,o.tone?.rgb,tile);recipes.push(r);}
  for (const t of obs.tracks) recipes.push(planTrack(t,obs.fields.find(f=>Math.hypot(f.frame.x-t.x,f.frame.z-t.z)<25)));
  for (const f of obs.fields) {
    const track=obs.tracks.find(t=>Math.hypot(f.frame.x-t.x,f.frame.z-t.z)<25),r=planField(f,{inTrack:Boolean(track)});
    recipes.push(r);
    if (watched(r,f.frame.x,f.frame.z)) {if (f.sport==='football') paintZones(r,tile,f.frame);continue;}
    const round=f.sport==='football' && schoolGround(r,tile,{obs:f,track,clear:off});
    if (round) recipes.push(round);
  }
  const grounds=obs.playgrounds.map(p=>planPlayground(p,tile));
  recipes.push(...grounds,...(obs.blacktops ?? []));
  for (const p of obs.pools) {
    const box=boundsOf(p.ring).map((v,i)=>i<2?v-9:v+9);
    const neighbours=p.group?obs.pools.filter(q=>q!==p && q.group===p.group).map(q=>({outer:q.ring,holes:[]})):[];
    const barriers=p.isPublic?(tile.vectors.barriers ?? tile.vectors.landmarks ?? [])
      .filter(b=>b.kind==='fence' && b.points?.length>1 && overlaps(b.box ?? boundsOf(b.points),box)).map(b=>b.points):[];
    recipes.push(planPool({...p,neighbours,barriers,avoid:around(box),region:tile.region}));
  }
  const decks=new Map();
  for (const p of obs.pools) if (p.deck && !decks.has(p.group)) decks.set(p.group,p);
  for (const [id,p] of decks) {
    const avoid=around(boundsOf(p.deck.outer).map((v,i)=>i<2?v-2:v+2)),house=avoid.map(b=>rectFrame(b.outer)).sort((a,b)=>b.hu*b.hv-a.hu*a.hv)[0];
    recipes.push(planPoolDeck({id,deck:p.deck,pools:obs.pools.filter(q=>q.group===id),avoid,gateToward:house?[house.x,house.z]:null}));
  }
  recipes.push(...planRanges(tile),...planGolf(obs.golf,tile),...obs.splash.map(planSplash),...planDisc(obs.disc,tile));
  for (const {pitch,tags} of obs.minor) {const r=withPump(planMinor(pitch,tags),readPump(tile,pitch,tags));if (r) recipes.push(r);}
  for (const o of obs.rinks) if (!roofed(o.p,buildings)) {
    const r=planRink(o,nearRink(tile,o.frame));
    r.solids=rinkSolids(r.rink);
    r.build=args=>buildRink(r.rink,{...args,id:`r:rink:${r.id}`});
    recipes.push(r);
  }
  for (const p of obs.skates) {
    const f=rectFrame(p.outer),bowls=readBowls(tile,p);
    const recipe=withBowls(planSkate(p,tile.imagery?patch(tile,f,f.hu*.8,f.hv*.8,1)?.tone(()=>true):null),bowls);
    recipe.plaza=readPlaza(tile,p,bowls);
    recipe.plazaFinish=recipe.regions.find(g=>g.kind==='court')?.finish;
    recipe.pieces=recipe.pieces.filter(o=>recipe.plaza.every(s=>!boxesOverlap({x:o.x,z:o.z,ux:Math.cos(o.yaw),uz:-Math.sin(o.yaw),hu:o.box[0],hv:o.box[1]},s.frame,.3)));
    if (bowls.length || recipe.plaza.length) for (const q of recipe.pieces) if (q.kind==='sport.skateQuarter') {
      q.rideQuarter=true;q.open=true;q.r=0;
      const f=makeFrame(q.x,q.z,Math.cos(q.yaw),-Math.sin(q.yaw));
      (recipe.solids ??= []).push({ring:f.rect(-1.8,-.94,1.8,-.87),h:1.25,material:'concrete',id:'back'+recipe.solids.length});
    }
    recipes.push(recipe);
  }
  recipes.push(...planPromenade(tile),...planDocks(tile),...mappedFences(tile));
  for (const p of obs.dogParks) {const r=planDogPark(p,off);if (r) recipes.push(r);}
  poolyards(recipes,off);
  recipes.sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:String(a.id)<String(b.id)?-1:1);
  settle(recipes);
  openGates(recipes,tile.vectors.paths);
  tidy(recipes,tile,buildings);
  return {recipes,grounds};
}

/** Pools that share a deck share one fence round it all. */
export function poolyards(recipes,off) {
  const pools=recipes.filter(r=>r.kind==='pool' && r.fences.length).sort((a,b)=>a.id<b.id?-1:1),reach=3.4;
  if (pools.length<2) return;
  for (const yard of join(pools.flatMap(r=>grow(r.outline,reach,{round:false})))) {
    const shape={outer:yard.outer,holes:[]},inside=pools.filter(r=>insideShape(...r.outline.outer[0],shape));
    if (inside.length<2) continue;
    const ring=grow(shape,-reach+.5,{round:false}).sort((a,b)=>areaOf(b)-areaOf(a))[0]?.outer;
    for (const r of inside) r.fences=[];
    if (!ring) continue;
    const run=runFence({points:[...ring,ring[0]],style:'iron',height:1.5,colour:'black',gate:{at:.12,width:1.4},skip:off});
    if (run) inside[0].fences=[run];
  }
}

/** Regions from different recipes must not overlap: earlier kinds keep the ground. */
function settle(recipes) {
  const rank={pool:0,court:1,rink:1,skate:1,lane:1,tables:1,pad:1,cage:1,lawn:1,splash:1,playground:2,diamond:3,track:4,field:5,arena:5,golf:6},kept=[];
  const golf={bunker:0,green:1,collar:2,tee:3,'turf-green':3.4,concrete:3.5,fairway:4,cartpath:3.8,'golf-rough':5,'golf-bank':6},cutOf=g=>golf[String(g.finish).split('@')[0]] ?? 0;
  const list=recipes.flatMap(r=>r.regions.map(g=>({r,g,box:boundsOf(g.outer)}))).sort((a,b)=>(rank[a.r.kind] ?? 9)-(rank[b.r.kind] ?? 9) || cutOf(a.g)-cutOf(b.g));
  for (const r of recipes) r.regions=[];
  for (const {r,g,box} of list) {
    // Parts of one recipe are already a partition, but for golf, whose collars and cuts lie round each other.
    const blockers=kept.filter(k=>(k.r!==r || r.kind==='golf') && overlaps(k.box,box) && (g.kind!=='pool')),parts=blockers.length?cut(g,...blockers.map(k=>k.g)).filter(p=>areaOf(p)>.4):[{outer:g.outer,holes:g.holes ?? []}];
    for (const p of parts) {const q={...g,outer:p.outer,holes:p.holes};r.regions.push(q);kept.push({r,g:q,box:boundsOf(p.outer)});}
  }
}

/** Loose equipment and fence panels give way to other recipes, buildings and streets. */
function tidy(recipes,tile,buildings) {
  const solid=recipes.map(r=>({r,list:r.regions.filter(g=>g.kind!=='field' && g.kind!=='green').map(g=>({outer:g.outer,holes:g.holes ?? [],box:boundsOf(g.outer)}))})),placed=[];
  const inOther=(r,x,z)=>solid.some(q=>q.r!==r && q.list.some(s=>x>s.box[0] && x<s.box[2] && z>s.box[1] && z<s.box[3] && insideShape(x,z,s)));
  const inList=(list,x,z,m=0)=>list.some(b=>x>b.box[0]-m && x<b.box[2]+m && z>b.box[1]-m && z<b.box[3]+m && insideShape(x,z,b));
  const onRoad=(x,z)=>tile.vectors.roads.some(w=>!w.bridge && x>w.box[0]-5 && x<w.box[2]+5 && z>w.box[1]-5 && z<w.box[3]+5 && lineDistance(x,z,w.points)<3.4);
  const bad=(r,x,z)=>inOther(r,x,z) || inList(buildings,x,z,.5) || inList(tile.vectors.parking,x,z) || inList(tile.vectors.water,x,z) || onRoad(x,z);
  const lights=[],runs=[],note=(r,run)=>{for (const {a,b} of run.spans) {const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;runs.push({r,a,b,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l});}};
  // A mapped fence is the fence: no kit draws a second one beside it.
  for (const r of recipes) if (r.kind==='fence') for (const run of r.fences) note(r,run);
  for (const r of recipes) {
    let dropped=false;
    r.pieces=r.pieces.filter(p=>{
      if (p.follows && dropped) {dropped=false;return false;}
      if (p.kind==='sport.bleacher' && tile.streetPlan?.stands.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<s.width*.55+12)) return false;
      if (!p.loose) return true;
      const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw),p.box[0],p.box[1]);
      // Mapped masts light a field: no kit adds its own; and neighbours share one between them.
      if (/lightPole|courtLight/.test(p.kind) && ((tile.vectors.floodlights ?? []).some(m=>Math.hypot(m[0]-p.x,m[1]-p.z)<32) || lights.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<7))) return false;
      const team=r.kind==='diamond' || r.kind==='court';
      const ok=f.rect(-f.hu,-f.hv,f.hu,f.hv).concat([[p.x,p.z]]).every(([x,z])=>!bad(r,x,z) &&
        (!team || !tile.vectors.paths.some(w=>!w.bridge && overlaps(w.box,[x,z,x,z],3) && lineDistance(x,z,w.points)<halfOf(w)))) && placed.every(q=>p.group && q.group===p.group || !boxesOverlap(f,q,.4));
      dropped=!ok;
      if (ok) placed.push(Object.assign(f,{group:p.group}));
      if (ok && /lightPole|courtLight/.test(p.kind)) lights.push(p);
      return ok;
    });
    if (r.kind!=='diamond' && r.kind!=='court' && r.kind!=='pool' && r.kind!=='dogPark' && r.kind!=='playground') continue;
    r.fences=r.fences.map(run=>trim(run,(a,b)=>{
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
      if (/diamond|playground/.test(r.kind) && (bad(r,x,z) || placed.some(q=>{const [u,v]=q.local(x,z);return Math.abs(u)<q.hu && Math.abs(v)<q.hv;}))) return false;
      return !runs.some(o=>o.r!==r && Math.abs((b[0]-a[0])/l*o.dx+(b[1]-a[1])/l*o.dz)>.9 && segmentDistance(x,z,o.a,o.b)<(o.r.kind==='fence'?4.5:2.2));
    })).filter(Boolean);
    for (const run of r.fences) note(r,run);
  }
}
function trim(run,keep) {
  const spans=run.spans.filter(s=>keep(s.a,s.b));
  if (!spans.length) return null;
  const on=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
  return {...run,spans,posts:run.posts.filter(p=>spans.some(s=>on(s.a,p) || on(s.b,p)))};
}

/** Ground nothing loose may cross: streets, lots, buildings, water. */
function site(tile,buildings) {
  const v=tile.vectors,hit=(list,x,z,m)=>list.some(p=>x>p.box[0]-m && x<p.box[2]+m && z>p.box[1]-m && z<p.box[3]+m && insideShape(x,z,p));
  return (x,z)=>hit(buildings,x,z,.5) || hit(v.parking,x,z,0) || hit(v.water,x,z,0) || v.roads.some(w=>!w.bridge && x>w.box[0]-5 && x<w.box[2]+5 && z>w.box[1]-5 && z<w.box[3]+5 && lineDistance(x,z,w.points)<3.6) ||
    v.paths.some(w=>!w.bridge && x>w.box[0]-2 && x<w.box[2]+2 && z>w.box[1]-2 && z<w.box[3]+2 && lineDistance(x,z,w.points)<1.3);
}

const STYLE=t=>/wood|privacy/.test(t)?'wood':/picket/.test(t)?'picket':/rail|split/.test(t)?'rail':/iron|metal_bars|wrought/.test(t)?'iron':/vinyl|pvc/.test(t)?'vinyl':'chain';
function mappedFences(tile) {
  const out=[];
  for (const f of tile.vectors.barriers ?? tile.vectors.landmarks) {
    if (f.kind!=='fence' || !f.points || f.points.length<2) continue;
    const style=STYLE(String(f.fenceType ?? '').toLowerCase()),height=Math.min(4,f.height ?? (style==='chain'?1.8:style==='wood'?1.83:1.2));
    let run=runFence({points:f.points,style,height});
    if (run) run=trim(run,(a,b)=>!onNetLine(tile,(a[0]+b[0])/2,(a[1]+b[1])/2));
    if (run) out.push({kind:'fence',id:String(f.id),regions:[],paint:[],pieces:[],fences:[run]});
  }
  return out;
}

/** Furniture, planned last because it must know what else is standing. */
export function planFurniture(tile,plan) {
  const solid=plan.recipes.flatMap(r=>r.regions.map(g=>({outer:g.outer,holes:[],box:boundsOf(g.outer)}))),taken=plan.recipes.flatMap(r=>r.pieces.map(p=>({x:p.x,z:p.z,ux:1,uz:0,hu:p.box?.[0] ?? .5,hv:p.box?.[1] ?? .5})));
  for (const o of [...tile.streetPlan?.stands ?? [],...tile.streetPlan?.shade ?? []]) taken.push({x:o.x,z:o.z,ux:o.ux,uz:o.uz,hu:o.width/2,hv:o.depth/2});
  const buildings=tile.vectors.nearBuildings,pitches=tile.vectors.pitches;
  const hit=(list,x,z,m)=>list.some(p=>x>p.box[0]-m && x<p.box[2]+m && z>p.box[1]-m && z<p.box[3]+m && insideShape(x,z,p));
  const open=(x,z)=>{
    if (tile.surfaceAt && tile.surfaceAt(x,z)!=='ground') return false;
    if (tile.clearance && tile.clearance(x,z)<.3) return false;
    return !hit(solid,x,z,0) && !hit(buildings,x,z,0) && !hit(pitches,x,z,0) && !hit(tile.vectors.water,x,z,0) && !hit(tile.vectors.parking,x,z,0);
  };
  return planParks(tile,{open,taken,playgrounds:plan.grounds.filter(g=>!g.measured).map(g=>({frame:rectFrame(g.outline.outer),scheme:g.scheme}))});
}
