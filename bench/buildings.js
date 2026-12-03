// Buildings kit on real tiles under the game's own sky, sun cascades, probe and ground.
// ?at=lat,lon&r=1 (tile radius)&lidar=0&lod=all|far&night=0..1&quality=balanced&frontage
// Scripts drive it through window.bench.
import * as THREE from 'three';
import {TileSource,computeWorldOrigin} from '../src/data/tile-source.js';
import {LidarSource} from '../src/data/lidar/index.js';
import {createSky} from '../src/render/sky.js';
import {createSun} from '../src/render/sun.js';
import {generateGround} from '../src/gen/ground/index.js';
import * as kit from '../src/gen/buildings/index.js';
import {createBuildingMaterials} from '../src/gen/buildings/materials.js';
import {uprights,landmarkEvidence} from '../src/gen/landmarks/index.js';
import {createBuildingPrototypes} from '../src/gen/buildings/prototypes.js';

const q=new URLSearchParams(location.search),at=(q.get('at') ?? '45.0369,-93.4172').split(',').map(Number),R=Number(q.get('r') ?? 1);
const hud=document.getElementById('hud'),quality=q.get('quality') ?? 'balanced';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=Number(q.get('exposure') ?? .78);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.25,14000);
scene.fog=new THREE.FogExp2('#ffffff',.00024);
const night=Number(q.get('night') ?? 0),uniforms={uNight:{value:night}};
const sky=await createSky(renderer,scene,{url:'/assets/sky/daylight.hdr'});
scene.environmentIntensity=.8*(1-night*.95);
sky.probe.intensity=.7*(1-night*.94);
const sun=createSun(scene,sky.sun,quality,[1,.95,.87],4.2*(1-night*.99));
const materials=createBuildingMaterials({uniforms}),prototypes=createBuildingPrototypes();
// Plain stand-ins for the ground kit's materials, so this page does not depend on them.
const plain=(c,rough=.95)=>new THREE.MeshStandardMaterial({color:new THREE.Color(...c),roughness:rough,side:THREE.DoubleSide});
const lawn=plain([.085,.12,.045]),GROUND={ground:lawn,street:plain([.055,.056,.058]),lot:plain([.075,.075,.076]),driveway:plain([.27,.26,.245]),driveAsphalt:plain([.07,.07,.072]),driveConcrete:plain([.27,.26,.245]),sidewalk:plain([.33,.32,.3]),
  gutter:plain([.28,.27,.26]),curb:plain([.34,.33,.31]),trail:plain([.12,.11,.1]),concrete:plain([.3,.29,.28]),bed:plain([.09,.06,.04]),water:plain([.02,.04,.05],.1)};
const arid=plain([.24,.19,.13]);

const source=new TileSource(),lidar=new LidarSource({assetBase:'/assets/'}),origin=computeWorldOrigin(...at),registry=new Map();
const tiles=[],plans=[],groups=[],stats={all:0,near:0,far:0,draws:0,classes:{},errors:[],instances:0,lidar:0,timing:{}};
const heightAt=(x,z)=>{
  const t=tiles.find(v=>x>=v.bounds[0] && x<v.bounds[2] && z>=v.bounds[1] && z<v.bounds[3]) ?? tiles[0];
  return t?t.height(x,z):0;
};
function geometryOf(p) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(p.position,3));
  if (p.normal) g.setAttribute('normal',new THREE.BufferAttribute(p.normal,3,!(p.normal instanceof Float32Array)));
  if (p.uv) g.setAttribute('uv',new THREE.BufferAttribute(p.uv,2));
  if (p.color) g.setAttribute('color',new THREE.BufferAttribute(p.color,p.colorSize ?? 3,!(p.color instanceof Float32Array)));
  for (const [k,x] of Object.entries(p.extra ?? {})) g.setAttribute(k,new THREE.BufferAttribute(x.array,x.itemSize,Boolean(x.normalized)));
  g.setIndex(new THREE.BufferAttribute(p.index,1));
  if (!p.normal) g.computeVertexNormals();
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
function install(out,kind,tile) {
  const group=new THREE.Group();
  group.userData.kind=kind;
  for (const p of out.meshes) {
    if (!p) continue;
    const material=kind==='ground'?(p.material==='ground' && tile.region.arid?arid:GROUND[p.material]):materials[p.material];
    if (kind==='ground' && !material) continue;
    if (!material) {stats.errors.push('no material '+p.material);continue;}
    const m=new THREE.Mesh(geometryOf(p),material);
    m.castShadow=Boolean(p.castShadow);m.receiveShadow=p.receiveShadow!==false;m.userData={lod:p.lod,packet:p};
    m.matrixAutoUpdate=false;
    group.add(m);
    if (kind!=='ground') {stats[p.lod]=(stats[p.lod] ?? 0)+p.index.length/3;stats.draws++;}
  }
  for (const p of kind==='ground'?[]:out.instances) {
    const proto=prototypes[p.kind];
    if (!proto) {stats.errors.push('no prototype '+p.kind);continue;}
    for (const part of proto.lods[0].parts) {
      const m=new THREE.InstancedMesh(part.geometry,materials[part.material],p.count),o=new THREE.Object3D(),c=new THREE.Color();
      for (let i=0;i<p.count;i++) {
        const d=p.data.subarray(i*12,i*12+12);
        o.position.set(d[0],d[1],d[2]);o.rotation.set(0,d[3],0);o.scale.set(d[4],proto.wire?1:d[5],d[6]);o.updateMatrix();
        if (proto.wire) o.matrix.elements[9]=d[5];
        m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setRGB(d[8],d[9],d[10]));
      }
      m.computeBoundingSphere();
      m.castShadow=part.castShadow;m.receiveShadow=true;m.userData={lod:'near',packet:{fade:[0,proto.lods[0].distance],bounds:null}};
      group.add(m);
      stats.draws++;stats.instances+=p.count;
    }
  }
  scene.add(group);
  groups.push(group);
  return group;
}
const jobs=[],far=q.get('lod')==='far';
for (let tz=-R;tz<(q.has('odd')?R+1:R);tz++) for (let tx=-R;tx<(q.has('odd')?R+1:R);tx++) jobs.push([tx,tz]);
let done=0,genMs=0;
const marks=[];
const time=(name,f)=>{const t=performance.now(),v=f();(stats.timing[name] ??=[]).push(performance.now()-t);return v;};
async function one([tx,tz]) {
  for (let attempt=0;attempt<3;attempt++) try {
    const tile=await source.load(tx,tz,origin,AbortSignal.timeout(60000));
    tile.lidar=null;
    if (q.get('lidar')!=='0') tile.lidar=await lidar.load(tile.bounds,origin,{signal:AbortSignal.timeout(40000),buildings:tile.vectors.nearBuildings,upright:uprights(tile.vectors.landmarks),groundHeight:tile.rawHeight}).catch(e=>{stats.errors.push('lidar '+e.message);return null;});
    stats.lidar+=tile.lidar?Object.values(tile.lidar.roofs).filter(r=>r.confidence>.45).length:0;
    await landmarkEvidence(tile,AbortSignal.timeout(20000)).catch(()=>{});
    tile.buildingPlan=time('plan',()=>kit.planBuildings(tile));
    let g=null;
    if (q.get('ground')!=='0') try {g=generateGround(tile,registry);} catch (e) {stats.errors.push('ground '+e.stack);}
    if (!g) {tile.height=tile.rawHeight;tile.surfaceAt=()=>'ground';tile.clearance=()=>12;}
    tiles.push(tile);
    if (g) install(g,'ground',tile);
    const t0=performance.now();
    const out=time('near',()=>kit.generateBuildings(tile));
    genMs+=performance.now()-t0;
    plans.push(...tile.buildingPlan.buildings.filter(p=>p.owned));
    for (const [k,v] of Object.entries(out.meta.classes)) {const c=stats.classes[k] ??= {count:0,all:0,near:0};for (const x in v) c[x]+=v[x];}
    stats.errors.push(...out.meta.errors);
    marks.push(...out.meta.landmarks);
    const near=install(out,'near',tile);
    near.visible=!far;
    if (kit.generateFarBuildings) {
      const f=time('far',()=>kit.generateFarBuildings(tile));
      stats.errors.push(...(f.meta.errors ?? []));
      stats.farClasses ??= {};
      for (const [k,v] of Object.entries(f.meta.classes ?? {})) {const c=stats.farClasses[k] ??= {count:0,far:0};c.count+=v.count;c.far+=v.far;}
      install(f,'far',tile).visible=far;
    }
    hud.textContent=`${++done}/${jobs.length}`;
    return;
  } catch (error) {if (attempt===2) stats.errors.push(`${tx},${tz} ${error.stack}`);}
}
const queue=jobs.slice();
await Promise.all(Array.from({length:4},async()=>{for (let j;(j=queue.shift());) await one(j);}));
hud.style.display='none';

if (q.has('frontage')) for (const p of plans) for (const [a,c,w] of [[p.door,0x2255ff,.9],[p.garage,0xff4422,p.garage?.width ?? 1]]) if (a) {
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,.06,4),new THREE.MeshStandardMaterial({color:c}));
  m.position.set(a.x+a.dirX*2,heightAt(a.x+a.dirX*2,a.z+a.dirZ*2)+.1,a.z+a.dirZ*2);m.rotation.y=Math.atan2(a.dirX,a.dirZ);scene.add(m);
}

const forward=new THREE.Vector3(),focus=new THREE.Vector3(),near=new THREE.Vector3();
const only={kind:null};
function frame(shadows=true) {
  // A near packet is dropped beyond its fade, as the game may do: the shader has dithered it away by then.
  for (const g of groups) for (const m of g.children) {
    const fade=m.userData.packet?.fade,s=m.geometry.boundingSphere;
    m.visible=(!fade || g.userData.kind==='far' || m.isInstancedMesh || near.copy(m.geometry.boundingBox.min).max(near.copy(camera.position).min(m.geometry.boundingBox.max)).distanceTo(camera.position)<fade[1] || s.distanceToPoint(camera.position)<fade[1]) && !(only.kind==='nonear' && m.userData.lod==='near');
  }
  camera.updateMatrixWorld();
  camera.getWorldDirection(forward);forward.y=0;forward.normalize();
  focus.copy(camera.position);focus.y=heightAt(focus.x,focus.z);
  if (shadows) sun.update(focus,forward,true);
  sky.dome.position.copy(camera.position);
  renderer.render(scene,camera);
}
window.bench={ready:true,marks,stats,plans,tiles,groups,heightAt,THREE,scene,camera,renderer,uniforms,materials,origin,only,frame,
  get genMs() {return genMs;},
  show(kind) {for (const g of groups) if (g.userData.kind!=='ground') g.visible=kind==='none'?false:g.userData.kind===kind;},
  look({eye,target,fov=58}) {camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(...eye);camera.lookAt(...target);frame();},
  /** Stand in front of a building: distance d out from its door, h above ground, slid s to the side. */
  stand(p,{d=12,h=1.7,s=0,fov=55,th=2.2}={}) {
    const a=p.door ?? p.garage ?? {x:p.center[0],z:p.center[1],dirX:0,dirZ:1};
    const x=a.x+a.dirX*d-a.dirZ*s,z=a.z+a.dirZ*d+a.dirX*s;
    this.look({eye:[x,heightAt(x,z)+h,z],target:[a.x,heightAt(a.x,a.z)+th,a.z],fov});
  },
  orbit(p,{d=30,h=14,a=0,th=3,fov=50}={}) {
    const [x,z]=p.center,ex=x+Math.cos(a)*d,ez=z+Math.sin(a)*d;
    this.look({eye:[ex,heightAt(ex,ez)+h,ez],target:[x,heightAt(x,z)+th,z],fov});
  },
  /** Houses whose street side the fixed sun lights, nearest first. */
  lit(kind,f=()=>true) {return plans.filter(p=>p.kind===kind && p.door && p.door.dirX*sky.sun.x+p.door.dirZ*sky.sun.z>.25 && f(p)).sort((a,b)=>Math.hypot(...a.center)-Math.hypot(...b.center));},
  find:(kind,i=0,f=()=>true)=>plans.filter(p=>p.kind===kind && f(p)).sort((a,b)=>Math.hypot(...a.center)-Math.hypot(...b.center))[i],
  async time(frames=30,refresh=true) {
    const gl=renderer.getContext(),px=new Uint8Array(4),times=[];
    if (refresh) frame();
    for (let i=0;i<frames;i++) {const t=performance.now();renderer.render(scene,camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);times.push(performance.now()-t);}
    times.sort((a,b)=>a-b);
    return {ms:times[frames>>1],calls:renderer.info.render.calls,tris:renderer.info.render.triangles};
  },
  info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles})};
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
window.bench.look({eye:[0,heightAt(0,0)+60,120],target:[0,heightAt(0,0),0]});
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];});
addEventListener('pointerup',()=>{drag=null;});
addEventListener('pointermove',e=>{
  if (!drag) return;
  camera.rotation.order='YXZ';camera.rotation.y-=(e.clientX-drag[0])*.004;camera.rotation.x-=(e.clientY-drag[1])*.004;drag=[e.clientX,e.clientY];frame();
});
addEventListener('keydown',e=>{
  const d=camera.getWorldDirection(new THREE.Vector3()),r=new THREE.Vector3().crossVectors(d,camera.up).normalize(),k={w:[d,1],s:[d,-1],d:[r,1],a:[r,-1],e:[camera.up,1],q:[camera.up,-1]}[e.key];
  if (k) {camera.position.addScaledVector(k[0],k[1]*2);frame();}
});
