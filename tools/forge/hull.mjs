// hull.mjs name triangles out [error m]: the closed skin round a box-shaped vehicle (wrap.py) thinned by its shape alone, since a picture (coat.py) says what is where on it; mirrors as boxes.
import {MeshoptSimplifier as S} from 'meshoptimizer';import {load,save} from './msh.mjs';
await S.ready;const [,,name,want,out,err='.12']=process.argv,D='out/',m=load(D+name+'w0.msh'),n0=m.K.length;
// One vertex for each place, whatever its material: the skin is one sheet here.
const at=new Map(),to=new Int32Array(n0),P=[],N=[];for (let v=0;v<n0;v++) {const k=[0,1,2].map(d=>Math.round(m.V[v*3+d]/1e-4)).join();let i=at.get(k);if (i===undefined) {at.set(k,i=P.length/3);P.push(m.V[v*3],m.V[v*3+1],m.V[v*3+2]);N.push(0,0,0);}to[v]=i;for (let d=0;d<3;d++) N[i*3+d]+=m.N[v*3+d];}
const V=new Float32Array(P),A=new Float32Array(N);
// A load box is flat sides, made as such: half width, floor, top, back, front, bevel of the long top edges, and the arches cut in it [z, y, radius]. The skin is kept for the cab alone.
const box={boxtruck:[1.235,.98,3.265,-4.41,.47,0,null,2.06],ambulance:[1.192,.4,2.633,-3.7,.28,.055,[-2,.39,.53],2.2],garbage:[1.22,1.04,3.395,-3.44,1.5,.2,null,3.1],schoolbus:[1.212,.62,3.04,-6.6,1.7,0,[-3.304,.497,.56],9]}[name],F=[];
// The school bus's body is one section from its rear end to the door: half of it from the skirt up, [x, y]; and where its end stands at each height, which leans in upward and is round at the edge.
const bow=name==='schoolbus' && [[1.212,.62],[1.212,2.6],[1.17,2.71],[1.09,2.81],[.95,2.9],[.63,2.99],[.22,3.04]],end=y=>-6.67+.1*Math.max(0,y-1.4)/1.1+.2*Math.max(0,(y-2.55)/.5)**2,rim=y=>bow?end(y)+.09:box[3];
// What is built on behind it, as its outline seen from the side [z, y], first the highest place against the box, round to the lowest: the hopper of a garbage truck.
const tail={garbage:[[-3.44,3.38],[-3.95,3.33],[-4.42,3.02],[-4.80,2.45],[-4.98,1.95],[-5.38,1.12],[-5.26,.76],[-4.86,.60],[-4.30,.62],[-3.80,.82],[-3.44,1.02]]}[name];
for (let i=0;i<m.F.length;i+=3) {const q=[0,1,2].map(j=>to[m.F[i+j]]),c=[1,2].map(d=>(V[q[0]*3+d]+V[q[1]*3+d]+V[q[2]*3+d])/3);if (box && (c[1]<box[4]+.05 || c[0]>box[7])) continue;F.push(...q);}
if (box) for (const v of new Set(F)) if (V[v*3+2]<box[4]+.12) {V[v*3+2]=box[4]-.02;if (!bow) V[v*3+1]=Math.min(V[v*3+1],2.05);}
let [G,e]=S.simplifyWithAttributes(new Uint32Array(F),V,3,A,3,[.12,.12,.12],null,want*3,+err,['ErrorAbsolute']);
// The box truck's cab: thinned, its hood fell into a star of creases. So it is drawn from its outline as measured: half of it from the sill up to the middle [x, y], at six places
// from the back wall over the head of the screen, its foot, the hood's front and the bumper; between them it runs straight. The arch is cut out of the lowest two.
const cab={boxtruck:[[.45,[1.03,.36],[1.08,.7],[1.08,.95],[1.08,1.12],[1.02,1.3],[.94,1.5],[.79,1.88],[.66,2],[.3,2.05],[0,2.05]],[1.42,[1.04,.36],[1.08,.7],[1.09,.95],[1.08,1.12],[1.02,1.3],[.94,1.5],[.79,1.9],[.72,1.96],[.3,2.02],[0,2.03]],
  [2.12,[1.05,.4],[1.05,.7],[1.07,.95],[1.05,1.12],[1,1.3],[.93,1.38],[.82,1.44],[.55,1.5],[.2,1.53],[0,1.53]],[2.72,[1.02,.42],[1.03,.7],[1.03,.85],[1.02,1.05],[.98,1.2],[.9,1.28],[.75,1.35],[.5,1.43],[.2,1.47],[0,1.48]],
  [2.88,[1,.36],[1,.55],[1,.7],[.99,.95],[.98,1.1],[.93,1.2],[.72,1.31],[.45,1.38],[.2,1.41],[0,1.42]],[3.06,[.93,.36],[.94,.55],[.93,.7],[.92,.95],[.91,1.1],[.87,1.17],[.66,1.27],[.4,1.35],[.2,1.38],[0,1.38]]]}[name];
let sheet=V;
if (cab) {const keep=+want>300?[0,1,2,3,4,5,6,7,8,9]:+want>180?[0,2,3,4,6,7,9]:[0,2,4,6,9],zs=+want>300?[.45,1.42,1.8,1.92,2.12,2.25,2.4,2.58,2.72,2.88,3.06]:+want>180?[.45,1.42,1.8,2.12,2.4,2.72,2.88,3.06]:[.45,1.42,1.8,2.12,2.4,2.72,3.06],own=[],tri=[],arch=z=>{const d=.47*.47-(z-2.25)**2;return d>0?.41+Math.sqrt(d):0;};
  for (const z of zs) {const k=Math.max(1,cab.findIndex(c=>c[0]>=z-1e-6)),[a,b]=[cab[k-1],cab[k]],t=(z-a[0])/(b[0]-a[0]);for (const s of [1,-1]) for (const i of keep) {const [p,q]=[a[i+1],b[i+1]];const y=p[1]+(q[1]-p[1])*t,least=arch(z)+i*.012;own.push(s*(y<least?1.06:p[0]+(q[0]-p[0])*t),Math.max(y,least),z);}}
  const m=keep.length,at=(j,s,i)=>(j*2+(s<0))*m+i,quad=(s,a,b,c,d)=>tri.push(...(s>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]));
  for (let j=1;j<zs.length;j++) for (const s of [1,-1]) for (let i=1;i<m;i++) quad(s,at(j-1,s,i-1),at(j-1,s,i),at(j,s,i),at(j,s,i-1));
  for (let i=1,j=zs.length-1;i<m;i++) quad(1,at(j,1,i-1),at(j,1,i),at(j,-1,i),at(j,-1,i-1));
  sheet=own;G=tri;e=0;}
// Each corner leans as the faces round it that lean about as its own: flat sides stay flat, edges sharp.
const fn=[],round=new Map();for (let i=0;i<G.length;i+=3) {const q=[0,1,2].map(j=>[0,1,2].map(d=>sheet[G[i+j]*3+d])),u=q[1].map((x,d)=>x-q[0][d]),w=q[2].map((x,d)=>x-q[0][d]);fn.push([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);for (let j=0;j<3;j++) {const v=G[i+j];if (!round.has(v)) round.set(v,[]);round.get(v).push(i/3);}}
const unit=a=>{const l=Math.hypot(...a) || 1;return a.map(x=>x/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],V2=[],N2=[],K2=[],L2=[],F2=[],made=new Map();
for (let i=0;i<G.length;i++) {const v=G[i],f=unit(fn[i/3|0]),n=unit(round.get(v).reduce((s,q)=>dot(unit(fn[q]),f)>.8?s.map((x,d)=>x+fn[q][d]):s,[0,0,0])),k=v+':'+n.map(x=>Math.round(x*50));if (!made.has(k)) {made.set(k,K2.length);V2.push(sheet[v*3],sheet[v*3+1],sheet[v*3+2]);N2.push(...n);K2.push(0);L2.push(0);}F2.push(made.get(k));}
// The mirrors, and a bus's or an ambulance's flashing lamps and stop arm, which the game moves and lights by their kind: from the near body, each lamp one flat piece.
const f=load(D+name+'f.msh'),q=new Map(),W=[],up=[],root=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;};for (let v=0;v<f.K.length;v++) {const k=[0,1,2].map(d=>Math.round(f.V[v*3+d]/2e-4)).join();if (!q.has(k)) {q.set(k,up.length);up.push(up.length);}W.push(q.get(k));}
for (let i=0;i<f.F.length;i+=3) for (const v of [f.F[i+1],f.F[i+2]]) up[root(W[v])]=root(W[f.F[i]]);
const parts=new Map();for (let i=0;i<f.F.length;i+=3) {const r=root(W[f.F[i]]);if (!parts.has(r)) parts.set(r,{f:[],lo:[9,9,9],hi:[-9,-9,-9]});const p=parts.get(r);for (let j=0;j<3;j++) {const v=f.F[i+j];p.f.push(v);for (let d=0;d<3;d++) {p.lo[d]=Math.min(p.lo[d],f.V[v*3+d]);p.hi[d]=Math.max(p.hi[d],f.V[v*3+d]);}}}
const side=Math.max(box?.[0] ?? 0,...V2.filter((_,i)=>i%3===0)),boxes=[],blocks=boxes;
// A mirror's frame of bent tube is air for the most part, seen from ahead: a block in its place would be a board.
const hoop=p=>{let a=0;for (let i=0;i<p.f.length;i+=3) {const [u,v,w]=p.f.slice(i,i+3).map(v=>[f.V[v*3],f.V[v*3+1]]);a+=Math.abs((v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]))/4;}const z=p.hi.map((x,d)=>x-p.lo[d]);return z[0]>.12 && z[2]<.2 && a<.45*z[0]*z[1];};
for (const s of [1,-1]) {const m=[...parts.values()].filter(p=>Math.max(s*p.lo[0],s*p.hi[0])>side+.05 && p.hi[1]-p.lo[1]>.14 && p.hi[1]-p.lo[1]<1 && p.hi[2]-p.lo[2]<.45 && f.L[p.f[0]]<6 && !hoop(p));if (!m.length) continue;
  // Each thing that sticks out for itself: one box round the door's mirror and the hopper's rail would be a wall along the whole side.
  const own=[];for (const p of m) {let g={lo:[...p.lo],hi:[...p.hi],n:p.f.length,k:f.K[p.f[0]]};for (let i=own.length-1;i>=0;i--) {const o=own[i];if (![0,1,2].every(d=>g.lo[d]<o.hi[d]+.04 && o.lo[d]<g.hi[d]+.04)) continue;
    g={lo:g.lo.map((x,d)=>Math.min(x,o.lo[d])),hi:g.hi.map((x,d)=>Math.max(x,o.hi[d])),n:Math.max(g.n,o.n),k:o.n>g.n?o.k:g.k};own.splice(i,1);i=own.length;}own.push(g);}
  for (const {lo,hi,k} of own) {if (s>0) lo[0]=Math.max(lo[0],hi[0]-.2);else hi[0]=Math.min(hi[0],lo[0]+.2);boxes.push([...lo,...hi,k]);}}
const arm=+want>400;let lit=0;
for (const p of parts.values()) {const k=f.L[p.f[0]];if (!(k===7 || k===8 || k>=15)) continue;
  if (k>=18 && arm) {for (const v of p.f) {F2.push(K2.length);V2.push(f.V[v*3],f.V[v*3+1],f.V[v*3+2]);N2.push(f.N[v*3],f.N[v*3+1],f.N[v*3+2]);K2.push(f.K[v]);L2.push(k);}lit+=p.f.length/3;continue;}
  if (k>=18 && f.K[p.f[0]]!==11 || p.hi[1]-p.lo[1]<.05) continue;
  const z=p.hi.map((x,d)=>x-p.lo[d]),mid=p.lo.map((x,d)=>(x+p.hi[d])/2),ax=k>=18 || z[2]>z[0]?0:2,s=Math.sign(mid[ax]),u=(ax+1)%3,w=(ax+2)%3;
  for (const e of k>=18?[1,-1]:[s]) {const o=K2.length,nn=[0,0,0];nn[ax]=e;for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {const x=[0,0,0];x[ax]=(e>0?p.hi[ax]:p.lo[ax])+e*.012;x[u]=a?p.hi[u]:p.lo[u];x[w]=b?p.hi[w]:p.lo[w];V2.push(...x);N2.push(...nn);K2.push(f.K[p.f[0]]);L2.push(k);}F2.push(...(e>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));lit+=2;}}
if (box) {
  const [w,y0,y1,z0,z1,b,arch]=box,O=bow?[...bow,...bow.map(([x,y])=>[-x,y]).reverse()]:[[w,y0],[w,y1-b],...(b?[[w-b,y1],[b-w,y1]]:[]),[-w,y1-b],[-w,y0]],face=(p,nn)=>{const o=K2.length;for (const x of p) {V2.push(...x);N2.push(...nn);K2.push(0);L2.push(0);}for (let i=2;i<p.length;i++) F2.push(o,o+i-1,o+i);};
  // Round over the roof: each corner leans as its neighbours either side do together.
  const nose=O.map((_,i)=>{const s=[0,0];for (const k of [i-1,i]) {if (k<0 || k>=O.length-1) continue;const [a,b]=[O[k],O[k+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);s[0]+=(b[1]-a[1])/l;s[1]+=(a[0]-b[0])/l;}const l=Math.hypot(...s);return [s[0]/l,s[1]/l];}),
    put=(x,n)=>{V2.push(...x);N2.push(...unit(n));K2.push(0);L2.push(0);},quad=(p,n)=>{const o=K2.length;p.forEach((x,k)=>put(x,n[k]));F2.push(o,o+1,o+2,o,o+2,o+3);},
    tube=(p,i)=>quad(p,[i,i,i+1,i+1].map(k=>[...nose[k%O.length],0]));
  O.forEach(([x,y],i)=>{const [u,v]=O[(i+1)%O.length],l=Math.hypot(u-x,v-y),nn=[(v-y)/l,(x-u)/l,0];
    if (!arch || !nn[0] || nn[1]) return bow?tube([[x,y,z1],[x,y,rim(y)],[u,v,rim(v)],[u,v,z1]],i):face([[x,y,z1],[x,y,z0],[u,v,z0],[u,v,z1]],nn);
    // A flank with the arch cut out of it: uprights from its edge to the top, before and behind it whole.
    const s=nn[0],[az,ay,r]=arch,n=+want>300?8:5,a0=Math.asin(Math.max(-1,(y0-ay)/r)),E=[[rim(y0),y0],...Array.from({length:n+1},(_,k)=>{const a=Math.PI-a0-(Math.PI-2*a0)*k/n;return [az+r*Math.cos(a),ay+r*Math.sin(a)];}),[z1,y0]],top=bow?bow[1][1]:y1-b;
    for (let k=1;k<E.length;k++) {const [p,q]=[E[k-1],E[k]],f=[[s*w,p[1],p[0]],[s*w,top,k===1?rim(top):p[0]],[s*w,top,q[0]],[s*w,q[1],q[0]]];face(s>0?f:f.reverse(),nn);}});
  face(O.map(([x,y])=>[x,y,z1]),[0,0,1]);
  if (!bow) face(O.map(([x,y])=>[x,y,z0]).reverse(),[0,0,-1]);
  else { // its end: the edge drawn in by a hand, then the flat of it
    const S=O.map(([x,y])=>[x*.945,y>2.2?y-.05*(y-2.2)/.8:y,end(y)]),n=S.length;
    for (let i=0;i<n-1;i++) quad([[...O[i],rim(O[i][1])],S[i],S[i+1],[...O[i+1],rim(O[i+1][1])]],[[...nose[i],-.3],[nose[i][0]*.5,nose[i][1]*.5,-1],[nose[i+1][0]*.5,nose[i+1][1]*.5,-1],[...nose[i+1],-.3]]);
    for (let i=0;i<n/2-1;i++) quad([S[i],S[n-1-i],S[n-2-i],S[i+1]],Array(4).fill([0,.05,-1]));}

  // The ribs of a garbage body stand off its sides: seen along the truck they hide the smooth sheet between them, which would shine like the sky.
  if (name==='garbage') for (const s of [1,-1]) for (let i=0;i<9;i++) {const z=-3.32+i*.5975,a=s*w,b=s*(w+.055),lo=1.16,hi=3.14,q=(p,nn)=>face(s>0?p:p.reverse(),nn);
    q([[a,lo,z+.045],[b,lo,z+.045],[b,hi,z+.045],[a,hi,z+.045]],[0,0,1]);q([[b,lo,z-.045],[a,lo,z-.045],[a,hi,z-.045],[b,hi,z-.045]],[0,0,-1]);q([[b,lo,z+.045],[b,lo,z-.045],[b,hi,z-.045],[b,hi,z+.045]],[s,0,0]);}
  if (tail) {tail.slice(1).forEach(([v,u],i)=>{const [z,y]=tail[i],l=Math.hypot(v-z,u-y);face([[w,y,z],[w,u,v],[-w,u,v],[-w,y,z]].reverse(),[0,(z-v)/l,(u-y)/l]);});
    for (const s of [1,-1]) {const p=tail.map(([z,y])=>[s*w,y,z]);face(s>0?p.reverse():p,[s,0,0]);}}
  // What hangs under it, each thing a block of its own stuff: frame, tank, flaps, step.
  const least=+want>300?.03:+want>180?.06:.2;
  for (const p of parts.values()) {const z=p.hi.map((x,d)=>x-p.lo[d]),o=[...z].sort((a,b)=>b-a);if (p.hi[2]<z1+.2 && p.hi[1]<Math.max(y0,.98)+.08 && p.lo[1]<y0 && !f.L[p.f[0]] && o[0]*o[1]>least && z[0]>.03) {blocks.push([...p.lo,...p.hi,f.K[p.f[0]]]);}}
}
if (cab) boxes.push([-.9,.5,1.76,.9,.93,2.74,8]); // what one sees in the arches
for (const [a,b,c,d,f,g,kind] of boxes) for (const [ax,s] of [[0,1],[1,1],[2,1],[2,-1],[0,-1]]) {
  const lo=[a,b,c],hi=[d,f,g],u=(ax+1)%3,w=(ax+2)%3,o=K2.length,nn=[0,0,0];nn[ax]=s;
  for (const [p,q] of [[0,0],[1,0],[1,1],[0,1]]) {const x=[0,0,0];x[ax]=s>0?hi[ax]:lo[ax];x[u]=p?hi[u]:lo[u];x[w]=q?hi[w]:lo[w];V2.push(...x);N2.push(...nn);K2.push(kind);L2.push(0);}
  F2.push(...(s>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));}
save(D+out,{V:new Float32Array(V2),N:new Float32Array(N2),K:new Uint8Array(K2),L:new Uint8Array(L2),F:new Uint32Array(F2)});console.log(name,boxes.length,'blocks',lit,'of lamps',m.F.length/3,'->',F2.length/3,'error',e.toFixed(3));
