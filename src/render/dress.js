// A draw whose material differs from the one before it but whose program was already set up under the same eye this frame.
//
// For every change of material three sends the program all it holds again: the lights and their shadow matrices one number at a time,
// the fog, the sky, some forty fields of the material. That is most of what a draw costs, and of the programs in a picture each serves
// three or four materials. Here a program that three has set up this frame gets only what the material itself holds: its own uniforms
// (as three left them when it last drew that material, or live where the game keeps them), its textures and its state for the card.
// Whatever cannot be shown to be the same (a field changed since, a texture not sent yet, another eye) goes through three.
import * as THREE from 'three';

// What the frame gives, not the material.
const LIGHTS=new Set([...Object.keys(THREE.UniformsLib.lights),'directionalShadowMap','spotShadowMap','pointShadowMap','sunShadowMap']),FOG=new Set(Object.keys(THREE.UniformsLib.fog)),SKY=new Set(['envMap','envMapRotation','envMapIntensity']);
const shared=(m,name)=>m.isShaderMaterial?m.lights===true && LIGHTS.has(name) || m.fog===true && FOG.has(name):LIGHTS.has(name) || FOG.has(name) || SKY.has(name);
/** Which kind of texture a sampler reads: 2D, 3D, a cube or a stack; null: not a sampler. */
const kindOf=t=>t===0x8b5e || t===0x8d66 || t===0x8dca || t===0x8dd2 || t===0x8b62?'2D':t===0x8b5f || t===0x8dcb || t===0x8dd3?'3D':t===0x8b60 || t===0x8dcc || t===0x8dd4 || t===0x8dc5?'CUBE_MAP':t===0x8dc1 || t===0x8dcf || t===0x8dd7 || t===0x8dc4?'2D_ARRAY':null;
const samples=u=>u.seq?u.seq.some(samples):Boolean(kindOf(u.type));
/** Fields every material has set the card's state or pick the program (a new version then), but for these two. */
const COMMON=new Set(Object.keys(new THREE.Material()));COMMON.delete('opacity');COMMON.delete('alphaTest');

export class Dresser {
  constructor(renderer) {
    this.renderer=renderer;
    this.gl=renderer.getContext();
    this.looks=new WeakMap();    // material -> what it alone holds
    this.programs=new WeakMap(); // program -> where three last set it up, and the frame's textures in it
  }
  bound(kind,slot) {
    const {gl,renderer}=this;
    renderer.state.activeTexture(gl.TEXTURE0+slot);
    return gl.getParameter(gl['TEXTURE_BINDING_'+kind]);
  }
  /** After three drew `object` with it. */
  learn(camera,scene,geometry,material,object,program) {
    const {renderer}=this,p=renderer.properties.get(material),{frame}=renderer.info.render;
    let l=this.looks.get(material);
    if (!l || l.program!==program || l.version!==material.version || l.spoilt || this.changed(l)) this.looks.set(material,l=this.study(material,program,p));
    l.instanced=Boolean(object.isInstancedMesh);l.tinted=Boolean(object.instanceColor);l.alphas=geometry.attributes.color?.itemSize ?? 0;l.tangents=Boolean(geometry.attributes.tangent);
    if (!l.fit) return;
    let s=this.programs.get(program);
    if (!s) this.programs.set(program,s={frame:-1,camera:null,scene:null,textures:[]});
    if (s.frame===frame && s.camera===camera && s.scene===scene) return;
    s.frame=frame;s.camera=camera;s.scene=scene;s.textures.length=0;
    for (const u of l.frames) for (const slot of u.cache) s.textures.push(slot,kindOf(u.type),this.bound(kindOf(u.type),slot));
  }
  study(material,program,p) {
    const l={material,program,version:material.version,fit:false,spoilt:false,uniforms:p.uniforms,values:[],pictures:[],frames:[],on:[],keys:[],was:[],instanced:false,tinted:false,alphas:0,tangents:false};
    if (!p.uniformsList || material.envMap || material.transmission>0 || material.clippingPlanes || material.uniformsGroups || p.lightProbeGrid) return l;
    const keep=(o,k)=>{l.on.push(o);l.keys.push(k);l.was.push(o[k]);};
    for (const k of Object.keys(material)) {
      const v=material[k];
      if (COMMON.has(k) || typeof v==='function') continue;
      keep(material,k);
      if (v?.isColor) {keep(v,'r');keep(v,'g');keep(v,'b');}
      else if (v?.isVector2) {keep(v,'x');keep(v,'y');}
      else if (v?.isTexture) for (const [o,q] of v.matrixAutoUpdate?[[v.offset,'x'],[v.offset,'y'],[v.repeat,'x'],[v.repeat,'y'],[v.center,'x'],[v.center,'y'],[v,'rotation']]:[0,1,3,4,6,7].map(i=>[v.matrix.elements,i])) keep(o,q);
    }
    if (material.bumpMap || material.normalMap || material.clearcoatNormalMap) keep(material,'side');
    const own=new Set();
    for (const u of p.uniformsList) {
      if (shared(material,u.id)) continue;
      own.add(u);
      const kind=u.seq?null:kindOf(u.type);
      if (!kind) {if (samples(u)) return l;l.values.push(u);continue;}
      if (u.size) return l; // an array of textures
      const slot=u.cache[0];
      l.pictures.push({u,kind,slot,none:p.uniforms[u.id].value?null:this.bound(kind,slot)});
    }
    for (const u of program.getUniforms().seq) if (!own.has(u) && samples(u)) {if (u.seq) return l;l.frames.push(u);}
    l.fit=true;
    return l;
  }
  changed({on,keys,was}) {
    for (let i=0;i<on.length;i++) if (on[i][keys[i]]!==was[i]) return true;
    return false;
  }
  /** Sets all but the buffers for a draw. Null: three must. */
  dress(camera,scene,geometry,material,object) {
    const {renderer,gl}=this,l=this.looks.get(material),{properties,state,info}=renderer;
    if (!l || !l.fit || l.spoilt || l.version!==material.version || l.instanced!==Boolean(object.isInstancedMesh) || l.tinted!==Boolean(object.instanceColor) || l.alphas!==(geometry.attributes.color?.itemSize ?? 0) ||
      l.tangents!==Boolean(geometry.attributes.tangent) || material.uniformsNeedUpdate) return null;
    const {program,uniforms,pictures,values}=l,s=this.programs.get(program);
    if (s.frame!==info.render.frame || s.camera!==camera || s.scene!==scene || properties.get(material).currentProgram!==program) return null;
    if (this.changed(l)) {l.spoilt=true;return null;}
    for (let i=0;i<pictures.length;i++) {
      const {u,slot,none}=pictures[i],t=uniforms[u.id].value;
      if (u.cache[0]!==slot || !t && !none) {l.spoilt=true;return null;}
      if (!t) continue;
      const p=properties.get(t);
      if (!p.__webglTexture || t.isVideoTexture || t.isExternalTexture || !t.isRenderTargetTexture && t.version>0 && p.__version!==t.version) return null;
    }
    state.useProgram(program.program);
    state.setMaterial(material,object.matrixWorld.determinantAffine()<0);
    const {textures}=s;
    for (let i=0;i<textures.length;i+=3) state.bindTexture(gl['TEXTURE_'+textures[i+1]],textures[i+2],gl.TEXTURE0+textures[i]);
    for (let i=0;i<pictures.length;i++) {
      const {u,kind,slot,none}=pictures[i],t=uniforms[u.id].value;
      state.bindTexture(gl['TEXTURE_'+kind],t?properties.get(t).__webglTexture:none,gl.TEXTURE0+slot);
    }
    for (let i=0;i<values.length;i++) {const u=values[i],v=uniforms[u.id];if (v.needsUpdate!==false) u.setValue(gl,v.value);}
    const {map}=program.getUniforms();
    map.receiveShadow?.setValue(gl,object.receiveShadow);
    map.modelViewMatrix?.setValue(gl,object.modelViewMatrix);map.normalMatrix?.setValue(gl,object.normalMatrix);map.modelMatrix?.setValue(gl,object.matrixWorld);
    return program;
  }
}
