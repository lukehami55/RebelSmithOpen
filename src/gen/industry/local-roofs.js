import {blobs} from './blobs.js';

// On a pale concrete apron the roofs and pavement may share an absolute colour class.
// A summed-area image measures roof contrast against the surrounding seven metres.
export function localRoofs(im,box,active) {
  const w=Math.floor(box[0])-4,n=Math.floor(box[1])-4,nx=Math.ceil(box[2])-w+5,nz=Math.ceil(box[3])-n+5;
  if (nx<10 || nz<10) return [];
  const tone=new Uint8Array(nx*nz),chroma=new Uint8Array(nx*nz),sum=new Int32Array((nx+1)*(nz+1)),stride=nx+1,rgb=[0,0,0];
  for (let j=0;j<nz;j++) {
    let row=0;
    for (let i=0;i<nx;i++) {
      const c=(!active || active(w+i,n+j)) && im.color(w+i,n+j,rgb),v=c?(c[0]+2*c[1]+c[2])*.25:0;
      tone[j*nx+i]=v;chroma[j*nx+i]=c?Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2]):0;row+=tone[j*nx+i];
      sum[(j+1)*stride+i+1]=sum[j*stride+i+1]+row;
    }
  }
  const mask=(_,x,z)=>{
    const i=x-w,j=z-n,a=(j-3)*stride+i-3,b=(j+4)*stride+i-3;
    const mean=(sum[b+7]-sum[b]-sum[a+7]+sum[a])/49,v=tone[j*nx+i];
    return v>101 && v-mean>13?1:v>55 && mean-v>12 && chroma[j*nx+i]>19?2:0;
  };
  return blobs({color:()=>rgb},box,1,3,mask,{min:10,max:78,active});
}
