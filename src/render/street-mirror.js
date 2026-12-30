// High tier: wet paving gives back what stands on the street. The paving writes how wet it is where other things write an alpha of one
// (ground-materials.js): up to a half a film on rough stone, from there to one water that stands. This looks along the mirrored ray in the
// picture and its depth, before the film curve. Standing water shows what it meets as a mirror does. A film follows every stone, and those
// tip the mirror toward the eye and away far more than sideways: what stands behind is drawn out into long soft upright streaks and only
// its colours come down the road. They are read from a small copy of the picture (softStreet). Nothing is kept from frame to frame.
import {HalfFloatType,LinearFilter,Matrix4,ShaderMaterial,Uniform,Vector2,Vector3,Vector4,WebGLRenderTarget} from 'three';
import {BlendFunction,Effect,EffectAttribute,Pass} from 'postprocessing';
import {carried} from './light-field.js';
import {env} from './environment.js';

export const STEPS=24,STREAK='12.';
/** How far the stones tip the film, in radians (the spread of their slopes), and how many ways of it are read. */
export const TIP=.095,WAYS=10;
const SHADER=/* glsl */`
uniform float smWet,smNight;
uniform sampler2D smGlow; // what shines in the picture, on its way through the bloom
uniform sampler2D smSoft; // the picture, small and drawn out upright
uniform float smRain;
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
  if (smWet<=0. || sheen<.006 || depth>=1.) return;
  float film=min(1.,sheen*2.),pool=max(0.,sheen*2.-1.);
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
  // Water's own reflectance.
  float shine=min(.74,.02+.98*pow(1.-face,5.));
  vec3 level=normalize(v-smUp*dot(v,smUp)),across=cross(level,smUp);
  float low_=asin(face);
  // Along the ray in the picture: steps of equal length there, distance by its reciprocal. For a film a flatter one is followed: it finds the foot
  // of whatever stands there, however low, and the streaks do not break off where the thing ends.
  vec3 ray_=pool>.003?r:level*cos(low_*.4)+smUp*sin(low_*.4);
  float reach=ray_.z>0.?min(260.,(d-.3)/ray_.z):260.;
  vec3 e=p+ray_*reach;
  vec3 a=vec3(uv,1./d),b=vec3(smSee(e),1./max(.2,-e.z)),way=b-a;
  vec2 room=mix((vec2(1.)-a.xy)/max(way.xy,vec2(1e-5)),-a.xy/min(way.xy,vec2(-1e-5)),lessThan(way.xy,vec2(0.)));
  float all=min(1.,min(room.x,room.y));
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float hitAt=-1.,before=0.,behind=-1.;
  bool under=false;
  int looks=0;bool grazed=false;
  float in_=2.5/max(1.,length(way.xy/texelSize));
  for (int i=0;i<${STEPS};i++) {
    // Short steps at first: near its foot a thing may be no taller than the corner of a bumper.
    float t=(float(i)+.7)/${STEPS}.;t*=(.4+.6*t)*all;
    vec3 q=a+way*t;
    float ray=1./q.z,there=smDist(q.xy);
    bool past=there<ray*.997-.03;
    if (!past) grazed=false;
    if (past && !under) {
      // Where exactly it went under: at a face it met, or at an edge it passes behind. Told by the spot itself, so that neighbours agree.
      float lo=before,hi=t;
      if (!grazed) for (int m=0;m<5;m++) {float c=(lo+hi)*.5;vec3 o=a+way*c;if (smDist(o.xy)<1./o.z*.997-.03) hi=c;else lo=c;}
      // (And a little way in: on the very edge half of what is read is still the road before it, and one column in three would call it a road.)
      // Only low over the road: there one ray also goes in half a metre behind the edge of a bumper or a sill and its neighbour a whole one, and both
      // have met the car. Higher up, among twigs, the edge itself is what tells.
      vec3 o=a+way*hi;
      float low=1.-smoothstep(.7,1.1,dot(smAt(o.xy,1./o.z)-p,smUp));
      o+=way*in_*low;
      // A road that climbs meets the ray too, and is no thing that stands on it: it says itself that it is wet.
      if (texture2D(inputBuffer,o.xy).a>.93) {
        // How deep it is behind what is seen there says whether it met that.
        if (1./o.z-smDist(o.xy)<.4+.035/o.z+3.*low) {hitAt=hi;break;}
        if (behind<0.) behind=hi;
      } else if (looks<2 && low>0.) {looks++;grazed=true;past=false;} // (it may only have grazed the edge of a tire: once or twice more, a step on)
    }
    under=past;before=t;
  }
  vec2 at;
  float far=260.;
  if (hitAt>=0.) {
    at=(a+way*hitAt).xy;
    far=abs(1./(a+way*hitAt).z-d);
  } else at=smSee(p+r*4000.);
  // Past the picture's edge: the air a little above the horizon, on that side.
  vec3 w=(vec4(r,0.)*smView).xyz;
  float side=.5+.5*dot(normalize(w.xz+1e-5),smSun),out_=hitAt>=0. || r.z>=0.?0.:smoothstep(-.02,.05,max(max(at.x-1.,-at.x),max(at.y-1.,-at.y)));
  if (r.z>=0. && hitAt<0.) out_=1.;
  vec3 air=mix(smAway,smToward,side*side),image=vec3(0.);
  if (pool>.003) {
    // Standing water is never quite still, least of all in rain. No noise in it: between two pixels of a puddle nothing may differ.
    float smear=.0025+.02*far/(far+14.)*(.35+.65*smRain);
    for (int i=0;i<5;i++) image+=min(texture2D(inputBuffer,clamp(at+vec2(0.,(float(i)-2.)*min(smear*.5,2.*texelSize.y)),texelSize,1.-texelSize)).rgb,vec3(mix(12.,3.,smNight)))*.2;
    image=mix(image,texture2D(smSoft,clamp(at,vec2(.003),vec2(.997))).rgb,clamp((smear-.003)*90.,0.,.85));
    image=mix(image,air,out_);
  }
  // The film: what it shows stands upright where the ray came to it, and is read up and down from its foot.
  vec3 thrown=vec3(0.);
  float stands=4000.,met=hitAt>=0.?hitAt:behind;
  if (met>=0.) {vec3 q=a+way*met;stands=max(.4,dot(smAt(q.xy,1./q.z)-p,level));}
  // From the highest way down: what stands on the street and hides the way above hides the gap beneath it too. A look under a car
  // ends at its underside; it does not go on to the bright end of the road, between one wheel and the next.
  float all_=0.,part=0.,open_=1.;
  vec3 shade=vec3(0.);
  for (int i=0;i<${WAYS};i++) {
    float x=1.-(float(i)+.5)/${WAYS}.*2.,tip=(1.35*x+.9*x*x*x)*${TIP},to=low_+tip,e=low_+2.*tip;
    if (to<.003 || e<.003) continue;
    float w=sin(to),f=w*min(.8,.02+.98*pow(1.-w,5.));
    vec3 to_=level+across*(fract(float(i)*.618+.31)-.5)*${(TIP*5).toFixed(3)}*face+smUp*tan(min(e,1.35)),q=p+to_*stands,got=vec3(0.);
    float gone=met<0.?1.:0.,under_=0.;
    if (gone<1.) {
      // As high as this it may stand no more (a kerb, a car): then what is seen is what lies far behind it.
      vec2 s=smSee(q);
      gone=q.z>-.05 || any(greaterThan(abs(s-.5),vec2(.5)))?1.:smoothstep(.1,.4,(smDist(s)+q.z)/-q.z);
      under_=gone*(1.-open_)*(1.-smoothstep(.5,.9,dot(to_,smUp)*stands));
      if (gone<1.) got=texture2D(smSoft,s).rgb*(1.-gone);
      if (gone<.5) shade=got/(1.-gone)*.5;
      got+=shade*under_;gone-=under_;open_=gone;
    }
    if (gone>0.) {
      q=p+to_*4000.;
      vec2 s=smSee(q),over=max(s-1.,-s);
      got+=gone*mix(texture2D(smSoft,clamp(s,vec2(.003),vec2(.997))).rgb,air,q.z>-.05?1.:smoothstep(0.,.4,max(over.x,over.y)));
    }
    thrown+=f*got;
    all_+=w;part+=f;
  }
  if (all_>0.) {thrown/=all_;part/=all_;}
  // Behind an edge close by nobody knows what a mirror would show: the film's soft picture stands in. Far off it is a gap in a crown, and what stands about it will do.
  if (pool>.003 && hitAt<0. && behind>=0.) image=mix(thrown/max(part,.01),image,smoothstep(3.,16.,abs(1./(a+way*behind).z-d)));
  // By night every lamp, sign and tail light draws a long streak over wet stone toward the eye: the stones tip the mirror up and
  // down far more than sideways. So the light is gathered from the mirrored point down past the
  // horizon: headlamps burn lower than the eye.
  if (smNight>.01) {
    // (Mirrored as if it were far off, whatever the ray met: a streak that asked would break wherever two neighbours met different things.)
    vec2 from=smSee(p+r*4000.);
    float low=smSee(p+level*4000.).y-.055,span=clamp(from.y-low,.02,.6);
    vec3 streak=vec3(0.);
    for (int i=0;i<24;i++) {
      float f=(float(i)+jitter)/24.,o=(f*f*1.12-.12*(1.-f)*(1.-f))*span;
      vec2 q=vec2(from.x,from.y-o);
      if (q.y<1.) streak+=texture2D(smGlow,q).rgb*exp(-4.*max(0.,o))*(f+.1)*span;
    }
    thrown+=min(streak*smNight*${STREAK},vec3(6.))*max(shine,part);
  }
  outputColor.rgb=mix(mix(inputColor.rgb,vec3(0.),film*part)+film*thrown,mix(inputColor.rgb,image,shine),pool);
}`;

/** The picture at a quarter of its breadth and an eighth of its height, and that blurred upright: what a film on the road is read from. Only while something is wet. */
class SoftStreet extends Pass {
  constructor() {
    super('SoftStreet');this.needsSwap=false;
    /** Go through it once though all is dry: view.js, while a place loads. Its two programs were first made as the road got wet, and the picture stood. */
    this.ahead=false;
    const make=()=>new WebGLRenderTarget(1,1,{type:HalfFloatType,minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:false});
    this.small=make();this.drawn=make();
    const material=(uniforms,main)=>new ShaderMaterial({toneMapped:false,depthTest:false,depthWrite:false,uniforms:{frame:{value:null},cell:{value:new Vector2()},...uniforms},
      vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform sampler2D frame;uniform vec2 cell;uniform float most;varying vec2 at;void main(){vec3 c=vec3(0.);'+main+'gl_FragColor=vec4(c,1.);}'});
    // A point without a number is left out (bloom-guard.js). By night a lamp counts for no more than a lit wall (most): its own light is laid on
    // as one smooth streak, and here every pixel that just misses it would stand black beside one that does not.
    this.shrink=material({most:{value:24}},'for (int y=0;y<4;y++) for (int x=0;x<2;x++) {vec3 q=texture2D(frame,at+(vec2(float(x),float(y))-vec2(.5,1.5))*2.*cell).rgb;c+=mix(vec3(0.),min(q,vec3(most)),lessThan(abs(q),vec3(65504.)))*.125;}');
    this.draw=material({},'float n=0.;for (int i=-4;i<=4;i++) {float w=exp(-float(i*i)*.11);c+=texture2D(frame,at+vec2(0.,float(i)*cell.y)).rgb*w;n+=w;}c/=n;');
  }
  setSize(w,h) {for (const t of [this.small,this.drawn]) t.setSize(Math.max(1,w>>2),Math.max(1,h>>3));this.shrink.uniforms.cell.value.set(1/w,1/h);this.draw.uniforms.cell.value.set(1/this.small.width,1/this.small.height);}
  render(renderer,input) {
    if (env.uWet.value<=.004 && !this.ahead) return;
    this.shrink.uniforms.most.value=24*(1.5/24)**env.uNight.value;
    for (const [m,from,to] of [[this.shrink,input,this.small],[this.draw,this.small,this.drawn]]) {
      m.uniforms.frame.value=from.texture;this.fullscreenMaterial=m;
      renderer.setRenderTarget(to);renderer.render(this.scene,this.camera);
    }
  }
  dispose() {for (const o of [this.small,this.drawn,this.shrink,this.draw]) o.dispose();super.dispose();}
}

/** The pass that makes the small copy (before the effect), and the effect. */
export function streetMirror(camera,glow) {
  const soft=new SoftStreet(),rain=new Uniform(0);
  const up=new Vector3(),lens=new Vector4(),sun=new Vector2(),away=new Vector3(),toward=new Vector3(),view=new Matrix4(),wet=new Uniform(0),night=new Uniform(0),shine=new Uniform(null);
  const effect=new Effect('StreetMirror',SHADER,{attributes:EffectAttribute.DEPTH,blendFunction:BlendFunction.SRC,
    uniforms:new Map([['smWet',wet],['smNight',night],['smGlow',shine],['smSoft',new Uniform(soft.drawn.texture)],['smRain',rain],['smUp',new Uniform(up)],['smLens',new Uniform(lens)],['smSun',new Uniform(sun)],['smAway',new Uniform(away)],['smToward',new Uniform(toward)],['smView',new Uniform(view)]])});
  effect.update=()=>{
    wet.value=env.uWet.value>.004?1:0;rain.value=env.uRain.value;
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
  return {soft,effect};
}
