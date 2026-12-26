// pack.mjs out.bin class ... : halves of the forged bodies (near and mid) into one file the game reads (src/game/vehicles/forged.js).
import {readFileSync,writeFileSync,existsSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {load} from './msh.mjs';
const [,,out,...names]=process.argv,D='out/',head={},parts=[];let at=0;
const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=at;parts.push(b);at+=b.length;const pad=(4-at%4)%4;if (pad) {parts.push(Buffer.alloc(pad));at+=pad;}return o;};
const FILE={sedan:'oldsedan',suv:'oldsuv'}; // whole vehicles from the packs (lifted.py)
for (const type of names) {const n=FILE[type] ?? type;
  const tiers={};
  for (const [tier,f] of [['near','hn'],['mid','hm']]) {
    const m=load(D+n+f+'.msh'),c=m.K.length;let reach=0;for (const v of m.V) reach=Math.max(reach,Math.abs(v));
    // Triangles in the order they come, vertices in the order the triangles ask for them, each number less the one before: small numbers pack well.
    const to=new Int32Array(c).fill(-1),order=[];const F=Uint16Array.from(m.F,v=>{if (to[v]<0) {to[v]=order.length;order.push(v);}return to[v];});
    const P=new Int16Array(c*3),N=new Int8Array(c*3),K=new Uint8Array(c),L=new Uint8Array(c),q=reach/32767;
    for (let a=0;a<3;a++) {let last=0;order.forEach((v,i)=>{const x=Math.round(m.V[v*3+a]/q);P[a*c+i]=x-last;last=x;let y=Math.round(m.N[v*3+a]*127);N[a*c+i]=y;});}
    order.forEach((v,i)=>{K[i]=m.K[v];L[i]=m.L[v];});
    tiers[tier]={v:c,t:F.length/3,q,p:put(P),n:put(N),k:put(K),l:put(L),i:put(F)};
  }
  head[type]={...tiers,...JSON.parse(readFileSync(D+n+'.json')).forged};
}
const text=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(text.length+8)%4)%4,32),h=Buffer.alloc(8);h.write('RSB1',0,'latin1');h.writeUInt32LE(text.length+pad.length,4);
const all=Buffer.concat([h,text,pad,...parts]);writeFileSync(out,all);console.log(out,all.length,'bytes,',gzipSync(all).length,'gzipped',names.map(n=>`${n} ${head[n].near.t*(head[n].whole?1:2)}/${head[n].mid.t*(head[n].whole?1:2)}`).join(', '));
