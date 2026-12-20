// Holes in walls and decks of things that are not buildings, and the heap a fallen building leaves.
import * as THREE from 'three';
import {fixedGeometry} from './fixed-geometry.js';
import {holeSolids} from '../../world/destruction.js';
import {rng} from '../../core/rng.js';

const BREAK={brick:[[.33,.13,.085],[.42,.38,.33]],wood:[[.45,.33,.2],[.62,.57,.5]],concrete:[[.4,.39,.37],[.3,.3,.29]],metal:[[.3,.3,.31],[.5,.42,.3]],glass:[[.34,.34,.35],[.22,.22,.23]]};

/** Cut a rough hole in whatever matches, at a point: {u,v,n,x,y,z,rx,ry,fallen,solid,tone} or null when nothing was there. */
export function cutHole({tile,id,shells,x,y,z,nx,ny,nz,rx,ry,depth=.7,seed=1,match=null,onGone=null,matter='concrete'}) {
  const hole=holeSolids(x,y,z,nx,ny,nz,rx,ry,depth,rng(seed),matter,depth),cut=shells.cut(tile,id,hole.solids,{match:match ?? /^bldg/,onGone});
  if (!cut.fallen.length) return null;
  cut.apply();
  return {...hole,fallen:cut.fallen,solid:cut.solid,tone:cut.tone};
}

/**
 * The fine stuff a fallen building leaves, as a low body its pieces lie on: {mesh, colliders}. depth(x,z): how deep
 * the stuff is there; ground(x,z): what it lies on; top: depth at the highest point, pieces and all; dark: share of its colour left after a fire.
 */
export function buildMound({ring,base,depth,ground,top,material,seed=1,id,dark=1},shared) {
  const random=rng(seed),box=ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const M=3.2,w=box[2]-box[0]+M*2,d=box[3]-box[1]+M*2,step=Math.max(.5,Math.sqrt(w*d)/44),cols=Math.ceil(w/step)+1,rows=Math.ceil(d/step)+1,P=[],C=[],I=[],keep=new Uint8Array(cols*rows);
  const [edge,inner]=BREAK[material] ?? BREAK.concrete,dust=material==='brick'?[.3,.2,.16]:material==='wood'?[.27,.25,.22]:[.31,.3,.28],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=box[0]-M+i*step+(random()-.5)*step*.55,z=box[1]-M+j*step+(random()-.5)*step*.55,s=depth(x,z);
    keep[j*cols+i]=s>.015?1:0;
    P.push(x,ground(x,z)-.06+s+(random()-.4)*.16*Math.min(1,s*3),z);
    const k=random(),c=mix(dust,k<.18?edge:k<.4?inner:[.15,.145,.135],random()*.55),tone=(.62+.46*random())*dark;
    C.push(...c.map(v=>v*tone));
  }
  for (let j=0;j<rows-1;j++) for (let i=0;i<cols-1;i++) {
    const a=j*cols+i,b=a+1,c=a+cols,e=c+1;
    if (keep[a]+keep[b]+keep[c]+keep[e]<1) continue;
    if ((i+j)&1) I.push(a,c,b,b,c,e); else I.push(a,c,e,a,e,b);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  const flat=g.toNonIndexed();
  flat.computeVertexNormals();
  fixedGeometry(flat);
  g.dispose();
  const mesh=new THREE.Mesh(flat,shared);
  Object.assign(mesh,{castShadow:true,receiveShadow:true,matrixAutoUpdate:false,name:'rubble'});
  // Stepped rings a person can climb and a car can ride over.
  const colliders=[],cx=(box[0]+box[2])/2,cz=(box[1]+box[3])/2,levels=Math.min(6,Math.max(1,Math.round(top*.85/.36)));
  for (let k=0;k<levels;k++) {
    const f=1.04-.78*k/Math.max(1,levels);
    colliders.push({type:'prism',kind:'rubble',id,ring:ring.map(([x,z])=>[cx+(x-cx)*f,cz+(z-cz)*f]),y0:base-1,y1:base+.26+.36*k,material});
  }
  return {mesh,colliders};
}
