// Renderer, camera and final image. The high tier adds ambient occlusion (tier.ao: its quality, 'Medium' unless a game asks for less, false for none);
// the others draw straight to the screen with the same tone curve.
import * as THREE from 'three';
import {BloomEffect,BlendFunction,EffectComposer,EffectPass,RenderPass,SMAAEffect,SMAAPreset,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {lens,meter} from './camera-look.js';
import {litAir} from './lit-air.js';
import {env} from './environment.js';
import {guardBloom} from './bloom-guard.js';
import {streetMirror} from './street-mirror.js';
import {sunScatter} from './sun-scatter.js';
import {createVeil} from './veil.js';
import {LOGS,createLinkCheck} from './shader-check.js';

const EXPOSURE=.92;
// Extinction per metre on a clear day, before season and height (sky.js atmosphereAt). Measured on photographs of things whose distance is known, and on
// far trees in street photographs: one sees some 60 km in the humid east in July, 80 on the plains, 150 and more in the dry west.
const CLEAR={default:.00006,desert:.000026,highdesert:.000026,mountain:.000028,california:.000052,northwest:.000052,plains:.000048,southeast:.000064,florida:.00006};

/** Pictures the scene's materials use go to the card now: the first sight of a kind must not stop the frame. With a limit of time no more than
 *  a large one goes at a time either: handing it over takes the page no time, but the card's process copies it while the page stands. */
const LARGE=6e6; // bytes
function sendTextures(renderer,scene,sent,ms=Infinity) {
  const end=performance.now()+ms,met=new Set(),room=ms<Infinity?LARGE:Infinity;
  let some=false,bytes=0;
  const send=t=>{if (bytes>room || !t?.isTexture || t.isRenderTargetTexture || t.isDepthTexture || sent.has(t) || !t.source?.data) return;sent.add(t);some=true;bytes+=(t.image?.width ?? 0)*(t.image?.height ?? 0)*(t.image?.depth || 1)*4;try {renderer.initTexture(t);} catch {/* it will be sent when it is drawn */}};
  // Many meshes share a material: each is gone through once.
  scene.traverse(o=>{if (Array.isArray(o.material)) for (const m of o.material) met.add(m);else if (o.material) met.add(o.material);});
  for (const m of met) {
    if (some && (performance.now()>end || bytes>room)) return false; // each time a little further, whatever the walk itself takes
    for (const v of Object.values(m)) if (v?.isTexture) send(v);
    for (const u of Object.values(renderer.properties.get(m).uniforms ?? {})) if (u?.value?.isTexture) send(u.value);
  }
  return bytes<=room;
}

/** Which of the passes' draws belong in a picture nobody sees: those no picture has had, so many of them at most; after again() the others once more too. */
export function createGate() {
  const had=new Set();
  let anew=false,most=0,left=0;
  return {
    again() {anew=true;},
    begin(n) {most=n;left=0;},
    draws(key) {
      if (had.has(key)) return anew;
      if (most<=0) {left++;return false;}
      most--;had.add(key);
      return true;
    },
    /** -> how many were left for another picture. */
    end() {if (!left) anew=false;return left;},
  };
}
/** What a driver makes ready for one draw of a pass: its material, and what kind of picture it is drawn into. */
export function passKey(what,target) {
  let m=what.material;
  if (!m) what.traverse(o=>{m??=o.material;});
  return [m?.uuid,m?.version,m?.blending,...target?[target.texture.type,target.texture.format,target.samples,target.depthBuffer,target.textures?.length]:['canvas']].join();
}
export function createView(canvas,settings,tier) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:tier.antialias,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,tier.ratio));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.debug.checkShaderErrors=LOGS;
  const checkLinks=createLinkCheck(renderer);
  canvas.style.background='#000';
  renderer.toneMapping=tier.post?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=EXPOSURE;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.info.autoReset=false;
  const scene=new THREE.Scene();
  scene.matrixAutoUpdate=false; // it never moves; left on, it makes every matrix beneath it anew each frame
  scene.fog=new THREE.FogExp2('#ffffff',CLEAR.default);
  // three hands fog its colour in the screen's own encoding; the haze here is mixed in linear light (chunks.js).
  scene.fog.color.getRGB=function(out) {out.r=this.r;out.g=this.g;out.b=this.b;return out;};
  const camera=new THREE.PerspectiveCamera(settings.fov,1,.22,16000);
  camera.rotation.order='YXZ';
  // The water reflection and any other world views share this scene. Let
  // listeners know when a frame used more than just the main camera.
  const drawn={type:'viewdrawn',camera,secondary:false};
  scene.onBeforeRender=(renderer,scene,eye)=>{if (eye!==camera || eye.isArrayCamera) drawn.secondary=true;};
  let composer=null,ao=null,light=null,veil=null,soft=null,skyState=null;
  const sent=new WeakSet();
  if (tier.post) {
    composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType,multisampling:4});
    composer.addPass(new RenderPass(scene,camera));
    if (tier.ao!==false) {
      ao=new N8AOPostPass(scene,camera,1,1);
      // Near things only: what stands on the ground darkens it a hand's breadth round its foot, also under cloud, where no shadow does it. Its
      // sixteen looks spread over 2.7 m mostly missed a bin or a shoe, and those stood as if pasted on. (Reach: radius x falloff x .2 = .32 m deep.)
      Object.assign(ao.configuration,{aoRadius:.8,distanceFalloff:2,intensity:2.6,halfRes:true,depthAwareUpsampling:true,gammaCorrection:false,screenSpaceRadius:false});
      ao.setQualityMode(tier.ao ?? 'Medium');
      veil=createVeil(ao,camera);
      composer.addPass(ao);
    }
    // Scatter only HDR highlights, before the film curve. The HUD stays crisp.
    const glow=guardBloom(new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:.95,luminanceSmoothing:.5,intensity:.2,levels:6,radius:.68}));
    env.uMirror.value=1;
    light=meter(camera);
    composer.addPass(light.pass);
    const street=streetMirror(camera,glow);
    composer.addPass(soft=street.soft);
    composer.addPass(new EffectPass(camera,street.effect,litAir(camera),sunScatter(camera,()=>skyState),glow,light.effect,new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC}),new SMAAEffect({preset:SMAAPreset.MEDIUM})));
    composer.addPass(new EffectPass(camera,lens()));
  }
  function resize() {
    const w=innerWidth,h=innerHeight;
    renderer.setSize(w,h,false);
    composer?.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize',resize);
  resize();
  const gate=createGate();
  return {
    /** Is there nobody else who asks new programs whether they linked (render/prepare.js)? */
    asks:true,
    renderer,scene,camera,
    /** The ambient occlusion pass (high tier), or null: a game may ease it off when the card cannot keep up. */
    get ao() {return ao;},
    /** What the scene is drawn into, for others that draw the scene and want to do with the same looks: {samples, depth: its texture's type}. */
    get format() {const t=composer?.inputBuffer;return t?{samples:t.samples,depth:t.depthTexture?.type ?? null}:null;},
    /** For tools: calls back once with (renderer, target) while the next frame is still light, not a picture. High tier only. */
    tap(back) {if (light) light.pass.tap=back;},
    light(sky) {
      if (light && skyState!==sky) sky.follow?.(light.pass.reading);
      skyState=sky;
      scene.environmentIntensity=.8;
      sky.probe.intensity=sky.ambient;
      renderer.toneMappingExposure=EXPOSURE*sky.exposure;
    },
    /** Once a turn of the loop, with a picture or without: the light meter tells a picture that was held from a frame that took long. */
    turn() {if (light) light.pass.turns++;},
    /** The next picture has nothing to do with the last: the light meter starts right. */
    cut() {if (light) light.pass.fresh=true;},
    /** The air of a region. */
    air({biome}) {scene.fog.density=CLEAR[biome] ?? CLEAR.default;},
    /** High tier: one more full-screen effect before the last pass. Returns its pass (switch with .enabled), or null. */
    addEffect(effect) {
      if (!composer || !effect) return null;
      const pass=new EffectPass(camera,effect);
      composer.addPass(pass,composer.passes.length-2); // before the film curve and the lens
      return pass;
    },
    apply(key,value) {if (key==='fov') {camera.fov=value;camera.updateProjectionMatrix();}},
    /** Compiles what the scene holds without holding up the page; resolves when the driver is done. */
    warm() {
      const target=renderer.getRenderTarget();
      // Programs differ by where they draw: compile for the buffer the frame will use.
      if (composer) renderer.setRenderTarget(composer.inputBuffer);
      const done=renderer.compileAsync(scene,camera);
      renderer.setRenderTarget(target);
      return Promise.all([done,veil?.warm(renderer)]).then(([result])=>{if (this.asks && !LOGS) checkLinks();sendTextures(renderer,scene,sent);return result;});
    },
    /** Sends the pictures of what has come into the scene since the last time, for about ms of time. False: there are more. */
    send(ms=Infinity) {return sendTextures(renderer,scene,sent,ms);},
    /** Begins the programs of the frame's own passes (shade, glow, film curve, edges, lens), `most` at a time, and waits for none; how many
     *  it began, 0 when all are made. The frame goes through its passes as ever, but each is compiled where it would be drawn: twenty that
     *  were met in the first picture stopped the page until the driver had linked them all. What rests in dry weather is made too, and once all
     *  are, the next picture draws it once: a driver finishes a program when it first draws. */
    passes(most) {
      const {programs}=renderer.info,n=programs.length;
      if (!composer) return 0;
      if (veil && !veil.warmed) veil.warm(renderer);
      const draw=renderer.render;
      renderer.render=(what,eye)=>{if (what!==scene && programs.length-n<most) renderer.compile(what,eye);};
      const ahead=on=>{soft.ahead=on;if (veil) veil.ahead=on;};
      ahead(true);
      try {composer.render();} finally {renderer.render=draw;ahead(programs.length===n);}
      return programs.length-n;
    },
    /** The next picture draws what rests in dry weather once more: some of it may have been given another program since (smoke, as the scene has it). */
    again() {gate.again();if (soft) soft.ahead=true;if (veil) veil.ahead=true;},
    /** Links the programs of root's objects as the frame will draw them (scene: lights, fog), and nothing else. */
    compileOnly(root,camera,scene) {
      const target=renderer.getRenderTarget();
      if (composer) renderer.setRenderTarget(composer.inputBuffer);
      try {return renderer.compile(root,camera,scene);} finally {renderer.setRenderTarget(target);}
    },
    /** How many draws of the frame's own passes the last picture left out (below). */
    left:0,
    /** most: of the passes' draws that no picture has had yet, only so many, and the others not at all: for pictures nobody sees. The first of
     *  them had all thirty at once, and the driver finished them one after the other while the page stood. Those that have been in one are left
     *  out as well: nobody sees what they would make, and a loading place takes some sixty such pictures. */
    render(most=Infinity) {
      renderer.info.reset();
      this.left=0;
      if (composer) {
        const draw=renderer.render;
        if (most<Infinity) gate.begin(most);
        if (most<Infinity) renderer.render=(what,eye)=>{
          if (what===scene || gate.draws(passKey(what,renderer.getRenderTarget()))) draw.call(renderer,what,eye);
        };
        try {composer.render();} finally {if (most<Infinity) renderer.render=draw;}
        // (The light meter's draw may have been among those left out: what it holds is no reading of anything.)
        if (most<Infinity) {this.left=gate.end();light.pass.fresh=true;}
        if (!this.left) {soft.ahead=false;if (veil) veil.ahead=false;}
      }
      else renderer.render(scene,camera);
      scene.dispatchEvent(drawn);
      drawn.secondary=false;
      if (this.asks && !LOGS) checkLinks();
    },
  };
}
