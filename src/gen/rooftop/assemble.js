import {owns,rectangle} from './geometry.js';
import {spaceOf} from '../../world/clearance.js';
import {greenhouse,mounted} from './recipe.js';

const excluded=new Set(['road','curb','parking','driveway','path','water','building','sidewalk','court','pool']);
function open(tile,ring,pad=false) {
  for (const [x,z] of [...ring,[(ring[0][0]+ring[2][0])/2,(ring[0][1]+ring[2][1])/2]]) {
    const surface=tile.surfaceAt?.(x,z);
    if (excluded.has(surface) && !(pad && surface==='court') || (tile.clearance?.(x,z) ?? 12)<.35) return false;
  }
  return true;
}
export function groundPieces(tile,sites) {
  const out=[];
  for (const o of sites.panels) {
    const r=rectangle(o.x,o.z,o.w,o.d,o.angle);if (!open(tile,r)) continue;
    const heights=r.map(q=>tile.height(...q));
    if (Math.max(...heights)-Math.min(...heights)>2.1) continue;
    out.push(...mounted(o.x,o.z,{...o,y:Math.max(...heights),groundMounted:true}));
  }
  for (const o of sites.glass) if (open(tile,rectangle(o.x,o.z,o.width*o.bays,o.length,o.angle))) out.push(...greenhouse(o.x,o.z,o));
  for (const p of sites.equipment) if (open(tile,rectangle(p.x,p.z,p.w,p.d,p.angle),p.kind==='roof.inverter')) out.push(p);
  return out;
}
/** Posts of a roof over stalls stand between the cars: moved along the row to the next line, or left out. */
function footing(p,space) {
  const c=Math.cos(p.angle),s=Math.sin(p.angle),r=Math.max(.12,p.w*.5);
  for (let k=0;k<=9;k++) for (const side of k?[1,-1]:[1]) {
    const d=side*k*.3,x=p.x+c*d,z=p.z+s*d;
    if (!space.blocker('panel',{x,z,r},{gap:.02,y0:0,y1:2.4,owner:'solar'})) return {x,z};
  }
  return null;
}
export function assembleRooftop(tile,pieces) {
  const kinds=new Map(),colliders=[],counts={},space=tile.surfaceAt?spaceOf(tile):null;
  for (let p of pieces) {
    if (!p.owner && !owns(tile.bounds,p.x,p.z)) continue;
    if (space && p.post && p.groundMounted) {
      const at=footing(p,space);
      if (!at) continue;
      p={...p,...at};
    }
    const t=p.tint ?? [1,1,1],ground=p.y==null || p.post && p.groundMounted?tile.height(p.x,p.z):p.y,name=p.kind.slice(5);
    let y=p.y ?? ground+(p.lift ?? 0),h=p.h;
    if (p.post && p.groundMounted) {h+=y-ground;y=ground;}
    if (!kinds.has(p.kind)) kinds.set(p.kind,[]);
    kinds.get(p.kind).push(p.x,y,p.z,-p.angle,p.w,h,p.d,p.variant ?? 11,...t,0);
    counts[name]=(counts[name] ?? 0)+1;
    if (!p.owner && ['ridgeVent','endDoor','walkway','helipad'].includes(name)) continue;
    const id=p.owner ?? 'roof:'+name+':'+Math.round(p.x*10)+','+Math.round(p.z*10);
    const r=p.post?rectangle(p.x,p.z,p.w*1.1,p.w*1.1,p.angle):rectangle(p.x,p.z,p.w,p.d,p.angle);
    colliders.push({type:'prism',ring:r,y0:p.table?y-h/2:y-(p.base || p.post ? .18 : 0),y1:p.table?y+h/2+.06:y+h,kind:p.kind,id,material:p.glazing?'glass':'metal'});
  }
  return {instances:[...kinds].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)})),meshes:[],colliders,meta:{counts}};
}
export const previewPieces=pieces=>({instances:pieces.map(p=>({kind:p.kind,x:p.x,y:p.y ?? p.lift ?? 0,z:p.z,yaw:-p.angle,scale:[p.w,p.h,p.d],variant:p.variant ?? 11,tint:p.tint ?? [1,1,1]})),meshes:[]});
