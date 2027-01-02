// Smoke and fire hang between the eye and the corners behind them. The shade of those corners (ambient occlusion) is laid over the
// finished picture, so it would show through a cloud as dark streaks. The pass can leave out whatever is see-through, but it draws
// the whole scene's see-through things a second time for that, road paint and all (2.7 ms a frame, measured), and beside smoke and
// fire no difference is to be seen. So only those are drawn again, at half size, and only while there is more than a car's exhaust.
import * as THREE from 'three';
import {dry,spareLeaves} from './leaf-mark.js';

const FEW=16; // puffs: an exhaust, a little dust
const NEAR=30,GONE=70; // metres, in the wet; trees change from 74 on (gen/vegetation/prototypes.js TIERS)
/** Meshes of smoke and fire (instanced), each added by whoever makes it. userData.calm: how many of its puffs are no reason for it. */
export const veils=new Set();
export const veiled=()=>{
  let n=0;
  for (const m of veils) if (m.visible && m.parent) n+=m.geometry.instanceCount-(m.userData.calm ?? 0);
  return n>FEW;
};

const flat=(value,format,type)=>{const t=new THREE.DataTexture(value,1,1,format,type);t.needsUpdate=true;return t;};
/** Gives the ambient occlusion pass (n8ao) the cover of the smoke in the frame. */
export function createVeil(ao,camera) {
  // It told a tree's model, which has depth, from its far picture, which has none, and darkened the one by a sixth. Leaves carry the shade of
  // their own crown, so they are left out (leaf-mark.js). In the wet they cannot say what they are: there it gives out before the first far
  // picture. The pass lets go with the scene's fog; it is given this one instead.
  const near={fog:true,fogExp:false,fogNear:NEAR,fogFar:GONE},material=ao.effectCompositerQuad.material;
  material.fragmentShader=spareLeaves(material.fragmentShader);
  for (const [name,value] of Object.entries(near)) {
    const u=material.uniforms[name];let own=u.value;
    Object.defineProperty(u,'value',{get:()=>dry()?own:value,set(v) {own=v;}});
  }
  ao.autoDetectTransparency=false;
  ao.configuration.transparencyAware=false;
  let target=null;
  // Nothing see-through writes depth here: an empty picture, and a depth no surface has.
  const none=flat(new Uint8Array(4)),nowhere=flat(new Float32Array([2]),THREE.RedFormat,THREE.FloatType);
  const depth={value:null},copy=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{depth},depthTest:true,depthFunc:THREE.AlwaysDepth,colorWrite:false,
    vertexShader:'varying vec2 at;void main() {at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform highp sampler2D depth;varying vec2 at;void main() {gl_FragColor=vec4(0.);gl_FragDepth=texture2D(depth,at).r;}'}));
  copy.frustumCulled=false;
  const clear=new THREE.Color(),black=new THREE.Color(0);
  function fit(w,h) {
    w=Math.max(1,w>>1);h=Math.max(1,h>>1);
    target ??=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});
    if (target.width!==w || target.height!==h) target.setSize(w,h);
  }
  /** once: a puff of each kind, though there is none. */
  function draw(renderer,once=false) {
    const {autoClear}=renderer,alpha=renderer.getClearAlpha(),was=renderer.getRenderTarget();
    renderer.getClearColor(clear);
    fit(ao.width,ao.height);
    renderer.setRenderTarget(target);
    renderer.setClearColor(black,0);
    renderer.clear();
    renderer.autoClear=false;
    depth.value=ao.depthTexture;
    renderer.render(copy,camera);
    for (const m of veils) if (once) {
      const {visible,geometry:g}=m,n=g.instanceCount;
      m.visible=true;g.instanceCount=Math.max(1,n);
      try {renderer.render(m,camera);} finally {m.visible=visible;g.instanceCount=n;}
    } else if (m.visible && m.parent) renderer.render(m,camera);
    renderer.autoClear=autoClear;
    renderer.setClearColor(clear,alpha);
    renderer.setRenderTarget(was);
  }
  const render=ao.render;
  ao.render=function(renderer,...rest) {
    const on=veiled(),u=ao.effectCompositerQuad.material.uniforms;
    if (!on && veil.ahead) draw(renderer,true);
    if (on) {
      draw(renderer);
      u.transparencyDWFalse.value=target.texture;u.transparencyDWTrue.value=none;u.transparencyDWTrueDepth.value=nowhere;
    }
    u.transparencyAware.value=on;
    return render.call(ao,renderer,...rest);
  };
  const veil={
    warmed:false,
    /** Draw it once though there is no cloud: view.js, while a place loads. The driver finishes a program as it first draws. */
    ahead:false,
    /** Links what a first cloud would need, before play. */
    warm(renderer) {
      this.warmed=true;
      const was=renderer.getRenderTarget();
      fit(ao.width,ao.height);
      renderer.setRenderTarget(target);
      const all=[copy,...veils].map(m=>renderer.compileAsync(m,camera));
      renderer.setRenderTarget(was);
      return Promise.all(all);
    },
  };
  return veil;
}
