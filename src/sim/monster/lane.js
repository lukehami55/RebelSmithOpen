// Where it would fall: its shadow laid down beforehand over whatever lies there, street, park or roofs. Green where nothing stands
// under it, red where much does, so that the way to choose is seen and not read. Its rim stands up as a low wall of light, so that it
// also shows from a stand that cannot look down on it, and what stands before it only dims it.
import * as THREE from 'three';

const N=34,M=13,WALL=11; // cells along it and across it; how high its rim of light stands, metres
// The rim of the shape the shader draws: across, along.
const RIM=[[0,-2],[5,-2.6],[8,0],[8,24],[8.3,38],[12.6,48],[13.4,53],[10.6,55],[6.2,51],[5,58],[2.6,62],[0,63]],EDGE=[...RIM,...RIM.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
const COLOURS=[[.36,1,.1],[1,.66,.06],[1,.13,.07]];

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
  scene.add(mesh);
  let lanes=[],shown=-1,want=0;
  function* drape({x,z},lane) {
    const s=Math.sin(lane.yaw),c=Math.cos(lane.yaw),p=lane.points=new Float32Array(count*3);
    for (let j=0;j<=N;j++) {
      for (let i=0;i<=M;i++) {
        const a=(i/M*2-1)*13,b=j/N*66,px=x+s*b-c*a,pz=z+c*b+s*a,o=(j*(M+1)+i)*3;
        p[o]=px;p[o+1]=(topAt(px,pz)?.y ?? 0)+.5;p[o+2]=pz;
      }
      if (j%3===2) yield;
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
    /** Lays the ways out, a few rows at a time. lanes: round.js lanesOf. */
    *lay(at,list) {
      const worst=Math.max(1,...list.map(l=>l.cost));
      lanes=list;
      for (const l of list) {l.tone=l.under?l.cost/worst<.45?1:2:0;yield* drape(at,l);}
    },
    show(i) {
      const l=lanes[i];
      if (!l?.points) return;
      if (shown!==i) {shown=i;position.set(l.points);geometry.attributes.position.needsUpdate=true;wallAt.set(l.wall);fence.attributes.position.needsUpdate=true;uniforms.uShow.value=0;uniforms.uTone.value.setRGB(...COLOURS[l.tone]);}
      want=1;mesh.visible=true;
    },
    hide() {want=0;shown=-1;},
    clear() {want=0;shown=-1;lanes=[];uniforms.uShow.value=0;mesh.visible=false;},
    get tone() {return lanes[shown]?.tone ?? 0;},
    /** Buildings under the way that is shown; undefined when none is. */
    get under() {return lanes[shown]?.under;},
    update(dt) {
      uniforms.uTime.value+=dt;
      const u=uniforms.uShow;
      u.value+=(want-u.value)*Math.min(1,dt*5);
      if (!want && u.value<.01) mesh.visible=false;
    },
    rehearse(on) {mesh.visible=on;},
  };
}
