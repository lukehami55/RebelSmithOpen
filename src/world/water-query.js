// Is there water here, how deep, and which way does it run? Reads the lattice the
// water kit leaves in tile.meta.waterBodies and the solid bed beneath it.
//   const query=createWaterQuery(world);      world: {tileAt(x,z), groundAt(x,z,yHint)}
//   query.waterAt(x,z) -> {y, depth, kind, flowX, flowZ, pool, ice (metres)} | null
import {insideRing} from '../gen/recreation/geometry.js';
import {iceAt} from '../render/season.js';

const EDGE=1.6,DRY=.015;

/** Level, distance, kind and current of one tile's lattice. Pure. */
export function sampleLattice(meta,[w,n],x,z) {
  if (!meta?.level) return null;
  const {size,step,level,shore,kind,flow,names}=meta;
  const u=Math.max(0,Math.min(size-1.0001,(x-w)/step)),v=Math.max(0,Math.min(size-1.0001,(z-n)/step)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*size+i;
  const k=[o,o+1,o+size,o+size+1],g=[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b];
  let d=0,y=0,t=0,fx=0,fz=0,code=0,best=0;
  for (let q=0;q<4;q++) {
    d+=shore[k[q]]*g[q];
    if (!Number.isNaN(level[k[q]])) {y+=level[k[q]]*g[q];t+=g[q];}
    fx+=flow[k[q]*2]*g[q];fz+=flow[k[q]*2+1]*g[q];
    if (kind[k[q]] && g[q]>best) {best=g[q];code=kind[k[q]];}
  }
  if (t<1e-5) return null;
  return {y:y/t,distance:d/10,kind:names[code] ?? 'pond',flowX:fx/40,flowZ:fz/40};
}

export function poolAt(meta,x,z) {
  for (const p of meta?.pools ?? []) if (x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insideRing(x,z,p.ring)) return p;
  return null;
}

export function createWaterQuery(world) {
  return {
    waterAt(x,z) {
      const tile=world.tileAt(x,z),meta=tile?.meta.waterBodies;
      if (!meta) return null;
      const pool=poolAt(meta,x,z) ?? neighbourPool(world,tile,x,z);
      if (pool) {
        const ground=world.groundAt(x,z,pool.y-.45);
        return {y:pool.y,depth:Math.max(.05,ground?Math.min(pool.depth+.4,pool.y-ground.y):pool.depth),kind:'pool',flowX:0,flowZ:0,pool:true};
      }
      const s=sampleLattice(meta,tile.bounds,x,z);
      if (!s || s.distance>EDGE) return null;
      // The bed, not a dock or a bridge above it.
      const bed=world.groundAt(x,z,s.y-.5),depth=bed?s.y-bed.y:0;
      if (depth<DRY) return null;
      // Metres of ice, as the water shader draws it (render/season.js): stand on it from .05, drive from .2.
      const ice=Math.max(0,iceAt(s.kind,-s.distance,depth)-Math.hypot(s.flowX,s.flowZ)*.3);
      return {y:s.y,depth,kind:s.kind,flowX:s.flowX,flowZ:s.flowZ,pool:false,ice};
    },
  };
}
// A pool belongs to the tile holding its centre; its rim may lie in the next one.
function neighbourPool(world,tile,x,z) {
  const [w,n,e,s]=tile.bounds,M=24;
  if (x-w>M && e-x>M && z-n>M && s-z>M) return null;
  for (const [dx,dz] of [[-M,0],[M,0],[0,-M],[0,M]]) {
    const next=world.tileAt(x+dx,z+dz);
    if (!next || next===tile) continue;
    const pool=poolAt(next.meta.waterBodies,x,z);
    if (pool) return pool;
  }
  return null;
}
