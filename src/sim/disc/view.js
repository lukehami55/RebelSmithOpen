import * as THREE from 'three';
import {discGeometry} from '../../gen/golf/pieces.js';

/** The basket as lines, drawn only where something stands before it: the player always sees where it is. */
function createOutline() {
  const position=[],out=[],index=[],wide={value:.01};
  // A tube round each line, as thick as wide says: thicker far off, so that it never falls below two points of the picture.
  const line=(points,closed=false)=>{
    const n=points.length,first=position.length/3,a=new THREE.Vector3(),b=new THREE.Vector3(),along=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
    for (let i=0;i<n;i++) {
      a.set(...points[closed?(i+n-1)%n:Math.max(0,i-1)]);b.set(...points[closed?(i+1)%n:Math.min(n-1,i+1)]);along.subVectors(b,a).normalize();
      u.set(0,1,0);if (Math.abs(along.y)>.9) u.set(1,0,0);
      v.crossVectors(along,u).normalize();u.crossVectors(v,along);
      for (let k=0;k<6;k++) {const q=k/6*Math.PI*2,c=Math.cos(q),s=Math.sin(q);position.push(...points[i]);out.push(u.x*c+v.x*s,u.y*c+v.y*s,u.z*c+v.z*s);}
    }
    for (let i=0;i<(closed?n:n-1);i++) for (let k=0;k<6;k++) {const p=first+i*6,q=first+(i+1)%n*6,l=(k+1)%6;index.push(p+k,p+l,q+k,q+k,p+l,q+l);}
  };
  const ring=(r,y)=>line(Array.from({length:32},(_,i)=>[Math.cos(i/16*Math.PI)*r,y,Math.sin(i/16*Math.PI)*r]),true);
  // Sizes of golf.discBasket (gen/golf/pieces.js): band, tray, the chains between them, the pole.
  ring(.27,1.3);ring(.27,1.46);ring(.33,.62);ring(.33,.82);line([[0,0,0],[0,.62,0]]);line([[0,1.46,0],[0,1.56,0]]);
  for (let k=0;k<6;k++) {const a=k/6*Math.PI*2,c=Math.cos(a),s=Math.sin(a);line([[c*.25,1.3,s*.25],[c*.14,1.02,s*.14],[c*.05,.84,s*.05]]);line([[c*.33,.62,s*.33],[c*.33,.82,s*.33]]);}
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(out,3));geometry.setIndex(index);
  const material=new THREE.MeshBasicMaterial({color:new THREE.Color(0x8bf718).multiplyScalar(1.6),depthFunc:THREE.GreaterDepth,depthWrite:false,transparent:true,fog:false});
  material.onBeforeCompile=s=>{s.uniforms.uWide=wide;s.vertexShader='uniform float uWide;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*uWide;')
    // Judged three quarters of a metre nearer than it stands: the basket itself does not count as something before it.
    .replace('#include <project_vertex>','#include <project_vertex>\nvec4 nearer=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.9,.75/length(mvPosition.xyz))),1.);\ngl_Position.z=nearer.z/nearer.w*gl_Position.w;');};
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='outline';mesh.frustumCulled=false;mesh.renderOrder=7;
  return {mesh,wide};
}

export function createBasketView(scene) {
  const group=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.25});
  function part(name) {
    const mesh=new THREE.Mesh(discGeometry(name),material);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  const basket=part('discBasket'),tee=part('discTee');
  const outline=createOutline();
  group.add(outline.mesh);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.60,64).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0x76ff03,side:THREE.DoubleSide}));
  group.add(ring);
  group.visible=false;
  scene.add(group);
  return {
    tee(start,yaw,g) {
      tee.position.set(start.x,start.y+.025,start.z);
      tee.quaternion.identity();
      if (g && g.ny>.8) tee.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(g.nx,g.ny,g.nz).normalize());
      tee.rotateY(yaw);
    },
    place(x,y,z) {basket.position.set(x,y,z);outline.mesh.position.set(x,y,z);ring.position.set(x,y+.055,z);group.visible=true;},
    hide() {group.visible=false;},
    win(on) {ring.visible=on;},
    update(camera) {
      const far=camera.position.distanceTo(basket.position);
      outline.wide.value=Math.max(.006,far*Math.tan(camera.fov*Math.PI/360)*.0015);
    },
  };
}

// Remove the decorative layout before it is installed or indexed for collision.
// Only the active hole's exact tee and target are in play.
export function clearDecorativeGolf(tile) {
  for (const p of tile.instances) if (p.kind.startsWith('golf.disc')) p.count=0;
  for (const c of tile.colliders) if (c.kind?.startsWith('golf.disc')) c.gone=true;
}

let context;
export function enableSound() {
  if (!globalThis.AudioContext) return;
  context ??= new AudioContext();
  context.resume().catch(()=>{});
}
export function rattle(chains) {
  if (context?.state!=='running') return;
  for (const [i,hz] of (chains?[1073,1901,2503,1310,3400,1590,2170,3020]:[605,1280,2060]).entries()) {
    const o=context.createOscillator(),g=context.createGain(),t=context.currentTime+i*.019;
    o.frequency.value=hz;
    g.gain.setValueAtTime(.045,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+.21);
    o.connect(g).connect(context.destination);
    o.start(t);o.stop(t+.23);
  }
}
