// The player's car model: Car Concept (CC BY 4.0), merged by material, with rigged wheels,
// lamps and a contact shadow. A procedural sedan stands in until it loads.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bakedGeometry} from '../assets.js';
import {CAR} from '../physics/car.js';
import {damp,smoothstep} from '../core/math.js';
import {WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';

const BLUR=(()=>{ // radial streaks of a turning wheel
  let t=null;
  return ()=>{
    if (t) return t;
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
    r.addColorStop(0,'rgba(34,35,37,.95)');r.addColorStop(.18,'rgba(60,61,64,.9)');r.addColorStop(.3,'rgba(44,45,47,.78)');r.addColorStop(.7,'rgba(36,37,39,.72)');r.addColorStop(.86,'rgba(70,71,74,.9)');r.addColorStop(.97,'rgba(58,59,62,.9)');r.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=r;g.fillRect(0,0,128,128);
    t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    return t;
  };
})();

export function createPlayerCar(scene,assets) {
  const group=new THREE.Group();
  group.name='Player car';
  const body=new THREE.Group();
  group.add(body);
  const wheels=CAR.wheels.map(()=>{const pivot=new THREE.Group(),spin=new THREE.Group();pivot.add(spin);group.add(pivot);return {pivot,spin};});
  const uWear={value:new THREE.Vector4()},coated=[],discs=[];
  let door=null;
  const lamps={brake:[],head:[],reverse:[]},levels={brake:0,head:0,reverse:0};
  let interior=null,ready=false,steeringWheel=null,wheelAxis=null;
  const owned=[],eye=new THREE.Vector3(.36,.335,-.1);
  const stand=new THREE.Mesh(new THREE.BoxGeometry(1.8,.6,4.3).translate(0,.1,0),new THREE.MeshStandardMaterial({color:0x6b1016,roughness:.4}));
  body.add(stand);
  scene.add(group);
  // Soft contact shadow, separate so it stays on the ground when the body leans or jumps.
  const tex=(()=>{
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');
    g.filter='blur(13px)';g.fillStyle='rgba(0,0,0,.85)';g.fillRect(30,22,68,84);
    return new THREE.CanvasTexture(c);
  })();
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(2.7,5.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,color:0}));
  contact.renderOrder=2;contact.name='car contact shadow';
  scene.add(contact);

  const loading=assets.load('car-concept.glb').then(gltf=>{
    if (!gltf) return false;
    const source=gltf.scene;
    source.updateMatrixWorld(true);
    const find=re=>{let hit=null;source.traverse(o=>{if (!hit && re.test(o.name)) hit=o;});return hit;};
    const nodes=['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR'].map(n=>source.getObjectByName(n));
    const centre=o=>new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    // The hub is the wheel node's own origin; its box is thrown off by the caliper and by the authored steering.
    const c=nodes.map(o=>o.getWorldPosition(new THREE.Vector3())),front=c[0].clone().add(c[1]).multiplyScalar(.5),rear=c[2].clone().add(c[3]).multiplyScalar(.5);
    // Frame of the model: forward from rear axle to front axle, up along y.
    const f=front.clone().sub(rear);
    const scale=CAR.wheelbase/f.length();
    f.normalize();
    const up=new THREE.Vector3(0,1,0),left=new THREE.Vector3().crossVectors(up,f).normalize();
    const toCar=new THREE.Matrix4().makeBasis(left,up.crossVectors(f,left),f).invert();
    const radius=new THREE.Box3().setFromObject(nodes[0]).getSize(new THREE.Vector3()).y/2*scale;
    const mid=front.clone().add(rear).multiplyScalar(.5).applyMatrix4(toCar).multiplyScalar(scale);
    const base=new THREE.Matrix4().makeTranslation(-mid.x,-mid.y-(CAR.cg-CAR.radius),-mid.z).multiply(new THREE.Matrix4().makeScale(scale,scale,scale)).multiply(toCar);
    void radius;
    const wheelSet=new Set();
    nodes.forEach(n=>n.traverse(o=>wheelSet.add(o)));
    const mats=new Map();
    const tune=m=>{
      if (mats.has(m)) return mats.get(m);
      let out=m;
      const n=m.name;
      if (/^Glass/i.test(n)) out=new THREE.MeshStandardMaterial({name:'Glass',color:0x10161a,roughness:.05,metalness:0,transparent:true,opacity:.5,envMapIntensity:1.5,depthWrite:false});
      else {
        out=m.clone();
        out.transmission=0;out.iridescence=0;
        if (/^Paint/i.test(n)) {out.metalness=Math.min(out.metalness ?? .4,.45);out.envMapIntensity=1.05;if (out.isMeshPhysicalMaterial) {out.clearcoat=1;out.clearcoatRoughness=.05;}}
        if (/^Brakelight/i.test(n)) {out.emissive=new THREE.Color(1,.008,.006);out.emissiveIntensity=0;out.emissiveMap=null;lamps.brake.push(out);}
        if (/^Headlight/i.test(n)) {out.emissive=new THREE.Color(1,.96,.88);out.emissiveIntensity=0;lamps.head.push(out);}
        if (/^Signallight/i.test(n)) {out.emissive=new THREE.Color(1,.9,.8);out.emissiveIntensity=0;lamps.reverse.push(out);}
      }
      if (!/^(Rim|Tire|Disc|Brake$)/i.test(n)) worn(out,/^Glass/i.test(n));
      if (out.clearcoat>0) coated.push(out);
      mats.set(m,out);owned.push(out);
      return out;
    };
    const front0=CAR.half[2]+.12,worn=(m,glass)=>{
      m.onBeforeCompile=s=>{
        s.uniforms.uWear=uWear;
        s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nuniform vec4 uWear;varying vec3 vWearAt;\n${WEAR_VERTEX}`)
          .replace('#include <begin_vertex>',`#include <begin_vertex>\nvWearAt=vec3(transformed.x,transformed.y+${CAR.cg},transformed.z);transformed=wearCrush(transformed,vec2(transformed.z/${front0.toFixed(2)},transformed.x/.98),uWear);`);
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec4 uWear;varying vec3 vWearAt;\n${WEAR_FRAGMENT}`)
          .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\nif (dot(uWear,uWear)>1e-6) wearSurface(vWearAt,vec2(vWearAt.z/${front0.toFixed(2)},vWearAt.x/.98),uWear,${glass},diffuseColor.rgb,roughnessFactor,metalnessFactor);`);
      };
      m.customProgramCacheKey=()=>'player-car'+(glass?'g':'');
    };
    const gather=(filter,matrix,into,name,shadow=true)=>{
      const by=new Map();
      source.traverse(o=>{
        if (!o.isMesh || !filter(o)) return;
        const m=tune(Array.isArray(o.material)?o.material[0]:o.material);
        if (!by.has(m)) by.set(m,[]);
        by.get(m).push(bakedGeometry(o,new THREE.Matrix4().multiplyMatrices(matrix,o.matrixWorld)));
      });
      for (const [m,list] of by) {
        const g=list.length>1?mergeGeometries(list):list[0];
        list.forEach(l=>{if (l!==g) l.dispose();});
        const mesh=new THREE.Mesh(g,m);
        mesh.name=`${name} ${m.name}`;
        mesh.castShadow=shadow && !/^Glass/.test(m.name);mesh.receiveShadow=true;
        if (/^Glass/.test(m.name)) mesh.renderOrder=5;
        owned.push(g);
        into.add(mesh);
      }
    };
    const steering=find(/^InteriorSteeringCylinder/),steerSet=new Set();
    steering?.traverse(o=>steerSet.add(o));
    body.remove(stand);
    // The driver's door, on its own hinge.
    const doorNode=['BodyDoorLColor1','BodyDoorRColor1'].map(n=>source.getObjectByName(n)).filter(Boolean).sort((a,b)=>b.getWorldPosition(new THREE.Vector3()).applyMatrix4(base).x-a.getWorldPosition(new THREE.Vector3()).applyMatrix4(base).x)[0],doorSet=new Set();
    doorNode?.traverse(o=>doorSet.add(o));
    gather(o=>!wheelSet.has(o) && !steerSet.has(o) && !doorSet.has(o),base,body,'body');
    if (doorNode) {
      const p=doorNode.getWorldPosition(new THREE.Vector3()).applyMatrix4(base);
      door=new THREE.Group();door.position.copy(p);
      gather(o=>doorSet.has(o),new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z).multiply(base),door,'door');
      body.add(door);
    }
    if (steering) {
      const p=centre(steering).applyMatrix4(base),holder=new THREE.Group();
      holder.position.copy(p);eye.set(p.x,p.y+.235,p.z-.4);
      gather(o=>steerSet.has(o),new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z).multiply(base),holder,'steering',false);
      body.add(holder);
      steeringWheel=holder;wheelAxis=new THREE.Vector3(0,-.42,.9).normalize();
    }
    nodes.forEach((node,i)=>{
      const p=c[i].clone().applyMatrix4(base);
      // The model's front wheels are posed at 30 degrees of lock. Turn each axle back across the car,
      // about its own hub, so spinning about x and steering about y are both true.
      const axle=new THREE.Vector3().setFromMatrixColumn(node.matrixWorld,0).transformDirection(base),side=axle.x<0?-1:1;
      const straight=new THREE.Matrix4().makeRotationY(Math.atan2(axle.z*side,axle.x*side)).multiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z)).multiply(base);
      const mine=o=>{for (let q=o;q;q=q.parent) if (q===node) return true;return false;},pad=o=>/BrakePad/i.test(o.name);
      gather(o=>mine(o) && !pad(o),straight,wheels[i].spin,'wheel');
      gather(o=>mine(o) && pad(o),straight,wheels[i].pivot,'caliper'); // the caliper does not turn with the wheel
      wheels[i].x=p.x;
      const disc=new THREE.Mesh(new THREE.CircleGeometry(.272,28),new THREE.MeshStandardMaterial({map:BLUR(),transparent:true,opacity:0,roughness:.5,metalness:.3,depthWrite:false}));
      disc.rotation.y=p.x>0?Math.PI/2:-Math.PI/2;disc.position.x=Math.sign(p.x)*.139;disc.visible=false;disc.renderOrder=4;
      wheels[i].pivot.add(disc);discs.push(disc);owned.push(disc.geometry,disc.material);
    });
    interior=body;
    ready=true;
    return true;
  });
  const Q=new THREE.Quaternion(),N=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),QY=new THREE.Quaternion();

  return {
    group,body,loading,contact,eye,
    get ready() {return ready;},
    hideStandIn() {void interior;},
    /** Copy the physics pose. ground: {y,nx,ny,nz} under the car. */
    update(car,dt,{lights=false,ground=null,steer=0,wear=null,doorAngle=0,night=0,lost=0}={}) {
      const s=car.state;
      group.position.set(s.x,s.y,s.z);
      group.quaternion.set(s.qx,s.qy,s.qz,s.qw);
      s.wheels.forEach((w,i)=>{
        const spec=CAR.wheels[i],{pivot,spin}=wheels[i];
        pivot.position.set(wheels[i].x ?? spec.x,car.attach-w.len,spec.z);
        pivot.rotation.y=w.steer;
        spin.rotation.x=w.angle;
        pivot.visible=!(lost>>i&1);
        const d=discs[i];
        if (d) {const k=smoothstep(14,40,Math.abs(w.spin));d.visible=k>.01;d.material.opacity=k*.92;}
      });
      if (wear) {uWear.value.fromArray(wear);const k=1-Math.min(1,wear[3]%2);if (k<1) for (const m of coated) m.clearcoat=k;}
      if (door) door.rotation.y=-doorAngle;
      if (steeringWheel) steeringWheel.quaternion.setFromAxisAngle(wheelAxis,-steer*3.2);
      const reversing=s.gear===-1 && s.throttle>.05;
      levels.brake=damp(levels.brake,s.brake>.08 || s.handbrake?1:0,20,dt);
      levels.head=damp(levels.head,lights?1:0,5,dt);
      levels.reverse=damp(levels.reverse,reversing?1:0,12,dt);
      for (const m of lamps.brake) m.emissiveIntensity=(levels.brake*1.5+levels.head*.3)*(1+night)*(1-(wear?.[3] ?? 0));
      for (const m of lamps.head) m.emissiveIntensity=levels.head*4.5*(1+night)*(1-(wear?.[3] ?? 0));
      for (const m of lamps.reverse) m.emissiveIntensity=levels.reverse*2.4;
      if (ground) {
        const lift=Math.max(0,s.y-s.wheels[0].len-ground.y);
        contact.visible=true;
        contact.position.set(s.x,ground.y+.02,s.z);
        N.set(ground.nx,ground.ny,ground.nz);
        Q.setFromUnitVectors(UP,N);
        contact.quaternion.copy(Q).multiply(QY.setFromAxisAngle(UP,car.heading()));
        contact.material.opacity=.95*Math.max(0,1-Math.max(0,lift-.35)/2.2);
      } else contact.visible=false;
    },
    setVisible(v) {group.visible=v;contact.visible=v;},
    dispose() {scene.remove(group,contact);owned.forEach(o=>o.dispose());tex.dispose();contact.geometry.dispose();contact.material.dispose();stand.geometry.dispose();stand.material.dispose();},
  };
}
