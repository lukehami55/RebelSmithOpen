// The businesses and landmarks round a point, from Overture's places archive, read in blocks of about seven
// kilometres (one request each: a block's tiles lie together in the archive) nearest first, kept small in the
// browser's cache, and searched here, off the page.
import {PMTiles,FetchSource,findTile,zxyToTileId} from 'pmtiles';
import {decodeMvtTile,latLonToTileXY} from '../data/upstream-geo.js';
import {MapSource} from '../data/sources.js';
import {withinLower48} from '../data/lower48.js';
import {kindOf,score} from './place-match.js';
import {metres} from '../game/nav/geo.js';

const BASES=['https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles','https://tiles.overturemaps.org'];
const STORE='rebelsmith-places-2',BLOCK=12,MOST=3.5e6,HELD=60;
const blocks=new Map(); // `${z}/${x}/${y}` -> records | Promise
let archive=null,release=null,store=null;

async function open() {
  if (archive) return archive;
  const map=new MapSource(()=>{});
  release ??=await map.release();
  store ??=await caches.open(STORE).catch(()=>null);
  for (;;) {
    let gone=0;
    for (const base of BASES) {
      const source=new FetchSource(`${base}/${release}/places.pmtiles`),p=new PMTiles(source);
      try {const header=await p.getHeader();return archive={p,source,header};} catch (error) {gone+=/40[34]|410/.test(error.message);}
    }
    const next=gone===BASES.length?await map.nextRelease(release,{signal:new AbortController().signal,count() {}}):null;
    if (!next) break;
    release=next;
  }
  throw new Error('places archive unreachable');
}
async function entry(a,id) {
  let o=a.header.rootDirectoryOffset,l=a.header.rootDirectoryLength;
  for (let d=0;d<4;d++) {
    const e=findTile(await a.p.cache.getDirectory(a.source,o,l,a.header),id);
    if (!e) return null;
    if (e.runLength>0) return e;
    o=a.header.leafDirectoryOffset+e.offset;l=e.length;
  }
  return null;
}
const gunzip=async bytes=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const parse=v=>{if (!v || typeof v==='object') return v ?? {};try {return JSON.parse(v) ?? {};} catch {return {};}};

/** Compact records of one block: [{n,b,c,t,lat,lon,k}] (name, brand, category, town, confidence). */
async function read(z,x,y) {
  const a=await open(),top=a.header.maxZoom,k=2**(top-z),cells=[];
  for (let j=0;j<k;j++) for (let i=0;i<k;i++) cells.push({tx:x*k+i,ty:y*k+j});
  // All at once: each lookup may wait for a directory of its own, and one after another they took seconds.
  const found=(await Promise.all(cells.map(async c=>({...c,e:await entry(a,zxyToTileId(top,c.tx,c.ty))})))).filter(c=>c.e);
  if (!found.length) return [];
  const lo=Math.min(...found.map(f=>f.e.offset)),hi=Math.max(...found.map(f=>f.e.offset+f.e.length));
  // A dense city's block is read in quarters, nearest... all of them, but none too large at once.
  if (hi-lo>MOST && z<top) {
    const parts=await Promise.all([[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>read(z+1,x*2+i,y*2+j)));
    return parts.flat();
  }
  const {data}=await a.source.getBytes(a.header.tileDataOffset+lo,hi-lo),out=[];
  for (const {e,tx,ty} of found) {
    let bytes=new Uint8Array(data,e.offset-lo,e.length);
    if (a.header.tileCompression===2) bytes=await gunzip(bytes);
    for (const f of decodeMvtTile(bytes,top,tx,ty,new Set(['place'])).place ?? []) {
      const t=f.tags,name=t['@name'];
      if (f.type!==1 || !name || /closed/.test(t.operating_status ?? '') || Number(t.confidence)<.35) continue;
      const brand=parse(t.brand).names?.primary ?? '',tax=parse(t.taxonomy),address=parse(t.addresses)?.[0] ?? {};
      const country=address.country ?? t.country ?? address.region?.match(/^([A-Z]{2})-/)?.[1];
      if ((country && String(country).toUpperCase()!=='US') || !withinLower48(...f.geom[0])) continue;
      out.push({n:name,b:brand===name?'':brand,c:[tax.primary ?? t.basic_category ?? '',...(tax.hierarchy ?? []).slice(-2)].join(' '),t:address.locality ?? '',s:address.region?.replace(/^US-/,'') ?? '',
        a:address.freeform ?? '',lat:+f.geom[0][0].toFixed(6),lon:+f.geom[0][1].toFixed(6),k:+Number(t.confidence).toFixed(2)});
    }
  }
  return out;
}
async function block(z,x,y) {
  const key=`${z}/${x}/${y}`;
  if (blocks.has(key)) {const v=blocks.get(key);blocks.delete(key);blocks.set(key,v);return v;}
  const job=(async()=>{
    await open();
    const url=`https://places.invalid/${release}/${key}`,held=await store?.match(url).catch(()=>null);
    if (held) return held.json();
    const list=await read(z,x,y);
    await store?.put(url,new Response(JSON.stringify(list))).catch(()=>{});
    return list;
  })();
  blocks.set(key,job);
  job.then(list=>{if (blocks.get(key)===job) blocks.set(key,list);},()=>blocks.delete(key));
  while (blocks.size>HELD) blocks.delete(blocks.keys().next().value);
  return job;
}
/** Blocks about a point in rings, nearest first. */
function rings(lat,lon,most) {
  const [cx,cy]=latLonToTileXY(lat,lon,BLOCK),out=[];
  for (let r=0;r<=most;r++) for (let y=cy-r;y<=cy+r;y++) for (let x=cx-r;x<=cx+r;x++) if (Math.max(Math.abs(x-cx),Math.abs(y-cy))===r) out.push({x,y,r});
  const n=2**BLOCK,centre=({x,y})=>({lon:(x+.5)/n*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/n)))*180/Math.PI});
  return out.sort((a,b)=>a.r-b.r || metres({lat,lon},centre(a))-metres({lat,lon},centre(b)));
}

let asked=0;
async function search({id,q,lat,lon,limit=14}) {
  const kind=kindOf(q),hits=new Map(),near={lat,lon};
  const send=done=>{
    if (asked!==id) return;
    const list=[...hits.values()].sort((a,b)=>b.score-a.score || a.m-b.m).slice(0,limit);
    postMessage({id,list,done});
  };
  // The block about the point, then the eight round it, then the next ring only while there is too little.
  const all=rings(lat,lon,2);
  for (let r=0;r<=2;r++) {
    if (asked!==id || r===2 && hits.size>=limit) break;
    await Promise.all(all.filter(b=>b.r===r).map(b=>block(BLOCK,b.x,b.y).then(list=>{
      for (const p of list) {
        const s=score(q,p,kind);
        if (!s) continue;
        const m=metres(near,p);
        // Nearer is better, the more so for a kind of place than for a name.
        hits.set(`${p.n}|${p.lat}|${p.lon}`,{...p,m,score:s+(kind?.45:.2)/(1+m/(kind?2500:9000))+p.k*.05});
      }
      send(false);
    },error=>{if (!r) throw error;})));
  }
  send(true);
}

/** Whoever is about a point, nearest first: the block it lies in, then those round it while there are too few. */
async function about({id,lat,lon,limit=8}) {
  const near={lat,lon},all=rings(lat,lon,2),found=[];
  for (let r=0;r<=2 && found.length<limit;r++) {
    const lists=await Promise.all(all.filter(b=>b.r===r).map(b=>block(BLOCK,b.x,b.y).catch(error=>{if (!r) throw error;return [];})));
    found.push(...lists.flat().filter(p=>p.t && p.s).map(p=>({...p,m:metres(near,p)})));
  }
  postMessage({id,list:found.sort((a,b)=>a.m-b.m).slice(0,limit),done:true});
}

self.onmessage=({data})=>{
  if (data.type==='about') {about(data).catch(error=>postMessage({id:data.id,error:String(error.message ?? error)}));return;}
  if (data.type==='search') {asked=data.id;search(data).catch(error=>postMessage({id:data.id,error:String(error.message ?? error)}));}
  else if (data.type==='warm') for (const b of rings(data.lat,data.lon,1).slice(0,data.count ?? 4)) block(BLOCK,b.x,b.y).catch(()=>{});
};
