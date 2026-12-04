// People on the water: the game's own person models set into a pose once, with a second
// pose to swing toward, so paddling or casting is one instanced draw per activity.
import * as THREE from 'three';
import {Poser} from '../character/pose.js';
import {readPerson} from '../character/character.js';
import {seatPose} from '../character/seated.js';
import {SEATS} from './seats.js';
import {breast} from '../character/strokes.js';

const X=new THREE.Vector3(1,0,0),V=(x,y,z)=>new THREE.Vector3(x,y,z),E=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));

// Joint angles: thigh -1.5 is level ahead, shin +1.5 folds under. Arms by direction: +x is the figure's left, +z ahead.
const seat=(p,{thigh=-1.35,shin=.5,spread=.16,lean=.08,twist=0}={})=>{
  p.reset();
  for (const side of 'LR') {const s=side==='L'?1:-1;p.get('thigh'+side).copy(E(thigh,s*.12,s*spread));p.get('shin'+side).setFromAxisAngle(X,shin);p.get('foot'+side).setFromAxisAngle(X,-.3);}
  p.get('spine').copy(E(lean,twist*.5,0));p.get('chest').copy(E(lean*.5,twist*.5,0));
};
const stand=(p,{bend=.22,lean=.14,twist=0}={})=>{
  p.reset();
  for (const side of 'LR') {const s=side==='L'?1:-1;p.get('thigh'+side).copy(E(-bend,0,-s*(p.rest[side].spread-.12)));p.get('shin'+side).setFromAxisAngle(X,bend*1.6);p.get('foot'+side).setFromAxisAngle(X,-bend*.7);}
  p.get('spine').copy(E(lean,twist*.5,0));p.get('chest').copy(E(lean*.6,twist*.5,0));
};
const heads=p=>{p.get('neck').setFromAxisAngle(X,-.55);p.get('head').setFromAxisAngle(X,-.45);};
const arms=(p,l,r)=>{p.arm('L',V(...l[0]),V(...l[1]));p.arm('R',V(...r[0]),V(...r[1]));p.curl('L',1.1);p.curl('R',1.1);};
/** name -> {a,b: pose builders, lift: root height above the seat or deck, rate} */
export const POSES={
  kayak:{a:p=>{seat(p,{thigh:-1.52,shin:.2,spread:-.06,twist:.35});arms(p,[[.35,-.5,.8],[-.05,.35,.95]],[[-.45,-.75,.35],[.1,-.15,1]]);},b:p=>{seat(p,{thigh:-1.52,shin:.2,spread:-.06,twist:-.35});arms(p,[[.45,-.75,.35],[-.1,-.15,1]],[[-.35,-.5,.8],[.05,.35,.95]]);},drop:.86,rate:3.6},
  canoe:{a:p=>{seat(p,{thigh:-1.3,shin:1.75,spread:-.02,lean:.22,twist:.3});arms(p,[[.2,-.1,.95],[-.5,.1,.8]],[[-.5,-.75,.5],[.05,-.55,.8]]);},b:p=>{seat(p,{thigh:-1.3,shin:1.75,spread:-.02,lean:.04,twist:-.25});arms(p,[[.35,-.35,.75],[-.6,-.1,.6]],[[-.6,-.8,.0],[.05,-.8,.45]]);},drop:.72,rate:3},
  board:{a:p=>{stand(p,{lean:.3,twist:.25});arms(p,[[.15,-.35,.9],[-.4,.2,.8]],[[-.45,-.8,.5],[.1,-.6,.75]]);},b:p=>{stand(p,{lean:.1,twist:-.2});arms(p,[[.3,-.55,.7],[-.5,.0,.7]],[[-.5,-.85,.0],[.1,-.85,.4]]);},drop:0,rate:2.6},
  helm:{a:p=>seatPose(p,SEATS.runabout,{time:0}),b:p=>seatPose(p,SEATS.runabout,{time:2,steer:.35}),rate:.8},
  astride:{a:p=>seatPose(p,SEATS.jetski,{time:0}),b:p=>seatPose(p,SEATS.jetski,{time:1,lean:.12}),rate:1.6},
  tiller:{a:p=>seatPose(p,SEATS.sailboat,{time:0}),b:p=>seatPose(p,SEATS.sailboat,{time:2,steer:.3}),rate:.7},
  row:{a:p=>seatPose(p,SEATS.rowboat,{phase:0}),b:p=>seatPose(p,SEATS.rowboat,{phase:.47}),rate:2.6},
  sit:{a:p=>{seat(p,{thigh:-1.4,shin:1.45,lean:-.08});arms(p,[[.3,-.75,.45],[-.1,-.2,1]],[[-.3,-.7,.55],[.1,-.1,1]]);},b:p=>{seat(p,{thigh:-1.4,shin:1.45,lean:-.02,twist:.08});arms(p,[[.3,-.72,.5],[-.1,-.15,1]],[[-.3,-.7,.55],[.1,-.1,1]]);},drop:.47,rate:.9},
  fish:{a:p=>{stand(p,{bend:.06,lean:.05});arms(p,[[.3,-.85,.3],[-.35,-.05,.9]],[[-.25,-.8,.45],[.1,.1,1]]);},b:p=>{stand(p,{bend:.08,lean:.0,twist:-.12});arms(p,[[.3,-.85,.32],[-.35,.05,.9]],[[-.25,-.75,.5],[.1,.25,1]]);},drop:0,rate:.7},
  // Heads-up breaststroke, as people swim about a lake: the glide and the arms in, heels up (the lerp between is the stroke).
  swim:{a:p=>{p.reset();breast(p,.62,-.28);heads(p);},b:p=>{p.reset();breast(p,.33,-.28);heads(p);},drop:.9,rate:4.6},
  wade:{a:p=>{stand(p,{bend:.05,lean:.02});arms(p,[[.5,-.8,.25],[.35,-.5,.75]],[[-.5,-.8,.25],[-.35,-.5,.75]]);},b:p=>{stand(p,{bend:.05,lean:.06,twist:.25});arms(p,[[.6,-.7,.1],[.55,-.5,.6]],[[-.5,-.75,.4],[-.2,-.5,.85]]);},drop:0,rate:1.5},
};
// Height of the hips over each pose's own origin; a pose hung from the hips has none.
for (const [key,def] of Object.entries(POSES)) if (key!=='fish' && key!=='swim' && key!=='wade') def.hip=def.drop===undefined?0:key==='board'?.89:.95-def.drop;

/** Positions and normals of a skinned mesh in the poser's current pose. */
function bake(mesh,poser) {
  const g=mesh.geometry,n=g.attributes.position.count,{position:P,normal:N,skinIndex:I,skinWeight:W}=g.attributes,out=new Float32Array(n*3),nor=new Float32Array(n*3),v=new THREE.Vector3(),a=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3(),e=new THREE.Vector3();
  for (let i=0;i<n;i++) {
    v.set(P.getX(i),P.getY(i),P.getZ(i));d.set(N.getX(i),N.getY(i),N.getZ(i));
    a.set(0,0,0);e.set(0,0,0);
    let total=0;
    for (let k=0;k<4;k++) {
      const w=W.getComponent(i,k),b=I.getComponent(i,k);
      if (w<=0 || !poser.at[b]) continue;
      c.copy(v).sub(poser.at[b]).applyQuaternion(poser.wq[b]).add(poser.wp[b]);a.addScaledVector(c,w);
      c.copy(d).applyQuaternion(poser.wq[b]);e.addScaledVector(c,w);
      total+=w;
    }
    a.divideScalar(total || 1);e.normalize();
    out.set([a.x,a.y,a.z],i*3);nor.set([e.x,e.y,e.z],i*3);
  }
  return {position:out,normal:nor};
}

/** {geometry per pose, material factory} for one person of people.glb. */
export function figureSet(gltf,name,time) {
  const person=readPerson(gltf,name),mesh=person.meshes[Math.min(1,person.meshes.length-1)],poser=new Poser(person.bones.map(({name:n,parent,at})=>({name:n,parent,at}))),src=mesh.geometry,out={};
  for (const [key,def] of Object.entries(POSES)) {
    const frames=[def.a,def.b].map(f=>{f(poser);poser.root.set(0,0,0);poser.solve();
      // Stand on the soles, or hang from the hips when seated.
      if (def.drop===0) poser.ground();else {poser.root.y=def.drop===undefined?-poser.offset[0].y:-def.drop;poser.solve();}
      return bake(mesh,poser);});
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(frames[0].position,3));g.setAttribute('normal',new THREE.BufferAttribute(frames[0].normal,3));
    g.setAttribute('aPosB',new THREE.BufferAttribute(frames[1].position,3));g.setAttribute('aNorB',new THREE.BufferAttribute(frames[1].normal,3));
    g.setAttribute('uv',src.attributes.uv);
    if (src.attributes._dye) g.setAttribute('aDye',src.attributes._dye);
    g.setIndex(src.index);
    out[key]=g;
  }
  const map=mesh.material.map;
  const material=rate=>{
    const m=new THREE.MeshStandardMaterial({map,roughness:.82,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.8});
    m.onBeforeCompile=p=>{
      p.uniforms.uT=time;
      p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aPosB,aNorB,aShirt;attribute vec4 aDye;attribute vec2 aPhase;uniform float uT;varying vec3 vDye;varying float vFade;')
        .replace('#include <beginnormal_vertex>',`float beat=.5+.5*sin(uT*${rate.toFixed(2)}*aPhase.y+aPhase.x);beat=beat*beat*(3.-2.*beat);vec3 objectNormal=normalize(mix(normal,aNorB,beat));`)
        .replace('#include <begin_vertex>',`vec3 transformed=mix(position,aPosB,beat);float part=floor(aDye.y*5.+.5);vDye=mix(vec3(1.),aShirt,aDye.x);
          vFade=1.-smoothstep(190.,260.,distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition));`);
      p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDye;varying float vFade;')
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (vFade<1. && vFade<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;')
        .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vDye;');
    };
    m.customProgramCacheKey=()=>`water-figure:${rate}`;
    return m;
  };
  return {geometry:out,material};
}
