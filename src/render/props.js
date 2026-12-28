// Street furniture prototypes share one atlas, clock and shader family.
import * as THREE from 'three';
import {withDissolve} from './instancer.js';
import {seasonal} from './season-shade.js';
import {env} from './environment.js';
import {neverWet} from './add-light.js';
import {LAMP_HOURS} from './lamp-hours.js';
import {C,box,cyl,tint,merge,rod} from './props-shapes.js';
import {rows,signAtlas} from './props-atlas.js';
import {signKinds} from './props-signs.js';
import {poleKinds} from './props-poles.js';
import {furnitureKinds} from './props-furniture.js';
import {lotKinds} from './props-lot.js';
import {campusKinds} from './props-campus.js';
import {SPANS} from '../gen/props/spans.js';
import {lampTable,lensShader} from '../game/traffic/lamps.js';

export function createProps() {
  const atlas=signAtlas();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15});
  material.onBeforeCompile=p=>{
    p.uniforms.atlas={value:atlas};
    p.uniforms.clock=clock;
    p.uniforms.uSignals={value:lampTable};
    p.uniforms.uNight=env.uNight;p.uniforms.uPixel=env.uPixel;
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\n'+LAMP_HOURS+'uniform highp sampler2D uSignals;varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;attribute vec2 aVariant;\n#ifdef WIRE\nuniform float uPixel;varying float vWire;\n#endif')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef WIRE
        {
          // A band that turns to the eye (from above it would be seen on edge) and is never thinner than a pixel, or it would break into dashes
          // that run along it as one moves: it is drawn as faint as it is thin instead. uv.y: half its thickness, + one side, - the other.
          vec3 core=vec3(position.x,position.y-uv.y,position.z),away=cameraPosition-(modelMatrix*instanceMatrix*vec4(core,1.)).xyz;
          vec2 side=vec2(-away.y,dot(away.xz,instanceMatrix[0].xz));
          float r=abs(uv.y),wide=max(r,.6*uPixel*length(away));
          transformed=core;transformed.xy+=side/max(length(side),1e-3)*wide*sign(uv.y);vWire=r/wide;
        }
        #endif
        if (uv.x == -1. && uv.y == 9.) transformed.x *= aVariant.x;
        if (uv.x <= -6.) {
          float slot = aVariant.x;
          if ((uv.x == -7. || uv.x == -9. || uv.x == -10.) && slot > .5) {
            float crown = max(0.,position.y-1.16);
            if (slot < 1.5) {
              transformed.x *= 1.16;
              transformed.y -= crown*.48;
            } else {
              transformed.x *= 1.22;
              transformed.y += smoothstep(1.025,1.15,position.y)*.075-smoothstep(.008,.068,crown)*.052;
              transformed.z *= 1.12;
            }
          }
          if ((uv.x == -9. && (slot < .5 || slot > 1.5)) || (uv.x == -8. && slot < 1.5)) transformed = vec3(0.,1.13,0.);
        }`)
      .replace('#include <color_vertex>',`#include <color_vertex>
        if (uv.x == -7. && aVariant.x > .5)
          vColor.rgb *= aVariant.x < 1.5 ? vec3(2.35,2.24,2.02) : vec3(.52,.78,.74);
        if (uv.x == -6. && aVariant.x > 1.5) vColor.rgb *= vec3(.48,1.11,2.47);`)
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vSheet=uv;vKind=aVariant;vOptic=vec2(position.x,position.y-(2.-uv.y)*.35);
        #ifdef USE_INSTANCING
        if (uv.x == -1. && uv.y == 5.) vOptic.x=lampTurn((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);
        #endif
        ${lensShader}
        // The worker sends mph; the atlas stores the normal road speeds first.
        if (uv.x >= .5 && uv.x < .75 && uv.y >= 0. && uv.y < 1./${rows}. && aVariant.x>0.) {
          float mph=clamp(floor(aVariant.x/5.+.5)*5.,10.,85.);
          float cell=mph<25.?22.+(mph-10.)/5.:mph<=55.?1.+(mph-25.)/5.:25.+(mph-60.)/5.;
          vSheet=vec2((mod(cell,4.)+fract(uv.x*4.))*.25,(floor(cell/4.)+fract(uv.y*${rows}.))/${rows}.);
        }`);
    p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\n'+LAMP_HOURS+'varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;uniform sampler2D atlas;uniform float clock;uniform float uNight;\n#ifdef WIRE\nvarying float vWire;\n#endif')
      .replace('#include <color_fragment>',`#include <color_fragment>
        #ifdef WIRE
        diffuseColor.a=vWire;
        #endif
        if (abs(vSheet.x+3.)<.05) {
          vec2 punch=vec2(vSheet.x+3.,mod(vSheet.y+.0127,.0254)-.0127);
          float hole=.0048*(1.-smoothstep(.006,.016,fwidth(vSheet.y)));
          if (length(punch)<hole) discard;
        }
        if (vSheet.x<-.5 && vSheet.x>-1.5 && vSheet.y>11.5) seasonFlush=1.;
        if (vSheet.x>=0.) {
          vec4 ink=texture2D(atlas,vSheet);
          if (vSheet.x>.75 && vSheet.y>.875 && ink.a<.38) discard;
          diffuseColor.rgb=ink.rgb;
        }`)
      // Worn, dusty iron underfoot does not flash white in a low sun.
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif (seasonFlush>.5) roughnessFactor=.92;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>.5 && vSheet.y<4.) {
          // Only stand-alone catalogue heads carry a preview clock.
          float s=mod(clock+vKind.y+vKind.x*21.2,42.4);
          float state=vKind.y<0.?-vKind.y:(s<16.?3.:s<19.6?2.:1.);
          float lit=abs(vSheet.y-state)<.25?1.:0.;
          if (vKind.y<0. && vKind.x>.5) {
            vec2 p=vOptic/.14;
            // Broaden the strokes as the lens approaches a few pixels.
            // Keep the arrow inside the selected lens at every distance.
            float pixel=clamp(fwidth(p.x),.05,.58);
            float stroke=.16+.22*pixel;
            float shaft=max(abs(p.y)-stroke,abs(p.x)-.77);
            float head=max(abs(abs(p.y)-p.x-.71)-1.34*stroke,p.x+.055);
            lit*=1.32*(1.-smoothstep(-.6*pixel,.6*pixel,min(shaft,head)));
          }
          // The dark lens reflects light under the visor. Only the
          // selected LEDs emit, with less drive after dark so the
          // film curve keeps red distinct from amber.
          vec3 hue=vSheet.y<1.5?vec3(1.,.004,.002):vSheet.y<2.5?vec3(1.,.36,.006):vec3(.008,1.,.29);
          float radial=length(vOptic)/.14;
          vec2 dots=fract(vOptic/.016+.5)-.5;
          float cells=mix(1.,1.-smoothstep(.20,.46,length(dots)),1.-smoothstep(.005,.013,fwidth(vOptic.x)));
          float optic=(1.-.38*smoothstep(.62,1.,radial))*(.79+.21*cells);
          diffuseColor.rgb=vec3(.006)+hue*(.012+.02*optic);
          totalEmissiveRadiance+=hue*lit*mix(2.65,.81,uNight)*optic;
        }
        // 5: lamp lenses, lit after dark. Boards in the fourth row of the sheet are lit from within.
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>4.5 && vSheet.y<5.5) totalEmissiveRadiance+=vec3(1.,.86,.66)*lampOn(vOptic.x,uNight)*3.2;
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`);
  };
  material.customProgramCacheKey=()=>'props';
  const clock={value:0};
  const materials=new Map();
  function make(parts,range,castShadow=true,extra={},glazed=false) {
    const key=glazed?'glass':extra.wire?'wire':range;
    if (!materials.has(key)) {
      const m=material.clone();m.onBeforeCompile=material.onBeforeCompile;m.customProgramCacheKey=material.customProgramCacheKey;
      if (glazed) Object.assign(m,{transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,roughness:.18,metalness:.03});
      if (extra.wire) {m.defines={...m.defines,WIRE:''};m.alphaToCoverage=true;neverWet(m);}
      materials.set(key,withDissolve(glazed?m:seasonal(m,'thing'),range,glazed || extra.wire?null:materials));
    }
    return {geometry:merge(parts),material:materials.get(key),range,castShadow,...extra};
  }
  return {kinds:{...signKinds(make),...poleKinds(make),...furnitureKinds(make),...lotKinds(make),...campusKinds(make),
    ...Object.fromEntries(Object.entries(SPANS).map(([kind,{at,sag}])=>[kind,make(wireGeometry(at,sag),300,false,{wire:true})])),
    // Overhead contact lines (gen/props/contact.js): tram and trolleybus wires, the span wires that hold them, steel poles.
    // Every sag chord stays within the conductor radius of its parabola.
    'wire.contact':make(wireGeometry([0],.06,.015,3),300,false,{wire:true}),'wire.trolley':make(wireGeometry([-.3,.3],.06,.015,4),300,false,{wire:true}),
    'wire.hanger':make([rod([0,0,0],[0,1,0],.013,C.black,3)],130,false),
    'wire.span':make(wireGeometry([0],.22,.012,5),300,false,{wire:true}),'pole.catenary':make(catenaryPole(),430)},clock};
}
function catenaryPole() {
  return [cyl(.13,.09,8.3,C.dark,0,0,0,8),cyl(.2,.2,.5,C.dark,0,0,0,8),cyl(.1,.06,.2,C.dark,0,8.3,0,6),box(.1,.1,.5,C.steel,0,7.35,.25)];
}
// Sagging conductors along +z, unit length: at x across and y up, sagging by `sag` at mid-span (scaled by the span's length).
function wireGeometry(at,sag,thick=.014,steps=8) {
  const out=[];
  for (const [x,y=0,r=thick] of at.map(q=>Array.isArray(q)?q:[q])) {
    const pts=[];
    for (let k=0;k<=steps;k++) {const t=k/steps;pts.push([x,y-sag*4*t*(1-t),t]);}
    for (let k=0;k<steps;k++) {
      const a=pts[k],b=pts[k+1];
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([a[0],a[1]+r,a[2],a[0],a[1]-r,a[2],b[0],b[1]-r,b[2],a[0],a[1]+r,a[2],b[0],b[1]-r,b[2],b[0],b[1]+r,b[2],
        a[0],a[1]+r,a[2],b[0],b[1]-r,b[2],a[0],a[1]-r,a[2],a[0],a[1]+r,a[2],b[0],b[1]+r,b[2],b[0],b[1]-r,b[2]]),3));
      // A cable is seen from below, its unlit side: facing up it would mirror the sky at a grazing angle and shine white.
      g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(36).map((_,i)=>i%3===1?-1:0),3));
      tint(g,C.black);
      [1,-1,-1,1,-1,1,1,-1,-1,1,1,-1].forEach((side,i)=>g.attributes.uv.setXY(i,-11,side*r));
      out.push(g);
    }
  }
  return out;
}
