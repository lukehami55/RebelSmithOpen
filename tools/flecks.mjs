// The chinks between the leaves of a crown, once worked out and kept as a small picture that repeats (public/assets/vegetation/flecks.png, read by
// src/gen/vegetation/impostor.js where a crown is cut into the sun's shadow maps):   node tools/flecks.mjs
// Half and above is open. Noise of three sizes, drawn out along the way the sprays lie, against a level that falls where the crown is thin: 24 m along
// by 8 m across. Every tree reads it twice, at a turn and a place of its own, once larger and rounder.
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';

const N=512,ALONG=24,ACROSS=8,GAIN=1/.24;
const blot=(x,y,s)=>{let h=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>16)>>>0)/4294967296;};
const ease=x=>x*x*(3-2*x),step=(a,b,x)=>ease(Math.min(1,Math.max(0,(x-a)/(b-a))));
/** Value noise of nx by ny cells that meets itself at the edges. */
function soft(u,v,nx,ny,s) {
  const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),f=ease(x-i),g=ease(y-j),I=(i+1)%nx,J=(j+1)%ny;
  return (blot(i,j,s)*(1-f)+blot(I,j,s)*f)*(1-g)+(blot(i,J,s)*(1-f)+blot(I,J,s)*f)*g;
}
/** Cells of 5.5, 14 and 50 cm across (three times as long); the crown's thin places come every metre and every three. */
const open=(u,v)=>.6*soft(u,v,146,146,0)+.25*soft(u,v,57,57,1)+.15*soft(u,v,16,16,2)+.07*step(.32,.8,.5*soft(u,v,23,8,3)+.5*soft(u,v,8,3,4))-.77;
export function flecks() {
  const out=new Uint8Array(N*N);
  for (let j=0,k=0;j<N;j++) for (let i=0;i<N;i++,k++) {
    // In 64 steps, and all that is far from open is nothing: half the file, the same chinks.
    const x=.5+open((i+.5)/N,(j+.5)/N)*GAIN;out[k]=x<.12?0:Math.round(Math.min(1,x)*63)*4;
  }
  return out;
}
/** A grey PNG, each row against the one above. */
export function png(grey,n) {
  const table=Uint32Array.from({length:256},(_,c)=>{for (let k=0;k<8;k++) c=c&1?0xedb88320^c>>>1:c>>>1;return c;}),crc=b=>{let c=~0;for (const x of b) c=table[(c^x)&255]^c>>>8;return ~c>>>0;};
  const chunk=(name,data)=>{const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length,0);b.write(name,4,'latin1');Buffer.from(data).copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+data.length)),8+data.length);return b;};
  const head=Buffer.alloc(13);head.writeUInt32BE(n,0);head.writeUInt32BE(n,4);head[8]=8;head[9]=0;
  const rows=Buffer.alloc((n+1)*n);
  for (let j=0;j<n;j++) {rows[j*(n+1)]=j?2:0;for (let i=0;i<n;i++) rows[j*(n+1)+1+i]=grey[j*n+i]-(j?grey[(j-1)*n+i]:0);}
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
if (process.argv[1]?.endsWith('flecks.mjs')) writeFileSync(new URL('../public/assets/vegetation/flecks.png',import.meta.url),png(flecks(),N));
