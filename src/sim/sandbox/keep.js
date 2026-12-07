// What survives the page being loaded again: where the ball lies, how big it has grown and which way it faces, for this
// place and this projectile, in this window only. And a short log of what happened, to tell a reload from a reset.
const DAY=864e5,LOG='rebelsmith-sandbox-log',MOST=80;
const read=(store,key)=>{try {return JSON.parse(store.getItem(key) ?? 'null');} catch {return null;}};
const write=(store,key,value)=>{try {if (value===null) store.removeItem(key); else store.setItem(key,JSON.stringify(value));} catch {/* private window */}};
const store=()=>{try {return globalThis.sessionStorage;} catch {return null;}};
const lasting=()=>{try {return globalThis.localStorage;} catch {return null;}};

/** id: the projectile. pin: {lat,lon} chosen or sent. */
export function createKeep(id) {
  const keyOf=pin=>`rebelsmith-sandbox:${id}:${pin.lat.toFixed(5)},${pin.lon.toFixed(5)}`;
  return {
    /** {lat,lon,size,yaw,throws} where it was left at this pin, or null. */
    get(pin) {const k=read(store(),keyOf(pin));return k && Date.now()-k.at<DAY/2?k:null;},
    put(pin,lie) {write(store(),keyOf(pin),{...lie,at:Date.now()});},
    clear(pin) {write(store(),keyOf(pin),null);},
  };
}
export function note(event,data={}) {
  const list=read(lasting(),LOG) ?? [];
  list.push({t:new Date().toISOString().slice(11,23),event,...data});
  write(lasting(),LOG,list.slice(-MOST));
}
export const notes=()=>read(lasting(),LOG) ?? [];
/** How this page came to be loaded: navigate, reload or back_forward. */
export function arrival() {
  try {return performance.getEntriesByType('navigation')[0]?.type ?? 'navigate';} catch {return 'navigate';}
}
