// Aerial imagery as evidence (it is never drawn). Nearby: USDA NAIP at full
// resolution with near infrared, from the Forest Service or The National Map. Far away, or when NAIP
// does not answer: the cached USGS basemap.
import {etaOf} from '../world/arrival.js';
import {geoBounds} from './geography.js';
import {surveyKey} from './frame.js';
import {sharedRead} from './requests.js';
import {arriving,hurried} from './hurry.js';
import {netFetch,netSpoke,RANK,tileGeo} from './net.js';
import {UNKNOWN,agreedMosaic,agreedPair,agreedPhoto,currentVisit,heldPair,locked} from './imagery-store.js';
import {Keep} from './keep.js';
import {decoded} from './decode-log.js';

// Three services carry NAIP, but not the same survey: the Forest Service's NAIP_plus on the federal GeoPlatform holds the newest
// flight, in no state an older one than the other two and in twelve a newer (the catalogues, December 2026), so no year need be asked for
// (Plymouth MN: the sharp 2023 flight, the one the node tools and the audit aerials read), The National Map's two an older, softer
// one (other cars; hatching only a pale box). Raced, a block took whichever answered first, and every reading of the photograph
// (stalls, hatches, islands, paint) changed with it. So they are asked in this fixed order, never raced: the next only once the one
// before has really failed (refused again and again, a band left out, twice no answer in PATIENCE), and colour and infrared always from one
// service. A first service that only rests a moment after some refusals (net-queue.js) is waited for: a block that happened to be asked in that
// moment would else show another year than its neighbours, and than itself on the next visit. Only the shared network queue tracks outages. A bad block never blacklists a survey for its neighbours.
// GeoPlatform answers 403 to a browser that calls itself headless: our tools respect that and show the next server's photo.
// Beside a state line the first service holds two flights of one spot and shows whichever lies further north-west: the newest is asked
// for (The National Map's two give that of themselves). It is the same one request, and takes no longer. But the service puts how sharp a flight is
// before any field it is asked to sort by, and in rising order the coarse one first: 2022 at .6 m lay over 2023 at .3 m. So falling order, from
// nought: the sharper flight first, and of two alike the later year (34 state-line blocks: the newer one at 33, before at 10).
const NEWEST='&mosaicRule='+encodeURIComponent(JSON.stringify({mosaicMethod:'esriMosaicAttribute',sortField:'year',sortValue:'0',ascending:false,mosaicOperation:'MT_FIRST'}));
const SERVERS=[
  ['GeoPlatformNAIP','https://imagery.geoplatform.gov/iipp/rest/services/NAIP/NAIP_plus/ImageServer/exportImage',NEWEST],
  ['USGSNAIPImagery','https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage'],
  ['USGSNAIPPlus','https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'],
].map(([name,url,rule=''])=>({name,url,rule}));
/** The survey every block should read; one from another service is remembered for a week, as finished tiles are (imagery-store.js). */
export const PREFERRED=SERVERS[0].name;
// How long the first service's rest after a burst of refusals is waited out, ms: its first rest (net-queue.js), not the longer ones after it.
// Then it is down, and every block of a cold arrival would pay for asking on.
const REST=3000;
const TILES='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile';
export const BLOCK=512, BLOCK_PAD=16;

// JPEG export has no acquisition date. A mixed mosaic, overview, or incomplete
// catalogue answer cannot reliably date the picture.
// A tile's houses wait for the year, and it is asked of the same service as the photographs: behind those that hang it once stood in line for
// up to fifty seconds, for its limit counts from when it is sent. So it has YEAR ms in all where the service says nothing to anybody, and
// where it does answer others, YEAR_SLOW (behind the loading screen YEAR_ARRIVING). One known to be silent is not asked. A tile made
// without says so, and is made again (building-dates.js).
const YEAR=3500,YEAR_SLOW=7000,YEAR_ARRIVING=15000;
function yearWait(server,signal) {
  const controller=new AbortController(),began=performance.now(),most=arriving()?YEAR_ARRIVING:YEAR_SLOW;
  let timer=null,over=false;
  const look=async()=>{
    const ago=await netSpoke(server.url),left=Math.min(YEAR-ago,began+most-performance.now());
    if (over) return;
    if (left>0) timer=setTimeout(look,left);
    else controller.abort(new DOMException('The year did not come in time','TimeoutError'));
  };
  timer=setTimeout(look,YEAR);
  return {signal:AbortSignal.any([signal,controller.signal]),done() {over=true;clearTimeout(timer);}};
}
/** -> the year; null where it cannot be told; undefined while the catalogue does not answer. */
export async function flightYear(block,origin,signal,{again=false}={}) {
  const server=SERVERS.find(s=>s.name===block.survey);
  if (!server) return null;
  if (!again && resting(server)) return UNKNOWN;
  const name='flight,'+block.survey+','+block.stamp,wait=again?{signal,done() {}}:yearWait(server,signal);
  const blob=await locked(name,wait.signal,()=>agreedPhoto(name,async()=>{
    const geo=geoBounds(block.bounds,origin),[xmin,ymin,xmax,ymax]=geo;
    const geometry=JSON.stringify({xmin,ymin,xmax,ymax,spatialReference:{wkid:4326}});
    const query=new URLSearchParams({f:'json',where:'Category=1',geometry,geometryType:'esriGeometryEnvelope',
      inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'Year',returnGeometry:false});
    const response=await netFetch(server.url.replace(/exportImage$/,'query?')+query,{signal:wait.signal,geo,rank:RANK.photo,limit:again?15000:YEAR,elsewhere:!again});
    if (!response.ok) throw new Error(`NAIP catalogue HTTP ${response.status}`);
    const data=await response.json(),rows=data.features;
    if (data.error) throw new Error('NAIP catalogue refused');
    if (!rows?.length || data.exceededTransferLimit) return null;
    const dates=rows.map(({attributes:a})=>Number(a.year ?? a.Year));
    return dates.every(y=>y===dates[0] && y>=1990 && y<2100)?new Blob([String(dates[0])]):null;
  },signal,()=>true)).catch(error=>{signal.throwIfAborted();if (!wait.signal.aborted) throw error;return UNKNOWN;}).finally(()=>wait.done());
  return blob?Number(await blob.text()):blob;
}

// The network worker keeps the services' queues; this only bounds what one worker holds at once (pairs: colour and infrared).
const LIMIT=20;
let active=0,focus={x:0,z:0};
const waiting=[];
/** Re-evaluate queued blocks against the latest road, heading and speed. */
export const setImageryFocus=player=>{focus=player;};
async function turn(signal,bounds,work) {
  if (active>=LIMIT) await new Promise((resolve,reject)=>{
    const entry={resolve,bounds};
    waiting.push(entry);
    signal.addEventListener('abort',()=>{const i=waiting.indexOf(entry);if (i>=0) {waiting.splice(i,1);reject(signal.reason);}},{once:true});
  });
  active++;
  try {return await work();}
  finally {
    active--;
    let best=-1,least=Infinity;
    waiting.forEach((w,i)=>{const d=etaOf(w.bounds,focus);if (d<least) {least=d;best=i;}});
    if (best>=0) waiting.splice(best,1)[0].resolve();
  }
}

// What is known of each service at this place: when it last answered (at), how often in a row it has failed (lost), and until when it is
// left alone (rest). Photographs are decoration: with every one of their services refusing, or saying nothing at all, the blocks of a
// route each waited them out one after the other, two minutes, and the loading was given up (2 January 2027). So one that has failed
// STRIKES requests in a row, each asked again already by net-worker.js, or brought a waiting player nothing (whileWaited), is not asked for
// every further block: what stands in for it is taken at once, and it is asked again after REST_AFTER, and for tiles made again.
// This is the one place where it is known whether a service is silent: behind the loading screen (whileWaited) and on the way (attempt).
const STRIKES=6,REST_AFTER=60000,ALIVE=20000;
let known=new Map(),knownOf='';
function healthOf(server) {
  if (knownOf!==currentVisit()) {known=new Map();knownOf=currentVisit();}
  if (!known.has(server.name)) known.set(server.name,{at:-Infinity,lost:0,rest:-Infinity});
  return known.get(server.name);
}
const resting=server=>performance.now()<healthOf(server).rest,alive=server=>performance.now()-healthOf(server).at<ALIVE;
const leave=(server,ms=REST_AFTER)=>{const h=healthOf(server);h.rest=performance.now()+ms;h.lost=0;};
// An answer that is no photograph (none here, a band left out, refused to this browser) is an answer. An error of the service or the line is not.
function heard(server,answered,ms) {
  const h=healthOf(server);
  if (answered) Object.assign(h,{at:performance.now(),lost:0,rest:-Infinity});
  else if (++h.lost>=STRIKES) leave(server,ms);
}
const broken=status=>status>=500 || status===429 || status===408;

// One photograph from one server. A refusal is asked of it again (net-worker.js) before the next server is.
async function ask(server,query,signal,limit,again,sent=null) {
  const response=await netFetch(`${server.url}?${query}${server.rule}`,{signal,limit,sent,geo:query.get('bbox').split(',').map(Number),rank:RANK.photo,elsewhere:again?false:server===SERVERS[0]?REST:true})
    .catch(error=>{if (!signal.aborted) heard(server,false);throw error;});
  heard(server,!broken(response.status));
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`NAIP HTTP ${response.status}`);
  const blob=await response.blob();
  const bitmap=await createImageBitmap(blob);
  try {
    const sample=readPixels(bitmap,256);
    if (bandMissing(sample)) throw new Error('NAIP band missing');
    if (blank(sample)) throw Object.assign(new Error('NAIP blank image'),{none:true});
    validated.set(blob,bitmap);
  } catch (error) {bitmap.close();throw error;}
  blob.from=server.name;
  return blob;
}
/** The services sometimes leave one band out of part of a picture: there everything turns teal, or all of it alive. */
export function bandMissing(data) {
  let lost=0,n=0;
  for (let i=0;i<data.length;i+=4) {
    n++;
    const low=(data[i]<3)+(data[i+1]<3)+(data[i+2]<3);
    // Infrared is truly nought over water and in deep shade: only where the other two are well lit is it missing.
    if (low===1 && data[i]+data[i+1]+data[i+2]-Math.max(data[i],data[i+1],data[i+2])>100) lost++;
  }
  return lost>n*.004;
}
function blank(data) {
  // Over water infrared alone can be black. Reject an image only if all channels are flat.
  for (let channel=0;channel<3;channel++) {
    let low=255,high=0;
    for (let i=channel;i<data.length;i+=388) {
      low=Math.min(low,data[i]);high=Math.max(high,data[i]);
      if (high-low>=20) return false;
    }
  }
  return true;
}
/**
 * Colour and infrared of one block, both from the first server in the fixed order that gives both: {rgb, cir}. Where none gives
 * both, colour alone from the first that gave it ({rgb, cir:null, lost}); a mix of two surveys is never made.
 * sure: every server asked before it answered, and has no picture here. Else the one given only stands in for a better one.
 * One that stands in and is slow is not let go when the next is asked: The National Map's two show one flight, each takes anything from
 * three seconds to forty, and what was thrown away after nineteen left every fourth place without infrared. The first of them that is
 * whole is taken; if that is the later one, the tile made again asks for the earlier (request, below), so a place ends on one picture.
 */
async function inOrder(list,rgbQuery,cirQuery,signal,again,bounds) {
  const jobs=[];
  let passed=false;
  try {
    for (const server of list) {
      signal.throwIfAborted();
      if (!again && resting(server)) {passed=true;continue;}
      const job=attempt(server,rgbQuery,cirQuery,signal,again,bounds);
      jobs.push(job);
      await Promise.race([job.over,...jobs.map(j=>j.whole),...(again?[]:[job.slow])]);
      signal.throwIfAborted();
      if (jobs.some(j=>j.pair)) break;
    }
    if (jobs.length && !jobs.some(j=>j.pair)) await Promise.race([Promise.all(jobs.map(j=>j.over)),...jobs.map(j=>j.whole)]);
    signal.throwIfAborted();
    const at=jobs.findIndex(j=>j.pair),none=n=>!passed && jobs.slice(0,n).every(j=>j.none);
    if (at>=0) return {...jobs[at].pair,sure:none(at)};
    const partial=jobs.find(j=>j.colour);
    if (partial) return {rgb:partial.colour,cir:null,lost:partial.error};
    throw Object.assign(jobs.at(-1)?.error ?? new Error('NAIP service went down'),{none:none(jobs.length)});
  } finally {
    const won=jobs.find(j=>j.pair);
    for (const j of jobs) j.stop(Boolean(won) && won!==j);
  }
}
/** One server's colour and infrared, asked at once. over: it has said its last word; whole: resolves only when both are there; slow: it has owed an answer for so long that the next is asked beside it. */
function attempt(server,rgbQuery,cirQuery,signal,again,bounds) {
  const controller=new AbortController(),until=AbortSignal.any([signal,controller.signal]),limit=patienceWith(server,again),job={bounds,pair:null,colour:null,error:null,none:false};
  const first=server.name===PREFERRED,begun=performance.now();
  let timer=null,tell,left=0,asking=false;
  job.slow=new Promise(done=>{tell=()=>{quiet.waiting.delete(job);done();};});
  job.tell=()=>tell();
  // Of the first service: has it gone quiet? Asked again whenever that may have changed.
  const look=(certain=false)=>{
    clearTimeout(timer);
    const now=performance.now(),after=besideFirst(),last=left?left+BACKUP:Infinity;
    // A service that says nothing keeps its line full: what stands in that line goes elsewhere too, later.
    const due=Math.max(left?left+after:begun+3*after,healthOf(server).at+after);
    if (resting(server) || now>=last) tell();
    else if (now<due) timer=setTimeout(()=>look(),Math.min(due,last)-now);
    else {
      if (left) timer=setTimeout(()=>look(),last-now);
      if (quiet.scout || asking) return;
      // Is it the service that is silent, or this worker that was too busy to hear it?
      if (!certain) {
        asking=true;
        netSpoke(server.url).then(ago=>{asking=false;const h=healthOf(server);h.at=Math.max(h.at,performance.now()-ago);if (quiet.waiting.has(job)) look(true);});
        return;
      }
      // The farthest of them: should the first answer a moment later after all, the ground at the player's feet stays on one service.
      quiet.scout=[...quiet.waiting.keys()].reduce((a,b)=>etaOf(b.bounds,focus)>etaOf(a.bounds,focus)?b:a,job);
      quiet.since=now;quiet.scout.tell();
    }
  };
  const sent=()=>{if (left) return;left=performance.now();if (!first) timer=setTimeout(tell,BACKUP);else if (!again) look();};
  if (first && !again) {quiet.waiting.set(job,look);look();}
  // Without colour the infrared is no use: its wait is cut short.
  const rgb=ask(server,rgbQuery,until,limit,again,sent).catch(error=>{controller.abort();throw error;}),cir=ask(server,cirQuery,until,limit,again,sent);
  job.over=Promise.allSettled([rgb,cir]).then(([colour,infrared])=>{
    if (first && infrared.status==='fulfilled') {took.push(performance.now()-left);if (took.length>8) took.shift();}
    if (colour.status==='fulfilled') job.colour=colour.value;
    if (colour.status==='fulfilled' && infrared.status==='fulfilled') job.pair={rgb:colour.value,cir:infrared.value};
    else {job.error=colour.reason ?? infrared.reason;job.none=Boolean(colour.reason?.none);}
  });
  job.whole=new Promise(done=>{job.over.then(()=>{if (job.pair) done();});});
  job.stop=beaten=>{
    clearTimeout(timer);quiet.waiting.delete(job);
    const scout=quiet.scout===job;
    if (scout) {
      quiet.scout=null;
      // The next one brought its pair and the first has still said nothing: it is left alone.
      if (beaten && healthOf(server).at<quiet.since) leave(server);
    }
    // One question to a silent service stays open: its answer is for no tile, but it tells that it is back, and how long it takes now.
    if (first && beaten && resting(server) && !quiet.ear) {quiet.ear=job;job.over.then(()=>{quiet.ear=null;});}
    else controller.abort();
    if (scout) wake();
  };
  return job;
}
// Someone waits behind the loading screen: the services are asked in the same order, and the first that has both is taken, but one that
// says nothing for SILENT ms is not waited out before the next is asked beside it. After ENOUGH ms the best there is then is taken: the
// first in the order, or colour alone, or nothing, and the block is made of the mosaic. One that has answered lately is only slow, not
// down: it has until SLOW_ENOUGH, and nobody else is asked meanwhile. What only stands in is made again out of sight (world/mend.js).
const SILENT=6000,ENOUGH=15000,SLOW_ENOUGH=30000,LOOK=500;
async function whileWaited(rgbQuery,cirQuery,signal) {
  const began=performance.now(); // (its turn has come: waiting in line behind other blocks is no silence of the service)
  const list=SERVERS.filter(server=>!resting(server)),asked=[],over=new AbortController(),until=AbortSignal.any([signal,over.signal]);
  let wake=()=>{};
  const begin=server=>{
    const t={server,at:performance.now(),colour:null,pair:null,error:null,done:false},own=new AbortController(),both=AbortSignal.any([until,own.signal]),limit=patienceWith(server,false);
    asked.push(t);
    // Without colour the infrared is no use: its wait is cut short.
    const rgb=ask(server,rgbQuery,both,limit,false).then(blob=>t.colour=blob).catch(error=>{own.abort();throw error;}),cir=ask(server,cirQuery,both,limit,false);
    Promise.allSettled([rgb,cir]).then(([a,b])=>{
      if (a.value && b.value) t.pair={rgb:a.value,cir:b.value};
      t.error=a.reason ?? b.reason;t.done=true;wake();
    });
  };
  // Have all that come before this one (or all there are) answered, and have no picture here?
  const sure=server=>SERVERS.slice(0,server?SERVERS.indexOf(server):undefined).every(s=>asked.find(t=>t.server===s)?.error?.none);
  try {
    for (;;) {
      signal.throwIfAborted();
      const now=performance.now(),open=asked.findIndex(t=>!t.done),good=asked.findIndex(t=>t.pair),last=asked.at(-1),next=list[asked.length];
      if (good>=0 && (open<0 || good<open)) return {...asked[good].pair,sure:sure(asked[good].server)};
      if (next && (!last || last.done || now-last.at>SILENT && !alive(last.server))) {begin(next);continue;}
      if (open<0) break;
      if (now-began>(asked.some(t=>!t.done && alive(t.server))?SLOW_ENOUGH:ENOUGH)) break;
      await new Promise(done=>{const timer=setTimeout(done,LOOK);wake=()=>{clearTimeout(timer);done();};});
    }
    const good=asked.findIndex(t=>t.pair),some=asked.find(t=>t.colour);
    if (good>=0) return {...asked[good].pair,sure:sure(asked[good].server)};
    if (some) return {rgb:some.colour,cir:null,lost:some.error,sure:false};
    throw Object.assign(new Error(asked.at(-1)?.error?.message ?? 'no photo service answers'),{none:sure()});
  } finally {
    over.abort();
    // Not one answer for this block, nor for any other at this place: the next ones do not wait for it again. One that has answered here
    // before is not left alone for a single block: what it owes counts as failed (the refusals count already). Nor is one asked only just now.
    if (!signal.aborted) for (const t of asked) if (!t.colour && (t.done || performance.now()-t.at>2000)) {
      if (healthOf(t.server).at===-Infinity) leave(t.server);
      else if (!t.done) {heard(t.server,false);heard(t.server,false);}
    }
  }
}
// How long one request may take, ms. A service that takes twenty seconds on a busy evening is not down, and what it has begun is not thrown
// away: asked anew it takes as long again. (One that does not answer at all is known by net-queue.js Health.)
const PATIENCE=45000;
// One that only stands in while the first is down gets less: it has six places, one that hangs in them holds up every tile behind it, and
// what is made on it is made again anyway (measured with the first one down, driving at 14 m/s: a third fewer tiles stood with 45 s).
// So the next is asked beside it after BACKUP, and both are given up when that one has had as long.
const BACKUP=19000,LAST=SERVERS.at(-1).name;
// The first service answers in two seconds or so, ninety-eight times in a hundred within four. Once it has answered nothing at all for QUIET,
// or for twice as long as it lately took, one block asks the next beside it; when that one has brought its pair and the first is still quiet,
// the others do so too, until it is heard again. (A computer that stalls gets all its answers late and at once: that is no silence, and
// nobody is asked twice for it.) So it is on the way; who waits behind the loading screen is served by whileWaited. The whole PATIENCE used to pass before that, and the player stood before the loading screen for it.
const QUIET=8000,took=[];
// scout: the block that tries the next, since when; ear: the one still listening to a service that is left alone
const quiet={scout:null,since:0,ear:null,waiting:new Map()};
const wake=()=>{for (const look of [...quiet.waiting.values()]) look();};
export const besideFirst=(list=took)=>Math.min(BACKUP,Math.max(QUIET,2*([...list].sort((a,b)=>a-b)[list.length>>1] ?? 0)));
export const patienceWith=(server,again)=>again || server.name===PREFERRED?PATIENCE:server.name===LAST?BACKUP:2*BACKUP;
// A photograph that will not come before the player does is given up for now: the mosaic's answer now is worth more. The tile made of it is
// made again when there is time (tile-source.js), so what stands here does not depend on how fast one first came by.
const waited=new Map(); // ground -> {began: when its photograph was first asked for, at: and last}, so that the next tile on it does not wait as long again
/** work(signal) for as long as the player leaves it. boxes(): the ground it is wanted for. Waiting for another who asks for the same photograph counts as well. */
async function inTime(bounds,boxes,signal,work) {
  const key=`${currentVisit()}/${bounds.join()}`,now=performance.now(),last=waited.get(key),mark=last && now-last.at<30000?last:{began:now};
  if (waited.size>200) waited.clear();
  waited.set(key,mark);mark.at=now;
  const until=hurried(signal,boxes,{began:mark.began,from:0});
  try {return await work(until.signal);}
  catch (error) {
    if (until.late) throw Object.assign(new Error('photograph too late'),{late:true});
    throw error;
  }
  finally {until.done();mark.at=performance.now();}
}
async function request(bounds,origin,size,signal,held=null) {
  const {rgb,cir}=blockQueries(geoBounds(bounds,origin),size);
  // For a tile made again only the services that should have come before the one held: they have all the time they need.
  const list=held?.cir?SERVERS.slice(0,Math.max(1,SERVERS.findIndex(s=>s.name===held.rgb.from))):SERVERS;
  return turn(signal,bounds,()=>arriving() && !held?whileWaited(rgb,cir,signal):inOrder(list,rgb,cir,signal,Boolean(held),bounds));
}
/** The export requests of a block: colour at `size`, colour infrared (bands nir, red, green) at 512. */
export function blockQueries(bbox,size) {
  const query=(side,bands)=>{
    const q=new URLSearchParams({bbox:bbox.join(','),bboxSR:'4326',imageSR:'4326',size:`${side},${side}`,
      format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image',compressionQuality:'82'});
    if (bands) q.set('bandIds',bands);
    return q;
  };
  return {rgb:query(size,''),cir:query(512,'3,0,1')};
}
// The 512px infrared partner needs a twofold enlargement. Canvas filtering
// varies by browser and GPU. Even a one-level change can move vegetation
// over a threshold and change the set of samples used to fit an entire lot.
// Interpolate at pixel centres with one rounding step, as in the CPU reader.
// Two byte channels in separate 16-bit lanes. The largest weighted sum is
// 16*255, so the lanes never carry. Round to nearest even as Uint8ClampedArray
// does: at an exact half, add the eighth unit only for an odd quotient.
const PAIR=0x00ff00ff;
function rounded(v) {return ((v+0x00070007+((v>>>4)&0x00010001))>>>4)&PAIR;}
function blend(a,b) {return rounded(a)|(rounded(b)<<8);}
export function doubleBand(data,n) {
  const side=n*2,out=new Uint8ClampedArray(side*side*4);
  const bytes=data.BYTES_PER_ELEMENT===1 && !(data.byteOffset%4)?data:new Uint8ClampedArray(data);
  const src=new Uint32Array(bytes.buffer,bytes.byteOffset,n*n),dst=new Uint32Array(out.buffer);
  for (let z=0;z<side;z++) {
    const j=z>>1,k=(z&1)?Math.min(j+1,n-1):Math.max(j-1,0);
    let a=j*n,b=k*n,o=z*side;
    // Reuse the vertical 3:1 interpolation for both neighbours. Loading and
    // storing in the same native word order works on either byte order.
    let x=src[a],y=src[b],u=3*(x&PAIR)+(y&PAIR),v=3*((x>>>8)&PAIR)+((y>>>8)&PAIR);
    dst[o++]=blend(4*u,4*v);
    for (let i=1;i<n;i++) {
      x=src[++a];y=src[++b];
      const p=3*(x&PAIR)+(y&PAIR),q=3*((x>>>8)&PAIR)+((y>>>8)&PAIR);
      dst[o++]=blend(3*u+p,3*v+q);
      dst[o++]=blend(u+3*p,v+3*q);
      u=p;v=q;
    }
    dst[o]=blend(4*u,4*v);
  }
  return out;
}
// Validation must use the same 256px filtering as before. Reuse its JPEG
// decode for the full read, including a prepare() immediately before block().
// Speculative reads and rejected pairs cannot retain unbounded GPU resources.
const validated=new Keep('validated photos',{bytes:48e6,count:32,of:b=>b.width*b.height*4,gone:b=>b.close()});
async function pixels(blob,size) {
  const held=validated.get(blob),bitmap=held ?? await createImageBitmap(blob);
  try {return readPixels(bitmap,size);}
  finally {if (held) validated.delete(blob);else bitmap.close();}
}
function readPixels(bitmap,size) {
  if (bitmap.width*2===size && bitmap.height*2===size) {
    const n=bitmap.width,canvas=new OffscreenCanvas(n,n),ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(bitmap,0,0);
    return doubleBand(lift(canvas,ctx,n),n);
  }
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  // At its own size it is copied, not resampled: the same bytes for a third less time (measured in a worker).
  if (bitmap.width===size && bitmap.height===size) ctx.drawImage(bitmap,0,0);else ctx.drawImage(bitmap,0,0,size,size);
  return lift(canvas,ctx,size);
}
/** A canvas's pixels; its own copy is given back at once, not whenever somebody collects it. */
function lift(canvas,ctx,size) {
  const {data}=ctx.getImageData(0,0,size,size);
  canvas.width=canvas.height=0;
  return data;
}

// The mosaic's health is kept as the photographs' is. While somebody waits, one that answers nothing is not asked twice for the same square,
// nor for every further block: the ground is made without, and again once it is back. One that has answered lately is asked as ever.
const MOSAIC={name:'mosaic'},MOSAIC_REST=20000;
const tileCache=new Keep('mosaic pictures',{count:32,of:b=>b.width*b.height*4}),tilePending=new Map();
async function mapTile(z,x,y,signal) {
  const key=`${z}/${y}/${x}`;
  if (tileCache.has(key)) return tileCache.get(key);
  return sharedRead(tilePending,key,signal,async shared=>{
    if (arriving() && resting(MOSAIC)) throw new Error('the mosaic does not answer');
    const response=await netFetch(`${TILES}/${key}`,{signal:shared,limit:12000,geo:tileGeo(z,x,y),rank:z<15?RANK.far:RANK.near,keep:true})
      .catch(error=>{if (!shared.aborted) heard(MOSAIC,false,MOSAIC_REST);throw error;});
    heard(MOSAIC,!broken(response.status),MOSAIC_REST);
    if (!response.ok) throw Object.assign(new Error(`Basemap HTTP ${response.status}`),{none:response.status===404});
    const bitmap=await createImageBitmap(await response.blob());
    tileCache.set(key,bitmap);
    return bitmap;
  });
}

const HURRY=12000; // ms the mosaic has where the photograph came too late: one try, for the player is at the door
/** Basemap mosaic of any window: RGBA bytes, north up. */
export async function basemap(bounds,origin,size,zoom,signal) {
  const [west,south,east,north]=geoBounds(bounds,origin),n=2**zoom;
  const tx=lon=>(lon+180)/360*n,ty=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;};
  const x0=tx(west),x1=tx(east),y0=ty(north),y1=ty(south);
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  const jobs=[];
  for (let y=Math.floor(y0);y<=Math.floor(y1);y++) for (let x=Math.floor(x0);x<=Math.floor(x1);x++)
    jobs.push(mapTile(zoom,((x%n)+n)%n,y,signal).catch(error=>{signal.throwIfAborted();if (arriving() && !alive(MOSAIC)) throw error;return mapTile(zoom,((x%n)+n)%n,y,signal);}).then(bitmap=>({bitmap,x,y})));
  // All of it or none: a window with a hole would be read as ground.
  const parts=await Promise.all(jobs);
  // In one order, whichever arrived first: two workers must hold the same pixels.
  for (const {bitmap,x,y} of parts) {
    const sx=size/(x1-x0),sy=size/(y1-y0);
    ctx.drawImage(bitmap,(x-x0)*sx,(y-y0)*sy,sx+.6,sy+.6);
  }
  return lift(canvas,ctx,size);
}

// The tile workers are busy computing, and in a busy worker every step of reading a photograph waits for the work in hand
// (measured: two to six seconds a block). So one worker that only fetches (the scout) reads and decodes each block once and
// hands its pixels to whichever tile worker asks, in one message. The same code reads it there: the pixels are the same.
let reader=null,asked=0;
const answers=new Map();
/** Tile worker: blocks are asked of the reader at the end of this line. */
export function attachPhotos(port) {
  reader=port;
  port.onmessage=({data})=>{
    const a=answers.get(data.id);
    if (!a) return;
    answers.delete(data.id);
    // The blocks are read there, so it is known there which service is left alone: the same is known here.
    if (data.resting) for (const s of SERVERS) healthOf(s).rest=performance.now()+(data.resting[s.name] ?? -Infinity);
    if (data.error) a.reject(Object.assign(new Error(data.error),{late:data.late}));else a.resolve(data.block);
  };
}
/** Reader: answers a tile worker's line from its own source (source() gives the current one). */
export function servePhotos(port,source) {
  const jobs=new Map(),left=()=>Object.fromEntries(SERVERS.filter(resting).map(s=>[s.name,healthOf(s).rest-performance.now()]));
  port.onmessage=async ({data})=>{
    if (data.want) {source().imagery.want(data.bx,data.bz,data.want);return;}
    if (data.cancel) {jobs.get(data.cancel)?.abort();jobs.delete(data.cancel);return;}
    // The page resets the scout and tile workers over different message ports.
    if (data.visit!==currentVisit()) {port.postMessage({id:data.id,error:'photograph from a previous visit'});return;}
    const controller=new AbortController(),imagery=source().imagery;
    jobs.set(data.id,controller);
    imagery.blocks.most=Math.max(imagery.blocks.most,84e6);
    try {
      const block=await imagery.block(data.bx,data.bz,data.origin,controller.signal,{again:data.again});
      if (!block) {port.postMessage({id:data.id,block,resting:left()});return;}
      // The scout still owns the bands for crowns and other clients. Give
      // each receiving worker one private copy and transfer ownership of it.
      const rgb=block.rgb.slice(),cir=block.cir.slice();
      port.postMessage({id:data.id,block:{...block,rgb,cir},resting:left()},[rgb.buffer,cir.buffer]);
    }
    catch (error) {if (!controller.signal.aborted) port.postMessage({id:data.id,error:String(error.message ?? error),late:Boolean(error.late),resting:left()});}
    finally {jobs.delete(data.id);}
  };
}
const fromReader=(bx,bz,origin,signal,again)=>new Promise((resolve,reject)=>{
  const id=++asked;
  answers.set(id,{resolve,reject});
  signal.addEventListener('abort',()=>{if (answers.delete(id)) {reader.postMessage({cancel:id});reject(signal.reason);}},{once:true});
  reader.postMessage({id,bx,bz,origin,again,visit:currentVisit()});
});

export class ImagerySource {
  constructor() {
    this.blocks=new Keep('photographs',{bytes:42e6});
    this.far=new Keep('mosaic blocks',{bytes:7e6});
    this.pending=new Map();
    this.wanted=new Map(); // block name -> the tiles that wait for it, [w,n,e,s]
  }
  /** A tile waits for this block. It need not lie in it: a lot or a street is read whole, and holds up every tile it reaches. */
  want(bx,bz,box) {
    const key=`${bx},${bz}`;
    if (this.wanted.size>200) this.wanted.clear();
    if (!this.wanted.has(key)) this.wanted.set(key,[]);
    this.wanted.get(key).push(box);
  }

  /**
   * One aligned 512 m block: {bounds,size,rgb (RGBA bytes),cir (RGBA bytes: nir,red,green)}, or null where this visit has neither
   * photograph nor mosaic. What a block shows is
   * settled once for all workers (imagery-store.js): two tiles never read two photographs of one place. standin: a service that should
   * have been read before this one did not answer. again (a tile made again): such a block is asked for once more,
   * and has all the time it needs. box: the tile it is for; when the player is about to reach that, it is made without (late).
   */
  async block(bx,bz,origin,signal,{size=1024,again=false,box=null}={}) {
    const key=`${bx},${bz}`,name=pairName(bx,bz,origin,size),memo=`${currentVisit()}/${name}`;
    if (this.blocks.has(memo) && !(again && this.blocks.get(memo).standin)) {this.wanted.delete(key);return this.blocks.get(memo);}
    const read=again?`${memo} again`:memo;
    if (box && !again) {if (reader && size===1024) reader.postMessage({want:box,bx,bz});else this.want(bx,bz,box);}
    if (reader && size===1024) return sharedRead(this.pending,read,signal,async shared=>{
      const t0=performance.now(),result=await fromReader(bx,bz,origin,shared,again);
      if (!result) return null;
      result.took={...result.took,asked:Math.round(performance.now()-t0)};
      if (!result.late) this.blocks.set(memo,result);
      return result;
    });
    return sharedRead(this.pending,read,signal,async shared=>{
      const bounds=[bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD],t0=performance.now();
      let late=false;
      const ask=signal=>agreedPair(name,PREFERRED,held=>request(bounds,origin,size,signal,held),signal,()=>true,{again});
      const {rgb,cir,stamp,sure=false}=await (again?ask(shared):inTime(bounds,()=>this.wanted.get(key) ?? [bounds],shared,ask).finally(()=>this.wanted.delete(key)))
        .catch(error=>{if (!error.late) throw error;late=true;return {rgb:null,cir:null};});
      shared.throwIfAborted();
      const t1=performance.now();
      let [colour,infrared]=await Promise.all([rgb?pixels(rgb,size):null,cir?pixels(cir,size):null]);
      decoded('photo',key,performance.now()-t1);
      const source=colour?infrared?'naip':'naip without infrared':'basemap';
      if (!colour) {
        // Without either the tile is made on the defaults: for good where there is no picture (null), else until one comes.
        const soon=late?AbortSignal.any([shared,AbortSignal.timeout(HURRY)]):shared;
        colour=await agreedMosaic(`${name},mosaic,${size}`,()=>basemap(bounds,origin,size,16,soon),shared);
        if (colour===UNKNOWN || !colour && !sure) throw new Error('neither photograph nor mosaic answered');
        if (!colour) return null;
        infrared=null;
      }
      const masked=source!=='basemap' && maskNAIP(colour,infrared);
      infrared??=pseudoInfrared(colour);
      // survey: which photograph this block is (a server's survey, or the mosaic). Whatever is read from it is keyed by it.
      const survey=source==='basemap'?'basemap':rgb.from;
      const result={key,bounds,size,rgb:colour,cir:infrared,masked,source,survey,stamp,from:[rgb?.from,cir?.from].join('+'),degraded:!rgb || !cir,standin:!sure,late,took:{got:Math.round(t1-t0),decoded:Math.round(performance.now()-t1)}};
      if (!late) this.blocks.set(memo,result);
      return result;
    });
  }

  /** Crown requests can arrive after eviction. Never decode again for them. */
  retained(bx,bz,origin) {
    return this.blocks.get(`${currentVisit()}/${pairName(bx,bz,origin,1024)}`);
  }

  /** Degrees a block's photographs are asked for by. */
  geoOf(bx,bz,origin) {return geoBounds([bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD],origin);}

  /** Fetches a block's photographs into the shared store, and reads nothing: they will be there when a tile asks. */
  async prepare(bx,bz,origin,signal,size=1024) {
    const bounds=[bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD];
    await inTime(bounds,()=>this.wanted.get(`${bx},${bz}`) ?? [bounds],signal,until=>agreedPair(pairName(bx,bz,origin,size),PREFERRED,()=>request(bounds,origin,size,until),until,()=>false)).catch(error=>{if (!error.late) throw error;});
  }

  /** One aligned 1024 m block of the cached national mosaic at 4 m a pixel: {key,bounds,size,rgb}, or null where this visit goes without it. */
  async coarse(bx,bz,origin,signal) {
    const key=`${bx},${bz}`,memo=`${currentVisit()}/${origin.centerLat},${origin.centerLon},${key}`;
    if (this.far.has(memo)) return this.far.get(memo);
    return sharedRead(this.pending,`coarse ${memo}`,signal,async shared=>{
      const bounds=[bx*COARSE,bz*COARSE,(bx+1)*COARSE,(bz+1)*COARSE],size=COARSE/COARSE_STEP;
      const rgb=await agreedMosaic(`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},coarse,${key}`,()=>basemap(bounds,origin,size,15,shared),shared);
      if (rgb===UNKNOWN) throw new Error('the mosaic did not answer');
      if (!rgb) return null;
      const result={key,bounds,size,rgb};
      this.far.set(memo,result);
      return result;
    });
  }
}
export const COARSE=1024,COARSE_STEP=4;

// A cached tile must agree with the current visit, including exceptions
// another worker has already settled and newer flights at the same URL.
export async function samePhotos(photos,origin) {
  const visit=currentVisit();
  const matches=await Promise.all(photos.map(async ({key,stamp,survey})=>{
    const [bx,bz]=key.split(',').map(Number);
    const pair=await heldPair(pairName(bx,bz,origin,1024),visit,PREFERRED);
    // Another survey matches only while its pair is remembered (imagery-store.js).
    return !!stamp && pair?.stamp===stamp && pair.rgb?.from===survey && pair.cir?.from===survey;
  }));
  return visit===currentVisit() && matches.every(Boolean);
}

const pairName=(bx,bz,origin,size)=>`${surveyKey(origin,bx,bz,BLOCK)},pair,${size}`;

/**
 * The tiles' own photograph over a whole near patch of the far country, at 2 m a pixel: blocks for imagerySampler, or null where the
 * survey has none. A service that does not answer throws: the patch then does with the mosaic, for this visit. The mosaic is another flight, often in another season: a roof, a lot or a tree read from it changed when its tile came. Only of the
 * service every tile should read (PREFERRED): another one's year would give a second answer. Kept with the tiles' pairs, so the next visit reads the same.
 */
const WIDE=1024,WIDE_SIZE=512,WIDE_WAIT=12000;
export async function widePhoto([w,n,e,s],origin,signal) {
  const box=[w-BLOCK_PAD,n-BLOCK_PAD,e+BLOCK_PAD,s+BLOCK_PAD]; // a roof on the edge is read whole, as in the tiles' blocks
  const {rgb,cir,sure}=await agreedPair(`${surveyKey(origin,w/WIDE,n/WIDE,WIDE)},wide,${WIDE_SIZE}`,PREFERRED,async()=>{
    const until=AbortSignal.any([signal,AbortSignal.timeout(WIDE_WAIT)]),q=blockQueries(geoBounds(box,origin),WIDE_SIZE);
    const [colour,infrared]=await Promise.all([ask(SERVERS[0],q.rgb,until,WIDE_WAIT,true),ask(SERVERS[0],q.cir,until,WIDE_WAIT,true)]);
    return {rgb:colour,cir:infrared,sure:true};
  },signal,()=>true);
  if (!rgb || !cir) {if (sure) return null;throw new Error('the photograph did not answer');}
  const [colour,infrared]=await Promise.all([pixels(rgb,WIDE_SIZE),pixels(cir,WIDE_SIZE)]);
  // Past the edge of the survey there is nothing in it; a white roof or a deep shadow is no edge.
  if (maskNAIP(colour,infrared)) {
    let lost=0;
    for (let i=3;i<colour.length;i+=4) if (!colour[i]) {lost++;colour[i]=255;}
    if (lost>colour.length/4*.02) return null;
  }
  // The same 512 m squares as the tiles' blocks, all four on one picture: what is asked of a square (its pavement, its greens) is asked alike.
  return [0,1,2,3].map(k=>({key:`${w/BLOCK+(k&1)},${n/BLOCK+(k>>1)}`,bounds:box,size:WIDE_SIZE,rgb:colour,cir:infrared,masked:false,source:'naip',survey:PREFERRED}));
}

// Without infrared, greenness stands in for it: coarser, but the same meaning.
export function pseudoInfrared(rgb) {
  const out=new Uint8ClampedArray(rgb.length);
  for (let i=0;i<rgb.length;i+=4) {
    const r=rgb[i],g=rgb[i+1],b=rgb[i+2],green=(2*g-r-b)/(r+g+b+1);
    const ndvi=Math.max(-.2,Math.min(.5,green*2.1+.02));
    out[i]=Math.min(255,r*(1+ndvi)/(1-ndvi));out[i+1]=r;out[i+2]=g;out[i+3]=255;
  }
  return out;
}

// NAIP JPEG export has no alpha at coverage boundaries. Use the unused
// colour alpha as the shared validity mask for RGB and infrared. The three
// channels must agree, so dark water in the infrared band alone is valid.
export function maskNAIP(rgb,cir=null) {
  let masked=false;
  for (let i=0;i<rgb.length;i+=4) {
    if (fill(rgb,i) || cir && fill(cir,i)) {
      rgb[i+3]=0;masked=true;
    }
  }
  return masked;
}
function fill(bytes,i) {
  return !bytes[i+3] || bytes[i]<=3 && bytes[i+1]<=3 && bytes[i+2]<=3 ||
    bytes[i]>=252 && bytes[i+1]>=252 && bytes[i+2]>=252;
}

// Only taps with nonzero weight contribute. Reject mixed samples before
// interpolation can turn a black or white border into plausible grey dirt.
export function missingTap(rgb,o,q,a,b) {
  return !rgb[o+3] || a>0 && !rgb[o+7] || b>0 && (!rgb[q+3] || a>0 && !rgb[q+7]);
}

/** Bilinear sampler over the loaded blocks. color(x,z) -> [r,g,b] 0..255 sRGB or null; ndvi(x,z) -> -1..1 or null. */
export function imagerySampler(blocks) {
  const usable=blocks.filter(Boolean);
  if (!usable.length) return null;
  for (const block of usable) if (block.masked==null && block.source?.startsWith('naip'))
    block.masked=maskNAIP(block.rgb,block.cir);
  const byKey=new Map(usable.map(b=>[b.key,b]));
  // Reads come in runs: the block of the last one nearly always holds the next.
  let bx=NaN,bz=NaN,block=null,west=0,north=0,ku=0,kv=0,size=0;
  const find=(x,z)=>{
    const cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK);
    if (cx===bx && cz===bz) return;
    bx=cx;bz=cz;
    block=byKey.get(`${cx},${cz}`) ?? null;
    if (!block) return;
    const [w,n,e,s]=block.bounds;
    size=block.size;west=w;north=n;ku=size/(e-w);kv=size/(s-n);
  };
  const at=(band,x,z,out)=>{
    find(x,z);
    const data=block && block[band];
    if (!data) return null;
    const u=(x-west)*ku-.5,v=(z-north)*kv-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=(j*size+i)*4,q=o+size*4,c=1-a,d=1-b;
    if (block.masked && missingTap(block.rgb,o,q,a,b)) return null;
    out[0]=(data[o]*c+data[o+4]*a)*d+(data[q]*c+data[q+4]*a)*b;
    out[1]=(data[o+1]*c+data[o+5]*a)*d+(data[q+1]*c+data[q+5]*a)*b;
    out[2]=(data[o+2]*c+data[o+6]*a)*d+(data[q+2]*c+data[q+6]*a)*b;
    return out;
  };
  const scratch=[0,0,0];
  return {
    blocks:byKey,
    color:(x,z,out=[0,0,0])=>at('rgb',x,z,out),
    // The CIR composite stores near infrared in red and visible red in green.
    ndvi:(x,z)=>{const c=at('cir',x,z,scratch);return c && (c[0]-c[1])/(c[0]+c[1]+1);},
    nir:(x,z)=>at('cir',x,z,scratch)?.[0] ?? null,
    blockAt:(bx,bz)=>byKey.get(`${bx},${bz}`) ?? null,
    /** Is this spot on the photograph every block should read, infrared and all? Not on another service's, nor on the mosaic that stands in for one. */
    preferred:(x,z)=>{const b=byKey.get(`${Math.floor(x/BLOCK)},${Math.floor(z/BLOCK)}`);return b?.source==='naip' && b.survey===PREFERRED;},
  };
}
