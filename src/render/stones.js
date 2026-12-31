// The stones of worn asphalt, one by one: two metres of paving at two millimetres, laid by numbers when a place opens. Read with mips and
// sixteenfold filtering it gives every distance the grain a photograph has there (contrast falls with the root of what a pixel covers), so
// nothing has to be faded, and nothing larger than a hand is in it, so it can lie beside itself for ever. No file, one read a pixel.
import * as THREE from 'three';
const hash=(x,s)=>{let h=Math.imul(x,374761393)^Math.imul(s,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
/** Metres the picture covers, texels to its side, the share of it that glints. */
export const STONES={size:2.048,n:1024,glint:.0107};
/** How far the stones stand out of the binder, 0..1 of what is laid here: little on a new mat, more where years have worn it off. For the pavement and the sheet that polishes it. */
export const STANDS=age=>`mix(.6,1.25,${age})`;
/** Over how many pixels' breadth they are averaged. Measured in 18 photographs of streets: from one pixel to the next asphalt varies by .024 stops,
 *  no more than from three to six. Read pixel by pixel ours had .050 there, all of it from the light of single stones (film grain, glints and slopes
 *  left it as it was); over two pixels it has .025, and all that is larger stays. It crawls less in driving, too. */
export const BREADTH='2.';
/** RGBA bytes: r light, 64 is the mean; g, b the slope of the ground, (v-127.5)/42; a the broken faces that throw the sun back. */
export function* layStones(n=STONES.n,cells=Math.round(n/2.2),seed=3) {
  const high=new Float32Array(n*n),light=new Float32Array(n*n).fill(.3),glint=new Uint8Array(n*n),size=n/cells,m=n-1;
  for (let k=0;k<cells*cells;k++) {
    if (!(k&255)) yield;
    const i=k*12+seed;
    if (hash(i,4)>.76) continue; // a hole where a stone has gone
    // Most tops are three to five millimetres, one in twenty twice that; most are of one light, one in sixteen stands out pale.
    const big=hash(i,10)<.05,r=(big?.85+.4*hash(i,3):.42+.3*hash(i,3))*size,cx=(k%cells+1.3*hash(i,0)-.15)*size,cy=((k/cells|0)+1.3*hash(i,1)-.15)*size,turn=hash(i,5)*6.283,c=Math.cos(turn),s=Math.sin(turn),long=.75+.5*hash(i,6);
    const top=.6+.4*hash(i,7)+(big?.12:0),lean=.7*hash(i,8)/size,ax=Math.cos(turn*3)*lean,ay=Math.sin(turn*3)*lean,tone=hash(i,9),pale=tone<.06?1.75+.9*hash(i,2):.86+.3*hash(i,2),facet=hash(i,11)<.05,R=r*1.34;
    for (let y=Math.ceil(cy-R);y<=cy+R;y++) for (let x=Math.ceil(cx-R);x<=cx+R;x++) {
      const dx=x-cx,dy=y-cy,u=(dx*c+dy*s)*long/r,v=(dy*c-dx*s)/long/r,e2=u*u+v*v;
      if (e2>=1) continue;
      const h=Math.min(1,(1-e2*Math.sqrt(e2))*1.3)*top+(dx*ax+dy*ay)*(1-e2),o=(y&m)*n+(x&m);
      if (h>high[o]) {high[o]=h;light[o]=pale+.2*h;glint[o]=facet && h>.8?255:0;}
    }
  }
  // Stones lie side by side: no hand of road has many more pale ones than the next. Much of what is left larger than a hand would be read as clouds and as
  // static, so it is taken out (two fifths of the mean over a hand's breadth), and the grain dies away with distance as a photograph's does.
  const flat=new Float32Array(n*n),low=new Float32Array(n*n),w=6,all=2*w+1;
  for (let j=0;j<n;j++) {if (!(j&7)) yield;let t=0;for (let i=-w;i<=w;i++) t+=light[j*n+(i&m)];for (let i=0;i<n;i++) {flat[j*n+i]=t/all;t+=light[j*n+(i+w+1&m)]-light[j*n+(i-w&m)];}}
  for (let i=0;i<n;i++) {if (!(i&7)) yield;let t=0;for (let j=-w;j<=w;j++) t+=flat[(j&m)*n+i];for (let j=0;j<n;j++) {low[j*n+i]=t/all;t+=flat[(j+w+1&m)*n+i]-flat[(j-w&m)*n+i];}}
  let sum=0;for (let o=0;o<n*n;o++) {light[o]=Math.max(.05,light[o]/low[o]**.4);sum+=light[o];}
  const scale=64*n*n/sum,out=new Uint8Array(n*n*4),steep=.75*42*size/2.68;
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    if (!(i|j&3)) yield;
    const o=j*n+i,x=(high[j*n+(i+1&m)]-high[j*n+(i-1&m)])*steep,y=(high[(j+1&m)*n+i]-high[(j-1&m)*n+i])*steep;
    out[o*4]=Math.min(255,light[o]*scale+.5);out[o*4+1]=Math.max(0,Math.min(255,128+x));out[o*4+2]=Math.max(0,Math.min(255,128+y));out[o*4+3]=glint[o];
  }
  return out;
}
/** The same, a few milliseconds at a time: about a sixth of a second in all, while the world's first tiles are still on their way. */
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
