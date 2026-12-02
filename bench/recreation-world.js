// Bench stand-in for the ground stage: cuts the kits' regions out of plain ground, levels pads,
// draws simple buildings, then installs the kits' packets.
import * as THREE from 'three';
import {meshRegion} from '../src/gen/ground/mesh.js';
import * as clip from '../src/gen/ground/clip.js';
import {generateRecreation,recreationRegions,recreationPads,recreationPlan} from '../src/gen/recreation/index.js';
import {generateYards,yardRegions,yardPads,yardPlan} from '../src/gen/yards/index.js';
import {applyPads} from '../src/gen/recreation/grade.js';
import {surfaceAttributes} from '../src/gen/recreation/assemble.js';
import {planBuildings,generateBuildings} from '../src/gen/buildings/index.js';
import {createBuildingMaterials} from '../src/gen/buildings/materials.js';
import {createBuildingPrototypes} from '../src/gen/buildings/prototypes.js';

const GROUND=`varying vec3 vP;`;
function groundMaterial() {
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  m.onBeforeCompile=p=>{
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\n'+GROUND).replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\n${GROUND}
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat px=length(fwidth(vP.xz));diffuseColor.rgb*=.82+.2*n2(vP.xz*.6)+.2*mix(n2(vP.xz*23.),.5,smoothstep(.01,.06,px));');
  };
  return m;
}
const packetMesh=(p,material)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(p.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(p.normal,3,true));
  if (p.uv) g.setAttribute('uv',new THREE.BufferAttribute(p.uv,2));
  if (p.color) g.setAttribute('color',new THREE.BufferAttribute(p.color,3,true));
  for (const [k,x] of Object.entries(p.extra ?? {})) g.setAttribute(k,new THREE.BufferAttribute(x.array,x.itemSize,x.normalized));
  g.setIndex(new THREE.BufferAttribute(p.index,1));
  g.computeBoundingSphere();
  const m=new THREE.Mesh(g,material);
  m.castShadow=p.castShadow;m.receiveShadow=p.receiveShadow;
  return m;
};

export async function build({view,tiles,query}) {
  const {scene,materials}=view,ground=groundMaterial(),stats={tiles:{},ms:{}};
  const heights=new Map();
  for (const tile of tiles) {
    tile.surfaceAt=surfaceStub(tile);
    tile.clearance=(x,z)=>tile.surfaceAt(x,z)==='ground'?6:-1;
    if (query.get('plan')!=='0') try {tile.buildingPlan=planBuildings(tile);} catch (e) {console.error(e.stack);}
    let t=performance.now();
    const regions=[...recreationRegions(tile)];
    stats.ms[tile.key]={read:+(performance.now()-t).toFixed(1)};
    t=performance.now();
    const yards=yardRegions(tile,regions);
    stats.ms[tile.key].yards=+(performance.now()-t).toFixed(1);
    tile.height=applyPads(tile.rawHeight,[...recreationPads(tile),...yardPads(tile)]);
    heights.set(tile.key,tile.height);
    const all=[...regions,...yards],own=clip.rectRegion(tile.bounds),taken=all.length?clip.union(...all.map(r=>clip.polygonRegion([r]))):[];
    // Ground minus every region; regions in their own finish. Pools are drawn by the kit.
    const open=meshRegion(clip.subtract(own,taken),tile.bounds,2);
    scene.add(surface(open,tile,ground,tint(tile)));
    for (const r of all) {
      if (r.kind==='pool') continue;
      const local=clip.intersect(clip.polygonRegion([r]),own);
      if (!local.length) continue;
      const s=meshRegion(local,tile.bounds,2),{color,uv}=surfaceAttributes(r.finish,s.p.length/2,3);
      scene.add(surface(s,tile,materials.recSurface,null,color,uv));
    }
    const kits=[['rec',generateRecreation(tile)],['yard',generateYards(tile)]];
    const count={};
    for (const [name,out] of kits) {
      for (const p of out.meshes) {
        const m=packetMesh(p,materials[p.material]);
        if (p.material==='recFabric') m.renderOrder=2;
        if (p.material==='recPaint') m.renderOrder=1;
        scene.add(m);
        count[p.material]=(count[p.material] ?? 0)+p.index.length/3;
      }
      view.instancer.add(`${name} ${tile.key}`,out.instances);
      count[name]=out.instances.reduce((n,p)=>n+p.count,0);
      count[name+'Tris']=out.instances.reduce((n,p)=>n+p.count*(view.prototypes[p.kind]?.geometry.index.count ?? 0)/3,0);
      count[name+'Meta']=out.meta;
      count[name+'Colliders']=out.colliders.length;
    }
    stats.tiles[tile.key]=count;
    if (query.get('buildings')!=='0') buildings(scene,tile);
  }
  view.height=(x,z)=>{const t=tiles.find(q=>x>=q.bounds[0] && x<q.bounds[2] && z>=q.bounds[1] && z<q.bounds[3]) ?? tiles[0];return t.height(x,z);};
  Object.assign(window.bench,{stats,plans:()=>tiles.map(t=>({key:t.key,recipes:recreationPlan(t).recipes.map(r=>({kind:r.kind,id:r.id,sport:r.sport,sure:r.sure,seen:r.seen,counts:r.counts,base:r.base,grass:r.grass,home:r.home,regions:r.regions.map(g=>({kind:g.kind,finish:g.finish,outer:g.outer})),pieces:r.pieces.map(p=>[p.kind,p.x,p.z]),fences:r.fences.map(f=>f.spans.map(s=>[s.a,s.b])),paint:r.paint.map(p=>p.points ?? p.shape)}))})),
    yards:()=>tiles.map(t=>yardPlan(t).summary),
    yardPlans:()=>tiles.map(t=>{const y=yardPlan(t);return {regions:y.regions,fences:y.fences().map(f=>f.spans.map(s=>[s.a,s.b])),pieces:y.recipes.flatMap(r=>r.pieces.map(p=>[p.kind,p.x,p.z])),houses:y.houses.map(h=>({rect:h.frame.rect(-h.frame.hu,-h.frame.hv,h.frame.hu,h.frame.hv),rear:h.rear,style:h.style,fenced:h.fenced}))};})});
}

function surface(s,tile,material,paint,color=null,uv=null) {
  const n=s.p.length/2,position=new Float32Array(n*3),normal=new Float32Array(n*3),c=color ?? new Uint8Array(n*3),rgb=[0,0,0];
  for (let k=0;k<n;k++) {
    const x=s.p[k*2],z=s.p[k*2+1],e=.6,nx=tile.height(x-e,z)-tile.height(x+e,z),nz=tile.height(x,z-e)-tile.height(x,z+e),l=Math.hypot(nx,2*e,nz);
    position.set([x,tile.height(x,z),z],k*3);
    normal.set([nx/l,2*e/l,nz/l],k*3);
    if (paint) {paint(x,z,rgb);for (let a=0;a<3;a++) c[k*3+a]=Math.round(rgb[a]*255);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  g.setAttribute('color',new THREE.BufferAttribute(c,3,true));
  if (uv) g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(s.i);
  const m=new THREE.Mesh(g,material);
  m.receiveShadow=true;
  return m;
}

// Class palette chosen from evidence: lawn, dry lawn, soil, pavement, canopy floor.
function tint(tile) {
  const arid=tile.region.arid;
  return (x,z,out)=>{
    const v=tile.imagery?.ndvi(x,z) ?? .3,kind=tile.surfaceAt(x,z),rgb=tile.imagery?.color(x,z) ?? [90,100,80],grey=Math.abs(rgb[0]-rgb[2])<12;
    const c=kind==='water'?[.02,.04,.045]:kind==='road' || kind==='parking'?[.1,.1,.1]:v>.3?[.05,.085,.025]:v>.14?[.1,.12,.045]:!grey || v>.06?(arid?[.22,.17,.115]:[.125,.12,.055]):[.17,.165,.155];
    out[0]=c[0];out[1]=c[1];out[2]=c[2];
  };
}
function surfaceStub(tile) {
  const v=tile.vectors,hit=(list,x,z)=>list.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && inside(x,z,p.outer));
  return (x,z)=>{
    for (const r of v.roads) {
      const half=({residential:4.2,service:2.6,tertiary:5.5,secondary:7,primary:8.5}[r.cls] ?? 3.5);
      if (x<r.box[0]-half || x>r.box[2]+half || z<r.box[1]-half || z>r.box[3]+half) continue;
      for (let i=1;i<r.points.length;i++) {
        const [a,b]=[r.points[i-1],r.points[i]],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
        if (Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<half) return 'road';
      }
    }
    if (hit(v.water,x,z)) return 'water';
    if (hit(v.parking,x,z)) return 'parking';
    if (hit(v.nearBuildings,x,z)) return 'building';
    return 'ground';
  };
}
function inside(x,z,ring) {
  let r=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [a,b]=ring[i],[c,d]=ring[j];if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) r=!r;}
  return r;
}

let kit=null;
function buildings(scene,tile) {
  try {
    kit ??= {materials:createBuildingMaterials({}),prototypes:createBuildingPrototypes()};
    const out=generateBuildings(tile);
    for (const p of out.meshes) if (kit.materials[p.material]) scene.add(packetMesh(p,kit.materials[p.material]));
    for (const p of out.instances) {
      const proto=kit.prototypes[p.kind];
      for (const part of proto?.lods?.[0]?.parts ?? []) {
        const m=new THREE.InstancedMesh(part.geometry,kit.materials[part.material],p.count),o=new THREE.Object3D(),c=new THREE.Color();
        for (let i=0;i<p.count;i++) {const d=p.data.subarray(i*12,i*12+12);o.position.set(d[0],d[1],d[2]);o.rotation.set(0,d[3],0);o.scale.set(d[4],d[5],d[6]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setRGB(d[8],d[9],d[10]));}
        m.castShadow=part.castShadow;m.receiveShadow=true;m.frustumCulled=false;
        scene.add(m);
      }
    }
  } catch (e) {console.error('buildings',e.stack);}
}
