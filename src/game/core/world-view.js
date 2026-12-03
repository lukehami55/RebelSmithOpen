// The game's own view of World: the same calls, safe to hold several results at once and
// complete even when optional hooks are missing. Adds rays, water, floors that never end.
import {createSolids} from './solids.js';
import {boxOf} from '../physics/shapes.js';
import {createWaterQuery} from '../../world/water-query.js';

const EDGE=6; // metres from a tile seam where a neighbour's deck may reach over
const TILE=256;

/** A tile's colliders that reach past its edge: the world's own lookup misses them from next door. */
function overhanging(tile) {
  if (tile.overhang && tile.overhangOf===tile.colliders.length) return tile.overhang;
  const [w,n,e,s]=tile.bounds;
  tile.overhangOf=tile.colliders.length;
  return tile.overhang=tile.colliders.filter(c=>{const b=boxOf(c);return b[0]<w || b[1]<n || b[2]>e || b[3]>s;});
}

export function worldView(world) {
  function colliders(x,z,r) {
    const list=world.colliders?.(x,z,r) ?? [];
    if (!world.tiles || world.spill) return list; // the world's own lookup knows what overhangs
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE);
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {
      const tile=world.tiles.get(`${tx+i},${tz+j}`);
      if (!tile) continue;
      for (const c of overhanging(tile)) {
        const b=boxOf(c);
        if (b[0]<x+r && b[2]>x-r && b[1]<z+r && b[3]>z-r && !list.includes(c)) list.push(c);
      }
    }
    return list;
  }
  const ring=Array.from({length:128},()=>({y:0,nx:0,ny:1,nz:0,surface:'ground',provisional:false})),solids=createSolids(world,colliders),deck={nx:0,ny:1,nz:0};
  let at=0,calls=0,lastY=null;
  const next=()=>ring[at=(at+1)&127];
  function fill(g) {
    const o=next();
    o.y=g.y;o.nx=g.nx ?? 0;o.ny=g.ny ?? 1;o.nz=g.nz ?? 0;o.surface=g.surface ?? 'ground';o.provisional=Boolean(g.provisional);
    return o;
  }
  function groundAt(x,z,y) {
    calls++;
    const g=world.groundAt(x,z,y),fx=((x%TILE)+TILE)%TILE,fz=((z%TILE)+TILE)%TILE;
    let o=g?fill(g):null;
    // A deck quad belongs to one tile but may reach past its seam.
    if (fx<EDGE || fz<EDGE || fx>TILE-EDGE || fz>TILE-EDGE) {
      const h=solids.deckAt(x,z,(y ?? Infinity)+.6,deck);
      if (h!==null && (!o || h>o.y+.02 || o.y>(y ?? Infinity)+.6)) {
        o=o ?? next();
        o.y=h;o.nx=deck.nx;o.ny=deck.ny;o.nz=deck.nz;o.surface='road';o.provisional=false;
      }
    }
    if (o) {lastY=o.y;return o;}
    return null;
  }
  /** Like groundAt, but holes are bridged from what lies around them. Never null once any ground was seen. */
  function floorAt(x,z,y) {
    const g=groundAt(x,z,y),above=g && y!==undefined && g.y>y+1.2;
    if (g && (!above || g.provisional)) return g;
    let low=null;
    for (const r of [2,5,11]) {
      for (let k=0;k<8;k++) {
        const a=k*.785398,q=groundAt(x+Math.cos(a)*r,z+Math.sin(a)*r,y);
        if (q && !(above && q.y>y+1.2) && (low===null || q.y<low)) low=q.y;
      }
      if (low!==null) break;
    }
    // A deck overhead with no ground drawn beneath it is a hole to bridge; a point under everything is not.
    if (low===null && g) return fill(g);
    if (low===null) low=lastY;
    if (low===null) return null;
    const o=next();
    o.y=low;o.nx=0;o.ny=1;o.nz=0;o.surface='ground';o.provisional=false;
    return o;
  }
  const query=world.waterAt?null:world.tileAt?createWaterQuery(world):null;
  const view={
    source:world,solids,groundAt,floorAt,
    colliders,
    raycast:(ox,oy,oz,dx,dy,dz,max,options)=>solids.raycast(ox,oy,oz,dx,dy,dz,max,options),
    /** Open water over a point: {y,depth,kind} or null. */
    waterAt:(x,z)=>world.waterAt?world.waterAt(x,z):query?query.waterAt(x,z):null,
    /** The finished tile over a point, or null. */
    tileAt:world.tileAt?(x,z)=>world.tileAt(x,z):undefined,
    get network() {return world.network;},
    ready:(x,z)=>world.ready?.(x,z) ?? true,
    onTile:f=>world.onTile?.(f),
    damage:hit=>world.damage?.(hit) ?? false,
    mapData:(x,z,r)=>world.mapData?.(x,z,r) ?? null,
    get calls() {const n=calls;calls=0;return n;},
  };
  return view;
}
