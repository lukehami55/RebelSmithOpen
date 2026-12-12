// Low sun through openings in a skyline or canopy. Sample the High
// composer's existing depth buffer, before the film curve. The dome
// draws at infinity and never writes depth.
import {Vector3,Vector4,Uniform} from 'three';
import {BlendFunction,Effect,EffectAttribute} from 'postprocessing';

const SHADER=/* glsl */`
uniform vec4 sunScreen;
uniform vec3 sunTint;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=vec4(0.);
  if(sunScreen.w<=0. || depth>=1.) return;
  vec2 delta=sunScreen.xy-uv;
  float r=length(delta*vec2(aspect,1.))*sunScreen.z;
  if (r>.54) return;
  // Stagger the samples across adjacent pixels so a branch cannot
  // generate a stack of identical silhouettes.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float lit=0.;
  for(int i=0;i<14;i++){
    float t=(float(i)+jitter)/14.;
    vec2 at=uv+delta*t;
    lit+=step(.9999999,readDepth(at))*(.45+1.1*t);
  }
  float falloff=(1.-smoothstep(.08,.54,r))/(1.+66.*r*r);
  float reach=smoothstep(.93,.998,depth);
  outputColor=vec4(sunTint*(sunScreen.w*falloff*lit*reach/14.),1.);
}`;

const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
export function projectScatter(camera,sun,cover,screen,tint) {
  screen.w=0;
  if (!sun || sun.y<=0 || sun.y>.57 || cover>=1) return;
  tint.copy(sun).transformDirection(camera.matrixWorldInverse);
  if (tint.z>=0) return;
  const p=camera.projectionMatrix.elements;
  const x=.5-.5*tint.x*p[0]/tint.z,y=.5-.5*tint.y*p[5]/tint.z;
  const entrance=smooth(0,.09,Math.min(x,y,1-x,1-y));
  const strength=entrance*smooth(0,.06,sun.y)*(1-smooth(.18,.57,sun.y))*(1-cover);
  screen.set(x,y,2/p[5],strength);
  tint.set(.29,.113+.24*sun.y,.035+.23*sun.y);
}

export function sunScatter(camera,sky) {
  const screen=new Vector4(0,0,0,0),tint=new Vector3();
  const effect=new Effect('SunScatter',SHADER,{
    attributes:EffectAttribute.DEPTH,blendFunction:BlendFunction.ADD,
    uniforms:new Map([['sunScreen',new Uniform(screen)],['sunTint',new Uniform(tint)]])
  });
  effect.update=()=>{const current=sky();projectScatter(camera,current?.sun,current?.cloudCover ?? 1,screen,tint);};
  return effect;
}
