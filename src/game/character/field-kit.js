import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// These coordinates are metres in the player mesh's bind pose. Bake the
// accessories into one skin so straps, pads and radio follow the same motion
// and shadows as the body, without a draw per fastener.
const black=0x1b2020,rubber=0x282e31,steel=0x849094,stitch=0xb4a78c;
export const KITS=[
  {canvas:0x736551,web:0x494839,trim:0xff7b32,cloth:0x605849},
  {canvas:0x475962,web:0x323e45,trim:0x5ce6e7,cloth:0x354854},
];

function partsFor(bones) {
  const parts=[],indices=new Map(bones.map((b,i)=>[b.name,i]));
  function part(bone,g,color,x,y,z,rx=0,ry=0,rz=0) {
    if (!indices.has(bone)) throw new Error('Missing outfit bone '+bone);
    const geom=g.index?g.toNonIndexed():g;
    geom.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const count=geom.attributes.position.count,tint=new THREE.Color(color);
    const colors=new Float32Array(count*3),index=new Uint16Array(count*4),weight=new Float32Array(count*4);
    for (let i=0;i<count;i++) {
      index[i*4]=indices.get(bone);weight[i*4]=1;
      tint.toArray(colors,i*3);
    }
    geom.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geom.setAttribute('skinIndex',new THREE.BufferAttribute(index,4));
    geom.setAttribute('skinWeight',new THREE.BufferAttribute(weight,4));
    parts.push(geom);
  }
  const box=(bone,c,x,y,z,w,h,d,r=.005,...angles)=>part(bone,
    r?new RoundedBoxGeometry(w,h,d,1,r):new THREE.BoxGeometry(w,h,d),c,x,y,z,...angles);
  const band=(bone,c,x,y,z,w,d,h,rz=0)=>part(bone,
    new THREE.CylinderGeometry(1,1,h,24).scale(w,1,d),c,x,y,z,0,0,rz);
  return {part,box,band,finish:()=>mergeGeometries(parts)};
}

export function buildKit(bones,slot) {
  const {canvas,web,trim}=KITS[slot],{part,box,band,finish}=partsFor(bones);
  const chest='chest',hips='hips',head='head';
  // High collar, padded carrier, shoulder webbing and a stitched name panel.
  for (let i=0;i<3;i++) band(chest,i===1?web:rubber,0,1.494+i*.029,.105,.155-i*.012,.133-i*.009,.044,.05-i*.045);
  box(chest,web,0,1.302,.219,.365,.336,.101,.041,-.09);
  box(chest,canvas,0,1.306,.25,.295,.284,.067,.032,-.09);
  // Webbing pulled taut over the front panel, with binding tapes,
  // adjusters and a push-to-talk cable anchored to the left strap.
  for(const sign of [-1,1]) {
    const x=sign*.121;
    box(chest,black,x,1.408,.264,.058,.164,.031,.013,-.29,0,-.16*sign);
    box(chest,web,x,1.408,.276,.047,.178,.026,.009,-.29,0,-.16*sign);
    for(const dx of [-.017,.017]) box(chest,canvas,x+dx,1.408,.289,.004,.173,.004,0,-.29,0,-.16*sign);
    for(const y of [1.346,1.374]) box(chest,rubber,x+sign*.007,y,.312,.063,.012,.019,.004);
    for(const dx of [-.026,.026]) box(chest,steel,x+sign*.007+dx,1.36,.31,.007,.032,.009,.003);
    box(chest,web,x,1.315,.303,.054,.061,.016,.006,-.12);
    box(chest,trim,x,1.319,.313,.031,.006,.003,0);
  }
  const cord=new THREE.CatmullRomCurve3([[-.15,1.42,.298],[-.206,1.387,.243],[-.177,1.502,.162],
    [-.165,1.52,.06],[-.183,1.453,-.081]].map(p=>new THREE.Vector3(...p)));
  part(chest,new THREE.TubeGeometry(cord,19,.006,6,false),black,0,0,0);
  box(chest,black,-.116,1.439,.296,.066,.081,.029,.012,-.25,0,.21);
  for(let i=-2;i<=2;i++) box(chest,0x515758,-.116-i*.002,1.437+i*.009,.312-i*.002,.046,.004,.004,0,0,0,.21);
  box(chest,trim,-.106,1.415,.319,.014,.005,.004,0);
  for(const y of [1.326,1.348]) for(let i=-1;i<=1;i++)
    box(chest,web,i*.057,y,.288,.052,.014,.009,.003);
  box(chest,black,0,1.397,.283,.172,.055,.014,.006,-.09);
  // Stencilled squad numbers on the front and rear patches. Build the
  // strokes into the skinned batch so they stay sharp in both views.
  for(const front of [true,false]) {
    const z=front?.293:-.248,y=front?1.399:1.361,k=front?1:1.38,dir=front?1:-1;
    if(!front) box(chest,black,0,y,-.239,.166,.069,.012,.004);
    for(const side of [-1,1]) {
      const pattern=side<0?'abcdef':slot?'abged':'bc';
      for(const [letter,x,h,vertical] of [['a',0,1],['g',0,0],['d',0,-1],['b',1,.5,true],
        ['c',1,-.5,true],['e',-1,-.5,true],['f',-1,.5,true]]) {
        if(!pattern.includes(letter)) continue;
        box(chest,0xe6dac0,dir*k*(side*.018+x*.009),y+h*.016*k,z-.0015*h,
          (vertical?.005:.019)*k,(vertical?.015:.004)*k,.003,0);
      }
      box(chest,trim,side*.061,y,z,.008,.036*k,.004,0,0,0,-.32);
    }
  }
  for (const sign of [-1,1]) {
    const side=sign===1?'L':'R';
    box(chest,web,sign*.137,1.46,.103,.08,.117,.277,.027,0,0,-sign*.2);
    box(chest,black,sign*.13,1.428,.236,.067,.065,.029,.008,-.19);
    box(chest,canvas,sign*.13,1.427,.253,.047,.034,.01,.003,-.19);
    box(hips,web,sign*.185,1.009,.09,.11,.132,.183,.024);
    box(hips,canvas,sign*.217,1.039,.09,.06,.068,.172,.012);
    box(hips,black,sign*.247,1.009,.09,.012,.067,.042);
    // Arm identification band, secured pouch and knee shell.
    const arm='upperarm'+side,knee='shin'+side;
    band(arm,black,sign*.262,1.356,.084,.087,.094,.077,sign*.71);
    band(arm,trim,sign*.262,1.356,.084,.089,.096,.018,sign*.71);
    box('thigh'+side,web,sign*.207,.763,.079,.076,.177,.166,.024);
    box('thigh'+side,canvas,sign*.239,.806,.079,.028,.068,.158,.01);
    for (const y of [.485,.557]) band(knee,black,sign*.155,y,.095,.081,.09,.028);
    box(knee,web,sign*.155,.536,.181,.157,.172,.07,.033);
    box(knee,rubber,sign*.155,.536,.211,.127,.131,.038,.018);
    for (const dy of [-.03,0,.03]) box(knee,black,sign*.155,.536+dy,.23,.082,.006,.005,0);
  }
  band(hips,black,0,1.035,.082,.221,.173,.069);
  box(hips,steel,0,1.036,.256,.086,.054,.025);
  box(hips,rubber,0,1.036,.268,.063,.036,.01);
  for (let i=-1;i<=1;i++) {
    const x=i*.098;
    box(chest,web,x,1.235,.29,.096,.157,.066,.023);
    box(chest,canvas,x,1.274,.316,.091,.077,.03,.013);
    box(chest,rubber,x,1.191,.322,.087,.014,.009,.004);
    box(chest,web,x,1.201,.326,.022,.057,.014,.006,.07,0,-.086*i);
    box(chest,black,x,1.245,.333,.032,.051,.013);
    box(chest,steel,x,1.239,.341,.02,.008,.004,0);
    for (const s of [-1,1]) box(chest,stitch,x+.035*s,1.281,.332,.002,.039,.002,0);
  }
  // Framed expedition pack, straps, pull tabs and radio with flexible aerial.
  box(chest,web,0,1.282,-.078,.362,.438,.19,.062);
  box(chest,canvas,0,1.286,-.149,.31,.374,.134,.044);
  box(chest,rubber,0,1.209,-.21,.298,.181,.061,.024);
  box(chest,web,0,1.21,-.226,.286,.157,.049,.017);
  for (let i=0;i<3;i++) box(chest,canvas,0,1.163+i*.044,-.253,.262,.021,.008,.002);
  for (const s of [-1,1]) {
    box(chest,black,s*.096,1.3,-.22,.029,.332,.015);
    box(chest,steel,s*.096,1.343,-.231,.045,.045,.012);
    box(chest,rubber,s*.096,1.343,-.238,.03,.026,.008);
    box(chest,trim,s*.064,1.425,-.216,.021,.052,.012,.004,0,0,-.3);
  }
  box(chest,rubber,-.18,1.37,-.107,.086,.184,.115,.012);
  part(chest,new THREE.CylinderGeometry(.003,.007,.224,8),black,-.19,1.553,-.121,0,0,.11);
  for (let i=0;i<5;i++) box(chest,steel,-.18,1.35+.014*i,-.166,.055,.004,.003,0);
  box(chest,trim,-.18,1.426,-.166,.025,.009,.004,0);
  // Coiled rescue line on the opposite shoulder, bound with two cuffs.
  for(let i=0;i<5;i++) {
    const loop=new THREE.TorusGeometry(.066+i*.004,.005,5,22).scale(.68,1.55,1);
    part(chest,loop,slot?0xa79670:0x996234,.18+i*.006,1.31,-.128,-.16,1.41,.15);
  }
  for (const s of [-1,1]) {
    box(chest,black,.192-s*.007,1.31+s*.043,-.128,.048,.026,.119,.007,-.16,.09,.15);
    box(chest,web,.218-s*.007,1.31+s*.043,-.128,.008,.016,.071,.002,-.16,.09,.15);
  }
  // Two silhouettes. The host wears a hard shell, the guest a knit cap.
  const dome=new THREE.SphereGeometry(1,32,14,0,Math.PI*2,0,1.68)
    .scale(slot?.1:.111,slot?.119:.116,slot?.129:.134);
  part(head,dome,slot?web:canvas,0,1.723,.123,-.05);
  band(head,slot?canvas:rubber,0,1.732,.122,slot?.102:.114,slot?.134:.141,slot?.042:.025);
  // Ear rails and the elastic strap run all the way around the shell.
  // A low-profile lamp on the lead and raised splash goggles on the medic
  // keep their silhouettes readable from across the street.
  band(head,black,0,1.749,.121,.114,.143,.021);
  for(const sign of [-1,1]) {
    box(head,web,sign*.104,1.756,.112,.029,.034,.129,.009,0,sign*.05,-sign*.13);
    for(const z of [.074,.109,.144]) box(head,steel,sign*.12,1.757,z,.004,.011,.012,.002);
    box(head,black,sign*.085,1.707,.061,.035,.083,.024,.007,.31);
  }
  if(slot) {
    for(const sign of [-1,1]) {
      box(head,rubber,sign*.05,1.756,.239,.116,.073,.045,.02,-.32,sign*.36);
      box(head,0x364c50,sign*.049,1.758,.248,.104,.059,.047,.02,-.32,sign*.36);
    }
    // Strapped bedroll, end caps, pull loops and two reflective cross patches.
    part(chest,new THREE.CylinderGeometry(.077,.077,.415,20),canvas,0,1.502,-.138,0,0,Math.PI/2);
    for(const sign of [-1,1]) {
      part(chest,new THREE.CylinderGeometry(.081,.081,.031,20),black,sign*.134,1.502,-.138,0,0,Math.PI/2);
      part(chest,new THREE.TorusGeometry(.058,.006,6,20),web,sign*.209,1.501,-.138,0,Math.PI/2);
    }
    for(const z of [-.263,.345]) for(const long of [true,false])
      box(chest,0xe7e4cd,0,1.22,z,long?.075:.023,long?.023:.075,.005,.002);
  }
  if (!slot) {
    box(head,rubber,0,1.769,.26,.063,.065,.022);
    box(head,steel,0,1.77,.273,.035,.037,.008);
    box(head,black,0,1.77,.278,.022,.025,.005);
    for (const [r,z,c] of [[.024,.285,rubber],[.021,.296,steel],[.016,.302,0xf1d5ab]])
      part(head,new THREE.CylinderGeometry(r,r,.013,18),c,0,1.773,z,Math.PI/2);
    for(const sign of [-1,1]) {
      box(head,web,sign*.053,1.815,.126,.018,.021,.158,.008,.04,0,-sign*.35);
      box(head,trim,sign*.057,1.766,.009,.019,.025,.007,.003,.1,-sign*.32);
    }
  }
  for (const s of [-1,1]) {
    box(head,rubber,s*.1,1.661,.104,.056,.107,.087,.026);
    box(head,web,s*.126,1.659,.104,.022,.084,.062,.01);
    box(head,trim,s*.138,1.662,.104,.004,.019,.04,0);
    if (!slot) {
      box(head,black,s*.047,1.678,.221,.108,.067,.047,.021,0,s*.38);
      box(head,0x496778,s*.046,1.68,.232,.099,.051,.043,.018,0,s*.38);
      box(head,0x9baeb9,s*.046,1.693,.253,.065,.003,.002,0,0,s*.38);
      box(head,rubber,s*.09,1.684,.168,.019,.034,.096,.005,0,s*.09);
    }
  }
  // Flexible boom mic and foam windscreen.
  const wire=new THREE.CatmullRomCurve3([[-.134,1.657,.118],[-.124,1.618,.19],[-.078,1.602,.253],[-.041,1.6,.263]].map(p=>new THREE.Vector3(...p)));
  part(head,new THREE.TubeGeometry(wire,10,.004,6,false),black,0,0,0);
  box(head,rubber,-.035,1.6,.264,.035,.017,.018,.007,0,.15,.08);
  // A folded gaiter over the lower face.
  for (let i=0;i<(slot?1:3);i++) band(head,i===1?web:rubber,0,1.556+i*.033,.151,.083,.101,.045,(1-i)*.095);
  return finish();
}

export function createFieldKit(person) {
  const body=person.meshes[0],uniform={value:-1},accent={value:new THREE.Color()};
  let mesh=null;
  const before=body.material.onBeforeCompile;
  body.material.onBeforeCompile=(s,r)=>{
    before(s,r);
    s.uniforms.uKit=uniform;s.uniforms.uCloth=accent;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 _dye; varying vec4 vCloth;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vCloth=vec4(position, floor(_dye.y*5.+.5));`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vCloth; uniform float uKit; uniform vec3 uCloth;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 p=vCloth.xyz;
        float part=vCloth.w;
        if(abs(part-1.)<.1){
          float yarn=sin(p.y*1760.)*sin((p.x+p.z)*1550.);
          float detail=1.-smoothstep(.0004,.002,length(fwidth(p)));
          diffuseColor.rgb*=1.+.14*yarn*detail;
          // Subtle faded knees, cuffs and side seams on the everyday outfit.
          float wear=exp(-pow(abs(p.y-.54)*9.,2.))*smoothstep(.1,.18,p.z);
          float seam=(1.-smoothstep(0.,.015,abs(p.z-.089))) * smoothstep(.165,.2,abs(p.x));
          diffuseColor.rgb=diffuseColor.rgb*(1.+.32*wear-.22*seam)+vec3(.006,.007,.009)*wear;
          if(uKit>=0.){
            float dye=dot(diffuseColor.rgb,vec3(.26,.59,.15));
            vec3 cloth=mix(vec3(.041,.047,.049),uCloth,smoothstep(1.,1.09,p.y));
            vec3 tile=floor(p*102.)/102.;
            float fleck=sin(64.*tile.y+sin(tile.x*38.))+sin(tile.z*43.+tile.x*23.);
            float pattern=.77+.31*smoothstep(-.1,.25,fleck)+.25*smoothstep(1.,1.2,fleck);
            float fold=sin(96.*p.y+sin(p.z*52.)+2.*sin(24.*p.x));
            float dust=(1.-smoothstep(.18,.75,p.y+.09*fleck));
            diffuseColor.rgb=cloth*(.54+3.2*dye)*pattern*(1.+.107*fold)+vec3(.062,.039,.018)*dust;
          }
        }else if(part<.1){
          if(uKit>=0. && abs(p.x)>.46) {
            diffuseColor.rgb=vec3(.032,.034,.035)*(.62+diffuseColor.r);
          }else{
            float beard=(1.-smoothstep(1.596,1.647,p.y+.02*abs(p.x)))*smoothstep(1.526,1.579,p.y);
            float jaw=beard*smoothstep(.14,.21,p.z)*(1.-smoothstep(.063,.097,abs(p.x)));
            float stubble=fract(sin(dot(floor(p.xy*790.),vec2(12.9898,78.233)))*43758.5453);
            diffuseColor.rgb*=1.-jaw*(.17+.13*stubble);
          }
        }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        // Preserve broad fabric highlights, with a tighter catchlight on
        // the eyes and a softer sheen on skin and leather.
        if(part<.1) roughnessFactor=.62;
        else if(part>3.5) roughnessFactor=.23;
        else if(part>2.5) roughnessFactor=.56;
        else if(part>1.5) roughnessFactor=.73;`);
  };
  body.material.customProgramCacheKey=()=>'player-cloth-wetline-v1';
  function remove() {
    if (!mesh) return;
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh=null;
  }
  return {
    set(slot) {
      if (slot===uniform.value) return;
      remove();uniform.value=slot;
      if (slot<0) return;
      accent.value.setHex(KITS[slot].cloth);
      const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.08,envMapIntensity:.85});
      material.onBeforeCompile=s=>{
        s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
          varying vec3 vPattern;`).replace('#include <begin_vertex>','#include <begin_vertex>\nvPattern=position;');
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
          varying vec3 vPattern;`)
          .replace('#include <color_fragment>',`#include <color_fragment>
            vec3 p=vPattern;
            float lens=step(.223,p.z)*step(1.65,p.y)*step(p.y,1.801)*step(.085,diffuseColor.b);
            float rib=sin((p.x+p.z)*1410.)*sin(p.y*1470.);
            float weave=1.-smoothstep(.001,.005,length(fwidth(p)));
            float weathering=sin(88.*p.y+sin(p.x*62.))*sin(p.x*49.+p.z*51.);
            float scuff=fract(sin(dot(floor(p*490.),vec3(12.98,17.82,5.96)))*43758.5453);
            float grime=smoothstep(.23,.72,weathering+.31*scuff);
            diffuseColor.rgb*=1.+.21*rib*weave+.17*weathering-.32*grime;
            diffuseColor.rgb+=vec3(.037,.025,.012)*grime*scuff;
            float thread=abs(sin(118.*p.y+sin(17.*p.x)));
            diffuseColor.rgb+=.012*step(.96,thread)*smoothstep(.18,.28,abs(p.z));
            float folds=sin(45.*p.x+32.*p.z)+sin(77.*p.y-19.*p.z);
            float ash=smoothstep(.57,1.92,folds+.58*weathering+.27*scuff);
            float salt=smoothstep(.86,.99,scuff)*ash;
            float occlusion=smoothstep(1.24,1.29,p.y)*(1.-smoothstep(1.3,1.35,p.y))*step(.21,p.z);
            diffuseColor.rgb*=1.-.29*ash-.43*occlusion;
            diffuseColor.rgb+=vec3(.085,.063,.045)*salt;`)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=mix(.82-.34*ash,.15+.11*salt,lens);`)
          .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
            float lamp=step(.303,p.z)*step(1.74,p.y);
            totalEmissiveRadiance+=diffuseColor.rgb*(.04+lamp*2.7);
            vec3 reflected=reflect(-normalize(vViewPosition),normal);
            float glint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            float sky=smoothstep(-.18,.12,reflected.y);
            totalEmissiveRadiance+=lens*(vec3(.055,.11,.16)*sky+vec3(.27,.32,.35)*glint
              +vec3(.17,.091,.055)*exp(-abs(reflected.y-.09)*14.));`);
      };
      material.colorWrite=body.material.colorWrite;material.depthWrite=body.material.depthWrite;
      mesh=new THREE.SkinnedMesh(buildKit(person.bones,slot),material);
      mesh.name='Survivor equipment';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
      mesh.bind(body.skeleton,body.bindMatrix);
      body.parent.add(mesh);
    },
    dispose:remove,
  };
}
