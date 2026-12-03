import {inside,owns,subset,touches} from './layout.js';

// Bright little discs on pale sand, surrounded on all four sides by neutral sand. Only
// a group is admitted: a single towel, sign or lifeguard float is too ambiguous.
export function beachFurniture(tile) {
  const v=tile.vectors,out=[],seen=[],photo=tile.imagery;if (!v.sand?.length) return out;
  for (const p of v.sand) if (touches(p.box,tile.bounds) && photo) {
    const box=subset(p.box,tile.bounds);
    for (let z=Math.ceil(box[1]/2)*2;z<box[3];z+=2) for (let x=Math.ceil(box[0]/2)*2;x<box[2];x+=2) {
      const c=photo.color(x,z);if (!c || Math.max(...c)<145 || Math.max(...c)-Math.min(...c)<58 || c[1]>Math.max(c[0],c[2]) || !inside(p,x,z)) continue;
      const sand=(u,d)=>{const q=photo.color(x+u,z+d);return q && Math.min(...q)>105 && Math.max(...q)-Math.min(...q)<55;};
      if (![[2,0],[-2,0],[0,2],[0,-2]].every(q=>sand(...q)) || ![[.52,0],[-.52,0],[0,.52],[0,-.52]].every(([u,d])=>{const q=photo.color(x+u,z+d);return q && Math.max(...q)-Math.min(...q)>29;})) continue;
      seen.push({kind:'umbrella',x,z,yaw:0,id:p.id,variant:c[0]>c[2]?0:3,confidence:.81});
    }
  }
  out.push(...seen.filter(p=>seen.some(q=>p!==q && Math.hypot(p.x-q.x,p.z-q.z)<22)).slice(0,24));
  for (const f of v.landmarks ?? []) if (f.kind==='fence' && f.points && v.sand.some(p=>inside(p,...f.points[Math.floor(f.points.length/2)]))) {
    for (let i=1;i<f.points.length;i++) {
      const a=f.points[i-1],b=f.points[i],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.round(Math.hypot(dx,dz)/1.6);
      for (let j=0;j<n;j++) {const x=a[0]+dx*(j+.5)/n,z=a[1]+dz*(j+.5)/n;if (owns(tile.bounds,x,z)) out.push({kind:'duneFence',id:f.id,x,z,yaw:Math.atan2(-dz,dx),confidence:.8});}
    }
  }
  return out;
}
