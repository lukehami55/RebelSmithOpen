// Skinned people. Motion is baked once into one bone texture for all bodies; the GPU blends two rows a person. Tiers cross-fade by dither exactly
// like vehicles. Every body comes with all its clothes; of those the ones worn are drawn, in the colours given (wardrobe.js). All bodies of a tier are
// one draw (many.js), however many different ones are about.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cinderHood,cinderMantle,distressEquipment} from './cinder.js';
import {readPerson} from './character.js';
import {BODIES,PEOPLE,onto,packed,plainDress,shown} from './wardrobe.js';
import {ARM_ROWS,EXTRA,bake,bakeOwn} from './motion.js';
import {LEDGER,Many,createLedger,createRuns} from './many.js';
import {hypot3} from '../core/math.js';
import {moves} from '../../render/moving.js';
import {workHelmet,breathingMask,tornCollar,salvageRig,INFECTED_PARS,INFECTED_SKIN} from './infected.js';

export {PEOPLE};
export {CLIPS,STEPS,STRIDE,armRow,blendClip,clipRow} from './motion.js';
const BANDS=[[-2,-1,8,10.5],[8,10.5,33,41],[33,41,190,220]],SHADE=12; // past SHADE metres a shadow is one of three figures'
const NAMES=Object.keys(BODIES),FIGURES=['man4','woman1','boy1'],BONES=23;
// Garments left off between two that are worn are drawn too if they are this few corners: one run instead of two, and the vertex shader drops them.
const GAP=600;

// A person's ten numbers of four in the ledger: place (3), clip rows and blend, the row before and the eyes, gaze and arms, seven colours and what is
// worn, then which body, its crown and neck, its eye and how far that is shut.
const PERSON=10;
const HEAD=`
${LEDGER}
attribute vec4 skinIndex;attribute vec4 skinWeight;attribute vec4 aDye;
uniform highp sampler2D uBones;
vec4 aAnim,aTransition,aLook,aTintB,aSelf;
bool worn(){return mod(floor(aTintB.w/exp2(floor(aDye.z*255.+.5))),2.)>.5;}
mat4 boneAt(float b,float row){int x=(int(aSelf.x)*${BONES}+int(b))*3,y=int(row);
  vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);
  return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
// Bones 5 to 9 and 14 to 18 are the arms; one that is busy hangs from the chest instead.
mat4 boneNow(float b,float row){
  float busy=b>4.5&&b<9.5?aLook.z:b>13.5&&b<18.5?aLook.w:-1.;
  mat4 M=boneAt(b,row);
  if(busy>=0.) {float k=min(1.,fract(busy)/.98);M=M*(1.-k)+boneAt(2.,row)*boneAt(b,floor(busy))*k;}
  return M;}
mat4 poseAt(float row, vec3 w) {
  mat4 M=boneNow(skinIndex.x,row)*w.x;
  if(w.y>.004) M+=boneNow(skinIndex.y,row)*w.y;
  if(w.z>.004) M+=boneNow(skinIndex.z,row)*w.z;
  return M;
}
mat4 skinNow(){
  vec3 w=skinWeight.xyz/max(.0001,skinWeight.x+skinWeight.y+skinWeight.z);
  mat4 A=poseAt(aAnim.x,w);
  if(aAnim.z>.004) A=A*(1.-aAnim.z)+poseAt(aAnim.y,w)*aAnim.z;
  if(aTransition.y>.004) A=A*(1.-aTransition.y)+poseAt(aTransition.x,w)*aTransition.y;
  return A;}
`;
// The head turns on the neck, and the eyes lead it.
const GAZE=`
vec3 uNeck,uEye;float uBlink;
vec3 turned(vec3 v,float yaw,float pitch){float c=cos(pitch),s=sin(pitch);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);c=cos(yaw);s=sin(yaw);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
void gaze(inout vec3 p,inout vec3 n,float part){
  if(part>3.5){vec3 e=vec3(p.x>0.?uEye.x:-uEye.x,uEye.yz);p=e+turned(p-e,aTransition.w,0.);n=turned(n,aTransition.w,0.);}
  // A blink: the skin over the eyeball slides down its curve.
  if(uBlink>0.&&part<.5){vec3 e=vec3(p.x>0.?uEye.x:-uEye.x,uEye.yz),r=p-e;float k=(1.-smoothstep(.017,.026,length(r)))*smoothstep(-.003,.004,r.y);if(k>0.)p=e+turned(r,0.,uBlink*k);}
  float w=dot(vec4(equal(skinIndex,vec4(4.))),skinWeight)+.4*dot(vec4(equal(skinIndex,vec4(3.))),skinWeight);
  if(w>.01&&(aLook.x!=0.||aLook.y!=0.)){p=uNeck+turned(p-uNeck,aLook.x*w,aLook.y*w);n=turned(n,aLook.x*w,aLook.y*w);}
}
`;
const WHO=`int who=whose();mat4 batchingMatrix=placeOf(who);
  aAnim=told(who+3);aTransition=told(who+4);aLook=told(who+5);aTintB=told(who+7);aSelf=told(who+8);
  if(!worn()){gl_Position=vec4(2.,2.,2.,1.);return;}
`;
/** The merged geometry's share of a shader: three's own batching left out for the ledger's. */
const batched=(src,pars,main)=>src.replace('#include <batching_pars_vertex>','').replace('#include <common>',`#include <common>\n${pars}`).replace('#include <batching_vertex>',main);

/** The motion of all bodies, baked by a worker: of(name) gives a promise, or null where there is no worker and the caller must do it. */
function bakery(bodies) {
  let worker=null;
  const waiting=new Map(),stop=()=>{worker?.terminate();worker=null;for (const [,{bones,done}] of waiting) done(bake(bones));waiting.clear();},made=new Map();
  try {
    if (typeof Worker!=='function' || typeof document==='undefined') throw 0;
    worker=new Worker(new URL('./motion-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{waiting.get(data.name)?.done(data);waiting.delete(data.name);};
    worker.onerror=stop;
    for (const {name,bones} of bodies) {made.set(name,new Promise(done=>waiting.set(name,{bones,done})));worker.postMessage({name,bones});}
  } catch {worker=null;made.clear();}
  return {of:name=>made.get(name) ?? null,end() {worker?.terminate();worker=null;waiting.clear();}};
}
/** extra: clips of a mode's own, [{frames,pose(poser,u)}], in the rows after the game's; crowd.own(i,t) finds their rows.
 *  gear: things of its own to wear, [{parts:[geometry with colours],bone:4 head or 2 chest,rough}]; who has them on names them in p.wears. */
export function createCrowd(scene,assets,{extra=[],gear=[]}={}) {
  const group=new THREE.Group();
  group.name='People';
  scene.add(group);
  // Whose shadow is drawn this frame: x, y, z, r of each (render/moving.js).
  const shades=new Float32Array(1024*4);
  let shaded=0;
  const standing=moves(group,push=>{for (let i=0;i<shaded;i+=4) push(shades[i],shades[i+1],shades[i+2],shades[i+3]);});
  const uViewer={value:new THREE.Vector3()},sets=new Map();
  const owned=[],strides={};
  let disposed=false;
  const ledger=createLedger([1024,1024,1024,1024,256]),TIERS=[0,1,2].map(k=>createRuns(ledger,ledger.first[k],1024)),cast=createRuns(ledger,ledger.first[3],1024),carried=createRuns(ledger,ledger.first[4],256);
  const uTold={value:ledger.texture},list=k=>({value:ledger.first[k]});
  owned.push(ledger.texture);
  // What the infected wear: few kinds at once and only in that mode, so instanced meshes of their own.
  const accessory=(parts,cap=96)=>{
    const geometry=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.81,vertexColors:!!geometry.attributes.color}),cap);
    mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.castShadow=true;mesh.receiveShadow=true;
    group.add(mesh);owned.push(mesh,geometry,mesh.material);
    return mesh;
  };
  // Things carried: all of them one geometry, each a run of it.
  const goods=[],thing=parts=>{const g=mergeGeometries(parts);goods.push(g);return goods.length-1;};
  // Things in the hand. Each hangs from the grip at its own origin.
  const tinted=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for (let i=0;i<n;i++) a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g.index?g.toNonIndexed():g;};
  const loop=(w,h,z)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-w,-h,z],[-w*.8,-h*.4,z*.7],[0,0,0],[w*.8,-h*.4,z*.7],[w,-h,z]].map(p=>new THREE.Vector3(...p))),10,.004,4);
  const pack=thing([new RoundedBoxGeometry(.3,.42,.15,1,.05),new RoundedBoxGeometry(.235,.17,.065,1,.028).translate(0,-.09,-.085),
    ...[-1,1].map(s=>new THREE.TorusGeometry(.18,.018,4,12).scale(.8,1.24,1).rotateY(Math.PI/2).translate(s*.105,0,.15))].map(g=>tinted(g,[1,1,1])));
  const phone=thing([tinted(new RoundedBoxGeometry(.074,.152,.009,1,.004),[.02,.02,.022]),tinted(new THREE.PlaneGeometry(.066,.142).rotateY(Math.PI).translate(0,0,-.0051),[.16,.2,.26])]);
  const shopping=thing([tinted(new THREE.BoxGeometry(.13,.34,.3,1,2,1).translate(0,-.37,0),[1,1,1]),tinted(loop(.07,.21,.055).rotateY(Math.PI/2),[.5,.45,.4]),tinted(loop(.07,.21,-.055).rotateY(Math.PI/2),[.5,.45,.4])]);
  const handbag=thing([tinted(new RoundedBoxGeometry(.11,.2,.29,1,.03).translate(0,-.29,0),[1,1,1]),tinted(loop(.1,.21,.0).rotateY(Math.PI/2),[.8,.8,.8]),tinted(new THREE.BoxGeometry(.02,.03,.04).translate(.055,-.24,0),[1.6,1.4,.9])]);
  const cup=thing([tinted(new THREE.CylinderGeometry(.041,.031,.115,14),[.86,.85,.82]),tinted(new THREE.CylinderGeometry(.0405,.035,.052,14).scale(1.04,1,1.04).translate(0,.005,0),[.3,.19,.1]),tinted(new THREE.CylinderGeometry(.043,.043,.012,14).translate(0,.062,0),[.05,.05,.05])]);
  const HELD={phone:[phone,'phone',[-.02,.035,.005],[.86,.25,0]],call:[phone,'call',[-.028,.03,0],[-.12,Math.PI/2,0]],shopping:[shopping,'bag',[-.018,-.02,0],[0,0,0]],handbag:[handbag,'bag',[-.018,-.02,0],[0,0,0]],cup:[cup,'cup',[-.036,.012,-.006],[0,0,0]]};
  const THING=4,wares=mergeGeometries(goods),wareRuns=goods.map((g,i)=>[goods.slice(0,i).reduce((n,q)=>n+q.attributes.position.count,0),g.attributes.position.count]);
  goods.forEach(g=>g.dispose());wares.setIndex(new THREE.BufferAttribute(Uint32Array.from({length:wares.attributes.position.count},(_,i)=>i),1));
  {
    const uniforms={uTold,uList:list(4)},of=material=>{material.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uniforms);
      sh.vertexShader=batched(sh.vertexShader,LEDGER,`int who=whose();mat4 batchingMatrix=placeOf(who);${material.isMeshDepthMaterial?'':'vColor.rgb*=told(who+3).rgb;'}`);};
      material.customProgramCacheKey=()=>'game-crowd-things';owned.push(material);return material;};
    const mesh=new Many(wares,of(new THREE.MeshStandardMaterial({roughness:.81,vertexColors:true})),carried,carried);
    mesh.customDepthMaterial=of(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));mesh.name='things';
    group.add(mesh);owned.push(wares);
  }
  const mantle=accessory(cinderMantle()),hood=accessory(cinderHood());
  const helmet=accessory(workHelmet()),mask=accessory(breathingMask()),collar=accessory(tornCollar());
  const salvage=accessory(salvageRig());
  const accessories=[mantle,hood,helmet,mask,collar,salvage];
  for(const mesh of [mantle,hood,helmet,mask,collar,salvage]) distressEquipment(mesh.material);
  const worn=gear.map(({parts,bone,rough=.6})=>{const mesh=accessory(parts,24);mesh.material.roughness=rough;accessories.push(mesh);return {mesh,bone};});
  const gearMatrix=new THREE.Matrix4(),color=new THREE.Color(),g16=gearMatrix.elements;
  const PACKS=[[.045,.05,.06],[.03,.035,.055],[.09,.1,.11],[.16,.045,.04],[.07,.1,.07]],WHITE=[1,1,1],BAGS=[[.62,.5,.36],[.8,.8,.78],[.3,.09,.08],[.05,.09,.16],[.85,.83,.78]],LEATHERS=[[.02,.016,.014],[.13,.06,.03],[.28,.17,.09],[.05,.02,.025]];
  /** Bone b of row `row`, weighed into the gear matrix. */
  const addRow=(s,b,row,k)=>{const d=s.held,o=(row*2+(b>>2))*12;for (let r=0;r<3;r++) for (let c=0;c<4;c++) g16[c*4+r]+=d[o+r*4+c]*k;};
  /** Where a thing on bone b (chest 2, head 4) is now, `rel` being where it sits at rest. */
  function hung(s,b,rel,p) {
    const [ra,rb,k]=p.anim,t=p.transition?.[1] ?? 0;
    g16.fill(0);g16[15]=1;
    addRow(s,b,ra,(1-k)*(1-t));if (k) addRow(s,b,rb,k*(1-t));if (t) addRow(s,b,p.transition[0],t);
    return gearMatrix.multiply(rel).premultiply(m);
  }
  function wear(mesh,s,b,rel,p,own=null) {
    if (mesh.count>=mesh.instanceMatrix.count) return;
    const at=hung(s,b,rel,p);
    if (own?.sway) at.multiply(own.sway);
    own?.at?.copy(at);
    mesh.setMatrixAt(mesh.count,at);
    if (mesh.geometry.attributes.color) color.setScalar(1);else color.fromArray(p.hair ?? [1,1,1]).multiplyScalar(.13);
    mesh.setColorAt(mesh.count++,color);
  }
  const told=ledger.data,place=(who,e)=>{for (let r=0,o=who*4;r<3;r++) for (let c=0;c<4;c++) told[o++]=e[c*4+r];};
  function carry(what,s,rel,p,tint=WHITE) {
    const who=ledger.room(THING);
    if (who<0) return;
    place(who,hung(s,2,rel,p).elements);
    for (let k=0;k<3;k++) told[who*4+12+k]=tint[k];
    carried.add(who,p.x,p.y+.9,p.z,2.2,wareRuns[what]);
  }
  let ready=false,motion=null;
  const loading=assets.load('people-2.glb').then(async gltf=>{
    if (!gltf || disposed) return;
    // One picture sent in a frame, so none of the first minute of play is held up by it (not where there are no frames: node). A page out of sight
    // has none either, so there the clock carries it on.
    const rest=typeof requestAnimationFrame==='function'?()=>new Promise(r=>{const late=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(late);r();});}):null;
    const renderer=assets.renderer,send=async t=>{renderer.initTexture(t);if (rest) await rest();};
    const bodies=NAMES.map(name=>{const person=readPerson(gltf,name);return {name,person,bones:person.bones.map(({name:n,parent,at})=>({name:n,parent,at}))};});
    motion=bakery(bodies);
    // One geometry for all bodies and tiers. In each body's part the triangles lie garment by garment, so that what is worn is a few runs of them.
    const meshes=bodies.flatMap(b=>b.person.meshes),sum=k=>meshes.reduce((n,o)=>n+(k==='index'?o.geometry.index:o.geometry.attributes.position).count,0),geometry=new THREE.BufferGeometry(),parts=new Map();
    for (const [from,to,size,T] of [['position','position',3,Float32Array],['normal','normal',4,Int8Array],['uv','uv',2,Uint16Array],['skinIndex','skinIndex',4,Uint8Array],['skinWeight','skinWeight',4,Uint8Array],['_dye','aDye',4,Uint8Array]]) {
      const a=new THREE.BufferAttribute(new T(sum('position')*size),size,T!==Float32Array && to!=='skinIndex');
      geometry.setAttribute(to,a);parts.set(from,a);
    }
    const corners=new Uint32Array(sum('index'));
    geometry.setIndex(new THREE.BufferAttribute(corners,1));geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);
    owned.push(geometry);
    let points=0,filled=0;
    /** One mesh into it: where each of its garments' corners begin and how many there are. */
    const pour=({geometry:g},groups)=>{
      for (const [from,to] of parts) {const a=g.attributes[from],raw=a.isInterleavedBufferAttribute?a.data.array:a.array;to.array.set(raw,points*to.itemSize);}
      const ix=g.index.array,dye=g.attributes._dye,d=dye.isInterleavedBufferAttribute?dye.data.array:dye.array,runs=new Int32Array(groups*2);
      for (let i=0;i<ix.length;i+=3) runs[d[ix[i]*4+2]*2+1]+=3;
      for (let k=0,o=filled;k<groups;k++) {runs[k*2]=o;o+=runs[k*2+1];}
      const next=Array.from({length:groups},(_,k)=>runs[k*2]);
      for (let i=0;i<ix.length;i+=3) {const k=d[ix[i]*4+2];for (let j=0;j<3;j++) corners[next[k]++]=ix[i+j]+points;}
      points+=g.attributes.position.count;filled+=ix.length;
      return runs;
    };
    const rows=EXTRA+extra.reduce((n,c)=>n+c.frames,0),bones=new THREE.DataTexture(null,BONES*3*NAMES.length,rows,THREE.RGBAFormat,THREE.FloatType);
    // The skin pictures as layers of one.
    const base=bodies[0].person.meshes[0].material,wardrobe=base.emissiveMap,folds=base.normalMap,size=base.map?.image ?? {width:1,height:1},skins=new THREE.DataArrayTexture(null,size.width,size.height,NAMES.length);
    Object.assign(skins,{colorSpace:THREE.SRGBColorSpace,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:base.map?.anisotropy ?? 1,generateMipmaps:true});
    // Room on the card first, filled a body at a time.
    for (const t of [bones,skins]) {t.source.dataReady=false;t.needsUpdate=true;owned.push(t);}
    if (renderer) for (const t of [bones,skins,wardrobe,folds]) {await send(t);if (disposed) return;}
    const spot=new THREE.Vector3();
    skins.generateMipmaps=false;
    for (const [body,{name,person,bones:skeleton}] of bodies.entries()) {
      const info=person.root.userData,made=motion.of(name) ?? bake(skeleton),{strides:steps,data}=made.then?await made:made;
      if (disposed) return;
      strides[name]=steps;
      const own=extra.length?bakeOwn(skeleton,extra):null,wide=BONES*12;
      if (renderer) {
        const one=new THREE.DataTexture(data,BONES*3,EXTRA,THREE.RGBAFormat,THREE.FloatType);
        renderer.copyTextureToTexture(one,bones,null,spot.set(body*BONES*3,0,0));
        if (own) renderer.copyTextureToTexture(new THREE.DataTexture(own,BONES*3,rows-EXTRA,THREE.RGBAFormat,THREE.FloatType),bones,null,spot.set(body*BONES*3,EXTRA,0));
        if (rest) await rest();
        if (body===NAMES.length-1) skins.generateMipmaps=true;
        renderer.copyTextureToTexture(person.meshes[0].material.map,skins,null,spot.set(0,0,body));
        if (rest) await rest();
        if (disposed) return;
      }
      const runs=person.meshes.map(mesh=>pour(mesh,info.groups.length)),at=k=>new THREE.Vector3(...skeleton.find(b=>b.name===k).at),crown=info.eyes[0][1]+.122,eye=info.eyes[0][0]>0?info.eyes[0]:info.eyes[1];
      // Of the baked rows only chest and head are asked for again here: things hang from them.
      const hangers=new Float32Array(rows*24);
      for (let r=0;r<rows;r++) for (const [i,b] of [2,4].entries()) {const from=r<EXTRA?data:own,o=((r<EXTRA?r:r-EXTRA)*BONES+b)*12;for (let k=0;k<12;k++) hangers[(r*2+i)*12+k]=from[o+k];}
      const chest=at('chest'),head=at('head'),tilt=new THREE.Euler(),grips={};
      for (const [k,[mesh,arm,offset,turn]] of Object.entries(HELD)) for (const side of 'LR') {
        // The grip, in the chest's own space: from the wrist along the hand of that arm's pose.
        const row=ARM_ROWS[arm]+(side==='R'?1:0),d=data,b=skeleton.findIndex(q=>q.name==='hand'+side),f=skeleton.findIndex(q=>q.name==='fingers'+side),o=row*wide+b*12;
        const h=new THREE.Vector3(...skeleton[b].at),n=new THREE.Vector3(...skeleton[f].at),grip=h.lerp(n,.92),v=new THREE.Vector3();
        v.set(d[o]*grip.x+d[o+1]*grip.y+d[o+2]*grip.z+d[o+3],d[o+4]*grip.x+d[o+5]*grip.y+d[o+6]*grip.z+d[o+7],d[o+8]*grip.x+d[o+9]*grip.y+d[o+10]*grip.z+d[o+11]);
        grips[k+side]={mesh,rel:new THREE.Matrix4().makeRotationFromEuler(tilt.set(turn[0],turn[1]*(side==='L'?1:-1),0)).setPosition(v.x+offset[0]*(side==='L'?1:-1),v.y+offset[1],v.z+offset[2])};
      }
      sets.set(name,{body,runs,info,crown,held:hangers,grips,self:[body,crown,head.y,head.z,...eye],
        hat:new THREE.Matrix4().makeTranslation(0,crown-.061,head.z),pack:new THREE.Matrix4().makeTranslation(0,chest.y-.015,chest.z-.176-(BODIES[name].heavy?.02:0))});
    }
    const uBones={value:bones},uSkins={value:skins},uFolds={value:folds};
    for (const k of [0,1,2]) {
      const band={value:new THREE.Vector4(...BANDS[k])},near=k===0,look=k<2;
      const material=new THREE.MeshStandardMaterial({map:wardrobe,roughness:.82,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.8});
      material.onBeforeCompile=sh=>{
        Object.assign(sh.uniforms,{uBones,uTold,uList:list(k),uViewer,uBand:band,uSkins,uFolds});
        sh.vertexShader=batched(sh.vertexShader,`${HEAD}${look?GAZE:''}
            uniform vec3 uViewer;flat varying float vBody;varying vec4 vRot;varying vec4 vDye;varying float vDist,vFade,vOpen;
            vec3 dyeOf(float f){vec3 c=floor(vec3(f/65536.,mod(f/256.,256.),mod(f,256.)))/255.;return c*c;}`,
            `${WHO}vec4 aTintA=told(who+6);float uCrown=aSelf.y;vBody=aSelf.x;${look?'uNeck=vec3(0.,aSelf.zw);vec4 last=told(who+9);uEye=last.xyz;uBlink=last.w;':''}`)
          .replace('#include <beginnormal_vertex>',`float part=floor(aDye.y*5.+.5),slot=floor(aDye.x*255.+.5);
            vec3 posed=position,objectNormal=normal;${look?'gaze(posed,objectNormal,part);':''}
            mat4 skinM=skinNow();objectNormal=mat3(skinM)*objectNormal;`)
          .replace('#include <begin_vertex>',`vec3 transformed=(skinM*vec4(posed,1.)).xyz;
            vDye=vec4(slot>6.5?vec3(1.):dyeOf(slot<.5?aTintA.x:slot<1.5?aTintA.y:slot<2.5?aTintA.z:slot<3.5?aTintA.w:slot<4.5?aTintB.x:slot<5.5?aTintB.y:aTintB.z),part);
            if(slot<6.5) vDye.rgb*=1.389; // the pictures keep the plain cloth at .72
            vOpen=aDye.w;
            vRot=vec4(position.x,position.y-uCrown,position.z,aAnim.w);
            vFade=aTransition.z;
            vDist=distance((modelMatrix*batchingMatrix)[3].xyz,uViewer);`)
          // What is worn over something else wins the depth test against it by a finger's breadth, so no skin or shirt tail comes through
          // where the cloth is drawn with few triangles: coat over top over trousers over skin, long hair over all of them.
          .replace('#include <project_vertex>',`#include <project_vertex>
            float low=position.y-uCrown,over=slot<.5?.011:slot<1.5?.004:slot<2.5?.002:slot<3.5?(low<-.27?.022:.002):slot<4.5?0.:slot<5.5?.02:slot<6.5?.014:(vDye.w<1.5&&low<-.3?.017:0.);
            vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.3,over*(1.+.05*vDist)/max(.3,-mvPosition.z))),1.);
            gl_Position.z=nearer.z/nearer.w*gl_Position.w;`);
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec4 uBand;uniform sampler2D uFolds;uniform mediump sampler2DArray uSkins;flat varying float vBody;varying vec4 vRot;varying vec4 vDye;varying float vDist,vFade,vOpen;\n${INFECTED_PARS}`)
          .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
            float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(dither<vFade||dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.)||dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.))discard;`)
          // Skin and eyes from this body's own picture, clothes, shoes and hair from the wardrobe's. Gradients taken outside the choice.
          .replace('#include <map_fragment>',`vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
            bool dressed=vDye.w>.5&&vDye.w<3.5;float vFabric=vDye.w>.5&&vDye.w<1.5?1.:0.;
            vec4 cloth=dressed?textureGrad(map,vMapUv,du,dv):vec4(textureGrad(uSkins,vec3(vMapUv,vBody),du,dv).rgb,1.);
            diffuseColor*=vec4(cloth.rgb*vDye.rgb,cloth.a);
            float ember=0.,rotGloss=.82;
            if(abs(vRot.w)>.5){
              ${INFECTED_SKIN}
            }`)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=vDye.w<.5?.56:vDye.w<1.5?.9:vDye.w<2.5?.72:vDye.w<3.5?.62:.12;
            if(abs(vRot.w)>.5)roughnessFactor=clamp(rotGloss,.29,.92);`)
          .replace('#include <normal_fragment_maps>',near?`#include <normal_fragment_maps>
            if(vFabric>.5){
              // Folds and seams, with the frame found from the picture's own gradients.
              vec3 fold=textureGrad(uFolds,vMapUv,du,dv).xyz*2.-1.,q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
              vec3 q1p=cross(q1,normal),q0p=cross(normal,q0),T=q1p*du.x+q0p*dv.x,B=q1p*du.y+q0p*dv.y;
              float det=max(dot(T,T),dot(B,B));
              if(det>0.){float sc=inversesqrt(det);normal=normalize(T*(fold.x*sc)-B*(fold.y*sc)+normal*fold.z);}
            }`:'#include <normal_fragment_maps>')
          .replace('#include <aomap_fragment>',`#include <aomap_fragment>
            // Armpits, chins, collars: less of the sky, and a little less of the sun.
            reflectedLight.indirectDiffuse*=vOpen;reflectedLight.indirectSpecular*=vOpen*vOpen;reflectedLight.directDiffuse*=.55+.45*vOpen;
            // Light comes a little way through skin: the shaded side of a face is warm, not grey.
            if(vDye.w<.5&&abs(vRot.w)<.5)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.055,.018,.01)*vOpen*dot(reflectedLight.indirectDiffuse,vec3(.5));`)
          .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
            totalEmissiveRadiance+=(vRot.w<0.?vec3(5.,.09,.02):vec3(3.8,.66,.11))*ember;`);
      };
      material.customProgramCacheKey=()=>'game-crowd'+k;
      owned.push(material);
      const mesh=new Many(geometry,material,TIERS[k],k===1?cast:null);
      mesh.name='crowd';
      if (k===1) {
        // Shadows: the middle tier near by; far off, the last tier of one of three figures stands for everybody. Cut-out hair casts whole.
        const depth=mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
        depth.onBeforeCompile=sh=>{
          Object.assign(sh.uniforms,{uBones,uTold,uList:list(3)});
          sh.vertexShader=batched(sh.vertexShader,HEAD,WHO).replace('#include <begin_vertex>','vec3 transformed=(skinNow()*vec4(position,1.)).xyz;');
          sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','').replace('#include <alphatest_fragment>','');
        };
        depth.customProgramCacheKey=()=>'game-crowd-depth';
        owned.push(depth);
      }
      group.add(mesh);
    }
    // Once on the card, the page's own copy of it is not needed again.
    for (const a of [geometry.index,...Object.values(geometry.attributes)]) a.onUpload(function() {this.array=new this.array.constructor(0);});
    // On a slow line this ends after play has begun: the shaders are made on the side before anybody is drawn.
    if (renderer) await renderer.compileAsync(group,new THREE.PerspectiveCamera(),scene).catch(()=>{});
    if (disposed) return;
    ready=true;motion.end();
  });
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),v=new THREE.Vector3(),sc=new THREE.Vector3();
  const flag=(a,size,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
  /** The runs of one tier of a body that show with these garments on. */
  function runsOf(s,tier,mask) {
    const all=s.runs[tier],out=[];
    for (let k=0;k<all.length/2;k++) {
      const n=all[k*2+1],o=all[k*2],e=out.length;
      if (!n || Math.floor(mask/2**k)%2===0) continue;
      if (e && o-out[e-2]-out[e-1]<=GAP) out[e-1]=o+n-out[e-2];else out.push(o,n);
    }
    return out;
  }
  /** An outfit as the shader reads it, worked out once. */
  function pressed(d) {
    const s=sets.get(d.type),on=type=>shown(sets.get(type).info.groups,type===d.type?d.wear:onto(type,d.wear)),b=BODIES[d.type],mask=on(d.type);
    d.told=[...[d.top,d.bottom,d.shoes,d.hair].map(packed),packed(d.skin.map(v=>v*.67)),packed(d.coat),packed(d.hat),mask];
    d.runs=[0,1,2].map(k=>runsOf(s,k,mask));
    d.figure=b.child?FIGURES[2]:b.woman?FIGURES[1]:FIGURES[0];
    const f=sets.get(d.figure);
    d.far=on(d.figure);d.shade=runsOf(f,2,d.far);d.tall=s.crown/f.crown;d.pressed=true;
  }
  /** Writes a person down as they stand (m), on their own body or a stand-in's: the first texel, or -1 when there is no room. */
  function tell(p,d,s,mask) {
    const who=ledger.room(PERSON),o=who*4+12,t=p.transition,g=p.gaze,h=p.arms,a=p.anim;
    if (who<0) return who;
    place(who,m.elements);
    told[o]=a[0];told[o+1]=a[1];told[o+2]=a[2];told[o+3]=a[3];
    told[o+4]=t?t[0]:0;told[o+5]=t?t[1]:0;told[o+6]=p.vanish ?? 0;told[o+7]=g?g[2]:0;
    told[o+8]=g?g[0]:0;told[o+9]=g?g[1]:0;told[o+10]=h?h[0]:-1;told[o+11]=h?h[1]:-1;
    for (let k=0;k<7;k++) told[o+12+k]=d.told[k];
    told[o+19]=mask;
    for (let k=0;k<7;k++) told[o+20+k]=s.self[k];
    // How far the lids are down: a fifth of a second, every few seconds.
    const u=(p.t+p.id*1.3)%(3.1+p.id%4*.8);
    told[o+27]=u<.2 && !a[3]?Math.sin(u*5*Math.PI)*.8:0;
    return who;
  }
  return {
    group,strides,loading,
    /** What is known of a body: crown and eye height, groups. */
    body:type=>sets.get(type)?.info,
    own(i,t,out=[0,0,0]) {
      let row=EXTRA;
      for (let k=0;k<i;k++) row+=extra[k].frames;
      const n=extra[i].frames,f=(t-Math.floor(t))*n,a=Math.floor(f);
      out[0]=row+a;out[1]=row+(a+1)%n;out[2]=f-a;
      return out;
    },
    get ready() {return ready;},
    /**
     * people: [{type,x,y,z,yaw,scale,anim:[rowA,rowB,mix,0],dress,gaze:[yaw,pitch,eyes],arms:[left,right],carry:[[thing,side,tint]],vanish?,
     *  tilt?:[pitch,roll] of the whole body about where it stands, wears?:[gear], own?:{gear:{sway: how it swings where it hangs, at: gets where it is}},
     *  loose?:{i: gear he has put down, matrix: where}}]
     * (vanish is death dissolve only, independent of clip blending). Without a dress: plain clothes in the shirt and hair colours given.
     */
    draw(people,camera) {
      if (!ready) return;
      uViewer.value.copy(camera.position);
      for(const mesh of accessories) mesh.count=0;
      ledger.begin();for (const t of TIERS) t.begin();cast.begin();carried.begin();shaded=0;
      for (let i=0;i<people.length;i++) {
        const p=people[i],d=hypot3(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z);
        if (d>BANDS[2][3]) continue;
        const s=sets.get(p.type),dress=p.dress ??= plainDress(p.type,p);
        if (!dress.pressed) pressed(dress);
        const wide=p.wide ?? 1;
        sc.set(p.scale*wide,p.scale,p.scale*wide);
        if (p.brute) {sc.x*=1.32;sc.z*=1.22;}
        m.compose(v.set(p.x,p.y+(p.state==='bus'?p.boardLift:0),p.z),q.setFromEuler(e.set(p.tilt?.[0] ?? 0,p.yaw,p.tilt?.[1] ?? 0)),sc);
        if (d<56 && p.pack) carry(pack,s,s.pack,p,PACKS[(p.id ?? 0)%PACKS.length]);
        if (d<45 && p.carry) for (const [thing,side] of p.carry) {
          // In the hand only while the arm is doing its part.
          const h=s.grips[thing+side],arm=p.arms?.[side==='L'?0:1] ?? -1;
          if (arm>=0 && arm-Math.floor(arm)>.5) carry(h.mesh,s,h.rel,p,h.mesh===shopping?BAGS[p.id%BAGS.length]:h.mesh===handbag?LEATHERS[p.id%LEATHERS.length]:WHITE);
        }
        if (p.wears && d<150) for (const i of p.wears) wear(worn[i].mesh,s,worn[i].bone,worn[i].bone===4?s.hat:s.pack,p,p.own?.[i]);
        if (p.loose && d<150) {const {mesh}=worn[p.loose.i];if (mesh.count<mesh.instanceMatrix.count) {mesh.setMatrixAt(mesh.count,p.loose.matrix);mesh.setColorAt(mesh.count++,color.setScalar(1));}}
        if (d<62 && p.brute && !(p.vanish>.5)) {
          wear(mantle,s,2,s.pack,p);
          wear(hood,s,4,s.hat,p);
        }
        if(d<48 && p.anim[3]>0 && !(p.vanish>.5)) {
          if(p.id%4===1) wear(helmet,s,4,s.hat,p);
          if(p.id%4===0) wear(mask,s,4,s.hat,p);
          if(p.id%4===2) wear(collar,s,2,s.pack,p);
          if(p.id%4===3) wear(salvage,s,2,s.pack,p);
        }
        const who=tell(p,dress,s,dress.told[7]);
        if (who<0) continue;
        // Upright, sitting or flat on the ground beside where they stood.
        const y=p.y+.9*p.scale,r=2.2*p.scale*(p.brute?1.3:1);
        for (let k=0;k<3;k++) if (d>BANDS[k][0] && d<BANDS[k][3]) TIERS[k].add(who,p.x,y,p.z,r,dress.runs[k]);
        if (p.vanish>.5) continue;
        if (shaded<shades.length) {shades[shaded++]=p.x;shades[shaded++]=y;shades[shaded++]=p.z;shades[shaded++]=r;}
        if (d<SHADE) {cast.add(who,p.x,y,p.z,r,dress.runs[1]);continue;}
        // As tall as they are, on the figure's own bones.
        const f=sets.get(dress.figure),k=dress.tall;
        m.scale(v.set(k,k,k));
        const stand=tell(p,dress,f,dress.far);
        if (stand>=0) cast.add(stand,p.x,y,p.z,r,dress.shade);
      }
      for (const mesh of accessories) {
        mesh.visible=mesh.count>0;
        if (mesh.visible) {flag(mesh.instanceMatrix,16,mesh.count);flag(mesh.instanceColor,3,mesh.count);}
      }
      for (const mesh of group.children) if (mesh.isBatchedMesh) mesh.visible=mesh.runs.n>0 || mesh.shade?.n>0;
      ledger.done();
    },
    dispose() {disposed=true;motion?.end();standing();scene.remove(group);owned.forEach(o=>o.dispose());},
  };
}
