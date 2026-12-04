// Where snow does not fall: the ground under canopies, carports, porch roofs, raised decks, bridges and skyways. Every roof that
// stands clear of the ground is drawn from above into a strip of the light field's map (light-field.js), the height of its
// underside in each texel; snowLie() (season-shade.js) reads it, so the ground, the cars and the props beneath stay clear.
// Made of what the kits already say: covers, and every collider that hangs clear of what lies under it. Nothing new per kit.
import * as THREE from 'three';
import {roofsOf} from './season-roofs.js';
import {SHELTER} from './light-field.js';

const VERTEX=/* glsl */`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${SHELTER.toFixed(1)}*2.-1.,0.,1.);
}`;
const FRAGMENT=/* glsl */`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`;

export function createShelter(world,renderer) {
  const cache=new WeakMap(),geometry=new THREE.BufferGeometry(),uniforms={corner:{value:new THREE.Vector3()}};
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERTEX,fragmentShader:FRAGMENT,uniforms,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendEquationAlpha:THREE.MaxEquation,transparent:true});
  const mesh=new THREE.Mesh(geometry,material),own=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  mesh.frustumCulled=false;
  own.add(mesh);
  renderer?.compile(own,camera);
  let dirty=true,last='',any=false,buffer=new Float32Array(0);
  world.onTile(()=>{dirty=true;});
  const trianglesOf=tile=>{
    let t=cache.get(tile);
    if (!t) cache.set(tile,t=roofsOf(tile,(x,z,y)=>world.groundAt(x,z,y)));
    return t;
  };
  const saved=new THREE.Color();
  return {
    /** Into the shelter strip (viewport already set): the corner of the square and the reference height. Returns whether anything shelters there. */
    draw(renderer,target,x,z,y) {
      const key=`${x},${z},${y}`;
      if (!dirty && key===last) return any;
      dirty=false;last=key;
      const parts=[];
      let n=0;
      for (const tile of world.tiles.values()) {
        const [w,north,e,s]=tile.bounds;
        if (e<x || w>x+SHELTER || s<z || north>z+SHELTER) continue;
        const t=trianglesOf(tile);
        if (t.length) {parts.push(t);n+=t.length;}
      }
      if (buffer.length<n) {
        // A bigger buffer: the card lets go of the old one.
        geometry.dispose();
        buffer=new Float32Array(Math.ceil(n*1.5/9)*9);
        geometry.setAttribute('position',new THREE.BufferAttribute(buffer,3).setUsage(THREE.DynamicDrawUsage));
      }
      let o=0;
      for (const t of parts) {buffer.set(t,o);o+=t.length;}
      any=n>0;
      if (any) geometry.attributes.position.needsUpdate=true;
      geometry.setDrawRange(0,n/3);
      uniforms.corner.value.set(x,y,z);
      const {autoClear}=renderer,shadows=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha();
      renderer.getClearColor(saved);
      renderer.shadowMap.autoUpdate=false;
      renderer.autoClear=true;
      renderer.setClearColor(0x000000,0);
      renderer.setRenderTarget(target);
      if (any) renderer.render(own,camera);
      else renderer.clear();
      renderer.setRenderTarget(null);
      renderer.setClearColor(saved,alpha);
      renderer.autoClear=autoClear;
      renderer.shadowMap.autoUpdate=shadows;
      return any;
    },
  };
}
