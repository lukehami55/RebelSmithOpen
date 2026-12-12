// What has been destroyed, kept by tile so that a tile which leaves and comes back is found as it was left. Things are
// known by what they are and where they stand, never by their order in a packet. Pure.
import {STRIDE} from '../core/packets.js';
import {keyOf} from './destruction.js';

/** A triangle by its corners' middle. */
export function triangleKey(packet,t) {
  const p=packet.position,ix=packet.index,a=ix[t*3]*3,b=ix[t*3+1]*3,c=ix[t*3+2]*3;
  return `${Math.round((p[a]+p[b]+p[c])*14)},${Math.round((p[a+1]+p[b+1]+p[c+1])*14)},${Math.round((p[a+2]+p[b+2]+p[c+2])*14)}`;
}
export function colliderKey(c) {
  const x=c.type==='cylinder'?c.x:c.ring.reduce((s,q)=>s+q[0],0)/c.ring.length,z=c.type==='cylinder'?c.z:c.ring.reduce((s,q)=>s+q[1],0)/c.ring.length;
  return `${keyOf(c)}#${x.toFixed(1)},${z.toFixed(1)},${Math.round(c.y0*2)}`;
}

// Bound both the number of places and the edits themselves. One large
// demolition can cost more than a town of small changes. Evict whole tiles
// so a vanished mesh and its collision record leave together.
export function createLedger({maxTiles=128,maxEntries=262144}={}) {
  if (!(maxTiles>=1 && maxEntries>=1)) throw new RangeError('Ledger budgets must be positive');
  const tiles=new Map();
  let serial=0,entries=0;
  function touch(key) {
    const t=tiles.get(key);
    if (t) {tiles.delete(key);tiles.set(key,t);}
    return t;
  }
  function charge(t,n) {
    t.weight+=n;entries+=n;
    while (tiles.size && (tiles.size>maxTiles || entries>maxEntries)) {
      const [key,old]=tiles.entries().next().value;
      tiles.delete(key);
      entries-=old.weight;
    }
  }
  function of(key) {
    const held=touch(key);
    if (held) return held;
    const t={weight:0,rows:[],tris:new Map(),colliders:new Set(),buildings:new Map(),trees:[],added:[]};
    tiles.set(key,t);
    charge(t,0);
    return t;
  }
  return {
    get size() {let n=0;for (const t of tiles.values()) n+=t.rows.length+t.colliders.size+t.buildings.size+t.trees.length+t.tris.size;return n;},
    get events() {return serial;},
    get entries() {return entries;},
    get tileCount() {return tiles.size;},
    of,
    row(tile,kind,row) {serial++;const t=of(tile.key);t.rows.push([kind,row[0],row[1],row[2]]);charge(t,1);},
    /** Triangles of a packet about to be removed. Call before they are. */
    triangles(tile,packet,list) {
      serial++;
      const t=of(tile.key);
      let m=t.tris.get(packet.material);
      if (!m) t.tris.set(packet.material,m={set:new Set(),box:[Infinity,Infinity,-Infinity,-Infinity]});
      const before=m.set.size;
      for (const k of list) {
        m.set.add(triangleKey(packet,k));
        const v=packet.index[k*3]*3,x=packet.position[v],z=packet.position[v+2];
        m.box[0]=Math.min(m.box[0],x-3);m.box[1]=Math.min(m.box[1],z-3);m.box[2]=Math.max(m.box[2],x+3);m.box[3]=Math.max(m.box[3],z+3);
      }
      charge(t,m.set.size-before);
    },
    collider(tile,c) {
      serial++;
      const t=of(tile.key),before=t.colliders.size;
      t.colliders.add(colliderKey(c));charge(t,t.colliders.size-before);
    },
    building(tile,id,entry) {
      serial++;
      const t=of(tile.key),old=t.buildings.get(id);
      t.buildings.set(id,entry);
      charge(t,(old?0:1)+(entry.ring?.length ?? 0)-(old?.ring?.length ?? 0));
    },
    tree(tile,x,z,id) {serial++;const t=of(tile.key);t.trees.push([x,z,id]);charge(t,1);},
    add(tile,colliders) {
      const t=of(tile.key);
      t.added.push(...colliders);
      charge(t,colliders.reduce((n,c)=>n+1+(c.ring?.length ?? 0),0));
    },
    /** Triangles of a packet that went before it was brought out (close detail of a tile that stands). */
    gone(key,packet) {
      const t=touch(key),out=[];
      if (!t) return out;
      const m=t.tris.get(packet.material),taken=new Set();
      if (!m && !t.buildings.size) return out;
      for (const p of packet.parts ?? []) if (t.buildings.has(p.id)) for (let k=p.start/3;k<(p.start+p.count)/3;k++) taken.add(k);
      for (let k=0;k<packet.index.length/3;k++) if (packet.index[k*3]!==packet.index[k*3+1] && (taken.has(k) || m?.set.has(triangleKey(packet,k)))) out.push(k);
      return out;
    },
    /** Put a returning tile back as it was: marks its data and calls erase(packet,triangles), hide(packet,o). */
    reapply(tile,{erase,hide}) {
      const t=touch(tile.key);
      if (!t) return null;
      for (const [kind,x,y,z] of t.rows) for (const packet of tile.instances ?? []) {
        if (packet.kind!==kind) continue;
        for (let o=0;o<packet.count*STRIDE;o+=STRIDE) {
          const d=packet.data;
          if (Math.abs(d[o]-x)<.06 && Math.abs(d[o+2]-z)<.06 && Math.abs(d[o+1]-y)<.4 && (d[o+4] || d[o+5] || d[o+6])) {hide(packet,o);break;}
        }
      }
      for (const [material,m] of t.tris) for (const packet of tile.packets ?? tile.meshes ?? []) {
        if (packet.material!==material || !packet.index) continue;
        const b=packet.bounds;
        if (b && (b[0]>m.box[2] || b[3]<m.box[0] || b[2]>m.box[3] || b[5]<m.box[1])) continue;
        const list=[];
        for (let k=0;k<packet.index.length/3;k++) if (packet.index[k*3]!==packet.index[k*3+1] && m.set.has(triangleKey(packet,k))) list.push(k);
        if (list.length) erase(packet,list);
      }
      if (t.colliders.size) for (const c of tile.colliders) if (t.colliders.has(colliderKey(c))) c.gone=true;
      return t;
    },
    clear() {tiles.clear();serial=entries=0;},
  };
}
