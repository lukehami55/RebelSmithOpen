// Every shader is made and used once while the place is still out of sight. Linking a program is not enough: the driver
// finishes it when it first draws, and a kind met for the first time in flight stopped the picture for half a second.
import * as THREE from 'three';

/** Stand-ins for what a place may lack: one speck for each material a tile can carry. */
export function addSpecks(scene,list) {
  // A colour of four numbers makes another shader than one of three.
  const [rgb,rgba]=[3,4].map(colours=>{
    const geometry=new THREE.BufferGeometry(),set=(name,size)=>geometry.setAttribute(name,new THREE.BufferAttribute(new Float32Array(3*size),size));
    set('position',3);set('normal',3);set('uv',2);set('color',colours);
    geometry.setIndex([0,1,2]);
    geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
    return geometry;
  });
  const group=new THREE.Group();
  group.name='specks';
  for (const {material,cast=true,rgba:four=false} of list) {
    const mesh=new THREE.Mesh(four?rgba:rgb,material);
    Object.assign(mesh,{castShadow:cast,receiveShadow:true,frustumCulled:false,matrixAutoUpdate:false});
    group.add(mesh);
  }
  group.visible=false; // compiled with the rest of the scene, drawn only by drawOnce
  scene.add(group);
  return group;
}

/** How an object's numbers lie in memory: a driver makes a program ready for that too (Metal and Direct3D 12: bytes and floats are two). */
export function layoutOf(g,names=null) {
  let s='';
  for (const k of Object.keys(g.attributes).sort()) {
    const a=g.attributes[k];
    if (!names || k in names) s+=k+(a.array ?? a.data?.array)?.constructor.name+a.itemSize+(a.normalized?'n':'')+(a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer?'i':'')+(a.isInterleavedBufferAttribute?a.data.stride+'/'+a.offset:'')+',';
  }
  return s;
}
/** One triangle of no size with such numbers: [{name,size,normalized,type}]. */
export function speck(layout) {
  const g=new THREE.BufferGeometry();
  for (const {name,size,normalized,type} of layout) g.setAttribute(name,new THREE.BufferAttribute(new type(3*size),size,normalized));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
  return g;
}
const same=(o,look,uses)=>[[o.material].flat().map(look).join(),o.castShadow,o.receiveShadow,o.isInstancedMesh,Boolean(o.instanceColor),o.isSkinnedMesh,o.isBatchedMesh,o.customDepthMaterial?.uuid,o.geometry.attributes.color?.itemSize,o.geometry.isInstancedBufferGeometry,layoutOf(o.geometry,uses([o.material].flat()[0]))].join('|');
function standIn(o) {
  let m;
  if (o.isSkinnedMesh) {m=new THREE.SkinnedMesh(o.geometry,o.material);m.bind(o.skeleton,o.bindMatrix);}
  else if (o.isInstancedMesh) {
    m=new THREE.InstancedMesh(o.geometry,o.material,0);
    m.instanceMatrix=o.instanceMatrix;m.instanceColor=o.instanceColor;m.count=1;
  } else if (o.isBatchedMesh) { // another program than a plain mesh's: one triangle of it, whoever's
    m=new THREE.Mesh(o.geometry,o.material);
    Object.assign(m,{isBatchedMesh:true,_colorsTexture:null,_multiDrawStarts:new Int32Array(1),_multiDrawCounts:new Int32Array([3]),_multiDrawCount:1});
  } else if (o.isMesh) m=new THREE.Mesh(o.geometry,o.material);
  else if (o.isLineSegments) m=new THREE.LineSegments(o.geometry,o.material);
  else if (o.isPoints) m=new THREE.Points(o.geometry,o.material);
  else return null;
  Object.assign(m,{castShadow:o.castShadow,receiveShadow:o.receiveShadow,customDepthMaterial:o.customDepthMaterial,frustumCulled:false,matrixAutoUpdate:false,renderOrder:o.renderOrder});
  return m;
}

const known=new WeakMap(); // the kinds met -> the objects looked at for them
/** weigh() for drawOnce: what a driver has to do at a first draw goes by how long the program is, a hundred thousand letters being one; far more
 *  where the program is known for it (userData.slowLink). As much for one that has been drawn, where its numbers lie otherwise or it is blended
 *  otherwise: to Metal that is another. Next to nothing where all of that has been drawn and only the object is of another kind: such counted in
 *  full, and what one of weight costs was learned far too low. A shape that has not been drawn goes to the card with it: two megabytes are one
 *  too; so does its shade. ours: the still town's, drawn from a shelf as well, whose numbers lie in a way of their own. */
const blended=m=>m.transparent || m.blending!==THREE.NormalBlending?[m.blending,m.blendSrc,m.blendDst,m.blendEquation].join():'';
export function createWeights(programOf,lengthOf,taken=new WeakSet()) {
  const lengths=new WeakMap(),drawn=new WeakMap();
  const weigh=(o,take=false,ours=false)=>{
    const g=o.geometry;
    let sum=o.castShadow?.2:.1,slow=0;
    if (take) {if (g) taken.add(g);} else if (g && !taken.has(g)) for (const k in g.attributes) sum+=((g.attributes[k].array ?? g.attributes[k].data?.array)?.byteLength ?? 0)/2e6;
    for (const m of [o.material].flat()) {
      const p=programOf(m);
      if (!p) {sum+=1;continue;}
      const had=drawn.get(p) ?? drawn.set(p,new Set()).get(p),way=[blended(m),Boolean(m.alphaToCoverage),ours,g?layoutOf(g,p.isReady?.()?p.getAttributes():null):''].join('|');
      if (take) {had.add(way);continue;}
      if (had.has(way)) continue;
      if (!lengths.has(p)) lengths.set(p,lengthOf(p));
      const own=lengths.get(p)/1e5*(ours?2:1);
      sum+=own;if (m.userData.slowLink) slow+=3*own;
    }
    // (A turn is measured by the plain length: the first draw of a long one may well cost no more than that says, and the price sank by it.)
    weigh.plain=sum;
    return sum+slow;
  };
  return weigh;
}
/** How long a program is, by its picture part, for createWeights. (Kept on the page's side: no question to the card.) */
export const lettersOf=renderer=>p=>{const gl=renderer.getContext();return gl.getShaderSource(p.fragmentShader)?.length ?? 1e5;};
/** Draws one of everything the scene holds, seen or not, along with whatever render() draws. Nobody may be looking.
 *  met, most: only that many of the kinds that are not in met yet, and nothing else of the scene but its lights: all kinds in one frame kept
 *  the card busy for one to three seconds, and the loading picture stood. Returns how many it drew; 0: every kind has been, nothing was drawn.
 *  Then what waits for a program the driver is still linking is passed over, to be met another time: drawn now, the page would wait for it.
 *  programOf(material): its program, if it has one: what the driver makes ready is a program and how it is set, whoever's material it is
 *  (each tile has its own ground).
 *  weigh(object): how much of `most` it takes, 1 if nobody says; one is always drawn, however heavy. weigh.last: what all that was drawn weighs.
 *  ready(object): may it be drawn already? What may not is passed over too.
 *  together: the still town's (render/together.js); what is drawn by it is drawn once from a shelf as well. */
export function drawOnce(scene,render,met=null,most=Infinity,programOf=null,together=null,ready=null,weigh=null) {
  const uses=m=>{const p=programOf?.(m);return p?.isReady?.()?p.getAttributes():null;};
  const look=m=>{const p=programOf?.(m);return p==null?m.uuid+m.blending:[p.id,m.side,m.blending,m.transparent,m.depthWrite,m.depthTest,m.polygonOffset,m.shadowSide,m.alphaTest>0,m.alphaToCoverage,Boolean(m.map),Boolean(m.alphaMap)].join('/');};
  let sum=0,plainly=0;
  const seen=met ?? new Set(),over=known.get(seen) ?? known.set(seen,new WeakMap()).get(seen),group=new THREE.Group(),counts=[],list=[],lit=new Set();
  scene.traverse(o=>{
    if (met && o.isLight) {let top=o;while (top.parent && top.parent!==scene) top=top.parent;lit.add(top);}
    if (sum>=most) return;
    if (!o.material || !o.geometry?.attributes?.position) return;
    // Three thousand objects were read for every few that were drawn: what was met is known by what it is made of.
    const {material}=o,ours=Boolean(together?.members.has(o.geometry)),plain=!Array.isArray(material),p=plain?programOf?.(material):null,was=plain?over.get(o):null;
    if (was && was[0]===material && was[1]===o.geometry && was[2]===o.instanceColor && was[3]===p && was[4]===material.blending && was[5]===o.castShadow && was[6]===ours) return;
    if (most<Infinity && [material].flat().some(m=>programOf?.(m)?.isReady?.()===false)) return;
    if (ready && !ready(o)) return;
    const key=same(o,look,uses)+ours;
    const passed=()=>{if (plain) over.set(o,[material,o.geometry,o.instanceColor,p,material.blending,o.castShadow,ours]);};
    if (seen.has(key)) {passed();return;}
    const weight=weigh?weigh(o,false,ours):1;
    if (list.length && sum+weight>most) return; // in a turn of its own
    sum+=weight;plainly+=weigh?.plain ?? weight;
    seen.add(key);passed();weigh?.(o,true,ours);
    const m=standIn(o);
    if (m) list.push(m);
    if (m && ours) m.onAfterRender=(r,s,c,g,material)=>together.shelved(g,material);
    if (m && together) m.onAfterShadow=(r,o,c,s,g,material)=>together.shelvedShade(ours?g:null,material);
    const g=o.geometry;
    if (m && g.isInstancedBufferGeometry && g.instanceCount===0) {counts.push(g);g.instanceCount=1;}
  });
  if (weigh) weigh.last=plainly;
  if (met && !list.length) return 0;
  // Shadows share one material, whose program is chosen anew only where an instanced caster follows a plain one or the
  // other way about: taken in turn, every kind gets its own.
  const many=list.filter(m=>m.isInstancedMesh),one=list.filter(m=>!m.isInstancedMesh),casts=l=>l.filter(m=>m.castShadow);
  for (let k=0,a=casts(many),b=casts(one);k<Math.max(a.length,b.length);k++) for (const l of [a,b]) if (l.length) group.add(k<l.length?l[k]:standIn(l[k%l.length]));
  for (const m of list) if (!m.parent) group.add(m);
  const hidden=met?scene.children.filter(c=>c.visible && !lit.has(c)):[];
  for (const c of hidden) c.visible=false;
  scene.add(group);
  try {render();} finally {
    scene.remove(group);
    for (const c of hidden) c.visible=true;
    for (const g of counts) g.instanceCount=0;
    for (const m of group.children) if (m.isInstancedMesh) m.instanceMatrix=m.instanceColor=null;
  }
  return list.length;
}
