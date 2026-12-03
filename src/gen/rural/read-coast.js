import {boundsOf,insideShape,segmentDistance} from '../recreation/geometry.js';
import {at,inside,owns,sampleLight,subset,touches} from './layout.js';

/** Low, broad, textured rock with water on both flanks. A mapped pier takes precedence.
 * White surf runs along the beach. Its narrow bright edge is not a neutral four-metre crest. */
export function coastalWorks(tile,mapped) {
  const v=tile.vectors,wet=(v.water ?? []).filter(p=>/ocean|sea|bay/.test(p.kind)),sand=v.sand ?? [];
  if (!wet.length || !sand.length || !tile.imagery) return [];
  const box=tile.padded ?? tile.bounds,light=sampleLight(tile.imagery),out=[],known=(v.landmarks ?? []).filter(l=>l.kind==='pier' || l.kind==='breakwater');
  for (const bank of wet) {
    if (!touches(bank.box,box)) continue;
    for (let i=0;i<bank.outer.length;i++) {
      const a=bank.outer[i],b=bank.outer[(i+1)%bank.outer.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if (length<1 || !touches(boundsOf([a,b]),box,12)) continue;
      const n=Math.ceil(length/10);
      for (let k=0;k<n;k++) {
        const x=a[0]+dx*(k+.5)/n,z=a[1]+dz*(k+.5)/n;
        if (!owns(box,x,z) || !sand.some(p=>touches(p.box,[x,z,x,z],15)) || [...known,...mapped].some(p=>touches(p.box,[x,z,x,z],16)) || out.some(p=>Math.hypot(x-p.x,z-p.z)<17)) continue;
        let yaw=Math.atan2(-dz,dx);
        if (!insideShape(...at(x,z,yaw,0,6),bank)) yaw+=Math.PI;
        for (const turn of [0,-.26,.26]) {
          const dir=yaw+turn,L=(u,d)=>light(...at(x,z,dir,u,d));
          if (!(L(0,11)>Math.max(L(-8,11),L(8,11))+20)) continue;
          let reach=0,texture=0;
          for (let d=6;d<85;d+=3) {
            const left=L(-1.4,d),right=L(1.4,d),mid=L(0,d),flanks=[L(-8,d),L(8,d)];
            if (!(Math.min(left,right,mid)>Math.max(...flanks)+16 && mid>78 && mid<207) || ![-8,8].every(u=>insideShape(...at(x,z,dir,u,d),bank))) break;
            texture+=Math.abs(left-right);reach=d;
          }
          if (reach<21 || texture/(reach/3)<8) continue;
          const strips=[];for (let d=0;d<reach;d+=4) {const [px,pz]=at(x,z,dir,0,d);strips.push({x:px,z:pz,yaw:dir,width:6,length:4});}
          out.push({kind:'jetty',id:'rubble-'+Math.round(x)+'-'+Math.round(z),x,z,height:1.35,strips,confidence:.82});break;
        }
      }
    }
  }
  return out;
}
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
