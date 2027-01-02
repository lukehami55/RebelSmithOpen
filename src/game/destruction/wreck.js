// Pieces of the world that fall for good. Where each comes to rest (place, face down or up, how it leans) is worked
// out when it breaks loose, on the heap as it lies by then; the vertex shader only carries it there. So nothing
// jitters, nothing is bent or stretched, and a fallen house costs the frame no more than it did standing.
import * as THREE from 'three';
import {fixedGeometry} from './fixed-geometry.js';
import {CORE,loosePiece} from './stuff.js';
import {speck} from '../../render/warm.js';
import {note,noted} from '../../world/undo.js';

// A piece occupies six texels on one page: where it stood and when it sets off, where it lies and how long it flies, how it
// lies, how it turns and rises, its section with how far it slides, and how it strikes. A section (sections.js) takes a place
// among them: its pivot and when it starts, its axis, what draws it, how it is pushed. Keep the first page warm, add more on demand.
export const EACH=6;
/** The numbers of what is made here (createSolid), and of most of what tiles bring. */
export const PLAIN=[['position',3,false,Float32Array],['normal',3,true,Int8Array],['color',3,true,Uint8Array]].map(([name,size,normalized,type])=>({name,size,normalized,type}));
const COLS=384,ROWS=128,PER=COLS/EACH;
// The outer face of a wall, a roof, a pane keeps the look it had while it stood: dust settles on it once it lies (over SETTLE s).
// What was hidden in the wall (backs, broken edges, studs: the ruin's own material) is dusty from the start.
const SETTLE=1.8,dustAt=over=>{const t=Math.min(1,Math.max(0,over/SETTLE));return t*t*(3-2*t);};
const MOVE=/* glsl */`
attribute float aPiece;uniform float uClock;uniform highp sampler2D uPieces;
vec4 pieceData(int i,int k) {return texelFetch(uPieces,ivec2((i%${PER})*${EACH}+k,i/${PER}),0);}
vec4 pieceAxis(vec3 a,float t) {float s=sin(t*.5);return vec4(a*s,cos(t*.5));}
vec4 pieceMul(vec4 a,vec4 b) {return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec3 pieceTurn(vec4 q,vec3 v) {return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
varying vec3 vPieceAt;varying float vPieceDust;vec4 pieceQ;vec3 piecePivot,pieceAt;float pieceDust,pieceWorn;bool pieceOn;
void piecePose() {
  int i=int(aPiece+.5);
  vec4 a=pieceData(i,0),e=pieceData(i,4);
  float t=uClock-a.w,since=t;
  piecePivot=a.xyz;pieceAt=a.xyz;pieceQ=vec4(0.,0.,0.,1.);pieceOn=t>0.;pieceWorn=e.w<0.?1.:0.;pieceDust=floor(abs(e.w))/16.; // it had fallen once, lay there and had gathered so much dust
  if (e.x>=0.) { // still part of a wall, a roof, a floor: carried by it until it breaks off
    int j=int(e.x+.5);
    vec4 p=pieceData(j,0),x=pieceData(j,1),g=pieceData(j,2),w=pieceData(j,3);
    float s=min(uClock,a.w)-p.w;
    since=uClock-p.w;
    if (s>0.) {
      pieceOn=true;
      float m=min(s,w.y); // it turns faster only until it hangs free
      pieceQ=pieceAxis(x.xyz,g.w*(cosh(x.w*m)-1.)+w.x/x.w*sinh(x.w*m)+(s-m)*(g.w*x.w*sinh(x.w*m)+w.x*cosh(x.w*m)));
      pieceAt=p.xyz+pieceTurn(pieceQ,a.xyz-p.xyz)+g.xyz*s*s*.5;
    }
  }
  if (!pieceOn) return;
  pieceWorn=max(pieceWorn,smoothstep(0.,.7,since));
  if (t<=0.) return;
  vec4 b=pieceData(i,1),r=pieceData(i,2),s=pieceData(i,3),h=pieceData(i,5);
  // Through the air at an even speed and an even turn; an edge strikes first, it claps down over that edge and rubs to a stop.
  float T=max(b.w,.01),u=min(t,T)/T,f=u*T,over=max(0.,t-T),rub=fract(abs(e.w)),fall=max(.08,sqrt(abs(h.y)*h.z*.3)),k=over/fall,slid=1.-min(1.,over/max(rub,.01));
  pieceDust=max(pieceDust,smoothstep(0.,${SETTLE.toFixed(1)},over));
  float flop=h.y*(k<1.?1.-k*k:k<1.7?.5*(k-1.)*(1.7-k):0.),turns=length(s.xyz);
  vec3 axis=vec3(cos(h.x),0.,sin(h.x)),land=vec3(b.x-e.y,b.y+h.z*sin(abs(h.y))+h.w,b.z-e.z);
  vec4 hit=pieceMul(pieceAxis(axis,h.y),r);
  if (u<1.) {
    vec4 d=pieceMul(hit,vec4(-pieceQ.xyz,pieceQ.w));
    if (d.w<0.) d=-d;
    float sn=length(d.xyz);
    if (sn>1e-4) pieceQ=pieceMul(pieceAxis(d.xyz/sn,2.*atan(sn,d.w)*u),pieceQ);
    if (turns>.01) pieceQ=pieceMul(pieceAxis(s.xyz/turns,6.2832*floor(turns+.5)*u),pieceQ);
    pieceAt=vec3(mix(pieceAt.x,land.x,u),pieceAt.y+s.w*f-4.905*f*f,mix(pieceAt.z,land.z,u));
  } else {
    pieceQ=pieceMul(pieceAxis(axis,flop),r);
    pieceAt=b.xyz+vec3(-e.y,h.w,-e.z)*slid*slid;
    pieceAt.y+=h.z*sin(abs(flop));
  }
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
const START='\npiecePose();\n',PLACE='\nvPieceDust=pieceDust;{int i=int(aPiece+.5);vec4 e=pieceData(i,1),q=pieceData(i,2);vPieceAt=pieceTurn(q,transformed-piecePivot)+e.xyz;}\nif (pieceOn) transformed=pieceTurn(pieceQ,transformed-piecePivot)+pieceAt;\n';

// The looks' own: a resting piece (uStill) is drawn where its geometry already lies, dust all over, as before.
const LOOK_START='\nif (uStill<.5) piecePose();else pieceOn=false;\n',LOOK_PLACE='\nif (uStill>.5) {vPieceAt=transformed;vPieceDust=1.;}\nelse {'+PLACE+'if (uInner>.5) vPieceDust=pieceWorn;}\n';

const clampTo=(v,m)=>v<-m?-m:v>m?m:v;
/** What pieces are made of, straight into typed arrays that grow: a house runs to fifty thousand corners. */
function createSolid() {
  const o={n:0,x:0,P:new Float32Array(30000),N:new Int8Array(30000),C:new Float32Array(30000),I:new Float32Array(10000),X:new Uint32Array(20000)};
  const more=(a,n)=>{const b=new a.constructor(Math.max(n,a.length*2));b.set(a);return b;};
  o.room=(n,x)=>{const v=o.n+n;if (v>o.I.length) {o.P=more(o.P,v*3);o.N=more(o.N,v*3);o.C=more(o.C,v*3);o.I=more(o.I,v);}if (o.x+x>o.X.length) o.X=more(o.X,o.x+x);};
  o.put=(x,y,z,nx,ny,nz,r,g,b,k)=>{const i=o.n++,j=i*3;o.P[j]=x;o.P[j+1]=y;o.P[j+2]=z;o.N[j]=nx*127;o.N[j+1]=ny*127;o.N[j+2]=nz*127;o.C[j]=r;o.C[j+1]=g;o.C[j+2]=b;o.I[i]=k;return i;};
  return o;
}

/** The plainest look of a piece: its shape and its colours, without what its own material makes of them. Shares the shape's numbers. */
export function simple(g,tint=new THREE.Color(1,1,1)) {
  const out=new THREE.BufferGeometry(),own=g.attributes.color,n=g.attributes.position.count;
  for (const k of ['position','normal','aPiece']) if (g.attributes[k]) out.setAttribute(k,g.attributes[k]);
  if (own?.itemSize===3) out.setAttribute('color',own);
  else {
    const c=new Uint8Array(n*3),t=tint.toArray().map(v=>Math.round(Math.min(1,v)*(own?255:150)));
    for (let i=0;i<n;i++) for (let k=0;k<3;k++) c[i*3+k]=own?own.array[i*own.itemSize+k]*(own.normalized?1:255):t[k];
    out.setAttribute('color',new THREE.BufferAttribute(c,3,true));
  }
  out.boundingBox=g.boundingBox;out.boundingSphere=g.boundingSphere;
  return out;
}
/** isReady(mesh): is its program linked (render/prepare.js)? ask([meshes]): they are wanted now. Without these every look is linked before play. */
export function createWreck(scene,{renderer,camera,heap,noise=null,onDirty=()=>{},isReady=null,ask=()=>{}}) {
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
  const lookOf=(still,uPieces,grime,inner)=>(shader,r)=>{
    shader.uniforms.uInner={value:inner};
    shader.uniforms.uGrime={value:grime};
    shader.uniforms.uClock=uClock;shader.uniforms.uPieces=uPieces;shader.uniforms.uDustMap=uDustMap;shader.uniforms.uStill={value:still};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+GRIME).replace('#include <alphatest_fragment>',DIRTY).replace('totalEmissiveRadiance+=gEmissive;','totalEmissiveRadiance+=gEmissive*mix(.6,.03,uNight);');
    // The pose is wanted by whichever comes first, the normal or the position.
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+MOVE+'uniform float uStill,uInner;').replace('void main() {','void main() {'+LOOK_START)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif (pieceOn) objectNormal=pieceTurn(pieceQ,objectNormal);')
      .replace('#include <begin_vertex>','#include <begin_vertex>'+LOOK_PLACE);
  };
  function look(base,still,page=first) {
    const held=still?stills:page.variants;
    if (held.has(base)) return held.get(base);
    const m=base.clone(),key=base.customProgramCacheKey.bind(base),own=lookOf(still?1:0,page.uPieces,base.userData.grime ?? 1,base.userData.inner?1:0);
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
   * A cluster's way down. go: {x,z where it is thrown to, start, vy, spin, lean 0..1, sink}; one that breaks off a section adds
   * {sec its place on the page, from [x,y,z,vx,vy,vz], axis and turn of the section there}. Writes its texels.
   */
  function plan(data,i,c,go,ground,random,record) {
    const o=i*EACH*4;
    if (go.stay) { // it was not moved: it stands where it stood (what a burst leaves, burst.js)
      data.set([c.c[0],c.c[1],c.c[2],go.start, c.c[0],c.c[1],c.c[2],0, 0,0,0,1, 0,0,0,0, -1,0,0,0, 0,0,0,0],o);
      return 0;
    }
    const [hl,hw,ht]=c.half,floor=go.floor ?? -Infinity,h=floor>-Infinity?(x,z)=>Math.max(ground(x,z),floor):ground,from=go.from ?? c.c,held=Boolean(go.from);
    let [x,z]=heap.roll(go.x,go.z,h);
    const gy=h(x,z),d=heap.depth(x,z),n=heap.normal(x,z,h);
    N.set(n[0],n[1],n[2]);
    // Mostly flat on what lies there; some prop up, short stout things less.
    const slim=ht/Math.max(hl,.01)<.22,k=random(),deg=!slim?random()*9:k<.5?2+random()*10:k<.84?10+random()*20:28+random()*30*(go.lean ?? 1),tilt=Math.min(deg,Math.max(hl,hw)>broad?8:90)*Math.PI/180*(d>.15 || k<.5?1:.35),az=random()*6.2832;
    E.set(Math.cos(az),0,Math.sin(az));
    N.applyQuaternion(Q.setFromAxisAngle(E,tilt)).normalize();
    // A broad one is not stood up by the slope of the heap it lands on either: 12 degrees from level at most.
    if (Math.max(hl,hw)>broad && N.y<.978) {const s=.2079/Math.max(1e-6,Math.hypot(N.x,N.z));N.set(N.x*s,.978,N.z*s);}
    // Long way round: near where it pointed when it came loose, turned a little.
    X.fromArray(c.axes[0]);Y.fromArray(c.axes[2]);
    if (held) {Q.setFromAxisAngle(E.fromArray(go.axis),go.turn);X.applyQuaternion(Q);Y.applyQuaternion(Q);}
    const side=(Y.dot(N)<0?-1:1)*(random()<(held?.05:.22)?-1:1);
    // Square first: the ways of a thing drawn wider than it is deep are not, and what is turned by them comes out stretched.
    V.fromArray(c.axes[0]).normalize();Y.fromArray(c.axes[2]).multiplyScalar(side);Y.addScaledVector(V,-Y.dot(V)).normalize();
    if (!Y.lengthSq()) Y.set(-V.y,V.x,0).normalize();
    M0.makeBasis(V,Y,Z.crossVectors(V,Y));
    if (Math.abs(X.y)>.75) X.set(go.x-c.c[0]+random()-.5,0,go.z-c.c[2]+random()-.5);
    X.applyAxisAngle(E.set(0,1,0),(random()-.5)*(held?.5:1.6));
    X.addScaledVector(N,-X.dot(N)).normalize();
    if (!X.lengthSq()) X.set(1,0,0).addScaledVector(N,-N.x).normalize();
    Z.crossVectors(X,N);
    M1.makeBasis(X,N,Z);
    Q.setFromRotationMatrix(M1.multiply(M0.transpose()));
    if (Q.w<0) Q.set(-Q.x,-Q.y,-Q.z,-Q.w);
    const stand=hl*Math.abs(X.y)+ht*Math.abs(N.y)+hw*Math.abs(Z.y),y=gy+d+stand*(1-(go.sink ?? .3)*Math.min(1,d*1.6)*(stand>.1?1:.3))+.008;
    // Time of flight: up with vy, down to where an edge of it strikes; it rubs on from there as far as its speed and the roughness take it.
    const vy=go.vy,small=Math.hypot(hl,hw),low=from[1]-y<=-.3,lever=Math.min(hw,hl)*.9+ht*.5,fly=drop=>Math.max(.12,(vy+Math.sqrt(Math.max(.01,vy*vy+19.62*drop)))/9.81);
    let flop=low || small<.12?0:(random()<.5?-1:1)*(held?.05+.2*random():.12+.42*random())*Math.min(1,.5+small),drop=from[1]-y;
    if (vy*vy+19.62*(drop-lever*Math.sin(Math.abs(flop)))<0) flop=0;
    drop-=lever*Math.sin(Math.abs(flop));
    const far=Math.hypot(x-from[0],z-from[2]),pace=far/fly(drop);
    let rub=Math.min(1.1,far*.4,pace*pace/15);
    if (rub<.08) rub=0;
    const sx=rub?(x-from[0])/far*rub:0,sz=rub?(z-from[2])/far*rub:0,step=rub && !low?clampTo(h(x-sx,z-sz)+heap.depth(x-sx,z-sz)-gy-d,.5):0,T=fly(drop-step);
    heap.add(x,z,hl*hw*Math.max(ht,.05)*8*(go.bulk ?? .8),null,go.start+T,gy);
    const turns=go.spin>0 && T>.35?Math.round(go.spin*T*random()):0,speed=Math.max(.6,(far-rub)/T),slide=rub?Math.min(.7,2*rub/speed):.01;
    E.set(random()-.5,(random()-.5)*.5,random()-.5).normalize().multiplyScalar(turns);
    // A heap higher than where it started: it only slides and lies down.
    const ry=low?from[1]:y;
    data.set([c.c[0],c.c[1],c.c[2],go.start, x,ry,z,T, Q.x,Q.y,Q.z,Q.w, E.x,E.y,E.z,(4.905*T*T-(low?0:drop-step))/T, go.sec ?? -1,sx,sz,go.again===undefined?slide:-slide-Math.floor(go.again*16), random()*6.2832,flop,lever,step],o);
    record.end=Math.max(record.end,go.start+T+Math.max(slide,Math.sqrt(Math.abs(flop)*lever*.3)*1.7));
    record.box.expandByPoint(E.set(x,ry,z)); // where it comes to rest, as drawn
    if (held) record.box.expandByPoint(E.fromArray(from));
    if (floor>ground(x,z)+.6) record.aloft.push({i,axes:c.axes,half:c.half,bulk:go.bulk ?? .8});
    return T;
  }
  /**
   * clusters: from panels.js. move(cluster,random) -> go. extra: number of loose pieces of the building's own stuff,
   * scattered from `where(random)` -> [x,y,z]. core: {material, spec: CORE entry} for thickness.
   */
  function add(clusters,options) {const g=addIn(clusters,options);for (;;) {const n=g.next();if (n.done) return n.value;}}
  /** The same a little at a time. Nothing shows before it is complete; its clock starts then. */
  function* addIn(clusters,{materialFor,ruin,ground,move,random,parent=group,core=null,extra=0,where=null,stuff='wood',tones={},castShadow=true,start=0,hold=null,sections=[],owner=null}) {
    const dark=255*(tones.dark ?? 1),count=clusters.length+extra,total=count+sections.length,{page,at}=reserve(total),{data,texture,depth}=page,planned=uClock.value;
    const record={end:0,box:new THREE.Box3(),aloft:[]},meshes=[],solid=createSolid(),byMaterial=new Map();
    const all=clusters.map(c=>({c,go:null}));
    for (let k=0;k<extra;k++) {
      const p=loosePiece(stuff,random,tones),[x,y,z]=where(random),yaw=random()*6.2832,cs=Math.cos(yaw),sn=Math.sin(yaw);
      all.push({c:{tris:null,loose:p,c:[x,y,z],axes:[[cs,0,sn],[-sn,0,cs],[0,1,0]],half:p.half},go:null});
    }
    // The lowest land first: each lies on those before it.
    for (let k=0;k<all.length;k++) {
      if (k%50===49) yield;
      const o=all[k],g=o.go=move(o.c,random);
      o.k=at+k;g.start+=planned+start;
      if (g.sec>=0) g.sec+=at+count;
    }
    yield;
    sections.forEach((s,k)=>data.set([...s.p,s.start+planned+start, ...s.axis,s.k, ...s.acc,s.th0, s.w,s.free,0,0, -1,0,0,0, 0,0,0,0],(at+count+k)*EACH*4));
    all.sort((p,q)=>p.go.start+p.c.c[1]*.05-q.go.start-q.c.c[1]*.05);
    let n=0;
    for (const o of all) {plan(data,o.k,o.c,o.go,ground,random,record);record.box.expandByPoint(E.fromArray(o.c.c));if (++n%40===0) yield;}
    const keys=core?new Map(clusters.map(c=>[c.key,c])):null,thin=core?slabs(clusters):null;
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
      if (core && c.face && c.tris.length && /Wall|Roof|Facade/.test(c.tris[0][0].material)) back(c,k,core,solid,random,keys,thin);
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
    if (solid.n) {
      const n=solid.n*3,P=solid.P.slice(0,n),N=solid.N.slice(0,n),C=new Uint8Array(n),I=solid.I.slice(0,solid.n),X=solid.n>65535?solid.X.slice(0,solid.x):Uint16Array.from(solid.X.subarray(0,solid.x));
      yield;
      for (let i=0;i<n;i++) {if (i%240000===239999) yield;const v=solid.C[i]*dark;C[i]=v<0?0:v>255?255:v;}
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
    for (const m of meshes) {parent.add(m);if (m.userData.base!==ruin) cover(m,ruin,page,parent);}
    const handle={meshes,count:total,at,page,baked:false,owner,aloft:record.aloft, // aloft: what lies on a floor of its owner, and falls again when that goes (dropIn)
      until:record.end+.8,done:false,box:record.box.clone().expandByScalar(3),vertices:meshes.reduce((s,m)=>s+m.geometry.attributes.position.count,0),centre:record.box.getCenter(new THREE.Vector3()),
      remove() {
        if (handle.gone) return;
        for (const m of meshes) {bare(m);m.parent?.remove(m);m.geometry.dispose();}
        meshes.length=0;
        if (!handle.baked) release(handle);
        handles.delete(handle);handle.gone=true;
      }};
    // Their flight is in the shader: while it lasts all of it is within the box (render/watch.js).
    const falls=push=>{
      if (handle.done) return false;
      const {min:a,max:b}=handle.box;
      push((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/2);
      return true;
    };
    for (const m of meshes) m.astir=falls;
    handles.add(handle);
    onDirty(handle.box);
    return handle;
  }
  // A piece whose own look is not linked yet is drawn in the plainest one, which always is, and its own is asked for at once: nothing that
  // flies waits for the driver, and nothing is missing.
  const covered=new Map(); // mesh -> what is drawn in its place
  function cover(mesh,ruin,page,parent) {
    if (!isReady || isReady(mesh)) return;
    const over=new THREE.Mesh(simple(mesh.geometry,mesh.userData.base.color),variant(ruin,page));
    Object.assign(over,{castShadow:mesh.castShadow,receiveShadow:true,matrixAutoUpdate:false,customDepthMaterial:mesh.customDepthMaterial,name:mesh.name+', plain'});
    over.matrix.copy(mesh.matrix);
    mesh.visible=false;covered.set(mesh,over);parent.add(over);ask([mesh]);
  }
  function bare(mesh) {
    const over=covered.get(mesh);
    if (!over) return;
    covered.delete(mesh);over.parent?.remove(over);over.geometry.dispose();mesh.visible=true;
  }
  const waiting=[],V2=new THREE.Vector3(),Q2=new THREE.Quaternion();
  /**
   * Floors of a building are gone: what had fallen onto them falls again, from where it lies. floorAt(x,z,y): the floor under a height, now;
   * -Infinity where there is none. Its corners are written where it lies and its flight is planned anew, so nothing is made or taken away.
   * What is still on its way there goes on when it has arrived (update). A handle a slice.
   */
  function* dropIn(owner,{ground,floorAt=()=>-Infinity,random=Math.random}) {
    for (const h of [...handles]) if (h.owner===owner && h.aloft.length && !h.baked) {drop(h,ground,floorAt,random);yield;}
  }
  function drop(h,ground,floorAt,random) {
    if (h.gone || !h.page) return;
    const {data,texture}=h.page,now=uClock.value,go=[],stay=[];
    let later=0;
    for (const a of h.aloft) {
      const o=a.i*EACH*4,x=data[o+4],y=data[o+5],z=data[o+6],floor=floorAt(x,z,y+.3);
      if (floor>y-a.half[0]*2-1.2) {stay.push(a);continue;}
      const down=data[o+3]+data[o+7]+Math.max(Math.abs(data[o+19])%1,.35);
      if (down>now) {stay.push(a);later=Math.max(later,down);} else go.push([a,floor]);
    }
    if (later) waiting.push({h,at:later+.01,f:()=>drop(h,ground,floorAt,random)});
    if (!go.length) return;
    const first=h.at,moved=new Map(),old=noted()?{aloft:h.aloft,box:h.box.clone(),texels:[],corners:[]}:null,record={end:0,box:h.box,aloft:stay};
    for (const [a] of go) {const o=a.i*EACH*4;moved.set(a.i,data.slice(o,o+EACH*4));old?.texels.push([o,moved.get(a.i)]);}
    // The corners first, by the old plan; then the new one, lowest first.
    for (const mesh of h.meshes) {
      const {position:p,normal:n,aPiece}=mesh.geometry.attributes,id=aPiece.array;
      let lo=Infinity,hi=-1;
      for (let v=0;v<id.length;v++) {
        const m=moved.get(id[v]);
        if (!m) continue;
        const k=v*3;
        old?.corners.push(mesh,k,p.array[k],p.array[k+1],p.array[k+2],n.array[k],n.array[k+1],n.array[k+2]);
        Q2.set(m[8],m[9],m[10],m[11]);
        V2.set(p.array[k]-m[0],p.array[k+1]-m[1],p.array[k+2]-m[2]).applyQuaternion(Q2);
        p.array[k]=V2.x+m[4];p.array[k+1]=V2.y+m[5];p.array[k+2]=V2.z+m[6];
        V2.set(n.array[k],n.array[k+1],n.array[k+2]).applyQuaternion(Q2);
        n.array[k]=V2.x;n.array[k+1]=V2.y;n.array[k+2]=V2.z;
        if (v<lo) lo=v;if (v>hi) hi=v;
      }
      if (hi>=0) for (const a of [p,n]) {a.addUpdateRange(lo*3,(hi-lo+1)*3);a.needsUpdate=true;}
    }
    go.sort(([a],[b])=>moved.get(a.i)[5]-moved.get(b.i)[5]);
    for (const [a,floor] of go) {
      const m=moved.get(a.i),[hl,hw,ht]=a.half;
      Q2.set(m[8],m[9],m[10],m[11]);
      heap.take(m[4],m[6],hl*hw*Math.max(ht,.05)*8*a.bulk);
      plan(data,a.i,{c:[m[4],m[5],m[6]],axes:a.axes.map(v=>V2.fromArray(v).applyQuaternion(Q2).toArray()),half:a.half},
        {x:m[4]+(random()-.5)*2.4,z:m[6]+(random()-.5)*2.4,start:now+random()*.22,vy:0,spin:.3,lean:.8,sink:.32,bulk:a.bulk,again:Math.max(Math.floor(Math.abs(m[19]))/16,dustAt(now-m[3]-m[7])),...floor>-Infinity?{floor}:{}},ground,random,record);
    }
    texture.needsUpdate=true;
    h.aloft=stay;h.until=Math.max(h.until,record.end+.8);h.done=false;
    settleBox(h);
    if (old) note({run() {
      if (h.gone || !h.page || h.at!==first) return;
      for (const [o,m] of old.texels) data.set(m,o);
      for (let i=0;i<old.corners.length;i+=8) {const [mesh,k]=[old.corners[i],old.corners[i+1]],{position:p,normal:n}=mesh.geometry.attributes;for (let j=0;j<3;j++) {p.array[k+j]=old.corners[i+2+j];n.array[k+j]=old.corners[i+5+j];}p.clearUpdateRanges();n.clearUpdateRanges();p.needsUpdate=n.needsUpdate=true;}
      h.aloft=old.aloft;h.box=old.box;texture.needsUpdate=true;settleBox(h);onDirty(h.box);
    }});
    onDirty(h.box);
  }
  function settleBox(h) {for (const {geometry:g} of h.meshes) {g.boundingBox=h.box.clone().expandByScalar(3);g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());}}
  /** A piece of a placed thing (breakup.js), stood where its row stands. */
  function placed({q,row,colours},k,o) {
    const [X,Y,Z,yaw,sx,sy,sz]=row,c=Math.cos(yaw),s=Math.sin(yaw),{p,n,count}=q;
    o.room(count,count);
    for (let i=0,j=0;i<count;i++,j+=3) {
      const x=p[j]*sx,z=p[j+2]*sz,a=n[j]/(sx || 1),b=n[j+1]/(sy || 1),d=n[j+2]/(sz || 1),l=Math.hypot(a,b,d) || 1;
      o.X[o.x++]=o.put(X+x*c+z*s,Y+p[j+1]*sy,Z-x*s+z*c,(a*c+d*s)/l,b/l,(d*c-a*s)/l,colours[j],colours[j+1],colours[j+2],k);
    }
  }
  const corner=new Float64Array(24),SIDES=[[0,1,2,3],[5,4,7,6],[3,2,6,7],[4,5,1,0],[1,5,6,2],[4,0,3,7]]; // front, back, top, foot, right, left
  function box(o,mx,my,mz,u,v,n,hu,hv,hn,col,k) { // six faces of a turned box
    for (let i=0;i<8;i++) {
      const a=i%4===1 || i%4===2?hu:-hu,b=i%4>1?hv:-hv,c=i<4?hn:-hn;
      corner[i*3]=mx+u[0]*a+v[0]*b+n[0]*c;corner[i*3+1]=my+u[1]*a+v[1]*b+n[1]*c;corner[i*3+2]=mz+u[2]*a+v[2]*b+n[2]*c;
    }
    o.room(24,36);
    for (let f=0;f<6;f++) {
      const w=f<2?n:f<4?v:u,s=f===1 || f===3 || f===5?-1:1,t=f===0 || f===2 || f===5?1:.82,q=SIDES[f],i=o.n;
      for (let c=0;c<4;c++) {const j=q[c]*3;o.put(corner[j],corner[j+1],corner[j+2],w[0]*s,w[1]*s,w[2]*s,col[0]*t,col[1]*t,col[2]*t,k);}
      const X=o.X,x=o.x;X[x]=X[x+3]=i;X[x+1]=i+1;X[x+2]=X[x+4]=i+2;X[x+5]=i+3;o.x+=6;
    }
  }
  function boxes(c,k,o) {
    const [l,w,t]=c.axes;
    for (const [a,b,d,hl,hw,ht,col] of c.loose.boxes) box(o,c.c[0]+l[0]*a+w[0]*b+t[0]*d,c.c[1]+l[1]*a+w[1]*b+t[1]*d,c.c[2]+l[2]*a+w[2]*b+t[2]*d,l,w,t,hl,hw,ht,col,k);
  }
  const FACE=/Wall|Roof|Facade/;
  /** The back of a panel, its broken edges, and the studs, rafters or bars it was built on. */
  function back(c,k,core,o,random,keys,thin) {
    const n=c.face.n,spec=/Roof/.test(c.tris[0][0].material)?core.roof:core,h=spec.thick,edges=new Map();
    // Corners met to 1/30 m name an edge whichever way round it was drawn: by number about the panel's middle (it is far under 2 km across).
    const ids=new Map(),x0=Math.round(c.c[0]*30),y0=Math.round(c.c[1]*30),z0=Math.round(c.c[2]*30),near=Math.hypot(...c.half)<2000;
    const q=near?v=>{const k=((Math.round(v[0]*30)-x0+65536)*131072+Math.round(v[1]*30)-y0+65536)*131072+Math.round(v[2]*30)-z0+65536;let i=ids.get(k);if (i===undefined) ids.set(k,i=ids.size);return i;}
      :v=>{const k=`${Math.round(v[0]*30)},${Math.round(v[1]*30)},${Math.round(v[2]*30)}`;let i=ids.get(k);if (i===undefined) ids.set(k,i=ids.size);return i;};
    const shade=.8+random()*.35,rim=spec.rim.map(v=>v*shade),inner=spec.back.map(v=>v*shade);
    const ox=n[0]*h,oy=n[1]*h,oz=n[2]*h,lean=Math.min(.02,h*.25);let last=null,wall=false;
    for (const [piece,tri] of c.tris) {
      if (piece!==last) {last=piece;wall=FACE.test(piece.material);}
      if (!wall) continue;
      const [a,b,d]=tri,nx=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),ny=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),nz=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
      if (nx*n[0]+ny*n[1]+nz*n[2]<=0) continue;
      o.room(3,3);
      o.X[o.x++]=o.put(a[0]-ox,a[1]-oy,a[2]-oz,-n[0],-n[1],-n[2],inner[0],inner[1],inner[2],k);
      o.X[o.x++]=o.put(d[0]-ox,d[1]-oy,d[2]-oz,-n[0],-n[1],-n[2],inner[0],inner[1],inner[2],k);
      o.X[o.x++]=o.put(b[0]-ox,b[1]-oy,b[2]-oz,-n[0],-n[1],-n[2],inner[0],inner[1],inner[2],k);
      const qa=q(a),qb=q(b),qd=q(d);
      for (const [p,r,x,y] of [[a,b,qa,qb],[b,d,qb,qd],[d,a,qd,qa]]) {const key=x<y?x*33554432+y:y*33554432+x;if (edges.has(key)) edges.set(key,null); else edges.set(key,[p,r]);}
    }
    for (const e of edges.values()) {
      if (!e) continue;
      const [p,r]=e,ux=r[0]-p[0],uy=r[1]-p[1],uz=r[2]-p[2];
      if (ux*ux+uy*uy+uz*uz<.006) continue;
      let sx=uy*n[2]-uz*n[1],sy=uz*n[0]-ux*n[2],sz=ux*n[1]-uy*n[0];
      const l=Math.hypot(sx,sy,sz) || 1,tone=.8+random()*.4,R=rim[0]*tone,G=rim[1]*tone,B=rim[2]*tone;
      sx/=l;sy/=l;sz/=l;
      // It leans in a little: square to the panel it would lie in the very plane of the wall round the corner, and show there.
      const lx=ox+sx*lean,ly=oy+sy*lean,lz=oz+sz*lean;
      o.room(4,6);
      const i=o.put(p[0],p[1],p[2],sx,sy,sz,R,G,B,k);
      o.put(p[0]-lx,p[1]-ly,p[2]-lz,sx,sy,sz,R,G,B,k);o.put(r[0]-lx,r[1]-ly,r[2]-lz,sx,sy,sz,R,G,B,k);o.put(r[0],r[1],r[2],sx,sy,sz,R,G,B,k);
      const X=o.X,x=o.x;X[x]=X[x+3]=i;X[x+1]=i+1;X[x+2]=X[x+4]=i+2;X[x+5]=i+3;o.x+=6;
    }
    // What it was built on lies along the panel's own plane: the frame of its face is a round number of degrees, up to five off, and a stud
    // laid by that comes out through the panel. A roof's own underside, a parapet: what is behind one face would stand out of the other.
    const own=!spec.ribs && !spec.bars?null:planeOf(c);
    if (!own || thin(c,own,h+(spec.rib?.[1] ?? 0)+.03)) return;
    const m=own.n,U=unit3(c.face.u,m),V=[m[1]*U[2]-m[2]*U[1],m[2]*U[0]-m[0]*U[2],m[0]*U[1]-m[1]*U[0]],lim=[Infinity,-Infinity,Infinity,-Infinity];
    const mid=a=>own.p[0]*a[0]+own.p[1]*a[1]+own.p[2]*a[2],U0=mid(U),V0=mid(V),at=(q,w,e)=>[0,1,2].map(i=>own.p[i]+U[i]*q+V[i]*w-m[i]*e);
    for (const [piece,tri] of c.tris) if (FACE.test(piece.material)) for (const p of tri) {const a=p[0]*U[0]+p[1]*U[1]+p[2]*U[2]-U0,b=p[0]*V[0]+p[1]*V[1]+p[2]*V[2]-V0;if (a<lim[0]) lim[0]=a;if (a>lim[1]) lim[1]=a;if (b<lim[2]) lim[2]=b;if (b>lim[3]) lim[3]=b;}
    const hu=(lim[1]-lim[0])/2,hv=(lim[3]-lim[2])/2,mu=(lim[0]+lim[1])/2;
    if (spec.ribs && hv>.2) for (let s=-hu+random()*spec.ribs;s<hu;s+=spec.ribs) {
      if (random()<.5) continue;
      // Clear of the panel's ends by its own depth and more: at a ridge or a corner it would show through the other face while all still stands.
      // It runs no higher or lower than the panel does there: a gable's is a slope.
      const free=(h+spec.rib[1])*1.6,q=mu+s,e=h+spec.rib[1]*.5;
      const [lo,hi]=upAt(c,U,V,q+U0).map(v=>v-V0);
      const half=(hi-lo)/2,len=Math.min(half*(.45+random()*.45),half-free),w=(lo+hi)/2+(random()*2-1)*Math.min((half-len)*.9,half-free-len);
      if (!(len>.08) || Math.abs(s)>hu-free) continue;
      box(o,...at(q,w,e),U,V,m,spec.rib[0]/2,len,spec.rib[1]/2,spec.rib[2].map(v=>v*(.75+random()*.4)),k);
    }
    // Bars reach on into the next panel of the same wall. Where there is none (its top, a corner, the end of a floor) they would stick out of it as it stands.
    const [,name,col,row]=spec.bars && /^(.*):(-?\d+):(-?\d+)$/.exec(c.key) || [];
    if (row!==undefined && hu>.12) for (let j=0;j<3;j++) {
      const s=(random()-.5)*2*(hu-.05),up=random()<.5?1:-1,want=.12+random()*.28,q=mu+s,e=h*.5,u=q+U0,span=upAt(c,U,V,u);
      for (const side of [up,-up]) {
        const end=side>0?span[1]:span[0];
        let len=0;
        for (const i of [0,-1,1]) {
          const t=keys.get(`${name}:${+col+i}:${+row+side}`),[lo,hi]=t?.c?upAt(t,U,V,u):[1,0];
          if (hi>lo && Math.abs((side>0?lo:hi)-end)<.02) len=Math.min(want,span[1]-span[0]-.04,hi-lo-.04);
        }
        if (!(len>.05)) continue;
        const w=end-V0;
        box(o,...at(q,w,e),U,V,m,.008,len,.008,[.2,.1,.065],k);
        break;
      }
    }
  }
  /** v along a plane, made a unit long. */
  const unit3=(v,n)=>{const d=v[0]*n[0]+v[1]*n[1]+v[2]*n[2],x=v[0]-n[0]*d,y=v[1]-n[1]*d,z=v[2]-n[2]*d,l=Math.hypot(x,y,z) || 1;return [x/l,y/l,z/l];};
  /** The plane a panel's wall or roof lies in: {n, p a point of it}, or null; worked out once. */
  function planeOf(c) {
    if (c.plane!==undefined) return c.plane;
    const n=[0,0,0],p=[0,0,0],f=c.face.n;
    let sum=0;
    for (const [piece,[a,b,d]] of c.tris) {
      if (!FACE.test(piece.material)) continue;
      const x=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),y=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),z=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]),l=Math.hypot(x,y,z);
      if (x*f[0]+y*f[1]+z*f[2]<=0) continue;
      n[0]+=x;n[1]+=y;n[2]+=z;sum+=l;
      for (let i=0;i<3;i++) p[i]+=(a[i]+b[i]+d[i])/3*l;
    }
    const l=Math.hypot(...n);
    return c.plane=l>1e-6?{n:n.map(v=>v/l),p:p.map(v=>v/sum)}:null;
  }
  /** Whether another panel looks the other way less than `depth` behind this one. */
  function slabs(clusters) {
    const by=new Map(),cell=v=>Math.floor(v/1.6),name=(x,y,z)=>((x&8191)*8192+(y&8191))*8192+(z&8191);
    for (const c of clusters) if (c.face && c.tris?.length && FACE.test(c.tris[0][0].material)) {const q=name(cell(c.c[0]),cell(c.c[1]),cell(c.c[2]));let l=by.get(q);if (!l) by.set(q,l=[]);l.push(c);}
    return (c,{n,p},depth)=>{
      const x=cell(c.c[0]),y=cell(c.c[1]),z=cell(c.c[2]);
      for (let i=-1;i<2;i++) for (let j=-1;j<2;j++) for (let k=-1;k<2;k++) for (const t of by.get(name(x+i,y+j,z+k)) ?? []) {
        const a=t.face.n;
        if (n[0]*a[0]+n[1]*a[1]+n[2]*a[2]>-.9) continue;
        const q=planeOf(t);
        if (!q) continue;
        const gap=(p[0]-q.p[0])*n[0]+(p[1]-q.p[1])*n[1]+(p[2]-q.p[2])*n[2];
        if (gap>-.05 && gap<depth) return true;
      }
      return false;
    };
  }
  /** From where to where a panel reaches along V at a place u along U. */
  function upAt(c,U,V,u) {
    let lo=Infinity,hi=-Infinity;
    for (const [piece,tri] of c.tris) if (FACE.test(piece.material)) for (let k=0;k<3;k++) {
      const p=tri[k],r=tri[(k+1)%3],a=p[0]*U[0]+p[1]*U[1]+p[2]*U[2],b=r[0]*U[0]+r[1]*U[1]+r[2]*U[2];
      if ((a<=u)===(b<=u)) continue;
      const t=(u-a)/(b-a),v=(p[0]*V[0]+p[1]*V[1]+p[2]*V[2])*(1-t)+(r[0]*V[0]+r[1]*V[1]+r[2]*V[2])*t;
      if (v<lo) lo=v;if (v>hi) hi=v;
    }
    return [lo,hi];
  }

  /** Stand-ins for every look a fallen piece can have, moving and still (which are nobody's pieces any more): compiled, and drawn once, before they are needed.
   *  bases: materials, or [material, layout] with the numbers its pieces will have (destruction.js attributesOf). */
  function warmers(bases) {
    const out=[];
    for (const [base,layout=PLAIN] of bases.map(b=>[b].flat())) {
      if (!base?.isMaterial) continue;
      const lies=speck(layout),flies=speck([...layout,{name:'aPiece',size:1,normalized:false,type:Float32Array}]);
      for (const [look,g] of [[variant(base),flies],[still(base),lies]]) {
        const mesh=new THREE.Mesh(g,look);
        Object.assign(mesh,{receiveShadow:true,castShadow:true,frustumCulled:false});
        if (g===flies) mesh.customDepthMaterial=first.depth;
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
    return done.then(()=>{for (const m of meshes) m.geometry.dispose();});
  }
  return {
    /** What waited to fall on from a floor stays: the floor is back (undo.js). */
    forget() {waiting.length=0;},
    group,add,addIn,dropIn,warmers,warm,core:CORE,
    /** Half-length in m above which a fallen piece is not propped up on its edge: a slab that size reads as a wall still standing. */
    get broad() {return broad;},set broad(v) {broad=v;},
    get clock() {return uClock.value;},
    get moving() {let n=0;for (const h of handles) if (!h.done) n++;return n;},
    get vertices() {let n=0;for (const h of handles) n+=h.vertices;return n;},
    handles,
    update(dt) {
      uClock.value+=dt;
      for (const [mesh,over] of covered) {over.astir=mesh.astir;over.geometry.boundingSphere=mesh.geometry.boundingSphere;if (isReady(mesh)) bare(mesh);}
      heap.update(uClock.value);
      for (const h of handles) if (!h.done && uClock.value>h.until) {h.done=true;onDirty(h.box);if (!h.aloft.length) baking.push(h);} // over a floor it stays as it is: it may fall again
      for (let k=waiting.length-1;k>=0;k--) if (uClock.value>waiting[k].at) waiting.splice(k,1)[0].f();
      if (baking.length && uClock.value>baking[0].until+SETTLE-.7 && !baking[0].meshes.some(m=>covered.has(m))) { // at rest it has all its dust
        job??=bake(baking[0]);
        const end=performance.now()+3;
        while (performance.now()<end) if (baking[0].gone || job.next().done) {baking.shift();job=null;break;}
      }
    },
    reset() {
      baking.length=0;waiting.length=0;job=null;
      for (const h of [...handles]) h.remove();
      // Jobs still being prepared have reserved space but no handle yet.
      for (const page of pages) if (page!==first) disposePage(page);
      first.users=0;first.free=[{start:0,count:ROWS*PER}];uClock.value=0;
    },
    dispose() {
      baking.length=0;waiting.length=0;job=null;
      for (const h of [...handles]) h.remove();
      scene.remove(group);
      for (const page of pages) disposePage(page);
      for (const m of stills.values()) m.dispose();
    },
  };
}
