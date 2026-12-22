// An address picked on the launch screen is begun before Launch is pressed: the seconds spent reading the screen are the same ones
// the services take to answer. Only a place really picked, never one being typed; and whatever was begun for a place the player
// turns away from is dropped at once.
const PAUSE=350; // ms: a pin first stands at its coordinates, then at the address found for them
const SAME=300; // m: how far the address may still move on ground already begun

/** lay(place): begin this place; drop(): leave what was begun; frameOf: data/frame.js. */
export function createEarly({lay,drop,frameOf,later=setTimeout,forget=clearTimeout}) {
  let begun=null,timer=0,able=false,wish=null;
  const same=(a,b)=>{
    const p=frameOf(a.lat,a.lon),q=frameOf(b.lat,b.lon);
    return p.origin.centerLat===q.origin.centerLat && p.origin.centerLon===q.origin.centerLon && Math.hypot(p.home.x-q.home.x,p.home.z-q.home.z)<SAME;
  };
  function begin() {
    if (!able || !wish) return;
    const place=wish;
    wish=null;
    if (begun && same(begun,place)) return;
    begun=place;
    lay(place);
  }
  return {
    /** A place was picked. */
    pick(place) {
      wish=place;
      if (begun && !same(begun,place)) {begun=null;drop();}
      forget(timer);timer=later(begin,PAUSE);
    },
    /** It was let go. */
    clear() {
      forget(timer);wish=null;
      if (begun) {begun=null;drop();}
    },
    /** The kits have loaded: a place picked before that is begun now. */
    ready() {able=true;begin();},
    /** This place is being opened: is it the one under way? Either way nothing is early any more. */
    take(place) {
      const was=begun;
      forget(timer);wish=begun=null;
      return Boolean(was && same(was,place));
    },
    get place() {return begun;},
  };
}
