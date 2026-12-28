// The drone's model and rotors. Flight, landing and collision: physics/flight.js.
import * as THREE from 'three';
import {moves} from '../render/moving.js';
import {damp,smoothstep} from './core/math.js';
import {createFlight} from './physics/flight.js';

export {createFlight};

/** What the eye keeps of a turning blade: dense at the hub, thin at the tip, a glint going round. n by 1 rows of angle over radius. */
export function blurOf(w=64,h=32) {
  const d=new Uint8Array(w*h*4);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const r=(j+.5)/h,a=(i+.5)/w*Math.PI*2,streak=.5+.5*Math.cos(a*2)**2,edge=smoothstep(1,.93,r)*smoothstep(.07,.12,r);
    const k=edge*(.2+.17/(r+.28))*(.6+.4*streak)+.2*Math.exp(-(((r-.955)/.018)**2)),v=120+60*streak;
    d.set([v,v,v,Math.min(255,k*255)],(j*w+i)*4);
  }
  return d;
}
function rotorDisc(radius) {
  const n=36,rings=6,p=[],uv=[],at=[];
  for (let j=0;j<=rings;j++) for (let i=0;i<=n;i++) {const a=i/n*Math.PI*2,r=j/rings*radius;p.push(Math.cos(a)*r,0,Math.sin(a)*r);uv.push(i/n,j/rings);}
  for (let j=0;j<rings;j++) for (let i=0;i<n;i++) {const a=j*(n+1)+i,b=a+n+1;at.push(a,a+1,b,a+1,b+1,b);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(at);
  return g;
}

export function createDrone({scene,world,assets}) {
  const flight=createFlight(world),s=flight.state,group=new THREE.Group(),tilt=new THREE.Group();
  group.name='Drone';group.rotation.order='YXZ';
  group.add(tilt);scene.add(group);
  const standing=moves(group,push=>push(s.x,s.y,s.z,1.4));
  let mixer=null,rise=0,sunk=0,foot=.17,blur=null,blade=null,lamp=null,clock=0;
  const props=[],discs=[];
  assets.load('drone-cesium.glb').then(gltf=>{
    if (!gltf) return;
    const model=gltf.scene,box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3()),k=1.35/Math.max(size.x,size.z);
    model.scale.setScalar(k);
    model.position.copy(c).multiplyScalar(-k);
    foot=size.y*k/2;
    model.traverse(o=>{if (o.isMesh) {o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.8;}if (/^Prop/i.test(o.name)) props.push(o);});
    // Matt grey plastic: the paint's light and dark kept, its colour and gloss not. The lens stays glass.
    const paint=props[0]?.material;
    if (paint) {
      const lens=paint.clone(),lensMesh=model.getObjectByName('Lens_low');
      if (lensMesh) lensMesh.material=lens;
      paint.onBeforeCompile=q=>{
        q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=vec3(.205,.21,.215)*(.3+1.05*smoothstep(.0,.7,grey));')
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(roughnessFactor,.62);')
          .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=.2;');
      };
      paint.customProgramCacheKey=()=>'drone-grey';
      blade=paint.clone();blade.onBeforeCompile=paint.onBeforeCompile;blade.customProgramCacheKey=paint.customProgramCacheKey;blade.transparent=true;
    }
    const map=new THREE.DataTexture(blurOf(),64,32);
    map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.wrapS=THREE.RepeatWrapping;map.needsUpdate=true;
    blur=new THREE.MeshStandardMaterial({map,color:0x4a4d50,roughness:.6,metalness:0,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    for (const p of props) {
      p.geometry?.computeBoundingBox();
      const b=p.geometry?.boundingBox,m=new THREE.Mesh(rotorDisc(b?b.max.x:1),blur);
      if (blade) p.material=blade;
      m.position.set(p.position.x,p.position.y+(b?.max.y ?? 0)*.94,p.position.z);
      m.visible=false;m.renderOrder=2;
      p.parent.add(m);discs.push(m);
    }
    // One lamp at the tail that winks once a second.
    lamp=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0x000000}));
    tilt.add(model);
    // On the back of the hull, wherever the model has it.
    tilt.updateMatrixWorld(true);
    const down=new THREE.Raycaster(tilt.localToWorld(new THREE.Vector3(0,3,-.27)),new THREE.Vector3(0,-1,0)),hit=down.intersectObject(model,true).find(h=>!discs.includes(h.object) && !props.includes(h.object));
    lamp.position.copy(hit?model.worldToLocal(hit.point.clone()):new THREE.Vector3(0,.4,-1));model.add(lamp);
    if (gltf.animations.length) {mixer=new THREE.AnimationMixer(model);gltf.animations.forEach(a=>mixer.clipAction(a).play());}
  });
  return {
    ...flight,group,
    place(...args) {rise=0;flight.place(...args);},
    update(dt,input,yaw,opts) {
      // Horizontal acceleration is damped in flight. Ease into climb as well,
      // releasing faster so a tap still makes a small height correction.
      const want=input.rise || 0;
      rise=opts?.hover?0:damp(rise,want,want*rise>=0 && want?9:22,dt);
      flight.update(dt,{...input,rise},yaw,opts);
    },
    /** Left in the air: it comes down where it is, stands and stops. */
    leave(dt,vehicles) {
      if (s.landed && s.motor<=0) return;
      const fast=s.y-(world.groundAt(s.x,s.z,s.y)?.y ?? s.y)>9;
      flight.update(dt,{rise:s.landed?0:fast?-.55:-.16},s.yaw,{vehicles});
      s.wet=0;s.bump=0;
    },
    render(dt) {
      // On its feet the body stands lower than the ball it flies as.
      sunk=damp(sunk,s.landed?Math.max(0,Math.min(.5,s.y-s.floor-foot)):0,s.landed?9:6,dt);
      group.position.set(s.x,s.y-sunk,s.z);
      group.rotation.set(s.pitch,s.yaw,s.roll,'YXZ');
      s.spin=s.motor;
      // The blades themselves show only while they turn slowly.
      const fast=smoothstep(.3,.62,s.spin);
      if (mixer) mixer.update(dt*(s.spin*(3+s.spin*3)+(s.spin>.9?Math.hypot(s.vx,s.vz)*.05:0)));
      if (blade) blade.opacity=1-.93*fast;
      for (let i=0;i<discs.length;i++) {discs[i].visible=fast>.01;discs[i].rotation.y+=dt*(i%2?-1:1)*(5+i*.7);}
      if (blur) blur.opacity=fast;
      if (lamp) {clock=(clock+dt)%1.1;lamp.material.color.setRGB(1,.05,.03).multiplyScalar(clock<.13?9:.12);}
    },
    setVisible(v) {group.visible=v;},
    dispose() {standing();scene.remove(group);group.traverse(o=>{if (o.isMesh) {o.geometry.dispose();o.material.dispose();}});blur?.map.dispose();},
  };
}
