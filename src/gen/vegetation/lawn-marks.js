// Two more things plants and people do to a lawn, written into the tile's cover after the turf is marked (turf.js): how much of the ground lies
// under crowns that shed their leaves (layer 2, green, on open ground only: paving keeps its age there), and the strip along a fence no mower reaches.
import {hashPoint} from '../../core/rng.js';
import {gapTo} from '../../world/clearance.js';
import {rectFrame} from '../recreation/geometry.js';
import {LOT,TURNS,lotCode} from '../../core/lawn-code.js';
import {fixedOf} from '../../core/fixed.js';
import {slow} from '../ground/verge.js';
import {createGrid,fillPolygon} from '../ground/raster.js';
import {sitesOf} from '../../data/sites.js';

export function markLawns(tile,canopy,evergreens=[]) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size;
  if (data.length<plane*4) return;
  for (const c of tile.space?.claims ?? []) {
    if (c.kind!=='fence' || c.y0>.3 || hashPoint(Math.round(c.box[0]),Math.round(c.box[1]),53)%100>62) continue;
    each(c.box,.45,(o,x,z)=>{
      if (!data[o] || data[plane*2+o+2]<128 || gapTo(c.shape,x,z)>.42) return;
      const move=Math.round(data[o]*.62);
      data[o]-=move;data[o+2]=Math.min(255,data[o+2]+move);
    });
  }
  // The crowns of the photo reach past the tile alike from both sides; what stands green all year drops little.
  const {grid,seg}=canopy ?? {},stand=evergreens.map(t=>[t.x,t.z,t.radius*1.15]);
  for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o+=4) {
    const g=plane*2+o+1;
    // Rows keep their code, and so does the first step from the paving, which the eye blends with it.
    if (data[plane*2+o+2]<140 || data[plane+o+3]) continue;
    if (!canopy) {data[g]=0;continue;}
    const x=w+(i+.5)*cell,z=n+(j+.5)*cell;
    let sum=0;
    for (let a=0;a<9;a++) {const r=a?a%2?1.3:2.6:0,k=grid.index(x+Math.cos(a*.785)*r,z+Math.sin(a*.785)*r);if (k>=0 && seg.mask[k]) sum++;}
    data[g]=Math.round(sum/9*255);
  }
  for (const [x0,z0,r] of stand) each([x0-r,z0-r,x0+r,z0+r],0,(o,x,z)=>{
    const g=plane*2+o+1;
    if (data[g+1]>=140 && !data[plane+o+3] && Math.hypot(x-x0,z-z0)<r) data[g]=Math.round(data[g]*.3);
  });
  function each(box,reach,visit) {
    for (let r=Math.max(0,Math.floor((box[1]-reach-n)/cell));r<=Math.min(size-1,Math.floor((box[3]+reach-n)/cell));r++)
      for (let k=Math.max(0,Math.floor((box[0]-reach-w)/cell));k<=Math.min(size-1,Math.floor((box[2]+reach-w)/cell));k++) visit((r*size+k)*4,w+(k+.5)*cell,n+(r+.5)*cell);
  }
}

// How lawns are kept, by hash of the house: fed, ordinary, dry, weedy, worn (lawn-shade.js), of a hundred.
const SHARE=[24,34,14,16,12],REACH=32;
/**
 * Whose lawn each metre of open ground is: the nearest house's, found alike from both sides of a tile's edge, written where the shore
 * channel says "no water near" (layer 2 alpha). Large buildings are kept by one firm: fed or ordinary. A park or a graveyard is one lawn: no house
 * beside it and no hut in it has a piece of it; a school's, a college's or a hospital's houses are all kept alike. Then the lie of the land:
 * a hollow holds water and stays green, a crown or a steep bank to the sun dries out first (layer 2 red, the condition).
 */
export function markLots(tile) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size,near=new Float32Array(size*size).fill(REACH);
  if (data.length<plane*3) return;
  const own=createGrid([w,n,e,n+size*cell],cell,Uint8Array),common=(list,v)=>{for (const p of list) if (p.outer && p.box[0]<e && p.box[2]>w && p.box[1]<n+size*cell && p.box[3]>n) fillPolygon(own,[p.outer,...(p.holes ?? [])],v);};
  common((tile.vectors?.zones ?? []).filter(p=>/^(education|medical)$/.test(p.subtype)),2);
  common([...(tile.vectors?.land ?? []).filter(p=>p.kind==='park'),...sitesOf(tile,'cemetery')],1);
  for (const b of tile.vectors?.nearBuildings ?? []) {
    if (!b.outer || (b.area ?? 100)<45) continue;
    const f=rectFrame(b.outer),large=(b.area ?? 0)>650,cx=Math.round(f.x*2),cz=Math.round(f.z*2);
    let roll=hashPoint(cx,cz,91)%100,kind=0;
    if (large) kind=roll<45?0:1;else while (roll>=SHARE[kind]) roll-=SHARE[kind++];
    // Along the house, across it, or on the slant.
    const way=hashPoint(cx,cz,92)%10,yaw=Math.atan2(f.uz,f.ux)+(way<5?0:way<8?Math.PI/2:Math.PI/4),code=lotCode(kind,((Math.round(yaw/Math.PI*TURNS)%TURNS)+TURNS)%TURNS);
    const [x0,z0,x1,z1]=b.box;
    for (let r=Math.max(0,Math.floor((z0-REACH-n)/cell));r<=Math.min(size-1,Math.floor((z1+REACH-n)/cell));r++) for (let k=Math.max(0,Math.floor((x0-REACH-w)/cell));k<=Math.min(size-1,Math.floor((x1+REACH-w)/cell));k++) {
      const i=r*size+k,o=plane*2+i*4;
      if (data[o+2]<128 || own.data[i]===1) continue;
      const x=w+(k+.5)*cell-f.x,z=n+(r+.5)*cell-f.z,d=Math.hypot(Math.max(0,Math.abs(x*f.ux+z*f.uz)-f.hu),Math.max(0,Math.abs(z*f.ux-x*f.uz)-f.hv));
      if (d>=near[i] || data[o+3]<LOT) continue;
      near[i]=d;data[o+3]=own.data[i]?lotCode(1,0):code;
    }
  }
  const h=tile.rawHeight;
  if (!h) return;
  const G=4,M=2,side=Math.ceil((e-w)/G)+1+2*M,H=new Float32Array(side*side),wet=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) H[j*side+i]=h(w+(i-M)*G,n+(j-M)*G);
  for (let j=M;j<side-M;j++) for (let i=M;i<side-M;i++) {
    const o=j*side+i,bowl=(H[o-2]+H[o+2]+H[o-2*side]+H[o+2*side]+H[o-side-1]+H[o-side+1]+H[o+side-1]+H[o+side+1])/8-H[o],sun=(H[o-side]-H[o+side])/(2*G);
    wet[o]=Math.max(-34,Math.min(30,bowl*120))-Math.max(0,Math.min(22,(sun-.06)*110));
  }
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const i=r*size+k,o=plane*2+i*4;
    if (data[o+2]<128 || data[i*4]+data[i*4+1]<90 || data[plane+i*4+3]) continue;
    const u=(k+.5)*cell/G+M,v=(r+.5)*cell/G+M,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b,q=b*side+a;
    data[o]=Math.max(0,Math.min(255,Math.round(data[o]+(wet[q]*(1-s)+wet[q+1]*s)*(1-t)+(wet[q+side]*(1-s)+wet[q+side+1]*s)*t)));
  }
}

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
/**
 * The edge of a road without a kerb, where it rains: dead blades, earth and litter, a hand of it nearly everywhere and up to a good metre
 * by chance. By eye on some thirty kerbless roads more than a foot lies so at three edges of four under trees, one of three before houses, one of
 * five in open country. More of it inside bends (rub: ground/verge.js) and where a drive comes in, none where the lawn is fed. The picture from the
 * air does not show it.
 */
export function markVerge(tile,canopy) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size,{grid,seg}=canopy ?? {};
  if (!tile.verge || tile.region?.arid || data.length<plane*3) return;
  for (let r=0,o=0;r<size;r++) for (let k=0;k<size;k++,o+=4) {
    const b=o+plane,c=b+plane,edge=(data[c+2]-128)/32,x=w+(k+.5)*cell,z=n+(r+.5)*cell;
    if (edge<-1 || data[b+3]) continue;
    const at=tile.verge.at(x,z);
    if (!at || at.d>4) continue;
    // Something else is nearer than the road: the corner a drive makes with it, or whatever stands there.
    const corner=edge>=0 && at.d-.5>edge+.9,d=corner?at.d-.5:edge,lot=data[c+3]-LOT,kind=lot>=0 && lot<5*TURNS?Math.floor(lot/TURNS):-1;
    let crown=0;
    if (canopy) for (let a=0;a<9;a++) {const q=a?a%2?1.6:3.4:0,i=grid.index(x+Math.cos(a*.785)*q,z+Math.sin(a*.785)*q);if (i>=0 && seg.mask[i]) crown+=1/9;}
    const [X,Z]=fixedOf(x,z,tile.origin),much=.85*at.rub+.25*slow(X,Z,7,307)+.22*crown+(corner?.25:0)+(kind<0?.13*crown-.13:[-.35,-.04,.03,.06,.2][kind]),reach=1.25*ramp(much,.44,1.18)+(kind?.12:0);
    if (reach<.04 || d>reach+1.3) continue;
    const share=(.42+.32*reach)*(1-ramp(d,reach-.6,reach+.7)),dry=.65*Math.min(1,reach*2)*(1-ramp(d,reach-.2,reach+1.3));
    let bare=0;
    for (let t=0;t<4;t++) {const v=Math.round(data[o+t]*share);data[o+t]-=v;bare+=v;}
    const litter=Math.round(bare*.35*crown);
    data[b]=Math.min(255,data[b]+bare-litter);data[o+3]+=litter;
    // (A trace of grit, by which the ground knows the strip: render/ground-materials.js, gSide.)
    data[b+1]=Math.max(data[b+1],6);
    for (const t of [0,2]) {const v=Math.round(data[o+t]*dry*(t?.6:1));data[o+t]-=v;data[o+1]+=v;}
  }
}
