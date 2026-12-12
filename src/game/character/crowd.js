// Instanced skinned people. Motion is baked once into bone textures; the GPU blends two
// rows per instance. Tiers cross-fade by dither exactly like vehicles.
import * as THREE from 'three';
import {Poser,strideOf} from './pose.js';
import {readPerson} from './character.js';
import {hypot3} from '../core/math.js';

export const PEOPLE=['man1','man2','man3','woman1','woman2'];
// clip: frames, seconds of natural loop (walk and run are driven by distance instead)
export const CLIPS={idle:[32,4.6],walk:[32,1],run:[24,1],cower:[12,1.4],fall:[22,1],talk:[32,5]};
const BANDS=[[-2,-1,15,20],[15,20,46,56],[46,56,190,220]];
const ROWS={};
let total=0;
for (const [k,[n]] of Object.entries(CLIPS)) {ROWS[k]=total;total+=n;}
export const clipRow=(clip,t,out=[0,0,0])=>{ // two rows and a blend for phase t 0..1 (into out: a frame's people make no arrays)
  const n=CLIPS[clip][0],f=clip==='fall'?Math.min(.999,t)*(n-1):(t-Math.floor(t))*n,i=Math.floor(f);
  out[0]=ROWS[clip]+i;out[1]=ROWS[clip]+(clip==='fall'?Math.min(n-1,i+1):(i+1)%n);out[2]=f-i;
  return out;
};

/** How far the ground passes under a planted foot in one cycle of a clip: play it at speed/stride and nothing slides. */
export const STRIDE={walk:strideOf(1.35),run:strideOf(5)};
export function measureStride(poser,speed) {
  const n=64,f=['footL','footR'].map(k=>poser.index.get(k)),feet=[];
  for (let i=0;i<n;i++) {poser.locomotion({speed,phase:i/n,sway:0});feet.push(f.map(b=>poser.wp[b].clone()));}
  const floor=[0,1].map(k=>Math.min(...feet.map(q=>q[k].y)));
  let travel=0,count=0;
  for (let i=0;i<n;i++) {
    const a=feet[i],b=feet[(i+1)%n],low=a[0].y<a[1].y?0:1;
    if (b[low].y>floor[low]+.02) continue;
    travel+=(a[low].z-b[low].z)*n;count++;
  }
  return count>4 && travel/count>.3?travel/count:strideOf(speed);
}
function bake(bones,stride) {
  const poser=new Poser(bones),w=bones.length*3,data=new Float32Array(w*total*4),m=new THREE.Matrix4(),t=new THREE.Matrix4();
  stride.walk=measureStride(poser,1.35);stride.run=measureStride(poser,5);
  for (const [clip,[n,seconds]] of Object.entries(CLIPS)) for (let f=0;f<n;f++) {
    const u=f/n;
    if (clip==='idle') poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});
    else if (clip==='talk') {
      poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});
      const g=Math.sin(u*Math.PI*4),k=new THREE.Vector3(-.15,-.75,.5),q=new THREE.Vector3(.1+g*.12,.25+Math.cos(u*Math.PI*2)*.25,.9);
      poser.arm('R',k,q);poser.solve();
    }
    else if (clip==='walk') poser.locomotion({speed:1.35,phase:u,sway:0});
    else if (clip==='run') poser.locomotion({speed:5,phase:u,sway:0});
    else if (clip==='cower') poser.cower(u*seconds);
    else poser.fall(f/(n-1));
    for (let b=0;b<bones.length;b++) {
      m.makeRotationFromQuaternion(poser.wq[b]).setPosition(poser.wp[b]).multiply(t.makeTranslation(-poser.at[b].x,-poser.at[b].y,-poser.at[b].z));
      const e=m.elements,o=((ROWS[clip]+f)*w+b*3)*4;
      data.set([e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]],o);
    }
  }
  const tex=new THREE.DataTexture(data,w,total,THREE.RGBAFormat,THREE.FloatType);
  tex.needsUpdate=true;
  return tex;
}

const HEAD=`
attribute vec4 skinIndex;attribute vec4 skinWeight;attribute vec4 aAnim;
uniform highp sampler2D uBones;
mat4 boneAt(float b,float row){int x=int(b)*3,y=int(row);
  vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);
  return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skinNow(){
  vec3 w=skinWeight.xyz/max(.0001,skinWeight.x+skinWeight.y+skinWeight.z);
  mat4 A=boneAt(skinIndex.x,aAnim.x)*w.x+boneAt(skinIndex.y,aAnim.x)*w.y+boneAt(skinIndex.z,aAnim.x)*w.z;
  if(aAnim.z<.004)return A;
  mat4 B=boneAt(skinIndex.x,aAnim.y)*w.x+boneAt(skinIndex.y,aAnim.y)*w.y+boneAt(skinIndex.z,aAnim.y)*w.z;
  return A*(1.-aAnim.z)+B*aAnim.z;}
`;

export function createCrowd(scene,assets) {
  const group=new THREE.Group();
  group.name='People';
  scene.add(group);
  const uViewer={value:new THREE.Vector3()},sets=new Map();
  const owned=[],strides={};
  let ready=false;
  assets.load('people.glb').then(gltf=>{
    if (!gltf) return;
    for (const name of PEOPLE) {
      const person=readPerson(gltf,name),bones=person.bones.map(({name:n,parent,at})=>({name:n,parent,at}));
      strides[name]={};
      const uBones={value:bake(bones,strides[name])};
      owned.push(uBones.value);
      const base=person.meshes[0].material;
      const lods=person.meshes.map((mesh,k)=>{
        const g=new THREE.BufferGeometry(),s=mesh.geometry;
        for (const [from,to] of [['position','position'],['normal','normal'],['uv','uv'],['skinIndex','skinIndex'],['skinWeight','skinWeight'],['_dye','aDye']]) if (s.attributes[from]) g.setAttribute(to,s.attributes[from]);
        g.setIndex(s.index);
        const band={value:new THREE.Vector4(...BANDS[k])};
        const material=new THREE.MeshStandardMaterial({map:base.map,roughness:.82,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.8});
        material.onBeforeCompile=sh=>{
          Object.assign(sh.uniforms,{uBones,uViewer,uBand:band});
          sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEAD}\nattribute vec4 aDye;attribute vec3 aShirt;attribute vec3 aHair;uniform vec3 uViewer;varying vec3 vDye;varying float vDist;`)
            .replace('#include <beginnormal_vertex>','mat4 skinM=skinNow();vec3 objectNormal=mat3(skinM)*normal;')
            .replace('#include <begin_vertex>',`vec3 transformed=(skinM*vec4(position,1.)).xyz;
              float part=floor(aDye.y*5.+.5);
              vDye=part>1.5&&part<2.5?aHair:mix(vec3(1.),aShirt,aDye.x);
              vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`);
          sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uBand;varying vec3 vDye;varying float vDist;')
            .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
              float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.)||dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.))discard;`)
            .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vDye;');
        };
        material.customProgramCacheKey=()=>'game-crowd';
        owned.push(material);
        return makeSet(g,material,k===0?10:24);
      });
      // One shadow caster per person type, the middle tier at every distance.
      const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
      depth.onBeforeCompile=sh=>{
        sh.uniforms.uBones=uBones;
        sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEAD}`).replace('#include <begin_vertex>','vec3 transformed=(skinNow()*vec4(position,1.)).xyz;');
      };
      depth.customProgramCacheKey=()=>'game-crowd-depth';
      const hidden=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
      const casterGeometry=lods[1].mesh.geometry.clone();
      const caster=makeSet(casterGeometry,hidden,32);
      caster.mesh.castShadow=true;caster.mesh.receiveShadow=false;caster.mesh.customDepthMaterial=depth;
      owned.push(depth,hidden);
      sets.set(name,{lods,caster,all:[...lods,caster]});
    }
    ready=true;
  });
  function makeSet(g,material,cap) {
    const geometry=g;
    geometry.setAttribute('aAnim',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4));
    geometry.setAttribute('aShirt',new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3));
    geometry.setAttribute('aHair',new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3));
    const mesh=new THREE.InstancedMesh(geometry,material,cap);
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;mesh.name='crowd';
    group.add(mesh);
    return {mesh,cap,n:0};
  }
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  const flag=(a,size,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
  function push(set,p) {
    if (set.n>=set.cap) return;
    const g=set.mesh.geometry,n=set.n++;
    m.toArray(set.mesh.instanceMatrix.array,n*16);
    g.attributes.aAnim.array.set(p.anim,n*4);g.attributes.aShirt.array.set(p.shirt,n*3);g.attributes.aHair.array.set(p.hair,n*3);
  }
  return {
    group,strideOf,strides,
    get ready() {return ready;},
    /** people: [{type,x,y,z,yaw,scale,anim:[rowA,rowB,mix,0],shirt,hair}] */
    draw(people,camera) {
      if (!ready) return;
      uViewer.value.copy(camera.position);
      for (const s of sets.values()) {for (const l of s.lods) l.n=0;s.caster.n=0;}
      for (let i=0;i<people.length;i++) {
        const p=people[i],d=hypot3(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z);
        if (d>BANDS[2][3]) continue;
        const s=sets.get(p.type);
        m.compose(v.set(p.x,p.y,p.z),q.setFromEuler(e.set(0,p.yaw,0)),sc.setScalar(p.scale));
        for (let k=0;k<3;k++) if (d>BANDS[k][0] && d<BANDS[k][3]) push(s.lods[k],p);
        push(s.caster,p);
      }
      for (const s of sets.values()) for (let j=0;j<s.all.length;j++) {
        const l=s.all[j];
        l.mesh.count=l.n;l.mesh.visible=l.n>0;
        if (!l.n) continue;
        const at=l.mesh.geometry.attributes;
        flag(l.mesh.instanceMatrix,16,l.n);flag(at.aAnim,4,l.n);flag(at.aShirt,3,l.n);flag(at.aHair,3,l.n);
      }
    },
    dispose() {scene.remove(group);for (const s of sets.values()) for (const l of [...s.lods,s.caster]) {l.mesh.geometry.dispose();l.mesh.dispose();}owned.forEach(o=>o.dispose());},
  };
}
