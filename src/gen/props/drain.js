import {polygon} from '../buildings/mesh.js';
import {FINISH} from '../buildings/style.js';
import {sidesAt} from '../roads/gores.js';

// The outer 48 cm of a kerbed road is gutter. Only use the inner face of a
// continuous full-height kerb, well away from crossings and driveway ramps.
export function gutterDrain(tile,sink,edge,p,s,side) {
  const {field,surfaceAt,bounds:[w,n,e,b]}=tile;
  if (!field?.curbStep || edge.streetBands?.length || edge.taperA || edge.taperB) return;
  const width=sidesAt(edge,s)[side>0?1:0],dx=p.dx*side,dz=p.dz*side;
  const x=p.x-dz*width,z=p.z+dx*width;
  if (x<w || x>=e || z<n || z>=b) return;
  for (const f of [-.85,0,.85]) {
    const u=x+dx*f,v=z+dz*f;
    if (surfaceAt(u+dz*.31,v-dx*.31)!=='road' || !/^(ground|sidewalk|path)$/.test(surfaceAt(u-dz*.31,v+dx*.31)) ||
        field.curbStep(u,v)<.14 || field.curbStep(u+dz*.47,v-dx*.47)>.01) return;
  }
  const mesh=sink.near('bldgTrim',95),finish=[FINISH.metal,0];
  const at=(f,r,h)=>{
    const u=x+dx*f+dz*r,v=z+dz*f-dx*r;
    return [u,field.base(u,v)+h,v];
  };
  const plate=(a,b,l,r,h,color)=>polygon(mesh,[at(a,l,h),at(b,l,h),at(b,r,h),at(a,r,h)],color,null,finish);
  plate(-.4,.4,.06,.39,.009,[.086,.08,.075]);
  for (let i=-3;i<=3;i++) plate(i*.1-.028,i*.1+.028,.1,.35,.012,[.012,.013,.014]);
}
