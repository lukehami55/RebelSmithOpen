// Two builds of the seasonal shaders. While every season weight is neutral (summer in most of the country) a material takes
// SEASON_LEAN and its program leaves the season's work out (season-shade.js): the same pixels, about half the compile at arrival.
// After arrival the full build of each is compiled in the background, a program at a time, on copies nobody draws; materials
// change over only once all of them are linked, a few a frame while the season still holds at summer (same pixels either way).
// Until then the season holds where it is: turning it asks for them at once.

const live=new Set(),kinds=new WeakMap(); // kinds: a lean material's own SEASON
// Lean, the kinds draw alike (only paint and marks keep theirs): programs that differ by nothing else are one.
const leanKind=k=>k===10 || k===12?k:5;
function lean(m) {
  if (m.defines && 'SEASON_LEAN' in m.defines) return;
  kinds.set(m,m.defines?.SEASON);
  m.defines={...m.defines,SEASON_LEAN:''};
  if (m.defines.SEASON!==undefined) m.defines.SEASON=leanKind(m.defines.SEASON);
  m.needsUpdate=true;
}
const fullDefines=m=>{const d={...m.defines};delete d.SEASON_LEAN;if (kinds.has(m) && kinds.get(m)!==undefined) d.SEASON=kinds.get(m);return d;};
function full(m) {if (m.defines && 'SEASON_LEAN' in m.defines) {m.defines=fullDefines(m);m.needsUpdate=true;}}
let mode='lean',want=0,arrived=false,startAt=0;
let link=null; // {view, scene, camera}: the background compile once the player is in the world

/** The season state (season-climate.js at) needs nothing the lean build leaves out. */
export const neutral=s=>s.wet===0 && s.autumn===0 && s.litter===0 && s.dormant===0 && Math.max(s.snow,s.hills)<=.002;

/** A material whose program carries the season (seasonal()). Call before its first use. */
export function leanable(material) {
  if (mode==='lean') {if (material.defines) delete material.defines.SEASON_LEAN;lean(material);} // seasonal() has just set its own SEASON
  if (!live.has(material)) {
    live.add(material);
    material.addEventListener('dispose',function gone() {live.delete(material);material.removeEventListener('dispose',gone);});
  }
  return material;
}
export const isLean=()=>mode!=='full';
/** For tools only (pixel proofs): every material to one build or the other, programs kept. */
export function flipForTools(toLean,only=()=>true) {for (const m of live) if (only(m)) (toLean?lean:full)(m);}
/** For tools: where the change-over stands. */
const events=[]; // [time, what, ms]: the background's own steps, for tools
const note=(what,t0)=>{const ms=performance.now()-t0;if (ms<1 && what==='poll') return;events.push([Math.round(t0),what,+ms.toFixed(1)]);if (events.length>400) events.shift();};
export const variantsState=()=>({events:events.slice(),mode,want,arrived,queued:job?.queue.length ?? 0,linking:job?.waiting.length ?? 0,copies:job?.copies.length ?? 0,live:live.size});

/** Every material to its full build at once: before anything is drawn (loading, a jump), or when nothing else can be done. */
export function goFull() {
  if (mode==='full') return;
  if (fence) {link?.view.renderer.getContext().deleteSync(fence);fence=null;}
  mode='full';
  for (const m of live) full(m);
  job?.clear();job=null;
}

/** Can a season state be drawn now? Asks for the full build when it cannot (level 3: now). */
export function canShow(s) {
  if (mode==='full' || neutral(s)) return true;
  if (!arrived) {goFull();return true;}
  ask(3);
  return false;
}
/** 1: in the background; 2: soon (the season control is open); 3: now (the season is about to move). */
export function ask(level) {want=Math.max(want,level);}

/** The player is in the world: the background compile may begin. view: createView's; camera and scene the frame's. */
export function arrive(view,scene,camera,now=performance.now()) {
  if (arrived) return;
  arrived=true;startAt=now+8000;
  link={view,scene,camera};
}
/** A new place is being opened: nothing is drawn until arrival, so a change of build then costs nothing to see. */
export function depart() {arrived=false;want=0;}

// --- the background compile ------------------------------------------------------------------------------------------------
let job=null,scanned=-Infinity,gap=0;
// Programs linking at once: one in the background, two with the menu open, six while the season waits on them (links do not hold up frames).
const AT_ONCE={1:1,2:2,3:6};

function keyOf(o,m) {
  const g=o.geometry,a=Object.keys(g.attributes).sort().map(k=>k+g.attributes[k].itemSize+(g.attributes[k].normalized?'n':'')+(g.attributes[k].array?.constructor.name ?? '')).join();
  // What decides the full program: the material's key and build, and how the object draws (as render/prepare.js has it).
  return [m.type,m.customProgramCacheKey?.(),JSON.stringify(fullDefines(m)),m.side,m.transparent,m.vertexColors,m.alphaTest>0,m.alphaToCoverage,m.forceSinglePass,m.flatShading,Boolean(m.map),Boolean(m.normalMap),
    o.isInstancedMesh,Boolean(o.instanceColor),o.isSkinnedMesh,o.isBatchedMesh,Boolean(o.morphTargetInfluences),o.receiveShadow,a].join('|');
}
/** A copy of m in its full build, with nothing of the original's state touched. */
function fullCopy(m) {
  const user=m.userData;
  m.userData={};
  const c=m.clone();
  m.userData=user;
  c.userData=user;
  c.onBeforeCompile=m.onBeforeCompile;
  c.customProgramCacheKey=m.customProgramCacheKey;
  c.defines=fullDefines(m);
  if (m.defaultAttributeValues) c.defaultAttributeValues=m.defaultAttributeValues;
  return c;
}
class Job {
  constructor() {this.done=new Map();this.queue=[];this.waiting=[];this.programs=new Set();this.copies=[];this.seen=new WeakMap();this.next=0;}
  /** Every kind of object a lean material is drawn on (shown or not, specks too) that has no full program yet. */
  scan(scene) {
    scene.traverse(o=>{
      if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry?.attributes?.position) return;
      // Looked at again when what decides its program changes (a pool's colours or geometry come later than the pool).
      const was=this.seen.get(o);
      if (was && was[0]===o.material && was[1]===o.geometry && was[2]===o.instanceColor) return;
      this.seen.set(o,[o.material,o.geometry,o.instanceColor]);
      for (const m of [o.material].flat()) {
        if (!m || !live.has(m) || !m.defines || !('SEASON_LEAN' in m.defines)) continue;
        const key=keyOf(o,m);
        if (this.done.has(key)) continue;
        this.done.set(key,null);
        this.queue.push({o,m,key});
      }
    });
  }
  /** Compiles n more; their links finish on the driver's threads. */
  /** Up to n new programs; most materials share one already linked, and those cost only a little script (at most 24 a tick). */
  start(n) {
    const {view,scene,camera}=link,props=view.renderer.properties,t0=performance.now();
    for (let k=0;k<24 && n>0 && this.queue.length;k++) {
      const {o,m,key}=this.queue.shift(),c=fullCopy(m);
      this.copies.push(c);
      this.done.set(key,c);
      // The object as it is, with the copy in its place: instancing, colours and skinning decide the program as they will.
      const stand=Object.create(o,{material:{value:c,writable:true}});
      view.compileOnly({traverse(f) {f(stand);},traverseVisible() {}},camera,scene);
      const p=props.get(c).currentProgram;
      if (p && !this.programs.has(p)) {this.programs.add(p);this.waiting.push({p,t0});n--;}
    }
  }
  /** Is the oldest linked? (Asked without waiting.) Nothing else is asked of a program here: any question that must be answered waits for
   * every frame the card still has to draw (a quarter of a second on the laptop), so they are all asked at the change-over, at once. */
  poll(now) {
    if (!this.waiting.length || now<this.next) return;
    this.next=now+60;
    const w=this.waiting[0];
    if (!w.p.isReady()) return;
    this.waiting.shift();
    // In the background the driver rests half as long as it worked: one of its threads two thirds of the time.
    gap=Math.max(gap,now+(now-w.t0)*(want>=2?0:.5));
  }
  get ready() {return !this.queue.length && !this.waiting.length;}
  clear() {for (const c of this.copies) c.dispose();this.copies.length=0;}
}

let fence=null,fencedAt=0;
/** Each frame while the player is in the world (playing or paused). Returns true when this frame must not be drawn. */
export function seasonTick(now) {
  if (mode==='full' || !arrived || !link) return false;
  const gl=link.view.renderer.getContext();
  if (mode==='swapping') {
    // No new frame until the card has drawn the ones it holds (asked without waiting), then every question at once costs nothing,
    // and every material changes over in this one frame (the season has not moved: the same picture).
    const idle=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;
    if (!idle && now-fencedAt<400) return true;
    let t=performance.now();
    for (const p of job.programs) {p.getUniforms();p.getAttributes();}
    note(idle?'read':'read-late',t);
    gl.deleteSync(fence);fence=null;
    for (const m of live) full(m);
    mode='full';
    const old=job;job=null;
    // The copies held the programs until the materials took them; a moment later they can go.
    setTimeout(()=>old?.clear(),2000);
    return false;
  }
  if (want<2 && now<startAt) return;
  if (!job) job=new Job();
  let t=performance.now();
  if (now-scanned>(want>=3?250:3000)) {scanned=now;job.scan(link.scene);note('scan',t);t=performance.now();}
  if (job.waiting.length) {job.poll(now);note('poll',t);}
  const room=AT_ONCE[Math.max(1,want)]-job.waiting.length;
  if (room>0 && job.queue.length && (now>=gap || want>=2)) {t=performance.now();job.start(room);note('start'+room,t);}
  if (want>=3 && job.ready) {
    job.scan(link.scene);
    if (job.ready) {mode='swapping';fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();fencedAt=now;return true;}
  }
  return false;
}
