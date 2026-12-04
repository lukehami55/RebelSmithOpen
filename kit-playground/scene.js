import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import earcut from 'earcut';
import {createBuildingPrototypes} from '../src/gen/buildings/prototypes.js';
import {createRecreationPrototypes} from '../src/gen/recreation/pieces.js';
import {createProps} from '../src/render/props.js';
import {boatGeometry} from '../src/gen/water/prototypes.js';
import {buildForm} from '../src/gen/vegetation/forms.js';
import {rect} from './kits.js';

const swatch={wall:'#c6ae91',roof:'#514b4b',trim:'#e3d6b9',glass:'#85a8b4',opening:'#71898c',water:'#468eab',paint:'#fdf5d7'};
const nameColor=k=>Object.entries(swatch).find(([a])=>String(k).toLowerCase().includes(a))?.[1]??'#a7b09b';
const material=(g,color='#fff',extra={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,vertexColors:g.hasAttribute('color'),roughness:.83,...extra});
function geometry(p){
 const g=new T.BufferGeometry(),a=(key,v,n,norm=false)=>{if(v)g.setAttribute(key,new T.BufferAttribute(v,n,norm));};
 a('position',p.position,3);a('normal',p.normal,3,!(p.normal instanceof Float32Array));a('uv',p.uv,2);
 if(p.color){const n=p.colorSize??3,linear=new Float32Array(p.position.length);for(let i=0;i<linear.length/3;i++)for(let c=0;c<3;c++){
 const v=p.color[i*n+c];linear[i*3+c]=p.color instanceof Float32Array?v:(v/255)**2;
 }a('color',linear,3);}
 if(p.index)g.setIndex(new T.BufferAttribute(p.index,1));if(!p.normal)g.computeVertexNormals();return g;
}
function surface(r){
 const rings=[r.outer,...r.holes],flat=rings.flat(),starts=[];let n=0;
 rings.forEach((a,i)=>{if(i)starts.push(n);n+=a.length;});
 const ix=earcut(flat.flat(),starts),p=new Float32Array(flat.flatMap(([x,z])=>[x,typeof r.y==='function'?r.y(x,z):r.y,z]));
 const m=geometry({position:p,index:new Uint32Array(ix)});return new T.Mesh(m,material(m,r.color,r.alpha?{transparent:true,opacity:r.alpha,depthWrite:false}:{}));
}
function stroke({points,width,color,y}){
 const g=new T.Group();
 for(let i=1;i<points.length;i++){const [a,b]=points.slice(i-1,i+1),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.001)continue;
 const q=new T.Mesh(new T.BoxGeometry(length,.015,width),new T.MeshBasicMaterial({color}));q.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2);q.rotation.y=-Math.atan2(dz,dx);g.add(q);}
 return g;
}

let buildings,rec,street;
const plantCache=new Map(),boatCache=new Map();
function prototype({kind,family,tier}){
 if(family==='veg'){
  const key=kind+'/'+tier;
  if(!plantCache.has(key)){
   const f=buildForm(kind.slice(4)),a=f[tier]??f.near??f.far,g=geometry(a);
   const v=new Float32Array(a.position.length),leaf=new T.Color('#809956'),wood=new T.Color('#876953'),leafDark=new T.Color('#4e7643');
   for(let i=0;i<v.length/3;i++){const bark=(a.data[i*4]??10)<4,q=(a.data[i*4+3]??180)/255,c=bark?wood:leafDark.clone().lerp(leaf,q);v.set([c.r,c.g,c.b],i*3);}
   g.setAttribute('color',new T.BufferAttribute(v,3));plantCache.set(key,{geometry:g,material:material(g)});
  }return plantCache.get(key);
 }
 if(family==='water'){
  if(!boatCache.has(kind)){const g=boatGeometry(kind.split('.').at(-1));boatCache.set(kind,{geometry:g,material:material(g)});}
  return boatCache.get(kind);
 }
 if(family==='props')return (street??=createProps().kinds)[kind];
 if(family==='rec'||/^(site|sport|play|golf|yard)\./.test(kind))return (rec??=createRecreationPrototypes())[kind];
 return (buildings??=createBuildingPrototypes())[kind];
}
function place(p,add){
 const pr=prototype(p);if(!pr){return false;}
 const parts=pr.lods?.[0].parts??pr.parts??[pr],group=new T.Group();group.position.set(p.x,p.y??0,p.z);group.rotation.y=p.yaw??0;group.scale.set(p.sx??1,pr.wire?1:p.sy??1,p.sz??1);
 for(const part of parts){
  const g=part.geometry;let m;
  if(p.family==='props'||(/^(site|sport|play|golf)\./.test(p.kind)&&part.material)){
   const local=g.clone();local.setAttribute('aVariant',new T.InstancedBufferAttribute(new Float32Array([p.variant??0,p.extra??0]),2));
   m=new T.InstancedMesh(local,part.material,1);m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,new T.Color(...(p.tint??[1,1,1])));
   m.userData.ownedGeometry=true;
  }else{
   m=new T.Mesh(g,material(g,nameColor(part.material??p.kind)));
   if(g.hasAttribute('color'))m.material.color.set('#fff');
   if(p.tint&&!g.hasAttribute('color'))m.material.color.multiply(new T.Color(...p.tint));
  }
  m.userData.sharedGeometry=!m.userData.ownedGeometry;
  m.userData.sharedMaterial=m.isInstancedMesh;
  group.add(m);
 }add(p.kind,group);return true;
}

export function createViewer(host,failed){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor('#29352b');
 renderer.outputColorSpace=T.SRGBColorSpace;host.prepend(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed('Graphics context was lost. Reload the page to retry.');});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.03,1200);
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI/2-.07;
 scene.add(new T.HemisphereLight('#fbf5e3','#899381',2.35));
 const sun=new T.DirectionalLight('#fff0d2',2.5);sun.position.set(-18,35,21);scene.add(sun);
 let group=new T.Group(),grid=null,mode='orbit',groups=new Map(),bounds=null;
 scene.add(group);
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();};
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 const dispose=o=>o.traverse(m=>{if(m.geometry&&!m.userData.sharedGeometry)m.geometry.dispose();if(m.material&&!m.userData.sharedMaterial)m.material.dispose();});
 const view=type=>{
  mode=type;if(!bounds)return;
  const c=bounds.getCenter(new T.Vector3()),s=bounds.getSize(new T.Vector3()),r=s.length()/2||2;
  const distance=r*1.12/Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.max(1,.84/camera.aspect);
  const direction=new T.Vector3(...(type==='top'?[0,1,.001]:[.81,.65,1])).normalize();
  camera.position.copy(c).addScaledVector(direction,distance);orbit.target.copy(c);orbit.minDistance=Math.max(.3,r*.22);orbit.maxDistance=distance*4;orbit.enableRotate=type!=='top';orbit.update();
 };
 const zoom=f=>{const d=camera.position.clone().sub(orbit.target);d.setLength(T.MathUtils.clamp(d.length()*f,orbit.minDistance,orbit.maxDistance));camera.position.copy(orbit.target).add(d);orbit.update();};
 host.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(mode==='top')return;
  const d=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));d.theta+=e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0;
  d.phi=T.MathUtils.clamp(d.phi+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),.07,Math.PI/2-.07);camera.position.copy(orbit.target).add(new T.Vector3().setFromSpherical(d));orbit.update();
 });
 renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera);});
 const install=(data,{reframe=true}={})=>{
  dispose(group);scene.remove(group);group=new T.Group();scene.add(group);groups=new Map();const counts=new Map(),missing=new Set();
  const add=(name,item)=>{if(!groups.has(name)){const g=new T.Group();groups.set(name,g);group.add(g);}
    counts.set(name,(counts.get(name)??0)+1);groups.get(name).add(item);};
  for(const p of data.surfaces??[])add(p.kind,surface(p));
  for(const l of data.lines??[])add(l.kind,stroke(l));
  for(const p of data.packets?.meshes??[]){const g=geometry(p);add(p.material,new T.Mesh(g,material(g,g.hasAttribute('color')?'#fff':nameColor(p.material))));}
  for(const p of data.packets?.instances??[])for(let i=0;i<p.count;i++){const d=p.data.subarray(i*12,i*12+12);
    if(!place({kind:p.kind,x:d[0],y:d[1],z:d[2],yaw:d[3],sx:d[4],sy:d[5],sz:d[6],variant:d[7],tint:[d[8],d[9],d[10]],extra:d[11]},add))missing.add(p.kind);}
  for(const p of data.objects??[])if(!place(p,add))missing.add(p.kind);
  if(data.points?.length){const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(data.points.flat(),3));add('lidar.sampled returns',new T.Points(g,new T.PointsMaterial({color:'#f5dfa1',size:.105})));counts.set('lidar.sampled returns',data.points.length);}
  for(const [i,p] of (data.planes??[]).entries())if(p.ring.length>2)add('lidar.fitted plane '+(i+1),surface({outer:p.ring,holes:[],y:(x,z)=>p.a*x+p.b*z+p.c,color:['#89c69c','#65a7c1','#d3ac68','#d19e98'][i%4],alpha:.73}));
  const box=new T.Box3().setFromObject(group);bounds=box.isEmpty()?new T.Box3(new T.Vector3(-4,0,-4),new T.Vector3(4,2,4)):box;
  if(grid){scene.remove(grid);dispose(grid);}
  const size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3()),span=Math.max(size.x,size.z,3)*1.33,base=Math.min(-.048,bounds.min.y-.025);
  grid=new T.Group();const floor=surface({outer:rect(centre.x,centre.z,span,span),holes:[],color:'#435444',y:base});grid.add(floor);
  const helper=new T.GridHelper(span,Math.min(30,Math.max(8,Math.ceil(span/2))),'#84937a','#596a56');helper.position.set(centre.x,base+.009,centre.z);grid.add(helper);scene.add(grid);
  if(reframe)view(mode);return {counts,missing};};
 return {install,view,zoom,visible:(name,state)=>{const g=groups.get(name);if(g)g.visible=state;}};
}
