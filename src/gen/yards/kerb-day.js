// Collection day: on one street in eight the carts stand out at the kerb, on most of its lots at once, and not beside the garages. Seen on
// 8 of about 45 streets of homes in open street photographs drawn at random.
import {hashPoint,rng} from '../../core/rng.js';
import {yawZ} from '../recreation/geometry.js';

const SHARE=.14,AREA=230,OUT=.72,COLOUR=[8,9,0,11];
export const collection=h=>hashPoint(Math.round(h.fix[0]/AREA),Math.round(h.fix[1]/AREA),331)/4294967296<SHARE;

/** -> [{home,pieces}] for the homes this tile builds. blocked(shape) says whether something stands there. */
export function planKerbDay(houses,tile,blocked) {
  const out=[],[w,n,e,s]=tile.bounds;
  if (!tile.surfaceAt) return out;
  const known=(x,z)=>x>w-13 && x<e+13 && z>n-13 && z<s+13;
  for (const h of houses) {
    const f=h.frame;
    if (f.x<w || f.x>=e || f.z<n || f.z>=s || !collection(h)) continue;
    const random=rng((h.seed^0x51c3)>>>0);
    if (random()>OUT) continue;
    // Out along the drive to its mouth, else straight out before the house.
    const g=h.garage ?? h.door,d=g?{x:g.x,z:g.z,dx:g.dirX,dz:g.dirZ,half:(h.garage?.width ?? .4)/2}:null;
    if (!d) continue;
    const town=hashPoint(Math.round(h.fix[0]/2600),Math.round(h.fix[1]/2600),5)%4,count=random()<.55?2:1,first=random()<.5?-1:1,pieces=[];
    for (const side of [first,-first]) {
      const off=side*(d.half+.85),at=(u,v)=>[d.x+d.dx*u-d.dz*v,d.z+d.dz*u+d.dx*v];
      let edge=null;
      for (let u=2;u<24 && edge===null;u+=.25) {const p=at(u,off);if (!known(...p)) break;if (/^(road|curb)$/.test(tile.surfaceAt(...p))) edge=u;}
      if (edge===null) continue;
      for (let k=0;k<count;k++) {
        const [x,z]=at(edge-.62,off+side*k*.78),spot={x,z,r:.34};
        if (tile.surfaceAt(x,z)!=='ground' || blocked(spot)) continue;
        // Wheels to the house, as the lorry wants them.
        pieces.push({kind:'yard.cart',x,z,yaw:yawZ(d.dx,d.dz)+(random()-.5)*.4,variant:COLOUR[(town+k)%4],box:[.32,.41],h:1.04});
      }
      if (pieces.length) break;
    }
    if (pieces.length) out.push({home:[f.x,f.z],pieces});
  }
  return out;
}
