// Draws the kits' packets in the game's own light over a plain class-coloured ground.
import * as THREE from 'three';
import {createSky} from '../src/render/sky.js';
import {createSun} from '../src/render/sun.js';
import {Instancer} from '../src/render/instancer.js';
import {createRecreationMaterials} from '../src/gen/recreation/materials.js';
import {createRecreationPrototypes,pieceFactories} from '../src/gen/recreation/pieces.js';
import {createYardPrototypes} from '../src/gen/yards/pieces.js';
import {triangles} from '../src/gen/recreation/model.js';

export async function createView({query}) {
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.78;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.info.autoReset=false;
  document.body.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,6000);
  scene.fog=new THREE.FogExp2('#ffffff',.00024);
  const sky=await createSky(renderer,scene,{url:'../assets/sky/daylight.hdr'});
  scene.environmentIntensity=.62;
  const sun=createSun(scene,sky.sun,'high',[1,.95,.87],4.2),forward=new THREE.Vector3(),focus=new THREE.Vector3();
  const materials=createRecreationMaterials(),factories=pieceFactories();
  const prototypes={...createRecreationPrototypes(factories),...createYardPrototypes(factories)};
  const instancer=new Instancer(scene,prototypes);
  const view={renderer,scene,camera,materials,prototypes,instancer,height:()=>0,dirty:true,
    frame() {
      while (instancer.dirty.size) instancer.update(camera);
      camera.getWorldDirection(forward).setY(0).normalize();
      focus.copy(camera.position);focus.y=view.height(focus.x,focus.z);
      sun.update(focus,forward,true);
      sky.dome.position.copy(camera.position);
      renderer.info.reset();
      renderer.render(scene,camera);
    },
    pose({from,to,h=1.7,th=1,fov=55,level=null}) {
      camera.fov=fov;camera.updateProjectionMatrix();
      camera.position.set(from[0],(level ?? view.height(...from))+h,from[1]);
      camera.lookAt(to[0],(level ?? view.height(...to))+th,to[1]);
      view.frame();
    },
    info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,instances:instancer.stats()}),
    catalogue:()=>Object.fromEntries(Object.entries(prototypes).map(([k,p])=>[k,triangles(p.geometry)])),
  };
  return view;
}

/** Every prototype on a grid. */
function zoo(view) {
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#6f7a58',roughness:1}));
  ground.receiveShadow=true;
  view.scene.add(ground);
  const packets=[],spots={},kinds=Object.keys(view.prototypes);
  let x=0,z=0,row=0;
  for (const kind of kinds) {
    const g=view.prototypes[kind].geometry;
    g.computeBoundingBox();
    const b=g.boundingBox,w=Math.max(2.4,b.max.x-b.min.x+1.6),d=Math.max(2.4,b.max.z-b.min.z+1.6);
    if (x+w>46) {x=0;z+=row+.6;row=0;}
    const cx=x+w/2-(b.max.x+b.min.x)/2,cz=z+d/2-(b.max.z+b.min.z)/2;
    spots[kind]={x:cx,z:cz,size:[b.max.x-b.min.x,b.max.y,b.max.z-b.min.z]};
    const net=kind.endsWith('et') && view.prototypes[kind].castShadow===false;
    packets.push({kind,count:1,data:new Float32Array([cx,0,cz,0,1,1,1,net?(kind==='sport.soccerNet'?2:0):0,1,1,1,0])});
    x+=w;row=Math.max(row,d);
  }
  view.instancer.add('zoo',packets);
  return {spots,extent:[46,z+row]};
}

export async function start({origin,tiles,query,hud}) {
  const view=await createView({query});
  window.bench=Object.assign(window.bench ?? {},{view,THREE});
  if (query.has('zoo')) Object.assign(window.bench,zoo(view));
  else await (await import('./recreation-world.js')).build({view,origin,tiles,query});
  hud.remove();
  view.frame();
}
