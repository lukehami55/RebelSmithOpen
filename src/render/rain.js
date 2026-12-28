// What falls: rain and snow about the eye, the splashes of drops on what they hit, and the spray that wheels throw up from a wet road. Four draws of cards that the card moves by
// itself; all are made with the place and hidden, so that no program is linked by the first drop.
import * as THREE from 'three';
import {rng} from '../core/rng.js';
import {env} from './environment.js';
import {KEEP_WET} from './add-light.js';
import {carried,FIELD,ROWS,SHELTER_GLSL,shelterMap} from './light-field.js';

const DROPS=26000,FLAKES=26000,PUFFS=9,CARS=26,HITS=1100,HITS_FAR=17,ON_CARS=150;
// What is wet under a drop stays wet (add-light.js).
const OVER={transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,...KEEP_WET};
/** Shared by what falls: drift, how far the wind has carried it (x, z); gust, the wind now, m/s; rush, the eye's own speed: at forty miles an hour rain comes at one. */
const shared={uRain:env.uRain,uFlakes:env.uFlakes,uNight:env.uNight,uTime:env.uTime,atlas:shelterMap,origin:{value:carried[2]},flags:{value:carried[3]},
  drift:{value:new THREE.Vector2()},gust:{value:new THREE.Vector2(2.6,.85)},rush:{value:new THREE.Vector3()},about:{value:new THREE.Color()},sky:{value:carried[0]}};
const LIT=/* glsl */`
  ${SHELTER_GLSL}
  // What a drop shows is the light about it: the pale of the sky by day, the nearest lamp by night.
  vec3 lampsAt(vec3 p){
    if(flags.x<.5) return vec3(0.);
    vec2 at=(p.xz-origin.xy)/${FIELD.toFixed(1)};
    if(any(lessThan(at,vec2(.02)))||any(greaterThan(at,vec2(.98)))) return vec3(0.);
    vec4 a=textureLod(atlas,vec2(at.x,at.y*${(FIELD/ROWS).toFixed(6)}),0.);
    float l=(a.r+a.g+a.b)/3.,lens=a.a/max(l,.002)+origin.z;
    return min(a.rgb,vec3(1.2))*smoothstep(-.5,1.5,lens-p.y);
  }
  float openAt(vec3 p){
    if(flags.y<.5) return 1.;
    vec2 roof=ceilingAt(atlas,origin,p.xz);
    return 1.-roof.x*(1.-smoothstep(roof.y-.15,roof.y+.1,p.y));
  }`;
const HEAD='uniform float uRain,uFlakes,uNight,uTime;uniform sampler2D atlas;uniform vec3 origin,flags,rush,sky,about;uniform vec2 drift,gust;';

function cards(scene,name,count,vertexShader,fragmentShader,seedOf=4) {
  const random=rng(1789),geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(Float32Array.from({length:count*seedOf},random),seedOf));
  geometry.instanceCount=count;
  const mesh=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms:shared,...OVER,vertexShader,fragmentShader}));
  Object.assign(mesh,{name,frustumCulled:false,renderOrder:12,visible:false});
  scene.add(mesh);
  return mesh;
}
// A periodic volume fixed in world space. Only the outer, transparent layer wraps as the viewer moves.
// The vertex lookup keeps the view out from under a canopy rainy, even with the listener inside.
const rain=scene=>cards(scene,'rain',DROPS,/* glsl */`
  attribute vec4 seed;${HEAD}
  varying float opacity;varying vec2 streak;varying vec3 tone;
  ${LIT}
  void main(){
    float fall=8.+4.*seed.w;
    // A quarter of it close by, where a drop is hardly a hair; the rest is what the eye makes a grey fall of, as far as the next houses.
    float near=step(fract(seed.y*29.),.26);
    vec3 box=mix(vec3(64.,30.,64.),vec3(22.,16.,22.),near),rel=mod(seed.xyz*box+vec3(drift.x,-fall*uTime,drift.y)-cameraPosition,box)-box*.5;
    float d=length(rel);
    opacity=step(seed.w*.35+fract(seed.x*71.)*.65,uRain)*smoothstep(1.1,4.2,d)*(1.-smoothstep(box.x*.3,box.x*.49,d))*(1.-smoothstep(box.y*.36,box.y*.49,abs(rel.y)));
    vec3 p=cameraPosition+rel;
    if(opacity>0.) opacity*=openAt(p);
    if(opacity<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
    // As long as a hundredth of a second draws it by day, half as long again in the dark, with the eye's own speed in it.
    vec3 along=mat3(viewMatrix)*(vec3(gust.x,-fall,gust.y)-rush);
    vec2 side=normalize(vec2(-along.y,along.x)+vec2(1e-5));
    vec3 v=mat3(viewMatrix)*rel+along*position.y*mix(.0125,.017,uNight)*mix(.7,1.3,fract(seed.x*17.));
    float wide=max(.0011,d*.00062);
    // Thinner than a pixel it is drawn as wide as one, and as faint as it is thin.
    opacity*=mix(.3,.75,fract(seed.y*37.))*min(1.,mix(.0034,.0036,uNight)/wide);
    v.xy+=side*position.x*wide*2.;
    streak=uv*2.-1.;
    tone=about*1.06+lampsAt(p)*.4;
    gl_Position=projectionMatrix*vec4(v,1.);
  }`,/* glsl */`
  varying float opacity;varying vec2 streak;varying vec3 tone;
  void main(){
    float a=opacity*(1.-abs(streak.x))*(1.-streak.y*streak.y);
    gl_FragColor=vec4(tone,a*.62);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`);
// Snow has depth: a third of it close by, large and quick across the picture, the rest a fine fall as far as single flakes can be told.
const snow=scene=>cards(scene,'snow',FLAKES,/* glsl */`
  attribute vec4 seed;${HEAD}
  varying float opacity;varying vec3 tone;varying vec2 at;varying float oval;
  ${LIT}
  void main(){
    float close=step(seed.w,.3),fall=mix(.95,1.5,fract(seed.w*13.));
    vec3 box=mix(vec3(58.,28.,58.),vec3(18.,12.,18.),close);
    vec3 way=vec3(drift.x,-fall*uTime,drift.y)*vec3(.8,1.,.8);
    float turn=uTime*(.7+seed.x*.9)+seed.z*40.;
    vec3 rel=mod(seed.xyz*box+way+vec3(sin(turn),0.,cos(turn*.83))*.26-cameraPosition,box)-box*.5;
    float d=length(rel),reach=box.x*.5;
    opacity=step(fract(seed.y*53.),uFlakes*1.02)*smoothstep(.35,1.1,d)*(1.-smoothstep(reach*.6,reach*.97,d))*(1.-smoothstep(box.y*.34,box.y*.49,abs(rel.y)));
    vec3 p=cameraPosition+rel;
    if(opacity>0.) opacity*=openAt(p);
    if(opacity<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 along=mat3(viewMatrix)*(vec3(gust.x*.8,-fall,gust.y*.8)-rush);
    // Flakes in clumps, 6 to 16 mm across; far off no thinner than a pixel, and so much fainter.
    float r=mix(.003,.008,pow(fract(seed.x*91.),2.)),least=d*.0012,own=max(r,least);
    opacity*=min(1.,r/own*1.25);
    vec2 lead=length(along.xy)>.05?normalize(along.xy):vec2(0.,1.);
    float smear=length(along.xy)*.0045;
    vec3 v=mat3(viewMatrix)*rel;
    v.xy+=lead*position.y*2.*(own+smear*.5)+vec2(-lead.y,lead.x)*position.x*2.*own;
    oval=own/(own+smear*.5);
    opacity*=mix(.35,1.,oval);
    at=uv*2.-1.;
    tone=about*1.3+lampsAt(p)*2.2;
    gl_Position=projectionMatrix*vec4(v,1.);
  }`,/* glsl */`
  varying float opacity;varying vec3 tone;varying vec2 at;varying float oval;
  void main(){
    float r=length(vec2(at.x,max(0.,abs(at.y)-(1.-oval))/max(oval,.02)));
    if(r>=1.) discard;
    gl_FragColor=vec4(tone,opacity*(1.-smoothstep(.45,1.,r))*.95);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`);

/** Splashes: each spot is a hand's breadth of ground (or a car's roof) that drop after drop falls on, here and there in it. The cards know
 *  the height because the spots are asked of the world, a few of them a frame. */
function hits(scene) {
  const mesh=cards(scene,'splashes',HITS,/* glsl */`
    attribute vec4 seed,spot;${HEAD}
    varying float opacity,age;varying vec2 at;varying vec3 tone,pick;
    ${LIT}
    float h(float n){return fract(sin(n*12.9898)*43758.5453);}
    void main(){
      float life=.13+.09*seed.x,turn=uTime/life+seed.y*37.,n=floor(turn);age=fract(turn);
      float a=h(n*.731+seed.z*91.),b=h(n*.377+seed.w*57.);
      vec3 p=spot.xyz+vec3(a-.5,0.,b-.5)*spot.w;
      float d=distance(p,cameraPosition),size=mix(.009,.024,h(n*1.7+seed.x*13.))*(.5+.5*sqrt(age));
      opacity=step(h(n*2.3+seed.w*7.),uRain*.85)*(1.-age)*(1.-smoothstep(${(HITS_FAR*.6).toFixed(1)},${HITS_FAR.toFixed(1)},d))*smoothstep(.5,1.4,d);
      if(opacity>0.) opacity*=openAt(p+vec3(0.,.2,0.));
      if(opacity<=.01) {gl_Position=vec4(2.,2.,2.,1.);return;}
      vec4 v=viewMatrix*vec4(p,1.);
      vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
      // Never under a pixel and a half: what is smaller is so much fainter.
      float least=max(1.,d*.0011/size);opacity/=least*least;
      v.xyz+=vec3(position.x*2.*size*least,0.,0.)+up*(position.y+.45)*size*least*1.5;
      v.xyz*=.996;
      at=vec2(position.x*2.,position.y+.5);
      pick=vec3(a,b,h(n*.913+seed.x*29.));
      tone=about*1.02+lampsAt(p)*.9;
      gl_Position=projectionMatrix*v;
    }`,/* glsl */`
    varying float opacity,age;varying vec2 at;varying vec3 tone,pick;
    // One droplet that flies off to its own side, up and down again.
    float fleck(float way,float high,float size){
      vec2 to=at-vec2((way-.5)*1.5*sqrt(age),.14+high*3.*age*(1.05-age));
      return max(0.,1.-dot(to,to)/(size*size));
    }
    void main(){
      // A smear of fine water at the foot and three droplets out of it, no two splashes alike.
      float foot=max(0.,1.-length(vec2(at.x*1.1,(at.y-.12)*4.6)));
      gl_FragColor=vec4(tone,opacity*min(.75,.5*foot*(1.-.6*age)+.6*(fleck(pick.x,.35+.5*pick.y,.2)+fleck(pick.y,.25+.6*pick.z,.15)+fleck(1.-pick.x*pick.z,.2+.4*pick.x,.13))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  const {geometry}=mesh,spot=new THREE.InstancedBufferAttribute(new Float32Array(HITS*4).fill(-1e6),4);
  geometry.setAttribute('spot',spot.setUsage(THREE.DynamicDrawUsage));
  const random=rng(77),was=new THREE.Vector3(NaN),array=spot.array;
  let next=0;
  return {mesh,
    /** Spots follow the eye: a few new ones a frame, all at once after a leap. cars(): what stands or drives about the eye, {x,y,z,yaw,high,long,wide}. */
    update(eye,groundAt,cars) {
      const leap=!(was.distanceToSquared(eye)<400),many=leap?HITS-ON_CARS:22;
      was.copy(eye);
      let first=next;
      for (let i=0;i<many;i++) {
        const at=(ON_CARS+next)*4;next=(next+1)%(HITS-ON_CARS);
        // Nearer spots lie closer together: there one sees them.
        const far=random()**.75*HITS_FAR,turn=random()*Math.PI*2,x=eye.x+Math.cos(turn)*far,z=eye.z+Math.sin(turn)*far,y=groundAt?.(x,z)?.y;
        array[at]=x;array[at+1]=y===undefined || y>eye.y+4?-1e6:y+.004;array[at+2]=z;array[at+3]=.5;
      }
      let n=0;
      for (const c of cars) {
        const s=Math.sin(c.yaw),k=Math.cos(c.yaw);
        for (let i=0;i<50 && n<ON_CARS;i++,n++) {
          // The same places of the car each frame: over the cabin, where its roof is level.
          const u=((i*.618)%1-.5)*c.wide*.62,v=((i*.7549)%1-.55)*c.long*.26,at=n*4;
          array[at]=c.x+k*u+s*v;array[at+1]=c.y+c.high+.004;array[at+2]=c.z-s*u+k*v;array[at+3]=.12;
        }
      }
      for (let i=n;i<ON_CARS;i++) array[i*4+1]=-1e6;
      spot.clearUpdateRanges();
      if (leap || first+many>HITS-ON_CARS) spot.needsUpdate=true;
      else {spot.addUpdateRange(0,ON_CARS*4);spot.addUpdateRange((ON_CARS+first)*4,many*4);spot.needsUpdate=true;}
    }};
}

/** The fan of fine water behind the wheels of whatever drives on a wet road: PUFFS cards a car, each left where it was thrown up. */
function sprays(scene) {
  const geometry=new THREE.InstancedBufferGeometry(),position=[],index=[];
  for (let k=0;k<PUFFS*2;k++) {
    for (const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) position.push(x,y,k);
    index.push(...[0,1,2,0,2,3].map(i=>k*4+i));
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(position),3));
  geometry.setIndex(index);
  const from=new THREE.InstancedBufferAttribute(new Float32Array(CARS*4),4),way=new THREE.InstancedBufferAttribute(new Float32Array(CARS*4),4);
  geometry.setAttribute('from',from.setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('way',way.setUsage(THREE.DynamicDrawUsage));
  geometry.instanceCount=0;
  const mesh=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms:shared,...OVER,
    vertexShader:/* glsl */`
      attribute vec4 from,way;${HEAD}
      varying vec2 at;varying float a,own;varying vec3 tone;
      ${LIT}
      float h(float n){return fract(sin(n*12.9898)*43758.5453);}
      void main(){
        float k=position.z,side=k<${PUFFS}.?-1.:1.,n=mod(k,${PUFFS}.),speed=length(way.xz);
        // from: the rear axle on the road and half its track; way: the velocity and how much water is thrown.
        float life=mix(.55,1.15,smoothstep(8.,28.,speed)),turn=uTime/life+n/${PUFFS}.+h(from.w*7.+k),u=fract(turn),seed=h(floor(turn)*3.1+k*7.7);
        vec2 fwd=way.xz/max(speed,.1),across=vec2(fwd.y,-fwd.x);
        float t=u*life,hang=1.-exp(-t*3.2);
        vec3 p=from.xyz;
        p.xz+=across*side*(from.w+.12+.55*hang*seed)-way.xz*t*.72-fwd*.35;
        p.xz+=gust*.35*t;
        p.y+=.12+(.18+.055*speed)*hang*(.45+.75*seed)-.25*t*t;
        float size=(.16+(.028*speed+.35*seed)*sqrt(u))*(.7+.5*h(seed*9.));
        a=way.w*smoothstep(0.,.07,u)*(1.-u)*(1.-u)*(.4+.6*seed)*(1.-smoothstep(110.,170.,distance(p,cameraPosition)));
        if(a<=.004) {gl_Position=vec4(2.,2.,2.,1.);return;}
        a*=smoothstep(.3,2.2,distance(p,cameraPosition));
        vec4 mv=viewMatrix*vec4(p,1.);
        mv.xy+=position.xy*vec2(1.25,.85)*size;
        at=position.xy;own=seed*17.;
        tone=mix(sky,about,.35)+lampsAt(p)*.8;
        gl_Position=projectionMatrix*mv;
        // Judged a little nearer, so that the road does not cut it.
        vec4 front=projectionMatrix*vec4(mv.xyz*.985,1.);
        if(front.w>0.) gl_Position.z=front.z/front.w*gl_Position.w;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 at;varying float a,own;varying vec3 tone;
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        #define H(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)
        return mix(mix(H(i),H(i+vec2(1.,0.)),f.x),mix(H(i+vec2(0.,1.)),H(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        float r=dot(at,at);
        if(r>=1.) discard;
        float n=n2(at*2.1+own)*.6+n2(at*5.3-own)*.4;
        gl_FragColor=vec4(tone,a*(1.-r)*smoothstep(.12,.75,n+.35*(1.-r))*.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  Object.assign(mesh,{name:'spray',frustumCulled:false,renderOrder:11,visible:false});
  scene.add(mesh);
  return {mesh,
    /** movers: [{x,y,z,yaw,v,rear,half}] (metres, m/s, the rear axle behind the middle, half the track); film: how wet the road is. */
    update(movers,film,eye) {
      let n=0;
      if (film>.12) for (const m of movers) {
        const speed=Math.abs(m.v);
        if (n>=CARS || speed<5 || (m.x-eye.x)**2+(m.z-eye.z)**2>170*170) continue;
        const s=Math.sin(m.yaw)*Math.sign(m.v),c=Math.cos(m.yaw)*Math.sign(m.v),back=Math.sign(m.v)*m.rear;
        from.setXYZW(n,m.x-s*back,m.y,m.z-c*back,m.half);
        way.setXYZW(n,s*speed,0,c*speed,Math.min(1,film)*Math.min(1,(speed-5)/15));
        n++;
      }
      mesh.visible=n>0;geometry.instanceCount=n;
      if (n) from.needsUpdate=way.needsUpdate=true;
    }};
}

const WAY=[.871,.491]; // where the wind goes, as the trees lean (vegetation/materials.js)
export function createFall(scene) {
  const drops=rain(scene),flakes=snow(scene),splash=hits(scene),spray=sprays(scene),last=new THREE.Vector3(NaN),speed=new THREE.Vector3();
  let wind=1;
  return {drops,flakes,splash,spray,
    /** dry: the eye is under water. movers(): the cars about. about: the light a drop shows, as the sky gives it. */
    update(dt,camera,{dry,force,movers,groundAt=null,cars=null}) {
      const falling=env.uRain.value>0 || env.uFlakes.value>0;
      drops.visible=env.uRain.value>0 && !dry;
      flakes.visible=env.uFlakes.value>0 && !dry;
      splash.mesh.visible=env.uRain.value>.05 && !dry && !!groundAt;
      if (splash.mesh.visible) splash.update(camera.position,groundAt,cars?.() ?? []);
      if (falling) {
        speed.copy(camera.position).sub(last).divideScalar(Math.max(dt,.001));
        if (!(speed.lengthSq()<120*120)) speed.set(0,0,0); // a leap is not a speed
        shared.rush.value.lerp(speed,Math.min(1,dt*9));
        wind=force;
        // It blows in gusts, some seconds long.
        const t=env.uTime.value,blow=2.9*wind*(1+.3*Math.sin(t*.53)+.18*Math.sin(t*1.27+2));
        shared.gust.value.set(WAY[0]*blow,WAY[1]*blow);
        shared.drift.value.addScaledVector(shared.gust.value,dt);
        // Against the sky a drop is as pale as the sky; before a wood it stands out.
        shared.about.value.copy(carried[0]).lerp(carried[1],.4).multiplyScalar(1.12);
      }
      last.copy(camera.position);
      if (!dry && movers && env.uWet.value>.12) spray.update(movers(),env.uWet.value*(1-.7*env.uSnow.value),camera.position);
      else spray.mesh.visible=false;
    },
    dispose() {for (const mesh of [drops,flakes,splash.mesh,spray.mesh]) {scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}},
  };
}
