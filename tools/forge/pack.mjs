// pack.mjs out.bin class ... : halves of the forged bodies (near and mid) into one file the game reads (src/game/vehicles/forged.js).
import {readFileSync,writeFileSync,existsSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {load} from './msh.mjs';
const [,,out,...names]=process.argv,D='out/',head={},parts=[];let at=0;
const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=at;parts.push(b);at+=b.length;const pad=(4-at%4)%4;if (pad) {parts.push(Buffer.alloc(pad));at+=pad;}return o;};
const FILE={sedan:'oldsedan',suv:'oldsuv',truck:'boxtruck',bus:'citybus'},COATS=existsSync(D+'coats.json')?JSON.parse(readFileSync(D+'coats.json')):{}; // whole vehicles from the packs (lifted.py)
/** Every small lens of a head lamp made a round ball in a cup: where it was cut out of the body, a rim, a ring and a middle that stands out. */
function lenses(m) {
  const own=new Map(),up=[],root=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;},id=v=>{const s=[0,1,2].map(d=>Math.round(m.V[v*3+d]/1e-4)).join();if (!own.has(s)) {own.set(s,up.length);up.push(up.length);}return own.get(s);};
  const T=[],rest=[];for (let i=0;i<m.F.length;i+=3) {const f=[m.F[i],m.F[i+1],m.F[i+2]];if (m.L[f[0]]===1 && m.K[f[0]]===9) {T.push(f);const [a,b,c]=f.map(id);up[root(b)]=root(a);up[root(c)]=root(a);} else rest.push(...f);}
  const V=[...m.V],N=[...m.N],K=[...m.K],L=[...m.L],F=rest,G=new Map();for (const f of T) {const r=root(id(f[0]));if (!G.has(r)) G.set(r,[]);G.get(r).push(f);}
  for (const list of G.values()) {
    const P=[...new Set(list.flat())].map(v=>[m.V[v*3],m.V[v*3+1],m.V[v*3+2]]),lo=[0,1,2].map(d=>Math.min(...P.map(p=>p[d]))),hi=[0,1,2].map(d=>Math.max(...P.map(p=>p[d])));
    let nn=[0,0,0];for (const f of list) {const [a,b,c]=f.map(v=>[m.V[v*3],m.V[v*3+1],m.V[v*3+2]]),u=b.map((x,d)=>x-a[d]),w=c.map((x,d)=>x-a[d]);nn=[nn[0]+u[1]*w[2]-u[2]*w[1],nn[1]+u[2]*w[0]-u[0]*w[2],nn[2]+u[0]*w[1]-u[1]*w[0]];}
    for (const f of list) F.push(...f); // what was there stays behind it, dark
    for (const f of list) for (const v of f) {K[v]=10;L[v]=0;}
    if (nn[2]<0.02*Math.hypot(...nn)) continue; // the side of a cut
    const l=Math.hypot(...nn);nn=nn.map(x=>x/l);const mid=lo.map((x,d)=>(x+hi[d])/2),X=(q=>{const k=Math.hypot(...q);return q.map(x=>x/k);})([nn[2],0,-nn[0]]),Y=[nn[1]*X[2]-nn[2]*X[1],nn[2]*X[0]-nn[0]*X[2],nn[0]*X[1]-nn[1]*X[0]];
    const reach=A=>Math.max(...P.map(p=>Math.abs(p.reduce((s,x,d)=>s+(x-mid[d])*A[d],0)))),rx=reach(X),ry=reach(Y),front=Math.max(...P.map(p=>p.reduce((s,x,d)=>s+(x-mid[d])*nn[d],0)))+.003;
    if (Math.min(rx,ry)<.008) continue;
    const n=12,k=ry<rx*.7?.45:1,o=K.length,sg=x=>Math.sign(x)*Math.abs(x)**k,add=(a,s,h,lean,light)=>{const c=Math.cos(a),q=Math.sin(a);for (let d=0;d<3;d++) V.push(mid[d]+X[d]*rx*s*sg(c)+Y[d]*ry*s*sg(q)+nn[d]*(front+h));const z=[0,1,2].map(d=>nn[d]+lean*(X[d]*c+Y[d]*q)),e=Math.hypot(...z);N.push(...z.map(x=>x/e));K.push(9);L.push(light);};
    for (let i=0;i<n;i++) add(i/n*Math.PI*2,1,0,.9,1);add(0,0,.009,0,21);
    for (let i=0;i<n;i++) F.push(o+i,o+(i+1)%n,o+n);
  }
  return {V:new Float32Array(V),N:new Float32Array(N),K:new Uint8Array(K),L:new Uint8Array(L),F:new Uint32Array(F)};
}
/** Few triangles are large ones, and a corner that kept the lean of a lip nobody sees any more (an arch, a grille) would spread it over a whole door as a
 *  bright wedge: such a corner takes the lean of the faces round it. From far off a pane is one even mirror as well (`panes`). */
function even(m,panes) {
  const c=m.K.length,T=m.F.length/3,sub=(a,b)=>[0,1,2].map(d=>m.V[a*3+d]-m.V[b*3+d]),face=[],at=new Map(),key=v=>[0,1,2].map(d=>Math.round(m.V[v*3+d]/2e-4)).join()+'/'+m.K[v],unit=a=>{const l=Math.hypot(...a) || 1;return a.map(x=>x/l);};
  for (let i=0;i<T;i++) {const [a,b,d]=m.F.slice(i*3,i*3+3),u=sub(b,a),w=sub(d,a),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];face.push(x);for (const v of [a,b,d]) {const k=key(v);if (!at.has(k)) at.set(k,[]);at.get(k).push(i);}}
  const V=[...m.V],N=[...m.N],K=[...m.K],L=[...m.L],F=[...m.F],made=new Map();
  const up=Int32Array.from({length:T},(_,i)=>i),root=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;},pane=new Map(),middle=new Set();
  if (panes) {for (const list of at.values()) if (m.K[m.F[list[0]*3]]===1) for (const i of list) if (unit(face[i]).reduce((s,x,d)=>s+x*unit(face[list[0]])[d],0)>.8) up[root(i)]=root(list[0]);
    for (let i=0;i<T;i++) if (m.K[m.F[i*3]]===1) {const r=root(i);pane.set(r,(pane.get(r) ?? [0,0,0]).map((x,d)=>x+face[i][d]));if ([0,1,2].some(j=>Math.abs(m.V[m.F[i*3+j]*3])<.01)) middle.add(r);}
    for (const r of middle) pane.get(r)[0]=0;} // half a windscreen, mirrored later: both halves look straight ahead, or a line stands down its middle
  for (let i=0;i<T;i++) for (let j=0;j<3;j++) {
    const v=m.F[i*3+j],f=unit(face[i]),n=[0,1,2].map(d=>m.N[v*3+d]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];if (m.K[v]===8 || Math.hypot(...face[i])<1e-7) continue;
    let to=n;if (dot(unit(n),f)<.6) to=unit(at.get(key(v)).reduce((s,q)=>dot(unit(face[q]),f)>.6?s.map((x,d)=>x+face[q][d]):s,[0,0,0]));
    const whole=pane.get(root(i));if (whole && m.K[v]===1) {const w=unit(whole);if (dot(w,f)>.7) to=unit(w.map((x,d)=>x*.8+unit(to)[d]*.2));}
    if (to===n) continue;
    const k=v+':'+to.map(x=>Math.round(x*40));if (!made.has(k)) {made.set(k,K.length);for (let d=0;d<3;d++) {V.push(m.V[v*3+d]);N.push(to[d]);}K.push(m.K[v]);L.push(m.L[v]);}F[i*3+j]=made.get(k);
  }
  return {V:new Float32Array(V),N:new Float32Array(N),K:new Uint8Array(K),L:new Uint8Array(L),F:new Uint32Array(F)};
}
const BOWL={sedan:[.5,.662,.17,.068],suv:[.685,.955,.12,.105],truck:[.78,1.02,.14,.085],ambulance:[.78,1.02,.14,.085],garbage:[.89,.94,.13,.11]}; // older head lamps: the reflector's middle, half its width, half the housing's height (skin-shader.js)
const SIDES=existsSync(D+'sides.json')?JSON.parse(readFileSync(D+'sides.json')):{}; // side.py
for (const type of names) {const n=FILE[type] ?? type;
  const tiers={};
  for (const [tier,f] of [['near','hn'],['mid','hm'],['low','hl'],['far','hf']]) {
    let m=load(D+n+(COATS[type] && tier!=='near'?{mid:'c420',low:'c200',far:'c100'}[tier]:f)+'.msh');if (tier==='near' && !FILE[type] && !COATS[type]) m=lenses(m);if (tier!=='near' && !COATS[type]) m=even(m,tier!=='mid');for (let v=0;v<m.K.length;v++) if (Math.hypot(m.N[v*3],m.N[v*3+1],m.N[v*3+2])<.5) m.N.set([0,0,Math.sign(m.V[v*3+2])],v*3); // the pole of a wrapped skin has none
    let reach=0;for (const v of m.V) reach=Math.max(reach,Math.abs(v));
    // Triangles in the order they come, vertices in the order the triangles ask for them, each number less the one before: small numbers pack well.
    const to=new Int32Array(m.K.length).fill(-1),order=[];const F=Uint16Array.from(m.F,v=>{if (to[v]<0) {to[v]=order.length;order.push(v);}return to[v];});
    const c=order.length,P=new Int16Array(c*3),N=new Int8Array(c*3),K=new Uint8Array(c),L=new Uint8Array(c),q=reach/32767;
    for (let a=0;a<3;a++) {let last=0;order.forEach((v,i)=>{const x=Math.round(m.V[v*3+a]/q);P[a*c+i]=x-last;last=x;let y=Math.round(m.N[v*3+a]*127);N[a*c+i]=y;});}
    order.forEach((v,i)=>{K[i]=m.K[v];L[i]=m.L[v];});
    tiers[tier]={v:c,t:F.length/3,q,p:put(P),n:put(N),k:put(K),l:put(L),i:put(F)};
  }
  head[type]={...tiers,...JSON.parse(readFileSync(D+n+'.json')).forged,...(SIDES[type]?{side:SIDES[type]}:{}),...(COATS[type]?{coat:COATS[type]}:{}),...(BOWL[type]?{bowl:BOWL[type]}:{})};
}
const text=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(text.length+8)%4)%4,32),h=Buffer.alloc(8);h.write('RSB1',0,'latin1');h.writeUInt32LE(text.length+pad.length,4);
const all=Buffer.concat([h,text,pad,...parts]);writeFileSync(out,all);console.log(out,all.length,'bytes,',gzipSync(all).length,'gzipped',names.map(n=>`${n} ${head[n].near.t*(head[n].whole?1:2)}/${head[n].mid.t*(head[n].whole?1:2)}`).join(', '));
