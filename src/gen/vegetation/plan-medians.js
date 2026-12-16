// Plan: planting on medians (the bodies the street engine lays, tile.medianPlan; their outlines are not ours to change).
// A planted median wide enough to hold a bed carries drifts of shrubs and grasses for its climate where the street is a busy
// built-up one, or where the photograph shows mottled planting rather than mown turf. Within sight of a junction only
// low plants stand.
import {localRegion} from '../../core/region.js';
import {hashPoint,pick,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf,toAnchor} from '../../core/anchor.js';
import {catalogueFor} from './plan-beds.js';
import {lattice} from './plan-trees.js';
import {FORM_SIZE} from './species.js';

const WIDE=2.4,EDGE=.7,SIGHT=16,DRIFT=5.5,LOW=new Set(['bunchgrass','flowers','boxwood','juniper','agave','barrel','rock']);

const inside=(ring,x,z)=>{
  let c=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) c=!c;}
  return c;
};
const edgeDistance=(ring,x,z)=>{
  let d=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));
    const dx=x-ax-ux*t,dz=z-az-uz*t;
    d=Math.min(d,dx*dx+dz*dz);
  }
  return Math.sqrt(d);
};
const areaOf=ring=>{let a=0;for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];return Math.abs(a/2);};

/** Mean texture of the vegetation over a body (canopy.seg.rough: smooth turf under .045), or null where the photo cannot say. */
function roughness(canopy,ring,box) {
  if (!canopy?.seg?.rough) return null;
  let sum=0,n=0;
  for (let z=box[1];z<=box[3];z+=.75) for (let x=box[0];x<=box[2];x+=.75) {
    if (!inside(ring,x,z) || edgeDistance(ring,x,z)<.45) continue;
    const k=canopy.grid.index(x,z);
    if (k<0 || !(canopy.seg.vegMean?.[k]>canopy.seg.floor*.8)) continue;
    sum+=canopy.seg.rough[k];n++;
  }
  return n>=6?sum/n:null;
}

export function planMedianBeds(tile,{site,canopy},put,beds) {
  const [w,n,e,s]=tile.bounds,edges=tile.network?.edges ?? [],anchor=anchorOf(tile.origin);
  const nodes=tile.network?.nodes,junctions=[...(nodes?.values?.() ?? nodes ?? [])].filter(q=>q.edges?.length>=3).map(q=>[q.x,q.z]);
  for (const body of tile.medianPlan?.bodies ?? []) {
    if (body.fill!=='grass' || body.holes?.length) continue;
    const ring=body.outer,box=body.box,cx=(box[0]+box[2])/2,cz=(box[1]+box[3])/2;
    if (cx<w || cx>=e || cz<n || cz>=s) continue;
    const book=catalogueFor(localRegion(tile,cx,cz));
    const long=Math.hypot(box[2]-box[0],box[3]-box[1]),width=areaOf(ring)/Math.max(1,long);
    if (width<WIDE || long<12) continue;
    // The street it divides: how built up.
    let street=null,best=Infinity;
    for (const q of edges) {
      if (!q.oneway || q.box[0]>cx+30 || q.box[2]<cx-30 || q.box[1]>cz+30 || q.box[3]<cz-30) continue;
      for (const p of q.points) {const d=Math.hypot((p.x ?? p[0])-cx,(p.z ?? p[1])-cz);if (d<best) {best=d;street=q;}}
    }
    const busy=(street?.density ?? 0)>=1.2,rough=roughness(canopy,ring,box);
    // Mown turf reads about .1 here (lawns on the Mall, in Minneapolis); beds of shrubs and grasses well above.
    if (!(busy && (rough==null || rough>.05) || rough>.18)) continue;
    const random=rng(hashPoint(...fixedOf(cx,cz,tile.origin),87)),main=pick(random,book.row),accent=pick(random,book.accent);
    beds.push({ring,inset:EDGE-.15});
    let count=0;
    lattice(box,1.55,89,(x,z,r)=>{
      if (count>=180 || r()<.18 || !inside(ring,x,z)) return;
      // Draw the plants within each patch closer together. Check the final
      // position against the curb and obstructions, including after the shift.
      const [u,v]=toAnchor(x,z,anchor),a=Math.floor(u/DRIFT),b=Math.floor(v/DRIFT);
      x+=((a+.5)*DRIFT-u)*.19/anchor.sx;
      z+=((b+.5)*DRIFT-v)*.19/anchor.sz;
      if (!inside(ring,x,z)) return;
      const room=edgeDistance(ring,x,z);
      if (room<EDGE+.2) return;
      const patch=rng(hashPoint(a,b,91))();
      let piece=patch<.4?'bunchgrass':patch<.75?main:patch<.92?accent:random()<book.flowers*4?'flowers':main;
      const low=junctions.some(([jx,jz])=>Math.hypot(jx-x,jz-z)<SIGHT);
      if (low && !LOW.has(piece)) piece='bunchgrass';
      const [height,radius]=FORM_SIZE[piece];
      const k=Math.min((room-.15)/radius,(low?.55:.75)+.3*r());
      if (!site.free(x,z,Math.max(.55,k*radius),.4)) return;
      const edge=Math.min(1,(room-EDGE)/.95);
      put(piece,x,z,{yaw:r()*6.28,sx:k,sy:Math.min(low?.62/height:Infinity,k*(.64+.36*edge+.16*r())),sz:k});
      count++;
    },anchor);
  }
}
