// One north-up path per world frame, shared by the corner and full map.
// Coordinates are local metres, just like the building and street paths.
import {lower48Polygons} from '../../data/lower48.js';
import {toWorld} from '../../data/geography.js';
import {INK} from './map-worker-ink.js';

let frame,border,shade;
export function paintCoverage(ctx,origin,scale) {
  if (!origin) return;
  if (origin!==frame) {
    frame=origin;
    border=new Path2D();
    for (const polygon of lower48Polygons()) for (const ring of polygon) {
      ring.forEach(([lon,lat],i)=>{
        const [x,z]=toWorld(lat,lon,origin);
        if (i) border.lineTo(x,z);else border.moveTo(x,z);
      });
      border.closePath();
    }
    shade=new Path2D(border);
    shade.rect(-1e7,-1e7,2e7,2e7);
  }
  ctx.save();
  ctx.globalAlpha=.7;
  ctx.fillStyle=INK.mask;
  ctx.fill(shade,'evenodd');
  ctx.globalAlpha=1;
  ctx.strokeStyle=INK.border;
  ctx.lineWidth=2.5/scale;
  ctx.stroke(border);
  ctx.restore();
}
