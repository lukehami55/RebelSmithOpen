// Page side of the nearby place index (place-worker.js): one worker for the visit, started when a search box first wants it.
let worker=null,next=0;
const waiting=new Map();
function line() {
  if (worker) return worker;
  worker=new Worker(new URL('./place-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>waiting.get(data.id)?.(data);
  worker.onerror=e=>{console.warn('Places:',e.message);for (const f of waiting.values()) f({error:'Places index failed',done:true});};
  return worker;
}
/** Starts reading the blocks round a point, so the first letters typed find them at hand. */
export function warmPlaces(near) {if (near) line().postMessage({type:'warm',lat:near.lat,lon:near.lon});}

/** The nearest of them to a point, whatever they are: [{n,t,s,lat,lon,m}] with t, s their town and state. */
export function placesAbout(near) {
  const id=++next;
  return new Promise((resolve,reject)=>{
    waiting.set(id,data=>{waiting.delete(id);if (data.error) reject(new Error(data.error));else resolve(data.list);});
    line().postMessage({type:'about',id,lat:near.lat,lon:near.lon});
  });
}

/**
 * Businesses and landmarks within some twenty kilometres that answer q: [{n,b,c,t,s,a,lat,lon,k,m,score}], best first.
 * onMore(list) as more of the country is read; resolves with the first answer.
 */
export function nearbyPlaces(q,near,{signal,onMore=null}={}) {
  const id=++next;
  return new Promise((resolve,reject)=>{
    let first=true;
    const end=()=>{waiting.delete(id);};
    signal?.addEventListener('abort',()=>{end();reject(signal.reason);},{once:true});
    waiting.set(id,data=>{
      if (data.error) {end();if (first) reject(new Error(data.error));return;}
      if (data.done) end();
      if (first) {first=false;resolve(data.list);}
      else onMore?.(data.list,data.done);
    });
    line().postMessage({type:'search',id,q,lat:near.lat,lon:near.lon});
  });
}
