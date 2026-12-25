// High tier: wet paving mirrors what stands on the street. The paving writes how wet it is where other things write an alpha of one
// (ground-materials.js); this looks along each mirrored ray in the picture and its depth, before the film curve. A ray that meets
// nothing sees the sky in the picture, or, past its edge, the air above the horizon. Nothing is kept from frame to frame.
import {Matrix4,Uniform,Vector2,Vector3,Vector4} from 'three';
import {BlendFunction,Effect,EffectAttribute} from 'postprocessing';
import {carried} from './light-field.js';
import {env} from './environment.js';

export const STEPS=26,STREAK='4.8';
const SHADER=/* glsl */`
uniform float smWet,smNight;
uniform sampler2D smGlow; // what shines in the picture, on its way through the bloom
uniform vec3 smUp;
uniform vec4 smLens; // projection: x and y scale, then the two that make depth
uniform vec2 smSun;
uniform vec3 smAway,smToward;
uniform mat4 smView;
float smDist(vec2 uv){return smLens.w/(readDepth(uv)*2.-1.+smLens.z);}
vec3 smAt(vec2 uv,float d){return vec3((uv*2.-1.)/smLens.xy*d,-d);}
vec2 smSee(vec3 p){return p.xy*smLens.xy/max(1e-3,-p.z)*.5+.5;}
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=vec4(inputColor.rgb,1.);
  float sheen=1.-inputColor.a;
  if (smWet<=0. || sheen<.012 || depth>=1.) return;
  float d=smDist(uv);
  vec3 p=smAt(uv,d);
  // The lie of the paving, from the depth about it. What does not lie flat is something else.
  vec2 s=texelSize*2.;
  vec3 px=smAt(uv+vec2(s.x,0.),smDist(uv+vec2(s.x,0.)))-p,nx=p-smAt(uv-vec2(s.x,0.),smDist(uv-vec2(s.x,0.)));
  vec3 py=smAt(uv+vec2(0.,s.y),smDist(uv+vec2(0.,s.y)))-p,ny=p-smAt(uv-vec2(0.,s.y),smDist(uv-vec2(0.,s.y)));
  vec3 n=normalize(cross(abs(px.z)<abs(nx.z)?px:nx,abs(py.z)<abs(ny.z)?py:ny));
  float flat_=dot(n,smUp);
  if (flat_<.55) return;
  n=flat_>.9?normalize(mix(n,smUp,smoothstep(20.,60.,d))):smUp;
  vec3 v=p/length(p),r=reflect(v,n);
  float face=clamp(-dot(v,n),0.,1.);
  // Water's own reflectance; far off the stones that stand out of the film break it up.
  float shine=min(.74,.02+.98*pow(1.-face,5.))*min(1.,sheen);
  // Along the ray in the picture: steps of equal length there, distance by its reciprocal.
  float reach=r.z>0.?min(260.,(d-.3)/r.z):260.;
  vec3 e=p+r*reach;
  vec3 a=vec3(uv,1./d),b=vec3(smSee(e),1./max(.2,-e.z)),way=b-a;
  vec2 room=mix((vec2(1.)-a.xy)/max(way.xy,vec2(1e-5)),-a.xy/min(way.xy,vec2(-1e-5)),lessThan(way.xy,vec2(0.)));
  float all=min(1.,min(room.x,room.y));
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float last=d,hitAt=-1.,before=0.;
  for (int i=0;i<${STEPS};i++) {
    float t=(float(i)+.35+.65*jitter)/${STEPS}.*all;
    vec3 q=a+way*t;
    float ray=1./q.z,there=smDist(q.xy);
    if (there<ray*.997-.03 && there+.7+.02*there>last) {hitAt=t;break;}
    before=t;last=ray;
  }
  vec2 at;
  float far=260.;
  if (hitAt>=0.) {
    float lo=before,hi=hitAt;
    for (int i=0;i<4;i++) {float m=(lo+hi)*.5;vec3 q=a+way*m;if (smDist(q.xy)<1./q.z*.997-.03) hi=m;else lo=m;}
    at=(a+way*hi).xy;
    far=abs(1./(a+way*hi).z-d);
  } else at=smSee(p+r*4000.);
  // The film is never quite still or whole: the image is drawn out toward the eye, more the farther off what it shows.
  float smear=(.0025+.02*far/(far+14.))*(1.3-sheen);
  vec3 image=vec3(0.);
  for (int i=0;i<5;i++) {
    vec2 o=vec2((fract(jitter*7.3+float(i)*.618)-.5)*.16,(float(i)+jitter-2.5)*.5)*smear;
    image+=min(texture2D(inputBuffer,clamp(at+o,texelSize,1.-texelSize)).rgb,vec3(12.));
  }
  image*=.2;
  // Past the picture's edge: the air a little above the horizon, on that side.
  vec3 w=(vec4(r,0.)*smView).xyz;
  float side=.5+.5*dot(normalize(w.xz+1e-5),smSun),out_=hitAt>=0. || r.z>=0.?0.:smoothstep(-.02,.05,max(max(at.x-1.,-at.x),max(at.y-1.,-at.y)));
  if (r.z>=0. && hitAt<0.) out_=1.;
  image=mix(image,mix(smAway,smToward,side*side),out_);
  // By night every lamp, sign and tail light draws a long streak over wet stone toward the eye: the stones tip the mirror up and
  // down far more than sideways. So the light is gathered from the mirrored point down past the
  // horizon: headlamps burn lower than the eye.
  if (smNight>.01) {
    vec3 level=r-smUp*dot(r,smUp);
    float low=smSee(p+level/max(1e-3,length(level))*4000.).y-.055,span=clamp(at.y-low,.02,.6),add=0.;
    vec3 streak=vec3(0.);
    for (int i=0;i<18;i++) {
      float f=(float(i)+jitter)/18.,o=(f*f*1.12-.12*(1.-f)*(1.-f))*span;
      vec2 q=vec2(at.x,at.y-o);
      if (q.y<1.) streak+=texture2D(smGlow,q).rgb*exp(-4.*max(0.,o))*(f+.1)*span;
    }
    image+=min(streak*smNight*${STREAK},vec3(6.));
  }
  outputColor.rgb=mix(inputColor.rgb,image,shine);
}`;

export function streetMirror(camera,glow) {
  const up=new Vector3(),lens=new Vector4(),sun=new Vector2(),away=new Vector3(),toward=new Vector3(),view=new Matrix4(),wet=new Uniform(0),night=new Uniform(0),shine=new Uniform(null);
  const effect=new Effect('StreetMirror',SHADER,{attributes:EffectAttribute.DEPTH,blendFunction:BlendFunction.SRC,
    uniforms:new Map([['smWet',wet],['smNight',night],['smGlow',shine],['smUp',new Uniform(up)],['smLens',new Uniform(lens)],['smSun',new Uniform(sun)],['smAway',new Uniform(away)],['smToward',new Uniform(toward)],['smView',new Uniform(view)]])});
  effect.update=()=>{
    wet.value=env.uWet.value>.004?1:0;
    // An eighth of the picture's size: a lamp is then as tall as the step between two reads and its streak has no beads.
    night.value=env.uNight.value;shine.value=(glow.mipmapBlurPass?.downsamplingMipmaps[2] ?? glow).texture;
    if (!wet.value) return;
    const e=camera.projectionMatrix.elements;
    lens.set(e[0],e[5],e[10],e[14]);
    view.copy(camera.matrixWorldInverse);
    up.set(0,1,0).transformDirection(view);
    away.setFromColor(carried[0]);toward.setFromColor(carried[1]);
    sun.set(Math.cos(carried[3].b),Math.sin(carried[3].b));
  };
  return effect;
}
