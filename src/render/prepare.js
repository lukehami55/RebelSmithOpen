// What a tile brings is linked when the tile arrives (out of sight, seconds before it is shown), not when it is first drawn: a
// program built at its first draw stopped the picture for half a second to two (a bridge's steel, a rail bed, a deck).
// The links run on the driver's threads (KHR_parallel_shader_compile); nothing here waits for one. A caster's shadow pass is
// linked with it, as three's shadow map will draw it; and a program's first question (its uniforms), which waits for every frame
// the card still has to draw, is asked at the start of a frame once a fence says the card has caught up (then it costs nothing).
// Whoever is about to show something asks prepared() first: a draw that met a program before its first question asked it then and there.
import * as THREE from 'three';
import {checkLink} from './shader-check.js';

const done=new Set(),shaded=new Set(),queue=[],early=[],slow=[],met=new WeakMap(),unread=[];
// What prepared() goes by: the objects still in line, what each draws with, and the programs those looks are waiting for.
const inLine=new Set(),looksOf=new WeakMap(),waits=new Map();
const known=new WeakSet(); // programs that have been asked or are in line to be, whoever made them
const LATE=1000; // ms a linked program waits for an idle card; then it is asked all the same, one a frame
// Met again when what decides its program changes (a pool's colours or geometry often come after the pool).
const same=o=>{const w=met.get(o);return w && w[0]===o.material && w[1]===o.geometry && w[2]===o.instanceColor;},meet=o=>met.set(o,[o.material,o.geometry,o.instanceColor]);
let link=null,looked=0,counted=-1,fence=null,target=null,linking=null,rest=0;
const stats={queued:0,compiled:0,skipped:0,shadows:0,asked:0,ms:0,askMs:0,hard:0}; // hard: programs the driver worked on for long (HARD): it is making them, not fetching them from an earlier visit
const HARD=600,begunAt=new WeakMap();
// (perf audit) ?read=0: first questions asked in the frame that first draws, as before; ?shade=0: shadow passes not linked here.
const flag=k=>typeof location==='undefined' || new URLSearchParams(location.search).get(k)!=='0',READ=flag('read'),SHADE=flag('shade');

/** What decides a program besides the material's own key: how the object draws (instancing, colours, skinning, its attributes). */
function signature(o,m) {
  const g=o.geometry,a=Object.keys(g.attributes).sort().map(k=>k+g.attributes[k].itemSize+(g.attributes[k].normalized?'n':'')).join();
  return [m.type,m.customProgramCacheKey?.(),JSON.stringify(m.defines ?? {}),m.side,m.transparent,m.vertexColors,m.alphaTest>0,m.alphaToCoverage,m.forceSinglePass,m.flatShading,Boolean(m.map),Boolean(m.normalMap),
    o.isInstancedMesh,Boolean(o.instanceColor),o.isSkinnedMesh,o.isBatchedMesh,Boolean(o.morphTargetInfluences),o.receiveShadow,a].join('|');
}

// --- shadow passes: three's WebGLShadowMap getDepthMaterial (PCF), the same state on the same kind of material ------------------
const SIDE={[THREE.FrontSide]:THREE.BackSide,[THREE.BackSide]:THREE.FrontSide,[THREE.DoubleSide]:THREE.DoubleSide},plain=new THREE.MeshDepthMaterial();
const unique=m=>m.displacementMap && m.displacementScale!==0 || m.alphaMap && m.alphaTest>0 || m.map && m.alphaTest>0 || m.alphaToCoverage===true;
const FIELDS=['side','alphaMap','alphaTest','map','displacementMap','displacementScale','displacementBias'];
const variants=new Map(); // material -> its own depth material, kept (disposed, its program could go before anything else used it)
function shadeKey(o,m) {
  const d=o.customDepthMaterial;
  return [d?d.uuid+'|'+(d.customProgramCacheKey?.() ?? ''):unique(m)?'own':'plain',m.shadowSide ?? SIDE[m.side],m.alphaToCoverage?.5>0:m.alphaTest>0,Boolean(m.map) && (m.alphaTest>0 || m.alphaToCoverage),Boolean(m.alphaMap),
    Boolean(m.displacementMap),o.isInstancedMesh,Boolean(o.instanceColor),o.isSkinnedMesh,o.isBatchedMesh,Boolean(o.morphTargetInfluences)].join('|');
}
function shadeAll(list) {
  const {view,scene,camera}=link,r=view.renderer,was=r.getRenderTarget(),fog=scene.fog;
  target??=new THREE.WebGLRenderTarget(1,1);
  r.setRenderTarget(target);scene.fog=null;
  try {
    for (const [o,m] of list) {
      const d=o.customDepthMaterial ?? (unique(m)?variants.get(m) ?? variants.set(m,new THREE.MeshDepthMaterial()).get(m):plain);
      const keep=FIELDS.map(k=>d[k]);
      Object.assign(d,{side:m.shadowSide ?? SIDE[m.side],alphaMap:m.alphaMap,alphaTest:m.alphaToCoverage?.5:m.alphaTest,map:m.map,displacementMap:m.displacementMap,
        displacementScale:m.displacementScale,displacementBias:m.displacementBias});
      // A copy, not Object.create(o): a scene object made a prototype gets an engine shape of its own and slows every walk of the scene.
      const copy=Object.assign(Object.create(Object.getPrototypeOf(o)),o,{material:d});
      try {r.compile({traverse(f) {f(copy);},traverseVisible() {}},camera,scene);} finally {FIELDS.forEach((k,i)=>{d[k]=keep[i];});}
      stats.shadows++;
      shades.set(shadeKey(o,m),r.properties?.get(d).currentProgram);
    }
  } finally {r.setRenderTarget(was);scene.fog=fog;}
}

/** Its first questions, and whether it linked at all. */
function question(p) {p.getUniforms();p.getAttributes();stats.asked++;checkLink(link.view.renderer.getContext(),p);}
// --- first questions ---------------------------------------------------------------------------------------------------------
// The fence is set after the frame's last drawing (the scene's onAfterRender) and looked at before the next frame's first.
function ask(now) {
  if (!unread.length || !fence) return;
  const gl=link.view.renderer.getContext(),idle=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;
  gl.deleteSync(fence);fence=null;
  const t0=performance.now(),left=[];
  // A card that is never idle at the start of a frame would never be asked.
  let late=!idle;
  for (const [p,at] of unread.splice(0)) {
    if (!p.program) continue;
    if (idle && performance.now()-t0<2 || late && now-at>LATE) if (p.isReady()) {question(p);late=false;continue;}
    left.push([p,at]);
  }
  unread.push(...left);
  stats.askMs+=performance.now()-t0;
}

/** Programs made elsewhere (a weapon's, the lamp map's) or left over from loading: linked, but nobody has asked them yet. */
function newcomers(now) {
  const {programs}=link.view.renderer.info;
  if (!READ || programs.length===counted) return;
  counted=programs.length;
  for (const p of programs) if (!known.has(p)) {known.add(p);unread.push([p,now]);}
}

/** Once the world is shown: view (createView's), its scene and camera; calm(): may the slow lane go on now (main.js: not moving fast, nothing waiting to go in). */
export function prepareWith(view,scene,camera,calm=null) {
  if (link?.scene===scene) {link.camera=camera;return;}
  link={view,scene,camera,calm};view.asks=false;
  const gl=view.renderer.getContext(),after=scene.onAfterRender;
  scene.onAfterRender=function(...a) {
    after.apply(this,a);
    if (!unread.length) return;
    if (fence) gl.deleteSync(fence);
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  };
}
/** Into line. While a place is loading, those whose material says its program takes the driver long (userData.slowLink) go before all others. */
const line=o=>{madeOf.delete(o);(!playing && [o.material].flat().some(m=>m?.userData.slowLink)?early:queue).push(o);};
/** Objects about to be drawn for the first time (a tile's meshes as it is installed; a group's are looked through).
 *  later: what may be needed some time (destruction's looks): a slow lane, one program at a time, resting half as long as each took. */
export function prepare(objects,fresh=true,later=false) {
  for (const root of objects) root.traverse?.(o=>{
    if ((!fresh || !same(o)) && (o.isMesh || o.isPoints || o.isLine) && o.geometry?.attributes?.position) {meet(o);if (later) slow.push(o); else {line(o);inLine.add(o);}stats.queued++;}
  });
}
/** Would these be drawn with nothing left to wait for? Every program linked and asked its first question, every picture their materials
 *  fetch for themselves (material.needs) on the card. What was never handed to prepare() counts as not ready; close detail (packet.fade)
 *  does not count until it has been. */
export function prepared(objects) {
  if (!link) return true;
  let ready=true;
  for (const o of objects) {
    for (const m of [o.material].flat()) if (m?.needs && !m.needs(link.view.renderer)) ready=false;
    const looks=looksOf.get(o);
    if (inLine.has(o)) ready=false;
    else if (!looks) {if (!o.userData.packet?.fade) ready=false;}
    else for (const k of looks) {
      const list=waits.get(k);
      if (!list) continue;
      if (list.some(p=>p.program && unread.some(u=>u[0]===p))) ready=false; else waits.delete(k);
    }
  }
  return ready;
}
/** The slow lane at once (a weapon is out). */
prepare.hurry=()=>{queue.push(...slow.splice(0));};
/** Anything else made since (a boat's hull, a new kind's pool) is often made before it is shown: looked for once a second. */
function look(now) {
  if (now-looked<=1000) return;
  looked=now;
  const t=performance.now(),found=[];
  link.scene.traverse(o=>{if (!same(o) && (o.isMesh || o.isPoints || o.isLine)) {found.push(o);meet(o);}});
  found.forEach(line);
  stats.ms+=performance.now()-t;
}
let flying=[],lone=[],playing=false; // lone: the long ones, which take nobody's turn
const unlinked=new Set(); // what draws with those
const madeOf=new WeakMap(),looks=new Map(),shades=new Map(); // object -> the programs it draws with; the same by look, by shadow look
/**
 * Each frame while a place is loading and nothing is drawn of it: its programs are linked `most` at a time, from the start on. All at
 * once (compileAsync of the scene) they kept every core for seven seconds, in which the tile workers all but stood still. Shadow
 * passes too, and each program's first question is asked as soon as it is linked, not in the first picture. ms: script time at most.
 * What takes long (line, above) is begun at once and beside the others: begun in its turn, it was all that loading waited for at the end.
 * Returns how many are still being linked, those too.
 */
export function prepareLoading(most,ms=5,now=performance.now()) {
  if (!link) return 0;
  playing=false;
  look(now);
  const {view,camera,scene}=link,programs=view.renderer.info.programs,t0=performance.now(),casts=[];
  const open=p=>{
    if (!p.program) return false;
    if (!begunAt.has(p)) begunAt.set(p,now);
    if (!p.isReady()) return true;
    if (now-begunAt.get(p)>HARD) stats.hard++;
    question(p);known.add(p);
    return false;
  };
  flying=flying.filter(open);lone=lone.filter(open);
  if (!lone.length) unlinked.clear();
  // Those made elsewhere (with the page: the light fields' own) are asked as well, once there is nothing else to wait for.
  if (!flying.length) for (const p of programs) if (!known.has(p) && !lone.includes(p)) {known.add(p);flying.push(p);}
  const made=(n,to=flying)=>{if (programs.length>n) to.push(...programs.slice(n));},time=()=>performance.now()-t0<ms,room=()=>flying.length<most && time();
  // Unlike in play every material is made ready itself, not one of each kind: what is left over would hold up the first picture.
  const take=(from,may,to)=>{if (from.length && may()) view.compileOnly({traverse(f) {
    while (from.length && may()) {
      const o=from.pop(),n=programs.length;
      inLine.delete(o);looksOf.set(o,[]); // (play waits for all that is made here)
      if (!o.parent || !o.geometry?.attributes?.position) continue;
      let fresh=false;
      const list=[o.material].flat().filter(Boolean),own=[],shade=[];
      for (const m of list) {
        const key=signature(o,m);
        own.push(m.uuid+key);
        if (!done.has(m.uuid+key)) {done.add(m.uuid+key);done.add(key);fresh=true;}
        if (SHADE && o.castShadow && m.visible!==false) {const k=shadeKey(o,m);shade.push(k);if (!shaded.has(k)) {shaded.add(k);casts.push([o,m]);}}
      }
      if (fresh) {f(o);stats.compiled++;list.forEach((m,i)=>looks.set(own[i],view.renderer.properties?.get(m).currentProgram));} else stats.skipped++;
      madeOf.set(o,[own.map(k=>looks.get(k)),shade]);
      made(n,to);
      if (to===lone) unlinked.add(o);
    }
  },traverseVisible() {}},camera,scene);};
  take(early,time,lone);
  // The frame's own passes first: every place needs them, and nothing in the scene stands for them.
  // (Sixty rounds are more than there are passes: one whose program were made anew each time would hold the place back.)
  if (!link.framed && room()) {const n=programs.length;link.rounds=(link.rounds ?? 0)+1;link.framed=!view.passes?.(most-flying.length) || link.rounds>60;(link.own??=[]).push(...programs.slice(n));made(n);}
  take(queue,room,flying);
  if (casts.length) {const n=programs.length;shadeAll(casts);made(n);}
  stats.ms+=performance.now()-t0;
  return lone.length+(flying.length || +!link.framed);
}
const linked=p=>Boolean(p?.program) && p.isReady();
/** While a place is loading: can this be drawn without waiting for the driver? Its programs and its shadow's are begun, and linked. */
export function linkedOf(o) {
  const made=madeOf.get(o);
  return Boolean(made) && made[0].every(linked) && made[1].every(k=>linked(shades.get(k)));
}
/** Are the frame's own passes linked, so that anything at all can be drawn? */
export const framed=()=>Boolean(link?.framed) && !(link.own=(link.own ?? []).filter(p=>p.program && !p.isReady())).length;
/** Draws without what is still waiting for one of the long ones: a draw would wait for the driver, and the page with it. */
export function withoutUnlinked(draw) {
  const hidden=lone.length?[...unlinked].filter(o=>o.visible):[];
  for (const o of hidden) o.visible=false;
  try {return draw();} finally {for (const o of hidden) o.visible=true;}
}
/** Each frame: a couple of milliseconds of script at most; the program is linked with the frame's own target bound. */
export function prepareTick(now=performance.now()) {
  if (!link) return;
  playing=true;
  if (early.length) queue.push(...early.splice(0));
  newcomers(now);
  ask(now);
  look(now);
  // The slow lane: only while the quick one is empty, the last of its programs linked, and the rest after it over.
  let from=queue,one=false;
  if (!queue.length) {
    if (!slow.length || link.calm && !link.calm()) return;
    if (linking) {if (!linking.p.program || linking.p.isReady()) {rest=now+(now-linking.t0)*.5;linking=null;} else return;}
    if (now<rest) return;
    from=slow;one=true;
  }
  const t0=performance.now(),list=[],casts=[],fresh=[];
  while (from.length && performance.now()-t0<1.5 && !(one && (list.length || casts.length))) {
    const o=one?from.shift():from.pop(),looks=[];
    inLine.delete(o);looksOf.set(o,looks);
    if (!o.parent || !o.geometry?.attributes?.position) continue;
    for (const m of [o.material].flat()) {
      if (!m) continue;
      const key=signature(o,m);
      looks.push(key);
      if (done.has(key)) stats.skipped++;
      else {done.add(key);fresh.push(key);list.push(o);stats.compiled++;}
      if (SHADE && o.castShadow && m.visible!==false) {const k=shadeKey(o,m);looks.push('shade '+k);if (!shaded.has(k)) {shaded.add(k);fresh.push('shade '+k);casts.push([o,m]);}}
    }
  }
  const programs=link.view.renderer.info.programs,n=programs.length;
  if (list.length) link.view.compileOnly({traverse(f) {list.forEach(f);},traverseVisible() {}},link.camera,link.scene);
  if (casts.length) shadeAll(casts);
  if (READ && programs.length>n) {
    const made=programs.slice(n);
    for (const p of made) if (!known.has(p)) {known.add(p);unread.push([p,now]);}
    // Which look made which is not told: each waits for all that were made in this frame.
    for (const k of fresh) waits.set(k,made);
  }
  if (one && programs.length>n) linking={p:programs[programs.length-1],t0:now};
  stats.ms+=performance.now()-t0;
}
export const prepareState=()=>({...stats,waiting:queue.length+early.length,lone:lone.length,slow:slow.length,kinds:done.size,shadeKinds:shaded.size,unread:unread.length});
