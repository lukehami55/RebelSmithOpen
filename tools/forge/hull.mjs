// hull.mjs name triangles out [error m]: the closed skin round a box-shaped vehicle (wrap.py) thinned by its shape alone, since a picture (coat.py) says what is where on it; mirrors as boxes.
import {MeshoptSimplifier as S} from 'meshoptimizer';import {load,save} from './msh.mjs';
await S.ready;const [,,name,want,out,err='.12']=process.argv,D='out/',m=load(D+name+'w0.msh'),n0=m.K.length;
// One vertex for each place, whatever its material: the skin is one sheet here.
const at=new Map(),to=new Int32Array(n0),P=[],N=[];for (let v=0;v<n0;v++) {const k=[0,1,2].map(d=>Math.round(m.V[v*3+d]/1e-4)).join();let i=at.get(k);if (i===undefined) {at.set(k,i=P.length/3);P.push(m.V[v*3],m.V[v*3+1],m.V[v*3+2]);N.push(0,0,0);}to[v]=i;for (let d=0;d<3;d++) N[i*3+d]+=m.N[v*3+d];}
const V=new Float32Array(P),A=new Float32Array(N);
// A load box is flat sides, made as such: half width, floor, top, back, front, bevel of the long top edges, and the arches cut in it [z, y, radius]. The skin is kept for the cab alone.
const box={boxtruck:[1.235,.98,3.265,-4.41,.47,0,null,2.06],ambulance:[1.192,.4,2.633,-3.7,.28,.055,[-2,.39,.53],2.2]}[name],F=[];
for (let i=0;i<m.F.length;i+=3) {const q=[0,1,2].map(j=>to[m.F[i+j]]),c=[1,2].map(d=>(V[q[0]*3+d]+V[q[1]*3+d]+V[q[2]*3+d])/3);if (box && (c[1]<box[4]+.05 || c[0]>box[7])) continue;F.push(...q);}
if (box) for (const v of new Set(F)) if (V[v*3+2]<box[4]+.12) {V[v*3+2]=box[4]-.02;V[v*3+1]=Math.min(V[v*3+1],2.05);}
const [G,e]=S.simplifyWithAttributes(new Uint32Array(F),V,3,A,3,[.12,.12,.12],null,want*3,+err,['ErrorAbsolute']);
// Each corner leans as the faces round it that lean about as its own: flat sides stay flat, edges sharp.
const fn=[],round=new Map();for (let i=0;i<G.length;i+=3) {const q=[0,1,2].map(j=>[0,1,2].map(d=>V[G[i+j]*3+d])),u=q[1].map((x,d)=>x-q[0][d]),w=q[2].map((x,d)=>x-q[0][d]);fn.push([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);for (let j=0;j<3;j++) {const v=G[i+j];if (!round.has(v)) round.set(v,[]);round.get(v).push(i/3);}}
const unit=a=>{const l=Math.hypot(...a) || 1;return a.map(x=>x/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],V2=[],N2=[],K2=[],L2=[],F2=[],made=new Map();
for (let i=0;i<G.length;i++) {const v=G[i],f=unit(fn[i/3|0]),n=unit(round.get(v).reduce((s,q)=>dot(unit(fn[q]),f)>.8?s.map((x,d)=>x+fn[q][d]):s,[0,0,0])),k=v+':'+n.map(x=>Math.round(x*50));if (!made.has(k)) {made.set(k,K2.length);V2.push(V[v*3],V[v*3+1],V[v*3+2]);N2.push(...n);K2.push(0);L2.push(0);}F2.push(made.get(k));}
// The mirrors, and a bus's or an ambulance's flashing lamps and stop arm, which the game moves and lights by their kind: from the near body, each lamp one flat piece.
const f=load(D+name+'f.msh'),q=new Map(),W=[],up=[],root=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;};for (let v=0;v<f.K.length;v++) {const k=[0,1,2].map(d=>Math.round(f.V[v*3+d]/2e-4)).join();if (!q.has(k)) {q.set(k,up.length);up.push(up.length);}W.push(q.get(k));}
for (let i=0;i<f.F.length;i+=3) for (const v of [f.F[i+1],f.F[i+2]]) up[root(W[v])]=root(W[f.F[i]]);
const parts=new Map();for (let i=0;i<f.F.length;i+=3) {const r=root(W[f.F[i]]);if (!parts.has(r)) parts.set(r,{f:[],lo:[9,9,9],hi:[-9,-9,-9]});const p=parts.get(r);for (let j=0;j<3;j++) {const v=f.F[i+j];p.f.push(v);for (let d=0;d<3;d++) {p.lo[d]=Math.min(p.lo[d],f.V[v*3+d]);p.hi[d]=Math.max(p.hi[d],f.V[v*3+d]);}}}
const side=Math.max(box?.[0] ?? 0,...V2.filter((_,i)=>i%3===0)),boxes=[],blocks=boxes;
for (const s of [1,-1]) {const m=[...parts.values()].filter(p=>Math.max(s*p.lo[0],s*p.hi[0])>side+.05 && p.hi[1]-p.lo[1]>.14 && p.hi[1]-p.lo[1]<1 && p.hi[2]-p.lo[2]<.45 && f.L[p.f[0]]<6);if (!m.length) continue;
  const lo=[0,1,2].map(d=>Math.min(...m.map(p=>p.lo[d]))),hi=[0,1,2].map(d=>Math.max(...m.map(p=>p.hi[d])));if (s>0) lo[0]=Math.max(lo[0],hi[0]-.2);else hi[0]=Math.min(hi[0],lo[0]+.2);boxes.push([...lo,...hi,f.K[m.sort((a,b)=>b.f.length-a.f.length)[0].f[0]]]);}
const arm=+want>400;let lit=0;
for (const p of parts.values()) {const k=f.L[p.f[0]];if (!(k===7 || k===8 || k>=15)) continue;
  if (k>=18 && arm) {for (const v of p.f) {F2.push(K2.length);V2.push(f.V[v*3],f.V[v*3+1],f.V[v*3+2]);N2.push(f.N[v*3],f.N[v*3+1],f.N[v*3+2]);K2.push(f.K[v]);L2.push(k);}lit+=p.f.length/3;continue;}
  if (k>=18 && f.K[p.f[0]]!==11 || p.hi[1]-p.lo[1]<.05) continue;
  const z=p.hi.map((x,d)=>x-p.lo[d]),mid=p.lo.map((x,d)=>(x+p.hi[d])/2),ax=k>=18 || z[2]>z[0]?0:2,s=Math.sign(mid[ax]),u=(ax+1)%3,w=(ax+2)%3;
  for (const e of k>=18?[1,-1]:[s]) {const o=K2.length,nn=[0,0,0];nn[ax]=e;for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {const x=[0,0,0];x[ax]=(e>0?p.hi[ax]:p.lo[ax])+e*.012;x[u]=a?p.hi[u]:p.lo[u];x[w]=b?p.hi[w]:p.lo[w];V2.push(...x);N2.push(...nn);K2.push(f.K[p.f[0]]);L2.push(k);}F2.push(...(e>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));lit+=2;}}
if (box) {
  const [w,y0,y1,z0,z1,b,arch]=box,O=[[w,y0],[w,y1-b],...(b?[[w-b,y1],[b-w,y1]]:[]),[-w,y1-b],[-w,y0]],face=(p,nn)=>{const o=K2.length;for (const x of p) {V2.push(...x);N2.push(...nn);K2.push(0);L2.push(0);}for (let i=2;i<p.length;i++) F2.push(o,o+i-1,o+i);};
  O.forEach(([x,y],i)=>{const [u,v]=O[(i+1)%O.length],l=Math.hypot(u-x,v-y),nn=[(v-y)/l,(x-u)/l,0];
    if (!arch || !nn[0] || nn[1]) return face([[x,y,z1],[x,y,z0],[u,v,z0],[u,v,z1]],nn);
    // A flank with the arch cut out of it: uprights from its edge to the top, before and behind it whole.
    const s=nn[0],[az,ay,r]=arch,n=+want>300?8:5,a0=Math.asin(Math.max(-1,(y0-ay)/r)),E=[[z0,y0],...Array.from({length:n+1},(_,k)=>{const a=Math.PI-a0-(Math.PI-2*a0)*k/n;return [az+r*Math.cos(a),ay+r*Math.sin(a)];}),[z1,y0]];
    for (let k=1;k<E.length;k++) {const [p,q]=[E[k-1],E[k]],f=[[s*w,p[1],p[0]],[s*w,y1-b,p[0]],[s*w,y1-b,q[0]],[s*w,q[1],q[0]]];face(s>0?f:f.reverse(),nn);}});
  face(O.map(([x,y])=>[x,y,z1]),[0,0,1]);face(O.map(([x,y])=>[x,y,z0]).reverse(),[0,0,-1]);
  // What hangs under it, each thing a block of its own stuff: frame, tank, flaps, step.
  const least=+want>300?.03:+want>180?.06:.2;
  for (const p of parts.values()) {const z=p.hi.map((x,d)=>x-p.lo[d]),o=[...z].sort((a,b)=>b-a);if (p.hi[2]<z1+.2 && p.hi[1]<Math.max(y0,.98)+.08 && p.lo[1]<y0 && !f.L[p.f[0]] && o[0]*o[1]>least && z[0]>.03) {blocks.push([...p.lo,...p.hi,f.K[p.f[0]]]);}}
}
for (const [a,b,c,d,f,g,kind] of boxes) for (const [ax,s] of [[0,1],[1,1],[2,1],[2,-1],[0,-1]]) {
  const lo=[a,b,c],hi=[d,f,g],u=(ax+1)%3,w=(ax+2)%3,o=K2.length,nn=[0,0,0];nn[ax]=s;
  for (const [p,q] of [[0,0],[1,0],[1,1],[0,1]]) {const x=[0,0,0];x[ax]=s>0?hi[ax]:lo[ax];x[u]=p?hi[u]:lo[u];x[w]=q?hi[w]:lo[w];V2.push(...x);N2.push(...nn);K2.push(kind);L2.push(0);}
  F2.push(...(s>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));}
save(D+out,{V:new Float32Array(V2),N:new Float32Array(N2),K:new Uint8Array(K2),L:new Uint8Array(L2),F:new Uint32Array(F2)});console.log(name,boxes.length,'blocks',lit,'of lamps',m.F.length/3,'->',F2.length/3,'error',e.toFixed(3));
