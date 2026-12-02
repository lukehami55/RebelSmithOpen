// Address suggestions while typing and the address under a pin (Photon, OpenStreetMap data).
import {withinUsCoverage} from '../data/geography.js';

const PHOTON='https://photon.komoot.io';
const STATES={Alabama:'AL',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE','District of Columbia':'DC',Florida:'FL',Georgia:'GA',Idaho:'ID',Illinois:'IL',Indiana:'IN',
  Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV',
  'New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC',
  'South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};

export function describe(p) {
  const street=p.street?[p.housenumber,p.street].filter(Boolean).join(' '):p.housenumber && p.name?`${p.housenumber} ${p.name}`:'';
  const title=p.name && p.name!==street && p.name!==p.street?p.name:street || p.name || '';
  const town=p.city ?? p.town ?? p.village ?? p.locality ?? p.county ?? '',state=STATES[p.state] ?? p.state ?? '';
  const rest=[title===street?'':street,town===title?'':town,state].filter(Boolean).join(', ');
  return {title,detail:rest,name:[title,rest].filter(Boolean).join(', ')};
}
const tidy=features=>{
  const out=[];
  for (const f of features ?? []) {
    const [lon,lat]=f.geometry.coordinates,d=describe(f.properties);
    if (!d.title || f.properties.countrycode!=='US' || !withinUsCoverage(lat,lon)) continue;
    // Tenants of one door are one suggestion; so are repeats of a name close by.
    const p=f.properties,door=p.housenumber && p.street?`${p.housenumber} ${p.street} ${p.city ?? ''}`:'';
    if (out.some(o=>door && o.door===door || o.name===d.name && Math.hypot(o.lat-lat,o.lon-lon)<.01)) continue;
    out.push({lat,lon,...d,door,exact:Boolean(p.housenumber),kind:p.type});
  }
  return out;
};

/** Up to six places for a partial address, leaning toward what the map is showing. */
export async function suggest(query,{signal,near}={}) {
  const q=new URLSearchParams({q:query,limit:'9',lang:'en'});
  if (near) {q.set('lat',near.lat.toFixed(3));q.set('lon',near.lon.toFixed(3));q.set('zoom',String(Math.round(Math.min(14,near.zoom))));}
  const response=await fetch(`${PHOTON}/api/?${q}&bbox=-125.5,24.2,-66.4,49.6`,{signal});
  if (!response.ok) throw new Error('Suggestions are not answering right now.');
  return tidy((await response.json()).features).slice(0,6);
}

/** The address nearest a pin, or its coordinates. */
export async function addressAt(lat,lon,signal) {
  const plain={lat,lon,title:`${lat.toFixed(5)}, ${lon.toFixed(5)}`,detail:'',name:`${lat.toFixed(5)}, ${lon.toFixed(5)}`};
  try {
    const response=await fetch(`${PHOTON}/reverse?lat=${lat}&lon=${lon}&limit=5&radius=.4`,{signal:AbortSignal.any([signal,AbortSignal.timeout(6000)].filter(Boolean))});
    const list=(await response.json()).features ?? [],best=list.find(f=>f.properties.housenumber) ?? list.find(f=>f.properties.street || f.properties.type==='street') ?? list[0];
    if (!best) return plain;
    const p=best.properties,d=describe(p.street && p.housenumber?{...p,name:''}:p);
    return d.title?{...d,lat,lon}:plain;
  } catch (error) {
    if (signal?.aborted) throw error;
    return plain;
  }
}
