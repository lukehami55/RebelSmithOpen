import {fromRing} from '../ground/clip.js';
import {freewayVerge} from '../roads/approaches.js';
import {fillPolygon,makeGrid} from './raster.js';
import {project} from '../../core/line.js';
import {WATER} from './site.js';
import {SHRUB} from './shrub-size.js';

// A survey can distinguish a cut bank from a young wood even when they
// are the same colour. Require returns across the disc, not one bare cell.
function lowReturns(cells,x,z) {
  if (!cells) return false;
  const {bounds:[w,n],cols,rows,step,bare,car,tall}=cells;
  const u=Math.floor((x-w)/step),v=Math.floor((z-n)/step);
  let seen=0,high=0;
  for (let j=v-3;j<=v+3;j++) for (let i=u-3;i<=u+3;i++) {
    if (i<0 || j<0 || i>=cols || j>=rows) continue;
    const k=j*cols+i;
    if (bare[k] || car[k]) seen++;
    if (tall[k]) high++;
  }
  return seen>=27 && high<=2;
}

// Look beyond one apparent crown. A continuous strip of lit, lightly
// textured vegetation aligned with a freeway is often a cut right of way.
function litStrip({grid,layers,seg},x,z,dx,dz) {
  let samples=0,lit=0;
  for (let d=-16;d<=16;d+=4) for (const side of [-2,0,2]) {
    const k=grid.index(x+d*dx-side*dz,z+d*dz+side*dx);
    if (k<0 || !layers.valid[k]) continue;
    samples++;
    if (layers.luma[k]>86 && seg.vegMean[k]>.09 && seg.rough[k]<.125) lit++;
  }
  return samples>=17 && lit>=samples*.76;
}

// A canopy spanning a lawn can have the same density as woodland. Look
// for several gaps of lit, smooth turf around it before treating it as
// maintained. Keep the crown survey and any mapped woodland intact.
function lawns(tile,site,{grid,seg,layers}) {
  const v=tile.vectors;
  const sites=[...(v.zones ?? []).filter(p=>p.subtype==='education'),
    ...(v.grounds ?? []).filter(p=>/^(school|schoolyard|college|university|kindergarten)$/.test(p.kind)),
    ...(v.land ?? []).filter(p=>p.kind==='grass' || p.kind==='village_green')];
  if (!sites.length) return;
  // Include the cover texture's border. Four-metre cells line up on both
  // sides of a tile seam and all samples stay inside the imagery halo.
  const [w,n,e,s]=tile.bounds,g=makeGrid([w-8,n-8,e+8,s+8],4);
  const mask=new Uint8Array(g.size);
  for (const p of sites) if (p.outer) fillPolygon(g,mask,[p.outer,...(p.holes ?? [])],1);
  if (!mask.includes(1)) return;
  // Each lawn sample can support 16 neighbouring cells. Read each at
  // most once, and only where a mapped parcel requires it.
  const stride=g.width+3,read=new Uint8Array(stride*(g.height+3));
  let found=false;
  for (let j=0,k=0;j<g.height;j++) for (let i=0;i<g.width;i++,k++) if (mask[k]) {
    let turf=0,known=0,quadrants=0;
    for (let b=0;b<4;b++) for (let a=0;a<4;a++) {
      const pos=(j+b)*stride+i+a;
      if (!read[pos]) {
        const q=grid.index(g.x(i+a)-6,g.z(j+b)-6);
        read[pos]=q<0 || !layers.valid[q]?1:!seg.mask[q] && seg.vegMean[q]>=seg.floor &&
          layers.luma[q]>=.74*seg.lawn && seg.rough[q]<=.105?3:2;
      }
      if (read[pos]>=2) known++;
      if (read[pos]!==3) continue;
      turf++;
      quadrants|=1<<((a>>1)+(b&2));
    }
    if (known<12 || turf<4 || !(quadrants&(quadrants-1))) mask[k]=0;
    else found=true;
  }
  if (found) site.lawnAt=(x,z)=>!!mask[g.index(x,z)] && !site.woodAt(x,z) && !site.cropAt(x,z);
}

export function readMargins(tile,site,canopy,crowns) {
  if (canopy) lawns(tile,site,canopy);
  const roads=(tile.vectors.roads ?? []).filter(r=>/^(motorway|trunk)$/.test(r.cls) && !r.bridge && !r.tunnel);
  const fields=tile.ruralFarmland?.length || tile.vectors.farmland?.length;
  const water=tile.vectors.water?.length || tile.vectors.streams?.length;
  const clear=freewayVerge(tile.network?.edges ?? [],tile.bounds);
  if (clear.length) {
    const mask=new Uint8Array(site.grid.size);
    fillPolygon(site.grid,mask,clear.map(fromRing),1);
    site.cutAt=(x,z)=>!!mask[site.grid.index(x,z)];
  }
  const arid=tile.region?.arid;
  if (!fields && !water && !roads.length && !clear.length && !arid) return;
  let keep=0;
  for (const c of crowns) {
    const {x,z}=c;
    if (c.height>=4.5) {crowns[keep++]=c;continue;}
    const cut=site.cutAt?.(x,z);
    if (cut) continue;
    const bank=water && site.bankAt(x,z),wood=site.woodAt(x,z);
    let road=null;
    if (!wood) for (const r of roads) {
      const q=project(r.points,x,z);
      if (q && q.distance<56 && (!road || q.distance<road.distance)) road=q;
    }
    const edge=!wood && fields && (site.cropAt(x,z) || site.cropAt(x+10,z) || site.cropAt(x-10,z) || site.cropAt(x,z+10) || site.cropAt(x,z-10));
    if (c.source==='lidar') {
      // A short, broad return with foliage nearly to the ground is scrub.
      if ((bank || road || arid) && !wood && c.height<3.8 && c.radius>c.height*.5 && c.crownBase<c.height*.64) c.low=true;
    } else if (canopy && !wood && (edge || bank || road || arid)) {
      const {grid,layers,seg}=canopy;
      let rough=0,n=0,shade=0,light=0,green=0;
      for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
        const k=grid.index(x+i,z+j);
        if (k<0 || !layers.valid[k] || site.kindAt(x+i,z+j)===WATER) continue;
        rough+=seg.rough[k];n++;light+=layers.luma[k];green+=seg.vegMean[k];
        if (layers.luma[k]<52 || layers.nir[k]<seg.bright*.48) shade++;
      }
      if (n>=45) {
        const lit=shade<n*.02,flat=lit && rough<n*(edge?.095:.078);
        if (edge && flat) continue;
        const open=lit && road && light>n*96 && rough<n*.102 && litStrip(canopy,x,z,road.dx,road.dz);
        const dry=arid && green<n*.13 && shade<n*.05;
        if (open || dry || flat && (bank || road?.distance<32) ||
            (road || bank) && lit && lowReturns(tile.lidar?.vehicles,x,z)) c.low=true;
      }
    }
    if (c.low) {
      c.spread=c.radius;c.radius=Math.min(c.radius,SHRUB-.05);
      // Do not fill the recovered opening with saplings from the old mask.
      if (canopy?.wood) {
        const {grid}=canopy,r=Math.min(9,c.spread+1);
        for (let j=-r;j<=r;j+=grid.step) for (let i=-r;i<=r;i+=grid.step) {
          if (i*i+j*j<=r*r) canopy.wood[grid.index(x+i,z+j)]=0;
        }
      }
    }
    crowns[keep++]=c;
  }
  crowns.length=keep;
}
