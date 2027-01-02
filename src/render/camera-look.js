// The camera the world is seen through: how light becomes a picture (every tier) and what a lens does to it (high tier).
import {HalfFloatType,NearestFilter,ShaderMaterial,Uniform,Vector3,WebGLRenderTarget} from 'three';
import {BlendFunction,Effect,EffectAttribute,Pass} from 'postprocessing';
import {env} from './environment.js';
import {looks} from '../core/look.js';

/**
 * Trial of a street camera, off unless a tool asks for it in the address: ?qa=1&camera=street for all of it, or some of its parts by
 * name (lens, meter, film, chroma, cast), so that each can be judged alone (?look=, core/look.js, asks for the same parts); a number of FILM or METER may be set too (camera=street,white:2).
 */
const PARTS=['lens','meter','film','chroma','cast'];
export function asked(search=globalThis.location?.search ?? '') {
  const params=new URLSearchParams(search),names=params.has('qa')?(params.get('camera') ?? '').split(','):[];
  const set=Object.fromEntries(names.filter(n=>n.includes(':')).map(n=>n.split(':')).map(([k,v])=>[k,+v]).filter(([,v])=>Number.isFinite(v)));
  const on=looks(search);
  return {...Object.fromEntries(PARTS.map(p=>[p,on.has(p) || names.includes(p) || names.includes('street')])),set:o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,set[k] ?? v]))};
}
const ON=asked();

/**
 * The film curve, in place of three's ACES (chunks.js). ACES is a cinema print: heavy blacks, colours pushed apart. A phone or a dash
 * camera opens the shade, lets a bright sky run gently into white and loses colour on the way there. Curving red, green and blue each for
 * itself also turns blue skies cyan and golden road paint lemon, which is what a render looks like; a camera holds the hue, so half of the
 * picture is curved by its strongest colour, all three together. The numbers are fitted to street
 * photographs (tools/film-fit.py says how), so that ours spread over dark and light as they do.
 */
const CINEMA={gain:1.24,power:1.68,middle:.52,white:8.5,mix:.02,hold:.62,colour:1.1};
/**
 * Fitted to pairs of photograph and game at thirty places all over the country, same hour and same kind of sky. (Its brightness was set once more
 * when roads, crowns and lawns had changed, by the levels of 156 street photographs.) By day it is brighter, and white comes soon: a street camera exposes for the street and lets a white sky go. `night` takes that light back as the sun goes down,
 * where the old curve and this one then lie within two steps of 255 of each other.
 */
export const STREET={...CINEMA,gain:2.02,power:1.64,middle:.76,white:2.49,hold:.55,colour:1,night:.784};
/** Glass and white balance leave a slight cast on every photograph; ours were exactly neutral. About half of what the photographs have. */
const CAST=ON.cast?[.965,1.015,.985]:[1,1,1];
export const FILM=ON.set(ON.film?STREET:CINEMA);
export const filmGLSL=(f=FILM,cast=CAST)=>{
  const n=v=>v.toFixed(5),w=f.white**f.power,old=f.night?CINEMA:f,by=(day,night)=>day===night?n(day):`mix( ${n(day)}, ${n(night)}, dark )`;
  return /* glsl */`
vec3 ACESFilmicToneMapping( vec3 color ) {
  float dark = smoothstep( 1.34, 1.5, toneMappingExposure ); // begins with the sun ten degrees up, done when it sets
  color = max( color * toneMappingExposure * ${by(f.gain,f.gain*(f.night ?? 1))}${cast.some(c=>c!==1)?` * mix( vec3( ${cast.map(n).join(', ')} ), vec3( 1.0 ), dark )`:''}, vec3( 0.0 ) );
  // Light of one colour spills a little into the film's other two layers: what is very bright goes white, not neon.
  color = mix( color, vec3( dot( color, vec3( .3333 ) ) ), ${n(f.mix*3)} );
  float strong = max( color.r, max( color.g, max( color.b, 1e-5 ) ) );
  vec4 p = pow( vec4( color, strong ), vec4( ${n(f.power)} ) );
  p = p * ${n(1+f.middle**f.power/w)} / ( p + ${n(f.middle**f.power)} );
  // The hue is let go again toward white, where a sensor's colours fill one after another.
  color = mix( p.rgb, color * ( p.a / strong ), ${by(f.hold,old.hold)} * ( 1.0 - smoothstep( .8, 1.05, p.a ) ) );
  float light = dot( color, vec3( .2126, .7152, .0722 ) );
  color = max( mix( vec3( light ), color, ${by(f.colour*(1+3*f.mix),old.colour*(1+3*old.mix))} ), vec3( 0.0 ) );
  // An eye wide open sees little colour in the dark, and that blue.
  float most = max( color.r, max( color.g, color.b ) );
  color = mix( color, dot( color, vec3( .2126, .7152, .0722 ) ) * vec3( .76, .95, 1.62 ), .42 * smoothstep( 1.48, 1.74, toneMappingExposure ) * ( 1.0 - smoothstep( .02, .17, most ) ) * ( 1.0 - smoothstep( .15, .6, ( color.r - color.b ) / max( most, 1e-3 ) ) ) );
  return saturate( color );
}`;
};

// Reads six points. A lens is sharp in the middle and softer toward the corners, where its colours part by a hair and it is a little
// darker; the sensor adds a fine grain, most in the darker tones. All of it is meant to be missed only when it is gone.
const LENS=/* glsl */`
uniform float lensTurn;
float lensNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
  vec2 q=(uv-.5)*vec2(aspect,1.);
  float r=dot(q,q)*4./(1.+aspect*aspect),scale=max(1.,resolution.y/1080.);
  vec2 o=texelSize*scale*(.55+.55*r),part=(uv-.5)*r*.0011;
  vec3 c=inputColor.rgb;
  vec3 soft=texture2D(inputBuffer,uv+vec2(o.x,o.y*.4)).rgb+texture2D(inputBuffer,uv+vec2(-o.x,-o.y*.4)).rgb+texture2D(inputBuffer,uv+vec2(-o.x*.4,o.y)).rgb+texture2D(inputBuffer,uv+vec2(o.x*.4,-o.y)).rgb;
  soft=soft*.25;
  c=mix(c,soft,${ON.lens?'.3*r':'.36+.4*r'});
${ON.chroma?'  // Cameras keep colour at half the size of light and dark.\n  c+=(soft-dot(soft,vec3(.2126,.7152,.0722)))-(c-dot(c,vec3(.2126,.7152,.0722)));\n':''}  c.r+=texture2D(inputBuffer,uv+part).r-inputColor.r;
  c.b+=texture2D(inputBuffer,uv-part).b-inputColor.b;
  c*=1.-.13*r*r;
  float light=dot(c,vec3(.2126,.7152,.0722));
  // Grain in the screen's own steps (the picture is still linear here): about one and a half levels of 255, twice that in the dusk (a street photograph has less: .26 against our .39 in a plain sky).
  float grain=lensNoise(gl_FragCoord.xy+lensTurn*vec2(47.,17.))+lensNoise(gl_FragCoord.yx*1.31+lensTurn*vec2(11.,71.))-1.;
  // In the light's own colour: the same amount on all three stood on a deep red car as a pattern of dots, from the green and blue it hardly has.
  // At most half as much again: a pure blue is a fourteenth as light as it is strong.
  c+=min(c/max(light,.002),vec3(1.5))*grain*sqrt(max(light,.002))*${ON.lens?'.013':'.021'}*(1.-.6*light);
  outputColor=vec4(max(c,vec3(0.)),1.);
}`;
export function lens() {
  const turn=new Uniform(0),effect=new Effect('Lens',LENS,{attributes:EffectAttribute.CONVOLUTION,blendFunction:BlendFunction.SRC,uniforms:new Map([['lensTurn',turn]])});
  effect.update=()=>{turn.value=(turn.value+1)%61;};
  return effect;
}

/**
 * The light meter: a camera opens up in the shade of a building or under trees and closes a little on a bright lot; a fixed exposure
 * leaves the first murky and the second chalky. A hundred and forty-four points of the frame, the lower half counting double, become one
 * number on the card (nothing is read back). It makes up only part of the difference, within bounds, takes about a second, and does only a third as much at night.
 */
export const METER=ON.set({key:.18,part:.6,least:.8,most:1.75,street:0,seconds:.8,rate:.5,...ON.meter && {key:.134,part:.67,least:.5,most:3,street:1}});
/** How much a row of the frame counts, by its height (0 the foot, 1 the top). A street camera looks at the street; the sky hardly counts. */
export const weigh=(y,street=METER.street)=>(y<.56?1:.5)*(1-street)+street*(.1+Math.exp(-(((y-.28)/.24)**2)));
export const metered=(key,m=METER)=>Math.min(m.most,Math.max(m.least,(m.key/key)**m.part));
/**
 * The longest a frame counts for the meter, in seconds. By the clock, one that hung for half a second (a tile coming in, a busy machine) opened
 * or closed the picture by a sixth of a stop at once, and one of two seconds all the way: the whole street went darker from one frame to the next.
 */
export const FRAME=.05;
const LEAP=60; // metres between two pictures: another place, not a way that was gone
const HELD=20; // turns of the loop without a picture: it was held on purpose (a season being linked, a place being made)
class MeterPass extends Pass {
  constructor(eye) {
    super('Meter');this.needsSwap=false;this.last=0;this.clock=0;this.eye=eye;this.at=new Vector3(Infinity);this.fresh=true;this.turns=0;
    const make=()=>new WebGLRenderTarget(1,1,{type:HalfFloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false});
    this.targets=[make(),make()];this.reading=new Uniform(null);
    this.fullscreenMaterial=new ShaderMaterial({toneMapped:false,depthTest:false,depthWrite:false,
      uniforms:{frame:{value:null},before:{value:null},gone:{value:9},exposure:{value:1}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:/* glsl */`uniform sampler2D frame,before;uniform float gone,exposure;
void main(){
  float sum=0.,all=0.,row[9]=float[9](${Array.from({length:9},(_,j)=>weigh((j+.5)/9).toFixed(4)).join(',')});
  for (int j=0;j<9;j++) for (int i=0;i<16;i++) {
    vec3 c=texture2D(frame,(vec2(float(i),float(j))+.5)/vec2(16.,9.)).rgb*exposure;
    float w=row[j],l=dot(c,vec3(.2126,.7152,.0722));
    // One point in the sun's own glare, or one that went wrong, must not set the picture.
    sum+=w*log(l>.01?min(l,3.):.01);all+=w;
  }
  float want=clamp(pow(${METER.key}/exp(sum/all),${METER.part}),${METER.least.toFixed(2)},${METER.most.toFixed(2)});
  want=mix(want,1.+(want-1.)*.35,smoothstep(1.4,1.6,exposure)); // night has to stay night
  // Small changes are let be, and none goes faster than half a stop a second: driving through the shade of trees must not make the
  // picture breathe, nor a fireball put the street out.
  // (A store nothing has been drawn into holds nought, and nought times anything is black for good.)
  float was=texture2D(before,vec2(.5)).r;bool known=gone<1.5 && was>.01;float off=known?log2(want/was):0.;
  off*=smoothstep(.05,.3,abs(off))*(1.-exp(-gone/${METER.seconds.toFixed(2)}));
  gl_FragColor=vec4(known?was*exp2(clamp(off,-${METER.rate}*gone,${METER.rate}*gone)):want,0.,0.,1.);
}`});
  }
  render(renderer,input) {
    const u=this.fullscreenMaterial.uniforms,now=performance.now(),clock=env.uTime.value,[a,b]=this.targets;
    // Tools may read the frame as light, before the film curve (view.tap, qa).
    if (this.tap) {const tap=this.tap;this.tap=null;tap(renderer,input);}
    u.frame.value=input.texture;u.before.value=a.texture;u.exposure.value=renderer.toneMappingExposure;
    // After a cut it starts right; a frame that took long is no cut (FRAME).
    const eye=this.eye?.position,cut=this.fresh || this.turns>HELD || eye && !(eye.distanceTo(this.at)<LEAP);
    u.gone.value=cut?9:Math.min(FRAME,clock>this.clock?clock-this.clock:(now-this.last)/1000);
    this.last=now;this.clock=clock;this.fresh=false;this.turns=0;if (eye) this.at.copy(eye);
    renderer.setRenderTarget(b);renderer.render(this.scene,this.camera);
    this.targets=[b,a];this.reading.value=b.texture;
  }
  dispose() {for (const t of this.targets) t.dispose();super.dispose();}
}
/** The pass that reads the frame, and the effect (before the film curve) that opens or closes the picture by it. eye: the camera. */
export function meter(eye) {
  const pass=new MeterPass(eye),lift=new Uniform(1);
  // In falling snow by day a meter alone makes everything a middle grey; whoever takes the picture opens up for it.
  const effect=new Effect('Metered','varying float metered;uniform float snowLift;void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){outputColor=vec4(inputColor.rgb*metered*snowLift,inputColor.a);}',
    {blendFunction:BlendFunction.SRC,uniforms:new Map([['meterReading',pass.reading],['snowLift',lift]]),vertexShader:'uniform sampler2D meterReading;varying float metered;void mainSupport(const in vec2 uv){metered=texture2D(meterReading,vec2(.5)).r;}'});
  effect.update=()=>{const w=env.weather;lift.value=1+.34*w.snow*Math.min(1,w.fall*1.7)*(1-env.uNight.value);};
  return {pass,effect};
}
