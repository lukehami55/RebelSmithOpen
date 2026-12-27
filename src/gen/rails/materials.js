// Main thread. Materials for structures and track, and the instanced track pieces.
import {WORN} from '../../render/laid.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {withDissolve} from '../../render/instancer.js';
import {seasonal} from '../../render/season-shade.js';

const NOISE=/* glsl */`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;
function worldly(material,key,body) {
  seasonal(material,key==='railPanel'?'walk':'thing');
  // Only retaining walls have a footing and cap. Ordinary decks, piers
  // and barriers share this program and leave these distances at zero.
  const wall=key==='bridge',vary=wall?'varying vec2 vWallEdge;':'';
  if (wall) material.defaultAttributeValues={aWallEdge:[0,0]};
  material.onBeforeCompile=p=>{
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPlace;varying vec3 vFace;'+vary+(wall?'attribute vec2 aWallEdge;':''))
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;'+(wall?'vWallEdge=aWallEdge*.01;':''));
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\n${NOISE}${vary}`).replace('#include <color_fragment>',`#include <color_fragment>\n{${body}}`);
  };
  material.customProgramCacheKey=()=>key;
  return material;
}

// One top face for the steel head, recessed flangeway and dark seal.
// Keep the groove legible as it reduces to a pixel, without extra strips.
function railSteel() {
  const m=seasonal(new THREE.MeshStandardMaterial({color:'#6f6a64',roughness:.42,metalness:.6}),'wall');
  m.defaultAttributeValues={uv:[0,0]};
  m.onBeforeCompile=p=>{
    p.vertexShader='varying vec2 vGroove;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGroove=uv;');
    p.fragmentShader='varying vec2 vGroove;\n'+p.fragmentShader.replace('#include <color_fragment>',/* glsl */`
      #include <color_fragment>
      float blur=clamp(.5*fwidth(vGroove.x),.015,.5);
      if(vGroove.y>.5) {
        float head=1.-smoothstep(.18-blur,.18+blur,abs(vGroove.x-.65));
        float seal=mix(.26,.045,smoothstep(.12,.22,vGroove.x));
        diffuseColor.rgb*=mix(seal,1.75,head);
      }`);
  };
  m.customProgramCacheKey=()=>'railSteel';
  return m;
}

export function createRailMaterials() {
  return {
    // Cast concrete: pour joints on tall faces, stains that run down from the top edge.
    bridge:worldly(new THREE.MeshLambertMaterial({color:'#b4afa4'}),'bridge',/* glsl */`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      float far=smoothstep(60.,220.,length(vViewPosition));
      float grain=bNoise(w*3.1),broad=bNoise(w*.35+3.);
      float run=bNoise(vec2(w.x*1.3,w.y*.12))*step(f.y,.7);
      float shelter=1.-.24*smoothstep(.45,.95,-vFace.y);
      if (vWallEdge.x+vWallEdge.y>.1) {
        // Continuous cap, recessed drip line and damp base. Group pours
        // on the world grid, so a new tile never resets a wall's joints.
        bool bareTop=vWallEdge.y>100.;
        float px=clamp(fwidth(w.x),.008,.35),d=bareTop?9.:vWallEdge.y;
        vec2 seam=abs(fract(w.x/vec2(3.,12.)+.5)-.5)*vec2(3.,12.);
        vec2 joint=(1.-smoothstep(vec2(.008),vec2(.025+px),seam))*(1.-smoothstep(.025,.2,px));
        float cap=1.-smoothstep(.15,.22,d);
        float lip=1.-smoothstep(.025,.09+px*.4,abs(d-.23));
        float foot=1.-smoothstep(.58,.96,vWallEdge.x);
        shelter*=max(.42,1.+.23*cap-.36*lip-.32*foot-(1.-cap)*dot(joint,vec2(.22,.27)));
      } else grain=.5*(grain+bNoise(w*9.));
${WORN?`      // Rain takes the dirt of the top down with it, in streaks a finger to a hand wide that thin out as they go; iron in it here and there.
      vec3 marks=vec3(1.);
      if (f.y<.8) {
        float px=max(fwidth(w.x),.002),under=vWallEdge.y>100.?vWallEdge.y-200.:vWallEdge.y,d=under>.0?under:1.2*bNoise(vec2(w.x*.9,w.y*.31));
        float band=bNoise(vec2(w.x*3.1,2.)),line=mix(bNoise(vec2(w.x*13.,5.))*.6+bNoise(vec2(w.x*37.,7.))*.4,.5,smoothstep(.03,.16,px));
        float streak=smoothstep(.36,.66,band*.55+line*.5)*exp(-d/(.12+1.3*bNoise(vec2(w.x*1.9,11.))));
        marks*=mix(vec3(1.),bNoise(vec2(w.x*.23,13.))>.72?vec3(.72,.55,.4):vec3(.55,.54,.52),streak*.8);
        // Cast or set in lengths, each its own grey, clouded by the damp.
        marks*=(1.+.16*(bHash(vec2(floor(w.x/3.8),29.))-.5))*mix(.84,1.14,bNoise(w*vec2(.8,1.9)+31.)*.6+bNoise(w*vec2(3.1,4.3)+7.)*.4);
        // Thin black runs from the top, one every stride or so, that stop where they dried.
        float cell=w.x/1.3,drip=(fract(cell)-.2-.6*bHash(vec2(floor(cell),37.)))*1.3+.03*bNoise(vec2(floor(cell),d*7.))+.008*bNoise(vec2(w.x*9.,d*60.));
        float ran=clamp(d/(.2+.8*bHash(vec2(floor(cell),43.))),0.,1.),wide=(.01+.016*bHash(vec2(floor(cell),41.)))*(1.-.7*ran);
        marks*=1.-.62*(1.-ran)*clamp((.5*(wide+px)-abs(drip))/px,0.,min(1.,wide/px))*mix(.35,1.,bNoise(vec2(floor(cell)+3.,d*31.)));
        // Under a barrier's thin top the sun has bleached what a wall keeps dark, and the sand in it shows.
        if (vWallEdge.y>100.) marks*=vec3(1.36,1.37,1.4)*mix(.9,1.1,mix(.5,bNoise(w*61.)*.6+bNoise(w*23.)*.4,1.-smoothstep(.01,.05,px)));
        if (vWallEdge.x>.1) {
          // Spray and salt thrown up from the road, thickest at the foot.
          float up=vWallEdge.x-.4,high=up+under;
          marks*=mix(vec3(1.),vec3(.66,.61,.54),(1.-smoothstep(.0,.1+.55*bNoise(vec2(w.x*.7,17.))*bNoise(vec2(w.x*2.9,19.))+.1*bNoise(w*vec2(9.,17.)),up))*(.4+.6*bNoise(w*vec2(5.,9.))));
          // Smudges a hand to a stride long, where things have struck it or lain against it.
          marks*=1.-.4*smoothstep(.54,.8,bNoise(w*vec2(1.7,5.3)+53.)*.5+bNoise(w*vec2(7.,13.))*.3+bNoise(w*vec2(23.,31.))*.2)*(1.-smoothstep(.35,.7,up));
          // On a barrier: rubber, where somebody has leant on it.
          if (high<1.4) {float run=w.x/7.3,id=floor(run),e=bHash(vec2(id,3.)),at=.18+.4*bHash(vec2(id,5.))+.05*sin(fract(run)*5.);marks*=1.-.5*step(.6,e)*smoothstep(.1,.2,fract(run))*(1.-smoothstep(.3,.75,fract(run)))*(1.-smoothstep(.02,.07+px,abs(up-at)))*smoothstep(.25,.6,bNoise(vec2(w.x*9.,up*40.)));}
        }
      }
      diffuseColor.rgb*=mix(marks,vec3(.93),far);
`:''}      diffuseColor.rgb*=shelter*mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),
    railSteel:railSteel(),
    // Painted or weathered members of bridges: colour per member.
    bridgeSteel:worldly(new THREE.MeshLambertMaterial({vertexColors:true}),'bridgeSteel',/* glsl */`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),
    railPanel:worldly(new THREE.MeshLambertMaterial({color:'#aca69a',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'railPanel',/* glsl */`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`),
  };
}

const paint=(g,color)=>{
  g=g.index?g.toNonIndexed():g;
  const c=new THREE.Color(color),n=g.attributes.position.count,data=new Float32Array(n*3);
  for (let i=0;i<n;i++) data.set([c.r,c.g,c.b],i*3);
  g.setAttribute('color',new THREE.BufferAttribute(data,3));
  g.deleteAttribute('uv');
  return g;
};
const move=(g,x,y,z,rx=0,ry=0,rz=0)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
const box=(w,h,d,color,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>move(paint(new THREE.BoxGeometry(w,h,d),color),x,y,z,rx,ry,rz);
const post=(r,h,color,x=0,y=0,z=0,n=10)=>move(paint(new THREE.CylinderGeometry(r,r,h,n),color),x,y+h/2,z);

// A tie's underside is never seen.
function tie(z) {
  const g=new THREE.BoxGeometry(2.6,.14,.23),index=[...g.index.array];
  index.splice(18,6);
  g.setIndex(index);
  return move(paint(g,'#4f4136'),0,-.035,z);
}
const buck=y=>[1,-1].flatMap(s=>[box(1.22,.23,.025,'#efeee8',0,y,.07,0,0,s*.785),box(1.22,.03,.027,'#a6161c',0,y,.071,0,0,s*.785)]);

/** Kinds for render/instancer.js. +z faces the driver. */
export function createRailKinds() {
  const family={},material=range=>seasonal(withDissolve(new THREE.MeshLambertMaterial({vertexColors:true}),range,family),'thing');
  const make=(parts,range,castShadow=true)=>{
    const geometry=mergeGeometries(parts);
    geometry.computeBoundingSphere();
    return {geometry,material:material(range),range,castShadow};
  };
  // The game attaches the moving arm and alternating lights to this housing.
  const lamps=[-.42,.42].flatMap(x=>[move(paint(new THREE.CylinderGeometry(.21,.21,.03,18),'#111214'),x,2.35,.1,Math.PI/2),move(paint(new THREE.CylinderGeometry(.1,.1,.06,14),'#5a0f12'),x,2.35,.13,Math.PI/2)]);
  return {
    'rail.ties':make([0,1,2,3].map(k=>tie((k-1.5)*.56)),230,false),
    'rail.crossbuck':make([post(.045,3.1,'#9ba0a2'),...buck(2.75)],170),
    'rail.gate':make([post(.3,.32,'#8f8d87',0,-.05),post(.075,3.5,'#a9adad'),...buck(3.15),box(1.05,.08,.08,'#222427',0,2.35,.02),...lamps,
      box(.34,.62,.3,'#b9bcbc',.2,1.05,0),box(.5,.2,.04,'#efeee8',0,2.78,.07)],320),
  };
}
