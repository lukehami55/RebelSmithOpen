// Suggestions while typing and the address under a pin: the businesses and landmarks of the country about
// (Overture places, place-worker.js) and Photon (OpenStreetMap data), near and wide, as one list.
import {searchAddress,withinUsCoverage} from '../data/geography.js';
import {rank} from './place-rank.js';
import {nearbyPlaces} from './place-local.js';

const PHOTON='https://photon.komoot.io';
const STATES={Alabama:'AL',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE','District of Columbia':'DC',Florida:'FL',Georgia:'GA',Idaho:'ID',Illinois:'IL',Indiana:'IN',
  Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV',
  'New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC',
  'South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};

/** CO: Colorado. */
export const stateName=code=>Object.keys(STATES).find(name=>STATES[name]===code) ?? code;

export function describe(p) {
  const street=p.street?[p.housenumber,p.street].filter(Boolean).join(' '):p.housenumber && p.name?`${p.housenumber} ${p.name}`:'';
  const title=p.name && p.name!==street && p.name!==p.street?p.name:street || p.name || '';
  const town=p.city ?? p.town ?? p.village ?? p.locality ?? (p.type==='city' || p.type==='state'?'':p.county) ?? '',state=STATES[p.state] ?? p.state ?? '';
  const rest=[title===street?'':street,town===title?'':town,state].filter(Boolean).join(', ');
  return {title,detail:rest,name:[title,rest].filter(Boolean).join(', ')};
}
/** Photon features as places; whatever is outside the lower 48 is left out. */
export function tidy(features) {
  const items=[];
  let outside='';
  for (const [i,f] of (features ?? []).entries()) {
    const [lon,lat]=f.geometry.coordinates,p=f.properties,d=describe(p);
    if (!d.title) continue;
    if (p.countrycode!=='US' || !withinUsCoverage(lat,lon)) {
      if (!items.length && !outside) outside=d.name;
      continue;
    }
    const door=p.housenumber && p.street?`${p.housenumber} ${p.street} ${p.city ?? ''}`:'';
    const kind=p.type==='city' && /village|hamlet|town/.test(p.osm_value ?? '')?'locality':p.type==='other'?'house':p.type;
    items.push({lat,lon,...d,door,exact:Boolean(p.housenumber),kind,order:i,fame:1/(1+i*.8),state:p.state ?? '',postcode:p.postcode ?? ''});
  }
  return {items,outside};
}

// The service is a shared, free one: answers are kept, requests are spaced, and when it refuses we leave it alone for a while.
const held=new Map(),HELD=80,SPACE=700;
let nextAt=0,restUntil=0,rest=1500;
const refuse=least=>{rest=Math.min(60000,Math.max(least,rest*2));restUntil=performance.now()+rest;throw new Error(BUSY);};
export const BUSY='Suggestions are not answering right now.';
const wait=(ms,signal)=>new Promise((done,fail)=>{
  const t=setTimeout(done,ms);
  signal?.addEventListener('abort',()=>{clearTimeout(t);fail(signal.reason);},{once:true});
});
async function ask(params,signal) {
  const url=`${PHOTON}/api/?${new URLSearchParams(params)}`;
  if (held.has(url)) {const v=held.get(url);held.delete(url);held.set(url,v);return v;}
  if (performance.now()<restUntil) throw new Error(BUSY);
  const delay=nextAt-performance.now();
  if (delay>0) await wait(delay,signal);
  signal?.throwIfAborted();
  nextAt=performance.now()+SPACE;
  let response;
  try {response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(6000)].filter(Boolean))});} catch (error) {
    if (signal?.aborted) throw error;
    refuse(0);
  }
  if (!response.ok) refuse(response.status===429 || response.status===403?30000:0);
  rest=1500;
  const list=tidy((await response.json()).features);
  held.set(url,list);
  if (held.size>HELD) held.delete(held.keys().next().value);
  return list;
}

/** A record of the place index as a suggestion. */
export const fromIndex=(r,i)=>{
  const detail=[r.a,r.t,r.s].filter(Boolean).join(', ');
  return {lat:r.lat,lon:r.lon,title:r.n,detail,name:[r.n,detail].filter(Boolean).join(', '),kind:'business',exact:true,text:r.score,fame:.4+r.k*.6,order:i,state:r.s,
    door:/^\d/.test(r.a ?? '')?`${r.a} ${r.t}`.toLowerCase():''};
};

/**
 * Places for a partial address. near {lat,lon} pulls close ones up; a far place named exactly still leads.
 * The country about answers first (from the index, at once when it is at hand); onMore({items,outside}) follows with Photon,
 * near and then, once the typing has paused, wide, so that far places of the same name can still be found.
 */
export async function suggest(query,{signal,near=null,limit=8,onMore=null,pause=750}={}) {
  // Keep the unbiased first hit, even for foreign names with a US namesake.
  const q=query.trim().replace(/\s+/g,' '),base={q,lang:'en'},wide=()=>ask({...base,limit:'20'},signal);
  if (!near) {
    const {items,outside}=await wide();
    return {items:rank(q,items,null,limit),outside};
  }
  let local=[],close={items:[]},far=null,failed=0;
  const all=()=>({items:rank(q,[...local,...close.items,...(far?.items ?? [])],near,limit),outside:(far ?? close).outside});
  const tell=()=>onMore?.(all());
  const indexed=nearbyPlaces(q,near,{signal,onMore(list) {local=list.map(fromIndex);tell();}}).then(list=>{local=list.map(fromIndex);},()=>{failed++;});
  // About a ten mile lean, with little weight on fame: what is around here.
  const asked=ask({...base,countrycode:'US',limit:'12',lat:near.lat.toFixed(1),lon:near.lon.toFixed(1),zoom:'12',location_bias_scale:'0.1'},signal).then(list=>{close=list;},error=>{failed++;throw error;});
  asked.catch(()=>{});
  // The index answers in a few milliseconds when it holds the country; otherwise whichever source has something first.
  await Promise.race([indexed.then(()=>local.length?null:asked),wait(380,signal)]).catch(()=>{});
  signal?.throwIfAborted();
  if (!local.length && !close.items.length) await new Promise(done=>{
    let left=2;
    const one=()=>{if (local.length || close.items.length || !--left) done();};
    indexed.then(one,one);asked.then(one,one);
  });
  if (failed>1) throw new Error(globalThis.navigator?.onLine===false?'Offline: no suggestions. Coordinates still work.':BUSY);
  if (onMore) (async () => {
    await asked.catch(()=>{});
    tell();
    await wait(pause,signal);
    far=await wide();
    tell();
  })().catch(()=>{});
  return all();
}

/** What was typed, looked up in full: coordinates, the suggestion service, then the slower address register. */
export async function search(text,{signal,near=null}={}) {
  const q=text.trim(),number=/^\s*\d+[a-z]?\s+\D/i.test(q)?q.match(/^\s*(\d+[a-z]?)/i)[1].toLowerCase():null;
  if (!/^[-\d.,;\s]+$/.test(q)) {
    const got=await Promise.allSettled([near?suggest(q,{signal,near,limit:12}):null,ask({q,lang:'en',limit:'20'},signal)]);
    signal?.throwIfAborted();
    const list=rank(q,got.flatMap(g=>g.value?.items ?? []),near,6);
    const wide=got[1].value;
    const outside=wide?.outside || (!wide?.items.length && got[0].value?.outside);
    if (outside) return {items:list,outside};
    if (list.length && (!number || list.some(p=>p.exact && p.door.toLowerCase().startsWith(`${number} `)))) return {items:list,confirm:!wide?.items.length};
  }
  let outside='';
  const matches=(await searchAddress(q,signal ?? new AbortController().signal,name=>{outside=name;}))
    .map(m=>{const [title,...rest]=m.name.split(', ');return {...m,title,detail:rest.join(', '),exact:!m.approximate};});
  const items=matches.some(m=>m.title)?rank(q,matches.map((m,order)=>({...m,order})),near,6):matches;
  return {items,outside,confirm:!/^[-\d.,;\s]+$/.test(q)};
}

export function coverageNotice(name) {
  return name?`${name} is outside the lower 48.`:'';
}
export function resultDetail(place,outside) {
  return [outside?'Alternative':null,place.detail].filter(Boolean).join(' \u00b7 ');
}

/** The last place opened: where suggestions lean before the map says otherwise. */
export function lastPlace() {
  try {const p=JSON.parse(localStorage.getItem('rebelsmith-last-place') ?? 'null');return p && withinUsCoverage(p.lat,p.lon)?p:null;} catch {return null;}
}
export function remember(place) {
  try {localStorage.setItem('rebelsmith-last-place',JSON.stringify({lat:place.lat,lon:place.lon}));} catch {/* private window */}
}

/** The address nearest a pin, or its coordinates. */
export async function addressAt(lat,lon,signal) {
  const plain={lat,lon,title:`${lat.toFixed(5)}, ${lon.toFixed(5)}`,detail:'',name:`${lat.toFixed(5)}, ${lon.toFixed(5)}`};
  try {
    const response=await fetch(`${PHOTON}/reverse?lat=${lat}&lon=${lon}&limit=5&radius=.4`,{signal:AbortSignal.any([signal,AbortSignal.timeout(6000)].filter(Boolean))});
    const list=((await response.json()).features ?? []).filter(f=>f.properties.countrycode==='US' &&
      withinUsCoverage(f.geometry.coordinates[1],f.geometry.coordinates[0]));
    const best=list.find(f=>f.properties.housenumber) ?? list.find(f=>f.properties.street || f.properties.type==='street') ?? list[0];
    if (!best) return plain;
    const p=best.properties,d=describe(p.street && p.housenumber?{...p,name:''}:p);
    return d.title?{...d,lat,lon}:plain;
  } catch (error) {
    if (signal?.aborted) throw error;
    return plain;
  }
}
