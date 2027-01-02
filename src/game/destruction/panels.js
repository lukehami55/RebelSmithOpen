// Drawn surfaces taken apart into believable pieces: faces are cut into rough panels along their own plane (never
// into loose triangles), long members across their length, and small fittings stay with the panel they sit on.
// A cluster is {tris:[[source piece, corner array x3]], c centre, axes [long,wide,thin], half [l,w,t], area, face}. Pure.
import {islands} from '../../world/support.js';

const hash=(a,b,c=0)=>{let h=Math.imul(a+7,374761393)^Math.imul(b+13,668265263)^Math.imul(c+3,2246822519);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a) || 1;return [a[0]/l,a[1]/l,a[2]/l];};

const D=new Float64Array(64);
/** Keep the part of a polygon where f(v)<=0. */
function clip(poly,f) {
  const n=poly.length;
  let above=false,under=false;
  for (let k=0;k<n;k++) {const v=D[k]=f(poly[k]);if (v>1e-5) above=true;if (v<-1e-5) under=true;}
  if (!above) return poly;
  if (!under) return null;
  const out=[];
  for (let k=0;k<n;k++) {
    const e=k+1<n?k+1:0,a=poly[k],u=D[k],v=D[e];
    if (u<=0) out.push(a);
    if ((u<=0)!==(v<=0)) {const b=poly[e],s=u/(u-v),m=new Float32Array(a.length);for (let i=0;i<m.length;i++) m[i]=a[i]+(b[i]-a[i])*s;out.push(m);}
  }
  return out.length>2?out:null;
}
/** The face a triangle lies in: a quantised normal and the plane's place along it. */
function faceOf(n,p) {
  const pitch=Math.round(Math.asin(Math.max(-1,Math.min(1,n[1])))/.1745),flat=Math.abs(pitch)>8,az=flat?0:Math.round(Math.atan2(n[2],n[0])/.1745),P=flat?Math.sign(pitch)*Math.PI/2:pitch*.1745,A=az*.1745;
  const N=flat?[0,Math.sign(pitch),0]:[Math.cos(P)*Math.cos(A),Math.sin(P),Math.cos(P)*Math.sin(A)],d=Math.round(dot(N,p)/.7);
  return {key:`${az},${pitch},${d}`,n:N,d:d*.7};
}

/**
 * pieces: loose pieces (world/destruction lift). cell: size of a panel in metres. seed: numbers differ, cuts differ. limit: so many cut
 * triangles; what comes after them is cut three times as coarse, never left out (a tower whose lower storeys had used them up was gone
 * from one picture to the next, and its roof hung in the sky).
 * -> clusters
 */
export function panels(pieces,options) {const g=panelsIn(pieces,options);for (;;) {const n=g.next();if (n.done) return n.value;}}
/** How much there is of them, square metres of what is to be cut, and how many triangles: {area, faces}. */
export function* skinIn(pieces,least=1) {
  let area=0,faces=0;
  for (const {data,stride:S,count} of pieces) for (let t=0;t<count;t+=3) {
    if (t%6000===0) yield;
    const a=t*S,b=a+S,c=b+S,ux=data[b]-data[a],uy=data[b+1]-data[a+1],uz=data[b+2]-data[a+2],vx=data[c]-data[a],vy=data[c+1]-data[a+1],vz=data[c+2]-data[a+2];
    const n=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;
    if (n>least) {area+=n;faces++;}
  }
  return {area,faces};
}
/** The same a little at a time: yields now and then, returns the clusters. */
export function* panelsIn(pieces,{cell=1.5,seed=1,limit=40000}={}) {
  const faces=new Map(),clusters=new Map(),small=[];
  let count=0;
  const put=(key,face,piece,tri)=>{
    let c=clusters.get(key);
    if (!c) clusters.set(key,c={key,tris:[],face});
    c.tris.push([piece,tri]);count++;
  };
  const edge=(k,salt,w=cell)=>(k+(hash(k,salt,seed)-.5)*.5)*w,tilt=(k,salt)=>(hash(k,salt+5,seed)-.5)*.5;
  for (const piece of pieces) {
    const S=piece.stride,data=piece.data;
    for (let t=0;t<piece.count;t+=3) {
      if (t%600===0) yield;
      const a=data.subarray(t*S,(t+1)*S),b=data.subarray((t+1)*S,(t+2)*S),c=data.subarray((t+2)*S,(t+3)*S),tri=[a,b,c],n=cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]),area=Math.hypot(...n)/2;
      if (area<1e-6) continue;
      const long=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),Math.hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2]),Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])),mid=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3];
      // A thin strip is trim whatever its length: cut it across, not into the wall's panels.
      const strip=area/long<.2;
      if (long<cell*.6 || strip && long<cell) {small.push([piece,tri,mid]);continue;}
      const f=faceOf(unit(n),mid);
      let face=faces.get(f.key);
      if (!face) {
        // The face's own frame is square: near flat, east less what lies along the normal (a tilted face given plain east made
        // measure() put its centre hundreds of metres off, and its pieces fell under the ground or hung in the sky).
        const u=Math.abs(f.n[1])>.97?unit([1-f.n[0]*f.n[0],-f.n[0]*f.n[1],-f.n[0]*f.n[2]]):unit(cross([0,1,0],f.n));
        faces.set(f.key,face={...f,u,v:cross(f.n,u),salt:faces.size*17+3,v0:0,u0:0,strip:0});
        face.u0=dot(a,u);face.v0=dot(a,face.v);
      }
      const U=p=>dot(p,face.u),V=p=>dot(p,face.v)-face.v0,us=tri.map(U),vs=tri.map(V),broad=count>=limit,w=broad?cell*3:cell,i0=Math.floor(Math.min(...us)/w-1),i1=Math.ceil(Math.max(...us)/w+1),j0=Math.floor(Math.min(...vs)/w-1),j1=Math.ceil(Math.max(...vs)/w+1);
      if (strip) { // across only
        for (let i=i0;i<=i1;i++) {
          let part=clip(tri,q=>edge(i,face.salt,w)-U(q));
          part=part && clip(part,q=>U(q)-edge(i+1,face.salt,w));
          if (!part) continue;
          for (let j=j0;j<=j1;j++) {let end=clip(part,q=>edge(j,face.salt+9,w)-V(q));end=end && clip(end,q=>V(q)-edge(j+1,face.salt+9,w));if (end) fan(end,q=>small.push([piece,q,middle(q)]));}
        }
        continue;
      }
      // Courses first, then each course across by its own slanted cuts, like any broken wall.
      for (let j=j0;j<=j1;j++) {
        let row=clip(tri,q=>edge(j,face.salt+9,w)-V(q));
        row=row && clip(row,q=>V(q)-edge(j+1,face.salt+9,w));
        if (!row) continue;
        const salt=face.salt+j*31,mid2=(j+.5)*w;
        for (let i=i0;i<=i1;i++) {
          const e0=edge(i,salt,w),t0=tilt(i,salt),e1=edge(i+1,salt,w),t1=tilt(i+1,salt);
          let part=clip(row,q=>e0+t0*(V(q)-mid2)-U(q));
          part=part && clip(part,q=>U(q)-e1-t1*(V(q)-mid2));
          if (part) fan(part,q=>put(`${f.key}:${i}:${j}${broad?'b':''}`,face,piece,q));
        }
      }
    }
  }
  // Fittings go with the panel they are fixed to, else with what is near them.
  const list=[...faces.values()];
  let n=0;
  for (const [piece,tri,mid] of small) {
    if (++n%400===0) yield;
    let key=null,face=null;
    for (const f of list) {
      if (Math.abs(dot(f.n,mid)-f.d)>.75) continue;
      const u=dot(mid,f.u),v=dot(mid,f.v)-f.v0,jf=Math.floor(v/cell),if0=Math.floor(u/cell);
      // Cuts never cross (each is off its line by under a quarter cell): the one course that holds v, then the one panel of it that holds u.
      let j=jf-1;
      while (j<=jf+1 && !(v>=edge(j,f.salt+9) && v<edge(j+1,f.salt+9))) j++;
      if (j>jf+1) continue;
      const salt=f.salt+j*31;
      let i=if0-1;
      while (i<=if0+1 && !(u>=edge(i,salt) && u<edge(i+1,salt))) i++;
      if (i<=if0+1 && clusters.has(`${f.key}:${i}:${j}`)) {key=`${f.key}:${i}:${j}`;face=f;break;}
    }
    put(key ?? `s:${Math.floor(mid[0]/cell*1.3)},${Math.floor(mid[1]/cell*1.3)},${Math.floor(mid[2]/cell*1.3)}`,face,piece,tri);
  }
  const out=[];
  for (const c of clusters.values()) {if (out.length%20===19) yield;const m=measure(c);if (m) out.push(m);}
  return out;
}
const middle=q=>[0,1,2].map(i=>(q[0][i]+q[1][i]+q[2][i])/3);
function fan(poly,f) {for (let k=1;k<poly.length-1;k++) f([poly[0],poly[k],poly[k+1]]);}

/** Loose members (boards, rails, posts, planks): each connected piece whole, the long ones broken across. */
export function members(pieces,{longest=2.4,seed=1}={}) {
  const out=[];
  let n=0;
  for (const piece of pieces) {
    const S=piece.stride,D=piece.data,pos=new Float32Array(piece.count*3);
    for (let v=0;v<piece.count;v++) pos.set(D.subarray(v*S,v*S+3),v*3);
    for (const isle of islands(pos)) {
      let cluster={key:'m'+n++,face:null,tris:isle.map(t=>[piece,[0,1,2].map(k=>D.subarray((t*3+k)*S,(t*3+k+1)*S))])};
      const m=measure(cluster);
      if (!m) continue;
      const cuts=m.half[0]*2>longest?Math.ceil(m.half[0]*2/longest)-1:0;
      if (!cuts) {out.push(m);continue;}
      const ax=m.axes[0],a0=dot(m.c,ax)-m.half[0],len=m.half[0]*2;
      for (let k=0;k<=cuts;k++) {
        const at=q=>a0+len*Math.max(0,Math.min(1,(q+(q>0 && q<=cuts?(hash(n,q,seed)-.5)*.5:0))/(cuts+1))),lo=k?at(k):-Infinity,hi=k<cuts?at(k+1):Infinity,tris=[];
        for (const [p,tri] of cluster.tris) {
          let poly=clip(tri,v=>lo-dot(v,ax));
          poly=poly && clip(poly,v=>dot(v,ax)-hi);
          if (poly) fan(poly,q=>tris.push([p,q]));
        }
        const part=tris.length && measure({key:`m${n}.${k}`,face:null,tris});
        if (part) out.push(part);
      }
    }
  }
  return out;
}

/** Centre, axes and half sizes of a cluster. A face's own frame is kept; anything else finds its long and thin ways. */
export function measure(c) {
  let area=0;
  const m=[0,0,0];
  for (const [,tri] of c.tris) {
    const n=cross([tri[1][0]-tri[0][0],tri[1][1]-tri[0][1],tri[1][2]-tri[0][2]],[tri[2][0]-tri[0][0],tri[2][1]-tri[0][1],tri[2][2]-tri[0][2]]),a=Math.hypot(...n)/2+1e-6,q=middle(tri);
    area+=a;
    for (let i=0;i<3;i++) m[i]+=q[i]*a;
  }
  if (!c.tris.length || area<1e-5) return null;
  for (let i=0;i<3;i++) m[i]/=area;
  let axes;
  if (c.face) axes=[c.face.u,c.face.v,c.face.n];
  else {
    const s=[0,0,0,0,0,0];
    for (const [,tri] of c.tris) for (const v of tri) {const x=v[0]-m[0],y=v[1]-m[1],z=v[2]-m[2];s[0]+=x*x;s[1]+=x*y;s[2]+=x*z;s[3]+=y*y;s[4]+=y*z;s[5]+=z*z;}
    const mul=v=>[s[0]*v[0]+s[1]*v[1]+s[2]*v[2],s[1]*v[0]+s[3]*v[1]+s[4]*v[2],s[2]*v[0]+s[4]*v[1]+s[5]*v[2]];
    let l=[.7,.5,.3];
    for (let k=0;k<14;k++) l=unit(mul(l));
    let w=unit(cross(l,Math.abs(l[1])>.8?[1,0,0]:[0,1,0]));
    const best={v:-1,w};
    for (let k=0;k<6;k++) {const a=k*Math.PI/6,o=cross(l,w),d=[0,1,2].map(i=>w[i]*Math.cos(a)+o[i]*Math.sin(a)),v=dot(mul(d),d);if (v>best.v) {best.v=v;best.w=d;}}
    axes=[l,best.w,unit(cross(l,best.w))];
  }
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for (const [,tri] of c.tris) for (const v of tri) for (let k=0;k<3;k++) {const d=dot(v,axes[k]);lo[k]=Math.min(lo[k],d);hi[k]=Math.max(hi[k],d);}
  const at=[0,0,0],half=[0,1,2].map(k=>(hi[k]-lo[k])/2);
  for (let k=0;k<3;k++) for (let i=0;i<3;i++) at[i]+=axes[k][i]*(lo[k]+hi[k])/2;
  // Long, wide, thin in that order.
  const order=[0,1,2].sort((i,j)=>half[j]-half[i]);
  return Object.assign(c,{c:at,axes:order.map(i=>axes[i]),half:order.map(i=>Math.max(.012,half[i])),area});
}
