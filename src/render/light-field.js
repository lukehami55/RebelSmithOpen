// Lamplight after dark, for every lit material at once. Each lamp, headlight and lit canopy is drawn from above into a
// small map of the ground about the viewer; the light loop (chunks.js) reads it back, so streets, walls, crowns, cars and
// people are lit by the same lamp, light adds up before the picture is toned, and no card lies on anything.
// Costs nothing by day. Texels are fixed to the world, so a pool never swims.
import * as THREE from 'three';
import {env} from './environment.js';

export const FIELD=896;
const TEXELS=896,STEP=16;
// Above the lamps' square, a strip of the same map holds the shelter (season-shelter.js): SHELTER metres a side about the eye.
export const SHELTER=512,ROWS=TEXELS+SHELTER,SHELTER_AT=(FIELD-SHELTER)/2;
// A light with no strength: three carries its colour, and two textures, to every lit material (see chunks.js).
const slots=Array.from({length:8},()=>{const l=new THREE.RectAreaLight(0xffffff,1,.01,.01);l.name='uniform carrier';return l;});
/** Values every lit material reads: 0 and 1 the sky a little above the horizon (away from the sun, toward it); 2 the light field's place; 3 lamps on, shelter drawn,
 *  the sun's bearing; 4 to 7 the season (season.js). */
export const carried=slots.map(l=>l.color);

const VERTEX=/* glsl */`
in vec3 position;
in vec4 place;in vec4 tone;in vec4 aim;
uniform vec3 field;uniform float night;
out vec2 vAt;out vec4 vTone;flat out vec4 vPlace;flat out vec4 vAim;
void main() {
  vTone=vec4(tone.rgb*night,tone.a);vPlace=place;vAim=aim;
  vec2 q=position.xz*2.;
  // A beam's card runs from the bumper forward; a lamp's is centred beneath it; an aimed lamp's about where it is aimed.
  vec2 at=aim.z>1.5?aim.xy*aim.w+q*place.w:aim.z>0.?vec2(aim.y,-aim.x)*q.x*place.w*.3+aim.xy*(q.y*.5+.5)*place.w:q*place.w;
  vAt=place.xz+at;
  gl_Position=vec4((vAt-field.xy)/${FIELD.toFixed(1)}*2.-1.,0.,1.);
}`;
const FRAGMENT=/* glsl */`
precision highp float;
in vec2 vAt;in vec4 vTone;flat in vec4 vPlace;flat in vec4 vAim;
uniform vec3 field;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {
  vec2 to=vPlace.xz-vAt;
  float d=length(to),w;
  if (vAim.z>1.5) {
    // Aimed: brightest where it is pointed, long ahead, short behind, and a little spill at the foot of the pole.
    float s=dot(-to,vAim.xy),x=dot(-to,vec2(vAim.y,-vAim.x)),t=vAim.w,q=distance(vAt,vPlace.xz+vAim.xy*t)/vPlace.w;
    if (q>=1.) discard;
    float along=s>t?max(vPlace.w*.55,t*.6):max(vPlace.w*.28,t*.6),across=vPlace.w*.49+max(0.,s)*.3;
    q=1.-q*q;
    vec2 delta=vec2((s-t)/along,x/across);
    w=(exp(-dot(delta,delta))+.12*exp(-d*d/(vTone.w*vTone.w*.4)))*q*q;
    // A wall fixture has no rear lobe. Fade over one texel at the threshold.
    if (vAim.z>2.5) w*=smoothstep(-.65,.35,s);
  } else if (vAim.z>0.) {
    // Two overlapping lobes, brightest some metres out, under the dipped cut-off. Never narrower than the map can hold.
    float s=dot(-to,vAim.xy)/vPlace.w,x=dot(-to,vec2(vAim.y,-vAim.x));
    if (s<0. || s>1.) discard;
    float wide=1.4+s*5.2;
    vec2 lobes=(x+vec2(-.65,.65))/wide;
    vec2 light=exp(-lobes*lobes);
    w=(light.x+light.y)*.5*smoothstep(.01,.13,s)*pow(1.-s,1.5)*1.25;
  } else {
    float q=d/vPlace.w;
    if (q>=1.) discard;
    // Falls as the square of the distance to the lens, windowed to end softly.
    float e=d/vTone.w;
    q=1.-q*q;
    w=q*q/(1.+e*e*(.55+.3*e));
  }
  float l=(vTone.r+vTone.g+vTone.b)/3.*w;
  outA=vec4(vTone.rgb*w,l*(vPlace.y-field.z));
  outB=vec4(to/max(d,.01)*l,d*l,l*vTone.w);
}`;

export function createLightField({renderer,scene}) {
  const target=new THREE.WebGLRenderTarget(TEXELS,ROWS,{count:2,type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
  THREE.UniformsLib.LTC_FLOAT_1=THREE.UniformsLib.LTC_HALF_1=target.textures[0];
  THREE.UniformsLib.LTC_FLOAT_2=THREE.UniformsLib.LTC_HALF_2=target.textures[1];
  scene.add(...slots);
  const uniforms={field:{value:new THREE.Vector3()},night:env.uNight},geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERTEX,fragmentShader:FRAGMENT,uniforms,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,transparent:true});
  const mesh=new THREE.Mesh(geometry,material),own=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  mesh.frustumCulled=false;
  own.add(mesh);
  let capacity=0,data=null,buffer=null,count=0,fixed=0,clear=true,shelter=null;
  function room(n) {
    if (n<=capacity) return;
    capacity=Math.max(512,n*2);
    const old=data;
    data=new Float32Array(capacity*12);
    if (old) data.set(old);
    buffer?.dispose?.();
    buffer=new THREE.InstancedInterleavedBuffer(data,12,1);
    buffer.setUsage(THREE.DynamicDrawUsage);
    ['place','tone','aim'].forEach((name,i)=>geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,4,i*4)));
  }
  room(1);
  const put=(x,y,z,r,rgb,k,high,ux,uz,beam,throw_=0)=>{
    room(count+1);
    data.set([x,y,z,r,rgb[0]*k,rgb[1]*k,rgb[2]*k,high,ux,uz,beam,throw_],count++*12);
  };
  const saved=new THREE.Color();
  // Each pass draws, and clears, only its own part of the map.
  const region=(x,y,w,h)=>{target.viewport.set(x,y,w,h);target.scissor.set(x,y,w,h);target.scissorTest=true;};
  return {
    /** Lamps that stand still: replaced as a whole. list of {x,y,z (the lens),r,high (above its ground),rgb,k}, aimed ones with {ux,uz,throw,wall?}. */
    still(list) {
      count=0;
      for (const l of list) put(l.x,l.y,l.z,l.r,l.rgb,l.k,l.high,l.ux ?? 0,l.uz ?? 0,l.wall?3:l.throw?2:0,l.throw ?? 0);
      fixed=count;
    },
    /** What draws the shelter strip: draw(renderer,x,z,y) -> whether anything shelters there (season-shelter.js). */
    set shelter(s) {shelter=s;},
    /** Once a frame, before the scene is drawn. */
    update(eye) {
      const on=env.uNight.value>.02,weather=carried[6].r>.5 || carried[5].r>.004;
      const x=Math.round(eye.x/STEP)*STEP-FIELD/2,z=Math.round(eye.z/STEP)*STEP-FIELD/2,y=Math.round(eye.y/64)*64;
      if (on || weather) {uniforms.field.value.set(x,z,y);carried[2].setRGB(x,z,y);}
      let under=0;
      if (weather && shelter) {
        region(0,TEXELS,SHELTER,SHELTER);
        under=shelter.draw(renderer,target,x+SHELTER_AT,z+SHELTER_AT,y)?1:0;
      }
      carried[3].setRGB(on?1:0,under,carried[3].b);
      region(0,0,TEXELS,TEXELS);
      if (!on) {
        if (!clear) {clear=true;renderer.setRenderTarget(target);renderer.clear();renderer.setRenderTarget(null);}
        return;
      }
      clear=false;
      count=fixed;
      for (const b of env.beams) put(b.x,b.y,b.z,b.reach,b.rgb,b.k,b.high ?? 2.6,b.ux,b.uz,1);
      for (const g of env.glows) put(g.x,g.y,g.z,g.r,g.rgb,g.k,g.high ?? 2,0,0,0);
      geometry.instanceCount=count;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0,count*12);
      buffer.needsUpdate=true;
      const {autoClear,toneMapping}=renderer,shadows=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha();
      renderer.getClearColor(saved);
      renderer.shadowMap.autoUpdate=false;
      renderer.autoClear=true;
      renderer.setClearColor(0x000000,0);
      renderer.setRenderTarget(target);
      renderer.render(own,camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(saved,alpha);
      Object.assign(renderer,{autoClear,toneMapping});
      renderer.shadowMap.autoUpdate=shadows;
    },
  };
}

/** GLSL for chunks.js: the light of every lamp at a point, in the light loop. Needs lights_pars_begin. */
export const LAMP_LIGHT=/* glsl */`
#if NUM_RECT_AREA_LIGHTS > 3
  vec3 lampLight( vec3 viewPoint, vec3 n ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/FIELD).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(TEXELS/ROWS).toFixed(9)};
    vec4 a = textureLod( ltc_1, at, 0.0 );
    float l = ( a.r + a.g + a.b ) / 3.0;
    if ( l < .0015 ) return vec3( 0.0 );
    vec4 b = textureLod( ltc_2, at, 0.0 ) / l;
    vec3 wn = ( vec4( n, 0.0 ) * viewMatrix ).xyz;
    float above = a.a / l + rectAreaLights[ 2 ].color.z - p.y;
    // Lamps are cut off upward: what stands higher than the lens gets none of it.
    // Nor what lies well below the ground the lamps stand on: the road under a bridge, the floor under a deck lamp.
    float high = b.w;
    float under = smoothstep( -.5, .7, above ) * ( 1.0 - smoothstep( 17.0, 25.0, above ) ) * ( 1.0 - smoothstep( high + 1.8, high + 4.5, above ) );
    vec3 to = normalize( vec3( b.x * b.z, max( above, .5 ), b.y * b.z ) );
    // Where pools pile up (a lit field, a lot under many heads) the eye takes them in as a film does: a soft shoulder, never white, the hue kept.
    float most = max( a.r, max( a.g, a.b ) ), over = max( 0.0, most - .7 );
    a.rgb *= ( .7 + over / ( 1.0 + over * .9 ) ) / max( most, .7 );
    // A small bounce off the pavement picks out curb faces and people under a lamp.
    // Keep the pool underfoot unchanged and limit headlight glare on walls.
    float wrap = .16 + .09 * ( 1.0 - abs( wn.y ) );
    return a.rgb * rim * under * max( 0.0, mix( dot( wn, to ), 1.0, wrap ) ) / max( .41, to.y * .84 + .16 );
  }
#endif
`;
