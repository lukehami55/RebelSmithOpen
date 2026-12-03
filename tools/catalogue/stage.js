// Draws one catalogue entry with the game's own prototypes and materials.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {STRIDE} from '../../src/core/packets.js';
import {Instancer} from '../../src/render/instancer.js';
import {createProps} from '../../src/render/props.js';
import {createBuildingMaterials} from '../../src/gen/buildings/materials.js';
import {createBuildingKinds} from '../../src/gen/buildings/prototypes.js';
import {createRecreationMaterials} from '../../src/gen/recreation/materials.js';
import {createRecreationPrototypes,pieceFactories} from '../../src/gen/recreation/pieces.js';
import {createYardPrototypes} from '../../src/gen/yards/pieces.js';
import {createRailKinds,createRailMaterials} from '../../src/gen/rails/materials.js';
import {createWaterMaterials,createWaterPrototypes} from '../../src/gen/water/prototypes.js';
import {createRooftopPrototypes} from '../../src/gen/rooftop/pieces.js';
import {createIndustryPrototypes} from '../../src/gen/industry/pieces.js';
import {createRuralPrototypes} from '../../src/gen/rural/pieces.js';
import {createStreetscapePrototypes} from '../../src/gen/streetscape/pieces.js';
import {createVegetationPrototypes} from '../../src/gen/vegetation/prototypes.js';
import {VegetationLod} from '../../src/gen/vegetation/lod.js';
import {FORM_SIZE} from '../../src/gen/vegetation/species.js';

const GROUND={street:'#4a4a4b',gutter:'#8b8880',road:'#4a4a4b',lot:'#515152',sidewalk:'#a7a297',curb:'#aaa59a',driveAsphalt:'#555555',driveConcrete:'#a09b91',trail:'#6a6862',ballast:'#7b756c',ground:'#6f7d4e',
  concrete:'#a7a297',deck:'#58585a',bed:'#4d3c2c',water:'#3b6472',waterDeep:'#2d4f5e'};

export function createStage(canvas,{size=null}={}) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:Boolean(size)});
  renderer.setPixelRatio(size?1:Math.min(devicePixelRatio,2));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.8;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.05,4000),time={value:0};
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
  scene.environmentIntensity=.45;
  scene.add(new THREE.HemisphereLight(0xdfeaf5,0x8d8a78,.85));
  const sun=new THREE.DirectionalLight(0xfff0da,3);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  scene.add(sun,sun.target);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1,72).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#8c9078',polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8}));
  floor.receiveShadow=true;scene.add(floor);
  const paint=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  const materials={...createRailMaterials(),...createWaterMaterials(time,{mirror:false}),...createBuildingMaterials({}),...createRecreationMaterials({uniforms:{uTime:time}}),paint};
  for (const [k,c] of Object.entries(GROUND)) materials[k]??=new THREE.MeshLambertMaterial({color:c});
  const pieces=pieceFactories();
  const prototypes={...createProps().kinds,...createBuildingKinds(materials),...createRecreationPrototypes(pieces),...createYardPrototypes(pieces),...createRailKinds(),...createWaterPrototypes(time),
    ...createRooftopPrototypes(pieces),...createIndustryPrototypes(pieces),...createRuralPrototypes(pieces),...createStreetscapePrototypes(pieces)};
  const group=new THREE.Group();scene.add(group);
  let instancer=null,plants=null,lod=null,missing=new Set();
  const tris=g=>(g.index?.count ?? g.attributes.position?.count ?? 0)/3;

  async function plantLod() {
    if (!plants) {
      // The page carries its own bark photos.
      const real=window.fetch;
      window.fetch=(url,...rest)=>{const held=window.ASSETS?.[String(url).split('/').pop()];return held?real(held,...rest):real(url,...rest);};
      try {plants=await createVegetationPrototypes({renderer,quality:'high',base:'assets/vegetation/',textureSize:256});} finally {window.fetch=real;}
    }
    if (!lod) {lod=new VegetationLod({scene,prototypes:plants});lod.setSun?.(new THREE.Vector3(.5,.75,.45).normalize());
      plants.uniforms.uSky?.value.forEach?.(v=>v.set(.55,.6,.62));}
    return lod;
  }
  function clear() {
    for (const m of [...group.children]) {group.remove(m);m.geometry.dispose();}
    if (instancer) for (const pool of instancer.kinds.values()) for (const m of pool.meshes) {scene.remove(m);m.geometry.dispose();m.dispose();}
    instancer=null;
    lod?.removeTile('show');
  }
  const row=i=>[i.x ?? 0,i.y ?? 0,i.z ?? 0,i.yaw ?? 0,...(i.scale ?? [1,1,1]),i.variant ?? 0,...(i.tint ?? [1,1,1]),i.extra ?? 0];

  /** result: what a descriptor's preview returned. -> {triangles, pieces} */
  async function show(result) {
    clear();
    missing=new Set();
    let triangles=0,count=0;
    const box=new THREE.Box3(),one=new THREE.Box3(),m4=new THREE.Matrix4();
    const byKind=new Map(),veg=[],forms=[];
    const add=(kind,data,n)=>{if (!byKind.has(kind)) byKind.set(kind,[]);for (let k=0;k<n;k++) byKind.get(kind).push(Array.from(data.subarray(k*STRIDE,(k+1)*STRIDE)));};
    for (const i of result.instances ?? []) {
      if (i.data) add(i.kind,i.data,i.count);
      else {if (!byKind.has(i.kind)) byKind.set(i.kind,[]);byKind.get(i.kind).push(row(i));}
    }
    instancer=new Instancer(scene,prototypes);
    const packets=[];
    for (const [kind,rows] of byKind) {
      if (kind.startsWith('veg:')) {veg.push({kind,count:rows.length,data:new Float32Array(rows.flat())});for (const r of rows) {const s=FORM_SIZE[kind.slice(4)] ?? [1,1],q=rows.length>1?.7:.85;box.expandByPoint(new THREE.Vector3(r[0]-s[1]*r[4]*q,r[1],r[2]-s[1]*r[4]*q));box.expandByPoint(new THREE.Vector3(r[0]+s[1]*r[4]*q,r[1]+s[0]*r[5],r[2]+s[1]*r[4]*q));}count+=rows.length;forms.push([kind.slice(4),rows.length]);continue;}
      const proto=prototypes[kind];
      if (!proto) {missing.add(kind);continue;}
      count+=rows.length;
      for (const part of proto.parts ?? [proto]) {
        triangles+=tris(part.geometry)*rows.length;
        part.geometry.computeBoundingBox();
        for (const r of rows) {
          m4.makeRotationY(r[3]);m4.scale(new THREE.Vector3(...(proto.wire?[1,1,r[6]]:r.slice(4,7))));m4.setPosition(r[0],r[1],r[2]);
          box.union(one.copy(part.geometry.boundingBox).applyMatrix4(m4));
        }
      }
      packets.push({kind,count:rows.length,data:new Float32Array(rows.flat())});
    }
    instancer.add('show',packets);
    while (instancer.dirty.size) for (const kind of [...instancer.dirty]) {instancer.dirty.delete(kind);instancer.rebuild(kind);}
    for (const packet of result.meshes ?? []) {
      if (!packet || packet.lod==='far' || !packet.index?.length) continue;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(packet.position,3));
      if (packet.normal) g.setAttribute('normal',new THREE.BufferAttribute(packet.normal,3,packet.normal instanceof Int16Array || packet.normal instanceof Int8Array));
      else g.computeVertexNormals();
      if (packet.uv) g.setAttribute('uv',new THREE.BufferAttribute(packet.uv,2));
      if (packet.color) g.setAttribute('color',new THREE.BufferAttribute(packet.color,packet.colorSize ?? 3,!(packet.color instanceof Float32Array)));
      for (const [name,a] of Object.entries(packet.extra ?? {})) g.setAttribute(name,new THREE.BufferAttribute(a.array,a.itemSize,Boolean(a.normalized)));
      g.setIndex(new THREE.BufferAttribute(packet.index,1));
      g.computeBoundingBox();
      const material=materials[packet.material];
      if (!material) missing.add(`material ${packet.material}`);
      const mesh=new THREE.Mesh(g,material ?? new THREE.MeshLambertMaterial({color:'#b0aaa0',vertexColors:Boolean(packet.color)}));
      mesh.castShadow=Boolean(packet.castShadow);mesh.receiveShadow=true;mesh.frustumCulled=false;
      mesh.renderOrder={water:1,recPaint:1,paint:2,recFabric:2}[packet.material] ?? 0;
      group.add(mesh);
      box.union(g.boundingBox);
      triangles+=packet.index.length/3;
    }
    const list=result.plants ?? (result.plant?[result.plant]:[]);
    if (list.length || veg.length) {
      const l=await plantLod();
      for (const [f,n] of forms) triangles+=(plants.forms[f]?.tiers[0].triangles ?? 0)*n;
      for (const p of list) {
        const [h,r]=FORM_SIZE[p.form] ?? [1,1],sy=(p.height ?? h)/h,sx=(p.width?p.width/2:r)/r;
        veg.push({kind:p.form,count:1,data:new Float32Array([p.x ?? 0,0,p.z ?? 0,p.yaw ?? .6,sx,sy,sx,0,...(p.tint ?? [1,1,1]),p.extra ?? .3])});
        box.expandByPoint(new THREE.Vector3((p.x ?? 0)-r*sx,0,(p.z ?? 0)-r*sx));box.expandByPoint(new THREE.Vector3((p.x ?? 0)+r*sx,h*sy,(p.z ?? 0)+r*sx));
        count++;
        triangles+=plants.forms[p.form]?.tiers[0].triangles ?? 0;
      }
      l.addTile('show',veg);
      l.cells?.forEach(c=>{c.reach=1e9;});
      for (const f of Object.values(plants.forms)) for (const t of f.tiers) t.range.set(...(t.name==='near'?[-1,0,1e8,1.1e8]:[1e9,1.1e9,1.2e9,1.3e9]));
      plants.impostor.material.userData.uniforms?.uRange.value.set(1e9,1.1e9,0,0);
    }
    if (box.isEmpty()) box.set(new THREE.Vector3(-1,0,-1),new THREE.Vector3(1,1,1));
    last=held ?? box;
    return {triangles:Math.round(triangles),pieces:count,missing:[...missing],box};
  }
  let last=new THREE.Box3(),held=null,controls=null;
  function frame(direction=[.62,.42,1],fit=1.06) {
    const c=last.getCenter(new THREE.Vector3()),s=last.getSize(new THREE.Vector3()),r=Math.max(.25,s.length()/2);
    // Fit the box's corners rather than its sphere, so flat things fill the frame.
    const dir=new THREE.Vector3(...(s.y<r*.25?[.55,.75,.9]:direction)).normalize(),f=dir.clone().negate(),right=new THREE.Vector3().crossVectors(f,new THREE.Vector3(0,1,0)).normalize(),up=new THREE.Vector3().crossVectors(right,f);
    const tv=Math.tan(camera.fov*Math.PI/360),th=tv*camera.aspect;
    let d=0;
    for (let k=0;k<8;k++) {
      const q=new THREE.Vector3(k&1?last.max.x:last.min.x,k&2?last.max.y:last.min.y,k&4?last.max.z:last.min.z).sub(c),z=q.dot(f);
      d=Math.max(d,Math.abs(q.dot(right))/th-z,Math.abs(q.dot(up))/tv-z);
    }
    d=d*fit+.05;
    camera.position.copy(c).addScaledVector(dir,d);camera.near=Math.max(.02,d/400);camera.far=d*12+200;camera.lookAt(c);camera.updateProjectionMatrix();
    floor.position.set(c.x,(last.min.y<-.8?last.min.y:0)-.012,c.z);floor.scale.setScalar(r*1.75);
    sun.position.copy(c).add(new THREE.Vector3(.72,1,.42).multiplyScalar(r*2.4));sun.target.position.copy(c);
    const q=sun.shadow.camera;Object.assign(q,{left:-r*1.3,right:r*1.3,top:r*1.3,bottom:-r*1.3,near:.01,far:r*6});q.updateProjectionMatrix();
    if (controls) {controls.target.copy(c);controls.minDistance=r*.3;controls.maxDistance=d*3;controls.update();}
  }
  function resize(w,h) {renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function render(t=0) {time.value=t;lod?.update(camera,0);renderer.render(scene,camera);}
  function orbit() {
    controls=new OrbitControls(camera,canvas);
    controls.enableDamping=true;controls.enablePan=false;controls.maxPolarAngle=Math.PI*.53;
    return controls;
  }
  return {camera,look:d=>frame(d,1.25),hold() {held=last.clone();},release() {held=null;},show,frame,resize,render,orbit,get controls() {return controls;},renderer,scene,floor,prototypes,box:()=>last};
}
