// What a place may never show (a material it lacks, a kind of thing it has none of) is linked after arrival, not before play:
// a program at a time on the driver's threads, resting half as long as it worked (render/season-variants.js does the same for
// the seasons). What a tile brings is linked as it is installed (prepare.js), so a kind met before its turn here is still linked
// out of sight. Before play only what the place holds is linked (warm.js).
const queue=[],stats={handed:0,programs:0,shadows:0,ms:0,done:0,read:0,asked:0};
const READ=typeof location==='undefined' || new URLSearchParams(location.search).get('read')!=='0'; // (perf audit) ?read=0: asked at first draw, as before
let link=null,startAt=Infinity,waiting=null,gap=0,shadowTarget=null;
const shades=[];
const SIDE={0:1,1:0,2:2}; // three's shadow side: front <-> back, double stays

/** item: an object to link, or a function giving objects (called at its turn). */
export function later(...items) {queue.push(...items);}
/** The player is in the world: linking may begin `wait` ms from now. view: createView's. */
export function laterArrive(view,scene,camera,THREE,now=performance.now(),wait=8000) {
  if (link) return;
  link={view,scene,camera,THREE};startAt=now+wait;
  const gl=view.renderer.getContext(),after=scene.onAfterRender;
  scene.onAfterRender=function(...a) {after.apply(this,a);fenceAfter(gl);};
}
export const laterState=()=>({...stats,unread:unread.length,queued:queue.length,linking:Boolean(waiting),started:Boolean(link) && performance.now()>=startAt});

/** The shadow pass of a caster, as three's shadow map draws it: into a target of its own, with no fog (destruction/index.js shadeOf). */
function shade(o,m) {
  const {THREE,view,scene,camera}=link,r=view.renderer;
  let depth=o.customDepthMaterial;
  if (!depth) {
    if (!(m.alphaTest>0 || m.alphaToCoverage || m.displacementMap)) return; // the plain depth programs are linked before play (warm.js drawOnce)
    depth=Object.assign(new THREE.MeshDepthMaterial(),{side:m.shadowSide ?? SIDE[m.side],map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaToCoverage?.5:m.alphaTest,displacementMap:m.displacementMap,
      displacementScale:m.displacementScale,displacementBias:m.displacementBias});
  }
  shadowTarget??=new THREE.WebGLRenderTarget(1,1);
  const was=r.getRenderTarget(),fog=scene.fog,copy=Object.assign(Object.create(Object.getPrototypeOf(o)),o,{material:depth});
  r.setRenderTarget(shadowTarget);scene.fog=null;
  try {r.compile({traverse(f) {f(copy);},traverseVisible() {}},camera,scene);} finally {r.setRenderTarget(was);scene.fog=fog;}
  // Kept: disposing it would let its program go when nothing else uses it yet.
  if (!o.customDepthMaterial) shades.push(depth);
  stats.shadows++;
}

// A program's first question (its uniforms) waits for every frame the card still has to draw: a quarter of a second on the laptop
// when it falls in a frame, as at a first draw. Linked ones are asked here, at the start of a frame, once a fence set a frame
// before says the card has caught up: then it costs nothing.
const unread=[];
let fence=null;
// The fence is set after the frame's last drawing (the scene's onAfterRender), and looked at before the next one's first.
function fenceAfter(gl) {
  if (!unread.length) return;
  if (fence) gl.deleteSync(fence);
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
}
function read(r) {
  if (!unread.length || !fence) return;
  const gl=r.getContext(),idle=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;
  gl.deleteSync(fence);fence=null;
  if (!idle) return;
  const t0=performance.now(),left=[];
  for (const p of unread.splice(0)) if (!p.program) continue; else if (p.isReady()) {p.getUniforms();p.getAttributes();stats.asked++;} else left.push(p);
  unread.push(...left);
  stats.read+=performance.now()-t0;
}
/** Programs linked out of sight elsewhere (prepare.js): asked as these are, once linked. */
export function readLater(programs) {if (READ) unread.push(...programs);}

/** Each frame while the player is in the world. */
export function laterTick(now=performance.now()) {
  if (!link) return;
  const r=link.view.renderer,list=r.info.programs;
  read(r);
  if (now<startAt || (!queue.length && !waiting)) return;
  if (waiting) {
    if (!waiting.p.isReady()) return;
    if (READ) unread.push(...waiting.made);
    gap=now+(now-waiting.t0)*.5;waiting=null;stats.done++;
  }
  if (now<gap) return;
  const t0=performance.now();
  while (queue.length && !waiting && performance.now()-t0<1.5) {
    const item=queue.shift(),objects=typeof item==='function'?item() ?? []:[item];
    for (const o of objects) {
      if (!o?.geometry?.attributes?.position || !(o.isMesh || o.isPoints || o.isLine)) continue;
      stats.handed++;
      const n=list.length;
      link.view.compileOnly({traverse(f) {f(o);},traverseVisible() {}},link.camera,link.scene);
      if (o.castShadow) for (const m of [o.material].flat()) if (m) shade(o,m);
      if (list.length>n) {stats.programs+=list.length-n;waiting={p:list[list.length-1],made:list.slice(n),t0:now};}
    }
  }
  stats.ms+=performance.now()-t0;
}
