// Where nothing of ours may be planted, though the ground is open: the way from a door to its walk, and a step about what people look at or look by, a
// lamp, a sign, a flag or a figure. Asked of the ledger of the ground (world/clearance.js), so whatever was set down before the plants counts.
import {gapTo} from '../../world/clearance.js';

/** Metres: half the width of a way in, how far from the door its walk is looked for, how long it is where none is found. */
const HALF=2,FAR=14,SHORT=5;
/** Metres about a lamp, a sign, a flagpole or a figure. */
export const ABOUT=2.5;
const WALK=/^(sidewalk|path|road|parking|driveway)$/,SHOWN=/^(lamp|sign|siteSign|pole)$/,FIGURE=/^(art|flag)\b/;
/** A flagpole before a hall is claimed as a thing that stands or a mast, no thicker than this. */
const thin=c=>/^(stand|tower)$/.test(c.kind) && c.shape.r<=.35 && c.y1>5;
/** A house has bushes on either side of its step; at a hall the doors stand free. */
const HOUSE=420;

/** -> {door(x,z,r,home): in the way of a door, home false: leaving houses out; shown(x,z,r): too near a lamp, a sign...}; r: metres it reaches about itself. */
export function waysOf(tile,space) {
  if (!space) return {door:()=>false,shown:()=>false};
  const homes=new Set((tile.vectors.nearBuildings ?? tile.vectors.buildings ?? []).filter(b=>b.area<HOUSE).map(b=>b.id)),ways=[];
  for (const c of space.claims) if (c.kind==='door' && c.shape.hu) {
    const {x,z,ux,uz,hu,hv}=c.shape,ax=x-ux*hu,az=z-uz*hu;
    let long=0;
    if (tile.surfaceAt) for (let s=hu*2;s<=FAR && !long;s+=.5) if (WALK.test(tile.surfaceAt(ax+ux*s,az+uz*s))) long=s;
    long=Math.max(hu*2,long || SHORT);
    ways.push({home:homes.has(String(c.id).replace(/^b:/,'')) || homes.has(c.id),shape:{x:ax+ux*long/2,z:az+uz*long/2,ux,uz,hu:long/2,hv:Math.max(HALF,hv)}});
  }
  return {
    door:(x,z,r=0,home=true)=>ways.some(w=>(home || !w.home) && Math.abs(x-w.shape.x)<FAR+r && Math.abs(z-w.shape.z)<FAR+r && gapTo(w.shape,x,z)<=r),
    shown:(x,z,r=0)=>Boolean(space.near([x-ABOUT-r,z-ABOUT-r,x+ABOUT+r,z+ABOUT+r],c=>(SHOWN.test(c.kind) || FIGURE.test(c.id) || thin(c)) && gapTo(c.shape,x,z)<ABOUT+r)),
  };
}
