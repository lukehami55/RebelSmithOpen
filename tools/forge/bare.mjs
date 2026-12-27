// bare.mjs file: takes the whip aerials off a body (long thin faces and the small ones that end them): a thread comes and goes at the change of tiers.
import {load,save} from './msh.mjs';
const f='out/'+process.argv[2]+'.msh',m=load(f),near=v=>[0,1,2].map(d=>Math.round(m.V[v*3+d]/2e-3)).join(),ends=new Set(),F=[];
let top=0;for (let v=0;v<m.K.length;v++) top=Math.max(top,m.V[v*3+1]);
const size=i=>[0,1,2].map(d=>{const q=[0,1,2].map(j=>m.V[m.F[i+j]*3+d]);return Math.max(...q)-Math.min(...q);}),slim=s=>s[0]<.08 && s[2]<.12;
for (let i=0;i<m.F.length;i+=3) {const s=size(i);if (slim(s) && s[1]>.4 && [0,1,2].some(j=>m.V[m.F[i+j]*3+1]>top-.1)) for (let j=0;j<3;j++) ends.add(near(m.F[i+j]));}
let out=0;for (let i=0;i<m.F.length;i+=3) if (slim(size(i)) && [0,1,2].some(j=>ends.has(near(m.F[i+j])))) out++;else F.push(m.F[i],m.F[i+1],m.F[i+2]);
const to=new Map(),V=[],N=[],K=[],L=[];const G=F.map(v=>{let i=to.get(v);if (i===undefined) {to.set(v,i=K.length);V.push(...m.V.slice(v*3,v*3+3));N.push(...m.N.slice(v*3,v*3+3));K.push(m.K[v]);L.push(m.L[v]);}return i;});
save(f,{V:new Float32Array(V),N:new Float32Array(N),K:new Uint8Array(K),L:new Uint8Array(L),F:new Uint32Array(G)});console.log(process.argv[2],out,'triangles of aerials; top',Math.max(...V.filter((_,i)=>i%3===1)).toFixed(3));
