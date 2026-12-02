// Row layout and folded leaves adapted from threejs-worldgen (Apache-2.0).
import * as THREE from '../vendor/three.module.js';
import {surfaceHeight,contains} from './geography.js';
import {MeshBuffer,hash} from './mesh.js';
import {grassWindGLSL} from './worldgen-detail.js';

const rowSpacing=.76,plantSpacing=.40;
const modelReach=27,patchSize=12;
const soil=new THREE.Color('#6d583b'), leaf=new THREE.Color('#6e9142');
const stem=new THREE.Color('#799449'), tassel=new THREE.Color('#b8a069');

export function cornAt(mask,x,z) {
  if (!mask) return false;
  const [west,north]=mask.bounds;
  const i=Math.floor((x-west)/mask.dx),j=Math.floor((z-north)/mask.dz);
  return i>=0 && j>=0 && i<mask.columns && j<mask.rows && Boolean(mask.cells[j*mask.columns+i]);
}

// Adapted from Worldgen's plantRows. Use a common east-west lattice so
// individual rows continue across chunk borders. Spacing is representative.
export function cornRows(bounds,mask,terrain) {
  const output=[];
  for (let row=Math.floor(bounds[1]/rowSpacing);row*rowSpacing<bounds[3];row++) {
    for (let col=Math.floor(bounds[0]/plantSpacing);col*plantSpacing<bounds[2];col++) {
      const seed=col*13.127+row*81.73;
      if (hash(seed)<.047) continue;
      const x=(col+.25+.5*hash(seed+3))*plantSpacing;
      const z=(row+.5)*rowSpacing+(hash(seed+7)-.5)*.04;
      if (!contains(bounds,x,z) || !cornAt(mask,x,z)) continue;
      output.push({x,z,y:surfaceHeight(terrain,x,z)+.03,seed});
    }
  }
  return output;
}

// Worldgen's corn.ts leaf profile, with fewer sections for the WebGL budget.
function plantGeometry() {
  const buffer=new MeshBuffer();
  const up=new THREE.Vector3(0,1,0);
  const ribbon=(height,width,color)=>{
    for (const [a,b] of [[1,0],[0,1]]) buffer.quad([-a*width/2,0,-b*width/2],[a*width/2,0,b*width/2],
      [a*width/3,height,b*width/3],[-a*width/3,height,-b*width/3],color);
  };
  ribbon(2.05,.038,stem);
  for (let leafIndex=0;leafIndex<7;leafIndex++) {
    const f=leafIndex/6,segments=4;
    const angle=leafIndex*Math.PI+Math.PI*.5+leafIndex*.08+(hash(leafIndex+7)-.5)*.6;
    const heading=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const transverse=new THREE.Vector3(-heading.z,0,heading.x);
    const center=new THREE.Vector3(0,2.05*(.04+.84*f**1.15),0).addScaledVector(heading,.014);
    const length=.38+.6*Math.sin(Math.PI*(.15+.8*f));
    const baseWidth=.10*(.7+.3*Math.sin(Math.PI*f))*Math.sqrt(12/7);
    const entry=.5+.2*(1-f);
    let previous;
    for (let j=0;j<=segments;j++) {
      const t=j/segments,tilt=entry+(1+.5*(1-f))*t**1.1;
      const tangent=heading.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(up,Math.cos(tilt));
      const twist=.35*t*(leafIndex%2?1:-1);
      const sides=transverse.clone().applyAxisAngle(tangent,twist);
      const normal=sides.clone().cross(tangent).normalize();
      const width=baseWidth*(1-t)**.7*(.5+.5*Math.min(1,t/.25));
      const wave=Math.sin(t*22+leafIndex*1.7)*.006*Math.sin(Math.PI*t);
      const section=[center.clone().addScaledVector(sides,-width*.5).addScaledVector(normal,wave).toArray(),
        center.clone().addScaledVector(normal,-width*.1).toArray(),
        center.clone().addScaledVector(sides,width*.5).addScaledVector(normal,-wave).toArray()];
      if (previous) for (const half of [0,1]) {
        const color=leaf.clone().multiplyScalar(half?.84:1.07);
        if (j===segments) buffer.triangle(previous[half],previous[half+1],section[1],color);
        else buffer.quad(previous[half],previous[half+1],section[half+1],section[half],color);
      }
      previous=section;
      center.addScaledVector(tangent,length/segments);
    }
  }
  const ear=new THREE.Color('#9ea15d');
  for (const [sign,y] of [[-1,1.03],[1,1.30]]) {
    const root=[0,y,0],tail=[.008,y+.24,sign*.14];
    const midA=[-.032,y+.12,sign*.092],midB=[.032,y+.12,sign*.092];
    buffer.triangle(root,midA,midB,stem);
    buffer.triangle(midA,tail,midB,ear);
  }
  for (let i=0;i<7;i++) {
    const a=i*2.39996,reach=.055+hash(i+61)*.19;
    const x=Math.cos(a)*reach,z=Math.sin(a)*reach;
    buffer.quad([-.005,1.92,0],[.006,1.92,0],[x+.005,2.19,z],[x-.004,2.19,z],tassel);
  }
  return buffer.mesh('corn').geometry;
}

function cornMaterial(clock,reach) {
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide});
  mat.customProgramCacheKey=()=> 'corn-stalk-with-wind';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cornClock=clock;
    shader.uniforms.cornReach=reach;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float cornClock,cornReach;
      ${grassWindGLSL}`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 base=(modelMatrix*instanceMatrix[3]).xyz;
      float rise=1.0-smoothstep(cornReach-5.0,cornReach+3.0,distance(base,cameraPosition));
      vec2 wind=grassAirflow(base.xz,cornClock)*position.y*position.y*.041*rise;
      transformed.xz+=vec2(dot(wind,instanceMatrix[0].xz),dot(wind,instanceMatrix[2].xz));
      transformed.y*=rise;`);
  };
  return mat;
}

function canopyMaterial(reach) {
  const mat=new THREE.MeshStandardMaterial({color:soil,roughness:.94,side:THREE.DoubleSide});
  mat.customProgramCacheKey=()=> 'corn-canopy-rows';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cornReach=reach;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float cornReach; varying vec2 vCorn; varying float vCanopy,vCanopySide;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 world=(modelMatrix*vec4(position,1.0)).xyz;
      vCorn=world.xz;
      vCanopySide=uv.y;
      vCanopy=smoothstep(cornReach-7.0,cornReach+5.0,distance(world,cameraPosition));
      transformed.y-=uv.x*1.50*(1.0-vCanopy);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vCorn; varying float vCanopy,vCanopySide;`).replace('#include <color_fragment>',`#include <color_fragment>
      float row=vCorn.y/${rowSpacing};
      float aliasFree=1.0-smoothstep(.24,.82,fwidth(row));
      float plants=mix(.78,1.0-smoothstep(.29,.49,abs(fract(row)-.5)),aliasFree);
      float variation=.87+.13*sin(vCorn.x*.28+sin(vCorn.y*.26));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.111,.180,.048)*variation,vCanopy*plants);
      diffuseColor.rgb*=1.0-vCanopySide*.29;`);
  };
  return mat;
}

export function cornCanopy(mask,terrain,material) {
  const buffer=new MeshBuffer(true);
  const [west,north]=mask.bounds;
  for (let row=0;row<mask.rows;row++) {
    for (let i=0;i<mask.columns;) {
      if (!mask.cells[row*mask.columns+i]) {i++;continue;}
      let right=i+1;
      while (right<mask.columns && mask.cells[row*mask.columns+right]) right++;
      const x=west+i*mask.dx,e=west+right*mask.dx,z=north+row*mask.dz,s=z+mask.dz;
      buffer.draped({outer:[[x,z],[e,z],[e,s],[x,s]],holes:[]},terrain.bounds,
        (a,b)=>surfaceHeight(terrain,a,b)+1.585,null,9.0,()=>[1,0]);
      i=right;
    }
  }
  // Close exposed canopy edges so distant fields remain grounded from the side.
  const active=(i,j)=>i>=0 && j>=0 && i<mask.columns && j<mask.rows && mask.cells[j*mask.columns+i];
  for (let j=0;j<mask.rows;j++) for (let i=0;i<mask.columns;i++) {
    if (!active(i,j)) continue;
    const x=west+i*mask.dx,e=x+mask.dx,z=north+j*mask.dz,s=z+mask.dz;
    for (const [a,b,c,d,adjacent] of [[x,z,e,z,active(i,j-1)],[e,z,e,s,active(i+1,j)],
      [e,s,x,s,active(i,j+1)],[x,s,x,z,active(i-1,j)]]) {
      if (adjacent) continue;
      const y=surfaceHeight(terrain,a,b)+.085,h=surfaceHeight(terrain,c,d)+.085;
      buffer.quad([a,y,b],[c,h,d],[c,h+1.5,d],[a,y+1.5,b],null,[[0,1],[0,1],[1,1],[1,1]]);
    }
  }
  const mesh=buffer.mesh(material);
  if (mesh) {
    mesh.receiveShadow=true;
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.boundingSphere.radius+=1.5;
  }
  return mesh;
}

export function createCornCover() {
  const group=new THREE.Group(), canopies=new Map(), patches=new Map();
  const clock={value:0},reach={value:modelReach};
  const canopy=canopyMaterial(reach), stalk=cornMaterial(clock,reach), shape=plantGeometry();
  const transform=new THREE.Object3D(), tint=new THREE.Color();
  let lastBuild=-Infinity;
  const remove=(entries,key,shared)=>{
    const mesh=entries.get(key);
    if (mesh) {group.remove(mesh);if (shared) mesh.dispose();else mesh.geometry.dispose();}
    entries.delete(key);
  };
  function update(x,z,altitude,now,tiles,at,frameMs) {
    clock.value=now*.001;
    reach.value=THREE.MathUtils.lerp(reach.value,modelReach*THREE.MathUtils.clamp(32/frameMs,.64,1),.12);
    const keep=new Map(tiles.filter(tile=>tile.complete && tile.corn && tile.group?.visible!==false && !tile.terrainWithheld)
      .map(tile=>[tile.id,tile]));
    for (const key of canopies.keys()) if (!keep.has(key)) remove(canopies,key,false);
    for (const [key,tile] of keep) if (!canopies.has(key)) {
      const mesh=cornCanopy(tile.corn,tile.terrain,canopy);
      canopies.set(key,mesh);
      if (mesh) group.add(mesh);
      break;
    }
    const possible=[];
    if (altitude<reach.value+5 && keep.size) {
      const i=Math.floor(x/patchSize),j=Math.floor(z/patchSize),radius=reach.value+5;
      for (let b=j-3;b<=j+3;b++) for (let a=i-3;a<=i+3;a++) {
        const w=a*patchSize,n=b*patchSize,e=w+patchSize,s=n+patchSize;
        const distance=Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));
        if (distance>radius) continue;
        for (const tile of at([w,n,e,s])) {
          if (!keep.has(tile.id)) continue;
          const bounds=[Math.max(w,tile.bounds[0]),Math.max(n,tile.bounds[1]),Math.min(e,tile.bounds[2]),Math.min(s,tile.bounds[3])];
          if (bounds[0]>=bounds[2] || bounds[1]>=bounds[3]) continue;
          possible.push({key:`${tile.id}/${a}/${b}`,tile,bounds,distance});
        }
      }
    }
    const wanted=new Set(possible.map(p=>p.key));
    for (const key of patches.keys()) if (!wanted.has(key)) remove(patches,key,true);
    if (now-lastBuild<76) return;
    let tries=0;
    for (const {key,tile,bounds} of possible.sort((a,b)=>a.distance-b.distance)) {
      if (patches.has(key)) continue;
      const rows=cornRows(bounds,tile.corn,tile.terrain);
      if (!rows.length) {patches.set(key,null);if (++tries>=4) break;continue;}
      const mesh=new THREE.InstancedMesh(shape,stalk,rows.length);
      for (const [i,{x,z,y,seed}] of rows.entries()) {
        transform.position.set(x,y,z);
        transform.rotation.y=(hash(seed+11)-.5)*1.3;
        transform.scale.set(.79+hash(seed+1)*.32,.73+hash(seed+6)*.32,.79+hash(seed+2)*.32);
        transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
        tint.setScalar(.73+hash(seed+9)*.39);mesh.setColorAt(i,tint);
      }
      mesh.receiveShadow=true;
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.24;
      group.add(mesh);patches.set(key,mesh);lastBuild=now;
      break;
    }
  }
  return {group,update,reset(){
    for (const key of canopies.keys()) remove(canopies,key,false);
    for (const key of patches.keys()) remove(patches,key,true);
    lastBuild=-Infinity;
  },info(){return {chunks:canopies.size,stalks:[...patches.values()].reduce((n,mesh)=>n+(mesh?.count ?? 0),0)};}};
}
