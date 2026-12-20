// The finest layer of its skin, laid over the painted pictures at any distance: a tile of stone that repeats without a seam. Made here,
// not loaded. Red and green lean the surface, blue is how high it stands (both about one half), alpha is a slow cloud for what is molten.
import * as THREE from 'three';

const SIZE=512,smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};

/** Gradient noise on a lattice that closes on itself after `n` cells. */
function lattice(n,seed) {
  const g=new Float32Array(n*n*2);
  let s=seed;
  for (let i=0;i<n*n;i++) {s=Math.imul(s^s>>>15,2246822519)+i|0;const a=(s>>>0)/4294967296*Math.PI*2;g[i*2]=Math.cos(a);g[i*2+1]=Math.sin(a);}
  const dot=(i,j,x,y)=>{const k=(j%n*n+i%n)*2;return g[k]*x+g[k+1]*y;};
  return (u,v)=>{
    const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,p=a*a*a*(a*(a*6-15)+10),q=b*b*b*(b*(b*6-15)+10);
    const top=dot(i,j,a,b)*(1-p)+dot(i+1,j,a-1,b)*p,low=dot(i,j+1,a,b-1)*(1-p)+dot(i+1,j+1,a-1,b-1)*p;
    return (top*(1-q)+low*q)*1.4;
  };
}
const layers=(n,count,seed)=>Array.from({length:count},(_,k)=>[lattice(n<<k,seed+k*97),.5**k]);
const sum=(list,u,v)=>{let t=0;for (const [f,w] of list) t+=f(u,v)*w;return t;};

export function grainPixels() {
  const high=new Float32Array(SIZE*SIZE),data=new Uint8Array(SIZE*SIZE*4),rough=layers(7,5,11),pits=lattice(34,5),cracks=layers(5,2,71),cloud=layers(4,4,23);
  for (let y=0,i=0;y<SIZE;y++) for (let x=0;x<SIZE;x++,i++) {
    const u=x/SIZE,v=y/SIZE,r=sum(rough,u,v);
    high[i]=r*.62-smooth(.28,.6,pits(u,v))*.34-smooth(.07,.0,Math.abs(sum(cracks,u,v)))*smooth(-.1,.3,r)*.4;
    data[i*4+3]=255*Math.min(1,Math.max(0,.5+sum(cloud,u,v)*.62));
  }
  const at=(x,y)=>high[(y&SIZE-1)*SIZE+(x&SIZE-1)];
  for (let y=0,i=0;y<SIZE;y++) for (let x=0;x<SIZE;x++,i+=4) {
    const dx=(at(x-1,y)-at(x+1,y))*5,dy=(at(x,y-1)-at(x,y+1))*5,l=Math.hypot(dx,dy,1);
    data[i]=127.5+127.5*dx/l;data[i+1]=127.5+127.5*dy/l;data[i+2]=255*Math.min(1,Math.max(0,.5+at(x,y)*.6));
  }
  return data;
}

export function createGrain(anisotropy=4) {
  const t=new THREE.DataTexture(grainPixels(),SIZE,SIZE,THREE.RGBAFormat,THREE.UnsignedByteType,THREE.UVMapping,THREE.RepeatWrapping,THREE.RepeatWrapping,THREE.LinearFilter,THREE.LinearMipmapLinearFilter,anisotropy);
  t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
