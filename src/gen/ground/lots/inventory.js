import {reachesTile} from './entrance-rows.js';
import {occupied} from './read-lot.js';
import {fitRows,rowRead} from './row-fit.js';

// Some small showrooms have inventory on hardstanding without any
// painted dividers. Keep the ordinary drive, obstacle and stall checks,
// but do not stripe a display row as customer parking.
export function inventoryRows(tile,open) {
  const image=tile.imagery,out=[];
  if (!image?.blocks) return out;
  for (const p of tile.buildingPlan?.buildings ?? []) {
    // The full showroom kit already sets out its stock. A dealer
    // identified only from a nearby pin needs independent evidence.
    if (p.premises!=='dealer' || p.trade!=='dealer' || !p.door) continue;
    const {x,z,dirX,dirZ}=p.door;
    if (!reachesTile(tile,p.door)) continue;
    const rows=[],rgb=[0,0,0];
    // The road can turn away from the glass at either end.
    for (const turn of [0,-.22,.22]) {
      const c=Math.cos(turn),s=Math.sin(turn),nx=dirX*c-dirZ*s,nz=dirX*s+dirZ*c,ux=-nz,uz=nx;
      for (let d=6;d<28;d+=1.25) {
        const frame=u=>({x:x+d*nx+u*ux,z:z+d*nz+u*uz,ux,uz,nx,nz});
        const light=[],green=[];
        for (let u=-29;u<30;u++) {
          const q=frame(u),a=q.x-nx*5,b=q.z-nz*5;
          if (!open(q.x,q.z) || !open(a,b)) continue;
          const c=image.color(a,b,rgb);
          if (!c) continue;
          light.push((c[0]+c[1]+c[2])/3);
          green.push(image.ndvi(a,b) ?? 0);
        }
        if (light.length<10) continue;
        const median=a=>a.sort((a,b)=>a-b)[a.length>>1];
        const L=median(light);
        if (L<74 || L>218) continue;
        // Do not run the full phase and slant search over bare asphalt.
        // Three cars expose several contrasting metres in this section.
        let changed=0;
        for (let u=-29;u<30 && changed<4;u++) {
          const q=frame(u),pixel=image.color(q.x,q.z,rgb);
          if (pixel && Math.abs((pixel[0]+pixel[1]+pixel[2])/3-L)>22) changed++;
        }
        if (changed<4) continue;
        const cols=rowRead(frame,-30,30,image,{L,ndvi:median(green)});
        for (const row of fitRows(cols,frame,{min:4,wall:true})) {
          if (row.angle || row.score<.04 || row.stalls.filter(s=>s.support).length<row.stalls.length*.7) continue;
          const cars=row.stalls.filter(s=>s.support && occupied(s,true,image));
          if (cars.length<Math.max(3,row.stalls.length*.55)) continue;
          for (const s of row.stalls) {
            s.kind='stock';
            s.occupancy=cars.includes(s)?.96:0;
          }
          rows.push(row);
        }
      }
    }
    if (rows.length) out.push({key:'stock:'+p.id,rows:rows.sort((a,b)=>b.score*b.stalls.length-a.score*a.stalls.length)});
  }
  return out;
}
