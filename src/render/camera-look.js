// The camera the world is seen through: how light becomes a picture (every tier) and what a lens does to it (high tier).
import {Uniform} from 'three';
import {BlendFunction,Effect,EffectAttribute} from 'postprocessing';

/**
 * The film curve, in place of three's ACES (chunks.js). ACES is a cinema print: heavy blacks, colours pushed apart. A phone or a dash
 * camera opens the shade, lets a bright sky run gently into white and loses colour on the way there. Curving red, green and blue each for
 * itself also turns blue skies cyan and golden road paint lemon, which is what a render looks like; a camera holds the hue, so half of the
 * picture is curved by its strongest colour, all three together. The numbers are fitted to street
 * photographs (tools/film-fit.py says how), so that ours spread over dark and light as they do.
 */
export const FILM={gain:1.24,power:1.55,middle:.52,white:8.5,mix:.02,hold:.5,colour:1.08};
export const filmGLSL=(f=FILM)=>{
  const n=v=>v.toFixed(5),w=f.white**f.power;
  return /* glsl */`
vec3 ACESFilmicToneMapping( vec3 color ) {
  color = max( color * toneMappingExposure * ${n(f.gain)}, vec3( 0.0 ) );
  // Light of one colour spills a little into the film's other two layers: what is very bright goes white, not neon.
  color = mix( color, vec3( dot( color, vec3( .3333 ) ) ), ${n(f.mix*3)} );
  float strong = max( color.r, max( color.g, max( color.b, 1e-5 ) ) );
  vec4 p = pow( vec4( color, strong ), vec4( ${n(f.power)} ) );
  p = p * ${n(1+f.middle**f.power/w)} / ( p + ${n(f.middle**f.power)} );
  // The hue is let go again toward white, where a sensor's colours fill one after another.
  color = mix( p.rgb, color * ( p.a / strong ), ${n(f.hold)} * ( 1.0 - smoothstep( .8, 1.05, p.a ) ) );
  float light = dot( color, vec3( .2126, .7152, .0722 ) );
  color = max( mix( vec3( light ), color, ${n(f.colour*(1+3*f.mix))} ), vec3( 0.0 ) );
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
  c=mix(c,soft,.45+.4*r);
  c.r+=texture2D(inputBuffer,uv+part).r-inputColor.r;
  c.b+=texture2D(inputBuffer,uv-part).b-inputColor.b;
  c*=1.-.13*r*r;
  float light=dot(c,vec3(.2126,.7152,.0722));
  // Grain in the screen's own steps (the picture is still linear here): about one and a half levels of 255, twice that in the dusk.
  float grain=lensNoise(gl_FragCoord.xy+lensTurn*vec2(47.,17.))+lensNoise(gl_FragCoord.yx*1.31+lensTurn*vec2(11.,71.))-1.;
  c+=grain*sqrt(max(light,.002))*.021*(1.-.6*light);
  outputColor=vec4(max(c,vec3(0.)),1.);
}`;
export function lens() {
  const turn=new Uniform(0),effect=new Effect('Lens',LENS,{attributes:EffectAttribute.CONVOLUTION,blendFunction:BlendFunction.SRC,uniforms:new Map([['lensTurn',turn]])});
  effect.update=()=>{turn.value=(turn.value+1)%61;};
  return effect;
}
