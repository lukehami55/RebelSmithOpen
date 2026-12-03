// Real pieces of the world coming apart: lifted triangles become chunks that fall, turn, land and
// stay, moved entirely in the vertex shader. They keep the material they were drawn with.
import * as THREE from 'three';
import {subdivide} from '../../world/destruction.js';

const MOVE=/* glsl */`
attribute vec3 aPivot;attribute vec4 aMove;attribute vec4 aTurn;uniform float uClock;
mat3 chunkTurn() {
  float t=max(0.,uClock-aMove.w),h=max(0.,aPivot.y-aTurn.w),T=(aMove.y+sqrt(aMove.y*aMove.y+19.62*h))/9.81;
  float a=length(aTurn.xyz),f=min(t,T)+.14*(1.-exp(-max(0.,t-T)*5.)),w=a*f;
  vec3 k=aTurn.xyz/max(a,1e-4);
  float c=cos(w),s=sin(w),o=1.-c;
  return mat3(c+k.x*k.x*o,k.x*k.y*o+k.z*s,k.x*k.z*o-k.y*s,k.x*k.y*o-k.z*s,c+k.y*k.y*o,k.y*k.z*o+k.x*s,k.x*k.z*o+k.y*s,k.y*k.z*o-k.x*s,c+k.z*k.z*o);
}
vec3 chunkAt(vec3 p) {
  float t=uClock-aMove.w;
  if (t<=0.) return p;
  float h=max(0.,aPivot.y-aTurn.w),T=(aMove.y+sqrt(aMove.y*aMove.y+19.62*h))/9.81,f=min(t,T),over=max(0.,t-T);
  vec3 at=aPivot+vec3(aMove.x,0.,aMove.z)*(f+.22*(1.-exp(-over*5.)));
  at.y+=aMove.y*f-4.905*f*f+abs(sin(min(over*6.5,3.1416)))*min(.35,h*.03)*step(.001,over);
  vec3 q=chunkTurn()*(p-aPivot)+at;
  // Whatever would be below the floor lies on it.
  float under=aTurn.w-q.y;
  if (under>0.) {q.y=aTurn.w-.04+.05*fract(sin(dot(p.xz,vec2(12.9,78.2)))*43758.5);q.xz+=normalize(q.xz-at.xz+1e-4)*min(under,1.2)*.35;}
  return q;
}
`;

export function createShatter(scene,{renderer,camera,onDirty=()=>{}}) {
  const uClock={value:0},variants=new Map(),group=new THREE.Group(),live=new Set();
  group.name='Falling pieces';group.matrixAutoUpdate=false;
  scene.add(group);
  function variant(base) {
    if (variants.has(base)) return variants.get(base);
    const m=base.clone();
    m.onBeforeCompile=(shader,r)=>{
      base.onBeforeCompile?.(shader,r);
      shader.uniforms.uClock=uClock;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+MOVE)
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif (uClock>aMove.w) objectNormal=chunkTurn()*objectNormal;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=chunkAt(transformed);');
    };
    const key=base.customProgramCacheKey.bind(base);
    m.customProgramCacheKey=()=>key()+'|chunks';
    m.side=THREE.DoubleSide;m.polygonOffset=false;
    variants.set(base,m);
    return m;
  }
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  depth.onBeforeCompile=s=>{
    s.uniforms.uClock=uClock;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+MOVE).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=chunkAt(transformed);');
  };
  depth.customProgramCacheKey=()=>'chunk-depth';
  const hash=(a,b,c,k)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,2147483647)^Math.imul(k+1,2246822519);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};

  /**
   * pieces: loose pieces (world/destruction lift). materialFor(name) -> the drawn material.
   * move(x,y,z,rand) -> {vx,vy,vz,delay,spin,floor} for a chunk whose middle is there.
   */
  function add(pieces,materialFor,move,{cell=1.8,limit=9000,parent=group,castShadow=true,core=null}={}) {
    const chunks=new Map(),meshes=[];
    let settle=0;
    const chunkOf=(x,y,z)=>{
      const i=Math.floor(x/cell),j=Math.floor(y/cell),k=Math.floor(z/cell),key=`${i},${j},${k}`;
      let c=chunks.get(key);
      if (!c) {
        const r=n=>hash(i,j,k,n),px=(i+.35+.3*r(0))*cell,py=(j+.35+.3*r(1))*cell,pz=(k+.35+.3*r(2))*cell,m=move(px,py,pz,r),s=m.spin ?? 2;
        c={px,py,pz,m,tx:(r(3)-.5)*2*s,ty:(r(4)-.5)*s,tz:(r(5)-.5)*2*s};
        chunks.set(key,c);
        settle=Math.max(settle,(m.delay ?? 0)+2+Math.sqrt(Math.max(0,py-m.floor))*.6);
      }
      return c;
    };
    const total=pieces.reduce((s,p)=>s+p.count/3,0),solid=core?{P:[],N:[],C:[],of:[]}:null;
    for (const raw of pieces) {
      const base=materialFor(raw.material);
      if (!base || !raw.count) continue;
      const piece=subdivide(raw,cell*.8,Math.round(limit*Math.max(.08,raw.count/3/total))),n=piece.count,S=piece.stride,g=new THREE.BufferGeometry();
      let at=0;
      for (const a of piece.layout) {
        const out=new a.type(n*a.size);
        for (let v=0;v<n;v++) for (let k=0;k<a.size;k++) {const q=piece.data[v*S+at+k];out[v*a.size+k]=out instanceof Float32Array?q:Math.round(q);}
        g.setAttribute(a.name,new THREE.BufferAttribute(out,a.size,a.normalized));
        at+=a.size;
      }
      const owner=new Array(n/3),pivot=new Float32Array(n*3),moves=new Float32Array(n*4),turn=new Float32Array(n*4),box=new THREE.Box3(),p=new THREE.Vector3();
      for (let t=0;t<n;t+=3) {
        const v=k=>(t+k)*S,x=(piece.data[v(0)]+piece.data[v(1)]+piece.data[v(2)])/3,y=(piece.data[v(0)+1]+piece.data[v(1)+1]+piece.data[v(2)+1])/3,z=(piece.data[v(0)+2]+piece.data[v(1)+2]+piece.data[v(2)+2])/3,c=chunkOf(x,y,z);
        box.expandByPoint(p.set(x,y,z));box.expandByPoint(p.set(x+c.m.vx*2,c.m.floor,z+c.m.vz*2));
        owner[t/3]=c;
        for (let k=0;k<3;k++) {
          pivot.set([c.px,c.py,c.pz],(t+k)*3);
          moves.set([c.m.vx,c.m.vy,c.m.vz,uClock.value+(c.m.delay ?? 0)],(t+k)*4);
          turn.set([c.tx,c.ty,c.tz,c.m.floor],(t+k)*4);
        }
      }
      if (solid && /Wall|Roof|Facade|slab/i.test(raw.material)) thicken(piece,owner,core,solid);
      g.setAttribute('aPivot',new THREE.BufferAttribute(pivot,3));g.setAttribute('aMove',new THREE.BufferAttribute(moves,4));g.setAttribute('aTurn',new THREE.BufferAttribute(turn,4));
      g.boundingBox=box.expandByScalar(6);g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
      const mesh=new THREE.Mesh(g,variant(base));
      Object.assign(mesh,{castShadow:castShadow && !/Detail|Opening|Sign|Glass|fabric/i.test(raw.material),receiveShadow:true,matrixAutoUpdate:false,name:'pieces '+raw.material});
      mesh.customDepthMaterial=depth;
      parent.add(mesh);meshes.push(mesh);
    }
    if (solid?.of.length) {
      const g=new THREE.BufferGeometry(),n=solid.of.length,pivot=new Float32Array(n*3),moves=new Float32Array(n*4),turn=new Float32Array(n*4);
      solid.of.forEach((c,v)=>{pivot.set([c.px,c.py,c.pz],v*3);moves.set([c.m.vx,c.m.vy,c.m.vz,uClock.value+(c.m.delay ?? 0)],v*4);turn.set([c.tx,c.ty,c.tz,c.m.floor],v*4);});
      for (const [name,array,size] of [['position',new Float32Array(solid.P),3],['normal',new Float32Array(solid.N),3],['color',new Float32Array(solid.C),3],['aPivot',pivot,3],['aMove',moves,4],['aTurn',turn,4]]) g.setAttribute(name,new THREE.BufferAttribute(array,size));
      g.boundingBox=meshes[0]?.geometry.boundingBox.clone();g.boundingSphere=meshes[0]?.geometry.boundingSphere.clone();
      const mesh=new THREE.Mesh(g,variant(core.material));
      Object.assign(mesh,{receiveShadow:true,matrixAutoUpdate:false,name:'pieces core'});
      parent.add(mesh);meshes.push(mesh);
    }
    const handle={meshes,chunks:chunks.size,until:uClock.value+settle+1.5,done:false,remove() {for (const m of meshes) {m.parent?.remove(m);m.geometry.dispose();}live.delete(handle);}};
    live.add(handle);
    onDirty();
    return handle;
  }
  /** A back face and the broken sides of every chunk: plates, not paper. */
  function thicken(piece,owner,{colours,thickness},out) {
    const S=piece.stride,D=piece.data,edges=new Map(),q=v=>`${Math.round(D[v]*40)},${Math.round(D[v+1]*40)},${Math.round(D[v+2]*40)}`;
    for (let t=0;t<piece.count;t+=3) for (let k=0;k<3;k++) {
      const a=q((t+k)*S),b=q((t+(k+1)%3)*S),key=a<b?a+'|'+b:b+'|'+a,list=edges.get(key);
      if (list) list.push(owner[t/3]); else edges.set(key,[owner[t/3]]);
    }
    const put=(x,y,z,nx,ny,nz,c,o)=>{out.P.push(x,y,z);out.N.push(nx,ny,nz);out.C.push(c[0],c[1],c[2]);out.of.push(o);};
    for (let t=0;t<piece.count;t+=3) {
      const v=k=>(t+k)*S,A=v(0),B=v(1),E=v(2),ux=D[B]-D[A],uy=D[B+1]-D[A+1],uz=D[B+2]-D[A+2],wx=D[E]-D[A],wy=D[E+1]-D[A+1],wz=D[E+2]-D[A+2];
      let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;
      const l=Math.hypot(nx,ny,nz);
      if (l<1e-6) continue;
      nx/=l;ny/=l;nz/=l;
      const o=owner[t/3],h=thickness,shade=.75+.5*(((t*7919)%97)/97),inner=colours[1].map(c=>c*shade),rim=colours[0].map(c=>c*shade);
      for (const k of [A,E,B]) put(D[k]-nx*h,D[k+1]-ny*h,D[k+2]-nz*h,-nx,-ny,-nz,inner,o);
      for (const [a,b] of [[A,B],[B,E],[E,A]]) {
        const qa=q(a),qb=q(b),near=edges.get(qa<qb?qa+'|'+qb:qb+'|'+qa);
        if (near.length>1 && near.every(c=>c===o)) continue;
        let sx=(D[b+1]-D[a+1])*nz-(D[b+2]-D[a+2])*ny,sy=(D[b+2]-D[a+2])*nx-(D[b]-D[a])*nz,sz=(D[b]-D[a])*ny-(D[b+1]-D[a+1])*nx;
        const m=Math.hypot(sx,sy,sz) || 1;
        sx/=m;sy/=m;sz/=m;
        const P=[[a,0],[a,h],[b,h],[a,0],[b,h],[b,0]];
        for (const [k,d] of P) put(D[k]-nx*d,D[k+1]-ny*d,D[k+2]-nz*d,sx,sy,sz,rim,o);
      }
    }
  }
  /** Compile the moving versions of these materials before they are needed. */
  let warmed=null;
  function warm(bases) {
    if (warmed) return warmed;
    const temp=new THREE.Group();
    for (const base of bases) {
      if (!base?.isMaterial || Array.isArray(base)) continue;
      const g=new THREE.BufferGeometry();
      for (const [name,size] of [['position',3],['normal',3],['uv',2],['color',3],['aPivot',3],['aMove',4],['aTurn',4]]) g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(9*size/size*size),size));
      const mesh=new THREE.Mesh(g,variant(base));
      mesh.receiveShadow=true;mesh.frustumCulled=false;
      temp.add(mesh);
    }
    warmed=renderer?.compileAsync?renderer.compileAsync(temp,camera,scene).catch(()=>{}):Promise.resolve();
    return warmed.then(()=>{temp.traverse(o=>o.geometry?.dispose());});
  }
  return {
    group,add,warm,variant,
    get clock() {return uClock.value;},
    update(dt) {
      uClock.value+=dt;
      for (const h of live) if (!h.done && uClock.value>h.until) {h.done=true;live.delete(h);onDirty();}
    },
    dispose() {scene.remove(group);group.traverse(o=>o.geometry?.dispose());for (const m of variants.values()) m.dispose();depth.dispose();},
  };
}
