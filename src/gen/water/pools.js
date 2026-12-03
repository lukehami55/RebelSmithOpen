// The solid part of a swimming pool: a floor that can be stood on, walls that stop
// things, and an entry for the water query. The recreation kit draws what is seen.
import earcut from 'earcut';
import {boundsOf} from '../recreation/builder.js';
import {insideShape,ringArea} from '../recreation/geometry.js';

const SHALLOW=1.05;

/** Returns {mesh, colliders}; records the pool in tile.waterMeta. level: the deck around it. */
export function poolShell({ring,depth},tile,level) {
  const top=level+.035,water=level-.11,p=ringArea(ring)<0?ring:ring.slice().reverse(),n=p.length,floor=water-depth;
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  (tile.waterMeta ??={pools:[]}).pools.push({ring:p.map(q=>q.slice()),box,y:water,depth});
  // The floor falls along the long axis from waist deep to the pool's depth.
  const alongX=box[2]-box[0]>box[3]-box[1],fall=(x,z)=>{const t=alongX?(x-box[0])/(box[2]-box[0] || 1):(z-box[1])/(box[3]-box[1] || 1),k=Math.max(0,Math.min(1,(t-.3)/.4));return water-Math.min(depth,SHALLOW)-(depth-Math.min(depth,SHALLOW))*k;};
  const position=[],normal=[],index=[];
  const vertex=(x,y,z,nx,ny,nz)=>{position.push(x,y,z);normal.push(nx,ny,nz);return position.length/3-1;};
  // A point in the middle of each long edge keeps the slope from being cut across.
  const dense=p.flatMap((a,i)=>{const b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l/3));return Array.from({length:k},(_,j)=>[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);});
  const rim=dense.map(([x,z])=>vertex(x,fall(x,z),z,0,1,0)),tri=earcut(dense.flat());
  for (let k=0;k<tri.length;k+=3) {
    const [a,b,c]=[dense[tri[k]],dense[tri[k+1]],dense[tri[k+2]]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    index.push(rim[tri[k]],...(cross<0?[rim[tri[k+1]],rim[tri[k+2]]]:[rim[tri[k+2]],rim[tri[k+1]]]));
  }
  const colliders=[];
  for (let i=0;i<n;i++) {
    const a=p[i],b=p[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if (l<.05) continue;
    // Outward of the pool, whichever way the ring turns.
    let nx=dz/l,nz=-dx/l;
    if (insideShape((a[0]+b[0])/2+nx*.05,(a[1]+b[1])/2+nz*.05,{outer:p,holes:[]})) {nx=-nx;nz=-nz;}
    const o=[vertex(a[0],top-.1,a[1],-nx,0,-nz),vertex(b[0],top-.1,b[1],-nx,0,-nz),vertex(b[0],floor-.05,b[1],-nx,0,-nz),vertex(a[0],floor-.05,a[1],-nx,0,-nz)];
    index.push(o[0],o[1],o[2],o[0],o[2],o[3]);
    colliders.push({type:'prism',kind:'poolwall',ring:[[a[0],a[1]],[b[0],b[1]],[b[0]+nx*.3,b[1]+nz*.3],[a[0]+nx*.3,a[1]+nz*.3]],y0:floor-.3,y1:top-.02});
  }
  const P=new Float32Array(position);
  return {colliders,mesh:{material:'poolShell',position:P,normal:Int16Array.from(normal,v=>Math.round(v*32767)),uv:null,color:null,index:new Uint32Array(index),
    castShadow:false,receiveShadow:true,lod:'near',bounds:boundsOf(P)}};
}
