// Is there mapped water at a point? Over everything known round a window, on a lattice fixed to the world.
import {fillPolygon} from '../ground/raster.js';

const CELL=256,STEP=4;
/** polygons: [{outer,holes,box}] -> wet(x,z). Blocks are filled as they are asked for. */
export function wetAt(polygons) {
  const blocks=new Map();
  let lastKey=NaN,last=null;
  return (x,z)=>{
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=i*65536+j;
    if (key!==lastKey) {
      if (!blocks.has(key)) {
        const box=[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL],n=CELL/STEP,grid={bounds:box,step:STEP,cols:n,rows:n,data:new Uint8Array(n*n)};
        for (const p of polygons) if (p.box[0]<box[2] && p.box[2]>box[0] && p.box[1]<box[3] && p.box[3]>box[1]) {
          // Holes of one body must not dry out another.
          if (!p.holes?.length) {fillPolygon(grid,[p.outer],1);continue;}
          const own={...grid,data:new Uint8Array(n*n)};
          fillPolygon(own,[p.outer,...p.holes],1);
          for (let k=0;k<own.data.length;k++) if (own.data[k]) grid.data[k]=1;
        }
        blocks.set(key,grid.data);
      }
      lastKey=key;last=blocks.get(key);
    }
    return last[Math.floor((z-j*CELL)/STEP)*(CELL/STEP)+Math.floor((x-i*CELL)/STEP)]===1;
  };
}
