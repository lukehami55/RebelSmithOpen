import {fromRing} from '../ground/clip.js';
import {freewayVerge} from '../roads/approaches.js';
import {fillPolygon} from './raster.js';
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

export function readMargins(tile,site,canopy,crowns) {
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
