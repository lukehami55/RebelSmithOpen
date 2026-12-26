// The game's side of the street map: asks the worker for pictures ahead of need and always has the
// best one it was ever given, so a map never goes blank while the next picture is drawn.
export function createMapSource(world=null) {
  let worker=null,origin=null,epoch=0,asked=0,net=null;
  const views=new Map(),lines=new Map();
  // Through the world's network worker, the one it has now: what the tiles read is read once.
  function connect() {
    if (!world?.net || world.net===net) return;
    net=world.net;
    const line=new MessageChannel();
    worker.postMessage({type:'net',port:line.port1},[line.port1]);
    net.postMessage({type:'client',port:line.port2},[line.port2]);
  }
  try {
    if (typeof OffscreenCanvas!=='undefined') {
      worker=new Worker(new URL('./map-worker.js',import.meta.url),{type:'module'});
      worker.onerror=e=>{console.warn('Map worker:',e.message);worker=null;};
      connect();
      worker.onmessage=({data})=>{
        if (data.type==='lines') {lines.get(data.id)?.(data.epoch===epoch?data.lines:[]);lines.delete(data.id);return;}
        const v=views.get(data.id);
        if (data.epoch!==epoch || !v) {data.bitmap?.close();return;}
        if (data.type==='empty') {v.asked=null;v.failed=performance.now();return;}
        if (data.complete) v.asked=null;
        const now=performance.now(),covers=v.picture && holds(v.picture,v.want,0);
        // An unfinished picture never replaces a whole one that still covers the view.
        if (!data.complete && covers && v.picture.complete) {data.bitmap.close();return;}
        if (v.under && v.under!==v.picture) v.under.bitmap.close();
        v.under=v.picture;v.picture={...data,at:now};
      };
    }
  } catch (error) {console.warn('Map worker',error);}
  const holds=(p,w,spare)=>w && p.size/2/p.scale-Math.max(Math.abs(p.x-w.x),Math.abs(p.z-w.z))>=w.reach*(1+spare);
  return {
    /** The place changed: everything drawn so far belongs to another frame. */
    open(next) {
      if (next===origin) return;
      origin=next;epoch++;
      for (const v of views.values()) {v.picture?.bitmap.close();if (v.under && v.under!==v.picture) v.under.bitmap.close();}
      views.clear();
      worker?.postMessage({type:'origin',origin,epoch});
    },
    /** Footprints of a finished tile, or null when it goes. */
    built(key,tile) {if (worker && origin) worker.postMessage({type:'built',epoch,key,rings:tile?tile.map?.buildings ?? []:null,x:tile?.bounds[0],z:tile?.bounds[1]});},
    get origin() {return origin;},
    get works() {return Boolean(worker && origin);},
    /** want {x,z,scale (device px per metre),reach (metres to the farthest corner)}: {picture,under,fade 0..1} or null. */
    view(id,want) {
      if (!worker || !origin) return null;
      connect();
      let v=views.get(id);
      if (!v) views.set(id,v={picture:null,under:null,want:null,asked:null,failed:0});
      v.want=want;
      const p=v.picture,off=p?Math.max(p.scale/want.scale,want.scale/p.scale):9,now=performance.now();
      const stale=!p || off>1.28 || !holds(p,want,want.reach*want.scale>700?.03:.1);
      if (stale && !(v.failed && now-v.failed<4000)) {
        const size=Math.min(2600,Math.ceil(want.reach*want.scale*2*(want.reach*want.scale>700?1.15:1.45)/64)*64),a=v.asked;
        if (!a || now-a.at>7000 || Math.max(a.scale/want.scale,want.scale/a.scale)>1.2 || a.size/2/a.scale-Math.max(Math.abs(a.x-want.x),Math.abs(a.z-want.z))<want.reach) {
          if (!a || now-a.at>120) {
            // Lead the way the view is moving.
            const lx=v.last?want.x-v.last.x:0,lz=v.last?want.z-v.last.z:0,l=Math.hypot(lx,lz),k=l>.01?want.reach*.22/l:0;
            v.asked={x:want.x+lx*k,z:want.z+lz*k,scale:want.scale,size,at:now};
            worker.postMessage({type:'view',id,epoch,x:v.asked.x,z:v.asked.z,scale:want.scale,size});
            v.last={x:want.x,z:want.z};
          }
        }
      }
      if (!p) return null;
      return {picture:p,under:v.under,fade:Math.min(1,(now-p.at)/260)};
    },
    /** The streets within reach of x,z as [{k (0 service .. 4 motorway), flat [x,z,...], one (way: 1 along it, -1 against, 0 both), ramp, level}], when their tiles are here. */
    streets(x,z,reach) {
      if (!worker || !origin) return Promise.resolve([]);
      const id=++asked;
      return new Promise(done=>{lines.set(id,done);worker.postMessage({type:'lines',id,epoch,x,z,reach});});
    },
    dispose() {worker?.terminate();},
  };
}
