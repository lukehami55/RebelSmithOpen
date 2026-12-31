// Two more things plants and people do to a lawn, written into the tile's cover after the turf is marked (turf.js): how much of the ground lies
// under crowns that shed their leaves (layer 2, green, on open ground only: paving keeps its age there), and the strip along a fence no mower reaches.
import {hashPoint} from '../../core/rng.js';
import {gapTo} from '../../world/clearance.js';
import {rectFrame} from '../recreation/geometry.js';
import {LOT,TURNS,lotCode} from '../../core/lawn-code.js';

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

/** The grass between a street and the walk along it belongs to the street: nobody waters it, whoever lives behind. */
function strips(tile,cell) {
  const {data}=tile.cover,run=[];
  for (const e of tile.network?.edges ?? []) {
    if (e.foot || e.bridge || e.tunnel || !(e.half>0)) continue;
    for (let i=1;i<(e.points?.length ?? 0);i++) {
      const [ax,az]=e.points[i-1],[bx,bz]=e.points[i],l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l;
      for (let s=.35;s<l;s+=.7) for (const side of [1,-1]) {
        run.length=0;
        // From the kerb (it may stand a little further out than the plan says) over the grass to the next paving.
        for (let o=e.half-.5;o<e.half+7;o+=.5) {
          const c=cell(ax+ux*s-uz*o*side,az+uz*s+ux*o*side);
          if (c<0) break;
          if (data[c+2]>=128) {if (run.at(-1)!==c) run.push(c);}
          else if (run.length) {for (const q of run) if (data[q+3]>=LOT) data[q+3]=255;break;}
          if (!run.length && o>e.half+2) break;
        }
      }
    }
  }
}

// How lawns are kept, by hash of the house: fed, ordinary, dry, weedy, worn (lawn-shade.js), of a hundred.
const SHARE=[24,34,14,16,12],REACH=32;
/**
 * Whose lawn each metre of open ground is: the nearest house's, found alike from both sides of a tile's edge, written where the shore
 * channel says "no water near" (layer 2 alpha). Large buildings are kept by one firm: fed or ordinary. Then the lie of the land:
 * a hollow holds water and stays green, a crown or a steep bank to the sun dries out first (layer 2 red, the condition).
 */
export function markLots(tile) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size,near=new Float32Array(size*size).fill(REACH);
  if (data.length<plane*3) return;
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
      if (data[o+2]<128) continue;
      const x=w+(k+.5)*cell-f.x,z=n+(r+.5)*cell-f.z,d=Math.hypot(Math.max(0,Math.abs(x*f.ux+z*f.uz)-f.hu),Math.max(0,Math.abs(z*f.ux-x*f.uz)-f.hv));
      if (d>=near[i] || data[o+3]<LOT) continue;
      near[i]=d;data[o+3]=code;
    }
  }
  strips(tile,(x,z)=>{const i=Math.floor(x-w),j=Math.floor(z-n);return i<0 || j<0 || i>=size || j>=size?-1:plane*2+(j*size+i)*4;});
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
