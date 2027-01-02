// Lamplight after dark, for every lit material at once. Each lamp, headlight and lit canopy is drawn from above into a
// small map of the ground about the viewer; the light loop (chunks.js) reads it back, so streets, walls, crowns, cars and
// people are lit by the same lamp, light adds up before the picture is toned, and no card lies on anything.
// Costs nothing by day. Texels are fixed to the world, so a pool never swims.
import * as THREE from 'three';
import {env} from './environment.js';
import {LAMP_HOURS} from './lamp-hours.js';
import {BUILDING_HASH,WINDOW_LIGHT,SHOP_LIGHT} from '../gen/buildings/shaders/common.js';

export const FIELD=896;
const TEXELS=896,STEP=16;
// Above the lamps' square, a strip of the same map holds the shelter (season-shelter.js): SHELTER metres a side about the eye.
export const SHELTER=512,ROWS=TEXELS+SHELTER,SHELTER_AT=(FIELD-SHELTER)/2;
// A light with no strength: three carries its colour, and two textures, to every lit material (see chunks.js).
const slots=Array.from({length:10},()=>{const l=new THREE.RectAreaLight(0xffffff,1,.01,.01);l.name='uniform carrier';return l;});
/** Values every lit material reads: 0 and 1 the sky a little above the horizon (away from the sun, toward it); 2 the light field's place; 3 lamps on, shelter drawn,
 *  the sun's bearing; 4 to 7 the season (season.js); 8 where the bounce field lies (bounce-field.js), 9 what the probe has from the ground, 0 while there is no such field. */
export const carried=slots.map(l=>l.color);
// The same atlas is available to unlit particles without adding a texture to lit materials.
export const shelterMap={value:null};
export const SHELTER_GLSL=/* glsl */`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${SHELTER_AT.toFixed(1)};
  float edge=max(abs(at.x-${SHELTER/2}.),abs(at.y-${SHELTER/2}.));
  if(edge>=${(SHELTER*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${TEXELS}.))/vec2(${TEXELS}.,${ROWS}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${(SHELTER*.38).toFixed(1)},${(SHELTER*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`;

// Nine angles in bumper space. Intersect the opaque wall edges once per beam,
// keeping undisturbed lobes on either side of an obstruction. Lens height is
// distinct from the taller virtual source used to light the face of the wall.
const SPLAY=.12;
export function beamStops(world,b,out=new Float32Array(9),offset=0) {
  const {x,z,ux,uz,reach}=b,y=b.lensY ?? b.y-(b.high ?? 2.6)+.82;
  out.fill(reach,offset,offset+9);
  if (!world?.colliders) return out;
  const mid=reach*.5;
  for (const c of world.colliders(x+ux*mid,z+uz*mid,mid*1.17,true)) {
    if (c.gone || c.type!=='prism' || c.material==='glass' || c.y0>y || c.y1<y ||
        !(c.kind==='building' || c.kind==='wall' || c.kind==='poolwall')) continue;
    const ring=c.ring;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const a=ring[j],p=ring[i],ax=a[0]-x,az=a[1]-z,dx=p[0]-a[0],dz=p[1]-a[1];
      const s=ax*ux+az*uz,t=ax*uz-az*ux,ds=dx*ux+dz*uz,dt=dx*uz-dz*ux;
      if (Math.max(s,s+ds)<0 || Math.min(s,s+ds)>reach || Math.min(t,t+dt)>reach*.3 || Math.max(t,t+dt)<-reach*.3) continue;
      for (let k=0;k<9;k++) {
        const slope=(k-4)*SPLAY,q=(s*slope-t)/(dt-ds*slope);
        if (!(q>=0 && q<=1)) continue;
        const d=s+ds*q;
        if (d>=0 && d<out[offset+k]) out[offset+k]=d;
      }
    }
  }
  return out;
}

const VERTEX=/* glsl */`
${BUILDING_HASH}
${WINDOW_LIGHT}
${SHOP_LIGHT}
${LAMP_HOURS}
in vec3 position;
in vec4 place;in vec4 tone;in vec4 aim;
in vec4 stopsA;in vec4 stopsB;
flat out vec4 vStopsA;flat out vec4 vStopsB;
uniform vec3 field;uniform float night;
out vec2 vAt;out vec4 vTone;flat out vec4 vPlace;flat out vec4 vAim;
void main() {
  // The last beam stop of a lamp that stands still carries its turn (lamp-hours.js); headlamps, fires and shops go by the night alone.
  bool beam=aim.z>.5 && aim.z<1.5;
  vTone=vec4(tone.rgb*(beam || stopsB.w<0.?night:lampOn(stopsB.w,night)),tone.a);vPlace=place;vAim=aim;
  // The store's own window shader sets its hours. The first unused
  // beam-stop component carries the same suite number for these cards.
  if (aim.z>3.5) {
    float k=shopLight(stopsA.x,shopTrade(stopsA.x));
    if (aim.z>4.5) k=mix(.38,.93,tenantLight(shopTrade(stopsA.x),true));
    vTone.rgb*=k;
  }
  vStopsA=stopsA;vStopsB=stopsB;
  vec2 q=position.xz*2.;
  // A beam's card runs from the bumper forward; a lamp's is centred beneath it; an aimed lamp's about where it is aimed.
  vec2 at=aim.z>1.5?aim.xy*aim.w+q*place.w:aim.z>0.?vec2(aim.y,-aim.x)*q.x*place.w*.3+aim.xy*(q.y*.5+.5)*place.w:q*place.w;
  if (aim.z>1.5) {
    // A street arm points *across* the road. Hold the long axis along
    // the kerb and limit spill behind the head. Reuse the unused beam
    // stops for the projection and falloff of each fixed lens.
    bool road=aim.z==2.25;
    if (road) at=vec2(aim.y,-aim.x)*q.x*place.w+aim.xy*(aim.w+q.y*place.w*.68);
    vStopsA.xyz=vec3(road?1./.68:1.,max(place.w*(road?.40:.55),aim.w*.6),max(place.w*(road?.19:.28),aim.w*.6));
  }
  vAt=place.xz+at;
  gl_Position=vec4((vAt-field.xy)/${FIELD.toFixed(1)}*2.-1.,0.,1.);
}`;
const FRAGMENT=/* glsl */`
precision highp float;
in vec2 vAt;in vec4 vTone;flat in vec4 vPlace;flat in vec4 vAim;
flat in vec4 vStopsA;flat in vec4 vStopsB;
float stopAt(int i){return i==0?vAim.w:i<=4?vStopsA[i-1]:vStopsB[i-5];}
uniform vec3 field;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {
  vec2 to=vPlace.xz-vAt;
  float d=length(to),w;
  if (vAim.z>1.5) {
    // Aimed: brightest where it is pointed, long ahead, short behind, and a little spill at the foot of the pole.
    float s=dot(-to,vAim.xy),x=dot(-to,vec2(vAim.y,-vAim.x)),t=vAim.w;
    float q=length(vec2((s-t)*vStopsA.x,x))/vPlace.w;
    if (q>=1.) discard;
    float along=s>t?vStopsA.y:vStopsA.z,across=vPlace.w*.49+max(0.,s)*.3;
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
    // A dipped lamp has no edge on the road: round the bright middle lies a wide, weak spread, and ahead it thins out long before the
    // cut-off. Its card ends at .3 of its reach to either side, where the spread is nothing.
    float rim=x/(vPlace.w*.3),spread=exp(-abs(x)/(2.2+s*9.))*(1.-rim*rim)*(1.-rim*rim);
    w=(.35*(light.x+light.y)+.24*spread)*smoothstep(.01,.13,s)*pow(1.-s,1.5)*(1.25-.25*smoothstep(.35,.8,s));
    // Keep the wall lit. Blend visibility (not range) at the edges of doorways.
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${SPLAY}),0.,7.999);
    int i=int(ray);
    vec2 blocked=smoothstep(vec2(.22),vec2(1.05),ahead-vec2(stopAt(i),stopAt(i+1)));
    w*=1.-mix(blocked.x,blocked.y,fract(ray));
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

export function createLightField({renderer,scene,world}) {
  const target=new THREE.WebGLRenderTarget(TEXELS,ROWS,{count:2,type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
  THREE.UniformsLib.LTC_FLOAT_1=THREE.UniformsLib.LTC_HALF_1=target.textures[0];
  shelterMap.value=target.textures[0];
  THREE.UniformsLib.LTC_FLOAT_2=THREE.UniformsLib.LTC_HALF_2=target.textures[1];
  scene.add(...slots);
  const uniforms={field:{value:new THREE.Vector3()},night:env.uNight,uHour:env.uHour},geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERTEX,fragmentShader:FRAGMENT,uniforms,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,transparent:true});
  const mesh=new THREE.Mesh(geometry,material),own=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  mesh.frustumCulled=false;
  own.add(mesh);
  const stride=20;
  // What is drawn into the map is linked while the place is made, not at the first dusk or shower. (The target counts: three picks a
  // program by what it draws into.)
  const link=(root,eye)=>{renderer.setRenderTarget(target);renderer.compile?.(root,eye);renderer.setRenderTarget(null);};
  let bounce=null;
  let capacity=0,data=null,buffer=null,count=0,fixed=0,clear=true,shelter=null,uploadFixed=true;
  function room(n) {
    if (n<=capacity) return;
    capacity=Math.max(512,n*2);
    const old=data;
    data=new Float32Array(capacity*stride);
    if (old) data.set(old);
    // Three caches the maximum instance count with the geometry. A
    // larger neighbourhood needs a new limit and a full first upload.
    if (buffer) geometry.dispose();
    uploadFixed=true;
    buffer=new THREE.InstancedInterleavedBuffer(data,stride,1);
    buffer.setUsage(THREE.DynamicDrawUsage);
    ['place','tone','aim','stopsA','stopsB'].forEach((name,i)=>geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,4,i*4)));
  }
  room(1);
  link(own,camera);
  const put=(x,y,z,r,rgb,k,high,ux,uz,beam,throw_=0)=>{
    room(count+1);
    data.set([x,y,z,r,rgb[0]*k,rgb[1]*k,rgb[2]*k,high,ux,uz,beam,throw_],count*stride);
    data[++count*stride-1]=-1;
  };
  const saved=new THREE.Color();
  // Each pass draws, and clears, only its own part of the map.
  const region=(x,y,w,h)=>{target.viewport.set(x,y,w,h);target.scissor.set(x,y,w,h);target.scissorTest=true;};
  return {
    /** Lamps that stand still: replaced as a whole. list of {x,y,z (the lens),r,high (above its ground),rgb,k}, aimed ones with {ux,uz,throw,wall?}. */
    still(list) {
      count=0;
      for (const l of list) {
        const style=l.suite!=null?(l.lobby?5:4):l.wall?3:l.road?2.25:l.throw?2:0;
        put(l.x,l.y,l.z,l.r,l.rgb,l.k,l.high,l.ux ?? 0,l.uz ?? 0,style,l.throw ?? 0);
        if (l.suite!=null) data[count*stride-8]=l.suite;
        else if (l.turn!==undefined) data[count*stride-1]=l.turn;
      }
      fixed=count;
      env.town.value=1-Math.exp(-count/70);
      uploadFixed=true;
    },
    /** What draws the shelter strip: draw(renderer,x,z,y) -> whether anything shelters there (season-shelter.js). */
    set shelter(s) {shelter=s;s?.link?.(link);},
    /** What draws the light of ground and walls by day into its corner of the map: make({renderer,world,target,place}). */
    bounce(make) {bounce=make({renderer,world,target,place:carried[8]});bounce.link?.(link);return bounce;},
    /** Once a frame, before the scene is drawn. */
    update(eye) {
      const on=env.uNight.value>.02,weather=on || carried[6].r>.5 || carried[5].r>.004 || env.uRain.value>0;
      const x=Math.round(eye.x/STEP)*STEP-FIELD/2,z=Math.round(eye.z/STEP)*STEP-FIELD/2,y=Math.round(eye.y/64)*64;
      if (weather) {uniforms.field.value.set(x,z,y);carried[2].setRGB(x,z,y);}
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
      for (const b of env.beams) {
        put(b.x,b.y,b.z,b.reach,b.rgb,b.k,b.high ?? 2.6,b.ux,b.uz,1);
        beamStops(world,b,data,count*stride-9);
      }
      for (const g of env.glows) put(g.x,g.y,g.z,g.r,g.rgb,g.k,g.high ?? 2,0,0,0);
      geometry.instanceCount=count;mesh.visible=count>0;
      // Moving beams never modify the fixed prefix. Position, time of
      // day and dusk weight change in uniforms, not in the lamp records.
      const first=uploadFixed?0:fixed;
      if (count>first) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(first*stride,(count-first)*stride);
        buffer.needsUpdate=true;
      }
      uploadFixed=false;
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
  ${SHELTER_GLSL}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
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
    // A lamp is cut off at its lens. A fire is not (high over 60, env.glows): its light goes on up the wall over it and fades.
    float flame = smoothstep( 60., 90., high );
    float under = smoothstep( -.5 - 7.5 * flame, .7 + 2.5 * flame, above ) * ( 1.0 - smoothstep( 17.0, 25.0, above ) ) * ( 1.0 - smoothstep( high + 1.8, high + 4.5, above ) );
    if ( rectAreaLights[3].color.y > .5 && above > .5 ) {
      vec2 roof = ceilingAt(ltc_1, rectAreaLights[2].color, p.xz);
      under *= 1. - roof.x * smoothstep(.15,.7,roof.y-p.y) * smoothstep(.3,1.,p.y+above-roof.y);
    }
    vec3 to = normalize( vec3( b.x * b.z, max( above, .5 ), b.y * b.z ) );
    // Where pools pile up (a lit field, a lot under many heads) the eye takes them in as a film does: a soft shoulder, never white, the hue kept.
    float most = max( a.r, max( a.g, a.b ) ), over = max( 0.0, most - .7 );
    a.rgb *= ( .7 + over / ( 1.0 + over * .9 ) ) / max( most, .7 );
    // A small bounce off the pavement picks out curb faces and people under a lamp.
    // Keep the pool underfoot unchanged and limit headlight glare on walls.
    float wrap = .16 + .09 * ( 1.0 - abs( wn.y ) );
    float diffuse = max( 0.0, mix( dot( wn, to ), 1.0, wrap ) ) / max( .41, to.y * .84 + .16 );
    // Stretched wet highlights follow the field's weighted bearing. Use the receiver's
    // perturbed normal and leave the specular term off protected and snow-covered paving.
    float streak = 0.;
    if (lampFilm > .004) {
      vec3 reflected = reflect(normalize(p-cameraPosition),wn);
      float along = clamp(dot(reflected,to),0.,1.);
      // Slopes aligned with the eye admit a longer range of angles.
      // Keep the cross-street lobe tight so the pool breaks into streaks.
      float side = reflected.x*to.z-reflected.z*to.x;
      float core = clamp(along-.68*side*side,0.,1.);
      streak = lampFilm * smoothstep(.65,.95,wn.y) * (.049*pow(along,11.)+.37*pow(core,47.));
    }
    // The film reflects the source before the light reaches the asphalt.
    return a.rgb * rim * under * (diffuse * 1.5 * albedo + streak);
  }
#endif
`;
