// Where somebody mows. Green ground is lawn only round buildings, on kept grounds and along the road's edge; the rest of the open country is
// tall grass and weeds, whatever its colour from the air. Read from the map alone on a lattice fixed to the world, so near tiles, their
// neighbours and the distant country agree.
import {tendedAt} from './tended.js';
const STEP=4,KEPT=8,NEVER=-99;
// Metres of mown ground round a building, and more of it where the map says people live or work; none past what a tile's own halo shows.
const HOME=24,ZONED=38,WATERED=13;
const HALF={motorway:9,trunk:8,primary:7,secondary:6.5,tertiary:5.5,residential:4.5,unclassified:4,living_street:4.5};
// The first pass of the mower beside a road; along a big one the whole clear zone.
const VERGE={motorway:9,trunk:8,primary:6,secondary:4.6};
// In town somebody mows from the pavement to the fence, whatever the road: so much more.
const TOWN=7;
const GROUNDS=/^(grass|village_green|recreation_ground|cemetery|garden|flowerbed)$/,WHOLE=/^(education|medical|cemetery|religious)$/;

// The ground stage asks first and with the wider bounds; the plants of the same tile are answered from its lattice.
const MADE=new WeakMap();
/**
 * (x,z) -> metres inside mown ground (negative outside), or null where the map cannot say. tile.vectors as read by data/vectors.js.
 * .town(x,z): 0..1, whether people live or work here.
 * .home(x,z): the same metres where only yards and kept grounds count, not the strip beside a road: what grows there the photograph says.
 * dry: country where grass needs a hose. A yard is kept a few steps from the house, and the brush beyond comes down to the road.
 */
export function mownOf(vectors,bounds,dry=false) {
  if (!vectors?.nearBuildings) return null;
  const made=MADE.get(vectors)?.[+dry],[w,n,e,s]=bounds;
  if (made && made.w<=w && made.n<=n && made.e>=e && made.s>=s) return made.at;
  const at=lattice(vectors,bounds,dry),both=MADE.get(vectors) ?? [];
  both[+dry]={w,n,e,s,at};MADE.set(vectors,both);
  return at;
}

function lattice(vectors,[w,n,e,s],dry) {
  const homes=vectors.nearBuildings;
  const i0=Math.floor(w/STEP)-1,j0=Math.floor(n/STEP)-1,cols=Math.ceil(e/STEP)-i0+2,rows=Math.ceil(s/STEP)-j0+2,data=new Float32Array(cols*rows).fill(NEVER);
  const stamp=([a,b,c,d],reach,depth)=>{
    const u0=Math.max(0,Math.ceil((a-reach)/STEP)-i0),u1=Math.min(cols-1,Math.floor((c+reach)/STEP)-i0),v0=Math.max(0,Math.ceil((b-reach)/STEP)-j0),v1=Math.min(rows-1,Math.floor((d+reach)/STEP)-j0);
    for (let v=v0;v<=v1;v++) for (let u=u0;u<=u1;u++) {const q=depth((u+i0)*STEP,(v+j0)*STEP,v*cols+u);if (q>data[v*cols+u]) data[v*cols+u]=q;}
  };
  const lived=new Uint8Array(cols*rows),town=new Uint8Array(cols*rows),far=STEP*2;
  const within=(p,visit)=>{if (p.outer) stamp(p.box ?? extent(p.outer),0,(x,z,k)=>inside(p,x,z)?visit(k):NEVER);};
  for (const p of vectors.zones ?? []) {
    if (/residential|developed/.test(p.subtype)) within(p,k=>{lived[k]=town[k]=1;return NEVER;});
    else if (WHOLE.test(p.subtype)) within(p,()=>KEPT);
  }
  for (const p of vectors.land ?? []) if (GROUNDS.test(p.kind)) within(p,()=>KEPT);
  // A park is mown where it is laid out for people. (Cells are read at their corners here, at their middles there.)
  const o=STEP/2,kept=tendedAt({vectors},{bounds:[i0*STEP-o,j0*STEP-o,(i0+cols)*STEP-o,(j0+rows)*STEP-o],step:STEP});
  if (kept) for (let k=0;k<data.length;k++) if (kept[k]) data[k]=KEPT;
  for (const p of vectors.pitches ?? []) if (p.box) stamp(p.box,KEPT+far,(x,z)=>KEPT-gap(p.box,x,z));
  for (const p of vectors.golf ?? []) if (p.box && /green|tee|fairway/.test(p.kind)) stamp(p.box,KEPT+far,(x,z)=>KEPT-gap(p.box,x,z));
  for (const b of homes) if (b.box && !(b.minHeight>1) && !(b.area<30)) stamp(b.box,ZONED+far,(x,z,k)=>{const off=gap(b.box,x,z);if (off<ZONED) town[k]=1;return (dry?WATERED:lived[k]?ZONED:HOME)-off;});
  const home=data.map(v=>Math.max(-far,Math.min(KEPT,v)));
  for (const r of vectors.roads ?? []) {
    const half=HALF[r.cls];
    if (!half || r.bridge || r.tunnel) continue;
    const reach=half+(VERGE[r.cls] ?? 2.8)*(dry?.4:1);
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1;
      stamp([Math.min(ax,bx),Math.min(az,bz),Math.max(ax,bx),Math.max(az,bz)],reach+far+TOWN,(x,z,k)=>{
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
        return reach+(town[k] && !dry?TOWN:0)-Math.hypot(ax+dx*t-x,az+dz*t-z);
      });
    }
  }
  for (let k=0;k<data.length;k++) data[k]=Math.max(-far,Math.min(KEPT,data[k]));
  const read=data=>(x,z)=>{
    const u=x/STEP-i0,v=z/STEP-j0,i=Math.max(0,Math.min(cols-2,Math.floor(u))),j=Math.max(0,Math.min(rows-2,Math.floor(v))),a=Math.max(0,Math.min(1,u-i)),b=Math.max(0,Math.min(1,v-j)),k=j*cols+i;
    return (data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+cols]*(1-a)+data[k+cols+1]*a)*b;
  };
  return Object.assign(read(data),{town:read(town),home:read(home)});
}

const gap=([a,b,c,d],x,z)=>Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d));
function extent(ring) {
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for (const [x,z] of ring) {a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);}
  return [a,b,c,d];
}
function inside(p,x,z) {
  let odd=false;
  for (const ring of [p.outer,...(p.holes ?? [])]) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i];
    if ((az>z)!==(bz>z) && x<ax+(z-az)/(bz-az)*(bx-ax)) odd=!odd;
  }
  return odd;
}
