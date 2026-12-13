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
  // From the lane the upright mouth reads long after the grate foreshortens.
  // Spend two of the old slots on its recess and lintel. The low edge meets
  // the grate and both faces stay within the existing gutter and curb height.
  const iron=[.065,.060,.054],voidTone=[.005,.006,.007];
  plate(-.4,.4,.11,.39,.009,iron);
  for (let i=-2;i<=2;i++) plate(i*.14-.044,i*.14+.044,.16,.355,.012,voidTone);
  const face=(w,r0,y0,r1,y1,c)=>polygon(mesh,[at(-w,r0,y0),at(-w,r1,y1),at(w,r1,y1),at(w,r0,y0)],c,null,finish);
  face(.36,.155,.01,.097,.105,voidTone);
  face(.4,.112,.105,.086,.134,[.15,.14,.12]);
}
