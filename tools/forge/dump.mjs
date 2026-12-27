// dump.mjs type out.msh [detail] : a body of the game with its near wheels, as .msh; 'wheels:<type>' gives the wheels alone
import {pathToFileURL} from 'node:url';import {save} from './msh.mjs';
const src=process.env.SRC ?? new URL('../../src/',import.meta.url).href,{buildBody,wheelsOf,SPECS}=await import(src+'game/vehicles/bodies.js'),{buildWheel}=await import(src+'game/vehicles/wheel.js'),{Shell,M}=await import(src+'game/vehicles/shell.js');
const [,,t,out,detail='near']=process.argv,only=t.startsWith('wheels:'),type=t.replace('wheels:',''),spec=SPECS[type],S=only?new Shell():buildBody(type,detail);console.log(type,S.triangles);
if (detail==='near') for (const [x,r,z] of wheelsOf(spec)) {const w=buildWheel(spec,'near',1);S.append(w,[x,r,z]);S.append(w,[-x,r,z],true);}
const keys=Object.values(M),n=S.count,K=new Uint8Array(n),L=new Uint8Array(n);
for (let k=0;k<n;k++) {const c=[S.c[k*4],S.c[k*4+1],S.c[k*4+2],S.c[k*4+3],S.s[k*3],S.s[k*3+1]];let b=9,at=0;keys.forEach((m,i)=>{const d=m.reduce((s,v,q)=>s+Math.abs(v-c[q]),0);if (d<b) {b=d;at=i;}});K[k]=at;L[k]=S.s[k*3+2];}
save(out,{V:new Float32Array(S.p),N:new Float32Array(S.n),K,L,F:new Uint32Array(S.i)});console.log(n,S.i.length/3);
