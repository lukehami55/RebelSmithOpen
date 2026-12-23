// Instanced skinned people. Motion is baked once into bone textures; the GPU blends two
// rows per instance. Tiers cross-fade by dither exactly like vehicles. Each body carries all its clothes; an instance says which it wears
// and in what colours (wardrobe.js), where it looks, and what its arms are busy with.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Poser,strideOf} from './pose.js';
import {GAITS,gaitFor} from './gait.js';
import {FALLS,RISES,tumble} from './tumble.js';
import {ARMS,busyArm} from './arms.js';
import {cinderHood,cinderMantle,distressEquipment} from './cinder.js';
import {seatPose} from './seated.js';
import {readPerson} from './character.js';
import {BODIES,PEOPLE,onto,packed,plainDress,shown} from './wardrobe.js';
import {hypot3} from '../core/math.js';
import {workHelmet,breathingMask,tornCollar,salvageRig,INFECTED_PARS,INFECTED_SKIN} from './infected.js';

export {PEOPLE};
// clip: frames, seconds of natural loop (walks and runs are driven by distance instead)
export const CLIPS={idle:[32,4.6],walk:[32,1],run:[24,1],cower:[12,1.4],fall:[22,1],talk:[32,5],sit:[18,5],shamble:[32,1],lunge:[24,1],rush:[24,1],stagger:[12,1],limp:[32,1],heave:[32,1]};
CLIPS.pitchForward=[24,1];
Object.assign(CLIPS,{brisk:[32,1],stroll:[32,1],amble:[32,1],hobble:[32,1],jog:[28,1],rest:[32,6.4],chat:[32,6.2],flinch:[14,.55]});
// Falls and getting up, each played once; seconds.
for (const k of Object.keys(FALLS)) CLIPS[k]=[30,1.15];
for (const k of Object.keys(RISES)) CLIPS[k]=[40,2.7];
/** Clips moved by the ground covered: feet and speed go together. */
export const STEPS=new Set(Object.keys(GAITS));
const once=clip=>clip==='fall' || clip==='pitchForward' || clip==='flinch' || clip in FALLS || clip in RISES;
const BANDS=[[-2,-1,8,10.5],[8,10.5,33,41],[33,41,190,220]],SHADE=12; // past SHADE metres a shadow is one of three figures'
const ROWS={};
let total=0;
for (const [k,[n]] of Object.entries(CLIPS)) {ROWS[k]=total;total+=n;}
export const clipRow=(clip,t,out=[0,0,0])=>{ // two rows and a blend for phase t 0..1 (into out: a frame's people make no arrays)
  const n=CLIPS[clip][0],end=once(clip),f=end?Math.min(1,t)*(n-1):(t-Math.floor(t))*n,i=Math.floor(f);
  out[0]=ROWS[clip]+i;out[1]=ROWS[clip]+(end?Math.min(n-1,i+1):(i+1)%n);out[2]=f-i;
  return out;
};

// What an arm is busy with: one row a side each, held relative to the chest whatever the legs are at.
const ARM_ROWS={};
for (const [i,k] of Object.keys(ARMS).entries()) ARM_ROWS[k]=total+i*2;
const armRows=Object.keys(ARMS).length*2,EXTRA=total+armRows;
/** The number an instance gives for an arm that is busy (side L or R, how far: 0..1), or -1. */
export const armRow=(what,side,k=1)=>what && k>.01?ARM_ROWS[what]+(side==='R'?1:0)+Math.min(.98,k*.98):-1;

// On a change of action, retain the dominant pose for a short ease-out.
// One extra bone lookup only during a blend. Gear and shadows use it too.
export function blendClip(body,clip,phase,dt) {
  const from=body.transition ??= [0,0],a=body.anim;
  if (body.clip && body.clip!==clip) {
    if (from[1]<.5) from[0]=a[a[2]<.5?0:1];
    body.blend=1;
  }
  body.clip=clip;
  const duration=clip==='stagger'?.065:once(clip)?.16:.125;
  const t=body.blend=Math.max(0,(body.blend || 0)-dt/duration);
  from[1]=t*t*(3-2*t);
  clipRow(clip,phase,a);
}

/** How far the ground passes under a planted foot in one cycle of a clip: play it at speed/stride and nothing slides. */
export const STRIDE=Object.fromEntries(Object.entries(GAITS).map(([k,g])=>[k,g.stride]));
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
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
/** Every clip of one body as rows of bone matrices (3 texels a bone), a clip at a time so the work can be spread over frames. */
function* bake(bones,stride,extra,out) {
  const poser=new Poser(bones),w=bones.length*3,rows=EXTRA+extra.reduce((n,c)=>n+c.frames,0),data=new Float32Array(w*rows*4),m=new THREE.Matrix4(),t=new THREE.Matrix4();
  const seat={hip:[0,.55,0],feet:0,yaw:0};
  /** The pose as it stands, as one row. */
  const keep=row=>{
    for (let b=0;b<bones.length;b++) {
      m.makeRotationFromQuaternion(poser.wq[b]).setPosition(poser.wp[b]).multiply(t.makeTranslation(-poser.at[b].x,-poser.at[b].y,-poser.at[b].z));
      const e=m.elements;
      data.set([e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]],(row*w+b*3)*4);
    }
  };
  for (const [clip,[n,seconds]] of Object.entries(CLIPS)) {
    const gait=STEPS.has(clip)?gaitFor(poser,GAITS[clip]):null;
    if (gait) stride[clip]=gait.stride;
    for (let f=0;f<n;f++) {
      const u=f/n;
      if (gait) gait.pose(u);
      else if (clip==='idle') poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});
      else if (clip==='rest' || clip==='chat' || clip==='talk') stand(poser,clip,u);
      else if (clip==='flinch') flinch(poser,f/(n-1));
      else if (clip in FALLS) tumble(poser,FALLS[clip],f/(n-1));
      else if (clip in RISES) tumble(poser,RISES[clip],f/(n-1));
      else if (clip==='sit') {
        seatPose(poser,seat,{time:u*Math.PI*2/1.6,steer:.7*Math.sin(u*Math.PI*2)});
        poser.root.y=seat.hip[1]-poser.offset[0].y;poser.solve();
      }
      else if (['shamble','lunge','rush','stagger','limp','heave'].includes(clip)) infected(poser,clip,u);
      else if (clip==='cower') poser.cower(u*seconds);
      else poser.fall(f/(n-1),clip==='pitchForward'?-1:1);
      keep(ROWS[clip]+f);
    }
    yield;
  }
  for (const name of Object.keys(ARMS)) for (const side of 'LR') {
    poser.reset();poser.solve();busyArm(poser,side,name);
    keep(ARM_ROWS[name]+(side==='R'?1:0));
  }
  let at=EXTRA;
  for (const c of extra) for (let f=0;f<c.frames;f++) {c.pose(poser,f/c.frames);keep(at++);}
  const tex=out.value=new THREE.DataTexture(data,w,rows,THREE.RGBAFormat,THREE.FloatType);
  tex.needsUpdate=true;
}
/** Standing about: the weight on one hip and then the other; or in talk, the hands going with the words. */
function stand(poser,clip,u) {
  const wave=u*Math.PI*2;
  poser.locomotion({speed:0,sway:wave/1.7});
  // Hip out over the straight leg, the other knee slack, shoulders level again above it.
  const side=clip==='talk'?-1:1,k=clip==='talk'?.7:1+.12*Math.sin(wave),slack=side>0?'R':'L';
  poser.rot('hips',Z,-side*.075*k);poser.rot('spine',Z,side*.09*k);poser.rot('chest',Z,side*.03*k);poser.rot('hips',Y,side*.08);
  for (const s of 'LR') poser.get('thigh'+s).premultiply(new THREE.Quaternion().setFromAxisAngle(Z,side*.075*k));
  poser.rot('thigh'+slack,X,-.24*k);poser.rot('shin'+slack,X,.42*k);poser.rot('foot'+slack,X,-.17*k);
  poser.root.x+=side*.022*k;
  if (clip!=='rest') {
    const beat=Math.sin(wave*2),other=Math.sin(wave*3+1),both=.5+.5*Math.sin(wave);
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    if (clip==='talk') {poser.arm('R',V(-.2,-.85,.34),V(.08+beat*.2,.2+other*.18,.95));poser.arm('L',V(.2,-.95,.1+.12*both),V(-.15,-.5+.55*both,.8));}
    else {poser.arm('L',V(.24,-.86,.3),V(-.1-other*.16,.26+beat*.16,.92));poser.arm('R',V(-.24,-.9,-.06),V(.12,-.92,.36));}
    poser.curl('L',.35);poser.curl('R',.35);
    poser.rot('head',X,.05*beat);poser.rot('head',Y,.06*other);
  }
  poser.ground();
}
/** A start at a bang or a near miss: shoulders up, head down, arms in, knees give. u 0..1 */
function flinch(poser,u) {
  const k=Math.sin(Math.min(1,u*2.4)*Math.PI/2)*(1-Math.max(0,(u-.45)/.55))**1.4;
  poser.locomotion({speed:0,sway:0});
  poser.rot('spine',X,.24*k);poser.rot('chest',X,.16*k);poser.rot('neck',X,.14*k);poser.rot('head',X,.16*k);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,u0=poser.get('upperarm'+side).clone(),f0=poser.get('forearm'+side).clone(),h0=poser.get('hand'+side).clone();
    poser.arm(side,new THREE.Vector3(s*.3,-.72,.55),new THREE.Vector3(-s*.35,.62,.62));
    poser.get('upperarm'+side).slerpQuaternions(u0,poser.get('upperarm'+side).clone(),k);poser.get('forearm'+side).slerpQuaternions(f0,poser.get('forearm'+side).clone(),k);poser.get('hand'+side).slerpQuaternions(h0,poser.get('hand'+side).clone(),k);
    poser.get('clavicle'+side).setFromAxisAngle(Z,s*.22*k);
    poser.rot('thigh'+side,X,-.34*k);poser.rot('shin'+side,X,.62*k);poser.rot('foot'+side,X,-.28*k);
  }
  poser.ground();
}
function infected(poser,clip,u) {
  const limp=clip==='limp',heavy=clip==='heave';
  const rush=clip==='rush',attack=clip==='lunge',wave=u*Math.PI*2,sway=Math.sin(wave);
  const flinch=clip==='stagger'?Math.sin(Math.sqrt(u)*Math.PI):0;
  // Contact at 0.42 s, after drawing the right shoulder back.
  const wind=attack?Math.max(0,Math.sin(Math.min(1,u/.43)*Math.PI)):0;
  const reach=attack?Math.exp(-((u-.48)**2)/.024):0;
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

const HEAD=`
attribute vec4 skinIndex;attribute vec4 skinWeight;attribute vec4 aAnim;attribute vec4 aTransition;attribute vec4 aLook;attribute vec4 aDye;attribute vec4 aTintB;
uniform highp sampler2D uBones;
bool worn(){return mod(floor(aTintB.w/exp2(floor(aDye.z*255.+.5))),2.)>.5;}
mat4 boneAt(float b,float row){int x=int(b)*3,y=int(row);
  vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);
  return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
// Bones 5 to 9 and 14 to 18 are the arms; one that is busy hangs from the chest instead.
mat4 boneNow(float b,float row){
  float busy=b>4.5&&b<9.5?aLook.z:b>13.5&&b<18.5?aLook.w:-1.;
  if(busy<0.) return boneAt(b,row);
  mat4 held=boneAt(2.,row)*boneAt(b,floor(busy));
  float k=fract(busy)/.98;
  return k>.99?held:boneAt(b,row)*(1.-k)+held*k;}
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
uniform vec3 uNeck,uEye;
vec3 turned(vec3 v,float yaw,float pitch){float c=cos(pitch),s=sin(pitch);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);c=cos(yaw);s=sin(yaw);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
void gaze(inout vec3 p,inout vec3 n,float part){
  if(part>3.5){vec3 e=vec3(p.x>0.?uEye.x:-uEye.x,uEye.yz);p=e+turned(p-e,aTransition.w,0.);n=turned(n,aTransition.w,0.);}
  float w=dot(vec4(equal(skinIndex,vec4(4.))),skinWeight)+.4*dot(vec4(equal(skinIndex,vec4(3.))),skinWeight);
  if(w>.01&&(aLook.x!=0.||aLook.y!=0.)){p=uNeck+turned(p-uNeck,aLook.x*w,aLook.y*w);n=turned(n,aLook.x*w,aLook.y*w);}
}
`;
const GONE='if(!worn()){gl_Position=vec4(2.,2.,2.,1.);return;}';

/** extra: clips of a mode's own, [{frames,pose(poser,u)}], in the rows after the game's; crowd.own(i,t) finds their rows. */
export function createCrowd(scene,assets,{extra=[]}={}) {
  const group=new THREE.Group();
  group.name='People';
  scene.add(group);
  const uViewer={value:new THREE.Vector3()},sets=new Map();
  const owned=[],strides={};
  let disposed=false;
  const accessory=(parts,cap=96)=>{
    const geometry=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.81,vertexColors:!!geometry.attributes.color}),cap);
    mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.castShadow=true;
    group.add(mesh);owned.push(mesh,geometry,mesh.material);
    return mesh;
  };
  const pack=accessory([new RoundedBoxGeometry(.3,.42,.15,1,.05),
    new RoundedBoxGeometry(.235,.17,.065,1,.028).translate(0,-.09,-.085),
    ...[-1,1].map(s=>new THREE.TorusGeometry(.18,.018,4,12).scale(.8,1.24,1).rotateY(Math.PI/2).translate(s*.105,0,.15))]);
  // Things in the hand. Each hangs from the grip at its own origin.
  const tinted=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for (let i=0;i<n;i++) a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g.index?g.toNonIndexed():g;};
  const loop=(w,h,z)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-w,-h,z],[-w*.8,-h*.4,z*.7],[0,0,0],[w*.8,-h*.4,z*.7],[w,-h,z]].map(p=>new THREE.Vector3(...p))),10,.004,4);
  const phone=accessory([tinted(new RoundedBoxGeometry(.074,.152,.009,1,.004),[.02,.02,.022]),tinted(new THREE.PlaneGeometry(.066,.142).rotateY(Math.PI).translate(0,0,-.0051),[.16,.2,.26])],48);
  const shopping=accessory([tinted(new THREE.BoxGeometry(.13,.34,.3,1,2,1).translate(0,-.37,0),[1,1,1]),tinted(loop(.07,.21,.055).rotateY(Math.PI/2),[.5,.45,.4]),tinted(loop(.07,.21,-.055).rotateY(Math.PI/2),[.5,.45,.4])],48);
  const handbag=accessory([tinted(new RoundedBoxGeometry(.11,.2,.29,1,.03).translate(0,-.29,0),[1,1,1]),tinted(loop(.1,.21,.0).rotateY(Math.PI/2),[.8,.8,.8]),tinted(new THREE.BoxGeometry(.02,.03,.04).translate(.055,-.24,0),[1.6,1.4,.9])],48);
  const cup=accessory([tinted(new THREE.CylinderGeometry(.041,.031,.115,14),[.86,.85,.82]),tinted(new THREE.CylinderGeometry(.0405,.035,.052,14).scale(1.04,1,1.04).translate(0,.005,0),[.3,.19,.1]),tinted(new THREE.CylinderGeometry(.043,.043,.012,14).translate(0,.062,0),[.05,.05,.05])],48);
  const HELD={phone:[phone,'phone',[-.02,.035,.005],[.86,.25,0]],call:[phone,'call',[-.028,.03,0],[-.12,Math.PI/2,0]],shopping:[shopping,'bag',[-.018,-.02,0],[0,0,0]],handbag:[handbag,'bag',[-.018,-.02,0],[0,0,0]],cup:[cup,'cup',[-.036,.012,-.006],[0,0,0]]};
  const mantle=accessory(cinderMantle()),hood=accessory(cinderHood());
  const helmet=accessory(workHelmet()),mask=accessory(breathingMask()),collar=accessory(tornCollar());
  const salvage=accessory(salvageRig());
  const accessories=[pack,phone,shopping,handbag,cup,mantle,hood,helmet,mask,collar,salvage];
  for(const mesh of [mantle,hood,helmet,mask,collar,salvage]) distressEquipment(mesh.material);
  const gearMatrix=new THREE.Matrix4(),color=new THREE.Color(),g16=gearMatrix.elements;
  const PACKS=[[.045,.05,.06],[.03,.035,.055],[.09,.1,.11],[.16,.045,.04],[.07,.1,.07]],BAGS=[[.62,.5,.36],[.8,.8,.78],[.3,.09,.08],[.05,.09,.16],[.85,.83,.78]],LEATHERS=[[.02,.016,.014],[.13,.06,.03],[.28,.17,.09],[.05,.02,.025]];
  /** Bone b of row `row`, weighed into the gear matrix. */
  const addRow=(s,b,row,k)=>{const d=s.data,o=(row*s.width+b*3)*4;for (let r=0;r<3;r++) for (let c=0;c<4;c++) g16[c*4+r]+=d[o+r*4+c]*k;};
  /** A thing carried on a bone, `rel` being where it sits at rest. */
  function wear(mesh,s,b,rel,p,tint=null) {
    if (mesh.count>=mesh.instanceMatrix.count) return;
    const [ra,rb,k]=p.anim,t=p.transition?.[1] ?? 0;
    g16.fill(0);g16[15]=1;
    addRow(s,b,ra,(1-k)*(1-t));if (k) addRow(s,b,rb,k*(1-t));if (t) addRow(s,b,p.transition[0],t);
    mesh.setMatrixAt(mesh.count,gearMatrix.multiply(rel).premultiply(m));
    if (tint) color.fromArray(tint);else if (mesh.geometry.attributes.color) color.setScalar(1);else color.fromArray(p.hair ?? [1,1,1]).multiplyScalar(.13);
    mesh.setColorAt(mesh.count++,color);
  }
  let ready=false;
  const loading=assets.load('people.glb').then(async gltf=>{
    if (!gltf || disposed) return;
    // A little of the baking at a time, so the first minute of play has no frame held up by it (not where there are no frames: node).
    const rest=typeof requestAnimationFrame==='function'?()=>new Promise(r=>setTimeout(r,8)):null;
    const renderer=assets.renderer,sent=new Set(),send=async t=>{if (t && !sent.has(t) && renderer?.initTexture) {sent.add(t);renderer.initTexture(t);if (rest) await rest();}};
    let began=performance.now();
    for (const name of Object.keys(BODIES)) {
      const person=readPerson(gltf,name),info=person.root.userData,bones=person.bones.map(({name:n,parent,at})=>({name:n,parent,at}));
      strides[name]={};
      const uBones={value:null},job=bake(bones,strides[name],extra,uBones);
      while (!job.next().done) if (rest && performance.now()-began>5) {await rest();if (disposed) return;began=performance.now();}
      owned.push(uBones.value);
      const at=k=>new THREE.Vector3(...bones.find(b=>b.name===k).at),crown=info.eyes[0][1]+.122,eye=info.eyes[0][0]>0?info.eyes[0]:info.eyes[1];
      const base=person.meshes[0].material,wardrobe=base.emissiveMap,folds=base.normalMap;
      if (renderer) for (const t of [base.map,wardrobe,folds,uBones.value]) await send(t);
      if (disposed) return;
      const lods=person.meshes.map((mesh,k)=>{
        const g=new THREE.BufferGeometry(),s=mesh.geometry;
        for (const [from,to] of [['position','position'],['normal','normal'],['uv','uv'],['skinIndex','skinIndex'],['skinWeight','skinWeight'],['_dye','aDye']]) if (s.attributes[from]) g.setAttribute(to,s.attributes[from]);
        g.setIndex(s.index);
        const band={value:new THREE.Vector4(...BANDS[k])};
        const material=new THREE.MeshStandardMaterial({map:base.map,roughness:.82,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.8});
        const near=k===0,look=k<2;
        material.onBeforeCompile=sh=>{
          Object.assign(sh.uniforms,{uBones,uViewer,uBand:band,uCrown:{value:crown},uNeck:{value:at('head')},uEye:{value:new THREE.Vector3(...eye)},uWardrobe:{value:wardrobe},uFolds:{value:folds}});
          sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEAD}${look?GAZE:''}
              attribute vec4 aTintA;uniform vec3 uViewer;uniform float uCrown;varying vec4 vRot;varying vec4 vDye;varying float vDist,vFade,vOpen;
              vec3 dyeOf(float f){vec3 c=floor(vec3(f/65536.,mod(f/256.,256.),mod(f,256.)))/255.;return c*c;}`)
            .replace('void main() {',`void main() {${GONE}`)
            .replace('#include <beginnormal_vertex>',`float part=floor(aDye.y*5.+.5),slot=floor(aDye.x*255.+.5);
              vec3 posed=position,objectNormal=normal;${look?'gaze(posed,objectNormal,part);':''}
              mat4 skinM=skinNow();objectNormal=mat3(skinM)*objectNormal;`)
            .replace('#include <begin_vertex>',`vec3 transformed=(skinM*vec4(posed,1.)).xyz;
              vDye=vec4(slot>6.5?vec3(1.):dyeOf(slot<.5?aTintA.x:slot<1.5?aTintA.y:slot<2.5?aTintA.z:slot<3.5?aTintA.w:slot<4.5?aTintB.x:slot<5.5?aTintB.y:aTintB.z),part);
              if(slot<6.5) vDye.rgb*=1.389; // the pictures keep the plain cloth at .72
              vOpen=aDye.w;
              vRot=vec4(position.x,position.y-uCrown,position.z,aAnim.w);
              vFade=aTransition.z;
              vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`)
            // What is worn over something else wins the depth test against it by a finger's breadth, so no skin or shirt tail comes through
            // where the cloth is drawn with few triangles: coat over top over trousers over skin, long hair over all of them.
            .replace('#include <project_vertex>',`#include <project_vertex>
              float low=position.y-uCrown,over=slot<.5?.011:slot<1.5?.004:slot<2.5?.002:slot<3.5?(low<-.27?.022:.002):slot<4.5?0.:slot<5.5?.02:slot<6.5?.014:(vDye.w<1.5&&low<-.3?.017:0.);
              vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.3,over*(1.+.05*vDist)/max(.3,-mvPosition.z))),1.);
              gl_Position.z=nearer.z/nearer.w*gl_Position.w;`);
          sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec4 uBand;uniform sampler2D uWardrobe,uFolds;varying vec4 vRot;varying vec4 vDye;varying float vDist,vFade,vOpen;\n${INFECTED_PARS}`)
            .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
              float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(dither<vFade||dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.)||dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.))discard;`)
            // Skin and eyes from this body's own picture, clothes, shoes and hair from the wardrobe's. Gradients taken outside the choice.
            .replace('#include <map_fragment>',`vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
              bool dressed=vDye.w>.5&&vDye.w<3.5;float vFabric=vDye.w>.5&&vDye.w<1.5?1.:0.;
              vec4 cloth=dressed?textureGrad(uWardrobe,vMapUv,du,dv):vec4(textureGrad(map,vMapUv,du,dv).rgb,1.);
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
        material.customProgramCacheKey=()=>'game-crowd'+Math.min(2,k);
        owned.push(material);
        return makeSet(g,material,near?10:20);
      });
      // Shadows: the middle tier near by; far off, the last tier of one of three figures stands for everybody.
      const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
      depth.onBeforeCompile=sh=>{
        sh.uniforms.uBones=uBones;
        sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEAD}`).replace('void main() {',`void main() {${GONE}`).replace('#include <begin_vertex>','vec3 transformed=(skinNow()*vec4(position,1.)).xyz;');
      };
      depth.customProgramCacheKey=()=>'game-crowd-depth';
      const hidden=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
      hidden.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('void main() {','void main() {gl_Position=vec4(2.,2.,2.,1.);return;');};
      hidden.customProgramCacheKey=()=>'game-crowd-hidden';
      const cast=(lod,cap)=>{const c=makeSet(lods[lod].g,hidden,cap);c.mesh.castShadow=true;c.mesh.receiveShadow=false;c.mesh.customDepthMaterial=depth;
        // For the shadows alone: in the picture itself not one point of it is worked out.
        c.mesh.onBeforeRender=()=>{c.mesh.count=0;};c.mesh.onAfterRender=()=>{c.mesh.count=c.n;};return c;};
      const caster=cast(1,16),far=name===FIGURES[0] || name===FIGURES[1] || name===FIGURES[2]?cast(2,48):null;
      owned.push(depth,hidden);
      const chest=at('chest'),head=at('head'),place=new THREE.Euler(),held={};
      for (const [k,[mesh,arm,offset,turn]] of Object.entries(HELD)) for (const side of 'LR') {
        // The grip, in the chest's own space: from the wrist along the hand of that arm's pose.
        const row=ARM_ROWS[arm]+(side==='R'?1:0),d=uBones.value.image.data,b=bones.findIndex(q=>q.name==='hand'+side),f=bones.findIndex(q=>q.name==='fingers'+side),o=(row*uBones.value.image.width+b*3)*4;
        const h=new THREE.Vector3(...bones[b].at),n=new THREE.Vector3(...bones[f].at),grip=h.lerp(n,.92),v=new THREE.Vector3();
        v.set(d[o]*grip.x+d[o+1]*grip.y+d[o+2]*grip.z+d[o+3],d[o+4]*grip.x+d[o+5]*grip.y+d[o+6]*grip.z+d[o+7],d[o+8]*grip.x+d[o+9]*grip.y+d[o+10]*grip.z+d[o+11]);
        held[k+side]={mesh,arm,rel:new THREE.Matrix4().makeRotationFromEuler(place.set(turn[0],turn[1]*(side==='L'?1:-1),0)).setPosition(v.x+offset[0]*(side==='L'?1:-1),v.y+offset[1],v.z+offset[2])};
      }
      sets.set(name,{lods,caster,far,all:[...lods,caster,...(far?[far]:[])],info,crown,data:uBones.value.image.data,width:uBones.value.image.width,held,
        hat:new THREE.Matrix4().makeTranslation(0,crown-.061,head.z),pack:new THREE.Matrix4().makeTranslation(0,chest.y-.015,chest.z-.176-(BODIES[name].heavy?.02:0))});
    }
    // On a slow line this ends after play has begun: the shaders are made on the side before anybody is drawn.
    if (renderer?.compileAsync) await renderer.compileAsync(group,new THREE.PerspectiveCamera(),scene).catch(()=>{});
    if (disposed) return;
    ready=true;
  });
  const FIGURES=['man4','woman1','boy1'];
  function makeSet(g,material,cap) {
    // The body's own points are shared by every set of that body. What each instance says goes up in one piece: twenty numbers a person.
    const geometry=new THREE.BufferGeometry(),told=new THREE.InstancedInterleavedBuffer(new Float32Array(cap*20),20,1);
    for (const [k,a] of Object.entries(g.attributes)) geometry.setAttribute(k,a);
    geometry.setIndex(g.index);told.setUsage(THREE.DynamicDrawUsage);
    ['aAnim','aTransition','aLook','aTintA','aTintB'].forEach((k,i)=>geometry.setAttribute(k,new THREE.InterleavedBufferAttribute(told,4,i*4)));
    const mesh=new THREE.InstancedMesh(geometry,material,cap);
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;mesh.visible=false;mesh.name='crowd';
    group.add(mesh);
    return {mesh,cap,n:0,g,told};
  }
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  const flag=(a,size,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
  /** An outfit as the shader reads it, worked out once. */
  function pressed(d) {
    const on=type=>shown(sets.get(type).info.groups,type===d.type?d.wear:onto(type,d.wear)),b=BODIES[d.type];
    d.a=[d.top,d.bottom,d.shoes,d.hair].map(packed);d.b=[packed(d.skin.map(v=>v*.67)),packed(d.coat),packed(d.hat),on(d.type)];
    d.figure=b.child?FIGURES[2]:b.woman?FIGURES[1]:FIGURES[0];d.far=on(d.figure);d.pressed=true;
  }
  function push(set,p,d,far=false) {
    if (set.n>=set.cap) return;
    const n=set.n++,a=set.told.array,o=n*20,t=p.transition,g=p.gaze,h=p.arms;
    m.toArray(set.mesh.instanceMatrix.array,n*16);
    for (let k=0;k<4;k++) {a[o+k]=p.anim[k];a[o+12+k]=d.a[k];a[o+16+k]=d.b[k];}
    a[o+4]=t?t[0]:0;a[o+5]=t?t[1]:0;a[o+6]=p.vanish ?? 0;a[o+7]=g?g[2]:0;
    a[o+8]=g?g[0]:0;a[o+9]=g?g[1]:0;a[o+10]=h?h[0]:-1;a[o+11]=h?h[1]:-1;
    if (far) a[o+19]=d.far;
  }
  return {
    group,strideOf,strides,loading,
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
     * people: [{type,x,y,z,yaw,scale,anim:[rowA,rowB,mix,0],dress,gaze:[yaw,pitch,eyes],arms:[left,right],carry:[[thing,side,tint]],vanish?}]
     * (vanish is death dissolve only, independent of clip blending). Without a dress: plain clothes in the shirt and hair colours given.
     */
    draw(people,camera) {
      if (!ready) return;
      uViewer.value.copy(camera.position);
      for(const mesh of accessories) mesh.count=0;
      for (const s of sets.values()) for (const l of s.all) l.n=0;
      for (let i=0;i<people.length;i++) {
        const p=people[i],d=hypot3(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z);
        if (d>BANDS[2][3]) continue;
        const s=sets.get(p.type),dress=p.dress ??= plainDress(p.type,p);
        if (!dress.pressed) pressed(dress);
        const wide=p.wide ?? 1;
        sc.set(p.scale*wide,p.scale,p.scale*wide);
        if (p.brute) {sc.x*=1.32;sc.z*=1.22;}
        m.compose(v.set(p.x,p.y+(p.state==='bus'?p.boardLift:0),p.z),q.setFromEuler(e.set(0,p.yaw,0)),sc);
        if (d<56 && p.pack) wear(pack,s,2,s.pack,p,PACKS[(p.id ?? 0)%PACKS.length]);
        if (d<45 && p.carry) for (const [thing,side] of p.carry) {
          // In the hand only while the arm is doing its part.
          const h=s.held[thing+side],arm=p.arms?.[side==='L'?0:1] ?? -1;
          if (arm>=0 && arm-Math.floor(arm)>.5) wear(h.mesh,s,2,h.rel,p,h.mesh===shopping?BAGS[p.id%BAGS.length]:h.mesh===handbag?LEATHERS[p.id%LEATHERS.length]:null);
        }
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
        for (let k=0;k<3;k++) if (d>BANDS[k][0] && d<BANDS[k][3]) push(s.lods[k],p,dress);
        if (p.vanish>.5) continue;
        if (d<SHADE) {push(s.caster,p,dress);continue;}
        // As tall as they are, on the figure's own bones.
        const f=sets.get(dress.figure),k=s.crown/f.crown;
        m.scale(v.set(k,k,k));push(f.far,p,dress,true);
      }
      for (const mesh of accessories) {
        mesh.visible=mesh.count>0;
        if (mesh.visible) {flag(mesh.instanceMatrix,16,mesh.count);flag(mesh.instanceColor,3,mesh.count);}
      }
      for (const s of sets.values()) for (let j=0;j<s.all.length;j++) {
        const l=s.all[j];
        l.mesh.count=l.n;l.mesh.visible=l.n>0;
        if (!l.n) continue;
        flag(l.mesh.instanceMatrix,16,l.n);flag(l.told,20,l.n);
      }
    },
    dispose() {disposed=true;scene.remove(group);for (const s of sets.values()) for (const l of s.all) {l.mesh.geometry.dispose();l.mesh.dispose();}owned.forEach(o=>o.dispose());},
  };
}
