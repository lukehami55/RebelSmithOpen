import {rectangle} from './storefront.js';

// The green strip between a public wall and paving can be narrower than
// the ground map's cells. Recover it only against a wall, with a hard,
// less vegetated strip beyond. Leave the door and its approach alone.
export function entranceBeds(tile,open,building,accept) {
  const image=tile.imagery;
  if (!image?.blocks || !image.ndvi || !building) return;
  for (const f of tile.buildingPlan?.frontage ?? []) {
    if (!f.door || f.engineApron || !/^(civic|school|church|office|hotel)$/.test(f.kind)) continue;
    const {x,z,dirX:nx,dirZ:nz}=f.door,ux=-nz,uz=nx;
    const [w,n,e,s]=tile.padded;
    if (x<w+22 || x>e-22 || z<n+22 || z>s-22) continue;
    for (const side of [-1,1]) {
      let start=0;
      for (let i=5;i<=18;i++) {
        const a=x+side*i*ux,b=z+side*i*uz;
        if (i<18 && building(a-nx*2,b-nz*2) && open(a+nx*8,b+nz*8)) {
          const near=image.ndvi(a+nx*2,b+nz*2),far=image.ndvi(a+nx*3.5,b+nz*3.5);
          const lane=image.ndvi(a+nx*8,b+nz*8);
          if (lane!=null && near>.07 && far>.07 && (near+far)*.5>lane+.1) {
            if (!start) start=i;
            continue;
          }
        }
        if (start && i-start>=4) {
          const u=side*(i-1+start)*.5,depth=i-start-.25,width=1.75;
          const bed=rectangle(x+ux*u+nx*2.75,z+uz*u+nz*2.75,ux,uz,depth,width);
          if (accept({...bed,width,depth,wall:true,planted:true,fill:'mulch',shrubs:Math.floor(depth/1.4)})) break;
        }
        start=0;
      }
    }
  }
}
