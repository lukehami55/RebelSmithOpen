// What surveys say of a street beyond its line: lanes, widths, sidewalks (OpenStreetMap, by way, ODbL like the rest of the map)
// and traffic (FHWA HPMS, public domain). Both are extras: one map tile (z14) is asked once for every worker and every visit, and what
// has not answered within PATIENCE is unknown, never "no lanes". A street takes its facts from one tile only, its home: the tile under
// the middle of the stretch it is read from, so every tile that holds the street knows the same of it.
import {agreedPhoto,locked} from './imagery-store.js';
import {sharedRead} from './requests.js';
import {latLonToTileXY} from './upstream-geo.js';
import {toGeo,toWorld} from './geography.js';
import {Keep} from './keep.js';
import {netFetch,RANK,tileGeo} from './net.js';
import {lengthOf,pointAt,project} from '../core/line.js';

const OSM='https://services6.arcgis.com/Do88DoK2xjTUCXd1/arcgis/rest/services/OSM_NA_Highways/FeatureServer/0/query';
const HPMS='https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/HPMS_National_2024_FullJoin_FHWA/FeatureServer/0/query';
// A tile waits longer for its photographs than for these (measured: facts never the last source a tile waited for), so a short limit
// bought no time and only made the same street come out with other lanes on another visit. Once sent, an answer is seen through and kept.
const Z=14,PATIENCE={osm:9000,hpms:11000},REST=60000,PAD=.0008;
const STREETS="highway IN ('motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','busway')";
const OSM_FIELDS='osm_id2,lanes,lanes_forward,lanes_backward,width,sidewalk,cycleway,surface';
const HPMS_FIELDS='F_SYSTEM,FACILITY_TYPE,THROUGH_LANES,DIR_THROUGH_LANES,PEAK_PARKING,LANE_WIDTH,MEDIAN_TYPE,MEDIAN_WIDTH,SHOULDER_WIDTH_R,SHOULDER_WIDTH_L,TURN_LANES_R,TURN_LANES_L,AADT,DIR_FACTOR,SPEED_LIMIT';

const count=v=>{const m=String(v ?? '').match(/^\s*(\d+)/);const n=m?Number(m[1]):NaN;return n>=1 && n<=12?n:undefined;};
/** Metres from an OSM width ("12", "12 m", "40'", "40 ft"). */
export function metres(v) {
  const s=String(v ?? '').trim(),n=parseFloat(s);
  if (!(n>0)) return undefined;
  const m=/'|ft|feet/.test(s)?n*.3048:n;
  return m>1.5 && m<60?m:undefined;
}
/** One OSM row: {lanes,fwd,back,width,sidewalk,cycleway,surface}. */
export function osmFacts(a) {
  const out={};
  const put=(k,v)=>{if (v!==undefined && v!==null && v!=='') out[k]=v;};
  put('lanes',count(a.lanes));put('fwd',count(a.lanes_forward));put('back',count(a.lanes_backward));put('width',metres(a.width));
  put('sidewalk',a.sidewalk);put('cycleway',a.cycleway);put('surface',a.surface);
  return out;
}
/** One HPMS row, in world metres. FACILITY_TYPE: 1 one-way, 2 two-way, 4 ramp, 6 the other direction of a divided road. */
export function hpmsLine(f,origin) {
  const a=f.attributes,paths=f.geometry?.paths ?? [];
  const ft=a.FACILITY_TYPE,lanes=a.THROUGH_LANES>0?a.THROUGH_LANES:undefined,aadt=a.AADT>0?a.AADT:undefined,ft2=ft===2;
  if (!lanes && !aadt) return null;
  const ft_=x=>x>0?x*.3048:undefined;
  return {lines:paths.map(p=>p.map(([lon,lat])=>toWorld(lat,lon,origin))).filter(p=>p.length>1),fsys:a.F_SYSTEM,ft,lanes,dirLanes:a.DIR_THROUGH_LANES>0?a.DIR_THROUGH_LANES:undefined,
    aadt,dir:a.DIR_FACTOR>0?a.DIR_FACTOR/100:ft2?.5:1,laneWidth:ft_(a.LANE_WIDTH),shoulderR:ft_(a.SHOULDER_WIDTH_R),shoulderL:ft_(a.SHOULDER_WIDTH_L),
    median:a.MEDIAN_TYPE>0?a.MEDIAN_TYPE:undefined,medianWidth:ft_(a.MEDIAN_WIDTH),turnL:a.TURN_LANES_L,turnR:a.TURN_LANES_R,parking:a.PEAK_PARKING,speed:a.SPEED_LIMIT>0?a.SPEED_LIMIT*.44704:undefined};
}

// Functional system HPMS gives each class of mapped street, give or take one.
const SYSTEM={motorway:[1,2],trunk:[1,3],primary:[2,4],secondary:[3,5],tertiary:[4,6],unclassified:[5,7],residential:[6,7],living_street:[7,7]};
/** The HPMS section that a mapped piece of street lies on, or null. Sections are a tenth of a mile or less: each point of the
 *  piece finds its own, and the piece takes what most of them say. */
const CELL=64;
/** Sections in cells of the ground, so a point asks only those near it. */
export function binLines(lines) {
  const bins=new Map();
  for (const h of lines) for (const line of h.lines) for (let i=1;i<line.length;i++) {
    const [ax,az]=line[i-1],[bx,bz]=line[i];
    for (let j=Math.floor((Math.min(az,bz)-40)/CELL);j<=Math.floor((Math.max(az,bz)+40)/CELL);j++) for (let k=Math.floor((Math.min(ax,bx)-40)/CELL);k<=Math.floor((Math.max(ax,bx)+40)/CELL);k++) {
      const key=k+','+j,list=bins.get(key);
      if (!list) bins.set(key,new Set([h]));else list.add(h);
    }
  }
  return (x,z)=>bins.get(Math.floor(x/CELL)+','+Math.floor(z/CELL)) ?? [];
}
export function conflate(road,lines,near=null) {
  const sys=SYSTEM[road.cls];
  if (!lines?.length || !sys) return null;
  const read=road.read ?? road.points,len=lengthOf(read);
  if (len<4) return null;
  const votes=new Map(),at=[.2,.35,.5,.65,.8].map(t=>pointAt(read,len*t));
  for (const p of at) {
    let best=null;
    for (const h of near?near(p.x,p.z):lines) {
      // A ramp is a ramp; a carriageway of a divided road may be read from the line between the two.
      if ((h.ft===4)!==Boolean(road.link) || !road.link && (h.fsys<sys[0]-1 || h.fsys>sys[1]+1)) continue;
      const reach=road.oneway && h.ft===2?32:10;
      for (const line of h.lines) {
        const q=project(line,p.x,p.z);
        if (!q || q.distance>reach || Math.abs(q.dx*p.dx+q.dz*p.dz)<.9) continue;
        const d=q.distance+(h.fsys<sys[0] || h.fsys>sys[1]?8:0);
        if (!best || d<best.d) best={d,h};
      }
    }
    if (best) {const k=`${best.h.lanes}|${best.h.aadt}`;votes.set(k,{h:best.h,n:(votes.get(k)?.n ?? 0)+1});}
  }
  const top=[...votes.values()].sort((a,b)=>b.n-a.n)[0];
  return top && top.n>=3?top.h:null;
}

/** Vehicles a day over all the lanes of one mapped piece; undefined where unknown. */
export function aadtOf(road,h) {
  if (!h?.aadt) return undefined;
  // A carriageway of a divided road carries its direction's share.
  return Math.round(road.oneway && h.ft===2?h.aadt*h.dir:h.aadt);
}

const failed=new Map();
async function patient(service,signal,work) {
  if (performance.now()-(failed.get(service) ?? -REST)<REST) throw new Error(`${service} is resting`);
  const controller=new AbortController(),until=AbortSignal.any([signal,controller.signal]),limit=PATIENCE[service];
  let timer=null;
  const late=()=>controller.abort(new DOMException('No answer in time','TimeoutError')),sent=()=>{timer??=setTimeout(late,limit);};
  try {return await work(until,sent);} catch (error) {
    if (!signal.aborted) failed.set(service,performance.now());
    throw error;
  } finally {clearTimeout(timer);}
}

export class RoadFacts {
  constructor() {
    this.pending=new Map();
    this.held=new Keep('road facts',{bytes:4e6,of:v=>v?.weight ?? 16});
  }
  /** Facts of one z14 map tile: {osm:Map(wayId->facts)|null, hpms:[raw rows]|null}, each null where unknown. */
  tile(x,y,signal) {
    const key=`${x},${y}`;
    if (this.held.has(key)) return this.held.get(key);
    return sharedRead(this.pending,key,signal,shared=>locked(`facts:${key}`,shared,async()=>{
      const [w,s,e,n]=tileGeo(Z,x,y),geo=[w,s,e,n];
      const ask=(service,url,fields,where,extra)=>agreedPhoto(`facts-${service},${Z},${x},${y}`,()=>patient(service,shared,async(until,sent)=>{
        const q=new URLSearchParams({f:'json',where,outFields:fields,geometry:[w-PAD,s-PAD,e+PAD,n+PAD].map(v=>v.toFixed(6)).join(),geometryType:'esriGeometryEnvelope',inSR:'4326',outSR:'4326',
          spatialRel:'esriSpatialRelIntersects',resultRecordCount:'4000',...extra});
        const r=await netFetch(`${url}?${q}`,{signal:until,geo,rank:RANK.points,limit:PATIENCE[service]+400,keep:true,whole:true,elsewhere:true,sent});
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const text=await r.text(),body=JSON.parse(text);
        if (body.error || !Array.isArray(body.features)) throw new Error(body.error?.message ?? 'no features');
        return new Blob([text],{type:'application/json'});
      }),shared,()=>true);
      const [osm,hpms]=await Promise.all([
        ask('osm',OSM,OSM_FIELDS,`(lanes IS NOT NULL OR lanes_forward IS NOT NULL OR width IS NOT NULL OR sidewalk IS NOT NULL OR cycleway IS NOT NULL) AND ${STREETS}`,{returnGeometry:'false'}),
        ask('hpms',HPMS,HPMS_FIELDS,'THROUGH_LANES>0 OR AADT>0',{returnGeometry:'true',geometryPrecision:'6',maxAllowableOffset:'0.00001'})]);
      const read=async b=>b?JSON.parse(await b.text()).features:null;
      const [o,h]=await Promise.all([read(osm),read(hpms)]);
      const out={osm:o && new Map(o.map(f=>[Number(f.attributes.osm_id2),osmFacts(f.attributes)])),hpms:h,weight:(osm?.size ?? 0)+(hpms?.size ?? 0)+64};
      this.held.set(key,out);
      return out;
    }));
  }
  /** Settles the map tiles over [west,south,east,north] ahead of need (scouts). */
  ahead([w,s,e,n],signal) {
    const [x0,y0]=latLonToTileXY(n,w,Z),[x1,y1]=latLonToTileXY(s,e,Z),jobs=[];
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) jobs.push(Promise.resolve(this.tile(x,y,signal)).catch(()=>null));
    return Promise.all(jobs);
  }
  /** Gives every road piece `facts` ({...osm, hpms}) or null; asked of each piece's home tile. */
  async join(roads,origin,signal) {
    const homes=new Map();
    for (const r of roads) {
      if (r.cls==='track' || r.service==='driveway' || r.service==='parking_aisle') continue;
      const read=r.read ?? r.points,p=pointAt(read,lengthOf(read)/2),[lat,lon]=toGeo(p.x,p.z,origin),[x,y]=latLonToTileXY(lat,lon,Z),key=`${x},${y}`;
      if (!homes.has(key)) homes.set(key,{x,y,roads:[]});
      homes.get(key).roads.push(r);
    }
    await Promise.all([...homes.values()].map(async ({x,y,roads:list})=>{
      const t=await Promise.resolve(this.tile(x,y,signal)).catch(error=>{signal.throwIfAborted();return null;});
      // Sections in metres, worked out once per tile and place.
      const place=origin.centerLat+','+origin.centerLon;
      let held=t?.hpms && t.place===place?t.held:null;
      if (t?.hpms && !held) {const lines=t.hpms.map(f=>hpmsLine(f,origin)).filter(Boolean);Object.assign(t,{place,held:held={lines,near:binLines(lines)}});}
      for (const r of list) {
        const osm=t?.osm?.get(r.osm),h=t?.hpms?conflate(r,held.lines,held.near):null;
        r.facts=t?.osm || t?.hpms?{...(osm ?? {}),known:{osm:Boolean(t.osm),hpms:Boolean(t.hpms)},hpms:h}:null;
        if (h) r.aadt=aadtOf(r,h);
      }
    }));
    return roads;
  }
}
