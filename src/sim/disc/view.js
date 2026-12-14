import * as THREE from 'three';
import {discGeometry} from '../../gen/golf/pieces.js';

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
    place(x,y,z) {basket.position.set(x,y,z);ring.position.set(x,y+.055,z);group.visible=true;},
    hide() {group.visible=false;},
    win(on) {ring.visible=on;},
    update() {},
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
