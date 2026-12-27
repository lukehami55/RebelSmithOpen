// What surveys say of a street beyond its line: lanes, turn lanes, widths, walks, bike lanes, parking, crossings (OpenStreetMap, by way,
// ODbL like the rest of the map) and traffic, medians, shoulders (FHWA HPMS 2024, public domain, matched to OSM ways offline).
// Read from our own static files (assets/roads/<osm date>/, built by tools/roads): one file per z7 shard, read by byte ranges,
// one z12 bucket (about 7 km) at a time. The files never change, so every visit and every worker reads the same facts: nothing arrives late.
// A street takes its facts from one bucket only, its home: the bucket under the middle of the stretch it is read from.
import {abortableDelay,sharedRead} from './requests.js';
import {latLonToTileXY} from './upstream-geo.js';
import {toGeo,toWorld} from './geography.js';
import {Keep} from './keep.js';
import {netFetch,RANK,tileGeo} from './net.js';
import {lengthOf,pointAt} from '../core/line.js';
import {PAVE_VERSION,decodePave,paveOf} from './pave-facts.js';

// A new build is a new folder: what net.js keeps of a folder is kept for good.
const VERSION='osm-261203-detail-261215',TROLLEY='trolley-261205.json',Z=12,SZ=7,SIDE=1<<(Z-SZ);
let assets=null;
/** The app's assets/ directory, as the workers are told it (world/kits.js). */
export const roadFactsAssets=base=>{assets=base;};
const base=(version=VERSION)=>new URL(`roads/${version}/`,assets ?? new URL('/assets/',globalThis.location?.href ?? 'http://localhost/')).href;

const count=v=>{const m=String(v ?? '').match(/^\s*(\d+)/);const n=m?Number(m[1]):NaN;return n>=1 && n<=12?n:undefined;};
/** Metres from an OSM width ("12", "12 m", "40'", "40 ft"). */
export function metres(v) {
  const s=String(v ?? '').trim(),n=parseFloat(s);
  if (!(n>0)) return undefined;
  const m=/'|ft|feet/.test(s)?n*.3048:n;
  return m>1.5 && m<60?m:undefined;
}
/** "left|through;right|" -> [['left'],['through','right'],['none']], left to right. */
export function turnsOf(v) {
  if (v==null || v==='') return undefined;
  return String(v).split('|').map(l=>l.split(';').map(t=>t.trim() || 'none'));
}
const SIDE_KEYS=['left','right'];
/** [left,right] of a side-tagged key (sidewalk, cycleway, parking...), each undefined where silent. */
export function sidesOf(tags,key,{oneway=false,plain=true}={}) {
  const both=tags[`${key}:both`],all=plain?tags[key]:undefined,out=[undefined,undefined];
  if (all==='both') out.fill('yes');
  else if (all==='left' || all==='right') {out[all==='left'?0:1]='yes';out[all==='left'?1:0]='no';}
  else if (all==='none' || all==='no') out.fill('no');
  else if (all!==undefined) {if (oneway && key==='cycleway' && /^opposite/.test(all)) out[0]=all;else out.fill(all);}
  if (both!==undefined) out.fill(both);
  SIDE_KEYS.forEach((s,i)=>{const v=tags[`${key}:${s}`];if (v!==undefined) out[i]=v;});
  return out;
}
/** Parking each side: undefined (silent), 'no', or how cars stand ('parallel'|'diagonal'|'perpendicular'). Both tagging schemes. */
export function parkingOf(tags) {
  return SIDE_KEYS.map(s=>{
    const v=tags[`parking:${s}`] ?? tags['parking:both'],o=tags[`parking:${s}:orientation`] ?? tags['parking:both:orientation'];
    if (v!==undefined) return /^(no|separate)$/.test(v)?'no':/^(lane|street_side|on_kerb|half_on_kerb|shoulder|yes)$/.test(v)?o ?? 'parallel':undefined;
    const old=tags[`parking:lane:${s}`] ?? tags['parking:lane:both'];
    if (old===undefined) return undefined;
    return /^(no|no_parking|no_stopping|fire_lane|separate)$/.test(old)?'no':/^(parallel|diagonal|perpendicular)$/.test(old)?old:/marked|yes/.test(old)?'parallel':undefined;
  });
}
/** One way's OSM tags (raw keys) -> facts. */
export function osmFacts(t,road=null) {
  const out={};
  const put=(k,v)=>{if (v!==undefined && v!==null && v!=='') out[k]=v;};
  const oneway=road?Boolean(road.oneway):/^(yes|1|true|-1)$/.test(t.oneway ?? '') || t.junction==='roundabout';
  put('lanes',count(t.lanes));put('fwd',count(t['lanes:forward']));put('back',count(t['lanes:backward']));put('both',count(t['lanes:both_ways']));
  put('width',metres(t.width) ?? metres(t.est_width));put('surface',t.surface);
  const tf=turnsOf(t['turn:lanes:forward'] ?? (oneway?t['turn:lanes']:undefined)),tb=turnsOf(t['turn:lanes:backward']),tc=turnsOf(t['turn:lanes:both_ways']);
  if (tf || tb || tc) out.turns={forward:tf,backward:tb,both:tc};
  const pf=t['placement:forward'] ?? (oneway?t.placement:undefined);
  if (pf) out.placement=pf;
  const walk=sidesOf(t,'sidewalk'),bike=sidesOf(t,'cycleway',{oneway}),park=parkingOf(t);
  if (walk.some(v=>v!==undefined)) {out.walks=walk;put('sidewalk',t.sidewalk ?? t['sidewalk:both'] ?? (walk[0]===walk[1]?walk[0]:walk.map(v=>v ?? '?').join('/')));}
  if (bike.some(v=>v!==undefined)) {out.bikes=bike;put('cycleway',t.cycleway ?? t['cycleway:both'] ?? t['cycleway:right'] ?? t['cycleway:left']);}
  if (park.some(v=>v!==undefined)) out.parking=park;
  const sh=sidesOf(t,'shoulder');
  if (sh.some(v=>v!==undefined)) out.shoulders=sh;
  if (t.divider) put('divider',t.divider);
  if (t.lane_markings==='no') out.unmarked=true;
  const kmh=String(t.maxspeed ?? '').match(/^(\d+)\s*(mph)?/);
  if (kmh) put('speed',Number(kmh[1])*(kmh[2]?.44704:1/3.6));
  return out;
}
const HPMS_FIELDS=['f','ft','L','dl','lw','mt','mw','st','sr','sl','tl','tr','pk','a','df','sp','ac','bs'];
/** One HPMS row as the files keep it -> the record the reconcilers read. FACILITY_TYPE: 1 one-way, 2 two-way, 4 ramp, 6 the other direction. */
export function hpmsOf(row) {
  const a=Object.fromEntries(HPMS_FIELDS.map((k,i)=>[k,row[i] ?? undefined]));
  return {fsys:a.f,ft:a.ft,lanes:a.L,dirLanes:a.dl,aadt:a.a,dir:a.df?a.df/100:a.ft===2?.5:1,laneWidth:a.lw,shoulderType:a.st,shoulderR:a.sr,shoulderL:a.sl,
    median:a.mt,medianWidth:a.mw,turnL:a.tl,turnR:a.tr,parking:a.pk,speed:a.sp?a.sp*.44704:undefined,access:a.ac,structure:a.bs};
}

/** Vehicles a day over all the lanes of one mapped piece; undefined where unknown. */
export function aadtOf(road,h) {
  if (!h?.aadt) return undefined;
  // A carriageway of a divided road carries its direction's share.
  return Math.round(road.oneway && h.ft===2?h.aadt*h.dir:h.aadt);
}

/** Bucket JSON -> {ways:Map(id->{tags,hpms}), nodes:[{lat,lon,tags}], islands:[{tags,ring:[[lat,lon]...]}]}. */
export function decodeBucket(body,x,y) {
  const [west,,,north]=tileGeo(Z,x,y),geo=([dx,dy])=>[north-dy/1e6,west+dx/1e6];
  const ways=new Map(),hpms=body.h.map(hpmsOf);
  let id=0;
  for (const [d,o,h] of body.w) {
    id+=d;
    ways.set(id,{tags:body.o[o],hpms:h===-1?null:typeof h==='number'?hpms[h]:h.map(([x0,y0,x1,y1,k])=>({a:geo([x0,y0]),b:geo([x1,y1]),h:hpms[k]}))});
  }
  const nodes=[];
  for (let i=0,px=0,py=0;i<body.n.length;i+=3) {px+=body.n[i];py+=body.n[i+1];nodes.push({at:geo([px,py]),tags:body.o[body.n[i+2]]});}
  const islands=body.i.map(([o,r])=>{
    const ring=[];
    for (let i=0,px=0,py=0;i<r.length;i+=2) {px=i?px+r[i]:r[0];py=i?py+r[i+1]:r[1];ring.push(geo([px,py]));}
    return {tags:body.o[o],ring};
  });
  return {ways,nodes,islands};
}
/**
 * What all the inventory's runs along one way say of its left turns: 'centre' where some run has a continuous turn lane (TURN_LANES_L 3)
 * and none another answer, else undefined. Turn lanes are surveyed on sample sections only: a silent run between is unknown, not none.
 */
export function wayTurnOf(runs) {
  let centre=false;
  for (const {h} of runs) {
    if (!h?.turnL) continue;
    if (h.turnL!==3 || (h.median ?? 1)>2) return undefined;
    centre=true;
  }
  return centre?'centre':undefined;
}
/** The section of a way that crosses several: the run whose chord passes nearest the point. */
export function runAt(runs,lat,lon) {
  const k=Math.cos(lat*Math.PI/180);
  let best=null,bd=Infinity;
  for (const r of runs) {
    const ax=(r.a[1]-lon)*k,az=r.a[0]-lat,bx=(r.b[1]-lon)*k,bz=r.b[0]-lat,dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;
    const t=l>0?Math.max(0,Math.min(1,-(ax*dx+az*dz)/l)):0,d=Math.hypot(ax+dx*t,az+dz*t);
    if (d<bd-1e-12) {bd=d;best=r.h;}
  }
  return best;
}

// A signal that is not a junction's: flashing beacons, fire-station and ramp-meter lights, level crossings.
const NOT_JUNCTION=/^(blinker|emergency|ramp_meter|level_crossing|lane_control|traffic_lights_only_at_night)$/;
/** Is this surveyed point a traffic signal, the point the map puts at the junction or the crossing it stops traffic for? */
export const signalPoint=t=>t.highway==='traffic_signals'?!NOT_JUNCTION.test(t.traffic_signals ?? ''):
  t.crossing==='traffic_signals' || t['crossing:signals']==='yes' || t['crossing:signals']==='separate';
/**
 * The surveyed points (RoadFacts.points nodes) added to a tile's point lists ({signals, stops, crossings}, as data/vectors.js reads them from
 * the map): every OSM signal, signalised crossing, stop and give-way sign and crossing, the country over. A point the map already gave (within
 * 1.5 m, the same kind) is not added twice; the survey's tags join it.
 */
export function addSurveyed(lists,nodes) {
  const put=(list,point,kind,tags)=>{
    const same=list.find(q=>q.kind===kind && Math.hypot(q.point[0]-point[0],q.point[1]-point[1])<1.5);
    if (same) same.tags={...tags,...same.tags};else list.push({point,kind,tags,surveyed:true});
  };
  for (const {x,z,tags:t} of nodes) {
    const point=[x,z];
    if (signalPoint(t)) put(lists.signals,point,'traffic_signals',t);
    if (t.highway==='stop' || t.highway==='give_way') put(lists.stops,point,t.highway,t);
    if ((t.highway==='crossing' || t.crossing && !t.highway && !t.railway) && t.crossing!=='no') put(lists.crossings,point,'crossing',t);
  }
  return lists;
}

async function gunzip(buffer) {
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}
const EMPTY={ways:new Map(),nodes:[],islands:[],weight:64};

// These files are the page's own, and a street without them is guessed at: one that does not come is asked for twice more, of the server
// itself (a browser keeps refusals too), while the tile's other sources are on their way. Not after so long: then the tile is made again later.
const WAITS=[700,2500],PATIENCE=9000;
async function insist(read,signal=null) {
  const began=performance.now();
  for (let n=0;;n++) try {return await read(n?'reload':undefined);}
  catch (error) {
    signal?.throwIfAborted();
    if (n>=WAITS.length || performance.now()-began>PATIENCE) throw error;
    await (signal?abortableDelay(WAITS[n],signal):new Promise(done=>{setTimeout(done,WAITS[n]);}));
  }
}

const NO_PAVE={rows:[],lines:[],cells:new Map(),weight:64};
export class RoadFacts {
  /** pave: the files of the pavement inventory (pave-facts.js) in place of the street facts; a RoadFacts holds one of those itself. */
  constructor(pave=false) {
    this.version=pave?PAVE_VERSION:VERSION;this.empty=pave?NO_PAVE:EMPTY;
    this.decode=pave?(body,x,y)=>{const [west,,,north]=tileGeo(Z,x,y);return decodePave(body,west,north);}:decodeBucket;
    this.pave=pave?null:new RoadFacts(true);
    this.pending=new Map();
    this.held=new Keep(pave?'pavement facts':'road facts',{bytes:pave?3e6:6e6,of:v=>v?.weight ?? 16});
    this.rows=new Keep('road index rows',{count:128,of:()=>SIDE*8});
    this.list=null;
  }
  range(url,from,length,signal,geo) {return insist(()=>this.part(url,from,length,signal,geo),signal);}
  async part(url,from,length,signal,geo) {
    const r=await netFetch(url,{signal,geo,rank:RANK.streets,limit:20000,keep:true,whole:true,headers:{range:`bytes=${from}-${from+length-1}`}});
    if (r.status!==206 && r.status!==200) throw new Error(`road facts HTTP ${r.status}`);
    const b=await r.arrayBuffer();
    // A server that ignores ranges sends the whole file.
    return r.status===200 && b.byteLength>length?b.slice(from,from+length):b;
  }
  // The list of shards, the wired ways and the rows of an index serve every tile: they are read without the signal of the one that asked
  // first, or a tile given up on the way would take the lanes of all that wait with it.
  shards() {
    return this.list ??= insist(async cache=>{
      const r=await netFetch(base(this.version)+'manifest.json',{rank:RANK.streets,limit:20000,keep:true,whole:true,cache});
      if (!r.ok) throw new Error(`road facts manifest HTTP ${r.status}`);
      return new Set((await r.json()).shards);
    }).catch(error=>{this.list=null;throw error;});
  }
  /** OSM ways under trolleybus wires, the country over (assets/roads/trolley-*.json, OSM, built with Overpass): a Set of way ids. */
  trolleys() {
    return this.wires ??= insist(async cache=>{
      const r=await netFetch(new URL(`../${TROLLEY}`,base()).href,{rank:RANK.streets,limit:20000,keep:true,whole:true,cache});
      if (!r.ok) throw new Error(`trolley ways HTTP ${r.status}`);
      return new Set((await r.json()).ways);
    }).catch(error=>{this.wires=null;throw error;});
  }
  /** One z12 bucket: {ways, nodes, islands}; empty where the survey holds nothing (outside the country). Throws when unknown. */
  bucket(x,y,signal) {
    const key=`${x},${y}`;
    if (this.held.has(key)) return this.held.get(key);
    return sharedRead(this.pending,key,signal,async shared=>{
      const sx=x>>(Z-SZ),sy=y>>(Z-SZ),name=`${sx}-${sy}`,url=`${base(this.version)}${SZ}-${name}.rfx`,geo=tileGeo(Z,x,y);
      let out=this.empty;
      if ((await this.shards()).has(name)) {
        const rowKey=`${name}:${y%SIDE}`;
        let row=this.rows.get(rowKey);
        if (!row) {
          row=this.range(url,8+(y%SIDE)*SIDE*8,SIDE*8,null,geo).then(b=>new Uint32Array(b));
          this.rows.set(rowKey,row);
          row.catch(()=>{if (this.rows.get(rowKey)===row) this.rows.delete(rowKey);});
        }
        const index=await row,at=index[(x%SIDE)*2],length=index[(x%SIDE)*2+1];
        if (length) {
          const body=await gunzip(await this.range(url,at,length,shared,geo));
          out={...this.decode(body,x,y),weight:length*(this.pave?6:16)+64};
        }
      }
      this.held.set(key,out);
      return out;
    });
  }
  /** Settles the buckets over [west,south,east,north] ahead of need (scouts). */
  ahead([w,s,e,n],signal) {
    const [x0,y0]=latLonToTileXY(n,w,Z),[x1,y1]=latLonToTileXY(s,e,Z),jobs=[];
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) for (const facts of [this,this.pave]) jobs.push(Promise.resolve(facts?.bucket(x,y,signal)).catch(()=>null));
    return Promise.all(jobs);
  }
  /** Surveyed points and islands over [west,south,east,north], in world metres: {nodes:[{x,z,tags}], islands:[{tags,outer}]}. */
  async points([w,s,e,n],origin,signal) {
    const [x0,y0]=latLonToTileXY(n,w,Z),[x1,y1]=latLonToTileXY(s,e,Z),nodes=[],islands=[],seen=new Set();
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
      const b=await this.bucket(x,y,signal);
      for (const p of b.nodes) if (p.at[0]>=s && p.at[0]<=n && p.at[1]>=w && p.at[1]<=e) {const [px,pz]=toWorld(p.at[0],p.at[1],origin);nodes.push({x:px,z:pz,tags:p.tags});}
      for (const i of b.islands) {
        const k=i.ring.map(String).join();
        if (seen.has(k) || !i.ring.some(([la,lo])=>la>=s && la<=n && lo>=w && lo<=e)) continue;
        seen.add(k);islands.push({tags:i.tags,outer:i.ring.map(([la,lo])=>toWorld(la,lo,origin))});
      }
    }
    return {nodes,islands};
  }
  /** The pavement inventory's word alone (facts.pave) for roads seen from afar; a road that has facts keeps them. */
  async stones(roads,origin,signal) {
    await Promise.all(roads.map(async r=>{
      if (r.facts?.pave || r.cls==='service' || r.cls==='track' || r.bridge) return;
      const read=r.read ?? r.points,p=pointAt(read,lengthOf(read)/2),pave=paveOf(await this.pave.bucket(...latLonToTileXY(...toGeo(p.x,p.z,origin),Z),signal),r,p,origin);
      if (pave) r.facts={...r.facts,pave};
    }));
  }
  /**
   * Gives every road piece `facts` (see osmFacts, plus tags, hpms, known) or null; asked of each piece's home bucket. The three files are
   * read on their own, so the loss of one does not lose the others: returns the names of those that did not come ('road facts', the lanes;
   * 'pavement facts'; 'trolley wires').
   */
  async join(roads,origin,signal) {
    const homes=new Map();
    for (const r of roads) {
      if (r.cls==='track' || r.service==='driveway' || r.service==='parking_aisle') continue;
      const read=r.read ?? r.points,p=pointAt(read,lengthOf(read)/2),[lat,lon]=toGeo(p.x,p.z,origin),[x,y]=latLonToTileXY(lat,lon,Z),key=`${x},${y}`;
      if (!homes.has(key)) homes.set(key,{x,y,roads:[]});
      homes.get(key).roads.push({r,lat,lon,p});
    }
    const lost=new Set(),or=async(name,job)=>{try {return await job;} catch {signal.throwIfAborted();lost.add(name);return null;}};
    const wires=or('trolley wires',this.trolleys());
    await Promise.all([...homes.values()].map(async ({x,y,roads:list})=>{
      const [b,stones,wired]=await Promise.all([or('road facts',this.bucket(x,y,signal)),or('pavement facts',this.pave.bucket(x,y,signal)),wires]);
      for (const {r,lat,lon,p} of list) {
        if (!b) {
          const pave=stones && r.cls!=='service' && !r.bridge?paveOf(stones,r,p,origin):null;
          if (pave) r.facts={...r.facts,pave};
          continue;
        }
        const way=r.osm?b.ways.get(r.osm):null,h=Array.isArray(way?.hpms)?runAt(way.hpms,lat,lon):way?.hpms ?? null;
        r.facts={...(way?osmFacts(way.tags,r):{}),tags:way?.tags ?? {},known:{osm:true,hpms:true},hpms:h,...(Array.isArray(way?.hpms) && wayTurnOf(way.hpms)?{wayTurn:'centre'}:{})};
        const pave=!stones || r.cls==='service' || r.bridge?null:paveOf(stones,r,p,origin);
        if (pave) r.facts.pave=pave;
        if (r.osm && wired?.has(r.osm)) r.facts.trolley=true;
        // A roundabout's ways run one way round it (OSM: junction=roundabout implies oneway=yes) though the map may not say so.
        if (way?.tags?.junction==='roundabout' && !r.oneway && way.tags.oneway!=='no' && r.cls!=='service') r.oneway=way.tags.oneway==='-1'?-1:1;
        if (h) r.aadt=aadtOf(r,h);
      }
    }));
    return [...lost];
  }
}
