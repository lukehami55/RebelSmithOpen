// The target at the second pin: a bullseye on its post, the ring it stands in, and a beam that shows over roofs.
import * as THREE from 'three';
import {TARGET} from './rules.js';

function bullseye() {
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const g=c.getContext('2d');
  for (const [r,color] of [[254,'#ffffff'],[238,'#d3202a'],[186,'#ffffff'],[134,'#d3202a'],[82,'#ffffff'],[36,'#76ff03']]) {g.fillStyle=color;g.beginPath();g.arc(256,256,r,0,7);g.fill();}
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}
const plain=(color,o={})=>new THREE.MeshBasicMaterial({color,fog:false,toneMapped:false,...o});

export function createTargetView(scene) {
  const group=new THREE.Group(),face=new THREE.Group(),{r,h}=TARGET;
  const board=new THREE.Mesh(new THREE.CircleGeometry(h/2-.06,64),plain('#e9e9e9',{map:bullseye(),side:THREE.DoubleSide}));
  board.position.y=h/2+.02;
  board.castShadow=true;
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,h/2,10),new THREE.MeshStandardMaterial({color:'#2b3036',roughness:.6}));
  post.position.set(0,h/4,-.06);
  face.add(board,post);
  const ring=new THREE.Mesh(new THREE.RingGeometry(r-.12,r,72).rotateX(-Math.PI/2),plain('#76ff03',{transparent:true,opacity:.85,depthWrite:false,depthTest:false}));
  ring.position.y=.1;ring.renderOrder=7;
  const light=(strength,through)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:!through,fog:false,toneMapped:false,
      uniforms:{uGlow:{value:1}},vertexShader:`varying float vUp;varying float vEdge;void main(){vUp=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vEdge=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying float vUp;varying float vEdge;uniform float uGlow;void main(){gl_FragColor=vec4(vec3(.2,1.,.0)*uGlow,${strength.toFixed(2)}*(1.-vUp*vUp)*smoothstep(0.,.9,vEdge));}`}));
    m.frustumCulled=false;m.renderOrder=through?9:6;
    return m;
  };
  // Through trees and roofs it shows faintly, so the line is always known.
  const beams=[light(.72,false),light(.2,true)];
  group.add(face,ring,...beams);
  group.visible=false;
  scene.add(group);
  let won=0;
  return {
    group,
    place(x,y,z) {group.position.set(x,y,z);group.visible=true;},
    hide() {group.visible=false;},
    win(on) {won=on?1:0;ring.material.color.set(on?'#ffffff':'#76ff03');},
    update(camera,now) {
      if (!group.visible) return;
      const dx=camera.position.x-group.position.x,dz=camera.position.z-group.position.z,far=Math.hypot(dx,dz);
      face.rotation.y=Math.atan2(dx,dz);
      // Far off the board keeps a size the eye can find; what counts as a hit does not grow with it.
      face.scale.setScalar(Math.max(1,far*.0035));
      // Thin near, where the target itself shows; never thinner than a couple of pixels far off.
      const wide=Math.max(.06,far*.0024),tall=Math.max(90,far*.55);
      for (const beam of beams) {
        beam.scale.set(wide,tall,wide);beam.position.y=TARGET.h+tall/2;
        beam.material.uniforms.uGlow.value=1+won*(.8+.6*Math.sin(now/90));
      }
      const s=won?1+.15*Math.sin(now/120):1;
      ring.scale.set(s,1,s);
    },
  };
}
