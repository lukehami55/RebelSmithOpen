import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {KITS} from './field-kit.js';

// Coordinates here are in the support arm asset's local decimetres. The
// cuff is a child of the arm and follows the rig through a reload.
function cuffGeometry() {
  const parts=[];
  const add=(geometry,color,index=0)=>{
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const count=g.attributes.position.count,rgb=new Float32Array(count*3),c=new THREE.Color(color);
    for(let i=0;i<count;i++) c.toArray(rgb,3*i);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    g.setAttribute('led',new THREE.BufferAttribute(new Float32Array(count).fill(index),1));
    parts.push(g);
  };
  const band=(z,r,w,c)=>add(new THREE.CylinderGeometry(r,r,w,36).rotateX(Math.PI/2).translate(0,0,z),c);
  band(0,.512,.49,0x262726);
  for(const z of [-.24,.24]) {
    band(z,.527,.037,0x55544a);
    band(z*1.12,.519,.017,0xac6935);
  }
  for(let i=-3;i<=3;i++) band(i*.053,.518,.018,0x383d3b);
  const pad=(w,h,d,x,y,z,col,index=0)=>add(new RoundedBoxGeometry(w,h,d,1,.027).translate(x,y,z),col,index);
  pad(.59,.178,.516,0,.49,0,0x181c1c);
  pad(.534,.123,.465,0,.546,0,0x63645d);
  pad(.468,.072,.408,0,.588,0,0x252b29);
  pad(.4,.042,.317,0,.611,0,0x0b1113);
  for (const x of [-.23,.23]) {
    for (const z of [-.18,.18]) {
      add(new THREE.CylinderGeometry(.021,.021,.029,8).translate(x,.611,z),0xb89a69);
      pad(.029,.004,.007,x,.626,z,0x312c2a);
    }
    for(let i=-3;i<=3;i++) pad(.045,.01,.012,x,.627,.032*i,0x727365);
  }
  for(let i=0;i<5;i++) pad(.053,.01,.045,(i-2)*.068,.635,-.106,0x21302c,i+1);
  add(new THREE.PlaneGeometry(.363,.194).rotateX(-Math.PI/2).translate(0,.635,.031),0x0c1e1e,6);
  for (const z of [-.085,.061]) pad(.072,.064,.088,-.301,.495,z,0xc07a35);
  return mergeGeometries(parts);
}

export function createSleeves(prepare) {
  const enabled={value:false},color={value:new THREE.Color()},trim={value:new THREE.Color()},vitality={value:1};
  const clock={value:0};
  let cuff=null,support=null;
  function attach(arm) {
    const left=/left/i.test(arm.name);
    if (left) support=arm;
    const m=arm.material,previous=m.onBeforeCompile;
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      Object.assign(shader.uniforms,{uSleeves:enabled,uFabric:color,uTrim:trim});
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        varying vec3 vArm;uniform bool uSleeves;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vArm=position;
          if (uSleeves) {
            float sleeve=1.-smoothstep(3.66,4.22,position.z);
            float fold=sin(position.z*21.+position.x*4.+position.y*2.);
            transformed+=normal*(.012+${left?'.06*sleeve*(1.+.48*fold)':'.008'});
          }`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 vArm;uniform bool uSleeves;uniform vec3 uFabric,uTrim;`)
        .replace('#include <map_fragment>',`#include <map_fragment>
          float gloveRough=.7,relief=0.;
          if(uSleeves){
            vec3 p=vArm;
            float grain=sin(p.z*284.)*sin((p.y+p.x)*243.);
            float fibre=grain*(1.-smoothstep(.005,.023,length(fwidth(p))));
            float f=sin(p.z*18.+p.y*3.2)+sin(9.*p.x-5.*p.z)+sin(11.*p.y+.6*sin(p.x*19.));
            float seam=p.z+.16*p.x-.14*p.y;
            float glove=${left?'smoothstep(4.18,4.19,seam)':'1.'};
            float seamLine=1.-smoothstep(.014,.029,abs(seam-4.33));
            float camo=.71+.29*smoothstep(-.2,.1,f)+.3*smoothstep(.68,.85,f);
            float leather=.49+diffuseColor.r*.68+.1*sin(p.x*63.+p.y*31.);
            vec3 tex=mix(uFabric*camo,vec3(.048,.052,.049)*leather,glove);
            // Doubled stitching, compressed leather and worn raised panels.
            float line=abs(sin(6.4*seam+.6*sin(3.*p.x+1.9*p.y)));
            float panel=smoothstep(.04,.24,line);
            float thread=(1.-smoothstep(.025,.071,abs(line-.19)))*smoothstep(-.33,.14,sin(p.y*101.+p.x*111.));
            float grain2=fract(sin(dot(floor(p*116.),vec3(19.32,47.29,8.13)))*13917.31);
            float worn=smoothstep(.65,1.3,sin(p.z*14.+p.x*7.)+.53*sin(p.y*26.)+.33*grain2);
            tex*=1.+fibre*.18+glove*(.38*panel-.3+.19*grain2);
            tex+=glove*(vec3(.082,.071,.052)*thread+vec3(.036,.027,.018)*worn);
            float damp=smoothstep(.75,1.8,f+.4*grain2);
            tex*=1.-.22*damp;
            gloveRough=mix(.85,.61+.2*worn-.15*panel,glove)-.24*damp;
            relief=glove*(panel*.00035+thread*.00011)+.00007*fibre;
            ${left?'tex=mix(tex,uTrim*.75,seamLine);':''}
            diffuseColor.rgb=tex;
          }`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          if(uSleeves) roughnessFactor=gloveRough;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          if(uSleeves) {
            vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
            vec3 r1=cross(dy,normal),r2=cross(normal,dx);
            float det=dot(dx,r1);
            vec3 grad=dFdx(relief)*r1+dFdy(relief)*r2;
            normal=normalize(normal-sign(det)*grad/max(abs(det),1.e-8));
          }`);
    };
    m.customProgramCacheKey=()=>left?'sleeve-left-v1':'sleeve-right-v1';
  }
  function makeCuff() {
    const m=prepare(new THREE.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.62}));
    const before=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{
      before(s,r);
      Object.assign(s.uniforms,{uVitals:vitality,uTrim:trim,uPulseClock:clock});
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
        attribute float led; varying float vLed; varying vec2 vPanel;`)
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvLed=led; vPanel=uv;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying float vLed;varying vec2 vPanel;uniform float uVitals,uPulseClock;uniform vec3 uTrim;`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          vec3 tint=uVitals<.36?vec3(2.,.09,.012):vec3(.15,1.2,.74);
          if(vLed>5.5){
            float x=fract(1.-vPanel.x+uPulseClock*(1.83-.76*uVitals));
            vec3 peaks=max(vec3(0.),1.-abs(x-vec3(.31,.43,.58))*vec3(12.,9.,11.));
            float pulse=.53+dot(peaks,vec3(-.17,.44,-.32))*step(.001,uVitals);
            float line=1.-smoothstep(.041,.149,abs(vPanel.y-pulse));
            totalEmissiveRadiance+=tint*line*(.67+.45*x)+.045*uTrim;
          }else if(vLed>.5 && vLed<=ceil(5.*uVitals))totalEmissiveRadiance+=tint;`);
    };
    m.customProgramCacheKey=()=>'field-monitor-v2';
    cuff=new THREE.Mesh(cuffGeometry(),m);
    cuff.name='Vital signs';cuff.frustumCulled=false;cuff.renderOrder=21;
    cuff.position.set(1.425,.58,4.065);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(-.36,.49,1).normalize());
    cuff.rotateZ(-.64);
    support.add(cuff);
  }
  return {
    attach,
    update(w) {
      enabled.value=w?.slot===0 || w?.slot===1;
      if(enabled.value) {
        color.value.setHex(KITS[w.slot].cloth);trim.value.setHex(KITS[w.slot].trim);
        vitality.value=w.healthRatio ?? 1;
        clock.value=w.time ?? 0;
        if (!cuff && support) makeCuff();
      }
      if(cuff) cuff.visible=enabled.value;
    },
  };
}
