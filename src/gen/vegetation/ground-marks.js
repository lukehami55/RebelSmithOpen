// What plants do to the ground they stand in, written into the tile's cover texture:
// a ring round every trunk, planting beds, and the distance to the nearest paving.
// The ground shader (render/ground-materials.js) and the grass read it back.
// Layer 3: RG offset to the nearest trunk or support (1/32 m), B ring
// (kind*51 + 1..50 radius steps, multiples of 51 for supports), A bed distance.
import {mownOf} from '../ground/mown.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {gapTo} from '../../world/clearance.js';
import {FOOT} from '../../core/lawn-code.js';
import {wander} from '../ground/cover.js';

const MARGIN=4;                 // the cover reaches this far past its tile (gen/ground/index.js)
const PAD_FADE=.8;              // rings fade out this close to the tile edge, so neighbours always meet
export const RING={grass:1,dirt:2,litter:3,needles:4,mulch:5};
export const BED_REACH=1.5;     // metres of signed distance kept either side of a bed's edge

const hash01=(x,z,salt)=>hashPoint(x,z,salt)/4294967296;

/**
 * What lies round a trunk, from the kind of tree and its place: {kind,r} in metres. Mulch is a thing people spread: young trees in lots, islands
 * and new plantings, some yard trees; most lawn trees stand in turf up to a thin unmown ring, woods in their own litter, spruce over needles.
 */
export function ringOf(tree,{managed,commercial,cramped,wood,arid,conifer,origin}) {
  const [fx,fz]=fixedOf(tree.x,tree.z,origin),h=hash01(fx,fz,83),trunk=.12+tree.height*.014,young=tree.radius<2.6;
  if (tree.form==='saguaro') return {kind:'grass',r:.3};
  if (arid) return {kind:'dirt',r:Math.min(1.5,.5+trunk*2+.4*h)};
  if (wood) return {kind:conifer?'needles':'litter',r:conifer?Math.min(2.5,tree.radius*.65):.7+trunk+.5*h};
  if (commercial) return h<(young?.85:.55)?{kind:'mulch',r:Math.min(1.4,.6+trunk*1.3+.3*h)}:{kind:'grass',r:.3+trunk};
  // A conifer's skirt kills the turf beneath it.
  if (conifer && tree.radius>1.2) return {kind:h<.18 && managed?'mulch':'needles',r:Math.min(2.4,tree.radius*(h<.18?.7:.6))};
  if (cramped) return h<.3?{kind:'mulch',r:Math.min(1.1,.5+trunk)}:{kind:'grass',r:.28+trunk};
  if (managed) {
    const mulch=young?.48:.17,bare=mulch+.1;
    return h<mulch?{kind:'mulch',r:Math.min(1.3,.5+trunk*1.2+.4*hash01(fx,fz,89))}:h<bare?{kind:'dirt',r:.28+trunk*1.5}:{kind:'grass',r:.3+trunk};
  }
  return {kind:h<.3?'litter':'grass',r:.35+trunk*1.6};
}

/** Adds the fourth layer (trunks) and the bed and edge channels to tile.cover, in place. */
export function markGround(tile,{trees,beds=[],rings=[]},site) {
  const cover=tile.cover;
  if (!cover?.data) return;
  const {size,bounds:[w,n,e]}=cover,cell=(e-w)/size,plane=size*size*4;
  const data=new Uint8Array(plane*(cover.rock?5:4));
  data.set(cover.data.subarray(0,plane*3));
  edges(tile,data.subarray(plane*2,plane*3),{size,w,n,cell},site);
  paintBeds(beds,data.subarray(plane*3),{size,w,n,cell});
  paintRings(trees,rings,data.subarray(plane*3),{size,w,n,cell},tile.space?.claims);
  verge(tile,data,plane,{size,w,n,cell},site);
  if (cover.rock) {data.set(cover.rock,plane*4);cover.rock=null;} // the fifth: ground in the rock's colour (gen/rock/country.js)
  cover.data=data;
}

function edges(tile,layer,{size,w,n,cell},site) {
  const clearance=tile.clearance;
  if (!clearance) return;
  const inside=paved(layer,size,cell),open=new Float32Array(size*size);
  for (let r=0,o=0,q=0;r<size;r++) for (let k=0;k<size;k++,o+=4,q++) {
    const x=w+(k+.5)*cell,z=n+(r+.5)*cell;
    // On paving: how far in, for what the plow leaves along its edge (render/season-shade.js) and where an edge without a kerb crumbles.
    // Counted in cells alone it was up to half a metre wrong, as the street happened to lie on them: one kept its bites, the next hid them.
    if (layer[o+2]<128) {
      const near=-(tile.openGround?.(x,z) ?? 0);
      layer[o+2]=Math.max(4,Math.min(127,Math.round(128-(near>0 && near<2.4?near:inside[q])*32)));open[q]=-1;continue;
    }
    open[q]=Math.min(clearance(x,z),site?site.roofAt(x,z)-.1:9);
  }
  // Whatever any kit stood on the ground grows no grass and drops no litter: decks, stoops, mats, pads, posts, benches, play pieces.
  for (const c of tile.space?.claims ?? []) {
    if (c.y0>.3 || GROWS.has(c.kind)) continue;
    const [x0,z0,x1,z1]=c.box,reach=3;
    for (let r=Math.max(0,Math.floor((z0-reach-n)/cell));r<=Math.min(size-1,Math.floor((z1+reach-n)/cell));r++)
      for (let k=Math.max(0,Math.floor((x0-reach-w)/cell));k<=Math.min(size-1,Math.floor((x1+reach-w)/cell));k++) {
        const q=r*size+k;
        if (open[q]>=0) open[q]=Math.min(open[q],gapTo(c.shape,w+(k+.5)*cell,n+(r+.5)*cell));
      }
  }
  for (let q=0;q<open.length;q++) if (open[q]>=0) layer[q*4+2]=Math.max(128,Math.min(255,Math.round(128+open[q]*32)));
}
// Claims that are turf or planting themselves, overhead, or a surface already: they mask nothing.
const GROWS=new Set(['tree','hedge','plant','crop','bed','field','island','way','track','stall','median','court','pool','deck']);

/** Metres in from the edge of the paving, to 3.8, by two sweeps of a chamfer. */
function paved(layer,size,cell) {
  const d=new Float32Array(size*size),a=cell,b=cell*1.414;
  for (let i=0;i<size*size;i++) d[i]=layer[i*4+2]<128?3.8:0;
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const i=r*size+k;
    if (!d[i]) continue;
    // Half a cell: the edge lies between this cell and the open one.
    let v=d[i];
    if (k) v=Math.min(v,d[i-1]+a);
    if (r) {v=Math.min(v,d[i-size]+a);if (k) v=Math.min(v,d[i-size-1]+b);if (k<size-1) v=Math.min(v,d[i-size+1]+b);}
    d[i]=v;
  }
  for (let r=size-1;r>=0;r--) for (let k=size-1;k>=0;k--) {
    const i=r*size+k;
    if (!d[i]) continue;
    let v=d[i];
    if (k<size-1) v=Math.min(v,d[i+1]+a);
    if (r<size-1) {v=Math.min(v,d[i+size]+a);if (k<size-1) v=Math.min(v,d[i+size+1]+b);if (k) v=Math.min(v,d[i+size-1]+b);}
    d[i]=v;
  }
  for (let i=0;i<d.length;i++) if (d[i]) d[i]-=cell*.5;
  return d;
}

/** beds: {ax,az,bx,bz,r} a strip with round ends, or {ring} an outline (shrunk by `inset`). Kept as signed distance. */
function paintBeds(beds,layer,{size,w,n,cell}) {
  const put=(box,distance)=>{
    const k0=Math.max(0,Math.floor((box[0]-BED_REACH-w)/cell)),k1=Math.min(size-1,Math.ceil((box[2]+BED_REACH-w)/cell));
    const r0=Math.max(0,Math.floor((box[1]-BED_REACH-n)/cell)),r1=Math.min(size-1,Math.ceil((box[3]+BED_REACH-n)/cell));
    for (let r=r0;r<=r1;r++) for (let k=k0;k<=k1;k++) {
      // A bed ends, gently bowed, before an edge it cannot cross.
      const x=w+(k+.5)*cell,z=n+(r+.5)*cell,room=Math.min(k+.5-MARGIN/cell,r+.5-MARGIN/cell,size-MARGIN/cell-k-.5,size-MARGIN/cell-r-.5)*cell-.35-.25*Math.sin((x+z)*1.3);
      const d=Math.min(distance(x,z),room),o=(r*size+k)*4+3;
      const v=Math.round(Math.max(0,Math.min(1,(d+BED_REACH)/(2*BED_REACH)))*255);
      if (v>layer[o]) layer[o]=v;
    }
  };
  for (const b of beds) {
    if (b.ring) {
      const box=[Infinity,Infinity,-Infinity,-Infinity];
      for (const [x,z] of b.ring) {box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);}
      put(box,(x,z)=>ringDistance(b.ring,x,z)-(b.inset ?? 0));
    } else {
      const dx=b.bx-b.ax,dz=b.bz-b.az,l=dx*dx+dz*dz || 1e-9;
      put([Math.min(b.ax,b.bx)-b.r,Math.min(b.az,b.bz)-b.r,Math.max(b.ax,b.bx)+b.r,Math.max(b.az,b.bz)+b.r],(x,z)=>{
        const t=Math.max(0,Math.min(1,((x-b.ax)*dx+(z-b.az)*dz)/l));
        return b.r-Math.hypot(x-b.ax-dx*t,z-b.az-dz*t);
      });
    }
  }
}

/** Signed distance to an outline, positive inside. */
export function ringDistance(ring,x,z) {
  let best=Infinity,inside=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1e-9)));
    best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
    if ((az>z)!==(bz>z) && x<ax+(z-az)/(bz-az)*dx) inside=!inside;
  }
  return inside?best:-best;
}

// Each texel holds the offset to its nearest trunk, so the shader can draw exact circles.
function paintRings(trees,rings,layer,{size,w,n,cell},claims) {
  const nearest=new Float32Array(size*size).fill(Infinity);
  trees.forEach((t,i)=>{
    // Only this tile draws its trees' rings: one that would cross the edge is drawn small enough to stay whole.
    const room=Math.min(t.x-w-MARGIN,t.z-n-MARGIN,w+size*cell-MARGIN-t.x,n+size*cell-MARGIN-t.z)-PAD_FADE;
    const ring=rings[i] && {...rings[i],r:Math.min(rings[i].r,room)};
    if (!ring || ring.r<.2) return;
    const reach=Math.min(3.8,ring.r+1.6);
    for (let r=Math.max(0,Math.floor((t.z-reach-n)/cell));r<=Math.min(size-1,Math.floor((t.z+reach-n)/cell));r++)
      for (let k=Math.max(0,Math.floor((t.x-reach-w)/cell));k<=Math.min(size-1,Math.floor((t.x+reach-w)/cell));k++) {
        const x=w+(k+.5)*cell,z=n+(r+.5)*cell,dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz),q=r*size+k;
        // Weighted by size, so a small tree does not cut a large ring off.
        if (d>reach || d-ring.r*.6>=nearest[q]) continue;
        nearest[q]=d-ring.r*.6;
        layer[q*4]=Math.max(0,Math.min(255,Math.round(128+dx*32)));
        layer[q*4+1]=Math.max(0,Math.min(255,Math.round(128+dz*32)));
        layer[q*4+2]=(RING[ring.kind]-1)*51+Math.max(1,Math.min(50,Math.round(ring.r*20)));
      }
  });
  // Use the unused radius codes for actual feet. Keep trunk and bed data,
  // and ignore overhead boxes and reservations for walking or turning.
  function support(x,z,radius) {
    const code=51*Math.max(1,Math.round(radius*10));
    for (let j=Math.max(0,Math.floor((z-n-2)/cell));j<Math.min(size,(z-n+2)/cell);j++)
      for (let i=Math.max(0,Math.floor((x-w-2)/cell));i<Math.min(size,(x-w+2)/cell);i++) {
        const q=j*size+i,o=q*4,dx=x-w-(i+.5)*cell,dz=z-n-(j+.5)*cell,d=Math.hypot(dx,dz);
        if (d>1.9 || layer[o+2]%51 || d>=nearest[q]) continue;
        nearest[q]=d;
        layer[o]=Math.round(128+dx*32);
        layer[o+1]=Math.round(128+dz*32);
        layer[o+2]=code;
      }
  }
  for (const {kind,shape,id,y0} of claims ?? []) {
    if (y0>.2 || !/^(pole|signal|lamp|hydrant|cabinet|sign|building)$/.test(kind) &&
        !(kind==='furniture' && /planter|pot/i.test(id))) continue;
    if (shape.ring) {
      for (const [x,z] of shape.ring) support(x,z,.1);
      continue;
    }
    const {x,z,r,hu,hv}=shape;
    if (!Number.isFinite(x) || !Number.isFinite(z) || (r ?? Math.max(hu,hv))>1.25) continue;
    support(x,z,kind==='furniture' || kind==='cabinet'?Math.min(.5,r ?? Math.min(hu,hv)):.15);
  }
}

// Beside a road with no curb the turf gives way to a ragged gravel edge.
function verge(tile,data,plane,{size,w,n,cell},site) {
  const edges=tile.network?.edges?.filter(x=>x.curbed===false && !x.bridge && x.half>2 && x.service!=='driveway');
  if (!edges?.length || !tile.surfaceAt) return;
  const bounds=[w,n,w+size*cell,n+size*cell],mown=tile.region?.arid || !tile.vectors?null:mownOf(tile.vectors,bounds);
  for (const edge of edges) {
    if (edge.box && (edge.box[2]<bounds[0]-8 || edge.box[0]>bounds[2]+8 || edge.box[3]<bounds[1]-8 || edge.box[1]>bounds[3]+8)) continue;
    const reach=edge.half+1.5;
    for (let i=1;i<edge.points.length;i++) {
      const [ax,az]=edge.points[i-1],[bx,bz]=edge.points[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1e-9;
      const k0=Math.max(0,Math.floor((Math.min(ax,bx)-reach-w)/cell)),k1=Math.min(size-1,Math.ceil((Math.max(ax,bx)+reach-w)/cell));
      const r0=Math.max(0,Math.floor((Math.min(az,bz)-reach-n)/cell)),r1=Math.min(size-1,Math.ceil((Math.max(az,bz)+reach-n)/cell));
      for (let r=r0;r<=r1;r++) for (let k=k0;k<=k1;k++) {
        const x=w+(k+.5)*cell,z=n+(r+.5)*cell,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)),d=Math.hypot(x-ax-dx*t,z-az-dz*t)-edge.half;
        if (d>1.5 || d<-.6) continue;
        const o=(r*size+k)*4,amount=Math.round(170*(1-Math.max(0,d)/1.5)*(.55+.45*hash01(x,z,97)));
        if (data[plane*2+o+2]<128) continue;
        // How wide it lies bare there the picture has told, and the ground has drawn it (gen/ground/verge.js); among houses it is grass to the paving.
        if (tile.verge?.at(x,z) || mown?.town(x,z)>.5) continue;
        data[plane+o+1]=Math.max(data[plane+o+1],amount);
        data[o]=Math.round(data[o]*(1-amount/255));
      }
    }
  }
}

/**
 * The strip at the foot of a thicket (plan-planting.js), two to four metres of grass nobody cuts, from the mower's line to the stems and in under
 * them: written into the cover as tall growth and as FOOT where the shore channel would name a lawn's owner. The blades read it (grass.js).
 */
export function markFoot(tile,planting) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size;
  if (data.length<plane*4) return;
  // (Not where people live: they cut up to the stems.)
  const mown=tile.region?.arid || !tile.vectors?null:mownOf(tile.vectors,tile.cover.bounds);
  for (const p of planting) if (p.foot) {
    const [X,Z]=fixedOf(p.x,p.z,tile.origin),reach=3.4+.8*wander(X*.4,Z*.4);
    for (let r=Math.max(0,Math.floor((p.z-reach-n)/cell));r<=Math.min(size-1,Math.floor((p.z+reach-n)/cell));r++) for (let k=Math.max(0,Math.floor((p.x-reach-w)/cell));k<=Math.min(size-1,Math.floor((p.x+reach-w)/cell));k++) {
      const o=(r*size+k)*4,c=o+plane*2,x=w+(k+.5)*cell,z=n+(r+.5)*cell;
      if (data[c+3]!==255 || data[c+2]<140 || data[plane*3+o+3]>127 || data[o]+data[o+1]+data[o+2]+data[o+3]<110 || Math.hypot(x-p.x,z-p.z)>reach) continue;
      const side=tile.verge?.at(x,z);
      if (side && side.d+(side.mow<.5?0:wander(...fixedOf(x,z,tile.origin)))<side.mow || mown && (mown.home(x,z)>0 || mown.town(x,z)>.5 && mown(x,z)>0)) continue;
      for (const [q,share] of [[0,.9],[1,.55],[3,.7]]) {const v=Math.round(data[o+q]*share);data[o+q]-=v;data[o+2]+=v;}
      data[c+3]=FOOT;
    }
  }
}

/** Reads a tile's cover at a point (main thread): {bed, trunk:{d,r,kind}|null, edge}. */
export function marksAt({data,size,bounds},x,z) {
  const cell=(bounds[2]-bounds[0])/size,u=(x-bounds[0])/cell,v=(z-bounds[1])/cell,i=Math.max(0,Math.min(size-1,Math.floor(u))),j=Math.max(0,Math.min(size-1,Math.floor(v)));
  const plane=size*size*4,o=(j*size+i)*4;
  if (data.length<plane*4) return {bed:-BED_REACH,trunk:null,edge:4};
  const bilinear=channel=>{
    const a=Math.max(0,Math.min(size-2,Math.floor(u-.5))),b=Math.max(0,Math.min(size-2,Math.floor(v-.5))),s=Math.max(0,Math.min(1,u-.5-a)),t=Math.max(0,Math.min(1,v-.5-b));
    const at=(p,q)=>data[channel+(q*size+p)*4];
    return (at(a,b)*(1-s)+at(a+1,b)*s)*(1-t)+(at(a,b+1)*(1-s)+at(a+1,b+1)*s)*t;
  };
  const m=plane*3+o,code=data[m+2];
  let trunk=null;
  if (code%51) {
    const tx=bounds[0]+(i+.5)*cell+(data[m]-128)/32,tz=bounds[1]+(j+.5)*cell+(data[m+1]-128)/32;
    trunk={d:Math.hypot(x-tx,z-tz),r:((code-1)%51+1)/20,kind:Math.floor((code-1)/51)+1};
  }
  return {bed:bilinear(plane*3+3)/255*2*BED_REACH-BED_REACH,trunk,edge:(bilinear(plane*2+2)-128)/32};
}
export const EDGE_FADE=PAD_FADE;
