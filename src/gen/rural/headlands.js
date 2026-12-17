import {area,inside,touches} from './layout.js';

// A dirt avenue can be missing from the road map while both of its banks
// survive as the long, parallel edges of two mapped plantings. Clip their
// common length and keep that intervening strip free of fallback crop rows.
export function headlands(tile,plots) {
  const bounds=tile.padded??tile.bounds,out=[],edges=[];
  const candidates=plots.filter(p=>touches(p.box,bounds,18));
  if(candidates.length<2)return out;
  for(const p of candidates){
    for(let i=0,j=p.outer.length-1;i<p.outer.length;j=i++){
      const a=p.outer[j],b=p.outer[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<12)continue;
      const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
      if(touches(box,bounds,18))edges.push({p,a,b,len,box,ux:dx/len,uz:dz/len});
    }
  }
  edges.sort((a,b)=>String(a.p.id).localeCompare(String(b.p.id)) || a.a[0]-b.a[0] || a.a[1]-b.a[1]);
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
    const l=edges[i],r=edges[j];
    if(l.p===r.p || !touches(l.box,r.box,17) || Math.abs(l.ux*r.ux+l.uz*r.uz)<.99)continue;
    const project=q=>(q[0]-l.a[0])*l.ux+(q[1]-l.a[1])*l.uz;
    const c=project(r.a),d=project(r.b),from=Math.max(0,Math.min(c,d)),to=Math.min(l.len,Math.max(c,d));
    if(to-from<10)continue;
    const left=t=>[l.a[0]+t*l.ux,l.a[1]+t*l.uz];
    const right=t=>{const f=(t-c)/(d-c);return [r.a[0]+f*(r.b[0]-r.a[0]),r.a[1]+f*(r.b[1]-r.a[1])];};
    const distance=t=>{const a=left(t),b=right(t);return Math.hypot(a[0]-b[0],a[1]-b[1]);};
    if([distance(from),distance(to)].some(v=>v<1.7||v>16))continue;
    // Short patches let the same photo samples choose between soil and grass
    // on both sides of a tile boundary.
    for(let k=Math.floor(from/32);k<Math.ceil(to/32);k++){
      const lo=Math.max(from,k*32),hi=Math.min(to,(k+1)*32),a=left((lo+hi)/2),b=right((lo+hi)/2);
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      if(inside(l.p,x,z)||inside(r.p,x,z))continue;
      const shape=area([left(lo),left(hi),right(hi),right(lo)]);
      if(!touches(shape.box,bounds))continue;
      const rgb=tile.imagery?.color(x,z);
      out.push({...shape,headland:true,bare:!rgb || rgb[1]-rgb[0]<3});
    }
  }
  return out;
}


// Between orchard blocks a farm track cuts across many rows. Look
// along the row normal for a sustained, pale, low-NIR interruption
// between greener banks. Use world-anchored 32 m spans so owners
// sample the same pixels. Never use a single bright tree as a gap.
export function orchardTracks({box,shape,yaw},photo) {
  if (!photo?.ndvi) return [];
  const c=Math.cos(yaw),s=Math.sin(yaw),rgb=[],tracks=[];
  const point=(u,v)=>[c*u+s*v,-s*u+c*v];
  const us=[],vs=[];
  for (const x of [box[0],box[2]]) for (const z of [box[1],box[3]]) {
    us.push(x*c-z*s);vs.push(x*s+z*c);
  }
  const lo=Math.floor(Math.min(...vs))-10,hi=Math.ceil(Math.max(...vs))+10;
  for (let u=Math.floor(Math.min(...us)/32)*32;u<Math.max(...us);u+=32) {
    let start=null;
    for (let v=lo;v<=hi;v++) {
      let n=0;
      for (let i=0;i<8;i++) {
        const x=c*(u+2+i*4)+s*v,z=-s*(u+2+i*4)+c*v;
        const p=photo.color(x,z,rgb);
        if (p && p[0]+p[1]+p[2]>350 && p[1]<p[0]+10 && (photo.ndvi(x,z) ?? 1)<.145) n++;
        if (i-n>=2) break;
      }
      if (n>=6) {start??=v;continue;}
      if (start===null) continue;
      const width=v-start,mid=(start+v-1)/2;
      start=null;
      if (width<2 || width>9 || !inside(shape,...point(u+16,mid))) continue;
      let banks=0;
      for (const side of [-1,1]) for (let i=2;i<32;i+=4) {
        if (photo.ndvi(...point(u+i,mid+side*(width/2+5)))>.16) banks++;
      }
      if (banks<9) continue;
      const l=mid-width/2,r=mid+width/2;
      const ring=[point(u,l),point(u+32,l),point(u+32,r),point(u,r)];
      if (ring.every(([x,z])=>inside(shape,x,z))) tracks.push({...area(ring),headland:true,bare:true});
    }
  }
  return tracks;
}
