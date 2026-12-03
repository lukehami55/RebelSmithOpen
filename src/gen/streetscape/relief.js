import {intersect,polygonRegion,rectRegion} from '../ground/clip.js';
import {meshRegion,surfacePacket} from '../ground/mesh.js';
import {surfaceAttributes} from '../recreation/assemble.js';
import {boundsOf} from '../recreation/geometry.js';

// Clip before triangulation. Every tile owns the complete rideable surface up to its boundary.
export function reliefMesh(tile,shape,finish,offset,cell=1,available=null,base=tile.height) {
  let region=polygonRegion([shape]);
  if (available) region=intersect(region,available);
  const box=boundsOf(shape.outer).map((v,i)=>i<2?Math.max(tile.bounds[i],v):Math.min(tile.bounds[i],v));
  if (box[0]>=box[2] || box[1]>=box[3]) return null;
  // Clip exactly at the tile edge, while keeping the triangulator's last partial cell.
  cell=Math.max(.001,Math.round(cell*1000)/1000);
  const grid=box.map((v,i)=>(i<2?Math.floor(v/cell):Math.ceil(v/cell))*cell);
  const height=(x,z)=>base(x,z)+offset(x,z);
  const field={height,normal(x,z,n) {
    const dx=height(x+.12,z)-height(x-.12,z),dz=height(x,z+.12)-height(x,z-.12),l=Math.hypot(dx,.24,dz);
    n[0]=-dx/l;n[1]=.24/l;n[2]=-dz/l;
  }};
  const mesh=surfacePacket(meshRegion(intersect(region,rectRegion(box)),grid,cell),'recSurface',field);
  return mesh && Object.assign(mesh,surfaceAttributes(finish,mesh.position.length/3));
}
