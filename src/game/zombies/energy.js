import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GUNS} from './arsenal.js';

// Fictional power cells, shared between first person and the squad model.
// The dark enclosure, oxidised copper and lit segments share one draw.
export function cellGeometry(style) {
  const pieces=[],iron=0x393b3c,black=0x161b1e,brass=0xc3965a,steel=0x878581;
  function add(g,color,led=0) {
    const geo=g.index?g.toNonIndexed():g,n=geo.attributes.position.count;
    const rgb=new Float32Array(n*3),tint=new T.Color(color);
    for(let i=0;i<n;i++) tint.toArray(rgb,i*3);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    geo.setAttribute('segment',new T.BufferAttribute(new Float32Array(n).fill(led),1));
    pieces.push(geo);
  }
  function panel(x,y,z,w,h,d,c,led=0,r=0) {
    add((r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)).translate(x,y,z),c,led);
  }
  function halo(z,r,thickness,c,led=0) {
    add(new T.TorusGeometry(r,thickness,6,24).translate(0,.021,z),c,led);
  }
  if(style===0) {
    for(const s of [-1,1]) {
      panel(s*.031,.027,-.279,.013,.029,.207,iron,0,.004);
      panel(s*.037,.027,-.279,.005,.017,.186,black);
      for(let i=0;i<6;i++) {
        const z=-.357+i*.031;
        panel(s*.039,.027,z,.004,.009,.021,0x34402c,(i+1)/6);
        panel(s*.038,.027,z+.015,.005,.018,.003,brass);
      }
      for(const y of [.015,.039]) panel(s*.037,y,-.279,.004,.003,.196,brass);
      for(const z of [-.375,-.184]) panel(s*.038,.027,z,.007,.024,.009,steel,0,.002);
    }
  } else if(style===1) {
    for(let i=0;i<6;i++) {
      const z=-.41+i*.03;
      halo(z,.038,.007,iron);
      halo(z-.005,.042,.0019,brass);
      halo(z+.003,.043,.0025,0x183c43,(i+1)/6);
    }
    for(const s of [-1,1]) {
      panel(.042*s,.021,-.335,.01,.024,.186,black,0,.003);
      panel(.047*s,.021,-.335,.004,.011,.183,brass);
      for(const z of [-.414,-.34,-.256]) panel(.05*s,.021,z,.005,.006,.009,steel);
    }
  } else {
    for(let i=0;i<6;i++) {
      const spoke=(g,c,led)=>add(g.translate(.039,0,0).rotateZ(i*Math.PI/3).translate(0,.019,-.365),c,led);
      spoke(new RoundedBoxGeometry(.021,.037,.161,1,.006),iron);
      spoke(new T.BoxGeometry(.023,.022,.127),black);
      spoke(new T.BoxGeometry(.025,.012,.096),0x68200c,(i+1)/6);
    }
    for(const z of [-.441,-.289]) {
      halo(z,.044,.007,brass);
      halo(z+.007,.043,.003,black);
    }
  }
  return mergeGeometries(pieces);
}

export function energyCells(parent,prepare=m=>m) {
  let mesh=null,style=-1;
  const tint={value:new T.Color()},light={value:0},charge={value:1};
  function clear() {
    if (!mesh) return;
    parent.remove(mesh);
    mesh.geometry.dispose();mesh.material.dispose();mesh=null;style=-1;
  }
  return {
    update(w) {
      const next=w?.energy ?? -1;
      if (next!==style) {
        clear();style=next;
        if (style<0) return;
        const material=prepare(new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.43}));
        const before=material.onBeforeCompile,key=material.customProgramCacheKey();
        material.onBeforeCompile=(s,r)=>{
          before.call(material,s,r);
          Object.assign(s.uniforms,{uCell:tint,uCharge:charge,uPower:light});
          s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float segment; varying float vSegment;')
            .replace('#include <begin_vertex>','#include <begin_vertex>\nvSegment=segment;');
          s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSegment; uniform vec3 uCell;uniform float uCharge,uPower;')
            .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
              float powered=step(.001,vSegment)*step(vSegment,uCharge+.0001);
              totalEmissiveRadiance+=diffuseColor.rgb*.105+uCell*uPower*powered;`);
        };
        material.customProgramCacheKey=()=>key+'-armature-v1';
        mesh=new T.Mesh(cellGeometry(style),material);
        mesh.frustumCulled=false;mesh.renderOrder=21;
        parent.add(mesh);
      }
      if (!mesh) return;
      const fraction=w.ammo===undefined?1:w.ammo/(GUNS[style].magazine+1);
      charge.value=Math.ceil(fraction*6)/6;
      tint.value.setHex(fraction<=.25?0xff481c:w.glow);
      light.value=w.reloading?.12:.67+(w.recoil ?? 0)*1.65;
    },
    dispose:clear,
  };
}
