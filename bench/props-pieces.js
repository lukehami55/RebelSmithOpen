import {numberParam} from '../src/core/query.js';
import * as THREE from 'three';
import {createProps} from '../src/render/props.js';

const {kinds}=createProps(),counts={},meshes={};
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera();
scene.background=new THREE.Color('#dddcd4');
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#d0cfc4'}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
scene.add(new THREE.HemisphereLight(0xfffaf0,0xc5c8b6,1.9));
const sun=new THREE.DirectionalLight(0xfff4dd,2.4);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;
scene.add(sun,sun.target);
for (const [kind,prototype] of Object.entries(kinds)) {
  const {geometry,material}=prototype;
  const variant=kind==='signal.mast'?8:kind==='sign.speed'?35:0;
  geometry.setAttribute('aVariant',new THREE.InstancedBufferAttribute(new Float32Array([variant,0]),2));
  const mesh=new THREE.InstancedMesh(geometry,material,1);
  mesh.setColorAt(0,new THREE.Color(1,1,1));mesh.castShadow=true;mesh.visible=false;
  if (kind==='signal.head') mesh.position.y=.72;
  if (kind==='wire') {mesh.position.y=1;mesh.scale.z=6;}
  for (const part of prototype.parts?.slice(1) ?? []) {
    part.geometry.setAttribute('aVariant',geometry.attributes.aVariant);
    const extra=new THREE.InstancedMesh(part.geometry,part.material,1);
    extra.setColorAt(0,new THREE.Color(1,1,1));extra.castShadow=part.castShadow;mesh.add(extra);
  }
  scene.add(mesh);meshes[kind]=mesh;counts[kind]=(prototype.parts ?? [prototype]).reduce((n,{geometry:g})=>n+(g.index?.count ?? g.attributes.position.count)/3,0);
}
const title=document.querySelector('h1'),sheet=document.querySelector('main');
const query=new URLSearchParams(location.search);
const direction=new THREE.Vector3(.52,.22,1).normalize();
function draw(kind,width,height,variant,focus) {
  const mesh=meshes[kind],g=mesh.geometry;
  g.attributes.aVariant.setX(0,variant ?? (kind==='signal.mast'?8:kind==='sign.speed'?35:0));g.attributes.aVariant.needsUpdate=true;
  const bounds=new THREE.Box3(),p=new THREE.Vector3();
  for (let i=0;i<g.attributes.position.count;i++) {
    p.fromBufferAttribute(g.attributes.position,i);
    if (kind==='signal.mast' && g.attributes.uv.getY(i)===9) p.x*=g.attributes.aVariant.getX(0);
    p.multiply(mesh.scale).add(mesh.position);p.y=Math.max(0,p.y);bounds.expandByPoint(p);
  }
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  if (focus) {center.set(...focus.slice(0,3));size.set(focus[3],focus[3],0);}
  const aspect=width/height,span=Math.max(size.y+.22*size.z,(size.x+.5*size.z)/aspect,.32)*1.2;
  Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2,near:.01,far:250});
  camera.position.copy(center).addScaledVector(direction,Math.max(span*2,4));camera.lookAt(center);camera.updateProjectionMatrix();
  sun.position.copy(center).add(new THREE.Vector3(-1,2,1).multiplyScalar(span+2));sun.target.position.copy(center);
  Object.assign(sun.shadow.camera,{left:-span*1.5,right:span*1.5,top:span*1.5,bottom:-span*1.5,far:200});sun.shadow.camera.updateProjectionMatrix();
  mesh.visible=true;renderer.setSize(width,height);renderer.render(scene,camera);mesh.visible=false;
}
const details=[
  ['lamp.street','Cobra head',[0,8.63,1.75,1.6]],['lamp.highway','LED head',[0,11.9,2.76,1.35]],
  ['lamp.residential','Post-top lantern',[0,5.19,0,.96]],['lamp.lot','Twin lot lights',[0,7.78,0,1.47]],
  ['lamp.flood','Floodlight bank',[0,15.72,0,2.18]],['lamp.street','Base and access door',[0,.38,0,.93]],
  ['pole.utility','Crossarm and transformer',[0,8.75,0,2.6]],['signal.mast','Pedestrian controls',[0,2.10,0,2.55]],
  ['mailbox','Rural mailbox',[0,1.12,.06,.52],0],['mailbox','Galvanized mailbox',[0,1.12,.06,.52],1],
  ['mailbox','Locking mailbox',[0,1.15,.08,.54],2],['signal.head','Signal optics',[0,.72,.1,1.45]],
  ['lot.corral','Shopping cart',[-.4,.49,.03,1.12]],['shelter','Shelter interior',[.1,1.25,-.42,2.4]],
  ['sign.stop','Reflective blank',[0,2.12,0,1.05]],['hydrant','Fire hydrant',[0,.36,0,.78]]
];
const originals=['sign.stop','sign.street','sign.bus','sign.speed','lamp.street','lamp.highway','lamp.residential','lamp.lot','lamp.flood',
  'hydrant','bench','bin','mailbox','shelter','bikerack','pole.utility','pylon','signal.mast','signal.head','wire','lot.accessible',
  'lot.stop','lot.corral','lot.menu','lot.speaker','lot.clearance','lot.air','lot.bollard'];
function show(kind) {
  const single=meshes[kind];
  sheet.hidden=!!single;renderer.domElement.hidden=!single;
  if (single) {
    const detail=details[Math.floor(numberParam(query,'detail',-1,-1,details.length-1))];
    title.textContent=detail?.[1] ?? kind;draw(kind,innerWidth,innerHeight-48,numberParam(query,'variant',undefined,0,255),detail?.[2]);
    return;
  }
  const inspection=query.has('details');
  const catalogue=[...new Set([...originals,...Object.keys(meshes)])].filter(k=>meshes[k]).map(k=>[k,k]);
  for (const [index,[key,label,focus,variant]] of (inspection?details:catalogue).entries()) {
    draw(key,480,290,variant,focus);
    const item=document.createElement('figure'),a=document.createElement('a'),img=new Image(),caption=document.createElement('figcaption'),cost=document.createElement('small');
    img.src=renderer.domElement.toDataURL();img.alt=key;a.href='?kind='+encodeURIComponent(key)+(inspection?'&detail='+index:'')+(variant!==undefined?'&variant='+variant:'');
    cost.textContent=counts[key]+' tris';caption.append(label,cost);a.append(img,caption);item.append(a);sheet.append(item);
  }
}
document.body.append(renderer.domElement);
show(query.get('kind'));window.bench={counts,ready:true};
