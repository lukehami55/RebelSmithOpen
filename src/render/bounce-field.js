// What the street does to the light of the sky: how much of it houses and trees hide at each place, and the light the lit ground and walls
// about it send back instead, in their own colours. Worked out from above on a map 768 m across, a texel every two metres, only when the
// eye has moved on, tiles have come or the sun has moved; every lit material reads it (chunks.js). It holds no frame of the past, so
// nothing trails, and its texels are fixed to the world, so nothing swims. It lies in an unused corner of the light field's map (light-field.js).
import * as THREE from 'three';
import {FIELD,SHELTER} from './light-field.js';
import {look} from '../core/look.js';
import {measured} from '../core/albedo.js';

// ?look=deep: what is under crowns stands in their light too.
const CROWNS=look.has('deep');
export const CELLS=384,STEP=2,SPAN=CELLS*STEP;
const HOP=16,ROUGH=48,BANDS=4,ROWS=FIELD+SHELTER;
/** Where it lies in the map, in texels. */
export const CORNER=[SHELTER,FIELD];

const QUAD='in vec3 position;\nvoid main() {gl_Position=vec4(position.xy,0.,1.);}';
const PLAN_VERTEX=/* glsl */`
in vec3 position;uniform vec4 box;uniform vec2 corner;out vec2 vUv;
void main() {vUv=position.xy*.5+.5;vec2 at=box.xy+vUv*box.zw;gl_Position=vec4((at-corner)/${SPAN}.*2.-1.,0.,1.);}`;
/** Paving in the middle, half of it concrete. */
const PAVED=measured('road')?[.22,.214,.2]:[.27,.262,.243];
// The mean colours of the ground kit (ground-materials.js): classes, then paving where the plan has it.
const PLAN=/* glsl */`
precision highp float;precision highp sampler2DArray;
in vec2 vUv;uniform sampler2DArray cover;uniform vec3 pal[9];uniform vec3 rest;uniform float dormant,snow;out vec4 colour;
void main() {
  vec4 A=textureLod(cover,vec3(vUv,0.),2.),B=textureLod(cover,vec3(vUv,1.),2.),C=textureLod(cover,vec3(vUv,2.),2.);
  float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
  vec3 turf=mix(mix(pal[1],pal[0],smoothstep(.12,.8,C.r)),rest,dormant);
  vec3 soft=(turf*A.x*.86+mix(pal[1],turf,.5)*A.y+pal[2]*A.z+pal[3]*A.w+pal[4]*B.x+pal[5]*B.y+pal[6]*B.z+pal[7]*B.w)/total;
  vec3 c=mix(vec3(${PAVED}),soft,smoothstep(.44,.52,C.b));
  colour=vec4(mix(c,vec3(.7,.72,.75),snow),1.);
}`;
const HIGH_VERTEX=/* glsl */`
in vec3 position;in vec4 tree;uniform vec2 corner;uniform float crown;out vec2 vAt;flat out vec3 vTree;out float vHigh;
void main() {
  vec2 at=crown>.5?tree.xy+position.xy*tree.z:position.xz;
  vAt=position.xy;vTree=vec3(tree.zw,0.);vHigh=position.y;
  gl_Position=vec4((at-corner)/${SPAN}.*2.-1.,0.,1.);
}`;
// r: the top of a building over its ground; g: the top of a crown; b: how much of it is there.
const HIGH=/* glsl */`
precision highp float;
in vec2 vAt;flat in vec3 vTree;in float vHigh;uniform float crown;out vec4 colour;
void main() {
  if (crown<.5) {colour=vec4(vHigh,0.,0.,0.);return;}
  float d=dot(vAt,vAt);
  if (d>1.) discard;
  colour=vec4(0.,vTree.y*(.6+.4*sqrt(1.-d)),1.-d*d*.6,0.);
}`;
// Light given back by level ground: its colour, times the sun that gets to it past houses and crowns and a share of the sky.
const LIT=/* glsl */`
precision highp float;
uniform sampler2D plan,high;uniform vec3 sun,sunlight,skylight;uniform float leaf;out vec4 colour;
void main() {
  ivec2 ij=ivec2(gl_FragCoord.xy);
  vec2 uv=gl_FragCoord.xy/${CELLS}.;
  vec3 ground=texelFetch(plan,ij,0).rgb;
  float past=1.,rise=max(.09,sun.y)/max(.05,length(sun.xz)),d=1.5;
  vec2 way=normalize(sun.xz+1e-5);
  for (int i=0;i<18;i++) {
    vec4 h=textureLod(high,uv+way*(d/${SPAN}.),0.);
    float y=d*rise;
    past*=1.-smoothstep(-.6,1.2,h.r-y);
    past*=1.-h.b*mix(.13,.42,leaf)*smoothstep(-.5,1.5,h.g-y)*smoothstep(h.g*.2,h.g*.45,y+.6);
    d*=1.24;
  }
  float own=smoothstep(.5,1.5,textureLod(high,uv,0.).r);
  colour=vec4(ground*(sunlight*max(0.,sun.y)*past+skylight*.72),past*(1.-own));
}`;
const FIELD_PASS=/* glsl */`
precision highp float;
uniform sampler2D high,lit,rough;uniform vec3 sun,sunlight,skylight;uniform float leaf;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {
  vec2 uv=gl_FragCoord.xy/${CELLS}.;
  vec4 self=textureLod(high,uv,0.);
  vec3 bounce=vec3(0.);${CROWNS?'vec3 green=vec3(0.),crown=vec3(.077,.108,.05)*leaf*(sunlight*(.3+.4*max(0.,sun.y))+skylight*.6);':''}vec2 lean=vec2(0.);float open=0.,tall=0.,much=1e-3;
  vec2 west=normalize(sun.xz+1e-5);
  const float N=14.;
  for (float i=0.;i<N;i++) {
    float a=(i+.5)/N*6.2831853;
    vec2 way=vec2(cos(a),sin(a));
    float wall=0.,crowns=1.,d=2.6,sunny=1.;
    vec3 seen=vec3(0.);float weight=1e-4;
    for (int k=0;k<6;k++) {
      vec2 q=uv+way*(d/${SPAN}.);
      float lod=max(0.,log2(d*.11));
      vec4 h=textureLod(high,q,lod),l=textureLod(lit,q,lod);
      float sinB=h.r*h.r/(h.r*h.r+d*d);
      // A house one stands against is the wall lit by this, not what hides its sky: the first step of a texel on a roof counts for nothing.
      if (self.r>1. && k<2) sinB*=.25;
      // Light from here passes under a crown; what is hidden lies between its first boughs and its top.
      float low=h.g*.3,sinT=max(0.,h.g*h.g/(h.g*h.g+d*d)-low*low/(low*low+d*d));
      float before=1.-wall;
      if (sinB>wall) {
        // The wall's own light: the sun on its face, if that looks at it and the ground at its foot is in the sun, and the sky before it.
        vec3 face=vec3(.40,.375,.335)*(sunlight*max(0.,dot(-way,sun.xz))*sunny+(skylight+sunlight*.10)*.5);
        bounce+=face*(sinB-wall)*crowns*1.3;
        tall+=h.r*(sinB-wall);much+=sinB-wall;
        wall=sinB;
      }
      float hid=h.b*sinT*mix(.12,.32,leaf);
      tall+=h.g*hid;much+=hid;
${CROWNS?`      // What a crown hides of the sky it gives back in its own colour: the sun off its lit side and through its leaves, and the sky.
      green+=crown*(hid*before*crowns*(.35+.65*sunny));
`:''}      crowns*=1.-hid;
      float w=before/(1.+d*.11);
      seen+=l.rgb*w;weight+=w;
      sunny=l.a;
      d*=1.75;
    }
    float o=(1.-wall)*crowns;
    open+=o;lean+=way*o;
    bounce+=seen/weight*(1.-wall*.5);
  }
  // Under a crown the sky is hid overhead too.
  float over=self.b*mix(.1,.24,leaf);
  open*=(1.-over)/N;lean*=2.*(1.-over)/N;tall+=self.g*over;much+=over;
${CROWNS?`  // (Every lit thing takes the mean of all that hides the sky for the hidden share of it: so what crowns give is put by their share.)
  // And the sun itself: the many chinks finer than its picture melt into an even light, a tenth of the open one, that no shadow map holds
  // (lawn in the shade against lawn in the sun: a quarter in photographs of streets under trees, an eighth with the sky's light alone).
  float clear=1.,house=1.,rise=max(.09,sun.y)/max(.05,length(sun.xz)),far=.8;
  for (int i=0;i<14;i++) {
    vec4 h=textureLod(high,uv+west*(far/${SPAN}.),0.);
    float y=far*rise;
    house*=1.-smoothstep(-.6,1.2,h.r-y);
    clear*=1.-h.b*.42*smoothstep(-.5,1.5,h.g-y)*smoothstep(h.g*.2,h.g*.45,y+.6);
    far*=1.33;
  }
  vec3 chinks=vec3(1.,.98,.88)*sunlight*(max(0.,sun.y)*.1*leaf*house*(1.-clear));
  bounce+=(green*(1.-over)+(crown*over*1.3+chinks)*N)/max(.25,1.-open);
`:''}  outA=vec4(bounce/N,open);
  outB=vec4(lean,tall/much,textureLod(rough,uv,0.).r);
}`;

const HAND_ON=/* glsl */`
precision highp float;
uniform sampler2D doneA,doneB;uniform vec2 at;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {ivec2 ij=ivec2(gl_FragCoord.xy-at);outA=texelFetch(doneA,ij,0);outB=texelFetch(doneB,ij,0);}`;

/** Triangles of a tile's houses (x, height over ground, z) and its crowns (x, z, radius, height). */
export function solidsOf(tile) {
  const walls=[],crowns=[];
  for (const c of tile.colliders ?? []) {
    if (c.kind!=='building' || !c.ring || c.gone || c.standin || c.y1-c.y0<2.4) continue;
    const ring=c.ring.map(([x,z])=>new THREE.Vector2(x,z)),h=Math.min(90,c.y1-c.y0-1);
    for (const f of THREE.ShapeUtils.triangulateShape(ring,[])) for (const i of f) walls.push(ring[i].x,h,ring[i].y);
  }
  for (const t of tile.meta?.vegetation?.list ?? []) if (!t.gone && t.h>=2.5 && t.r>0) crowns.push(t.x,t.z,Math.min(14,t.r),t.h);
  return {walls,crowns};
}

/** place: the shared slot that carries its corner and reference height. target: the light field's map. */
export function createBounceField({renderer,world,target,place}) {
  const plain=(type,extra)=>new THREE.WebGLRenderTarget(CELLS,CELLS,{type,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,...extra});
  const mips={generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter},plan=plain(THREE.UnsignedByteType),high=plain(THREE.HalfFloatType,mips),lit=plain(THREE.HalfFloatType,mips),made=plain(THREE.HalfFloatType,{count:2,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  const levels=new Float32Array(ROUGH*ROUGH),rough=new THREE.DataTexture(levels,ROUGH,ROUGH,THREE.RedFormat,THREE.FloatType);
  rough.minFilter=rough.magFilter=THREE.LinearFilter;
  const u={corner:{value:new THREE.Vector2()},sun:{value:new THREE.Vector3()},sunlight:{value:new THREE.Vector3()},skylight:{value:new THREE.Vector3()},leaf:{value:1},plan:{value:plan.texture},high:{value:high.texture},lit:{value:lit.texture},rough:{value:rough},
    rest:{value:new THREE.Vector3()},dormant:{value:0},snow:{value:0},at:{value:new THREE.Vector2(...CORNER)},doneA:{value:made.textures[0]},doneB:{value:made.textures[1]}};
  const make=(vertexShader,fragmentShader,uniforms=u,extra)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,side:THREE.DoubleSide,...extra});
  const quad=new THREE.PlaneGeometry(2,2),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=()=>new THREE.Scene();
  const add=(s,geometry,material)=>{const m=new THREE.Mesh(geometry,material);m.frustumCulled=false;s.add(m);return m;};
  const max={blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendEquationAlpha:THREE.MaxEquation,transparent:true};
  const plans=scene(),highs=scene(),lits=scene(),fields=scene(),hands=scene();
  const walls=add(highs,new THREE.BufferGeometry(),make(HIGH_VERTEX,HIGH,{...u,crown:{value:0}},max)),crowns=add(highs,new THREE.InstancedBufferGeometry().copy(quad),make(HIGH_VERTEX,HIGH,{...u,crown:{value:1}},max));
  add(lits,quad,make(QUAD,LIT));add(fields,quad,make(QUAD,FIELD_PASS));add(hands,quad,make(QUAD,HAND_ON));
  let dirty=true,known=new WeakMap(),razed=0,at='',stage=0,next=null,ready=false;
  const lastSun=new THREE.Vector4(),paved=new THREE.Color().setRGB(...PAVED),none=new THREE.Color(0);
  world.onTile?.(()=>{dirty=true;});
  const sheets=new WeakMap(),heights=new Map(),saved=new THREE.Color();
  const fill=(geometry,name,size,parts,kind)=>{
    const n=parts.reduce((s,p)=>s+p[kind].length,0),data=new Float32Array(Math.max(size,n));
    let o=0;
    for (const p of parts) {data.set(p[kind],o);o+=p[kind].length;}
    geometry.dispose();
    geometry.setAttribute(name,name==='tree'?new THREE.InstancedBufferAttribute(data,size):new THREE.BufferAttribute(data,size));
    return n/size;
  };
  function gather(x,z,y) {
    const near=[];
    for (const tile of world.tiles.values()) {
      const [w,n,e,s]=tile.bounds;
      if (e<x-20 || s<z-20 || w>x+SPAN+20 || n>z+SPAN+20) continue;
      near.push(tile);
    }
    const parts=near.map(tile=>{let p=known.get(tile);if (!p || p.colliders!==tile.colliders || p.trees!==tile.meta?.vegetation?.list) known.set(tile,p={...solidsOf(tile),colliders:tile.colliders,trees:tile.meta?.vegetation?.list});return p;});
    walls.geometry.setDrawRange(0,fill(walls.geometry,'position',3,parts,'walls'));
    crowns.geometry.instanceCount=fill(crowns.geometry,'tree',4,parts,'crowns');
    crowns.visible=crowns.geometry.instanceCount>0;walls.visible=walls.geometry.drawRange.count>0;
    plans.clear();
    for (const tile of near) {
      const source=tile.source;
      if (!source?.cover) continue;
      let mesh=sheets.get(source);
      if (!mesh) {
        const [w,n,e,s]=source.bounds;
        mesh=new THREE.Mesh(quad,make(PLAN_VERTEX,PLAN,{...u,cover:{value:source.cover},box:{value:new THREE.Vector4(w,n,e-w,s-n)},pal:world.ground.uniforms.pal}));
        mesh.frustumCulled=false;
        sheets.set(source,mesh);
      }
      plans.add(mesh);
    }
    // The lie of the land, a figure every sixteen metres: how high over the ground a point stands decides what still hides its sky.
    const cell=SPAN/ROUGH;
    if (heights.size>9000) heights.clear();
    for (let j=0;j<ROUGH;j++) for (let i=0;i<ROUGH;i++) {
      const px=x+(i+.5)*cell,pz=z+(j+.5)*cell,key=`${px},${pz}`;
      let h=heights.get(key);
      if (h===undefined) {h=world.groundAt(px,pz)?.y;if (h!==undefined && world.tileAt?.(px,pz)) heights.set(key,h);}
      levels[j*ROUGH+i]=h===undefined?0:h-y;
    }
    rough.needsUpdate=true;
  }
  const draw=(own,into,wipe=null)=>{
    renderer.setRenderTarget(into);
    if (wipe) {renderer.setClearColor(wipe,0);renderer.clear();}
    renderer.render(own,camera);
  };
  return {
    /** Its five programs, made with the page: one of them met at a time, each stopped a frame of the first seconds. */
    link(link) {
      const sheet=scene();
      add(sheet,quad,make(PLAN_VERTEX,PLAN,{...u,cover:{value:null},box:{value:new THREE.Vector4()},pal:{value:null}}));
      for (const s of [sheet,highs,lits,fields,hands]) link(s,camera);
    },
    stats:{updates:0,ms:0},
    get ready() {return ready;},
    /** Once a frame. light: {direction, colour, intensity}; skylight: what the open sky lays on level ground. */
    update(eye,{light,skylight,leaf,rest,dormant,snow}) {
      if (!skylight) return;
      const x=Math.round(eye.x/HOP)*HOP-SPAN/2,z=Math.round(eye.z/HOP)*HOP-SPAN/2,y=Math.round(eye.y/64)*64;
      const level=light.intensity*light.colour.g,moved=light.direction.x*lastSun.x+light.direction.y*lastSun.y+light.direction.z*lastSun.z<.9999 || Math.abs(level-lastSun.w)>.03*Math.max(.1,lastSun.w) || Math.abs(skylight[1]-u.skylight.value.y)>.03*skylight[1];
      if (razed!==world.destroyed?.size) {razed=world.destroyed?.size;known=new WeakMap();dirty=true;}
      if (!stage) {
        const key=`${x},${z},${y}`;
        if (!dirty && !moved && key===at) return;
        const start=performance.now();
        if (dirty || key!==at) gather(x,z,y);
        dirty=false;at=key;next=[x,z,y];stage=1;
        u.corner.value.set(x,z);u.sun.value.copy(light.direction);u.leaf.value=leaf;
        u.sunlight.value.set(light.colour.r,light.colour.g,light.colour.b).multiplyScalar(light.intensity);u.skylight.value.set(...skylight);
        u.rest.value.copy(rest);u.dormant.value=dormant;u.snow.value=snow;
        lastSun.set(light.direction.x,light.direction.y,light.direction.z,level);
        this.stats.updates++;this.stats.ms=performance.now()-start;
      }
      const {autoClear,toneMapping}=renderer,shadows=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha();
      renderer.getClearColor(saved);
      renderer.shadowMap.autoUpdate=false;renderer.autoClear=false;
      if (stage===1) {draw(plans,plan,paved);draw(highs,high,none);stage=2;}
      else if (stage===2) {draw(lits,lit);stage=3;}
      else if (stage<3+BANDS) {
        // A quarter of the map a frame.
        const h=CELLS/BANDS;
        made.viewport.set(0,0,CELLS,CELLS);made.scissor.set(0,(stage-3)*h,CELLS,h);made.scissorTest=true;
        draw(fields,made);
        stage++;
      }
      else {
        // The whole of it is handed on in one frame, with the corner it belongs to.
        target.viewport.set(...CORNER,CELLS,CELLS);target.scissor.set(...CORNER,CELLS,CELLS);target.scissorTest=true;
        draw(hands,target);
        place.setRGB(...next);
        stage=0;ready=true;
      }
      renderer.setRenderTarget(null);
      renderer.setClearColor(saved,alpha);
      Object.assign(renderer,{autoClear,toneMapping});
      renderer.shadowMap.autoUpdate=shadows;
    },
  };
}

/** GLSL for chunks.js: the probe's light at a point as the street about it leaves it. Needs lights_pars_begin and light-field.js's slots. */
export const BOUNCE=/* glsl */`
#if NUM_RECT_AREA_LIGHTS > 9
  bool streetLit() {return rectAreaLights[9].color.g>0.;}
  // The share of the open sky a point sees; what plants add to the probe goes by it (gen/vegetation/glsl.js).
  float skyOpen=1.;
  vec4 streetAbout=vec4(0.);vec2 streetLean=vec2(0.);float streetHide=0.;
  vec3 streetLight(vec3 fromProbe,vec3 viewPoint,vec3 n) {
    vec3 below=rectAreaLights[9].color;
    if (below.g<=0.) return fromProbe;
    vec3 p=(vec4(viewPoint,0.)*viewMatrix).xyz+cameraPosition,wn=(vec4(n,0.)*viewMatrix).xyz;
    // A wall's light is read a step before it, clear of its own footprint.
    vec2 at=(p.xz+wn.xz*2.2-rectAreaLights[8].color.xy)*${(1/SPAN).toFixed(9)},q=abs(at*2.-1.);
    // It gives out by the distance from the eye, not from the map's middle: that moves on in hops, and the far streets blinked with it.
    vec2 off=abs(p.xz-cameraPosition.xz)*${(2/SPAN).toFixed(9)};
    float rim=1.-smoothstep(.76,.93,max(off.x,off.y));
    if (rim<=0. || max(q.x,q.y)>.99) return fromProbe;
    at=(at*${CELLS}.+vec2(${CORNER.map(v=>v.toFixed(1)).join(',')}))*vec2(${(1/FIELD).toFixed(9)},${(1/ROWS).toFixed(9)});
    vec4 a=textureLod(ltc_1,at,0.),b=textureLod(ltc_2,at,0.);
    float lift=max(0.,p.y-rectAreaLights[8].color.z-b.w),down=.5-.5*wn.y;
    // What hides the sky at the ground hides less of it higher up, and nothing above its own top.
    float hide=rim*(1.-smoothstep(b.z*.3,b.z*1.15+1.5,lift));
    float seen=clamp(a.a+.785*dot(b.xy,wn.xz),.1,1.);
    skyOpen=1.-(1.-seen)*hide;
    vec3 sky=max(fromProbe-below*down,vec3(0.));
    // The map holds the mean of all sides. A wall that looks away from its own house sees the open side alone, and all of its light.
    vec3 about=mix(below,a.rgb*(1.+.4*clamp(1.5*dot(b.xy,wn.xz),0.,1.)),rim*(1.-smoothstep(12.,60.,lift)));
    streetAbout=vec4(about,a.a);streetLean=b.xy;streetHide=hide;
    return sky*skyOpen+about*(down+(1.-skyOpen)*(1.-down));
  }
  // Paint, glass and metal show the street in place of the low sky: its skyline stands as high in each direction as what hides the sky there.
  vec3 streetSeen(vec3 fromSky,vec3 viewRay,float rough) {
    if (rectAreaLights[9].color.g<=0. || streetAbout.g<=0.) return fromSky;
    vec3 ray=(vec4(viewRay,0.)*viewMatrix).xyz;
    float free=clamp(streetAbout.a+.9*dot(streetLean,normalize(ray.xz+1e-5)),0.,1.),soft=.03+.4*rough;
    // Roofs and crowns do not make a straight line, and the higher they stand the more sky shows between them.
    vec2 h=normalize(ray.xz+1e-5);
    float line=min(.62,.85*sqrt(1.-free)*streetHide)*(1.+.34*sin(h.x*11.+h.y*7.)*sin(h.y*19.-h.x*5.)*(1.-rough));
    // Under the skyline stand walls and trees seen from their own side, darker toward their tops.
    // What stands and lies about is of many colours: a mirror of it is greyer than its mean light.
    vec3 below=streetAbout.rgb*RECIPROCAL_PI;below=mix(vec3(dot(below,vec3(.2126,.7152,.0722))),below,.3);
    // Steeply down a thing sees its own shadow.
    below*=mix(.4,1.,smoothstep(-.75,-.12,ray.y));
    vec3 stand=below*mix(.85,.5,clamp(ray.y/max(line,.05),0.,1.));
    soft+=.3*line;
    return mix(mix(below,stand,smoothstep(-.06,.06,ray.y)),fromSky,smoothstep(-soft,soft,ray.y-line));
  }
#else
  bool streetLit() {return false;}
#endif
`;
