// Who owns what moves. A thing drawn by its tile is static until something takes it: then the tile's
// copy is hidden, its colliders go, and both stay so when the tile returns. What moves is seen by
// everything else as a body {x,y,z,yaw,vx,vz,wy,length,width,height,mass,...}, asked for here.
import {STRIDE} from '../../core/packets.js';

const spot=(kind,x,z)=>`${kind}@${Math.round(x*4)},${Math.round(z*4)}`;
const centre=c=>c.ring?[c.ring.reduce((t,p)=>t+p[0],0)/c.ring.length,c.ring.reduce((t,p)=>t+p[1],0)/c.ring.length]:[c.x,c.z];

/** The visible row of a kind nearest a point: {packet,o} or null. */
export function findRow(tile,kind,x,z,reach) {
  let best=null,gap=reach;
  for (const packet of tile.instances ?? []) {
    if (packet.kind!==kind) continue;
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=packet.data;
      if (!d[o+4] && !d[o+5] && !d[o+6]) continue;
      const g=Math.hypot(d[o]-x,d[o+2]-z);
      if (g<gap) {gap=g;best={packet,o};}
    }
  }
  return best;
}

export function createActors(source) {
  const taken=new Map(),sources=new Map(),out=[];
  const instancer=()=>source.instancer;
  /** Redraw a kind now: the static copy must not be seen for a frame beside the moving one. */
  function redraw(kind) {
    const i=instancer();
    if (!i) return;
    i.fresh?.add(kind);
    if (i.rebuild && i.prototypes?.[kind]) {i.dirty.delete(kind);i.rebuild(kind);} else i.dirty?.add(kind);
  }
  function tilesAt(x,z) {
    const list=[...(source.tiles?.values?.() ?? [])];
    return list.filter(t=>x>t.bounds[0]-8 && x<t.bounds[2]+8 && z>t.bounds[1]-8 && z<t.bounds[3]+8);
  }
  const hide=({packet,o})=>{packet.data[o+4]=packet.data[o+5]=packet.data[o+6]=0;};
  function drop(tile,kind,x,z) {
    for (const c of tile.colliders ?? []) if (!c.gone && c.instance?.kind===kind) {const [cx,cz]=centre(c);if (Math.hypot(cx-x,cz-z)<.6) c.gone=c.taken=true;}
  }
  return {
    /** Take a static instance out of the world: {key,row} or null when there is none to take. */
    take(kind,x,z,{reach=.6}={}) {
      for (const tile of tilesAt(x,z)) {
        const found=findRow(tile,kind,x,z,reach);
        if (!found) continue;
        const row=found.packet.data.slice(found.o,found.o+STRIDE),key=spot(kind,row[0],row[2]);
        hide(found);
        drop(tile,kind,row[0],row[2]);
        taken.set(key,{kind,x:row[0],z:row[2],row});
        redraw(kind);
        return {key,row};
      }
      return null;
    },
    /** Put it back as its tile drew it. */
    giveBack(key) {
      const t=taken.get(key);
      if (!t) return false;
      taken.delete(key);
      for (const tile of tilesAt(t.x,t.z)) {
        for (const packet of tile.instances ?? []) if (packet.kind===t.kind) for (let k=0;k<packet.count;k++) {
          const o=k*STRIDE,d=packet.data;
          if (Math.hypot(d[o]-t.x,d[o+2]-t.z)<.02) {d.set(t.row,o);redraw(t.kind);}
        }
        for (const c of tile.colliders ?? []) if (c.taken && c.instance?.kind===t.kind) {const [cx,cz]=centre(c);if (Math.hypot(cx-t.x,cz-t.z)<.6) c.gone=c.taken=false;}
      }
      return true;
    },
    isTaken:(kind,x,z)=>taken.has(spot(kind,x,z)),
    /** A tile came back: what left it stays away. */
    apply(tile) {
      const [w,n,e,s]=tile.bounds;
      for (const t of taken.values()) {
        if (t.x<w-8 || t.x>e+8 || t.z<n-8 || t.z>s+8) continue;
        const found=findRow(tile,t.kind,t.x,t.z,.05);
        if (found) {hide(found);redraw(t.kind);}
        drop(tile,t.kind,t.x,t.z);
      }
    },
    /** Register a holder of bodies: each(x,z,r,push) calls push(body) for what it owns within r. */
    join(name,each) {sources.set(name,each);return ()=>sources.delete(name);},
    /** Bodies near a point, from every holder but those left out. A fresh list. */
    near(x,z,r,{except=null,without=null}={}) {
      out.length=0;
      for (const [name,each] of sources) if (name!==without) each(x,z,r,b=>{if (b!==except) {b.holder=name;out.push(b);}});
      return out.slice();
    },
    /** Faults of ownership: one thing held twice, or drawn by its tile while it is out. */
    audit(x,z,r) {
      const faults=[],list=this.near(x,z,r);
      for (let i=0;i<list.length;i++) for (let j=i+1;j<list.length;j++) {
        const a=list[i],b=list[j];
        if (a.holder!==b.holder && Math.hypot(a.x-b.x,a.z-b.z)<.5 && Math.abs(a.y-b.y)<1.5) faults.push({what:'held twice',a:a.holder,b:b.holder,x:a.x,z:a.z});
      }
      for (const t of taken.values()) for (const tile of tilesAt(t.x,t.z)) {
        if (findRow(tile,t.kind,t.x,t.z,.05)) faults.push({what:'drawn while out',kind:t.kind,x:t.x,z:t.z});
        for (const c of tile.colliders ?? []) if (!c.gone && c.instance?.kind===t.kind) {const [cx,cz]=centre(c);if (Math.hypot(cx-t.x,cz-t.z)<.5) faults.push({what:'solid while out',kind:t.kind,x:t.x,z:t.z});}
      }
      return faults;
    },
    get size() {return taken.size;},
    clear() {taken.clear();},
  };
}
