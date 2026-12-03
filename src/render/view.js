// Renderer, camera and final image. The high tier adds ambient occlusion and a
// gentle grade; the others draw straight to the screen with the same tone curve.
import * as THREE from 'three';
import {EffectComposer,EffectPass,RenderPass,SMAAEffect,SMAAPreset,ToneMappingEffect,ToneMappingMode,Effect} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';

const EXPOSURE=.86;

class Grade extends Effect {
  constructor() {
    super('Grade',`void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
      vec3 c=inputColor.rgb;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,1.08);
      outputColor=vec4(c,inputColor.a);
    }`);
  }
}

export function createView(canvas,settings,tier) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:tier.antialias,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,tier.ratio));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=tier.post?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=EXPOSURE;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.info.autoReset=false;
  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2('#ffffff',.00019);
  const camera=new THREE.PerspectiveCamera(settings.fov,1,.22,16000);
  camera.rotation.order='YXZ';
  let composer=null,ao=null;
  if (tier.post) {
    composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType,multisampling:4});
    composer.addPass(new RenderPass(scene,camera));
    ao=new N8AOPostPass(scene,camera,1,1);
    Object.assign(ao.configuration,{aoRadius:2.2,distanceFalloff:.6,intensity:2.1,halfRes:true,depthAwareUpsampling:true,gammaCorrection:false,screenSpaceRadius:false});
    ao.setQualityMode('Medium');
    composer.addPass(ao);
    composer.addPass(new EffectPass(camera,new Grade(),new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC}),new SMAAEffect({preset:SMAAPreset.MEDIUM})));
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
  return {
    renderer,scene,camera,
    light(sky) {
      scene.environmentIntensity=.8;
      sky.probe.intensity=.86*sky.ambient;
      renderer.toneMappingExposure=EXPOSURE*sky.exposure;
    },
    /** High tier: one more full-screen effect before the last pass. Returns its pass (switch with .enabled), or null. */
    addEffect(effect) {
      if (!composer || !effect) return null;
      const pass=new EffectPass(camera,effect);
      composer.addPass(pass,composer.passes.length-1);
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
      return done;
    },
    render() {
      renderer.info.reset();
      if (composer) composer.render();
      else renderer.render(scene,camera);
    },
  };
}
