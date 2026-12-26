import {readFileSync,writeFileSync} from 'node:fs';
export function load(f) {const b=readFileSync(f),i=b.indexOf(10)+1,{n,t}=JSON.parse(b.subarray(0,i)),a=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);let o=i;const take=(T,k)=>{const r=new T(a.slice(o,o+k*T.BYTES_PER_ELEMENT));o+=k*T.BYTES_PER_ELEMENT;return r;};
  const V=take(Float32Array,n*3),N=take(Float32Array,n*3),K=take(Uint8Array,n),L=take(Uint8Array,n);o+=(4-2*n%4)%4;return {V,N,K,L,F:take(Uint32Array,t*3)};}
export function save(f,{V,N,K,L,F}) {const n=K.length;let h=JSON.stringify({n,t:F.length/3});while ((h.length+1)%4) h+=' ';const B=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);writeFileSync(f,Buffer.concat([Buffer.from(h+'\n'),B(V),B(N),B(K),B(L),Buffer.alloc((4-2*n%4)%4),B(F)]));}
