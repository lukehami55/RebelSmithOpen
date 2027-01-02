// The creature alone on a plain, under the game's own sky, sun, shadows and film curve. Not shipped: opened by `vite` and by shoot.mjs.
//   /tools/creature/viewer.html?hour=15&slope=.1&kind=flyer   drag to turn, wheel to come near, keys 1-9 for what it does
import * as THREE from 'three';
import {TIERS} from '../../src/settings.js';
import {createView} from '../../src/render/view.js';
import {createSky} from '../../src/render/sky.js';
import {createSun} from '../../src/render/sun.js';
import {setSeason,SUMMER} from '../../src/render/season.js';
import {createCreature} from '../../src/sim/monster/creature/index.js';
import {FLYER} from '../../src/sim/monster/flyer/kind.js';

const q=new URLSearchParams(location.search),hour=+(q.get('hour') ?? 15),slope=+(q.get('slope') ?? 0),rough=+(q.get('rough') ?? 0),canvas=document.getElementById('scene');
const quality=q.get('quality') ?? 'high',view=createView(canvas,{fov:50,quality},TIERS[quality]),{renderer,scene,camera}=view;
const sky=await createSky(renderer,scene,{base:'/assets/sky/'}),sun=createSun(scene,sky.light.direction,TIERS[quality].shadows);
setSeason(SUMMER);
function light(h) {sky.setHour(h,40);sun.set(sky.light.direction,sky.light.colour,sky.light.intensity);view.light(sky);}
light(hour);
const height=(x,z)=>slope*z+rough*(Math.sin(x*.07)*Math.cos(z*.09)*4+Math.sin(x*.23+z*.17)*.8);
const plane=new THREE.PlaneGeometry(1600,1600,320,320).rotateX(-Math.PI/2),pos=plane.attributes.position;
for (let i=0;i<pos.count;i++) pos.setY(i,height(pos.getX(i),pos.getZ(i)));
plane.computeVertexNormals();
const tile=document.createElement('canvas');tile.width=tile.height=256;
{const g=tile.getContext('2d');g.fillStyle='#77746c';g.fillRect(0,0,256,256);for (let i=0;i<5000;i++) {g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.05)`;g.fillRect(Math.random()*256,Math.random()*256,2,2);}g.strokeStyle='#5d5a54';g.lineWidth=2;g.strokeRect(0,0,256,256);}
const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(160,160);map.anisotropy=8;
const ground=new THREE.Mesh(plane,new THREE.MeshStandardMaterial({map,roughness:.95}));
ground.receiveShadow=true;scene.add(ground);
const creature=await createCreature({scene,base:'/',quality,kind:{flyer:FLYER}[q.get('kind')],renderer:q.has('probe')?null:renderer});
creature.place(0,0,0);
const steps=[],strikes=[],lands=[];
creature.onStep=e=>steps.push({...e,t:time});creature.onStrike=e=>strikes.push({...e,t:time});creature.onLand=e=>lands.push({...e,t:time});
let time=0;
const want={x:0,z:0,yaw:0,ground:height,look:null},forward=new THREE.Vector3(),focus=new THREE.Vector3();
const api=window.viewer={creature,want,view,scene,camera,renderer,sky,sun,steps,strikes,lands,height,light,THREE,
  get time() {return time;},
  /** Runs the clock in frames of 1/60 s; each(t) may steer. */
  run(seconds,speed=0,spin=0,h=1/60,each=null) {for (let t=0;t<seconds-1e-6;t+=h) {each?.(want,h,time);want.yaw+=spin*h;want.x+=Math.sin(want.yaw)*speed*h;want.z+=Math.cos(want.yaw)*speed*h;creature.update(h,want);time+=h;}},
  bone(name) {creature.object.updateWorldMatrix(true,true);return creature.object.getObjectByName(name).getWorldPosition(new THREE.Vector3());},
  look(eye,to,fov=40) {camera.position.set(...eye);camera.lookAt(...to);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();},
  draw() {
    camera.getWorldDirection(forward);forward.y=0;forward.normalize();
    focus.set(creature.at.x,creature.at.y+25,creature.at.z);if (api.near) focus.copy(api.near);
    sun.update(focus,forward.set(0,0,0),true,false);
    sky.dome.position.copy(camera.position);
    view.render();
  },
};
await view.warm();
api.run(2);api.look([70,12,95],[0,28,-4],40);api.draw();
api.ready=true;
if (!q.has('still')) {
  let last=0,a=.6,b=.12,d=130,drag=null,go=0;
  onpointerdown=e=>{drag=[e.clientX,e.clientY];};onpointerup=()=>{drag=null;};onpointermove=e=>{if (drag) {a-=(e.clientX-drag[0])*.006;b+=(e.clientY-drag[1])*.004;drag=[e.clientX,e.clientY];}};
  onwheel=e=>{d*=Math.exp(e.deltaY*.001);};
  const acts=[['roar'],['swipe',{side:'L'}],['swipe',{side:'R'}],['stomp',{side:'L'}],['tail',{side:'L'}],['breath',{seconds:3}],['shield',{seconds:3}],['stagger',{side:'R',strength:1}],['topple',{yaw:2}],['rise']];
  onkeydown=e=>{const k='1234567890'.indexOf(e.key);if (k>=0) creature.act(...acts[k]);if (e.key==='r') creature.act('recoil',{side:'L'});if (e.key==='k') creature.act('buckle',{side:'L'});if (e.key==='w') go=go?0:6.5;if (e.key==='o') creature.setWeak('chest','open');if (e.key==='b') creature.setWeak('chest','broken');if (e.key==='h') creature.hit({part:'chest',...creature.weak()[0],dx:0,dy:0,dz:-1,strength:1});};
  requestAnimationFrame(function frame(now) {
    const dt=Math.min(.05,(now-last)/1000);last=now;
    want.z+=go*dt;creature.update(dt,want);time+=dt;
    const c=creature.at;api.look([c.x+Math.sin(a)*Math.cos(b)*d,c.y+26+Math.sin(b)*d,c.z+Math.cos(a)*Math.cos(b)*d],[c.x,c.y+28,c.z],45);api.draw();
    requestAnimationFrame(frame);
  });
}
