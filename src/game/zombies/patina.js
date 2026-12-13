import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Preserve the authored PBR maps under fine scuffing. The worn finish is
// enabled only with a survivor kit, even if free roam reuses the same mesh.
export function createPatina() {
  const enabled={value:false},accent={value:new T.Color()},pulse={value:0};
  function attach(m) {
    const before=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{
      before.call(m,s,r);
      Object.assign(s.uniforms,{uFinish:enabled,uAccent:accent,uPulse:pulse});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFinish;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
          varying vec3 vFinish;uniform vec3 uAccent;uniform bool uFinish;uniform float uPulse;`)
        .replace('#include <map_fragment>',`#include <map_fragment>
          float wear=0.;
          if(uFinish){
            vec3 p=vFinish;
            float grain=fract(sin(dot(floor(p*1789.),vec3(39.12,78.23,11.39)))*43758.54);
            float ridge=sin(p.z*88.+p.y*7.)+sin(p.x*122.+p.z*67.);
            float marks=sin(895.*p.y+65.*p.x+ridge*2.);
            float detail=1.-smoothstep(.003,.035,length(fwidth(p)));
            wear=detail*(smoothstep(.88,1.,marks)*smoothstep(.76,1.6,ridge+.26*grain)+.14*grain);
            vec3 steel=vec3(.041,.044,.044)+diffuseColor.rgb*.82;
            diffuseColor.rgb=mix(steel,vec3(.32,.27,.19),wear*.52);
          }`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          if(uFinish) roughnessFactor=clamp(roughnessFactor-.08-.22*wear,.28,.73);`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          if(uFinish){
            float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            totalEmissiveRadiance+=diffuseColor.rgb*.087+rim*(vec3(.027,.024,.021)+uAccent*(.021+uPulse*.26));
          }`);
    };
    m.customProgramCacheKey=()=>'survivor-patina-v1';
  }
  return {attach,update(w){
    enabled.value=w.energy!==undefined;
    if(enabled.value) {accent.value.setHex(w.glow);pulse.value=w.recoil;}
  }};
}

// Short-lived fragments of spent energy cells. Simulate in view space and
// recycle four instances so a long burst doesn't allocate scene objects.
export function spentCells(group,prepare) {
  const pieces=[];
  for(const [top,bottom,h,y,color] of [[.005,.005,.023,0,0xc69445],[.006,.006,.003,-.012,0xf5ce88],
    [.0052,.0052,.002,.009,0x4a3423],[.0036,.0036,.002,.012,0x2a201c]]) {
    const g=new T.CylinderGeometry(top,bottom,h,10).translate(0,y,0);
    const rgb=new T.Color(color),array=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<array.length;i+=3) rgb.toArray(array,i);
    g.setAttribute('color',new T.BufferAttribute(array,3));
    pieces.push(g);
  }
  const mesh=new T.InstancedMesh(mergeGeometries(pieces),
    prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.62,emissive:0x472809})),4);
  mesh.name='Spent cells';mesh.count=0;mesh.renderOrder=22;mesh.frustumCulled=false;group.add(mesh);
  const slots=Array.from({length:4},()=>({age:1,base:new T.Vector3()}));
  const obj=new T.Object3D();
  function update(dt,w,pivot) {
    mesh.count=0;
    if (w.energy===undefined || !w.drawn) {
      for(const cell of slots) cell.age=1;
      return;
    }
    if (w.kickImpulse) {
      const cell=slots[w.shots%slots.length];
      cell.age=0;
      cell.spin=Math.sin(w.shots*2.39);
      cell.base.set(.035,.036,-.092).applyQuaternion(pivot.quaternion).add(pivot.position);
    }
    for(const cell of slots) {
      if(cell.age>.38) continue;
      const t=cell.age,s=cell.spin;
      cell.age+=dt;
      obj.position.copy(cell.base);
      obj.position.x+=t*(1.24+s*.17);
      obj.position.y+=t*(1.56+s*.32-4.9*t);
      obj.position.z+=t*(.39-.13*s);
      obj.rotation.set(t*25+s,32*t,t*19+.43*s);
      obj.updateMatrix();mesh.setMatrixAt(mesh.count++,obj.matrix);
    }
    if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
  }
  return {update,dispose(){mesh.dispose();}};
}
