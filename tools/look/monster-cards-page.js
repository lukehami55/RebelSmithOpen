// The pictures on the cards of Save the City's setup, taken of the monster itself: one subject in the dark, lit from behind.
import * as THREE from 'three';
import {createCreature} from '../../src/sim/monster/creature/index.js';
import {TITAN} from '../../src/sim/monster/creature/titan.js';
import {FLYER} from '../../src/sim/monster/flyer/kind.js';
import {broken} from '../../src/sim/monster/ruins.js';
import {rng} from '../../src/core/rng.js';

const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x0a121c,95,330);
// Behind it the dark of a town at night: a soft blue glow low down.
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uAt:{value:new THREE.Vector3(0,.05,-1)}},vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vD;uniform vec3 uAt;void main(){vec3 d=normalize(vD);float g=pow(max(0.,dot(d,normalize(uAt))),5.);vec3 c=mix(vec3(.004,.007,.012),vec3(.022,.05,.085),g)+vec3(.05,.02,.006)*pow(g,5.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));
scene.add(sky);
const key=new THREE.DirectionalLight(0xffe2c4,2.5),rim=new THREE.DirectionalLight(0x9fd0ff,4.6),lime=new THREE.DirectionalLight(0xa8ff3a,.9),fill=new THREE.HemisphereLight(0x5b7da0,0x1a1410,.85);
for (const l of [key,rim]) {l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-70,right:70,top:80,bottom:-30,near:1,far:420});l.shadow.bias=-.0006;}
scene.add(key,rim,lime,fill,key.target,rim.target,lime.target);
const ground=new THREE.Mesh(new THREE.CircleGeometry(400,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x14171b,roughness:.62}));
ground.receiveShadow=true;scene.add(ground);
{const R=rng(5),g=broken(1,.4,.7,3),stones=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0x2a2c2f,roughness:.95}),260),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for (let i=0;i<260;i++) {const a=R()*6.283,d=9+R()**.6*46,s=.6+R()*R()*4.4;stones.setMatrixAt(i,m.compose(new THREE.Vector3(Math.cos(a)*d,s*.12,Math.sin(a)*d),q.setFromEuler(e.set((R()-.5)*1.1,R()*6,(R()-.5)*1.1)),new THREE.Vector3(s,s,s)));}
  Object.assign(stones,{castShadow:true,receiveShadow:true,frustumCulled:false});scene.add(stones);}
const camera=new THREE.PerspectiveCamera(30,1,.5,2000);

const KINDS={titan:TITAN,talon:FLYER};
let creature=null,shown=null;
/** Each: its size, what it does and for how long, how angry it is, which places are open, and from where it is seen. */
const SHOTS={
  titan:{size:[1252,360],act:'roar',at:1.45,hurt:.35,open:[],eye:[-34,33,80],to:[1.5,44,8],fov:25,yaw:.12},
  // Over the rooftops, its wings up, its beak open.
  talon:{size:[1252,360],act:'roar',at:1.5,hurt:.3,open:[],y:66,how:{beat:.25,rate:.3,raise:20,pitch:26,legs:-.2,crest:.9},eye:[-40,54,96],to:[4,66.5,2],fov:25,yaw:.22},
};
async function take(name,over={}) {
  const s={...SHOTS[name],...over};
  if (shown!==name) {creature?.dispose();creature=await createCreature({scene,base:'/',quality:'high',renderer,kind:KINDS[name]});shown=name;}
  creature.reset();creature.place(0,0,s.yaw);creature.hurt=s.hurt;creature.fill=0;
  for (const id of ['chest','throat','kneeL','kneeR','back']) creature.setWeak(id,s.open.includes(id)?'open':'armoured');
  const dt=1/60,go=t=>{for (let k=0;k<t;k+=dt) creature.update(dt,{x:0,z:0,yaw:s.yaw,ground:()=>0,...(s.how && {y:s.y,how:s.how}),look:{x:s.eye[0]*.5,y:s.how?s.y-8:30,z:90}});};
  go(4);if (s.act) creature.act(s.act,{side:'L',seconds:3.4});go(s.at);
  const [w,h]=s.size;scene.fog.far=s.far ?? 330;
  renderer.setPixelRatio(1);renderer.setSize(w*2,h*2);camera.aspect=w/h;camera.fov=s.fov;camera.position.set(...s.eye);camera.lookAt(...s.to);camera.updateProjectionMatrix();
  const d=new THREE.Vector3(...s.to).sub(camera.position).normalize();sky.material.uniforms.uAt.value.set(d.x,.04,d.z);
  const side=new THREE.Vector3(-d.z,0,d.x),put=(l,along,right,up)=>l.position.set(0,30,0).addScaledVector(d,along).addScaledVector(side,right).add(new THREE.Vector3(0,up,0));
  put(key,-95,-95,72);put(rim,115,70,62);put(lime,85,-110,24);for (const l of [key,rim,lime]) l.target.position.set(0,28,0);
  renderer.render(scene,camera);renderer.render(scene,camera);
  // Down to its size: two samples a pixel each way.
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(renderer.domElement,0,0,w,h);
  return new Promise(done=>c.toBlob(b=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(b);},'image/webp',.88));
}
window.cards={take,names:Object.keys(SHOTS)};
