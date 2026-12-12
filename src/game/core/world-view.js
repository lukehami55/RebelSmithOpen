// The game's own view of World: the same calls, safe to hold several results at once and
// complete even when optional hooks are missing. Adds rays, water, floors that never end.
import {createSolids} from './solids.js';
import {boxOf} from '../physics/shapes.js';
import {createWaterQuery} from '../../world/water-query.js';
import {env} from '../../render/environment.js';
import {roadWearAt} from '../../gen/ground/road-wear.js';
import {iceAt} from '../../render/season.js';

const BEARS=.05; // metres of ice that hold a person; a car wants .2 (core/hull.js callers read water.ice)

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
  function colliders(x,z,r,tight) {
    let list=world.colliders?.(x,z,r,tight) ?? [];
    // Temporary props belong to this game session, never to a streamed tile.
    if (view.outposts) for (const c of view.outposts) {
      if (Math.abs(x-c.x)<r+c.r && Math.abs(z-c.z)<r+c.r) list=list.concat(c);
    }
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
    o.y=g.y;o.nx=g.nx ?? 0;o.ny=g.ny ?? 1;o.nz=g.nz ?? 0;o.surface=g.surface ?? 'ground';o.provisional=Boolean(g.provisional);o.onDeck=!!g.onDeck;o.wear=0;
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
        o.y=h;o.nx=deck.nx;o.ny=deck.ny;o.nz=deck.nz;o.surface='road';o.provisional=false;o.onDeck=true;o.wear=0;
      }
    }
    if (o && view.rubble) rubbleOn(o,x,z);
    // Frozen water is floor at its surface.
    if (env.uIce.value>0 && (!o || o.surface==='water')) {
      const w=waterAt(x,z);
      if (w && w.ice>=BEARS && (!o || w.y>o.y) && (y===undefined || y>w.y-.6)) {o=o ?? next();o.y=w.y;o.nx=o.nz=0;o.ny=1;o.surface='ice';o.provisional=false;}
    }
    if (o) {lastY=o.y;return o;}
    return null;
  }
  /** Water here, with the ice on it. */
  function waterAt(x,z) {
    const w=world.waterAt?world.waterAt(x,z):query?query.waterAt(x,z):null;
    // Water no one drew is no water: a pool whose kit laid pavement or lawn over it.
    if (w?.pool) {const top=world.groundAt(x,z,w.y+1.5);if (top && top.y>w.y-.02 && top.surface!=='water' && top.surface!=='poolShell') return null;}
    if (w && w.ice===undefined) w.ice=env.uIce.value>0?iceAt(w.kind,20,w.depth):0;
    return w;
  }
  /** Fallen stuff lying here is ground too (destruction keeps it: view.rubble). */
  function rubbleOn(o,x,z) {
    const d=view.rubble.at(x,z,o.y);
    if (!(d>.02)) return;
    const n=view.rubble.slope(x,z),k=1/(o.ny || 1);
    o.y+=d;o.surface='gravel';
    const nx=o.nx*k-n[0],nz=o.nz*k-n[1],l=Math.hypot(nx,1,nz);
    o.nx=nx/l;o.ny=1/l;o.nz=nz/l;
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
    source:world,solids,groundAt,floorAt,rubble:null,
    roadWear(x,z) {const cover=world.tileAt?.(x,z)?.cover;return cover?roadWearAt(cover,x,z):0;},
    /** The land as made, without what has fallen on it. */
    bareGroundAt(x,z,y) {const r=view.rubble;view.rubble=null;try {return groundAt(x,z,y);} finally {view.rubble=r;}},
    colliders,
    raycast:(ox,oy,oz,dx,dy,dz,max,options)=>solids.raycast(ox,oy,oz,dx,dy,dz,max,options),
    /** Open water over a point: {y,depth,kind} or null. */
    waterAt,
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
