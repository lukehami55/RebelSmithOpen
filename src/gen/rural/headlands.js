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

