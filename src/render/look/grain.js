// Single stones, seen as they are: what one square metre of worn paving looks like at two and a half millimetres, made once from numbers. No clouds are
// in it (whatever is larger than a hand belongs to the shader), so it can lie side by side for ever, and the card's own averaging gives every
// distance the grain a photograph has there.
import * as THREE from 'three';
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,2147483647/7|0);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
/** n texels of mm each; stone: mean spacing in mm. {light: Float32Array ratio to mean 1, high: 0..1 height, in units of the stone}. */
export function stones({n=1024,mm=2.5,stone=9,seed=1,cover=.82,pale=.55,flat=.5}) {
  const light=new Float32Array(n*n),high=new Float32Array(n*n),glint=new Float32Array(n*n),cells=Math.round(n*mm/stone),size=n/cells;
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const u=i/size,v=j/size,ci=Math.floor(u),cj=Math.floor(v);let best=0,who=0;
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
      const x=ci+a,y=cj+b,mx=((x%cells)+cells)%cells,my=((y%cells)+cells)%cells;
      if (hash(mx,my,seed+4)>cover) continue;
      const r=.34+.34*hash(mx,my,seed+3)**1.6,dx=u-x-.15-.7*hash(mx,my,seed),dy=v-y-.15-.7*hash(mx,my,seed+1),t=hash(mx,my,seed+5)*6.283,c=Math.cos(t),s=Math.sin(t),q=.75+.5*hash(mx,my,seed+6);
      const e=Math.hypot((dx*c+dy*s)*q,(dy*c-dx*s)/q)/r,tilt=(dx*Math.cos(t*3)+dy*Math.sin(t*3))*.9*hash(mx,my,seed+8);
      if (e>=1) continue;
      const h=Math.min(1,(1-e**3)*1.3)*(.55+.45*hash(mx,my,seed+7))+tilt*(1-e*e);
      if (h>best) {best=h;who=1+mx+my*cells;}
    }
    const o=j*n+i;high[o]=best;
    const tone=who?hash(who,7,seed+9):0;
    light[o]=who?.6+pale*(tone<.12?2.6:tone<.7?.7+tone*.6:.35+.3*tone)+.25*best:.34;
    // One stone in thirty shows the sun a broken face: a speck smaller than itself, far brighter than any paint.
    if (who && hash(who,5,seed+21)<.034 && best>.62) glint[o]=1;
  }
  let sum=0;for (const v of light) sum+=v;const mean=sum/light.length;for (let k=0;k<light.length;k++) light[k]/=mean;
  return {light,high,glint,n,mm,stone};
}
/** One layer of the picture: r light over 4, gb slope over 6 about .5, a the glints. */
export function layer({light,high,glint,n,mm,stone},depth=.55) {
  const out=new Uint8Array(n*n*4),k=stone*depth/(2*mm);
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {const o=j*n+i,x=(high[j*n+(i+1)%n]-high[j*n+(i+n-1)%n])*k,y=(high[(j+1)%n*n+i]-high[(j+n-1)%n*n+i])*k;
    out[o*4]=Math.min(255,light[o]*64);out[o*4+1]=Math.max(0,Math.min(255,127.5+x*42));out[o*4+2]=Math.max(0,Math.min(255,127.5+y*42));out[o*4+3]=glint[o]*255;}
  return out;
}
export function grainArray(layers,n,anisotropy=16) {
  const data=new Uint8Array(n*n*4*layers.length);layers.forEach((l,i)=>data.set(l,i*n*n*4));
  const t=new THREE.DataArrayTexture(data,n,n,layers.length);
  Object.assign(t,{format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy,colorSpace:THREE.NoColorSpace,needsUpdate:true});
  return t;
}
