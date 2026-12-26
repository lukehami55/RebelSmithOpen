// Reads mapped ways whole. A map segment carries its attributes by linear reference ("this 8% is
// a bridge"), so a segment cut by a map tile's border is completed from the next tile first, then
// divided where its attributes change. Ways meet at mapped connectors, never by coincidence:
// two roads that only pass over one another share none.
import {extent,overlaps,toWorld} from './geography.js';
import {dist,lengthOf,pointAt,project,slice} from '../core/line.js';
import {hashString} from '../core/rng.js';
import {bears,crossings} from '../gen/roads/structures.js';
import {byName,marked,nearby} from './nearby.js';

const DRIVE=new Set(['motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','unknown','track']);
const REBUILT=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential)$/;
const WALK=new Set(['footway','path','cycleway','pedestrian','steps','bridleway']);
// Junctions outside the window still decide how an edge is split.
const ROAD_REACH=420,STRUCTURE_REACH=1400,ROUNDS=6;

const parse=value=>{
  if (!value) return [];
  if (typeof value==='object') return value;
  try {return JSON.parse(value) ?? [];} catch {return [];}
};
// What the surveyor's own tags say of a street's lanes, calming and crossings.
const STREET=/^(surface|embankment|tunnel|cycleway|busway|bus:lanes|psv:lanes|lanes|separation|traffic_calming|junction|crossing|crossing_ref|tactile_paving|school_zone|rumble_strip|bus_bay|give_way)(:|$)/;
const streetTagsOf=t=>Object.fromEntries(Object.entries(parse(t.source_tags)).filter(([key])=>STREET.test(key)));
const list=value=>{const v=parse(value);return Array.isArray(v)?v:[];};

function tileBox([z,x,y]) {
  const n=2**z,lat=row=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
  return [x/n*360-180,lat(y+1),(x+1)/n*360-180,lat(y)];
}
const EDGE=1e-7;
const edgeOf=([lat,lon],[w,s,e,n])=>Math.abs(lon-w)<EDGE?[-1,0]:Math.abs(lon-e)<EDGE?[1,0]:Math.abs(lat-n)<EDGE?[0,-1]:Math.abs(lat-s)<EDGE?[0,1]:null;

// Each tile carries a buffer past its edge. Keep only the part a tile owns, so
// the two halves of a line meet exactly once on the seam.
export function clipLine(line,[w,s,e,n]) {
  const out=[];
  let run=[];
  const flush=()=>{if (run.length>1) out.push(run);run=[];};
  for (let i=1;i<line.length;i++) {
    const [ay,ax]=line[i-1],[by,bx]=line[i],dx=bx-ax,dy=by-ay;
    let t0=0,t1=1,keep=true;
    for (const [p,q] of [[-dx,ax-w],[dx,e-ax],[-dy,ay-s],[dy,n-ay]]) {
      if (p===0) {if (q<0) keep=false;continue;}
      if (p<0) t0=Math.max(t0,q/p);else t1=Math.min(t1,q/p);
    }
    if (!keep || t0>=t1) {flush();continue;}
    if (!run.length) run.push([ay+dy*t0,ax+dx*t0]);
    run.push([ay+dy*t1,ax+dx*t1]);
    if (t1<1) flush();
  }
  flush();
  return out;
}

// Part ends are quantised by each tile, so they meet within a map unit.
function joinParts(parts) {
  const near=(a,b)=>dist(a,b)<1;
  const chains=parts.map(p=>({...p,points:p.points.slice()}));
  for (let changed=true;changed;) {
    changed=false;
    outer: for (let i=0;i<chains.length;i++) for (let j=0;j<chains.length;j++) {
      if (i===j || !chains[i].tail || !chains[j].head || !near(chains[i].points.at(-1),chains[j].points[0])) continue;
      chains[i].points.push(...chains[j].points.slice(1));
      chains[i].tail=chains[j].tail;chains[i].tailTile=chains[j].tailTile;
      chains.splice(j,1);
      changed=true;
      break outer;
    }
  }
  for (const c of chains) c.points=c.points.filter((p,i)=>!i || dist(p,c.points[i-1])>.05);
  return chains.filter(c=>c.points.length>1);
}

const spansOf=t=>t.spans??=/is_bridge/.test(`${t.road_flags ?? ''}${t.rail_flags ?? ''}`)?flagged(t,'is_bridge'):[];
const isBridge=f=>f.type===2 && spansOf(f.tags).length>0;
// What a map tile holds of one way, in world metres: worked out once per tile and place.
const prepared=new WeakMap();
function partsOf(f,tile,origin) {
  const held=prepared.get(f),place=origin.centerLat+','+origin.centerLon;
  if (held?.place===place && held.tile===tile) return held.parts;
  const box=tileBox(tile.address),parts=[];
  if (f.type===2) {
    spansOf(f.tags);
    for (const line of f.geom) for (const piece of clipLine(line,box)) {
      const points=piece.map(([lat,lon])=>toWorld(lat,lon,origin));
      parts.push({id:f.tags.id,tags:f.tags,points,box:extent(points),head:edgeOf(piece[0],box),tail:edgeOf(piece.at(-1),box),headTile:tile.address,tailTile:tile.address});
    }
  }
  prepared.set(f,{tile,place,parts});
  return parts;
}

/** Segments of the given map tiles that come near a window, or are bridges: id -> {tags, chains, whole, open:[tile addresses that continue it]}. */
function gather(tiles,origin,near) {
  const merged=new Map(),held=new Set(tiles.map(t=>t.address.join('/')));
  for (const t of tiles) for (const f of nearby(t.segment,near,origin,0,t.segment && marked(t.segment,'bridge',isBridge))) for (const part of partsOf(f,t,origin))
    if (!merged.has(part.id) && (part.tags.spans.length || overlaps(part.box,near))) merged.set(part.id,{id:part.id,tags:part.tags,parts:[]});
  // Every piece of those, wherever it lies.
  for (const t of tiles) if (t.segment) for (const entry of merged.values()) for (const f of byName(t.segment).get(String(entry.id)) ?? []) entry.parts.push(...partsOf(f,t,origin));
  for (const entry of merged.values()) join(entry,held);
  return merged;
}
function join(entry,held) {
  entry.chains=joinParts(entry.parts);
  entry.open=[];
  for (const c of entry.chains) for (const [edge,[z,x,y]] of [[c.head,c.headTile],[c.tail,c.tailTile]]) {
    if (!edge) continue;
    const next=[z,x+edge[0],y+edge[1]];
    if (!held.has(next.join('/'))) entry.open.push(next);
  }
  entry.whole=entry.chains.length===1 && !entry.open.length;
  entry.box=entry.parts.reduce((b,p)=>[Math.min(b[0],p.box[0]),Math.min(b[1],p.box[1]),Math.max(b[2],p.box[2]),Math.max(b[3],p.box[3])],[Infinity,Infinity,-Infinity,-Infinity]);
}

const flagged=(tags,name)=>[...list(tags.road_flags),...list(tags.rail_flags)].filter(r=>r.values?.includes(name)).map(r=>r.between ?? [0,1]);
// The stretches of a segment that are bridges, or all of it while it is still cut.
function spanLines(e) {
  return e.lines??=(e.whole?e.tags.spans.map(([a,b])=>{const l=lengthOf(e.chains[0].points);return slice(e.chains[0].points,a*l,b*l);}):e.chains.map(c=>c.points))
    .filter(p=>p.length>1).map(points=>({points,box:extent(points)}));
}
const joints=new WeakMap();
// Whether two span lines bear on one another, remembered by their exact coordinates: downtown every round of every tile of a block
// asks the same pairs again (STRUCTURE_REACH), and the answer is a pure function of the two lines.
const lineIds=new Map(),borne=new Map();
const lineId=line=>{
  const key=line.key??=line.points.join(';');
  let id=lineIds.get(key);
  if (id===undefined) lineIds.set(key,id=lineIds.size);
  return id;
};
function bearsOnce(a,b) {
  if (lineIds.size>4094) {lineIds.clear();borne.clear();}
  const key=lineId(a)*4096+lineId(b);
  let v=borne.get(key);
  if (v===undefined) borne.set(key,v=bears(a.points,b.points));
  return v;
}
/** Where a chain of a segment cut by map tiles lies on the whole: at(s) fraction of the segment at s metres along the chain, or null.
 *  Read from connectors the chain shares with ways that are whole (their own position is known), and from an end that is the segment's own. */
export function locate(chain,tags,known) {
  const fixes=[],len=lengthOf(chain.points);
  if (!chain.head) fixes.push([0,0]);
  if (!chain.tail) fixes.push([len,1]);
  for (const c of connectorsOf(tags)) {
    const p=known.get(c.id);
    if (!p) continue;
    const q=project(chain.points,p[0],p[1]);
    if (q && q.distance<3) fixes.push([q.s,c.at]);
  }
  fixes.sort((a,b)=>a[0]-b[0]);
  const list=fixes.filter((f,i)=>!i || f[0]-fixes[i-1][0]>2);
  if (list.length<2) return null;
  // Metres per unit of the whole: one segment, one scale. A fit that does not hold is no location.
  const k=(list.at(-1)[1]-list[0][1])/(list.at(-1)[0]-list[0][0]);
  if (!(k>0) || 1/k<len-2 || list.some(([s,t])=>Math.abs(list[0][1]+k*(s-list[0][0])-t)/k>3)) return null;
  return s=>Math.max(0,Math.min(1,list[0][1]+k*(s-list[0][0])));
}
/** Positions of the connectors of whole segments. */
function connectorPlaces(merged) {
  const out=new Map();
  for (const e of merged.values()) {
    if (!e.whole) continue;
    const points=e.chains[0].points,total=lengthOf(points);
    for (const c of connectorsOf(e.tags)) if (!out.has(c.id)) {const p=pointAt(points,c.at*total);out.set(c.id,[p.x,p.z]);}
  }
  return out;
}
const connectorsOf=tags=>{let c=joints.get(tags);if (!c) joints.set(tags,c=list(tags.connectors).map(c=>({id:c.connector_id,at:Number(c.at)})));return c;};

/** Marks the segments a window needs (kept). Returns the map tiles that hold the rest of those still cut: name -> address. */
function beyond(merged,padded,reach) {
  const wanted=new Map(),need=new Set(),queue=[],at=new Map();
  const spans=new Set([...merged.values()].filter(e=>e.tags.spans.length));
  for (const e of spans) for (const c of connectorsOf(e.tags)) {
    if (!at.has(c.id)) at.set(c.id,[]);
    at.get(c.id).push({e,at:c.at});
  }
  const add=e=>{e.kept=true;if (!need.has(e.id)) {need.add(e.id);queue.push(e);}};
  for (const e of merged.values()) if (overlaps(e.box,padded,40)) add(e);
  const follow=e=>{
    for (const address of e.open) wanted.set(address.join('/'),address);
    // Follow a structure to its abutments: a deck is graded end to end.
    for (const [a,b] of e.tags.spans) for (const c of connectorsOf(e.tags)) {
      if (c.at<a-1e-6 || c.at>b+1e-6) continue;
      for (const o of at.get(c.id) ?? []) if (o.e!==e && overlaps(o.e.box,reach) &&
        o.e.tags.spans.some(([p,q])=>o.at>=p-1e-6 && o.at<=q+1e-6)) add(o.e);
    }
    if (spans.has(e)) for (const o of spans) if (!need.has(o.id) && overlaps(o.box,e.box,12) && overlaps(o.box,reach) && spanLines(e).some(a=>spanLines(o).some(b=>overlaps(a.box,b.box,12) && bearsOnce(a,b)))) add(o);
  };
  while (queue.length) follow(queue.pop());
  return wanted;
}

/** Map tiles of ways, with every segment that matters to the window complete. */
export async function loadSegments(source,padded,origin,geoBox,context,{whole=true}={}) {
  const first=await source.theme('transportation',geoBox,context),tiles=new Map(first.tiles.map(t=>[t.address.join('/'),t])),errors=[...first.errors];
  const grown=d=>padded.map((v,i)=>i<2?v-d:v+d),reach=grown(STRUCTURE_REACH),near=grown(ROAD_REACH);
  let merged=gather([...tiles.values()],origin,near);
  for (let round=0;whole;round++) {
    const wanted=beyond(merged,padded,reach);
    // Marks stand on the last gathering: past the last round a way still cut is read where it is known.
    if (!wanted.size || round>=ROUNDS) break;
    let grew=false;
    await Promise.all([...wanted.values()].map(async address=>{
      const [w,s,e,n]=tileBox(address),x=(w+e)/2,y=(s+n)/2;
      try {
        const more=await source.theme('transportation',[x,y,x+1e-6,y+1e-6],context);
        for (const t of more.tiles) if (!tiles.has(t.address.join('/'))) {tiles.set(t.address.join('/'),t);grew=true;}
      } catch (error) {
        context.signal.throwIfAborted();
        if (!context.allow) throw error;
        errors.push(`transportation: ${error.message}`);
      }
    }));
    if (!grew) break;
    // In one order, whichever answered first: two loads of one place must join the same ways.
    merged=gather([...tiles.values()].sort((a,b)=>a.address[1]-b.address[1] || a.address[2]-b.address[2]),origin,near);
  }
  const places=connectorPlaces(merged);
  for (const e of merged.values()) if (!e.whole) for (const c of e.chains) c.at=locate(c,e.tags,places);
  return {segments:merged,errors};
}

const inRange=(rule,t)=>!rule.between || t>=rule.between[0]-1e-9 && t<=rule.between[1]+1e-9;
const ruleAt=(rules,t,fallback)=>{const r=rules.find(r=>r.between && inRange(r,t)) ?? rules.find(r=>!r.between);return r?r.value ?? fallback:fallback;};

/** Attributes of a segment at a fraction of its length. */
function attributesAt(tags,rules,t) {
  const flags=new Set(rules.flags.filter(r=>inRange(r,t)).flatMap(r=>r.values ?? []));
  const heading=rules.access.find(r=>inRange(r,t) && r.access_type==='denied' && r.when && Object.keys(r.when).length===1 && r.when.heading);
  const source=rules.sources.find(s=>s.provider==='osm' && s.record_id?.startsWith('w') && inRange(s,t));
  const width=Number(ruleAt(rules.width,t,0)),limit=ruleAt(rules.speed.map(r=>({between:r.between,value:r.max_speed})),t,null);
  return {osm:source?Number(source.record_id.slice(1).split('@')[0]):0,surface:String(ruleAt(rules.surface,t,'') ?? ''),
    bridge:flags.has('is_bridge'),tunnel:flags.has('is_tunnel'),level:Number(ruleAt(rules.level,t,0)) || 0,
    covered:flags.has('is_covered'),indoor:flags.has('is_indoor'),construction:flags.has('is_under_construction'),disused:flags.has('is_disused') || flags.has('is_abandoned'),
    cycleDesignated:rules.access.some(r=>inRange(r,t) && r.access_type==='designated' && r.when?.mode?.includes('bicycle')),
    busDesignated:rules.access.some(r=>inRange(r,t) && r.access_type==='designated' && r.when?.mode?.includes('bus')),
    width:width>1.5 && width<40?width:undefined,
    speed:limit?.value?limit.value*(limit.unit==='km/h'?1/3.6:.44704):undefined,
    sub:String(ruleAt(rules.sub,t,tags.subclass ?? '') ?? ''),link:flags.has('is_link'),
    oneway:heading?(heading.when.heading==='backward'?1:-1):0};
}
const KEYS=['osm','surface','bridge','tunnel','covered','indoor','level','construction','disused','width','cycleDesignated','busDesignated','speed','sub','link','oneway'];

/** Divides one whole segment where its attributes change: [{from,to,points,joints,...attributes}]. */
export function dividePieces(id,tags,points,at=null) {
  const rules={flags:[...list(tags.road_flags),...list(tags.rail_flags)],level:list(tags.level_rules),sub:list(tags.subclass_rules),width:list(tags.width_rules),
    surface:list(tags.road_surface),access:list(tags.access_restrictions).filter(r=>r.when?.heading || r.access_type==='designated'),speed:list(tags.speed_limits),sources:list(tags.sources).filter(s=>!s.property)};
  // A stretch of the segment, located: [lo,hi] of the whole and the metres of one unit of it.
  const length=lengthOf(points),lo=at?at(0):0,hi=at?at(length):1,total=length/((hi-lo) || 1),cuts=[lo,hi];
  for (const group of Object.values(rules)) for (const r of group) if (r.between) cuts.push(...r.between);
  cuts.sort((a,b)=>a-b);
  const steps=cuts.filter((c,i)=>c>=lo && c<=hi && (i===0 || (c-cuts[i-1])*total>.4));
  if (steps.length<2) steps.push(hi);
  steps[steps.length-1]=hi;
  const runs=[];
  for (let i=1;i<steps.length;i++) {
    const a=attributesAt(tags,rules,(steps[i-1]+steps[i])/2),last=runs.at(-1);
    if (last && KEYS.every(k=>last[k]===a[k])) last.to=steps[i];
    else runs.push({...a,from:steps[i-1],to:steps[i]});
  }
  const connectors=connectorsOf(tags).map(c=>({at:c.at,key:hashString(c.id).toString(36)+c.id.slice(0,4)}));
  for (const run of runs) {
    const a=(run.from-lo)*total,b=(run.to-lo)*total,line=slice(points,a,b);
    if (line.length<2) {run.points=null;continue;}
    const own=connectors.filter(c=>(c.at-lo)*total>=a-.2 && (c.at-lo)*total<=b+.2).map(c=>({s:Math.max(0,Math.min(b-a,(c.at-lo)*total-a)),key:c.key}));
    // A change of attributes between connectors is still a place where two pieces meet; named by where on the whole it is,
    // which every tile reads alike however much of the segment it holds.
    const tag=hashString(id).toString(36);
    if (run.from>lo && !own.some(c=>c.s<.3)) own.push({s:0,key:`${tag}:${run.from.toFixed(6)}`});
    if (run.to<hi && !own.some(c=>c.s>b-a-.3)) own.push({s:b-a,key:`${tag}:${run.to.toFixed(6)}`});
    Object.assign(run,withJoints(line,own));
  }
  return runs.filter(r=>r.points);
}

/** Puts a vertex at every joint. Returns {points, joints:[{i,key}]}. */
export function withJoints(line,own) {
  const at=[0];
  for (let i=1;i<line.length;i++) at.push(at[i-1]+dist(line[i-1],line[i]));
  const list=line.map((p,i)=>({p,s:at[i],key:null}));
  for (const {s,key} of own.toSorted((p,q)=>p.s-q.s)) {
    // Map units are near half a metre: a joint that close to a vertex is that vertex.
    let best=null;
    for (const v of list) if (!v.key && Math.abs(v.s-s)<.6 && (!best || Math.abs(v.s-s)<Math.abs(best.s-s))) best=v;
    if (best) {best.key=key;continue;}
    let k=list.findIndex(v=>v.s>s);
    if (k<0) k=list.length-1;
    if (k===0) k=1;
    const u=list[k-1],v=list[k],t=Math.max(0,Math.min(1,(s-u.s)/(v.s-u.s || 1)));
    list.splice(k,0,{p:[u.p[0]+(v.p[0]-u.p[0])*t,u.p[1]+(v.p[1]-u.p[1])*t],s,key});
  }
  const joints=[];
  list.forEach((v,i)=>{if (v.key) joints.push({i,key:v.key});});
  return {points:list.map(v=>v.p),joints};
}

/** The stretch a piece's cross-section is read from: itself, or the longest open ground of its way. */
function readFrom(pieces,k) {
  const me=pieces[k],long=p=>p && !p.bridge && !p.tunnel && lengthOf(p.points)>=70;
  if (long(me)) return me.points;
  for (let d=1;d<pieces.length;d++) for (const o of [pieces[k-d],pieces[k+d]]) if (long(o) && o.link===me.link && o.oneway===me.oneway) return o.points;
  return me.points;
}

/** {roads, paths, rails} around a window from loadSegments. */
export function readWays(segments,origin,bounds) {
  const roads=[],paths=[],rails=[];
  for (const {id,tags:t,chains,whole,box,kept} of segments.values()) {
    if (!chains.length || !kept && !overlaps(box,bounds,ROAD_REACH)) continue;
    const rail=t.subtype==='rail';
    if (!rail && t.subtype && t.subtype!=='road') continue;
    const common={name:t['@name'] ?? '',segment:id,streetTags:streetTagsOf(t)};
    const tunnelFlags=list(t.road_flags).some(r=>r.values?.includes('is_tunnel'));
    if (rail && t.source_tags) common.electrified=parse(t.source_tags).electrified;
    // Route numbers the way carries, and where its signs say it leads.
    if (t.routes || t.destinations) Object.assign(common,{routes:list(t.routes),leads:list(t.destinations)});
    const groups=whole?[dividePieces(id,t,chains[0].points)]:chains.map(c=>{
      if (c.at) return dividePieces(id,t,c.points,c.at).map(p=>({...p,located:true}));
      const a=attributesAt(t,{flags:[...list(t.road_flags)].filter(r=>!r.between),level:[],sub:list(t.subclass_rules),width:[],surface:list(t.road_surface),access:list(t.access_restrictions).filter(r=>!r.between && (r.when?.heading || r.access_type==='designated')),speed:[],sources:[]},.5);
      return [{...a,from:0,to:1,points:c.points,joints:[]}];
    });
    groups.forEach((pieces,part)=>pieces.forEach((piece,k)=>{
      const {points,joints,sub,...rest}=piece,pbox=extent(points);
      const {located,...kept}=rest;
      const item={...common,...kept,id:located || whole && pieces.length>1?`${id}@${piece.from.toFixed(6)}`:part || k?`${id}#${part}.${k}`:id,points,joints,box:pbox,read:readFrom(pieces,k)};
      if (rail) {if (!item.tunnel && !item.disused && !/subway|monorail|funicular/.test(t.class ?? '')) rails.push({...item,kind:t.class});return;}
      // A short way at street level beneath a building: an arcade, a lane through a block, a porte-cochere.
      const explicit=common.streetTags.tunnel==='yes';
      // Whole-way fallback only. Linear flags take priority on a mixed segment.
      if (explicit && !tunnelFlags) item.tunnel=true;
      const passage=!explicit && (item.tunnel || item.covered) && !item.bridge && item.level===0 && /^(service|residential|unclassified|living_street|tertiary)$/.test(t.class) && lengthOf(points)<90;
      if (DRIVE.has(t.class)) roads.push({...item,complete:whole,tunnelFlags,passage,tunnel:item.tunnel && !passage,cls:t.class,link:sub==='link' || piece.link,service:t.class==='service'?sub:''});
      else if (WALK.has(t.class)) paths.push({...item,cls:t.class==='path' && item.cycleDesignated?'cycleway':t.class,sidewalk:sub==='sidewalk',crosswalk:sub==='crosswalk' || sub==='cycle_crossing'});
    }));
  }
  // A named street being rebuilt is still the street: whether it lies there yet is seen in the picture (gen/roads/network.js).
  const active=roads.filter(r=>!(r.construction && !(r.name && REBUILT.test(r.cls))) && !r.indoor);
  for (const r of active.filter(r=>r.tunnel && underDeck(r,active,rails))) {
    r.tunnel=false;
    r.passage=true;
  }
  // Keep bores out of the surface graph, its grading, land clearance and road paint.
  return {roads:active.filter(r=>!r.tunnel),tunnels:active.filter(r=>r.tunnel),paths:paths.filter(p=>!p.tunnel),rails};
}

// Check each mouth against raw terrain before the renderer lowers the
// lining. Stay inside the 64 m DEM halo. Use the chord between nearby
// approaches, or allow an uphill grade on longer bores.
export function coveredMouth(way,end,height,allowMapped=false) {
  const {points}=way,length=lengthOf(points),reach=Math.min(length,60);
  const start=height(...(end?points.at(-1):points[0]));
  const grade=length>60?.06:(height(...(end?points[0]:points.at(-1)))-start)/length;
  const clearance=way.cls==='service'?3.8:4.9;
  // For a confirmed subsurface road the DEM can follow the elevated
  // deck or a depressed approach. Require sustained relief even then.
  // The deck classifier still uses full clearance to keep open roads.
  const mapped=allowMapped && way.level<0 && length>=40 &&
    (way.tunnelFlags || way.facts?.tags?.tunnel==='yes');
  let run=0,relief=0;
  for (let d=5;d<reach;d+=5) {
    const {x,z}=pointAt(points,end?length-d:d);
    const cover=height(x,z)-(start+grade*d);
    run=cover>clearance+.5?run+1:0;
    relief=cover>(length>60?1.25:2)?relief+1:0;
    if (run>=3 || mapped && relief>=3) return true;
  }
  return false;
}

// A short underpass can be tagged both as a tunnel below and as a bridge above.
// Keep its lanes on the ground so the existing deck planner grades the crossing.
// Require daylight approaches at both ends so a short part of a long bore stays underground.
function underDeck(r,roads,rails,height) {
  const length=lengthOf(r.points);
  if (!r.complete || length>60 || length>32 && !height) return false;
  const across=b=>b.bridge && b.level>=r.level && overlaps(b.box,r.box,1) &&
    crossings(r.points,b.points).some(({s,sin})=>sin>.45 && s>1 && s<length-1);
  if (!rails.some(across) && !roads.some(across)) return false;
  if (length>32 && (coveredMouth(r,0,height) || coveredMouth(r,1,height))) return false;
  return [r.points[0],r.points.at(-1)].every(p=>roads.some(q=>q!==r && !q.tunnel && !q.bridge &&
    (dist(p,q.points[0])<1.5 || dist(p,q.points.at(-1))<1.5)));
}

// Packed OSM tags arrive after readWays. An explicit bore can resolve a short
// passage, but must never extend a linear tunnel flag over an open approach.
export function applyTunnelFacts(vectors,height) {
  // A multi-deck crossing can be wider than the short bridge heuristic.
  if (height) vectors.tunnels=vectors.tunnels.filter(r=>{
    if (!underDeck(r,vectors.roads,vectors.rails,height)) return true;
    vectors.roads.push({...r,tunnel:false,passage:true});
    return false;
  });
  vectors.roads=vectors.roads.filter(r=>{
    if (r.facts?.tags?.tunnel!=='yes' || r.bridge || r.tunnelFlags && !r.passage || underDeck(r,vectors.roads,vectors.rails,height)) return true;
    vectors.tunnels.push({...r,tunnel:true,passage:false});
    return false;
  });
}
