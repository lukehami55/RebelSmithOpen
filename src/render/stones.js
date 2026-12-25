// The stones of worn asphalt, one by one: two metres of paving at two millimetres, laid by numbers when a place opens. Read with mips and
// sixteenfold filtering it gives every distance the grain a photograph has there (contrast falls with the root of what a pixel covers), so
// nothing has to be faded, and nothing larger than a hand is in it, so it can lie beside itself for ever. No file, one read a pixel.
import * as THREE from 'three';
const hash=(x,s)=>{let h=Math.imul(x,374761393)^Math.imul(s,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
/** Metres the picture covers, texels to its side. */
export const STONES={size:2.048,n:1024};
/** RGBA bytes: r light, 64 is the mean; g, b the slope of the ground, (v-127.5)/42; a the broken faces that throw the sun back. */
export function* layStones(n=STONES.n,cells=Math.round(n/2.68),seed=3) {
  const high=new Float32Array(n*n),light=new Float32Array(n*n).fill(.34),glint=new Uint8Array(n*n),size=n/cells;
  for (let k=0;k<cells*cells;k++) {
    if (!(k&255)) yield;
    const i=k*10+seed;
    if (hash(i,4)>.84) continue; // a hole where a stone has gone
    const r=(.34+.34*hash(i,3)**1.6)*size,cx=(k%cells+.15+.7*hash(i,0))*size,cy=((k/cells|0)+.15+.7*hash(i,1))*size,turn=hash(i,5)*6.283,c=Math.cos(turn),s=Math.sin(turn),long=.75+.5*hash(i,6);
    const top=.55+.45*hash(i,7),lean=.9*hash(i,8)/size,ax=Math.cos(turn*3)*lean,ay=Math.sin(turn*3)*lean,tone=hash(i,9),pale=.6+.5*(tone<.12?2.6:tone<.7?.7+tone*.6:.35+.3*tone),facet=hash(i,11)<.034,R=r*1.34;
    for (let y=Math.ceil(cy-R);y<=cy+R;y++) for (let x=Math.ceil(cx-R);x<=cx+R;x++) {
      const dx=x-cx,dy=y-cy,u=(dx*c+dy*s)*long/r,v=(dy*c-dx*s)/long/r,e2=u*u+v*v;
      if (e2>=1) continue;
      const h=Math.min(1,(1-e2*Math.sqrt(e2))*1.3)*top+(dx*ax+dy*ay)*(1-e2),o=((y+n)%n)*n+(x+n)%n;
      if (h>high[o]) {high[o]=h;light[o]=pale+.25*h;glint[o]=facet && h>.62?255:0;}
    }
  }
  let sum=0;for (const v of light) sum+=v;
  const scale=64*n*n/sum,out=new Uint8Array(n*n*4),steep=.75*42*size/2.68,m=n-1;
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    if (!(i|j&3)) yield;
    const o=j*n+i,x=(high[j*n+(i+1&m)]-high[j*n+(i-1&m)])*steep,y=(high[(j+1&m)*n+i]-high[(j-1&m)*n+i])*steep;
    out[o*4]=Math.min(255,light[o]*scale+.5);out[o*4+1]=Math.max(0,Math.min(255,128+x));out[o*4+2]=Math.max(0,Math.min(255,128+y));out[o*4+3]=glint[o];
  }
  return out;
}
/** The same, a few milliseconds at a time: about a tenth of a second in all, while the world's first tiles are still on their way. */
export async function stoneTexture(anisotropy=16,share=6) {
  const {n}=STONES,work=layStones();
  let step=work.next();
  while (!step.done) {
    for (const until=performance.now()+share;!step.done && performance.now()<until;) step=work.next();
    if (!step.done) await new Promise(next=>setTimeout(next));
  }
  const t=new THREE.DataTexture(step.value,n,n,THREE.RGBAFormat);
  Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy,colorSpace:THREE.NoColorSpace,needsUpdate:true});
  t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;}; // the card has it now
  return t;
}
