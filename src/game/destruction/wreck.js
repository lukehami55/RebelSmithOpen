// Pieces of the world that fall for good. Where each comes to rest (place, face down or up, how it leans) is worked
// out when it breaks loose, on the heap as it lies by then; the vertex shader only carries it there. So nothing
// jitters, nothing is bent or stretched, and a fallen house costs the frame no more than it did standing.
import * as THREE from 'three';
import {fixedGeometry} from './fixed-geometry.js';
import {CORE,loosePiece} from './stuff.js';

// A piece occupies four texels on one page. Keep the first page warm and add pages on demand.
const COLS=256,ROWS=256,EACH=4,PER=COLS/EACH;
const MOVE=/* glsl */`
attribute float aPiece;uniform float uClock;uniform highp sampler2D uPieces;
vec4 pieceData(int k) {int i=int(aPiece+.5);return texelFetch(uPieces,ivec2((i%${PER})*${EACH}+k,i/${PER}),0);}
vec4 pieceAxis(vec3 a,float t) {float s=sin(t*.5);return vec4(a*s,cos(t*.5));}
vec4 pieceMul(vec4 a,vec4 b) {return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec3 pieceTurn(vec4 q,vec3 v) {return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
varying vec3 vPieceAt;varying float vPieceDust;vec4 pieceQ;vec3 piecePivot,pieceAt;bool pieceOn;
void piecePose() {
  vec4 a=pieceData(0),b=pieceData(1),r=pieceData(2),s=pieceData(3);
  float t=uClock-a.w;
  pieceOn=t>0.;piecePivot=a.xyz;pieceAt=a.xyz;pieceQ=vec4(0.,0.,0.,1.);
  if (!pieceOn) return;
  float T=max(b.w,.01),f=min(t,T),u=f/T,over=max(0.,t-T);
  pieceAt=vec3(mix(a.x,b.x,u),a.y+s.w*f-4.905*f*f,mix(a.z,b.z,u));
  if (u>=1.) {float hop=min(.16,T*.12);pieceAt.y=b.y+hop*abs(sin(min(over*(4.2/max(T,.5)+3.),3.1416)))*exp(-over*2.);}
  float turns=length(s.xyz),e=u*u*(3.-2.*u),w=clamp(r.w,-1.,1.),ang=2.*acos(w),sn=sqrt(max(1e-6,1.-w*w));
  pieceQ=pieceAxis(r.xyz/sn,ang*e);
  if (turns>.01) pieceQ=pieceMul(pieceAxis(s.xyz/turns,6.2832*floor(turns+.5)*u),pieceQ);
}
`;
const GRIME=/* glsl */`
varying vec3 vPieceAt;varying float vPieceDust;uniform sampler2D uDustMap;uniform float uGrime;
`;
const DIRTY=/* glsl */`
if (vPieceDust>0.) {float dust=vPieceDust*uGrime; // plaster dust in drifts, soil and scuffs: two looks at one noise
  vec4 g1=texture2D(uDustMap,vPieceAt.xz*.31+vPieceAt.y*.37),g2=texture2D(uDustMap,vPieceAt.zy*1.45+vPieceAt.x*1.17);
  diffuseColor.rgb*=mix(1.,.3+.75*g2.r+.9*(g2.g-.5)+.3*(g1.g-.5),dust);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.155,.135)*(.45+1.*g2.g),dust*smoothstep(.4,.66,g1.r*.6+g2.r*.4)*.85);
}
#include <alphatest_fragment>`;
const START='\npiecePose();\n',PLACE='\nvPieceDust=pieceOn?1.:0.;{vec4 e=pieceData(1),q=pieceData(2);vPieceAt=pieceTurn(q,transformed-piecePivot)+e.xyz;}\nif (pieceOn) transformed=pieceTurn(pieceQ,transformed-piecePivot)+pieceAt;\n';

// The looks' own: a resting piece (uStill) is drawn where its geometry already lies, dust all over, as before.
const LOOK_START='\nif (uStill<.5) piecePose();else pieceOn=false;\n',LOOK_PLACE='\nif (uStill>.5) {vPieceAt=transformed;vPieceDust=1.;}\nelse {'+PLACE+'}\n';

export function createWreck(scene,{renderer,camera,heap,noise=null,onDirty=()=>{}}) {
  const uDustMap=noise ?? {value:null},stills=new Map();
  const uClock={value:0},group=new THREE.Group(),handles=new Set(),baking=[],pages=new Set();
  let job=null,broad=Infinity; // broad: pieces longer than twice this lie all but flat (a game may ask; none does by default)
  group.name='Fallen pieces';group.matrixAutoUpdate=false;
  scene.add(group);

  // Each page has its own uniforms for both colour and shadow passes, sharing the warmed programs.
  function pageFor(rows) {
    const data=new Float32Array(COLS*rows*4),texture=new THREE.DataTexture(data,COLS,rows,THREE.RGBAFormat,THREE.FloatType),uPieces={value:texture};
    texture.needsUpdate=true;
    const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
    depth.onBeforeCompile=s=>{
      s.uniforms.uClock=uClock;s.uniforms.uPieces=uPieces;
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+MOVE).replace('void main() {','void main() {'+START).replace('#include <begin_vertex>','#include <begin_vertex>'+PLACE);
    };
    depth.customProgramCacheKey=()=>'piece-depth';
    const page={data,texture,uPieces,depth,variants:new Map(),free:[{start:0,count:rows*PER}],users:0};
    pages.add(page);
    return page;
  }
  const first=pageFor(ROWS);
  function disposePage(page) {
    pages.delete(page);
    for (const m of page.variants.values()) m.dispose();
    page.depth.dispose();page.texture.dispose();
  }
  function reserve(count) {
    for (const page of pages) for (const f of page.free) if (f.count>=count) {
      const at=f.start;
      f.start+=count;f.count-=count;page.users++;
      return {page,at};
    }
    // A single building may exceed a whole page. Round up to rows, leaving room for smaller hits.
    pageFor(Math.max(32,Math.ceil(count/PER)));
    return reserve(count);
  }
  function release(handle) {
    const {page,at:start,count}=handle;
    handle.page=null;
    if (--page.users===0 && page!==first) return disposePage(page);
    const free=page.free;
    free.push({start,count});
    free.sort((p,q)=>p.start-q.start);
    for (let i=free.length-1;i>0;i--) if (free[i-1].start+free[i-1].count===free[i].start) {
      free[i-1].count+=free[i].count;free.splice(i,1);
    }
  }

  // Moving and resting pieces share one program (one link before play, not two): uStill skips the pose and lays the dust where the piece lies.
  // grime: how much of the building's dust lies on them (a material's userData.grime, 1 for what came out of a building).
  const lookOf=(still,uPieces,grime)=>(shader,r)=>{
    shader.uniforms.uGrime={value:grime};
    shader.uniforms.uClock=uClock;shader.uniforms.uPieces=uPieces;shader.uniforms.uDustMap=uDustMap;shader.uniforms.uStill={value:still};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+GRIME).replace('#include <alphatest_fragment>',DIRTY).replace('totalEmissiveRadiance+=gEmissive;','totalEmissiveRadiance+=gEmissive*mix(.6,.03,uNight);');
    // The pose is wanted by whichever comes first, the normal or the position.
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+MOVE+'uniform float uStill;').replace('void main() {','void main() {'+LOOK_START)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif (pieceOn) objectNormal=pieceTurn(pieceQ,objectNormal);')
      .replace('#include <begin_vertex>','#include <begin_vertex>'+LOOK_PLACE);
  };
  function look(base,still,page=first) {
    const held=still?stills:page.variants;
    if (held.has(base)) return held.get(base);
    const m=base.clone(),key=base.customProgramCacheKey.bind(base),own=lookOf(still?1:0,page.uPieces,base.userData.grime ?? 1);
    m.onBeforeCompile=(shader,r)=>{base.onBeforeCompile?.(shader,r);own(shader,r);};
    m.customProgramCacheKey=()=>key()+'|pieces';
    m.side=THREE.DoubleSide;m.polygonOffset=false;
    held.set(base,m);
    return m;
  }
  const variant=(base,page)=>look(base,false,page);
  /** The same look for pieces that will not move again: no lookups in the vertex stage. */
  const still=base=>look(base,true);
  const V=new THREE.Vector3();
  /** Write the place of rest into the geometry itself, a slice a frame, then draw it as any other mesh. */
  function* bake(handle) {
    const turned=[],{data}=handle.page;
    let work=0;
    for (const mesh of handle.meshes) {
      yield;
      const g=mesh.geometry,p=g.attributes.position.array.slice(),n=g.attributes.normal.array.slice(),id=g.attributes.aPiece.array;
      for (let v=0;v<id.length;v++) {
        if (++work%4000===0) yield;
        const o=id[v]*EACH*4;
        Q.set(data[o+8],data[o+9],data[o+10],data[o+11]);
        V.set(p[v*3]-data[o],p[v*3+1]-data[o+1],p[v*3+2]-data[o+2]).applyQuaternion(Q);
        p[v*3]=V.x+data[o+4];p[v*3+1]=V.y+data[o+5];p[v*3+2]=V.z+data[o+6];
        V.set(n[v*3],n[v*3+1],n[v*3+2]).applyQuaternion(Q);
        n[v*3]=V.x;n[v*3+1]=V.y;n[v*3+2]=V.z;
      }
      turned.push([mesh,p,n]);
    }
    for (const [mesh,p,n] of turned) {
      yield;
      if (handle.gone) return;
      const g=new THREE.BufferGeometry(),old=mesh.geometry;
      for (const [name,at] of Object.entries(old.attributes)) if (name!=='aPiece') g.setAttribute(name,name==='position'?new THREE.BufferAttribute(p,3):name==='normal'?new THREE.BufferAttribute(n,3,at.normalized):at.clone());
      if (old.index) g.setIndex(old.index.clone());
      fixedGeometry(g);
      mesh.geometry=g;old.dispose();
      mesh.material=still(mesh.userData.base);mesh.customDepthMaterial=undefined;
    }
    release(handle);handle.baked=true;
  }

  // --- coming to rest --------------------------------------------------------------
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M0=new THREE.Matrix4(),M1=new THREE.Matrix4(),Q=new THREE.Quaternion(),N=new THREE.Vector3(),E=new THREE.Vector3();
  /**
   * A cluster's way down. go: {x,z where it is thrown to, start, vy, spin, lean 0..1, sink}. Writes its texels.
   */
  function plan(data,i,c,go,ground,random,record) {
    if (go.stay) { // it was not moved: it stands where it stood (what a burst leaves, burst.js)
      data.set([c.c[0],c.c[1],c.c[2],go.start, c.c[0],c.c[1],c.c[2],0, 0,0,0,1, 0,0,0,0],i*EACH*4);
      return 0;
    }
    const [hl,hw,ht]=c.half,floor=go.floor ?? -Infinity,h=floor>-Infinity?(x,z)=>Math.max(ground(x,z),floor):ground;
    let [x,z]=heap.roll(go.x,go.z,h);
    const gy=h(x,z),d=heap.depth(x,z),n=heap.normal(x,z,h);
    N.set(n[0],n[1],n[2]);
    // Mostly flat on what lies there; some prop up, short stout things less.
    const slim=ht/Math.max(hl,.01)<.22,k=random(),deg=!slim?random()*9:k<.5?2+random()*10:k<.84?10+random()*20:28+random()*30*(go.lean ?? 1),tilt=Math.min(deg,Math.max(hl,hw)>broad?8:90)*Math.PI/180*(d>.15 || k<.5?1:.35),az=random()*6.2832;
    E.set(Math.cos(az),0,Math.sin(az));
    N.applyQuaternion(Q.setFromAxisAngle(E,tilt)).normalize();
    // A broad one is not stood up by the slope of the heap it lands on either: 12 degrees from level at most.
    if (Math.max(hl,hw)>broad && N.y<.978) {const s=.2079/Math.max(1e-6,Math.hypot(N.x,N.z));N.set(N.x*s,.978,N.z*s);}
    // Long way round: near where it pointed, turned a little.
    X.fromArray(c.axes[0]);Y.fromArray(c.axes[2]);
    const flip=Y.dot(N)<0?-1:1;
    Y.multiplyScalar(random()<.22?-flip:flip);
    Z.crossVectors(X,Y);
    M0.makeBasis(X,Y,Z);
    if (Math.abs(X.y)>.75) X.set(go.x-c.c[0]+random()-.5,0,go.z-c.c[2]+random()-.5);
    X.applyAxisAngle(E.set(0,1,0),(random()-.5)*1.6);
    X.addScaledVector(N,-X.dot(N)).normalize();
    if (!X.lengthSq()) X.set(1,0,0).addScaledVector(N,-N.x).normalize();
    Z.crossVectors(X,N);
    M1.makeBasis(X,N,Z);
    Q.setFromRotationMatrix(M1.multiply(M0.transpose()));
    if (Q.w<0) Q.set(-Q.x,-Q.y,-Q.z,-Q.w);
    const stand=hl*Math.abs(X.y)+ht*Math.abs(N.y)+hw*Math.abs(Z.y),y=gy+d+stand*(1-(go.sink ?? .3)*Math.min(1,d*1.6)*(stand>.1?1:.3))+.008;
    // Time of flight: up with vy, down to y.
    const vy=go.vy,drop=c.c[1]-y,T=Math.max(.12,(vy+Math.sqrt(Math.max(.01,vy*vy+19.62*drop)))/9.81),o=i*EACH*4;
    heap.add(x,z,hl*hw*Math.max(ht,.05)*8*(go.bulk ?? .8),null,go.start+T,gy);
    const turns=go.spin>0 && T>.35?Math.round(go.spin*T*random()):0;
    E.set(random()-.5,(random()-.5)*.5,random()-.5).normalize().multiplyScalar(turns);
    data.set([c.c[0],c.c[1],c.c[2],go.start, x,drop>-.3?y:c.c[1],z,T, Q.x,Q.y,Q.z,Q.w, E.x,E.y,E.z,vy],o);
    // A heap higher than where it started: it only slides and lies down.
    if (drop<=-.3) data[o+15]=4.905*T;
    record.end=Math.max(record.end,go.start+T);
    record.box.expandByPoint(E.set(x,drop>-.3?y:c.c[1],z)); // where it comes to rest, as drawn
    return T;
  }

  /**
   * clusters: from panels.js. move(cluster,random) -> go. extra: number of loose pieces of the building's own stuff,
   * scattered from `where(random)` -> [x,y,z]. core: {material, spec: CORE entry} for thickness.
   */
  function add(clusters,options) {const g=addIn(clusters,options);for (;;) {const n=g.next();if (n.done) return n.value;}}
  /** The same a little at a time. Nothing shows before it is complete; its clock starts then. */
  function* addIn(clusters,{materialFor,ruin,ground,move,random,parent=group,core=null,extra=0,where=null,stuff='wood',tones={},castShadow=true,start=0,hold=null}) {
    const dark=255*(tones.dark ?? 1),total=clusters.length+extra,{page,at}=reserve(total),{data,texture,depth}=page,planned=uClock.value;
    const record={end:0,box:new THREE.Box3()},meshes=[],solid={P:[],N:[],C:[],I:[],X:[]},byMaterial=new Map();
    const all=clusters.map(c=>({c,go:null}));
    for (let k=0;k<extra;k++) {
      const p=loosePiece(stuff,random,tones),[x,y,z]=where(random),yaw=random()*6.2832,cs=Math.cos(yaw),sn=Math.sin(yaw);
      all.push({c:{tris:null,loose:p,c:[x,y,z],axes:[[cs,0,sn],[-sn,0,cs],[0,1,0]],half:p.half},go:null});
    }
    // The lowest land first: each lies on those before it.
    all.forEach((o,k)=>{o.k=at+k;o.go=move(o.c,random);o.go.start+=uClock.value+start;});
    all.sort((p,q)=>p.go.start+p.c.c[1]*.05-q.go.start-q.c.c[1]*.05);
    let n=0;
    for (const o of all) {plan(data,o.k,o.c,o.go,ground,random,record);record.box.expandByPoint(E.fromArray(o.c.c));if (++n%40===0) yield;}
    for (const {c,k} of all) {
      if (++n%60===0) yield;
      if (c.loose) {boxes(c,k,solid);continue;}
      if (c.mesh) {placed(c.mesh,k,solid);continue;}
      for (const [piece,tri] of c.tris) {
        const key=piece.material+piece.stride;
        let b=byMaterial.get(key);
        if (!b) byMaterial.set(key,b={piece,list:[],id:[]});
        b.list.push(tri);b.id.push(k);
      }
      if (core && c.face && c.tris.length && /Wall|Roof|Facade/.test(c.tris[0][0].material)) back(c,k,core,solid,random);
    }
    const shape=g=>{g.boundingBox=record.box.clone().expandByScalar(3);g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());};
    for (const {piece,list,id} of byMaterial.values()) {
      yield;
      const base=materialFor(piece.material);
      if (!base?.isMaterial) continue;
      const g=new THREE.BufferGeometry(),n=list.length*3;
      let o=0;
      for (const a of piece.layout) {
        const out=new a.type(n*a.size),whole=!(out instanceof Float32Array),size=a.size;
        let w=0;
        for (const tri of list) for (let v=0;v<3;v++) {const q=tri[v];for (let k=0;k<size;k++) {const x=q[o+k];out[w++]=whole?Math.round(x):x;}}
        yield;
        g.setAttribute(a.name,new THREE.BufferAttribute(out,a.size,a.normalized));
        o+=a.size;
      }
      const ids=new Float32Array(n);
      id.forEach((k,t)=>ids.fill(k,t*3,t*3+3));
      g.setAttribute('aPiece',new THREE.BufferAttribute(ids,1));
      shape(g);
      const mesh=new THREE.Mesh(g,variant(base,page));
      mesh.userData.base=base;
      Object.assign(mesh,{castShadow:castShadow && !/Trim|Detail|Opening|Sign|Glass|fabric/i.test(piece.material),receiveShadow:true,matrixAutoUpdate:false,name:'fallen '+piece.material});
      mesh.customDepthMaterial=depth;
      meshes.push(mesh);
    }
    yield;
    if (solid.I.length) {
      // The backs of a house run to hundreds of thousands of numbers: copied a share a frame (the same values the typed arrays took whole).
      const P=new Float32Array(solid.P.length),N=new Int8Array(solid.N.length),C=new Uint8Array(solid.C.length),I=new Float32Array(solid.I.length),X=solid.I.length>65535?new Uint32Array(solid.X.length):new Uint16Array(solid.X.length);
      for (let i=0;i<P.length;i++) {if (i%120000===119999) yield;P[i]=solid.P[i];}
      for (let i=0;i<N.length;i++) {if (i%120000===119999) yield;N[i]=solid.N[i]*127;}
      for (let i=0;i<C.length;i++) {if (i%120000===119999) yield;const v=solid.C[i]*dark;C[i]=v<0?0:v>255?255:v;}
      yield;
      for (let i=0;i<I.length;i++) I[i]=solid.I[i];
      for (let i=0;i<X.length;i++) {if (i%120000===119999) yield;X[i]=solid.X[i];}
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(P,3));
      g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));
      g.setAttribute('color',new THREE.BufferAttribute(C,3,true));
      g.setAttribute('aPiece',new THREE.BufferAttribute(I,1));
      g.setIndex(new THREE.BufferAttribute(X,1));
      shape(g);
      const mesh=new THREE.Mesh(g,variant(ruin,page));
      mesh.userData.base=ruin;
      Object.assign(mesh,{castShadow,receiveShadow:true,matrixAutoUpdate:false,name:'fallen stuff'});
      mesh.customDepthMaterial=depth;
      meshes.push(mesh);
    }
    while (hold?.()) yield 'wait'; // ready, and standing until whoever asked says now
    const late=uClock.value-planned;
    for (let k=0;k<total;k++) data[(at+k)*EACH*4+3]+=late;
    record.end+=late;
    texture.needsUpdate=true;
    for (const m of meshes) parent.add(m);
    const handle={meshes,count:total,at,page,baked:false,until:record.end+.8,done:false,box:record.box.clone().expandByScalar(3),vertices:meshes.reduce((s,m)=>s+m.geometry.attributes.position.count,0),centre:record.box.getCenter(new THREE.Vector3()),
      remove() {
        if (handle.gone) return;
        for (const m of meshes) {m.parent?.remove(m);m.geometry.dispose();}
        meshes.length=0;
        if (!handle.baked) release(handle);
        handles.delete(handle);handle.gone=true;
      }};
    handles.add(handle);
    onDirty(handle.box);
    return handle;
  }
  /** A piece of a placed thing (breakup.js), stood where its row stands. */
  function placed({q,row,colours},k,o) {
    const [X,Y,Z,yaw,sx,sy,sz]=row,c=Math.cos(yaw),s=Math.sin(yaw),{p,n,count}=q;
    for (let i=0,j=0;i<count;i++,j+=3) {
      const x=p[j]*sx,z=p[j+2]*sz,a=n[j]/(sx || 1),b=n[j+1]/(sy || 1),d=n[j+2]/(sz || 1),l=Math.hypot(a,b,d) || 1;
      o.P.push(X+x*c+z*s,Y+p[j+1]*sy,Z-x*s+z*c);o.N.push((a*c+d*s)/l,b/l,(d*c-a*s)/l);o.C.push(colours[j],colours[j+1],colours[j+2]);
      o.X.push(o.I.length);o.I.push(k);
    }
  }
  function quad(o,a,b,c,d,n,col,k) {
    const i=o.I.length;
    for (const p of [a,b,c,d]) {o.P.push(p[0],p[1],p[2]);o.N.push(n[0],n[1],n[2]);o.C.push(col[0],col[1],col[2]);o.I.push(k);}
    o.X.push(i,i+1,i+2,i,i+2,i+3);
  }
  function box(o,m,u,v,n,hu,hv,hn,col,k) { // six faces of a turned box
    const at=(a,b,c)=>[0,1,2].map(i=>m[i]+u[i]*hu*a+v[i]*hv*b+n[i]*hn*c),neg=q=>q.map(x=>-x),dim=col.map(x=>x*.82);
    quad(o,at(-1,-1,1),at(1,-1,1),at(1,1,1),at(-1,1,1),n,col,k);quad(o,at(1,-1,-1),at(-1,-1,-1),at(-1,1,-1),at(1,1,-1),neg(n),dim,k);
    quad(o,at(-1,1,1),at(1,1,1),at(1,1,-1),at(-1,1,-1),v,col,k);quad(o,at(-1,-1,-1),at(1,-1,-1),at(1,-1,1),at(-1,-1,1),neg(v),dim,k);
    quad(o,at(1,-1,1),at(1,-1,-1),at(1,1,-1),at(1,1,1),u,dim,k);quad(o,at(-1,-1,-1),at(-1,-1,1),at(-1,1,1),at(-1,1,-1),neg(u),col,k);
  }
  function boxes(c,k,o) {
    const [l,w,t]=c.axes;
    for (const [a,b,d,hl,hw,ht,col] of c.loose.boxes) box(o,[0,1,2].map(i=>c.c[i]+l[i]*a+w[i]*b+t[i]*d),l,w,t,hl,hw,ht,col,k);
  }
  /** The back of a panel, its broken edges, and the studs, rafters or bars it was built on. */
  function back(c,k,core,o,random) {
    const n=c.face.n,spec=/Roof/.test(c.tris[0][0].material)?core.roof:core,h=spec.thick,edges=new Map();
    // Corners met to 1/30 m name an edge whichever way round it was drawn: by number about the panel's middle (it is far under 2 km across).
    const ids=new Map(),x0=Math.round(c.c[0]*30),y0=Math.round(c.c[1]*30),z0=Math.round(c.c[2]*30),near=Math.hypot(...c.half)<2000;
    const q=near?v=>{const k=((Math.round(v[0]*30)-x0+65536)*131072+Math.round(v[1]*30)-y0+65536)*131072+Math.round(v[2]*30)-z0+65536;let i=ids.get(k);if (i===undefined) ids.set(k,i=ids.size);return i;}
      :v=>{const k=`${Math.round(v[0]*30)},${Math.round(v[1]*30)},${Math.round(v[2]*30)}`;let i=ids.get(k);if (i===undefined) ids.set(k,i=ids.size);return i;};
    const shade=.8+random()*.35,rim=spec.rim.map(v=>v*shade),inner=spec.back.map(v=>v*shade);
    const off=v=>[v[0]-n[0]*h,v[1]-n[1]*h,v[2]-n[2]*h],flip=[-n[0],-n[1],-n[2]];
    for (const [piece,tri] of c.tris) {
      if (!/Wall|Roof|Facade/.test(piece.material)) continue;
      const [a,b,d]=tri,nx=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),ny=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),nz=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
      if (nx*n[0]+ny*n[1]+nz*n[2]<=0) continue;
      for (const p of [a,d,b]) {const s=off(p);o.P.push(s[0],s[1],s[2]);o.N.push(...flip);o.C.push(...inner);o.X.push(o.I.length);o.I.push(k);}
      const qa=q(a),qb=q(b),qd=q(d);
      for (const [p,r,x,y] of [[a,b,qa,qb],[b,d,qb,qd],[d,a,qd,qa]]) {const key=x<y?x*33554432+y:y*33554432+x;if (edges.has(key)) edges.set(key,null); else edges.set(key,[p,r]);}
    }
    for (const e of edges.values()) {
      if (!e) continue;
      const [p,r]=e,u=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];
      if (u[0]*u[0]+u[1]*u[1]+u[2]*u[2]<.006) continue;
      const s=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]],l=Math.hypot(...s) || 1,tone=.8+random()*.4;
      quad(o,[p[0],p[1],p[2]],off(p),off(r),[r[0],r[1],r[2]],s.map(v=>v/l),rim.map(v=>v*tone),k);
    }
    // The panel's own size, without what is fixed to it.
    const U=c.face.u,V=c.face.v,lim=[Infinity,-Infinity,Infinity,-Infinity];
    for (const [piece,tri] of c.tris) if (/Wall|Roof|Facade/.test(piece.material)) for (const p of tri) {const a=(p[0]-c.c[0])*U[0]+(p[1]-c.c[1])*U[1]+(p[2]-c.c[2])*U[2],b=(p[0]-c.c[0])*V[0]+(p[1]-c.c[1])*V[1]+(p[2]-c.c[2])*V[2];lim[0]=Math.min(lim[0],a);lim[1]=Math.max(lim[1],a);lim[2]=Math.min(lim[2],b);lim[3]=Math.max(lim[3],b);}
    const hu=(lim[1]-lim[0])/2,hv=(lim[3]-lim[2])/2,mu=(lim[0]+lim[1])/2,mv=(lim[2]+lim[3])/2;
    if (spec.ribs && hv>.2) for (let s=-hu+random()*spec.ribs;s<hu;s+=spec.ribs) {
      if (random()<.5) continue;
      const len=hv*(.45+random()*.45),shift=(random()*2-1)*(hv-len)*.9,m=[0,1,2].map(i=>c.c[i]+U[i]*(mu+s)+V[i]*(mv+shift)-n[i]*(h+spec.rib[1]*.5));
      box(o,m,U,V,n,spec.rib[0]/2,len,spec.rib[1]/2,spec.rib[2].map(v=>v*(.75+random()*.4)),k);
    }
    if (spec.bars) for (let j=0;j<3;j++) {
      const s=(random()-.5)*2*hu,side=random()<.5?1:-1,m=[0,1,2].map(i=>c.c[i]+U[i]*(mu+s)+V[i]*(mv+hv*side)-n[i]*h*.5);
      box(o,m,U,V,n,.008,.12+random()*.28,.008,[.2,.1,.065],k);
    }
  }

  /** Stand-ins for every look a fallen piece can have, moving and still, casting and not: compiled before they are needed. */
  function warmers(bases) {
    const out=[],g=new THREE.BufferGeometry();
    for (const [name,size] of [['position',3],['normal',3],['uv',2],['color',3],['aPiece',1]]) g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(9*size),size));
    for (const base of bases) {
      if (!base?.isMaterial) continue;
      for (const [look,cast] of [[variant(base),true],[variant(base),false],[still(base),true]]) {
        const mesh=new THREE.Mesh(g,look);
        Object.assign(mesh,{receiveShadow:true,castShadow:cast,frustumCulled:false});
        if (look!==still(base)) mesh.customDepthMaterial=first.depth;
        out.push(mesh);
      }
    }
    return out;
  }
  // Each kind of thing is warmed once; one that comes later (a place built since) is warmed when it comes (the sandbox asks).
  const warmed=new Set();
  function warm(bases) {
    const fresh=bases.filter(b=>b?.isMaterial && !warmed.has(b));
    for (const b of fresh) warmed.add(b);
    const meshes=warmers(fresh);
    if (!meshes.length) return Promise.resolve();
    const temp=new THREE.Group();temp.add(...meshes);
    const done=renderer?.compileAsync?renderer.compileAsync(temp,camera,scene).catch(()=>{}):Promise.resolve();
    return done.then(()=>{meshes[0].geometry.dispose();});
  }
  return {
    group,add,addIn,warmers,warm,core:CORE,
    /** Half-length in m above which a fallen piece is not propped up on its edge: a slab that size reads as a wall still standing. */
    get broad() {return broad;},set broad(v) {broad=v;},
    get clock() {return uClock.value;},
    get moving() {let n=0;for (const h of handles) if (!h.done) n++;return n;},
    get vertices() {let n=0;for (const h of handles) n+=h.vertices;return n;},
    handles,
    update(dt) {
      uClock.value+=dt;
      heap.update(uClock.value);
      for (const h of handles) if (!h.done && uClock.value>h.until) {h.done=true;onDirty(h.box);baking.push(h);}
      if (baking.length) {
        job??=bake(baking[0]);
        const end=performance.now()+3;
        while (performance.now()<end) if (baking[0].gone || job.next().done) {baking.shift();job=null;break;}
      }
    },
    reset() {
      baking.length=0;job=null;
      for (const h of [...handles]) h.remove();
      // Jobs still being prepared have reserved space but no handle yet.
      for (const page of pages) if (page!==first) disposePage(page);
      first.users=0;first.free=[{start:0,count:ROWS*PER}];uClock.value=0;
    },
    dispose() {
      baking.length=0;job=null;
      for (const h of [...handles]) h.remove();
      scene.remove(group);
      for (const page of pages) disposePage(page);
      for (const m of stills.values()) m.dispose();
    },
  };
}
