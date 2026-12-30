// Where it would fall: its shadow laid down beforehand over whatever lies there, street, park or roofs. Green where it is
// to fall, for nothing stands there or the least that can be had; red where not, so that the way to choose is seen and not read. Its rim stands up as a low wall of light, so that it
// also shows from a stand that cannot look down on it, and what stands before it only dims it. Over it, whatever the stand, an arrow as
// thick as a house goes the way its head would go, from where it is to where it would strike; and what it would strike is lit red.
import * as THREE from 'three';

const REACH=55,N=34,M=13,WALL=11; // cells along it and across it; how high its rim of light stands, metres
// The rim of the shape the shader draws: across, along.
const RIM=[[0,-2],[5,-2.6],[8,0],[8,24],[8.3,38],[12.6,48],[13.4,53],[10.6,55],[6.2,51],[5,58],[2.6,62],[0,63]],EDGE=[...RIM,...RIM.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
const GOOD=[.36,1,.1],BAD=[1,.13,.07];

export function createLane(scene,topAt) {
  const geometry=new THREE.BufferGeometry(),count=(N+1)*(M+1),position=new Float32Array(count*3),uv=new Float32Array(count*2),index=[];
  for (let j=0;j<=N;j++) for (let i=0;i<=M;i++) {uv[(j*(M+1)+i)*2]=i/M*2-1;uv[(j*(M+1)+i)*2+1]=j/N;}
  for (let j=0;j<N;j++) for (let i=0;i<M;i++) {const a=j*(M+1)+i;index.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2);}
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(index);
  const uniforms={uTime:{value:0},uTone:{value:new THREE.Color()},uShow:{value:0}};
  const material=new THREE.ShaderMaterial({uniforms,defines:{DIM:'1.'},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,
    vertexShader:'varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vP=position;vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=max(.9,1.-1.6/max(length(p.xyz),1.));gl_Position=projectionMatrix*p;}',
    // A giant lying on its face: legs, hips, shoulders with the arms thrown out, head.
    fragmentShader:`varying vec2 vQ;varying vec3 vP;uniform float uTime;uniform vec3 uTone;uniform float uShow;
    float limb(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-r;}
    void main(){
      // Only what lies: from a street to a roof the cloth would hang down the wall.
      vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(abs(n.y)<.42)discard;
      vec2 p=vec2(vQ.x*13.,vQ.y*66.);float m=abs(p.x);vec2 q=vec2(m,p.y);
      float d=min(min(limb(q,vec2(4.5,2.),vec2(3.5,25.),3.),limb(q,vec2(1.,25.),vec2(1.5,44.),6.2)),min(limb(q,vec2(6.,43.),vec2(10.4,52.),2.5),limb(q,vec2(0.,44.),vec2(0.,58.),4.1)));
      float body=1.-smoothstep(-.8,.5,d),edge=1.-smoothstep(.25,1.15,abs(d)),glow=exp(-max(d,0.)*.55);
      float run=fract(vQ.y*5.-uTime*.8),chevron=smoothstep(.0,.18,run)*(1.-smoothstep(.5,.72,run));
      float a=body*(.42+.2*chevron)+edge*.95+glow*.16;
      gl_FragColor=vec4(mix(uTone*.5,uTone*1.5,clamp(edge+chevron*body*.5,0.,1.)),a*uShow*DIM);
      if(gl_FragColor.a<.01)discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const mesh=new THREE.Mesh(geometry,material);
  Object.assign(mesh,{name:'where it falls',frustumCulled:false,visible:false,renderOrder:5});
  const wallAt=new Float32Array((EDGE.length+1)*6),rise=new Float32Array((EDGE.length+1)*2),quads=[],fence=new THREE.BufferGeometry();
  for (let i=0;i<=EDGE.length;i++) {rise[i*2+1]=1;if (i<EDGE.length) quads.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);}
  fence.setAttribute('position',new THREE.BufferAttribute(wallAt,3));fence.setAttribute('rise',new THREE.BufferAttribute(rise,1));fence.setIndex(quads);
  const wall=new THREE.Mesh(fence,new THREE.ShaderMaterial({uniforms,defines:{DIM:'1.'},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:'attribute float rise;varying float vR;void main(){vR=rise;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float vR;uniform float uTime;uniform vec3 uTone;uniform float uShow;
    void main(){float k=1.-vR,a=k*k*(.5+.12*sin(uTime*3.4))+smoothstep(.9,1.,k)*.6;gl_FragColor=vec4(uTone*a*uShow*DIM,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  Object.assign(wall,{frustumCulled:false,renderOrder:6});
  mesh.add(wall);
  // Seen faintly through a house or the giant itself.
  for (const [o,dim] of [[mesh,'.3'],[wall,'.34']]) {
    const behind=o.material.clone(),twin=new THREE.Mesh(o.geometry,behind);
    Object.assign(behind,{uniforms,defines:{DIM:dim},depthFunc:THREE.GreaterDepth,polygonOffset:false});
    Object.assign(twin,{frustumCulled:false,renderOrder:4});
    mesh.add(twin);
  }
  // The arrow: a round bar along the arc its head goes, and a point where it strikes. Drawn through everything, dimmer there.
  const arrow=new THREE.Group(),flow={uTime:uniforms.uTime,uTone:uniforms.uTone,uShow:uniforms.uShow};
  arrow.name='the way it falls';arrow.visible=false;
  const path=new THREE.CatmullRomCurve3(Array.from({length:15},(_,k)=>{const a=(79-k/14*64)*Math.PI/180;return new THREE.Vector3(0,REACH*Math.sin(a)+4,REACH*Math.cos(a));}));
  const bar=new THREE.TubeGeometry(path,48,2.5,12,false),tip=new THREE.ConeGeometry(6.4,13,20),end=path.getPoint(1),way=path.getTangent(1);
  tip.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),way)).translate(end.x+way.x*5,end.y+way.y*5,end.z+way.z*5);
  const solid=(tip_,through)=>new THREE.ShaderMaterial({uniforms:flow,defines:{DIM:through?'.42':'1.',TIP:tip_?1:0},transparent:true,depthWrite:!through,depthFunc:through?THREE.GreaterDepth:THREE.LessEqualDepth,
    vertexShader:'varying float vK;varying vec3 vN,vE;void main(){vK=uv.x;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vE=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying float vK;varying vec3 vN,vE;uniform float uTime;uniform vec3 uTone;uniform float uShow;
    void main(){
      float f=max(0.,dot(normalize(vN),normalize(vE))),k=TIP==1?1.:fract(vK*6.-uTime*1.5),pulse=TIP==1?.8+.2*sin(uTime*6.):smoothstep(0.,.12,k)*(1.-smoothstep(.55,.67,k));
      vec3 c=uTone*(.42+.75*pulse)*(.55+.6*f);c=mix(vec3(0.),c,smoothstep(.12,.34,f)); // a dark rim, so that it reads against sky and street alike
      gl_FragColor=vec4(c,(TIP==1?.96:mix(.62,.97,pulse)*smoothstep(0.,.10,vK))*uShow*DIM);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  for (const [g,t] of [[bar,false],[tip,true]]) for (const through of [true,false]) {const o=new THREE.Mesh(g,solid(t,through));Object.assign(o,{frustumCulled:false,renderOrder:through?7:8});arrow.add(o);}
  scene.add(arrow);
  // What stands under it: its walls and its roof's edge drawn over in red.
  const doom=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({uniforms:{uTime:uniforms.uTime,uShow:uniforms.uShow},transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec2 rise;varying vec2 vR;void main(){vR=rise;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vR;uniform float uTime;uniform float uShow;
    void main(){float beat=.62+.38*sin(uTime*5.),rim=smoothstep(1.6,.0,vR.y-vR.x)+.55*smoothstep(1.,.0,vR.x),band=step(.5,fract((vR.x+uTime*3.)/5.));
      gl_FragColor=vec4(vec3(1.,.11,.05)*(rim*1.35+.05+.06*band)*beat*uShow,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  Object.assign(doom,{name:'what it would strike',frustumCulled:false,renderOrder:6,visible:false});
  doom.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));doom.geometry.setAttribute('rise',new THREE.BufferAttribute(new Float32Array(6),2));
  scene.add(doom);
  /** list: [{ring,base,height}]. */
  function outline(list) {
    const P=[],Q=[];
    for (const {ring,base,height} of list) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [ax,az]=ring[j],[bx,bz]=ring[i],y0=base,y1=base+height+.4,h=y1-y0;
      for (const [x,z,y,r] of [[ax,az,y0,0],[bx,bz,y0,0],[ax,az,y1,h],[ax,az,y1,h],[bx,bz,y0,0],[bx,bz,y1,h]]) {P.push(x,y,z);Q.push(r,h);}
    }
    doom.geometry.dispose();
    doom.geometry=new THREE.BufferGeometry();
    doom.geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));doom.geometry.setAttribute('rise',new THREE.Float32BufferAttribute(Q,2));
    doom.visible=P.length>0;
  }
  scene.add(mesh);
  let lanes=[],shown=-1,want=0;
  function* drape({x,z},lane) {
    const s=Math.sin(lane.yaw),c=Math.cos(lane.yaw),p=lane.points=new Float32Array(count*3);
    for (let j=0;j<=N;j++) {
      for (let i=0;i<=M;i++) {
        const a=(i/M*2-1)*13,b=j/N*66,px=x+s*b-c*a,pz=z+c*b+s*a,o=(j*(M+1)+i)*3;
        p[o]=px;p[o+1]=(topAt(px,pz)?.y ?? 0)+.5;p[o+2]=pz;
      }
      yield;
    }
    const w=lane.wall=new Float32Array(wallAt.length);
    for (let i=0;i<=EDGE.length;i++) {
      const [a,b]=EDGE[i%EDGE.length],px=x+s*b-c*a,pz=z+c*b+s*a,y=topAt(px,pz)?.y ?? 0;
      w.set([px,y,pz,px,y+WALL,pz],i*6);
      // It does not climb a house: where the ground leaps between two posts the rim is let down to nothing.
      if (i && Math.abs(w[i*6-5]-y)>5) w[i*6-2]=w[i*6-5],w[i*6+4]=y;
    }
  }
  return {
    /** Lays the ways out, a few rows at a time. lanes: round.js lanesOf, judged. */
    *lay(at,list) {
      lanes=list;arrow.position.set(at.x,at.y,at.z);
      for (const l of list) yield* drape(at,l);
    },
    show(i) {
      const l=lanes[i];
      if (!l?.points) return;
      if (shown!==i) {shown=i;position.set(l.points);geometry.attributes.position.needsUpdate=true;wallAt.set(l.wall);fence.attributes.position.needsUpdate=true;uniforms.uShow.value=0;uniforms.uTone.value.setRGB(...(l.good?GOOD:BAD));arrow.rotation.y=l.yaw;outline(l.struck ?? []);}
      want=1;mesh.visible=arrow.visible=true;
    },
    hide() {want=0;shown=-1;},
    clear() {want=0;shown=-1;lanes=[];uniforms.uShow.value=0;mesh.visible=arrow.visible=doom.visible=false;},
    /** Where it would strike, for a sign on the picture; null when none is shown. */
    get strike() {const l=lanes[shown];return l && {x:arrow.position.x+Math.sin(l.yaw)*REACH,y:arrow.position.y+9,z:arrow.position.z+Math.cos(l.yaw)*REACH};},
    get good() {return lanes[shown]?.good ?? true;},
    /** Whether what is to be protected lies under the way that is shown. */
    get kept() {return Boolean(lanes[shown]?.kept);},
    /** Buildings under the way that is shown; undefined when none is. */
    get under() {return lanes[shown]?.under;},
    update(dt) {
      uniforms.uTime.value+=dt;
      const u=uniforms.uShow;
      u.value+=(want-u.value)*Math.min(1,dt*5);
      if (!want && u.value<.01) mesh.visible=arrow.visible=doom.visible=false;
    },
    rehearse(on) {mesh.visible=arrow.visible=doom.visible=on;},
  };
}
