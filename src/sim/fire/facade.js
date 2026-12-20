// What a fire does to the face of a home, drawn over it: a window with a burning room behind it, the black plume that grows up the wall
// above, and the charred patch that eats outward through a roof with a glowing edge. One draw; every seat of every home has its patches.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {BURN} from './flames.js';
import {axesOf,wallOf} from './edges.js';

/** Walls higher than this are out of reach of the light field, which only lights what is below a lamp. */
export const TALL=12;
/** How far before the wall a burning room is drawn: any more, and seen from the side it stands beside its window. */
const PROUD=.025;
const CAP=520,ROOM=0,PLUME=1,PATCH=2,HOLE=3,EDGE=4;
const VERT=/* glsl */`
attribute vec3 aAt;attribute vec4 aU;attribute vec4 aV;attribute vec4 aData;attribute vec4 aEdgeA;attribute vec4 aEdgeB;
varying vec2 vQ;varying vec2 vM;varying vec2 vHalf;varying vec4 vD;varying float vKind;varying vec3 vRay;varying vec4 vEdgeA;varying vec4 vEdgeB;
void main(){
  vEdgeA=aEdgeA;vEdgeB=aEdgeB;
  vQ=position.xy*2.;vM=position.xy*vec2(aU.w,aV.w);vHalf=vec2(aU.w,aV.w)*.5;vD=aData;vKind=floor(aData.w+.5);
  vec3 p=aAt+aU.xyz*position.x*aU.w+aV.xyz*position.y*aV.w;
  vec3 n=normalize(cross(aU.xyz,aV.xyz)),e=normalize(p-cameraPosition);
  // The line of sight in the patch's own axes: across, up, in.
  vRay=vec3(dot(e,aU.xyz),dot(e,aV.xyz),max(.15,-dot(e,n)));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const FRAG=/* glsl */`
uniform sampler2D map;uniform float uTime;uniform vec3 uAir;
varying vec2 vQ;varying vec2 vM;varying vec2 vHalf;varying vec4 vD;varying float vKind;varying vec3 vRay;varying vec4 vEdgeA;varying vec4 vEdgeB;
#include <common>
${BURN}
float wayOff(float i){i=mod(i,8.);return i<4.?dot(vEdgeA,vec4(equal(vec4(i),vec4(0.,1.,2.,3.)))):dot(vEdgeB,vec4(equal(vec4(i),vec4(4.,5.,6.,7.))));}
/** 0 in the middle of a patch, 1 where its roof ends (edges.js). */
float edgeAt(vec2 p){
  float t=mod(atan(p.y,p.x)/.7853982+8.,8.),i=floor(t),f=(t-i)*.7853982;
  return length(p)*1.4142136*(sin(.7853982-f)/wayOff(i)+sin(f)/wayOff(i+1.));
}
void main(){
  float fire=vD.x,ash=vD.y,seed=vD.z;vec2 sd=vec2(fract(seed*7.31),fract(seed*3.77));
  vec3 c=vec3(0.);float a=0.;
  if(vKind>3.5){
    // Along an eave: boards and gutter alight, in patches, black between them.
    float n=texture2D(map,vM*vec2(.23,.6)+sd).r-.5,m=texture2D(map,vM*vec2(.8,1.7)+sd.yx-vec2(0.,uTime*.12)).g-.47;
    float w=smoothstep(1.,.6,abs(vQ.x)+n*.5),body=w*smoothstep(1.,.3,abs(vQ.y)+m*.9+n*.4);
    body*=smoothstep(-1.,.5,vQ.y+n*.9);
    a=body*smoothstep(.04,.3,max(fire,ash));
    c=vec3(.012,.01,.009)+burn(clamp(((m+.2)*1.9+(n+.1)*.9)*fire*smoothstep(-.6,.7,vQ.y),0.,1.));
  }else if(vKind<.5 || vKind>2.5){
    // A room alight behind a broken pane: the back wall seen through the opening, flames low in it and rolling under the ceiling.
    vec2 b=abs(vQ);
    float edge=smoothstep(1.,.93,b.x)*smoothstep(1.,.95,b.y);
    // Where the opening is on no record it has no frame to end at: a burnt, ragged hole.
    if(vKind>2.5)edge=smoothstep(1.,.45,length(vQ*vec2(1.,.92))+(texture2D(map,vM*.3+sd).r-.5)*1.1+(texture2D(map,vM*.9+sd.yx).g-.47)*.6);
    vec2 p=vM+vRay.xy/vRay.z*1.3;
    float t=uTime;
    float w=texture2D(map,p*vec2(.12,.09)+sd-vec2(0.,t*.11)).r-.5;
    float n1=texture2D(map,(p+w*.8)*vec2(.22,.15)+sd.yx-vec2(0.,t*.3)).g,n2=texture2D(map,(p+w)*vec2(.55,.32)+sd*2.-vec2(0.,t*.68)).b;
    float n3=texture2D(map,(p+w*.5)*vec2(1.25,.6)+sd*3.1-vec2(0.,t*1.15)).r;
    // Brightest where it stands on the floor, in tongues; toward the ceiling it goes red and then black with smoke.
    float f=n1*.45+n2*.36+n3*.19,y=vQ.y*.5+.5;
    float heat=clamp((f-.38)*3.6-y*.8+.05+.22*fire,0.,1.05)*(.4+.6*fire);
    c=burn(heat)*.95+burn(.17+.22*n2)*.5*fire*(1.-.75*y);
    // Deep in the wall: its reveal is charred, and hides a little more of the room the more it is looked at from the side.
    vec2 in2=abs(vQ+vRay.xy/vRay.z*.16/max(vec2(.2),vHalf));
    c*=vKind>2.5?1.:mix(.12,1.,smoothstep(1.,.86,max(in2.x,in2.y)+(n3-.5)*.12));
    // Glass still held in the corners of the frame, black against it.
    float shard=vKind>2.5?0.:step(.64+.5*texture2D(map,vM*.23+sd).r,max(b.x,b.y*.96));
    c*=1.-.8*shard;
    c=mix(vec3(.012,.011,.01),c,smoothstep(.02,.3,fire));
    a=edge*smoothstep(.1,.3,max(fire,ash*1.6));
  }else if(vKind<1.5){
    // Soot up a wall: darkest over the head of the window, wider and thinner as it climbs, streaked.
    float y=vQ.y*.5+.5,n=texture2D(map,vM*vec2(.21,.1)+sd).r-.5,s=texture2D(map,vM*vec2(.75,.11)+sd.yx).g-.5;
    float reach=.3+.95*ash,body=smoothstep(reach+.16,reach-.34,y+n*.55)*smoothstep(0.,.1,y);
    float wide=mix(.42,.94,smoothstep(0.,.7,y))*(.6+.45*ash);
    a=body*smoothstep(1.,.78,y)*smoothstep(wide+.1,wide-.45,abs(vQ.x)+n*.5+s*.22)*min(1.,ash*5.)*(.99-.2*y);
    // Where it is blackest the boards themselves glow in their seams.
    float seam=1.-abs(2.*texture2D(map,vM*vec2(.35,1.3)+sd*3.).b-1.),live=texture2D(map,vM*.4+vec2(uTime*.05,-uTime*.09)).r;
    c=vec3(.004,.0035,.003)+uAir*.004+vec3(1.3,.26,.02)*smoothstep(.93,1.,seam)*smoothstep(.4,.7,live)*smoothstep(.3,.8,fire)*smoothstep(.75,.2,y);
  }else{
    // Burnt through from below: ash and black battens inside, a rim that still glows, scorched shingle round it.
    float n=texture2D(map,vM*.1+sd).r-.55,m=texture2D(map,vM*.31+sd.yx).g-.47,k=texture2D(map,vM*.9+sd).r-.55;
    // It climbs toward the ridge and gnaws sideways along the battens, never round.
    float lean=(fract(seed*5.13)-.5)*1.1,l=length(vec2((vQ.x+vQ.y*lean)*.86,vQ.y*(vQ.y>0.?.82:1.25)))+n*1.5+m*.62+k*.2;
    float hole=.06+.6*ash,rim=l-hole;
    a=smoothstep(.42,-.03,rim)*min(1.,ash*4.)*smoothstep(1.,.82,max(abs(vQ.x),abs(vQ.y)))*smoothstep(1.,.96,edgeAt(vM));
    float beam=smoothstep(.07,.24,abs(fract(vM.x*1.15+n*.6+m*.35)-.5)+k*.25);
    float t=uTime,g=texture2D(map,vM*.3+sd-vec2(0.,t*.09)).b*.55+texture2D(map,vM*.85+sd-vec2(0.,t*.2)).r*.45;
    float inside=smoothstep(0.,-.16,rim),glow=(g-.36)*2.1*fire*inside*mix(.55,1.,beam);
    c=vec3(.017,.015,.014)+uAir*.015*(1.-inside);
    c+=burn(clamp(glow,0.,1.35));
    float flick=.6+.4*texture2D(map,vM*.6+vec2(t*.07,-t*.05)).g;
    c+=vec3(2.4,.5,.04)*smoothstep(.075,.0,abs(rim+.015))*smoothstep(.12,.5,fire)*flick*smoothstep(-.06,.16,m+k*.6);
  }
  if(a<.01)discard;
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// The light a fire throws on the wall it stands in, where that is taller than the street's light field can show: what is there is made
// brighter by it, so that brick stays brick; it ends where its wall ends.
const SHINE=96,REACH=8.5,SHINE_V=/* glsl */`
attribute vec3 aAt;attribute vec4 aU;attribute vec4 aClip;varying vec2 vM;varying float vK;varying vec4 vClip;
void main(){vM=position.xy*${(REACH*2).toFixed(1)};vK=aU.w;vClip=aClip;gl_Position=projectionMatrix*viewMatrix*vec4(aAt+aU.xyz*vM.x+vec3(0.,vM.y,0.),1.);}`,SHINE_F=/* glsl */`
varying vec2 vM;varying float vK;varying vec4 vClip;
void main(){
  if(vM.x<-vClip.x || vM.x>vClip.y || vM.y<-vClip.z || vM.y>vClip.w)discard;
  float q=length(vec2(vM.x,vM.y-1.2)*vec2(1.,vM.y>1.2?.82:1.1))/${(REACH*.82).toFixed(2)},w=max(0.,1.-q*q);
  w*=w/(1.+q*q*3.);
  gl_FragColor=vec4(vec3(1.,.42,.06)*w*vK,1.);
}`;

export function createFacade(scene,map) {
  const sg=new THREE.InstancedBufferGeometry();
  sg.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));sg.setIndex([0,1,2,0,2,3]);sg.instanceCount=0;
  const [sAt,sU,sClip]=[['aAt',3],['aU',4],['aClip',4]].map(([name,w])=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(SHINE*w),w);a.setUsage(THREE.DynamicDrawUsage);sg.setAttribute(name,a);return a;});
  const shine=new THREE.Mesh(sg,new THREE.ShaderMaterial({vertexShader:SHINE_V,fragmentShader:SHINE_F,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneFactor}));
  Object.assign(shine,{frustumCulled:false,renderOrder:2.5,name:'fire on walls',visible:false});scene.add(shine);
  const lit=[];
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
  const attr=(name,w)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(CAP*w),w);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,a);return a;};
  const aAt=attr('aAt',3),aU=attr('aU',4),aV=attr('aV',4),aData=attr('aData',4),aEdgeA=attr('aEdgeA',4),aEdgeB=attr('aEdgeB',4),uAir={value:new THREE.Color()};
  const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:{map,uTime:env.uTime,uAir},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  Object.assign(mesh,{frustumCulled:false,renderOrder:3.5,name:'burnt faces',visible:false});
  g.instanceCount=0;scene.add(mesh);
  const list=[],U=new THREE.Vector3(),V=new THREE.Vector3(),OPEN=Array(8).fill(9);
  let serial=0;
  function put(seat,kind,x,y,z,w,h) {list.push({seat,kind,x,y,z,w,h,seed:(++serial*.618034)%1*10,u:U.toArray(),v:V.toArray()});}
  return {
    mesh,
    /** The windows either side of a seat and over it, {x,y,z,nx,nz,w,h,shown,char}: each takes fire from it in its turn. */
    beside(list2,unit) {
      for (const s of list2) {
        if (list.length>CAP-3) return;
        s.unit=unit;U.set(s.nz,0,-s.nx);V.set(0,1,0);
        put(s,s.known===false?HOLE:ROOM,s.x+s.nx*PROUD,s.y,s.z+s.nz*PROUD,s.w,s.h);
        put(s,PLUME,s.x+s.nx*.085,s.y+1.4,s.z+s.nz*.085,s.w*1.9,3.1);
      }
    },
    /** The patches of a home's seats, none of them shown until something burns there. */
    add(unit) {
      for (const s of unit.seats) if (s.kind!=='roof' && lit.length<SHINE) lit.push({s,tall:unit.b.height>TALL,clip:wallOf(unit.b,s)});
      for (const s of unit.seats) {
        if (list.length>CAP-3) return;
        if (s.kind==='roof') {
          const q=axesOf(s);U.fromArray(q.u);V.fromArray(q.v);
          put(s,PATCH,s.x+s.nx*.09,s.y+s.ny*.09,s.z+s.nz*.09,5.9,5.3);
          continue;
        }
        U.set(s.nz,0,-s.nx);V.set(0,1,0);
        if (s.kind==='window') {
          if (s.pane || !s.blank && !s.foot) put(s,s.pane?ROOM:HOLE,s.x+s.nx*PROUD,s.y,s.z+s.nz*PROUD,s.pane?.w ?? s.wide*.9,s.pane?.h ?? 1.7);
          const up=Math.min(4.2,s.room ?? 2.4);
          if (up>.5) put(s,PLUME,s.x+s.nx*.085,s.y+up*.5-.1,s.z+s.nz*.085,s.wide*1.75,up+.2);
        } else {put(s,EDGE,s.x+s.nx*.1,s.y-.06,s.z+s.nz*.1,Math.min(4.2,s.wide*1.05),.75);const down=1.5;U.negate();V.negate();put(s,PLUME,s.x+s.nx*.085,s.y-down*.5+.1,s.z+s.nz*.085,Math.min(3.8,s.wide*1.1),down);}
      }
    },
    /** A home that fell has no face left. */
    drop(unit) {for (let i=list.length-1;i>=0;i--) if (list[i].seat.unit===unit) list.splice(i,1);for (let i=lit.length-1;i>=0;i--) if (lit[i].s.unit===unit) lit.splice(i,1);},
    clear() {list.length=lit.length=0;g.instanceCount=sg.instanceCount=0;mesh.visible=shine.visible=false;},
    update() {
      const day=1-env.uNight.value;
      uAir.value.setRGB(.25+.75*day,.25+.75*day,.3+.7*day);
      let m=0;
      for (const {s,tall,clip} of lit) {
        // By day the light field rests, and this is what any wall shows of a fire.
        const k=(s.shown ?? s.fire)*(tall?.5+.4*env.uNight.value:.5*day)*1.5/Math.max(1,s.unit.fire ?? 1)**.4;
        if (k<.02) continue;
        sAt.setXYZ(m,s.x+s.nx*.06,s.y,s.z+s.nz*.06);sU.setXYZW(m,s.nz,0,-s.nx,k*(.94+.06*Math.sin(env.uTime.value*9+s.x*3)));sClip.setXYZW(m,...clip);m++;
      }
      sg.instanceCount=m;shine.visible=m>0;
      if (m) for (const a of [sAt,sU,sClip]) {a.clearUpdateRanges();a.addUpdateRange(0,m*a.itemSize);a.needsUpdate=true;}
      let n=0;
      for (const p of list) {
        const s=p.seat,fire=s.shown ?? s.fire;
        if (fire<.03 && s.char<.02) continue;
        aAt.setXYZ(n,p.x,p.y,p.z);aU.setXYZW(n,...p.u,p.w);aV.setXYZW(n,...p.v,p.h);aData.setXYZW(n,fire,s.char,p.seed,p.kind);
        const e=s.kind==='roof' && s.reach || OPEN;aEdgeA.setXYZW(n,e[0],e[1],e[2],e[3]);aEdgeB.setXYZW(n,e[4],e[5],e[6],e[7]);n++;
      }
      g.instanceCount=n;mesh.visible=n>0;
      if (n) for (const a of [aAt,aU,aV,aData,aEdgeA,aEdgeB]) {a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
    },
    warm(on) {mesh.visible=shine.visible=on;g.instanceCount=sg.instanceCount=on?1:0;},
  };
}
