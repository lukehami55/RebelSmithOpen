// Instanced skinned people. Motion is baked once into bone textures; the GPU blends two
// rows per instance. Tiers cross-fade by dither exactly like vehicles.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Poser,strideOf} from './pose.js';
import {seatPose} from './seated.js';
import {readPerson} from './character.js';
import {hypot3} from '../core/math.js';

export const PEOPLE=['man1','man2','man3','woman1','woman2'];
// clip: frames, seconds of natural loop (walk and run are driven by distance instead)
export const CLIPS={idle:[32,4.6],walk:[32,1],run:[24,1],cower:[12,1.4],fall:[22,1],talk:[32,5],sit:[18,5],shamble:[32,1],lunge:[24,1],rush:[24,1],stagger:[12,1],limp:[32,1],heave:[32,1]};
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
function bake(bones,stride,gear,height) {
  const poser=new Poser(bones),w=bones.length*3,data=new Float32Array(w*total*4),m=new THREE.Matrix4(),t=new THREE.Matrix4();
  const head=poser.index.get('head'),chest=poser.index.get('chest');
  const seat={hip:[0,.55,0],feet:0,yaw:0};
  stride.walk=measureStride(poser,1.35);stride.run=measureStride(poser,5);
  for (const [clip,[n,seconds]] of Object.entries(CLIPS)) for (let f=0;f<n;f++) {
    const u=f/n;
    if (clip==='idle') poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});
    else if (clip==='talk') {
      poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});
      const g=Math.sin(u*Math.PI*4),k=new THREE.Vector3(-.15,-.75,.5),q=new THREE.Vector3(.1+g*.12,.25+Math.cos(u*Math.PI*2)*.25,.9);
      poser.arm('R',k,q);poser.solve();
    }
    else if (clip==='sit') {
      seatPose(poser,seat,{time:u*Math.PI*2/1.6,steer:.7*Math.sin(u*Math.PI*2)});
      poser.root.y=seat.hip[1]-poser.offset[0].y;poser.solve();
    }
    else if (['shamble','lunge','rush','stagger','limp','heave'].includes(clip)) {
      const limp=clip==='limp',heavy=clip==='heave';
      const rush=clip==='rush',attack=clip==='lunge',wave=u*Math.PI*2,sway=Math.sin(wave);
      const flinch=clip==='stagger'?Math.sin(Math.sqrt(u)*Math.PI):0;
      // Contact at 0.42 s, after drawing the right shoulder back.
      const wind=attack?Math.max(0,Math.sin(Math.min(1,u/.43)*Math.PI)):0;
      const reach=attack?Math.exp(-((u-.48)**2)/.024):0;
      const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
      const gait=limp?u+.037*(1-Math.cos(wave)):u;
      poser.locomotion({speed:rush?4:heavy?2.1:clip==='shamble'||limp?1.65:0,phase:gait,lean:.18*sway,armsFree:0});
      if(limp) {
        poser.rot('spine',Z,-.23-.17*sway);
        poser.rot('head',Z,.65);
        poser.rot('spine',X,.16);
      }
      if(heavy) {
        poser.rot('chest',X,.16);
        poser.rot('spine',Y,.21*Math.sin(wave+1));
        poser.rot('head',Z,.27);
      }
      poser.rot('spine',X,.24+.36*reach-.24*wind-.62*flinch);
      poser.rot('chest',Y,.14*sway+.56*(wind-reach)+flinch*.28);
      poser.rot('chest',Z,.1+.09*sway);
      poser.rot('head',X,-.18-.27*flinch+.07*Math.sin(2*wave));
      poser.rot('head',Z,-.32+.13*sway);
      for (const side of 'LR') {
        const k=side==='L'?1:-1;
        const lift=limp?-.63*k:heavy?-.22:k<0?.92*wind+.62*reach:.23*reach;
        poser.arm(side,new THREE.Vector3(k*(.24+.36*wind),-.5+.26*k+.22*k*sway+lift,
          .57+k*sway*(rush?.78:.29)+reach-wind*.65-flinch*.7),new THREE.Vector3(-k*.13,.16+.25*k+lift,.84));
        poser.curl(side,.38+.22*sway);
      }
      poser.solve();
    }
    else if (clip==='walk') poser.locomotion({speed:1.35,phase:u,sway:0});
    else if (clip==='run') poser.locomotion({speed:5,phase:u,sway:0});
    else if (clip==='cower') poser.cower(u*seconds);
    else poser.fall(f/(n-1));
    for (let b=0;b<bones.length;b++) {
      m.makeRotationFromQuaternion(poser.wq[b]).setPosition(poser.wp[b]).multiply(t.makeTranslation(-poser.at[b].x,-poser.at[b].y,-poser.at[b].z));
      const e=m.elements,o=((ROWS[clip]+f)*w+b*3)*4;
      data.set([e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]],o);
      // The same rows drive accessories and the skinned mesh through fades.
      if (b===head || b===chest) {
        const base=b===head?t.makeTranslation(0,height-.061,poser.at[b].z):t.makeTranslation(0,poser.at[b].y-.015,poser.at[b].z-.176);
        gear[b===head?'hat':'pack'][ROWS[clip]+f]=m.clone().multiply(base);
      }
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
  const accessory=parts=>{
    const geometry=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.93}),96);
    mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.castShadow=true;
    group.add(mesh);owned.push(mesh,geometry,mesh.material);
    return mesh;
  };
  const hat=accessory([new THREE.SphereGeometry(1,12,7,0,Math.PI*2,0,Math.PI*.54).scale(.118,.119,.137),
    new THREE.CylinderGeometry(.123,.12,.052,12).scale(1,1,1.15)]);
  const pack=accessory([new RoundedBoxGeometry(.32,.42,.16,1,.05),
    new RoundedBoxGeometry(.255,.17,.065,1,.028).translate(0,-.09,-.09),
    ...[-1,1].map(s=>new THREE.TorusGeometry(.18,.018,4,12).scale(.8,1.24,1).rotateY(Math.PI/2).translate(s*.105,0,.15))]);
  // Asymmetric calcified growths follow the baked chest, including the fall.
  // The pack anchor is behind the spine, so the collar wraps toward +Z.
  const mantle=accessory(Array.from({length:24},(_,i)=>{
    const a=i*2.4,r=.045+.026*(1+Math.sin(i*7)),x=Math.sin(a)*.19;
    return new THREE.DodecahedronGeometry(r).scale(1,1.15+.48*Math.cos(a),.87)
      .rotateZ(-x*2.7).rotateY(a)
      .translate(x,.255+.054*Math.sin(i*4)+x*.24,.219+.154*Math.cos(a));
  }));
  const gearMatrix=new THREE.Matrix4(),color=new THREE.Color();
  function wear(mesh,rows,p) {
    if (mesh.count>=mesh.instanceMatrix.count) return;
    const [a,b,k]=p.anim,from=rows[a].elements,to=rows[b].elements;
    for (let i=0;i<16;i++) gearMatrix.elements[i]=from[i]+(to[i]-from[i])*k;
    mesh.setMatrixAt(mesh.count,gearMatrix.premultiply(m));
    if (mesh===mantle) color.setHex(0x834f40);
    else color.fromArray(mesh===hat?p.shirt:p.hair).multiplyScalar(mesh===hat?.68:.13);
    mesh.setColorAt(mesh.count++,color);
  }
  let ready=false;
  assets.load('people.glb').then(gltf=>{
    if (!gltf) return;
    for (const name of PEOPLE) {
      const person=readPerson(gltf,name),bones=person.bones.map(({name:n,parent,at})=>({name:n,parent,at}));
      strides[name]={};
      const gear={hat:[],pack:[]},geometry=person.meshes[0].geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const uBones={value:bake(bones,strides[name],gear,geometry.boundingBox.max.y)};
      owned.push(uBones.value);
      const base=person.meshes[0].material;
      const lods=person.meshes.map((mesh,k)=>{
        const g=new THREE.BufferGeometry(),s=mesh.geometry;
        for (const [from,to] of [['position','position'],['normal','normal'],['uv','uv'],['skinIndex','skinIndex'],['skinWeight','skinWeight'],['_dye','aDye']]) if (s.attributes[from]) g.setAttribute(to,s.attributes[from]);
        g.setIndex(s.index);
        const band={value:new THREE.Vector4(...BANDS[k])};
        const material=new THREE.MeshStandardMaterial({map:base.map,roughness:.82,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.8});
        material.onBeforeCompile=sh=>{
          Object.assign(sh.uniforms,{uBones,uViewer,uBand:band,uCrown:{value:geometry.boundingBox.max.y}});
          sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEAD}\nattribute vec4 aDye;attribute vec3 aShirt;attribute vec3 aHair;uniform vec3 uViewer;varying vec3 vDye;varying float vDist;`)
            .replace('#include <beginnormal_vertex>','mat4 skinM=skinNow();vec3 objectNormal=mat3(skinM)*normal;')
            .replace('varying vec3 vDye;', 'uniform float uCrown; varying vec4 vRot; varying vec3 vDye;')
            .replace('#include <begin_vertex>',`vec3 transformed=(skinM*vec4(position,1.)).xyz;
              float part=floor(aDye.y*5.+.5);
              vDye=part>1.5&&part<2.5?aHair:mix(vec3(1.),aShirt,aDye.x);
              vRot=vec4(position.x,position.y-uCrown,position.z,aAnim.w);
              vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`);
          sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uBand;varying vec3 vDye;varying float vDist;')
            .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
              float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.)||dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.))discard;`)
            .replace('varying vec3 vDye;', 'varying vec4 vRot; varying vec3 vDye;')
            .replace('#include <map_fragment>',`#include <map_fragment>
              diffuseColor.rgb*=vDye;
              float ember=0.;
              if(abs(vRot.w)>.5){
                // Bind-space mottling sticks to the skin as the bones move.
                vec3 p=vRot.xyz;
                vec3 grain=fract(floor(p*126.)*vec3(.1031,.103,.0973));
                grain+=dot(grain,grain.yzx+33.33);
                float fleck=fract((grain.x+grain.y)*grain.z);
                float stain=sin(p.y*39.+vRot.w+sin(p.x*82.))+sin(p.z*48.+p.x*27.)+fleck;
                vec3 base=diffuseColor.rgb;
                float grey=dot(base,vec3(.27,.63,.1));
                base=mix(base,grey*vec3(.83,.92,.85),.69)*(.66+.35*fleck);
                float bruise=smoothstep(1.18,2.28,stain);
                base=mix(base,vec3(.087,.009,.004),bruise*.84);
                float seam=abs(sin(42.*p.x+17.*p.y+sin(61.*p.y)+vRot.w));
                base*=1.-.57*(1.-smoothstep(.018,.11,seam))*bruise;
                if(vRot.w<0.) base=mix(base,vec3(.085,.025,.012),.57);
                float eye=length(vec2(abs(p.x)-.032,(p.y+.122)*1.65));
                float face=smoothstep(.065,.12,p.z);
                float socket=1.-smoothstep(.013,.055,eye);
                float mouth=length(vec2(p.x,1.62*(p.y+.192+.004*sin(87.*p.x))));
                float jaw=(1.-smoothstep(.028,.05,mouth))*face;
                float teeth=step(.62,fract((p.x+.1)*111.))*(1.-smoothstep(.013,.027,abs(p.y+.187)));
                base*=1.-.94*face*socket;
                base=mix(base,vec3(.012,.005,.004)+teeth*vec3(.19,.14,.09),jaw);
                ember=face*(1.-smoothstep(.004,.012,eye)+.005*socket);
                diffuseColor.rgb=base;
              }`)
            .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
              totalEmissiveRadiance+=(vRot.w<0.?vec3(5.,.09,.02):vec3(3.8,.66,.11))*ember;`);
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
      sets.set(name,{lods,caster,gear,all:[...lods,caster]});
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
      hat.count=pack.count=mantle.count=0;
      for (const s of sets.values()) {for (const l of s.lods) l.n=0;s.caster.n=0;}
      for (let i=0;i<people.length;i++) {
        const p=people[i],d=hypot3(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z);
        if (d>BANDS[2][3]) continue;
        const s=sets.get(p.type);
        sc.setScalar(p.scale);
        if (p.brute) {sc.x*=1.32;sc.z*=1.22;}
        m.compose(v.set(p.x,p.y+(p.state==='bus'?p.boardLift:0),p.z),q.setFromEuler(e.set(0,p.yaw,0)),sc);
        if (d<56 && p.hat) wear(hat,s.gear.hat,p);
        if (d<56 && p.pack) wear(pack,s.gear.pack,p);
        if (d<56 && p.brute) wear(mantle,s.gear.pack,p);
        for (let k=0;k<3;k++) if (d>BANDS[k][0] && d<BANDS[k][3]) push(s.lods[k],p);
        push(s.caster,p);
      }
      for (const mesh of [hat,pack,mantle]) {
        mesh.visible=mesh.count>0;
        if (mesh.visible) {flag(mesh.instanceMatrix,16,mesh.count);flag(mesh.instanceColor,3,mesh.count);}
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
