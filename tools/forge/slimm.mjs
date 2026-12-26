// slimm.mjs in.msh out.msh triangles: the middle distance. What nobody sees from 36 m goes first (wheel wells, rails, mirror arms),
// so that the outline, the glass and the lamps keep their true shape with what is left.
import {MeshoptSimplifier as S} from 'meshoptimizer';import {load,save} from './msh.mjs';
await S.ready;const [,,a,b,want]=process.argv,m=load(a),n=m.K.length,q=new Map(),W=new Int32Array(n);
for (let k=0;k<n;k++) {const s=[0,1,2].map(d=>Math.round(m.V[k*3+d]/2e-5)).join();if (!q.has(s)) q.set(s,q.size);W[k]=q.get(s);}
const up=Int32Array.from({length:q.size},(_,i)=>i),root=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;};
for (let i=0;i<m.F.length;i+=3) for (const v of [m.F[i+1],m.F[i+2]]) up[root(W[v])]=root(W[m.F[i]]);
const G=new Map();for (let i=0;i<m.F.length;i+=3) {const r=root(W[m.F[i]]);if (!G.has(r)) G.set(r,[]);G.get(r).push(m.F[i],m.F[i+1],m.F[i+2]);}
const parts=[...G.values()].sort((x,y)=>y.length-x.length),body=parts.shift();
// What the eye tells apart from there: dark or paint, lamp or not, red or not, and a little glass from black trim.
//          paint glass black gloss rubber chrome alloy dark under lamp lampDark red amber white plate bed boxWhite mesh slats
const DARK=[0,    1,    .9,   1,    1,     .3,    .3,   .9,  .9,   0,   .8,      .4, .2,   0,    0,    .8, 0,       .9,  .9],
  LAMP=k=>k===9||k===10||k===12?1:0,RED=k=>k===11?1:0;
const X=7,A=new Float32Array(n*X);for (let k=0;k<n;k++) A.set([m.N[k*3],m.N[k*3+1],m.N[k*3+2],DARK[m.K[k]],LAMP(m.K[k]),RED(m.K[k]),m.K[k]===1?.15:0],k*X);
// The corners of every pane, lamp and grille stay where they are: the line round each is followed, and thinned to 'tol'.
const lock=new Uint8Array(n),tol=+(process.env.TOL||.025),at=new Map();for (let k=0;k<n;k++) if (!at.has(W[k])) at.set(W[k],k);
const P=w=>{const k=at.get(w)*3;return [m.V[k],m.V[k+1],m.V[k+2]];},corners=new Set();
const CLASS=k=>k===1?1:k===9||k===10||k===12?2:k===11?3:k===17||k===18||k===3&&process.env.GLOSS?4:0;
for (const c of [1,2,3,4]) {
  const E=new Map();for (let i=0;i<m.F.length;i+=3) if (CLASS(m.K[m.F[i]])===c) for (let j=0;j<3;j++) {const a=W[m.F[i+j]],b=W[m.F[i+(j+1)%3]];if (E.get(b)?.has(a)) E.get(b).delete(a);else {if (!E.has(a)) E.set(a,new Set());E.get(a).add(b);}}
  for (const [s,set] of E) while (set.size) {
    const line=[s];let v=s;do {const N=E.get(v),x=N&&[...N][0];if (x===undefined) break;N.delete(x);line.push(x);v=x;} while (v!==s);
    if (line.length<8) continue;const Q=line.map(P),keep=new Set([0]);let far=0,fd=0;Q.forEach((p,i)=>{const d=Math.hypot(p[0]-Q[0][0],p[1]-Q[0][1],p[2]-Q[0][2]);if (d>fd) {fd=d;far=i;}});if (fd<.12) continue;
    keep.clear();const dp=(a,b)=>{let bi=-1,bd=tol;const A=Q[a],B=Q[b],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=u[0]**2+u[1]**2+u[2]**2||1e-9;for (let i=a+1;i<b;i++) {const p=Q[i],t=Math.max(0,Math.min(1,((p[0]-A[0])*u[0]+(p[1]-A[1])*u[1]+(p[2]-A[2])*u[2])/l)),d=Math.hypot(p[0]-A[0]-u[0]*t,p[1]-A[1]-u[1]*t,p[2]-A[2]-u[2]*t);if (d>bd) {bd=d;bi=i;}}if (bi>0) {dp(a,bi);keep.add(bi);dp(bi,b);}};
    // from the point farthest from the start, and on to the point farthest from that: both are true corners
    let two=0;fd=0;Q.forEach((p,i)=>{const d=Math.hypot(p[0]-Q[far][0],p[1]-Q[far][1],p[2]-Q[far][2]);if (d>fd) {fd=d;two=i;}});const [a,b]=[Math.min(far,two),Math.max(far,two)];
    Q.push(...Q.slice(1));line.push(...line.slice(1));const L=line.length-(line.length-1)/2-1;keep.add(a);keep.add(b);dp(a,b);dp(b,a+L);for (const i of keep) corners.add(line[i]);
  }
}
for (let k=0;k<n;k++) if (corners.has(W[k])) lock[k]=1;
const run=(F,t,wn,wm,err,flags)=>S.simplifyWithAttributes(Uint32Array.from(F),m.V,3,A,X,[wn,wn,wn,wm,wm,wm,wm],lock,Math.min(F.length/3,Math.max(2,t))*3,err,['ErrorAbsolute',...flags]);
// the wells first, their edge kept
const under=[],rest=[];for (let i=0;i<body.length;i+=3) (m.K[body[i]]===8?under:rest).push(body[i],body[i+1],body[i+2]);
const [U]=run(under,0,.0,0,.12,['LockBorder']);
const size=p=>{const lo=[9,9,9],hi=[-9,-9,-9];for (const v of p) for (let d=0;d<3;d++) {lo[d]=Math.min(lo[d],m.V[v*3+d]);hi[d]=Math.max(hi[d],m.V[v*3+d]);}return Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);};
const small=parts.map(p=>{const w=size(p);if (p.length<=60 && (m.K[p[0]]===2 || m.K[p[0]]===13)) return p; /* letters */ let area=0;for (let i=0;i<p.length;i+=3) {const [a,b,c]=[p[i]*3,p[i+1]*3,p[i+2]*3],u=[0,1,2].map(d=>m.V[b+d]-m.V[a+d]),v=[0,1,2].map(d=>m.V[c+d]-m.V[a+d]);area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}
  if (area>1.5) return run(p,Math.round(area*110),.03,.1,.05,[])[0];return w<.07 && !LAMP(m.K[p[0]])?[]:run(p,p.length>3000?46:Math.max(2,Math.min(20,Math.round(w*16))),.02,.02,.08,['Permissive'])[0];}),used=small.reduce((s,p)=>s+p.length/3,0);
const [B,e]=run([...rest,...U],+want-used,+(process.env.WN||.04),+(process.env.WM||1),.2,(process.env.PERM??'Permissive').split(',').filter(Boolean));
const F=[...B,...small.flatMap(p=>[...p])],to=new Int32Array(n).fill(-1),list=[],H=F.map(v=>{if (to[v]<0) {to[v]=list.length;list.push(v);}return to[v];});
const pick=(X,k)=>{const o=new X.constructor(list.length*k);list.forEach((v,i)=>o.set(X.subarray(v*k,v*k+k),i*k));return o;};
save(b,{V:pick(m.V,3),N:pick(m.N,3),K:pick(m.K,1),L:pick(m.L,1),F:new Uint32Array(H)});console.log('corners',corners.size,a.split('/').at(-1),m.F.length/3,'wells',under.length/3,'->',U.length/3,'parts',parts.length,used,'->',H.length/3,'error',e.toFixed(4));
