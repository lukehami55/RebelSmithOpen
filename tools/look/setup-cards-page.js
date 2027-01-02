// The pictures on the cards of the setups: the balls, the pins, the target and the baskets as the games themselves draw them, each alone in the
// dark and lit from behind.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createProjectileBody} from '../../src/sim/sandbox/bodies.js';
import {createTargetView} from '../../src/sim/target-view.js';
import {createBasketView} from '../../src/sim/disc/view.js';
import {PROJECTILES} from '../../src/sim/projectiles.js';

const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const pmrem=new THREE.PMREMGenerator(renderer),room=pmrem.fromScene(new RoomEnvironment(),.04).texture;
const bag=Object.values(import.meta.glob('../../src/sim/beanbag.js'))[0]; // only in the Bean Bag's own build

/** Dark ground that fades into a blue dark, low light behind the subject. */
function stage() {
  const scene=new THREE.Scene();
  scene.environment=room;scene.environmentIntensity=.24;
  const back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{uGlow:{value:new THREE.Vector3(.5,.56,.62)},uWide:{value:1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:'varying vec2 vUv;uniform vec3 uGlow;uniform float uWide;void main(){vec2 d=(vUv-uGlow.xy)*vec2(uWide,1.);float g=exp(-dot(d,d)/(uGlow.z*uGlow.z*.5));gl_FragColor=vec4(mix(vec3(.018,.028,.045),vec3(.085,.15,.25),g),1.);}'}));
  back.frustumCulled=false;back.renderOrder=-9;scene.add(back);
  // The ground is only what falls on it: the subject's shadow and a pool of light, gone before the edge of the picture.
  const ground=new THREE.Mesh(new THREE.CircleGeometry(9,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x0c1219,roughness:.7,transparent:true}));
  ground.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a*=.85*(1.-smoothstep(1.2,4.6,length(vP)));');};
  ground.receiveShadow=true;scene.add(ground);
  const light=(color,power,x,y,z)=>{const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.radius=5;Object.assign(l.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:30});l.shadow.bias=-.0005;l.shadow.normalBias=.01;scene.add(l);return l;};
  light(0xfff1dd,2.7,-4.2,4.6,3.4);light(0x9fd0ff,3.4,3.6,3.4,-5);
  return {scene,ground,glow:back.material.uniforms.uGlow.value,wide:back.material.uniforms.uWide};
}
const camera=new THREE.PerspectiveCamera(24,1,.05,200);

/** The map's pin, standing. */
function pin(lime) {
  const s=new THREE.Shape([[22,55],[10,37],[4,37],[13,3],[40,3],[31,37],[26,37]].map(([x,y])=>new THREE.Vector2((x-22)/52,(55-y)/52)));
  const group=new THREE.Group(),edge=lime?'#8bf718':'#ff4a3e',mesh=(g,o)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial(o));m.castShadow=m.receiveShadow=true;group.add(m);return m;};
  mesh(new THREE.ExtrudeGeometry(s,{depth:.11,bevelEnabled:true,bevelSize:.028,bevelThickness:.028,bevelSegments:4}).translate(0,0,-.055),{color:edge,roughness:.34,metalness:.1});
  const inner=new THREE.Shape(s.getPoints().map(p=>new THREE.Vector2((p.x-.0)*.9,(p.y-.62)*.88+.62)));
  mesh(new THREE.ExtrudeGeometry(inner,{depth:.166,bevelEnabled:true,bevelSize:.008,bevelThickness:.01,bevelSegments:2}).translate(0,0,-.083),{color:'#10161b',roughness:.4,metalness:.3});
  const y=35/52;
  for (const [r,color,out] of lime?[[.15,'#8bf718',.012]]:[[.21,'#f7f7f2',.01],[.145,'#d3202a',.018],[.07,'#f7f7f2',.026]])
    mesh(new THREE.CylinderGeometry(r,r,.19+out*2,64).rotateX(Math.PI/2).translate(0,y,0),{color,roughness:.36,...(lime?{emissive:'#3f7d06',emissiveIntensity:.55}:{})});
  return group;
}
const ring=(scene,color,r=.62)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r-.045,r,96).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.9}));m.position.y=.004;scene.add(m);};

async function ball(id,{scene}) {
  let node;
  if (id==='beanbag') {const {createBeanBag}=await bag();node=createBeanBag();node.scale.set(.63,.24,.63);node.rotation.set(1.02,-.42,.16);node.position.y=.9;}
  else {
    const made=createProjectileBody(id);
    made.uniforms.uTint.value.set(PROJECTILES[id].color);made.shell.visible=false;
    // The leather of the match ball, not the tint a grown one takes on.
    if (id==='football') made.uniforms.uTint.value.set('#8a4522');
    node=made.group;
    if (id==='golf') {node.scale.setScalar(.74);node.rotation.set(.2,.3,0);node.position.y=.86;}
    if (id==='soccer') {node.scale.setScalar(.76);node.rotation.set(.35,.5,.1);node.position.y=.88;}
    if (id==='football') {node.scale.setScalar(.6);node.scale.z=.96;node.rotation.set(-.62,.72,.0);node.position.y=.92;}
    if (id==='frisbee') {node.scale.set(.79,.27,.79);node.rotation.set(1.02,0,-.3,'ZXY');node.position.y=.94;}
  }
  const hold=new THREE.Group();hold.add(node);scene.add(hold);
}
/** The thrown disc and the line it came on, which bends to one side at its end. way: -1 left, 1 right. */
function curve(way,{scene}) {
  const made=createProjectileBody('frisbee'),{group}=made;
  made.uniforms.uTint.value.set(PROJECTILES.frisbee.color);made.shell.visible=false;
  group.scale.set(.37,.127,.37);group.rotation.set(.88,0,-way*.34,'ZXY');group.position.set(way*.88,.86,-.2);scene.add(group);
  const line=new THREE.CatmullRomCurve3([[-.1,.34,1.5],[-.13,.56,.75],[-.12,.77,.1],[.02,.93,-.35],[.3,.98,-.5],[.66,.9,-.35]].map(([x,y,z])=>new THREE.Vector3(x*way,y,z)));
  const g=new THREE.TubeGeometry(line,160,.034,12),{position:p,uv}=g.attributes,at=new THREE.Vector3(),fade=new Float32Array(p.count*4);
  // As the thrower sees it: straight away, then round. Wide near by, full at the disc.
  for (let i=0;i<p.count;i++) {
    const k=uv.getX(i),c=line.getPointAt(k),w=1.25-.45*k;
    at.fromBufferAttribute(p,i).sub(c).multiplyScalar(w).add(c);p.setXYZ(i,at.x,at.y,at.z);
    fade.set([.27,.93,.01,.12+.88*Math.min(1,k*1.5)],i*4);
  }
  g.setAttribute('color',new THREE.BufferAttribute(fade,4));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,toneMapped:false})));
}
// CARD: three to five of them share a row, so the sides may be cut; its whole height is always seen.
const SMALL=[392,464],CARD=[624,416],HALF=[812,416],WIDE=[1648,432];
const SHOTS={
  ...Object.fromEntries([...Object.keys(PROJECTILES),...(bag?['beanbag']:[])].map(id=>[`ball-${id}`,{size:SMALL,make:s=>ball(id,s),eye:[0,1.35,6.1],to:[0,.72,0],fov:25,glow:[.5,.6,.6]}])),
  start:{size:HALF,make({scene}) {const p=pin(true);p.rotation.y=-.42;scene.add(p);ring(scene,'#8bf718');},eye:[0,1.35,5],to:[0,.37,0],fov:20.5},
  finish:{size:HALF,make({scene}) {const p=pin(false);p.rotation.y=-.42;scene.add(p);ring(scene,'#ff4a3e');},eye:[0,1.35,5],to:[0,.37,0],fov:20.5},
  target:{size:HALF,make({scene}) {const g=new THREE.Group(),v=createTargetView(g);scene.add(g);g.scale.setScalar(.37);v.place(0,0,0);v.group.rotation.y=-.34;v.group.children.filter(c=>c.renderOrder===6 || c.renderOrder===9).forEach(c=>{c.visible=false;});
    g.traverse(o=>{if (o.material?.map) {o.material=new THREE.MeshStandardMaterial({map:o.material.map,roughness:.5,side:THREE.DoubleSide});o.castShadow=true;}});},eye:[0,1.35,5],to:[0,.4,0],fov:20.5},
  // A lower card than the others' own place: everything higher.
  course:{size:WIDE,make({scene}) {const p=pin(true);p.rotation.y=-.42;scene.add(p);ring(scene,'#8bf718',.4);},eye:[0,1.35,5],to:[0,.03,0],fov:24,glow:[.5,.66,.6]},
  place:{size:WIDE,make({scene}) {const p=pin(true);p.rotation.y=-.42;scene.add(p);ring(scene,'#8bf718');},eye:[0,1.35,5],to:[0,.37,0],fov:20.5},
  ...Object.fromEntries([['left',-1],['right',1]].map(([name,way])=>[`curve-${name}`,{size:HALF,make:s=>curve(way,s),eye:[0,1.35,5],to:[0,.5,0],fov:20.5}])),
  ...Object.fromEntries([1,3,9,18].map(n=>[`holes-${n}`,{size:CARD,make({scene}) {
    // As many baskets as holes, in rows that go back.
    const wide=n===1?1:3,gap=n===1?0:.86;
    for (let i=0;i<n;i++) {const g=new THREE.Group(),v=createBasketView(g);scene.add(g);v.place?.(0,0,0);v.group && (v.group.visible=true);
      const row=Math.floor(i/wide),col=i%wide-(wide-1)/2;g.position.set(col*gap,0,-row*.95);g.scale.setScalar(n===1?.92:.62);// The basket alone, without the pad and the ring it stands on in a round.
      const box=new THREE.Box3();g.traverse(o=>{if (!o.isMesh) return;o.castShadow=true;o.updateWorldMatrix(true,false);if (o.name==='outline' || box.setFromObject(o).max.y<.2) o.visible=false;});}
  },eye:n===1?[0,1.5,6.1]:[0,2.4,6.4],// The lower quarter stays free: there stands the text.
  to:n===1?[0,.43,0]:[0,{3:.2,9:.19,18:-.19}[n],-Math.floor((n-1)/3)*.45],fov:{1:24,3:23.4,9:24.3,18:26.1}[n],glow:[.5,.62,.6]}])),
};
async function take(name) {
  const s=SHOTS[name],set=stage(),[w,h]=s.size;
  await s.make(set);
  if (s.glow) set.glow.set(...s.glow);
  set.wide.value=w/h;
  renderer.setPixelRatio(1);renderer.setSize(w*2,h*2);
  camera.aspect=w/h;camera.fov=s.fov;camera.position.set(...s.eye);camera.lookAt(...s.to);camera.updateProjectionMatrix();
  renderer.render(set.scene,camera);renderer.render(set.scene,camera);
  // Down to its size: two samples a pixel each way.
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(renderer.domElement,0,0,w,h);
  return new Promise(done=>c.toBlob(b=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(b);},'image/webp',.9));
}
window.cards={take,names:Object.keys(SHOTS)};
