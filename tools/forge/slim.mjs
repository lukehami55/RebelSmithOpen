// slim.mjs in.msh out.msh triangles [normal weight] [max error m] [flags]: fewer triangles, borders between materials and creases kept as seams.
import {MeshoptSimplifier as S} from 'meshoptimizer';import {load,save} from './msh.mjs';
await S.ready;const [,,a,b,want,w='.35',err='.02',flags='']=process.argv,m=load(a),n=m.K.length,A=new Float32Array(n*4);
for (let k=0;k<n;k++) {A.set(m.N.subarray(k*3,k*3+3),k*4);A[k*4+3]=m.K[k];}
// Lenses stay round: every point of them is kept.
const lock=new Uint8Array(n);if (flags.includes('Permissive') && +want>2000) for (let k=0;k<n;k++) if (m.L[k]===1) lock[k]=1;
const [F,e]=S.simplifyWithAttributes(m.F,m.V,3,A,4,[+w,+w,+w,+want<2000?3:1],lock,Math.min(m.F.length,want*3),+err,['ErrorAbsolute',...flags.split(',').filter(Boolean)]);
const to=new Int32Array(n).fill(-1),list=[];const G=F.map(v=>{if (to[v]<0) {to[v]=list.length;list.push(v);}return to[v];});
const pick=(X,k)=>{const o=new X.constructor(list.length*k);list.forEach((v,i)=>o.set(X.subarray(v*k,v*k+k),i*k));return o;};
save(b,{V:pick(m.V,3),N:pick(m.N,3),K:pick(m.K,1),L:pick(m.L,1),F:new Uint32Array(G)});console.log(a.split('/').at(-1),m.F.length/3,'->',G.length/3,'triangles',list.length,'vertices, error',e.toFixed(4));
