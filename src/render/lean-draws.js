// The draws three is asked for one by one (pools, cars, trees, people, a body's parts), without the work that changes nothing.
//  - A pool with nothing to show just now, or a caster only the shadow maps see, is still a mesh to three: it sets the program, the
//    lights and the buffers for it and then draws no copies. Those end here.
//  - What follows a draw of the same material under the same eye needs nothing set but its own buffers and, if it stands elsewhere,
//    its matrices. What follows a draw of its kin (render/kin.js) needs besides those what is its own. three looks through forty reasons why it might, sends the shadow maps again and compares every attribute.
import * as THREE from 'three';
import {byKin} from './kin.js';

const ON=typeof location==='undefined' || new URLSearchParams(location.search).get('lean')!=='0'; // (perf audit) ?lean=0: all of it by three

/** Wraps renderer.renderBufferDirect. renderer.lean: {on, empty, quick, full: counts; direct, away: for render/together.js}. */
export function leanDraws(renderer) {
  if (renderer.lean) return renderer.lean;
  const direct=renderer.renderBufferDirect,gl=renderer.getContext(),{properties,info}=renderer,state=renderer.lean={on:ON,empty:0,quick:0,full:0,direct:full,away:()=>{away=true;},forget:letGo};
  // The vertex arrays three made for an object (a pool) or a geometry, by program, and what they were made of.
  const kept=new WeakMap();
  // worn: whose own uniforms the program holds, where kin of the material three set for it was drawn since.
  const last={frame:-1,camera:null,scene:null,material:null,version:0,side:0,receives:false,program:null,alphas:0,instanced:false,tinted:false,worn:null};
  const world=new THREE.Matrix4();
  let bound=null,boundOf=null,boundTo=null,away=false; // the arrays three believes are bound, their geometry and object; are others bound?

  const watched=new WeakSet(),forget=e=>{const o=e.target;kept.delete(o);o.removeEventListener('dispose',forget);if (o===boundTo) bound=boundOf=boundTo=null;};
  // Arrays go with their geometry, and none are bound then.
  const gone=e=>{const g=e.target;watched.delete(g);g.removeEventListener('dispose',gone);kept.delete(g);if (g===boundOf) bound=boundOf=boundTo=null;};
  function keep(object,geometry,program) {
    const owner=object.isInstancedMesh?object:geometry;
    let rec=kept.get(owner);
    if (!rec) {
      kept.set(owner,rec={geometry,index:null,names:[],buffers:[],matrix:null,colour:null,arrays:[]});
      if (owner!==geometry) owner.addEventListener('dispose',forget);
    }
    if (!same(rec,object,geometry)) {
      Object.assign(rec,{geometry,index:geometry.index,names:Object.keys(geometry.attributes),matrix:object.instanceMatrix ?? null,colour:object.instanceColor ?? null});
      rec.buffers=rec.names.map(n=>geometry.attributes[n]);
      rec.arrays.length=0;
    }
    rec.version=geometry.index.version;
    if (!rec.arrays.includes(program)) rec.arrays.push(program,bound);
  }
  function same(rec,object,geometry) {
    if (rec.geometry!==geometry || rec.index!==geometry.index || rec.matrix!==(object.instanceMatrix ?? null) || rec.colour!==(object.instanceColor ?? null)) return false;
    const {names,buffers}=rec;
    for (let i=0;i<names.length;i++) if (geometry.attributes[names[i]]!==buffers[i]) return false;
    return true;
  }
  /** Does this draw differ from the one before it in nothing but its buffers, its place and which faces are drawn? */
  function follows(camera,scene,geometry,material,object) {
    return (material===last.material?material.version===last.version:cousins(material)) && camera===last.camera && scene===last.scene && info.render.frame===last.frame && (scene===null || object.receiveShadow===last.receives) &&
      Boolean(object.isInstancedMesh)===last.instanced && Boolean(object.instanceColor)===last.tinted && (geometry.attributes.color?.itemSize ?? 0)===last.alphas && !material.uniformsNeedUpdate;
  }
  /** Is it kin of what three set, and known to three as it stands? */
  function cousins(material) {
    const k=material.kin;
    if (!k || k.family!==last.material?.kin?.family) return false;
    const p=properties.get(material);
    return p.currentProgram===last.program && p.__version===material.version;
  }
  /** Puts on what is one of the family's own. False: a picture of it is not on the card as it is. */
  function wear(material) {
    const k=material.kin ?? null;
    if (last.worn===k) return true;
    const {map}=last.program.getUniforms(),{own}=k;
    for (const name in own) {const t=own[name].value,u=map[name];if (u && t?.isTexture) {const p=properties.get(t);if (u.cache[0]===undefined || !p.__webglTexture || p.__version!==t.version) return false;}}
    for (const name in own) {
      const {value}=own[name],u=map[name];
      if (!u) continue;
      if (value?.isTexture) renderer.state.bindTexture(gl.TEXTURE_2D,properties.get(value).__webglTexture,gl.TEXTURE0+u.cache[0]);
      else u.setValue(gl,value);
    }
    last.worn=k;
    return true;
  }
  const plain=(geometry,material,object)=>object.isMesh && Boolean(geometry.index?.array) && !object.isSkinnedMesh && !object.isBatchedMesh && !object.morphTexture && !material.wireframe && !material.uniformsGroups &&
    !geometry.morphAttributes.position && !geometry.morphAttributes.normal && !geometry.morphAttributes.color;

  renderer.renderBufferDirect=(camera,scene,geometry,material,object,group)=>{
    if (state.on && (object.isInstancedMesh?object.count===0:geometry.instanceCount===0)) {state.empty++;return;}
    if (state.on && plain(geometry,material,object) && follows(camera,scene,geometry,material,object)) {
      const rec=kept.get(object.isInstancedMesh?object:geometry);
      if (rec && rec.version===geometry.index.version && same(rec,object,geometry)) {
        const {arrays}=rec;
        let k=0;
        while (k<arrays.length && arrays[k]!==last.program) k+=2;
        if (k<arrays.length && wear(material) && place(object)) {
          // All plain casters share one depth material, turned to the side of each before its draw.
          if (material.side!==last.side) {last.side=material.side;renderer.state.setMaterial(material,world.determinantAffine()<0);}
          draw(geometry,object,group,arrays[k+1]);
          return;
        }
      }
    }
    full(camera,scene,geometry,material,object,group);
  };
  /** Someone uses the card past three: the next draw is set up in full. Its material must be as three left it before that. */
  function letGo() {if (last.material?.kin && last.frame===info.render.frame) wear(last.material);last.material=null;}
  /** By three. Returns the arrays it bound. */
  function full(camera,scene,geometry,material,object,group) {
    if (away) {gl.bindVertexArray(bound);away=false;}
    // three takes its material to be as it left it.
    if (last.material?.kin && last.frame===info.render.frame) wear(last.material);
    direct(camera,scene,geometry,material,object,group);
    state.full++;
    // Asked of the page's own record of the context, not of the card.
    bound=gl.getParameter(gl.VERTEX_ARRAY_BINDING);boundOf=geometry;boundTo=object;
    if (!watched.has(geometry)) {watched.add(geometry);geometry.addEventListener('dispose',gone);}
    last.worn=material.kin ?? null;
    if (!plain(geometry,material,object)) {last.material=null;return bound;}
    const program=properties.get(material).currentProgram;
    Object.assign(last,{frame:info.render.frame,camera,scene,material,version:material.version,side:material.side,receives:object.receiveShadow,program,alphas:geometry.attributes.color?.itemSize ?? 0,
      instanced:Boolean(object.isInstancedMesh),tinted:Boolean(object.instanceColor)});
    world.copy(object.matrixWorld);
    keep(object,geometry,program);
    return bound;
  }
  /** The matrices, where it stands elsewhere than the last. False: turned inside out, which three must set. */
  function place(object) {
    if (world.equals(object.matrixWorld)) return true;
    if ((object.matrixWorld.determinantAffine()<0)!==(world.determinantAffine()<0)) return false;
    const u=last.program.getUniforms();
    u.setValue(gl,'modelViewMatrix',object.modelViewMatrix);u.setValue(gl,'normalMatrix',object.normalMatrix);u.setValue(gl,'modelMatrix',object.matrixWorld);
    world.copy(object.matrixWorld);
    return true;
  }
  function draw(geometry,object,group,arrays) {
    const {index,drawRange:r}=geometry;
    let a=Math.max(0,r.start),b=r.start+r.count;
    if (group) {a=Math.max(a,group.start);b=Math.min(b,group.start+group.count);}
    b=Math.min(b,index.count);
    if (!(b>a)) return;
    gl.bindVertexArray(arrays);away=true;state.quick++;
    const {array}=index,size=array.BYTES_PER_ELEMENT,type=size===4?gl.UNSIGNED_INT:size===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE;
    const copies=object.isInstancedMesh?object.count:geometry.isInstancedBufferGeometry?Math.min(geometry.instanceCount,geometry._maxInstanceCount ?? Infinity):1;
    if (object.isInstancedMesh || geometry.isInstancedBufferGeometry) gl.drawElementsInstanced(gl.TRIANGLES,b-a,type,a*size,copies);
    else gl.drawElements(gl.TRIANGLES,b-a,type,a*size);
    info.update(b-a,gl.TRIANGLES,copies);
  }
  renderer.setOpaqueSort?.(byKin);
  return state;
}
