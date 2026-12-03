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

export function createLedger() {
  const tiles=new Map();
  let serial=0;
  const of=key=>{let t=tiles.get(key);if (!t) tiles.set(key,t={rows:[],tris:new Map(),colliders:new Set(),buildings:new Map(),trees:[],added:[]});return t;};
  return {
    get size() {let n=0;for (const t of tiles.values()) n+=t.rows.length+t.colliders.size+t.buildings.size+t.trees.length+t.tris.size;return n;},
    get events() {return serial;},
    of,
    row(tile,kind,row) {serial++;of(tile.key).rows.push([kind,row[0],row[1],row[2]]);},
    /** Triangles of a packet about to be removed. Call before they are. */
    triangles(tile,packet,list) {
      serial++;
      const t=of(tile.key);
      let m=t.tris.get(packet.material);
      if (!m) t.tris.set(packet.material,m={set:new Set(),box:[Infinity,Infinity,-Infinity,-Infinity]});
      for (const k of list) {
        m.set.add(triangleKey(packet,k));
        const v=packet.index[k*3]*3,x=packet.position[v],z=packet.position[v+2];
        m.box[0]=Math.min(m.box[0],x-3);m.box[1]=Math.min(m.box[1],z-3);m.box[2]=Math.max(m.box[2],x+3);m.box[3]=Math.max(m.box[3],z+3);
      }
    },
    collider(tile,c) {serial++;of(tile.key).colliders.add(colliderKey(c));},
    building(tile,id,entry) {serial++;of(tile.key).buildings.set(id,entry);},
    tree(tile,x,z,id) {serial++;of(tile.key).trees.push([x,z,id]);},
    add(tile,colliders) {of(tile.key).added.push(...colliders);},
    /** Triangles of a packet that went before it was brought out (close detail of a tile that stands). */
    gone(key,packet) {
      const t=tiles.get(key),out=[];
      if (!t) return out;
      const m=t.tris.get(packet.material),taken=new Set();
      for (const p of packet.parts ?? []) if (t.buildings.has(p.id)) for (let k=p.start/3;k<(p.start+p.count)/3;k++) taken.add(k);
      for (let k=0;k<packet.index.length/3;k++) if (packet.index[k*3]!==packet.index[k*3+1] && (taken.has(k) || m?.set.has(triangleKey(packet,k)))) out.push(k);
      return out;
    },
    /** Put a returning tile back as it was: marks its data and calls erase(packet,triangles), hide(packet,o). */
    reapply(tile,{erase,hide}) {
      const t=tiles.get(tile.key);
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
    clear() {tiles.clear();serial=0;},
  };
}
