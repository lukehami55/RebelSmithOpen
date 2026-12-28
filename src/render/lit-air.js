// High tier: by night the lamps of a street light the fog, or the falling snow, that stands in their light. A look from the eye to what
// each pixel shows goes through that air in a few steps and gathers what the map of lamp light (light-field.js) says is there, so a lit
// street glows between its houses and a field beyond the last lamp stays dark. Nothing is read in clear air or by day.
import {Matrix4,Uniform,Vector2,Vector3,Vector4} from 'three';
import {BlendFunction,Effect,EffectAttribute} from 'postprocessing';
import {carried,FIELD,ROWS,shelterMap} from './light-field.js';
import {env} from './environment.js';

export const LOOKS=12,FAR=130;
const SHADER=/* glsl */`
uniform float laGlow,laThick;
uniform sampler2D laMap;
uniform vec3 laPlace,laEye;
uniform vec2 laScale;
uniform vec4 laLens;
uniform mat4 laTurn;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=inputColor;
  if (laGlow<=0.) return;
  float d=min(4000.,laLens.w/(depth*2.-1.+laLens.z));
  vec3 way=(laTurn*vec4((uv*2.-1.)/laLens.xy,-1.,0.)).xyz;
  float each=length(way),reach=min(d*each,${FAR}.);
  way/=each;
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),was=0.;
  vec3 sum=vec3(0.);
  for (int i=0;i<${LOOKS};i++) {
    // Short steps near the eye, longer ones far off.
    float next=(float(i)+1.)/${LOOKS}.;next=next*(.35+.65*next)*reach;
    float s=mix(was,next,.25+.5*jitter);
    vec3 p=laEye+way*s;
    vec2 at=(p.xz-laPlace.xy)*laScale;
    if (all(greaterThan(at,vec2(.02))) && all(lessThan(at,vec2(.98)))) {
      vec4 q=textureLod(laMap,vec2(at.x,at.y*${(FIELD/ROWS).toFixed(6)}),0.);
      float lens=q.a/max((q.r+q.g+q.b)/3.,.002)+laPlace.z;
      // Full below the lens, and some of it above: fog hands light on.
      sum+=min(q.rgb,vec3(1.6))*(.22+.78*smoothstep(-2.5,1.,lens-p.y))*exp(-max(0.,p.y-lens)*.11-s*laThick)*(next-was);
    }
    was=next;
  }
  outputColor.rgb+=sum*laGlow;
}`;

export function litAir(camera) {
  const glow=new Uniform(0),thick=new Uniform(0),map=new Uniform(null),place=new Vector3(),eye=new Vector3(),lens=new Vector4(),turn=new Matrix4();
  const effect=new Effect('LitAir',SHADER,{attributes:EffectAttribute.DEPTH,blendFunction:BlendFunction.SRC,uniforms:new Map([['laGlow',glow],['laThick',thick],['laMap',map],
    ['laPlace',new Uniform(place)],['laEye',new Uniform(eye)],['laScale',new Uniform(new Vector2(1/FIELD,1/FIELD))],['laLens',new Uniform(lens)],['laTurn',new Uniform(turn)]])});
  effect.update=()=>{
    const {x,y}=env.uVeil.value,on=carried[3].r>.5 && shelterMap.value?env.uNight.value*Math.max(0,x-.25)/.75:0;
    glow.value=on*Math.max(y,.004)*.42;thick.value=y;map.value=shelterMap.value;
    if (!on) return;
    place.setFromColor(carried[2]);eye.setFromMatrixPosition(camera.matrixWorld);turn.copy(camera.matrixWorld);
    const e=camera.projectionMatrix.elements;
    lens.set(e[0],e[5],e[10],e[14]);
  };
  return effect;
}
